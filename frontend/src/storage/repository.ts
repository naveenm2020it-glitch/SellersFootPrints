import type { IDBPObjectStore, StoreNames } from "idb";
import { openStorageDatabase } from "./db";
import { sha256Blob } from "./hash";
import {
  StorageOperationBlockedError,
  StorageQuotaExceededError,
  isQuotaExceededError,
  isStorageOperationStale,
  supportsCrossTabStorageLocks,
  withLocalStorageOperationLock,
} from "./manager";
import {
  STORAGE_WRITE_BATCH_SIZE,
  type OperationJournalRecord,
  type NormalizedRecord,
  type SourceFileRecord,
  type SourceManifestRecord,
  type StorageDatabase,
} from "./schema";

export interface SaveSourceReportInput {
  sourceId: string;
  sessionId?: string;
  fileName: string;
  blob: Blob;
  reportType?: string;
  sessionDate?: string;
  schemaVersion?: number;
  signal?: AbortSignal;
}

export interface StoredSourceReport {
  file: SourceFileRecord | undefined;
  manifest: SourceManifestRecord | undefined;
}

async function assertStorageWritable<
  TxStoreNames extends ArrayLike<StoreNames<StorageDatabase>>,
>(
  journalStore: IDBPObjectStore<
    StorageDatabase,
    TxStoreNames,
    "operationJournal",
    "readwrite"
  >,
  sessionIds: string[] = [],
  ignoreOperationId?: string,
) {
  const [activeClearOperations, activeRestores, activeBackupExports] = await Promise.all([
    journalStore.index("by-operation-type").getAll("clear-market-data"),
    journalStore.index("by-operation-type").getAll("restore"),
    journalStore.index("by-operation-type").getAll("backup-export"),
  ]);
  if (activeClearOperations.some((item) => item.status === "active")) {
    throw new StorageOperationBlockedError(
      "Market-data storage is being cleared. Try again after it finishes.",
    );
  }
  if (activeRestores.some((item) => item.status === "active")) {
    throw new StorageOperationBlockedError(
      "A backup restore is in progress. Try again after it finishes.",
    );
  }
  if (activeBackupExports.some((item) => item.status === "active")) {
    throw new StorageOperationBlockedError(
      "A local backup is being created. Try again after it finishes.",
    );
  }

  for (const sessionId of new Set(sessionIds.filter(Boolean))) {
    const operations = await journalStore.index("by-target-session").getAll(sessionId);
    if (
      operations.some(
        (item: OperationJournalRecord) =>
          item.status === "active" &&
          item.operationId !== ignoreOperationId &&
          (item.operationType === "session-delete" ||
            item.operationType === "normalization-write"),
      )
    ) {
      throw new StorageOperationBlockedError(
        "Another operation is modifying this session. Try again after it finishes.",
      );
    }
  }
}

function toQuotaError(error: unknown): never {
  if (isQuotaExceededError(error)) {
    throw new StorageQuotaExceededError(
      "The browser could not save this data because its storage quota was reached. Existing saved records were not intentionally removed.",
    );
  }
  throw error;
}

export async function saveSourceReport(
  input: SaveSourceReportInput,
): Promise<SourceManifestRecord> {
  if (!input.sourceId.trim()) throw new TypeError("A source ID is required.");
  if (!input.fileName.trim()) throw new TypeError("A source filename is required.");

  const sha256 = await sha256Blob(input.blob, { signal: input.signal });
  const now = new Date().toISOString();
  const file: SourceFileRecord = {
    sourceId: input.sourceId,
    sessionId: input.sessionId,
    blob: input.blob,
    byteSize: input.blob.size,
    contentType: input.blob.type || "application/octet-stream",
    storedAt: now,
  };
  const manifest: SourceManifestRecord = {
    sourceId: input.sourceId,
    sessionId: input.sessionId,
    originalFileName: input.fileName,
    contentType: file.contentType,
    byteSize: input.blob.size,
    sha256,
    blobState: "present",
    importedAt: now,
    updatedAt: now,
    reportType: input.reportType,
    sessionDate: input.sessionDate,
    schemaVersion: input.schemaVersion ?? 1,
  };

  const db = await openStorageDatabase();
  const tx = db.transaction(
    ["sourceFiles", "sourceManifests", "operationJournal"],
    "readwrite",
  );
  try {
    await assertStorageWritable(tx.objectStore("operationJournal"), [
      input.sessionId ?? "",
    ]);
    await tx.objectStore("sourceFiles").add(file);
    await tx.objectStore("sourceManifests").add(manifest);
    await tx.done;
    return manifest;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // The transaction may already be aborted or complete.
    }
    await tx.done.catch(() => undefined);
    toQuotaError(error);
  }
}

