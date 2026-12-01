import { Unzip, UnzipInflate } from "fflate";
import { openStorageDatabase } from "./db";
import { sha256Blob } from "./hash";
import {
  BACKUP_CHUNK_SIZE,
  decryptBackupChunk,
  restoreBackupEncryptionContext,
} from "./backup-crypto";
import {
  BACKUP_STORE_NAMES,
  MAX_BACKUP_COMPRESSION_RATIO,
  MAX_BACKUP_ENTRY_BYTES,
  MAX_BACKUP_FILE_BYTES,
  MAX_BACKUP_MANIFEST_BYTES,
  MAX_BACKUP_TOTAL_UNCOMPRESSED_BYTES,
  MAX_BACKUP_ZIP_ENTRY_COUNT,
  verifyBackupArchiveHeader,
  type BackupArchiveManifest,
  type BackupStoreName,
} from "./backup-archive";
import { STORAGE_WRITE_BATCH_SIZE } from "./schema";
import {
  isStorageOperationStale,
  supportsCrossTabStorageLocks,
  withLocalStorageOperationLock,
} from "./manager";

const BACKUP_MAGIC = new TextEncoder().encode("SFPBACKUP1\n");
const RESTORE_ROLLBACK_STORES = BACKUP_STORE_NAMES;

interface UnzippedEntry {
  blob: Blob | null;
  size: number;
  final: boolean;
}

export interface BackupRestoreResult {
  archiveId: string;
  restoredCounts: Record<string, number>;
  skippedIdenticalRecords: number;
}

function copyBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function createOperationId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  );
}

function parseStoreName(value: string): Exclude<BackupStoreName, "sourceFiles"> | null {
  const name = value.replace(/^records\//, "").replace(/\.jsonl$/, "");
  if (
    name === "sourceManifests" ||
    name === "normalizedIndexRows" ||
    name === "normalizedOptionRows" ||
    name === "analysisRuns" ||
    name === "backtestRuns" ||
    name === "modelConfigurations" ||
    name === "reportSummaries"
  ) {
    return name;
  }
  return null;
}

function getRecordKey(
  storeName: Exclude<BackupStoreName, "sourceFiles">,
  record: Record<string, unknown>,
): string {
  const keyField = {
    sourceManifests: "sourceId",
    normalizedIndexRows: "rowId",
    normalizedOptionRows: "rowId",
    analysisRuns: "runId",
    backtestRuns: "runId",
    modelConfigurations: "configId",
    reportSummaries: "reportId",
  }[storeName];
  const key = record[keyField];
  if (typeof key !== "string" || !key) {
    throw new Error("A backup record is missing its required " + keyField + ".");
  }
  return key;
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return (
    value !== null && typeof value === "object" && !Array.isArray(value)
  );
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function hasStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => hasText(item));
}

