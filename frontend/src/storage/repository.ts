import type { IDBPObjectStore } from "idb";
import { openStorageDatabase } from "./db";
import { sha256Blob } from "./hash";
import {
  StorageOperationBlockedError,
  StorageQuotaExceededError,
  isQuotaExceededError,
} from "./manager";
import {
  STORAGE_WRITE_BATCH_SIZE,
  type OperationJournalRecord,
  type NormalizedRecord,
  type SourceFileRecord,
  type SourceManifestRecord,
  type StorageDatabase,
} from "./schema";

type JournalStore = IDBPObjectStore<
  StorageDatabase,
  Array<"sourceFiles" | "sourceManifests" | "operationJournal">,
  "operationJournal",
  "readwrite"
>;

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

async function assertStorageWritable(
  journalStore: JournalStore,
  sessionIds: string[] = [],
) {
  const activeClearOperations = await journalStore
    .index("by-operation-type")
    .getAll("clear-market-data");
  if (activeClearOperations.some((item) => item.status === "active")) {
    throw new StorageOperationBlockedError(
      "Market-data storage is being cleared. Try again after it finishes.",
    );
  }

  for (const sessionId of new Set(sessionIds.filter(Boolean))) {
    const operations = await journalStore
      .index("by-target-session")
      .getAll(sessionId);
    if (
      operations.some(
        (item: OperationJournalRecord) =>
          item.operationType === "session-delete" && item.status === "active",
      )
    ) {
      throw new StorageOperationBlockedError(
        "This session is being deleted. Wait until deletion finishes.",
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

export async function deleteOriginalSourceBlob(sourceId: string): Promise<void> {
  const db = await openStorageDatabase();
  const tx = db.transaction(
    ["sourceFiles", "sourceManifests", "operationJournal"],
    "readwrite",
  );

  try {
    const manifests = tx.objectStore("sourceManifests");
    const manifest = await manifests.get(sourceId);
    if (!manifest) throw new Error("The source report manifest was not found.");
    await assertStorageWritable(tx.objectStore("operationJournal"), [
      manifest.sessionId ?? "",
    ]);

    await tx.objectStore("sourceFiles").delete(sourceId);
    await manifests.put({
      ...manifest,
      blobState: "deleted",
      updatedAt: new Date().toISOString(),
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

export async function saveNormalizedRows(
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

  const db = await openStorageDatabase();
  let written = 0;
  for (let offset = 0; offset < rows.length; offset += STORAGE_WRITE_BATCH_SIZE) {
    const batch = rows.slice(offset, offset + STORAGE_WRITE_BATCH_SIZE);
    const tx = db.transaction(
      [storeName, "sourceManifests", "operationJournal"],
      "readwrite",
    );
    try {
      await assertStorageWritable(tx.objectStore("operationJournal"), sessionIds);
      const manifests = tx.objectStore("sourceManifests");
      const sourceIds = [...new Set(batch.map((row) => row.sourceId))];
      for (const sourceId of sourceIds) {
        const manifest = await manifests.get(sourceId);
        if (!manifest) {
          throw new Error("A normalized row references a missing source manifest.");
        }
        if (manifest.sessionId && manifest.sessionId !== sessionIds[0]) {
          throw new Error("A normalized row references a source from another session.");
        }
        if (!manifest.sessionId) {
          await manifests.put({
            ...manifest,
            sessionId: sessionIds[0],
            updatedAt: new Date().toISOString(),
          });
        }
      }
      const store = tx.objectStore(storeName);
      for (const row of batch) await store.put(row);
      await tx.done;
      written += batch.length;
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
  return written;
}