export async function getSourceReport(sourceId: string): Promise<StoredSourceReport> {
  const db = await openStorageDatabase();
  const tx = db.transaction(["sourceFiles", "sourceManifests"], "readonly");
  const [file, manifest] = await Promise.all([
    tx.objectStore("sourceFiles").get(sourceId),
    tx.objectStore("sourceManifests").get(sourceId),
  ]);
  await tx.done;
  return { file, manifest };
}

export async function deleteOriginalSourceBlob(
  sourceId: string,
): Promise<import("./schema").DeletionReceiptRecord> {
  const db = await openStorageDatabase();
  const tx = db.transaction(
    ["sourceFiles", "sourceManifests", "operationJournal", "deletionReceipts"],
    "readwrite",
  );

  try {
    const manifests = tx.objectStore("sourceManifests");
    const manifest = await manifests.get(sourceId);
    if (!manifest) throw new Error("The source report manifest was not found.");
    await assertStorageWritable(tx.objectStore("operationJournal"), [
      manifest.sessionId ?? "",
    ]);

    const original = await tx.objectStore("sourceFiles").get(sourceId);
    if (!original) {
      throw new Error("The original report file is not present in local storage.");
    }
    await tx.objectStore("sourceFiles").delete(sourceId);
    await manifests.put({
      ...manifest,
      blobState: "deleted",
      updatedAt: new Date().toISOString(),
    });
    const receipt: import("./schema").DeletionReceiptRecord = {
      receiptId: createOperationId(),
      operationType: "source-delete",
      targetId: sourceId,
      deletedAt: new Date().toISOString(),
      counts: { sourceFiles: 1 },
    };
    await tx.objectStore("deletionReceipts").add(receipt);
    await tx.done;
    return receipt;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // The transaction may already be aborted or complete.
    }
    await tx.done.catch(() => undefined);
    toQuotaError(error);
  }
}

export function saveNormalizedRows(
  storeName: "normalizedIndexRows" | "normalizedOptionRows",
  rows: NormalizedRecord[],
): Promise<number> {
  return withLocalStorageOperationLock(() => saveNormalizedRowsWithLock(storeName, rows));
}