function validateBackupRecord(
  storeName: Exclude<BackupStoreName, "sourceFiles">,
  record: Record<string, unknown>,
): void {
  const requiredText = (field: string) => {
    if (!hasText(record[field])) {
      throw new Error(
        "The backup contains an invalid " +
          storeName +
          " record field: " +
          field +
          ".",
      );
    }
  };
  const requiredObject = (field: string) => {
    if (!isObjectRecord(record[field])) {
      throw new Error(
        "The backup contains an invalid " +
          storeName +
          " record field: " +
          field +
          ".",
      );
    }
  };
  switch (storeName) {
    case "sourceManifests":
      requiredText("sourceId");
      requiredText("originalFileName");
      requiredText("contentType");
      requiredText("importedAt");
      requiredText("updatedAt");
      if (
        !Number.isSafeInteger(record.byteSize) ||
        (record.byteSize as number) < 0 ||
        !/^[0-9a-f]{64}$/i.test(String(record.sha256 ?? "")) ||
        !["present", "deleted"].includes(String(record.blobState)) ||
        !Number.isSafeInteger(record.schemaVersion) ||
        (record.schemaVersion as number) < 1 ||
        (record.sessionId !== undefined && !hasText(record.sessionId))
      ) {
        throw new Error("The backup contains invalid source-manifest metadata.");
      }
      break;
    case "normalizedIndexRows":
    case "normalizedOptionRows":
      requiredText("rowId");
      requiredText("sessionId");
      requiredText("sourceId");
      requiredObject("payload");
      if (
        !Number.isSafeInteger(record.recordVersion) ||
        (record.recordVersion as number) < 1
      ) {
        throw new Error("The backup contains an invalid normalized-record version.");
      }
      break;
    case "analysisRuns":
    case "backtestRuns":
      requiredText("runId");
      requiredText("createdAt");
      requiredObject("result");
      if (
        !hasStringArray(record.sessionIds) ||
        !hasStringArray(record.sourceIds) ||
        !["complete", "incomplete", "invalid"].includes(String(record.status))
      ) {
        throw new Error("The backup contains invalid analysis or backtest run metadata.");
      }
      break;
    case "modelConfigurations":
      requiredText("configId");
      requiredText("name");
      requiredText("createdAt");
      requiredText("updatedAt");
      requiredObject("configuration");
      if (
        !Number.isSafeInteger(record.version) ||
        (record.version as number) < 1
      ) {
        throw new Error("The backup contains an invalid model-configuration version.");
      }
      break;
    case "reportSummaries":
      requiredText("reportId");
      requiredText("parentId");
      requiredText("createdAt");
      requiredObject("summary");
      if (
        !hasStringArray(record.sessionIds) ||
        !["analysis", "backtest"].includes(String(record.parentType))
      ) {
        throw new Error("The backup contains invalid report-summary metadata.");
      }
      break;
  }
}

function withoutRestoreBatch(value: Record<string, unknown>): Record<string, unknown> {
  const rest = { ...value };
  delete rest.restoreBatchId;
  delete rest.writeBatchId;
  return rest;
}

function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return (
      "{" +
      Object.keys(object)
        .filter((key) => key !== "restoreBatchId" && key !== "writeBatchId")
        .sort()
        .map((key) => JSON.stringify(key) + ":" + canonicalJson(object[key]))
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(value) ?? "null";
}

function validateArchiveManifest(value: unknown): BackupArchiveManifest {
  if (!value || typeof value !== "object") {
    throw new Error("The backup archive manifest is missing or invalid.");
  }
  const manifest = value as BackupArchiveManifest;
  if (
    manifest.format !== "SFP-LOCAL-WORKSPACE" ||
    manifest.version !== 1 ||
    manifest.databaseSchemaVersion !== 1 ||
    !manifest.archiveId ||
    !Array.isArray(manifest.includedStores) ||
    !Array.isArray(manifest.sourceFiles) ||
    !manifest.storeCounts
  ) {
    throw new Error("The backup archive manifest is incomplete or unsupported.");
  }
  if (
    manifest.includedStores.some(
      (store) => typeof store !== "string" || !BACKUP_STORE_NAMES.includes(store),
    )
  ) {
    throw new Error("The backup lists an unsupported data store.");
  }
  if (new Set(manifest.includedStores).size !== manifest.includedStores.length) {
    throw new Error("The backup lists a data store more than once.");
  }
  const included = new Set(manifest.includedStores);
  if (
    (included.has("sourceFiles") && !included.has("sourceManifests")) ||
    ((included.has("normalizedIndexRows") || included.has("normalizedOptionRows")) &&
      !included.has("sourceManifests")) ||
    ((included.has("analysisRuns") || included.has("backtestRuns")) &&
      (!included.has("normalizedIndexRows") ||
        !included.has("normalizedOptionRows") ||
        !included.has("sourceManifests"))) ||
    (included.has("reportSummaries") &&
      (!included.has("analysisRuns") ||
        !included.has("backtestRuns") ||
        !included.has("sourceManifests")))
  ) {
    throw new Error("The backup is missing required data dependencies.");
  }
  for (const storeName of manifest.includedStores) {
    const count = manifest.storeCounts[storeName];
    if (!Number.isSafeInteger(count) || (count as number) < 0) {
      throw new Error(
        "The backup contains an invalid record count for " + storeName + ".",
      );
    }
  }
  if (
    (manifest.storeCounts.sourceFiles ?? 0) !== manifest.sourceFiles.length ||
    (!included.has("sourceFiles") && manifest.sourceFiles.length > 0)
  ) {
    throw new Error("The backup's source-file count does not match its manifest.");
  }
  const sourceIds = new Set<string>();
  const paths = new Set<string>();
  for (const item of manifest.sourceFiles) {
    const expectedPath = "source-files/" + encodeURIComponent(item.sourceId) + ".blob";
    if (
      !item.sourceId ||
      item.path !== expectedPath ||
      !Number.isSafeInteger(item.byteSize) ||
      item.byteSize < 0 ||
      item.byteSize > MAX_BACKUP_ENTRY_BYTES ||
      !/^[0-9a-f]{64}$/i.test(item.sha256) ||
      sourceIds.has(item.sourceId) ||
      paths.has(item.path)
    ) {
      throw new Error("The backup source-file manifest contains invalid metadata.");
    }
    sourceIds.add(item.sourceId);
    paths.add(item.path);
  }
  return manifest;
}

async function unzipEncryptedArchive(
  file: Blob,
  passphrase: string,
): Promise<Map<string, UnzippedEntry>> {
  if (file.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error(
      "This backup exceeds the current mobile-safe 128 MB restore limit. Export smaller data groups.",
    );
  }

  const header = await verifyBackupArchiveHeader(file);
  const prefixLength = BACKUP_MAGIC.byteLength + 4;
  const prefix = new Uint8Array(await file.slice(0, prefixLength).arrayBuffer());
  const headerLength = new DataView(prefix.buffer, BACKUP_MAGIC.byteLength, 4).getUint32(
    0,
    false,
  );
  const headerBytes = new Uint8Array(
    await file.slice(prefixLength, prefixLength + headerLength).arrayBuffer(),
  );
  const encryptedHeader = JSON.parse(new TextDecoder().decode(headerBytes));
  if (canonicalJson(encryptedHeader) !== canonicalJson(header)) {
    throw new Error("The backup header could not be verified consistently.");
  }
  const context = await restoreBackupEncryptionContext(passphrase, header);
  const entries = new Map<string, UnzippedEntry>();
  let unzipError: Error | null = null;
  let totalUncompressedBytes = 0;
  let zipBytesReceived = 0;

  const unzipper = new Unzip((stream) => {
    const name = stream.name;
    if (
      !name ||
      name.startsWith("/") ||
      name.includes("\\") ||
      name.split("/").some((part) => part === ".." || part === ".") ||
      !(
        name === "manifest.json" ||
        name.startsWith("records/") ||
        name.startsWith("source-files/")
      )
    ) {
      unzipError = new Error(
        "The backup contains an unsafe or unsupported archive path.",
      );
      stream.terminate();
      return;
    }
    if (entries.has(name) || entries.size >= MAX_BACKUP_ZIP_ENTRY_COUNT) {
      unzipError = new Error(
        "The backup contains duplicate or excessive archive entries.",
      );
      stream.terminate();
      return;
    }

    const chunks: Uint8Array<ArrayBuffer>[] = [];
    const entry: UnzippedEntry = { blob: null, size: 0, final: false };
    entries.set(name, entry);
    stream.ondata = (error, data, final) => {
      if (error) {
        unzipError = error;
        return;
      }
      if (data.byteLength > 0) {
        entry.size += data.byteLength;
        totalUncompressedBytes += data.byteLength;
        if (
          entry.size >
            (name === "manifest.json"
              ? MAX_BACKUP_MANIFEST_BYTES
              : MAX_BACKUP_ENTRY_BYTES) ||
          totalUncompressedBytes > MAX_BACKUP_TOTAL_UNCOMPRESSED_BYTES
        ) {
          unzipError = new Error(
            "The backup expands beyond the mobile-safe archive or compression-ratio limit.",
          );
          stream.terminate();
          return;
        }
        chunks.push(copyBytes(data));
      }
      if (final && !unzipError) {
        entry.blob = new Blob(chunks);
        chunks.length = 0;
        entry.final = true;
      }
    };
    stream.start();
  });
  unzipper.register(UnzipInflate);

  let offset = prefixLength + headerLength;
  let chunkIndex = 0;
  while (offset < file.size) {
    const lengthBytes = new Uint8Array(
      await file.slice(offset, offset + 4).arrayBuffer(),
    );
    if (lengthBytes.byteLength !== 4) {
      throw new Error("The encrypted backup chunk is truncated.");
    }
    const chunkLength = new DataView(lengthBytes.buffer).getUint32(0, false);
    if (chunkLength < 16 || chunkLength > BACKUP_CHUNK_SIZE + 16) {
      throw new Error("The encrypted backup contains an invalid chunk length.");
    }
    offset += 4;
    if (offset + chunkLength > file.size) {
      throw new Error("The encrypted backup ends before its final chunk.");
    }
    const ciphertext = new Uint8Array(
      await file.slice(offset, offset + chunkLength).arrayBuffer(),
    );
    const plaintext = await decryptBackupChunk(context, chunkIndex, ciphertext);
    zipBytesReceived += plaintext.byteLength;
    unzipper.push(plaintext, offset + chunkLength >= file.size);
    if (unzipError) throw unzipError;
    offset += chunkLength;
    chunkIndex += 1;
  }

  if (chunkIndex === 0) {
    throw new Error("The encrypted backup contains no archive data.");
  }
  if (unzipError) throw unzipError;
  if (
    totalUncompressedBytes >
    Math.max(8 * 1024 * 1024, zipBytesReceived * MAX_BACKUP_COMPRESSION_RATIO)
  ) {
    throw new Error("The backup exceeds the supported compression-ratio limit.");
  }
  for (const [name, entry] of entries) {
    if (!entry.final) {
      throw new Error("The archive entry did not finish: " + name);
    }
  }
  return entries;
}