async function saveNormalizedRowsWithLock(
  storeName: "normalizedIndexRows" | "normalizedOptionRows",
  rows: NormalizedRecord[],
): Promise<number> {
  if (rows.length === 0) return 0;
  const sessionIds = [...new Set(rows.map((row) => row.sessionId))];
  if (sessionIds.length !== 1 || !sessionIds[0]) {
    throw new TypeError("A normalized write batch must contain exactly one session.");
  }
  if (rows.some((row) => !row.rowId || !row.sourceId)) {
    throw new TypeError("Every normalized row needs a row ID and source ID.");
  }
  const sessionId = sessionIds[0];
  const db = await openStorageDatabase();
  const operationId = createOperationId();
  const now = new Date().toISOString();
  const startTx = db.transaction("operationJournal", "readwrite");
  try {
    const journal = startTx.objectStore("operationJournal");
    await assertStorageWritable(journal, sessionIds);
    await journal.add({
      operationId,
      operationType: "normalization-write",
      status: "active",
      targetSessionId: sessionId,
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    });
    await startTx.done;
  } catch (error) {
    try {
      startTx.abort();
    } catch {
      // The transaction may already be aborted or complete.
    }
    await startTx.done.catch(() => undefined);
    toQuotaError(error);
  }

  let written = 0;
  try {
    for (let offset = 0; offset < rows.length; offset += STORAGE_WRITE_BATCH_SIZE) {
      const batch = rows.slice(offset, offset + STORAGE_WRITE_BATCH_SIZE);
      const tx = db.transaction(
        [storeName, "sourceManifests", "operationJournal"],
        "readwrite",
      );
      try {
        const journal = tx.objectStore("operationJournal");
        const operation = await journal.get(operationId);
        if (!operation || operation.status !== "active") {
          throw new StorageOperationBlockedError(
            "The normalized write was interrupted before it could finish.",
          );
        }
        await assertStorageWritable(journal, sessionIds, operationId);
        const manifests = tx.objectStore("sourceManifests");
        const sourceIds = [...new Set(batch.map((row) => row.sourceId))];
        for (const sourceId of sourceIds) {
          const manifest = await manifests.get(sourceId);
          if (!manifest) {
            throw new Error("A normalized row references a missing source manifest.");
          }
          if (!manifest.sessionId) {
            throw new Error(
              "A source report must have a validated trading-session association before normalization.",
            );
          }
          if (manifest.sessionId !== sessionId) {
            throw new Error("A normalized row references a source from another session.");
          }
        }
        const store = tx.objectStore(storeName);
        for (const row of batch) await store.add({ ...row, writeBatchId: operationId });
        operation.counts[storeName] = (operation.counts[storeName] ?? 0) + batch.length;
        operation.updatedAt = new Date().toISOString();
        await journal.put(operation);
        await tx.done;
        written += batch.length;
      } catch (error) {
        try {
          tx.abort();
        } catch {
          // The transaction may already be aborted or complete.
        }
        await tx.done.catch(() => undefined);
        throw error;
      }
    }

    const finalTx = db.transaction("operationJournal", "readwrite");
    const active = await finalTx.store.get(operationId);
    if (!active || active.status !== "active") {
      finalTx.abort();
      await finalTx.done.catch(() => undefined);
      throw new StorageOperationBlockedError(
        "The normalized write could not be finalized.",
      );
    }
    await finalTx.store.delete(operationId);
    await finalTx.done;
    return written;
  } catch (error) {
    try {
      await rollbackNormalizationWriteBatch(operationId);
    } catch {
      // Keep the journal so startup recovery can finish rollback.
    }
    toQuotaError(error);
  }
}

async function rollbackNormalizationWriteBatch(operationId: string): Promise<void> {
  const db = await openStorageDatabase();
  for (const storeName of ["normalizedIndexRows", "normalizedOptionRows"] as const) {
    while (true) {
      const tx = db.transaction([storeName, "operationJournal"], "readwrite");
      const journal = tx.objectStore("operationJournal");
      const operation = await journal.get(operationId);
      if (!operation || operation.operationType !== "normalization-write") {
        await tx.done;
        return;
      }
      const keys = await tx
        .objectStore(storeName)
        .index("by-write-batch")
        .getAllKeys(operationId, STORAGE_WRITE_BATCH_SIZE);
      if (keys.length === 0) {
        await tx.done;
        break;
      }
      const store = tx.objectStore(storeName);
      for (const key of keys) await store.delete(key);
      operation.counts[storeName] = (operation.counts[storeName] ?? 0) + keys.length;
      operation.updatedAt = new Date().toISOString();
      await journal.put(operation);
      await tx.done;
    }
  }
  await db.delete("operationJournal", operationId);
}

export async function rollbackPendingNormalizationWrites(force = false): Promise<void> {
  const db = await openStorageDatabase();
  const operations = await db.getAllFromIndex(
    "operationJournal",
    "by-operation-type",
    "normalization-write",
  );
  for (const operation of operations) {
    if (
      operation.status === "active" &&
      (supportsCrossTabStorageLocks() ||
        force ||
        isStorageOperationStale(operation.updatedAt))
    ) {
      await rollbackNormalizationWriteBatch(operation.operationId);
    }
  }
}

const SESSION_DELETE_STORES = [
  "sourceFiles",
  "sourceManifests",
  "normalizedIndexRows",
  "normalizedOptionRows",
  "analysisRuns",
  "backtestRuns",
  "reportSummaries",
] as const;

function createOperationId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  );
}

export function deleteSessionData(
  sessionId: string,
): Promise<import("./schema").DeletionReceiptRecord> {
  return withLocalStorageOperationLock(() => deleteSessionDataWithLock(sessionId));
}

async function deleteSessionDataWithLock(
  sessionId: string,
): Promise<import("./schema").DeletionReceiptRecord> {
  if (!sessionId.trim()) throw new TypeError("A session ID is required.");

  const db = await openStorageDatabase();
  const tx = db.transaction("operationJournal", "readwrite");
  const journal = tx.objectStore("operationJournal");
  const [clearOperations, restoreOperations, normalizationOperations, backupExports] =
    await Promise.all([
      journal.index("by-operation-type").getAll("clear-market-data"),
      journal.index("by-operation-type").getAll("restore"),
      journal.index("by-target-session").getAll(sessionId),
      journal.index("by-operation-type").getAll("backup-export"),
    ]);
  if (
    clearOperations.some((item) => item.status === "active") ||
    restoreOperations.some((item) => item.status === "active") ||
    backupExports.some((item) => item.status === "active") ||
    normalizationOperations.some(
      (item) => item.operationType === "normalization-write" && item.status === "active",
    )
  ) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "Another market-data operation is in progress. Try again after it finishes.",
    );
  }
  const existing = await journal.index("by-target-session").getAll(sessionId);
  let operation = existing.find(
    (item) => item.operationType === "session-delete" && item.status === "active",
  );
  if (
    operation &&
    !supportsCrossTabStorageLocks() &&
    !isStorageOperationStale(operation.updatedAt)
  ) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "A session deletion is already active in another tab. Wait for it to finish before retrying.",
    );
  }

  if (!operation) {
    const now = new Date().toISOString();
    operation = {
      operationId: createOperationId(),
      operationType: "session-delete",
      status: "active",
      targetSessionId: sessionId,
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    };
    await journal.add(operation);
  }
  await tx.done;

  await resumeSessionDeletion(operation.operationId);
  const receipts = await db.getAllFromIndex("deletionReceipts", "by-deleted-at");
  const receipt = receipts
    .filter(
      (item) => item.targetId === sessionId && item.operationType === "session-delete",
    )
    .sort((left, right) => right.deletedAt.localeCompare(left.deletedAt))[0];

  if (!receipt) throw new Error("Session deletion did not produce a completion receipt.");
  return receipt;
}

export async function resumeSessionDeletion(operationId: string): Promise<void> {
  const db = await openStorageDatabase();
  const initialOperation = await db.get("operationJournal", operationId);
  if (!initialOperation || initialOperation.operationType !== "session-delete") return;
  const sessionId = initialOperation.targetSessionId;
  if (!sessionId) throw new Error("The deletion journal is missing its session ID.");

  let storeCursor = initialOperation.storeCursor;
  while (storeCursor < SESSION_DELETE_STORES.length) {
    const storeName: (typeof SESSION_DELETE_STORES)[number] =
      SESSION_DELETE_STORES[storeCursor];
    const tx = db.transaction([storeName, "operationJournal"], "readwrite");
    const journalStore = tx.objectStore("operationJournal");
    const current = await journalStore.get(operationId);

    if (!current || current.status !== "active") {
      await tx.done;
      return;
    }

    const keys = await tx
      .objectStore(storeName)
      .index("by-session-id")
      .getAllKeys(sessionId, STORAGE_WRITE_BATCH_SIZE);

    if (keys.length > 0) {
      const store = tx.objectStore(storeName);
      for (const key of keys) await store.delete(key);
      current.counts[storeName] = (current.counts[storeName] ?? 0) + keys.length;
    } else {
      storeCursor += 1;
      current.storeCursor = storeCursor;
    }

    current.updatedAt = new Date().toISOString();
    await journalStore.put(current);
    await tx.done;
  }

  const finalTx = db.transaction(["operationJournal", "deletionReceipts"], "readwrite");
  const finalJournal = finalTx.objectStore("operationJournal");
  const completed = await finalJournal.get(operationId);
  if (!completed || completed.status !== "active") {
    await finalTx.done;
    return;
  }

  await finalTx.objectStore("deletionReceipts").add({
    receiptId: createOperationId(),
    operationType: "session-delete",
    targetId: sessionId,
    deletedAt: new Date().toISOString(),
    counts: completed.counts,
  });
  await finalJournal.delete(operationId);
  await finalTx.done;
}