async function* readJsonLines(blob: Blob): AsyncGenerator<Record<string, unknown>> {
  const reader = blob.stream().getReader();
  const decoder = new TextDecoder();
  let pending = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      let newline = pending.indexOf("\n");
      while (newline >= 0) {
        const line = pending.slice(0, newline).trim();
        pending = pending.slice(newline + 1);
        if (line) {
          const record: unknown = JSON.parse(line);
          if (!record || typeof record !== "object" || Array.isArray(record)) {
            throw new Error("The backup contains an invalid record.");
          }
          yield record as Record<string, unknown>;
        }
        newline = pending.indexOf("\n");
      }
      if (done) break;
    }
    if (pending.trim()) {
      const record: unknown = JSON.parse(pending);
      if (!record || typeof record !== "object" || Array.isArray(record)) {
        throw new Error("The backup contains an invalid record.");
      }
      yield record as Record<string, unknown>;
    }
  } finally {
    reader.releaseLock();
  }
}

async function stageRecordBatch(
  storeName: Exclude<BackupStoreName, "sourceFiles">,
  records: Record<string, unknown>[],
  batchId: string,
): Promise<{ inserted: number; skipped: number }> {
  if (records.length === 0) return { inserted: 0, skipped: 0 };
  const db = await openStorageDatabase();
  const tx = db.transaction([storeName, "operationJournal"], "readwrite");
  try {
    const journalStore = tx.objectStore("operationJournal");
    const journal = await journalStore.get(batchId);
    if (!journal || journal.operationType !== "restore" || journal.status !== "active") {
      throw new Error("The backup restore operation is no longer active.");
    }

    const store = tx.objectStore(storeName);
    let inserted = 0;
    let skipped = 0;
    for (const record of records) {
      validateBackupRecord(storeName, record);
      const key = getRecordKey(storeName, record);
      const existing = (await store.get(key)) as unknown as
        | Record<string, unknown>
        | undefined;
      const incoming = withoutRestoreBatch(record);
      if (existing) {
        if (existing.restoreBatchId === batchId) {
          throw new Error(
            "The backup contains a duplicate record ID in " + storeName + ": " + key + ".",
          );
        }
        if (canonicalJson(existing) === canonicalJson(incoming)) {
          skipped += 1;
          continue;
        }
        throw new Error(
          "Restore conflict: " +
            storeName +
            " record " +
            key +
            " already exists with different content.",
        );
      }
      await store.add({ ...incoming, restoreBatchId: batchId } as never);
      inserted += 1;
    }
    journal.counts[storeName] = (journal.counts[storeName] ?? 0) + inserted;
    journal.counts.identicalRecordsSkipped =
      (journal.counts.identicalRecordsSkipped ?? 0) + skipped;
    journal.updatedAt = new Date().toISOString();
    await journalStore.put(journal);
    await tx.done;
    return { inserted, skipped };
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

async function rollbackRestoreBatch(batchId: string): Promise<void> {
  const db = await openStorageDatabase();
  for (const storeName of RESTORE_ROLLBACK_STORES) {
    while (true) {
      const tx = db.transaction([storeName, "operationJournal"], "readwrite");
      const journal = tx.objectStore("operationJournal");
      const operation = await journal.get(batchId);
      if (!operation || operation.operationType !== "restore") {
        await tx.done;
        return;
      }
      const keys = await tx
        .objectStore(storeName)
        .index("by-restore-batch")
        .getAllKeys(batchId, STORAGE_WRITE_BATCH_SIZE);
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
  await db.delete("operationJournal", batchId);
}

export async function rollbackPendingRestoreBatches(force = false): Promise<void> {
  const db = await openStorageDatabase();
  const operations = await db.getAllFromIndex(
    "operationJournal",
    "by-operation-type",
    "restore",
  );
  for (const operation of operations) {
    if (
      operation.status === "active" &&
      (supportsCrossTabStorageLocks() ||
        force ||
        isStorageOperationStale(operation.updatedAt))
    ) {
      await rollbackRestoreBatch(operation.operationId);
    }
  }
}

async function validateRestoreReferences(batchId: string): Promise<void> {
  const db = await openStorageDatabase();
  for (const storeName of ["normalizedIndexRows", "normalizedOptionRows"] as const) {
    const rows = await db.getAllFromIndex(storeName, "by-restore-batch", batchId);
    for (const row of rows) {
      const manifest = await db.get("sourceManifests", row.sourceId);
      if (!manifest) {
        throw new Error(
          "Restore validation failed: a normalized row has no source manifest.",
        );
      }
      if (manifest.sessionId !== row.sessionId) {
        throw new Error(
          "Restore validation failed: a normalized row has a conflicting session association.",
        );
      }
    }
  }

  for (const storeName of ["analysisRuns", "backtestRuns"] as const) {
    const runs = await db.getAllFromIndex(storeName, "by-restore-batch", batchId);
    for (const run of runs) {
      for (const sourceId of run.sourceIds) {
        const manifest = await db.get("sourceManifests", sourceId);
        if (!manifest) {
          throw new Error(
            "Restore validation failed: a run references a missing source manifest.",
          );
        }
        if (manifest.sessionId && !run.sessionIds.includes(manifest.sessionId)) {
          throw new Error(
            "Restore validation failed: a run references a source from an unrelated session.",
          );
        }
      }
    }
  }

  const manifests = await db.getAllFromIndex(
    "sourceManifests",
    "by-restore-batch",
    batchId,
  );
  for (const manifest of manifests) {
    if (
      manifest.blobState === "present" &&
      !(await db.get("sourceFiles", manifest.sourceId))
    ) {
      throw new Error(
        "Restore validation failed: a source manifest marks an original Blob as present, but the Blob is missing.",
      );
    }
  }

  const summaries = await db.getAllFromIndex(
    "reportSummaries",
    "by-restore-batch",
    batchId,
  );
  for (const summary of summaries) {
    const parent =
      summary.parentType === "analysis"
        ? await db.get("analysisRuns", summary.parentId)
        : await db.get("backtestRuns", summary.parentId);
    if (!parent) {
      throw new Error("Restore validation failed: a report summary has no parent run.");
    }
    if (summary.sessionIds.some((sessionId) => !parent.sessionIds.includes(sessionId))) {
      throw new Error(
        "Restore validation failed: a report summary references a session outside its parent run.",
      );
    }
  }
}

async function stageSourceFile(
  entry: UnzippedEntry,
  fileMeta: BackupArchiveManifest["sourceFiles"][number],
  batchId: string,
): Promise<{ inserted: number; skipped: number }> {
  const db = await openStorageDatabase();
  const manifest = await db.get("sourceManifests", fileMeta.sourceId);
  if (!manifest) {
    throw new Error("Restore validation failed: original file has no source manifest.");
  }
  const blob = entry.blob;
  if (!blob) throw new Error("The original source-file entry is empty.");
  if (blob.size !== fileMeta.byteSize) {
    throw new Error(
      "Restore validation failed: original file size does not match its manifest.",
    );
  }
  const digest = await sha256Blob(blob);
  if (digest !== fileMeta.sha256 || digest !== manifest.sha256) {
    throw new Error("Restore validation failed: original file SHA-256 does not match.");
  }

  const existing = await db.get("sourceFiles", fileMeta.sourceId);
  if (existing) {
    const existingDigest = await sha256Blob(existing.blob);
    if (existingDigest !== digest) {
      throw new Error(
        "Restore conflict: source file " +
          fileMeta.sourceId +
          " already exists with different content.",
      );
    }
    const skippedTx = db.transaction("operationJournal", "readwrite");
    const operation = await skippedTx.store.get(batchId);
    if (!operation || operation.status !== "active") {
      skippedTx.abort();
      await skippedTx.done.catch(() => undefined);
      throw new Error("The backup restore operation is no longer active.");
    }
    operation.counts.identicalSourceFilesSkipped =
      (operation.counts.identicalSourceFilesSkipped ?? 0) + 1;
    operation.updatedAt = new Date().toISOString();
    await skippedTx.store.put(operation);
    await skippedTx.done;
    return { inserted: 0, skipped: 1 };
  }

  const tx = db.transaction(["sourceFiles", "operationJournal"], "readwrite");
  try {
    const journal = tx.objectStore("operationJournal");
    const operation = await journal.get(batchId);
    if (!operation || operation.status !== "active") {
      throw new Error("The backup restore operation is no longer active.");
    }
    await tx.objectStore("sourceFiles").add({
      sourceId: fileMeta.sourceId,
      sessionId: manifest.sessionId,
      blob,
      byteSize: blob.size,
      contentType: manifest.contentType,
      storedAt: new Date().toISOString(),
      restoreBatchId: batchId,
    });
    operation.counts.sourceFiles = (operation.counts.sourceFiles ?? 0) + 1;
    operation.updatedAt = new Date().toISOString();
    await journal.put(operation);
    await tx.done;
    return { inserted: 1, skipped: 0 };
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

export function restoreEncryptedBackup(
  file: Blob,
  passphrase: string,
): Promise<BackupRestoreResult> {
  return withLocalStorageOperationLock(() =>
    restoreEncryptedBackupWithLock(file, passphrase),
  );
}

async function restoreEncryptedBackupWithLock(
  file: Blob,
  passphrase: string,
): Promise<BackupRestoreResult> {
  if (file.size > MAX_BACKUP_FILE_BYTES) {
    throw new Error(
      "This backup exceeds the current mobile-safe 128 MB restore limit. Export smaller data groups.",
    );
  }
  const header = await verifyBackupArchiveHeader(file);
  const entries = await unzipEncryptedArchive(file, passphrase);
  const manifestEntry = entries.get("manifest.json");
  if (!manifestEntry)
    throw new Error("The backup does not contain its required manifest.");
  const manifestBytes = manifestEntry.blob?.text();
  if (!manifestBytes) throw new Error("The backup manifest entry is empty.");
  const archiveManifest = validateArchiveManifest(JSON.parse(await manifestBytes));
  if (archiveManifest.archiveId !== header.archiveId) {
    throw new Error("The backup manifest does not match its encryption header.");
  }

  const expectedPaths = new Set<string>(["manifest.json"]);
  for (const storeName of archiveManifest.includedStores) {
    if (storeName !== "sourceFiles") expectedPaths.add("records/" + storeName + ".jsonl");
  }
  for (const sourceFile of archiveManifest.sourceFiles)
    expectedPaths.add(sourceFile.path);
  if (entries.size !== expectedPaths.size) {
    throw new Error("The backup contains unexpected or missing archive entries.");
  }
  for (const path of entries.keys()) {
    if (!expectedPaths.has(path))
      throw new Error("The backup contains an unexpected archive entry.");
  }

  const db = await openStorageDatabase();
  const batchId = createOperationId();
  const now = new Date().toISOString();
  const startTx = db.transaction("operationJournal", "readwrite");
  try {
    const journal = startTx.objectStore("operationJournal");
    const activeOperations = await journal.getAll();
    if (activeOperations.some((operation) => operation.status === "active")) {
      throw new Error(
        "Finish the current local storage, deletion or restore operation before restoring a backup.",
      );
    }
    await journal.add({
      operationId: batchId,
      operationType: "restore",
      status: "active",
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
    throw error;
  }

  const restoredCounts: Record<string, number> = {};
  let skippedIdenticalRecords = 0;
  try {
    for (const storeName of archiveManifest.includedStores) {
      if (storeName === "sourceFiles") continue;
      const entry = entries.get("records/" + storeName + ".jsonl");
      if (!entry) throw new Error("The backup is missing records for " + storeName + ".");
      const parsedStore = parseStoreName("records/" + storeName + ".jsonl");
      if (!parsedStore)
        throw new Error("The backup includes an unsupported record store.");
      const batch: Record<string, unknown>[] = [];
      let parsedCount = 0;
      if (!entry.blob) throw new Error("The backup record entry is empty.");
      for await (const record of readJsonLines(entry.blob)) {
        batch.push(record);
        parsedCount += 1;
        if (batch.length >= STORAGE_WRITE_BATCH_SIZE) {
          const result = await stageRecordBatch(parsedStore, batch, batchId);
          restoredCounts[storeName] = (restoredCounts[storeName] ?? 0) + result.inserted;
          skippedIdenticalRecords += result.skipped;
          batch.length = 0;
        }
      }
      if (batch.length > 0) {
        const result = await stageRecordBatch(parsedStore, batch, batchId);
        restoredCounts[storeName] = (restoredCounts[storeName] ?? 0) + result.inserted;
        skippedIdenticalRecords += result.skipped;
      }
      if (parsedCount !== archiveManifest.storeCounts[storeName]) {
        throw new Error(
          "The backup record count does not match the manifest for " + storeName + ".",
        );
      }
    }

    if (archiveManifest.includedStores.includes("sourceFiles")) {
      for (const sourceFile of archiveManifest.sourceFiles) {
        const entry = entries.get(sourceFile.path);
        if (!entry) throw new Error("The backup is missing an original source file.");
        const result = await stageSourceFile(entry, sourceFile, batchId);
        restoredCounts.sourceFiles = (restoredCounts.sourceFiles ?? 0) + result.inserted;
        skippedIdenticalRecords += result.skipped;
      }
    }

    await validateRestoreReferences(batchId);
    const finalTx = db.transaction("operationJournal", "readwrite");
    const active = await finalTx.store.get(batchId);
    if (!active || active.status !== "active") {
      finalTx.abort();
      await finalTx.done.catch(() => undefined);
      throw new Error("The backup restore operation could not be finalized.");
    }
    await finalTx.store.delete(batchId);
    await finalTx.done;
    return {
      archiveId: archiveManifest.archiveId,
      restoredCounts,
      skippedIdenticalRecords,
    };
  } catch (error) {
    try {
      await rollbackRestoreBatch(batchId);
    } catch {
      // Keep the journal for startup recovery if rollback could not finish.
    }
    throw error;
  }
}