const CLEAR_MARKET_DATA_STORES = [
  "sourceFiles",
  "sourceManifests",
  "normalizedIndexRows",
  "normalizedOptionRows",
  "analysisRuns",
  "backtestRuns",
  "reportSummaries",
  "deletionReceipts",
] as const;

export function clearMarketData(): Promise<import("./schema").DeletionReceiptRecord> {
  return withLocalStorageOperationLock(clearMarketDataWithLock);
}

async function clearMarketDataWithLock(): Promise<
  import("./schema").DeletionReceiptRecord
> {
  const db = await openStorageDatabase();
  const tx = db.transaction("operationJournal", "readwrite");
  const journal = tx.objectStore("operationJournal");
  const [
    active,
    sessionDeletes,
    restoreOperations,
    normalizationOperations,
    backupExports,
  ] = await Promise.all([
    journal.index("by-operation-type").getAll("clear-market-data"),
    journal.index("by-operation-type").getAll("session-delete"),
    journal.index("by-operation-type").getAll("restore"),
    journal.index("by-operation-type").getAll("normalization-write"),
    journal.index("by-operation-type").getAll("backup-export"),
  ]);
  if (backupExports.some((item) => item.status === "active")) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "A local backup is being created. Finish it before clearing market data.",
    );
  }
  if (normalizationOperations.some((item) => item.status === "active")) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "A normalized-data write is in progress. Finish it before clearing market data.",
    );
  }
  if (restoreOperations.some((item) => item.status === "active")) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "A backup restore is in progress. Finish it before clearing market data.",
    );
  }
  if (sessionDeletes.some((item) => item.status === "active")) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "A session deletion is already running. Finish it before clearing all market data.",
    );
  }
  let operation = active.find((item) => item.status === "active");
  if (
    operation &&
    !supportsCrossTabStorageLocks() &&
    !isStorageOperationStale(operation.updatedAt)
  ) {
    tx.abort();
    await tx.done.catch(() => undefined);
    throw new StorageOperationBlockedError(
      "A full market-data clear is already active in another tab. Wait for it to finish before retrying.",
    );
  }

  if (!operation) {
    const now = new Date().toISOString();
    operation = {
      operationId: createOperationId(),
      operationType: "clear-market-data",
      status: "active",
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    };
    await journal.add(operation);
  }
  await tx.done;

  await resumeClearMarketData(operation.operationId);
  const receipts = await db.getAllFromIndex("deletionReceipts", "by-deleted-at");
  const receipt = receipts.find(
    (item) =>
      item.operationType === "clear-market-data" && item.targetId === "ALL_MARKET_DATA",
  );
  if (!receipt) {
    throw new Error("Market-data clear did not produce a completion receipt.");
  }
  return receipt;
}

export async function resumeClearMarketData(
  operationId: string,
): Promise<Record<string, number>> {
  const db = await openStorageDatabase();

  while (true) {
    const tx = db.transaction(
      ["operationJournal", ...CLEAR_MARKET_DATA_STORES],
      "readwrite",
    );
    const journal = tx.objectStore("operationJournal");
    const current = await journal.get(operationId);

    if (
      !current ||
      current.operationType !== "clear-market-data" ||
      current.status !== "active"
    ) {
      await tx.done;
      return current?.counts ?? {};
    }

    if (current.storeCursor >= CLEAR_MARKET_DATA_STORES.length) {
      await tx.objectStore("deletionReceipts").add({
        receiptId: createOperationId(),
        operationType: "clear-market-data",
        targetId: "ALL_MARKET_DATA",
        deletedAt: new Date().toISOString(),
        counts: current.counts,
      });
      await journal.delete(operationId);
      await tx.done;
      return current.counts;
    }

    const storeName = CLEAR_MARKET_DATA_STORES[current.storeCursor];
    const store = tx.objectStore(storeName);
    const keys = await store.getAllKeys(undefined, STORAGE_WRITE_BATCH_SIZE);

    for (const key of keys) await store.delete(key);
    if (keys.length > 0) {
      current.counts[storeName] = (current.counts[storeName] ?? 0) + keys.length;
    } else {
      current.storeCursor += 1;
    }

    current.updatedAt = new Date().toISOString();
    await journal.put(current);
    await tx.done;
  }
}

export async function resumePendingSessionDeletions(
  options: { force?: boolean } = {},
): Promise<void> {
  const db = await openStorageDatabase();
  const [sessionOperations, clearOperations, activeOperations] = await Promise.all([
    db.getAllFromIndex("operationJournal", "by-operation-type", "session-delete"),
    db.getAllFromIndex("operationJournal", "by-operation-type", "clear-market-data"),
    db.getAllFromIndex("operationJournal", "by-status", "active"),
  ]);
  if (
    !supportsCrossTabStorageLocks() &&
    !options.force &&
    activeOperations.some((operation) => !isStorageOperationStale(operation.updatedAt))
  ) {
    throw new StorageOperationBlockedError(
      "A local storage operation may still be active in another tab. Close other tabs, then retry local recovery.",
    );
  }
  for (const operation of sessionOperations) {
    if (
      operation.status === "active" &&
      (supportsCrossTabStorageLocks() ||
        options.force ||
        isStorageOperationStale(operation.updatedAt))
    ) {
      await resumeSessionDeletion(operation.operationId);
    }
  }
  for (const operation of clearOperations) {
    if (
      operation.status === "active" &&
      (supportsCrossTabStorageLocks() ||
        options.force ||
        isStorageOperationStale(operation.updatedAt))
    ) {
      await resumeClearMarketData(operation.operationId);
    }
  }
  const { rollbackPendingRestoreBatches } = await import("./backup-restore");
  await rollbackPendingRestoreBatches(options.force ?? false);
  await rollbackPendingNormalizationWrites(options.force ?? false);
  const backupExports = await db.getAllFromIndex(
    "operationJournal",
    "by-operation-type",
    "backup-export",
  );
  for (const operation of backupExports) {
    if (
      operation.status === "active" &&
      (supportsCrossTabStorageLocks() ||
        options.force ||
        isStorageOperationStale(operation.updatedAt))
    ) {
      await db.delete("operationJournal", operation.operationId);
    }
  }
}

export async function deleteAnalysisRun(runId: string): Promise<void> {
  await deleteRunAndReports("analysisRuns", runId);
}

export async function deleteBacktestRun(runId: string): Promise<void> {
  await deleteRunAndReports("backtestRuns", runId);
}

async function deleteRunAndReports(
  storeName: "analysisRuns" | "backtestRuns",
  runId: string,
): Promise<void> {
  const db = await openStorageDatabase();
  const tx = db.transaction(
    [storeName, "reportSummaries", "operationJournal", "deletionReceipts"],
    "readwrite",
  );
  try {
    const run = await tx.objectStore(storeName).get(runId);
    if (!run) throw new Error("The selected run was not found.");
    await assertStorageWritable(tx.objectStore("operationJournal"), run.sessionIds);

    const reports = tx.objectStore("reportSummaries");
    const reportRows = await reports.index("by-parent-id").getAll(runId);
    const expectedParentType = storeName === "analysisRuns" ? "analysis" : "backtest";
    const reportKeys = reportRows
      .filter((report) => report.parentType === expectedParentType)
      .map((report) => report.reportId);
    for (const key of reportKeys) await reports.delete(key);
    await tx.objectStore(storeName).delete(runId);
    await tx.objectStore("deletionReceipts").add({
      receiptId: createOperationId(),
      operationType: "run-delete",
      targetId: runId,
      deletedAt: new Date().toISOString(),
      counts: {
        [storeName]: 1,
        reportSummaries: reportKeys.length,
      },
    });
    await tx.done;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      // The transaction may already be aborted or complete.
    }
    await tx.done.catch(() => undefined);
    toQuotaError(error);
  }
}

export interface StorageInventory {
  sourceManifests: SourceManifestRecord[];
  analysisRuns: import("./schema").AnalysisRunRecord[];
  backtestRuns: import("./schema").BacktestRunRecord[];
  sessionIds: string[];
  deletionReceipts: import("./schema").DeletionReceiptRecord[];
}

async function collectNormalizedSessionIds(
  storeName: "normalizedIndexRows" | "normalizedOptionRows",
  isVisible: (item: NormalizedRecord) => boolean,
  deletingSessions: Set<string>,
): Promise<Set<string>> {
  const db = await openStorageDatabase();
  const tx = db.transaction(storeName, "readonly");
  const sessions = new Set<string>();
  let cursor = await tx.store.openCursor();
  while (cursor) {
    const row = cursor.value;
    if (isVisible(row) && !deletingSessions.has(row.sessionId)) {
      sessions.add(row.sessionId);
    }
    cursor = await cursor.continue();
  }
  await tx.done;
  return sessions;
}

export async function getStorageInventory(): Promise<StorageInventory> {
  const db = await openStorageDatabase();
  const tx = db.transaction(
    [
      "sourceManifests",
      "analysisRuns",
      "backtestRuns",
      "deletionReceipts",
      "operationJournal",
    ],
    "readonly",
  );
  const [
    sourceManifests,
    allAnalysisRuns,
    allBacktestRuns,
    deletionReceipts,
    operations,
  ] = await Promise.all([
    tx.objectStore("sourceManifests").getAll(),
    tx.objectStore("analysisRuns").getAll(),
    tx.objectStore("backtestRuns").getAll(),
    tx.objectStore("deletionReceipts").getAll(),
    tx.objectStore("operationJournal").getAll(),
  ]);
  await tx.done;

  if (
    operations.some(
      (item) => item.operationType === "clear-market-data" && item.status === "active",
    )
  ) {
    return {
      sourceManifests: [],
      analysisRuns: [],
      backtestRuns: [],
      sessionIds: [],
      deletionReceipts: [],
    };
  }

  const activeRestoreBatches = new Set(
    operations
      .filter((item) => item.operationType === "restore" && item.status === "active")
      .map((item) => item.operationId),
  );
  const activeWriteBatches = new Set(
    operations
      .filter(
        (item) =>
          item.operationType === "normalization-write" && item.status === "active",
      )
      .map((item) => item.operationId),
  );
  const isVisible = (item: { restoreBatchId?: string }) =>
    (!item.restoreBatchId || !activeRestoreBatches.has(item.restoreBatchId)) &&
    (!("writeBatchId" in item) ||
      !item.writeBatchId ||
      !activeWriteBatches.has(item.writeBatchId as string));
  const deletingSessions = new Set(
    operations
      .filter(
        (item) => item.operationType === "session-delete" && item.status === "active",
      )
      .map((item) => item.targetSessionId)
      .filter((id): id is string => Boolean(id)),
  );
  const visibleManifests = sourceManifests.filter(
    (item) =>
      isVisible(item) && (!item.sessionId || !deletingSessions.has(item.sessionId)),
  );
  const analysisRuns = allAnalysisRuns.filter(
    (item) => isVisible(item) && !item.sessionIds.some((id) => deletingSessions.has(id)),
  );
  const backtestRuns = allBacktestRuns.filter(
    (item) => isVisible(item) && !item.sessionIds.some((id) => deletingSessions.has(id)),
  );

  const sessions = new Set<string>();
  for (const item of visibleManifests) if (item.sessionId) sessions.add(item.sessionId);
  const [indexSessions, optionSessions] = await Promise.all([
    collectNormalizedSessionIds("normalizedIndexRows", isVisible, deletingSessions),
    collectNormalizedSessionIds("normalizedOptionRows", isVisible, deletingSessions),
  ]);
  for (const id of indexSessions) sessions.add(id);
  for (const id of optionSessions) sessions.add(id);
  for (const item of analysisRuns) for (const id of item.sessionIds) sessions.add(id);
  for (const item of backtestRuns) for (const id of item.sessionIds) sessions.add(id);

  return {
    sourceManifests: visibleManifests,
    analysisRuns,
    backtestRuns,
    sessionIds: [...sessions].sort(),
    deletionReceipts: deletionReceipts.sort((a, b) =>
      b.deletedAt.localeCompare(a.deletedAt),
    ),
  };
}
