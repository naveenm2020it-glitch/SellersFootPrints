import { Zip, ZipDeflate, ZipPassThrough } from "fflate";
import { openStorageDatabase } from "./db";
import { sha256Blob } from "./hash";
import { withLocalStorageOperationLock } from "./manager";
import {
  BACKUP_CHUNK_SIZE,
  createBackupEncryptionContext,
  encryptBackupChunk,
  type BackupEncryptionHeader,
} from "./backup-crypto";
import { STORAGE_CHUNK_SIZE, STORAGE_WRITE_BATCH_SIZE } from "./schema";

export type BackupStoreName =
  | "sourceFiles"
  | "sourceManifests"
  | "normalizedIndexRows"
  | "normalizedOptionRows"
  | "analysisRuns"
  | "backtestRuns"
  | "modelConfigurations"
  | "reportSummaries";

export const BACKUP_STORE_NAMES: BackupStoreName[] = [
  "sourceFiles",
  "sourceManifests",
  "normalizedIndexRows",
  "normalizedOptionRows",
  "analysisRuns",
  "backtestRuns",
  "modelConfigurations",
  "reportSummaries",
];

const BACKUP_MAGIC = new TextEncoder().encode("SFPBACKUP1\n");

export const MAX_BACKUP_FILE_BYTES = 128 * 1024 * 1024;
export const MAX_BACKUP_ENTRY_BYTES = 64 * 1024 * 1024;
export const MAX_BACKUP_TOTAL_UNCOMPRESSED_BYTES = 256 * 1024 * 1024;
export const MAX_BACKUP_COMPRESSION_RATIO = 100;
export const MAX_BACKUP_MANIFEST_BYTES = 1024 * 1024;
export const MAX_BACKUP_ZIP_ENTRY_COUNT = 10_000;

export interface BackupArchiveManifest {
  format: "SFP-LOCAL-WORKSPACE";
  version: 1;
  archiveId: string;
  createdAt: string;
  databaseSchemaVersion: number;
  includedStores: BackupStoreName[];
  storeCounts: Partial<Record<BackupStoreName, number>>;
  sourceFiles: Array<{
    sourceId: string;
    path: string;
    byteSize: number;
    sha256: string;
  }>;
}

export interface EncryptedBackupExport {
  blob: Blob;
  fileName: string;
  manifest: BackupArchiveManifest;
  encryptionHeader: BackupEncryptionHeader;
}

export interface BackupExportOptions {
  selectedStores: BackupStoreName[];
  passphrase: string;
  signal?: AbortSignal;
  onProgress?: (completedBytes: number, totalBytes: number) => void;
}

function cleanBackupRecord(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cleanBackupRecord);
  if (value && typeof value === "object") {
    const object = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(object)
        .filter(([key]) => key !== "restoreBatchId" && key !== "writeBatchId")
        .map(([key, item]) => [key, cleanBackupRecord(item)]),
    );
  }
  return value;
}

function copyBytes(bytes: Uint8Array): Uint8Array<ArrayBuffer> {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function* iterateStoreKeys(
  db: Awaited<ReturnType<typeof openStorageDatabase>>,
  storeName: BackupStoreName,
): AsyncGenerator<string> {
  let lastKey: string | undefined;
  while (true) {
    const range =
      lastKey === undefined ? undefined : IDBKeyRange.lowerBound(lastKey, true);
    const keys = await db.getAllKeys(storeName, range, STORAGE_WRITE_BATCH_SIZE);
    if (keys.length === 0) return;
    for (const key of keys) yield key;
    lastKey = keys[keys.length - 1];
  }
}

function createArchiveId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)
  );
}

function resolveStoreDependencies(selected: BackupStoreName[]): BackupStoreName[] {
  const stores = new Set(selected);
  if (stores.size === 0) throw new Error("Select at least one data group to back up.");
  if ([...stores].some((name) => !BACKUP_STORE_NAMES.includes(name))) {
    throw new Error("The selected backup contains an unsupported data group.");
  }

  if (
    stores.has("sourceFiles") ||
    stores.has("normalizedIndexRows") ||
    stores.has("normalizedOptionRows") ||
    stores.has("analysisRuns") ||
    stores.has("backtestRuns") ||
    stores.has("reportSummaries")
  ) {
    stores.add("sourceManifests");
  }

  if (stores.has("reportSummaries")) {
    stores.add("analysisRuns");
    stores.add("backtestRuns");
  }

  if (stores.has("analysisRuns") || stores.has("backtestRuns")) {
    stores.add("normalizedIndexRows");
    stores.add("normalizedOptionRows");
  }

  return BACKUP_STORE_NAMES.filter((name) => stores.has(name));
}

function makeLengthFrame(length: number): Uint8Array<ArrayBuffer> {
  const frame = new Uint8Array(4);
  new DataView(frame.buffer).setUint32(0, length, false);
  return frame;
}

async function createEncryptedBackupBlob(
  archiveManifest: BackupArchiveManifest,
  selectedStores: BackupStoreName[],
  options: BackupExportOptions,
  encryption: Awaited<ReturnType<typeof createBackupEncryptionContext>>,
): Promise<Blob> {
  const db = await openStorageDatabase();
  const headerBytes = new TextEncoder().encode(JSON.stringify(encryption.header));
  if (headerBytes.byteLength > 16 * 1024) {
    throw new Error("The backup encryption header is unexpectedly large.");
  }

  const outputParts: BlobPart[] = [
    BACKUP_MAGIC,
    makeLengthFrame(headerBytes.byteLength),
    headerBytes,
  ];
  let outputBytes = BACKUP_MAGIC.byteLength + 4 + headerBytes.byteLength;
  let zipBytesProduced = 0;
  const manifestBytes = new TextEncoder().encode(JSON.stringify(archiveManifest));
  if (manifestBytes.byteLength > MAX_BACKUP_MANIFEST_BYTES) {
    throw new Error("The backup manifest exceeds the mobile-safe size limit.");
  }
  let totalUncompressedBytes = manifestBytes.byteLength;
  let encryptionQueue = Promise.resolve();
  let chunkIndex = 0;
  let completedBytes = 0;
  let rejectZip!: (error: Error) => void;

  const zipComplete = new Promise<Blob>((resolve, reject) => {
    rejectZip = reject;
    const zip = new Zip((error, chunk, final) => {
      if (error) {
        reject(error);
        return;
      }
      if (chunk.byteLength > 0) {
        zipBytesProduced += chunk.byteLength;
        for (let offset = 0; offset < chunk.byteLength; offset += BACKUP_CHUNK_SIZE) {
          const plaintext = copyBytes(
            chunk.subarray(
              offset,
              Math.min(offset + BACKUP_CHUNK_SIZE, chunk.byteLength),
            ),
          );
          const index = chunkIndex++;
          encryptionQueue = encryptionQueue.then(async () => {
            const encrypted = await encryptBackupChunk(encryption, index, plaintext);
            const framedBytes = 4 + encrypted.byteLength;
            if (outputBytes + framedBytes > MAX_BACKUP_FILE_BYTES) {
              throw new Error(
                "This backup exceeds the mobile-safe 128 MB export limit. Export smaller data groups.",
              );
            }
            outputParts.push(makeLengthFrame(encrypted.byteLength), encrypted);
            outputBytes += framedBytes;
            completedBytes += plaintext.byteLength;
            options.onProgress?.(completedBytes, 0);
          });
        }
      }
      if (final) {
        if (
          totalUncompressedBytes >
          Math.max(8 * 1024 * 1024, zipBytesProduced * MAX_BACKUP_COMPRESSION_RATIO)
        ) {
          reject(new Error("The backup exceeds the supported compression-ratio limit."));
          return;
        }
        void encryptionQueue.then(
          () =>
            resolve(
              new Blob(outputParts, {
                type: "application/vnd.seller-footprints.backup",
              }),
            ),
          (reason) =>
            reject(
              reason instanceof Error ? reason : new Error("Backup encryption failed."),
            ),
        );
      }
    });

    void (async () => {
      try {
        const manifestStream = new ZipDeflate("manifest.json", { level: 6 });
        zip.add(manifestStream);
        manifestStream.push(manifestBytes, true);
        await encryptionQueue;

        for (const storeName of selectedStores) {
          if (options.signal?.aborted) {
            throw new DOMException("Backup export was cancelled.", "AbortError");
          }
          if (storeName === "sourceFiles") continue;

          const stream = new ZipDeflate("records/" + storeName + ".jsonl", { level: 6 });
          zip.add(stream);
          const encoder = new TextEncoder();
          let entryBytes = 0;
          for await (const recordKey of iterateStoreKeys(db, storeName)) {
            if (options.signal?.aborted) {
              throw new DOMException("Backup export was cancelled.", "AbortError");
            }
            const storedRecord = await db.get(storeName, recordKey);
            if (!storedRecord) continue;
            const cleanedRecord = cleanBackupRecord(storedRecord) as Record<
              string,
              unknown
            >;
            const record =
              storeName === "sourceManifests" && !selectedStores.includes("sourceFiles")
                ? { ...cleanedRecord, blobState: "deleted" }
                : cleanedRecord;
            const line = encoder.encode(JSON.stringify(record) + "\n");
            entryBytes += line.byteLength;
            totalUncompressedBytes += line.byteLength;
            if (
              entryBytes > MAX_BACKUP_ENTRY_BYTES ||
              totalUncompressedBytes > MAX_BACKUP_TOTAL_UNCOMPRESSED_BYTES
            ) {
              throw new Error(
                "The backup exceeds the mobile-safe uncompressed data limits. Export smaller data groups.",
              );
            }
            stream.push(line);
            await encryptionQueue;
          }
          stream.push(new Uint8Array(0), true);
          await encryptionQueue;
        }

        if (selectedStores.includes("sourceFiles")) {
          for await (const sourceId of iterateStoreKeys(db, "sourceFiles")) {
            if (options.signal?.aborted) {
              throw new DOMException("Backup export was cancelled.", "AbortError");
            }
            const source = await db.get("sourceFiles", sourceId);
            if (!source) continue;
            if (
              source.blob.size > MAX_BACKUP_ENTRY_BYTES ||
              totalUncompressedBytes + source.blob.size >
                MAX_BACKUP_TOTAL_UNCOMPRESSED_BYTES
            ) {
              throw new Error(
                "The backup exceeds the mobile-safe source-file or total data limit.",
              );
            }
            totalUncompressedBytes += source.blob.size;
            const path = "source-files/" + encodeURIComponent(source.sourceId) + ".blob";
            const stream = new ZipPassThrough(path);
            zip.add(stream);
            for (
              let offset = 0;
              offset < source.blob.size;
              offset += STORAGE_CHUNK_SIZE
            ) {
              if (options.signal?.aborted) {
                throw new DOMException("Backup export was cancelled.", "AbortError");
              }
              const bytes = new Uint8Array(
                await source.blob
                  .slice(offset, Math.min(offset + STORAGE_CHUNK_SIZE, source.blob.size))
                  .arrayBuffer(),
              );
              stream.push(bytes);
              await encryptionQueue;
            }
            stream.push(new Uint8Array(0), true);
            await encryptionQueue;
          }
        }

        zip.end();
      } catch (error) {
        rejectZip(
          error instanceof Error ? error : new Error("Backup archive creation failed."),
        );
      }
    })();
  });

  return zipComplete;
}

export function exportEncryptedBackup(
  options: BackupExportOptions,
): Promise<EncryptedBackupExport> {
  return withLocalStorageOperationLock(() => exportEncryptedBackupWithLock(options));
}

async function exportEncryptedBackupWithLock(
  options: BackupExportOptions,
): Promise<EncryptedBackupExport> {
  const db = await openStorageDatabase();
  const operationId = createArchiveId();
  const now = new Date().toISOString();
  const startTx = db.transaction("operationJournal", "readwrite");
  try {
    const journal = startTx.objectStore("operationJournal");
    const activeOperations = await journal.getAll();
    if (activeOperations.some((operation) => operation.status === "active")) {
      throw new Error(
        "Finish the current local storage, deletion or restore operation before creating a backup.",
      );
    }
    await journal.add({
      operationId,
      operationType: "backup-export",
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

  try {
    const selectedStores = resolveStoreDependencies(options.selectedStores);
    const archiveId = createArchiveId();
    const sourceManifests = selectedStores.includes("sourceManifests")
      ? await db.getAll("sourceManifests")
      : [];
    const manifestById = new Map(sourceManifests.map((item) => [item.sourceId, item]));
    const fileEntries: BackupArchiveManifest["sourceFiles"] = [];
    let sourceFileCount = 0;
    let sourceFileBytes = 0;

    if (selectedStores.includes("sourceFiles")) {
      for await (const sourceId of iterateStoreKeys(db, "sourceFiles")) {
        if (options.signal?.aborted) {
          throw new DOMException("Backup export was cancelled.", "AbortError");
        }
        const source = await db.get("sourceFiles", sourceId);
        if (!source) continue;
        const sourceManifest = manifestById.get(source.sourceId);
        if (!sourceManifest || sourceManifest.blobState !== "present") {
          throw new Error(
            "A source file is missing its active provenance manifest. Backup was stopped.",
          );
        }
        if (
          source.byteSize !== source.blob.size ||
          sourceManifest.byteSize !== source.blob.size
        ) {
          throw new Error(
            "A source file's recorded size does not match its stored Blob.",
          );
        }
        if (
          source.byteSize > MAX_BACKUP_ENTRY_BYTES ||
          sourceFileBytes + source.byteSize > MAX_BACKUP_TOTAL_UNCOMPRESSED_BYTES
        ) {
          throw new Error(
            "The backup exceeds the mobile-safe source-file or total data limit.",
          );
        }
        sourceFileBytes += source.byteSize;
        const sha256 = await sha256Blob(source.blob, { signal: options.signal });
        if (sha256 !== sourceManifest.sha256) {
          throw new Error(
            "A source file's SHA-256 does not match its provenance manifest.",
          );
        }
        fileEntries.push({
          sourceId: source.sourceId,
          path: "source-files/" + encodeURIComponent(source.sourceId) + ".blob",
          byteSize: source.byteSize,
          sha256,
        });
        sourceFileCount += 1;
      }
    }

    if (selectedStores.length + sourceFileCount > MAX_BACKUP_ZIP_ENTRY_COUNT) {
      throw new Error("The backup contains too many archive entries.");
    }

    const storeCounts: Partial<Record<BackupStoreName, number>> = {};
    for (const storeName of selectedStores) {
      storeCounts[storeName] =
        storeName === "sourceFiles" ? sourceFileCount : await db.count(storeName);
    }

    const archiveManifest: BackupArchiveManifest = {
      format: "SFP-LOCAL-WORKSPACE",
      version: 1,
      archiveId,
      createdAt: new Date().toISOString(),
      databaseSchemaVersion: 1,
      includedStores: selectedStores,
      storeCounts,
      sourceFiles: fileEntries,
    };

    options.onProgress?.(0, 0);
    const encryption = await createBackupEncryptionContext(options.passphrase, archiveId);
    const blob = await createEncryptedBackupBlob(
      archiveManifest,
      selectedStores,
      options,
      encryption,
    );
    return {
      blob,
      fileName:
        "seller-footprints-" + new Date().toISOString().slice(0, 10) + ".sfpbackup",
      manifest: archiveManifest,
      encryptionHeader: encryption.header,
    };
  } finally {
    try {
      await db.delete("operationJournal", operationId);
    } catch {
      // Startup recovery removes a stale export journal if local storage is unavailable here.
    }
  }
}

export async function verifyBackupArchiveHeader(
  file: Blob,
): Promise<BackupEncryptionHeader> {
  const minimumSize = BACKUP_MAGIC.byteLength + 4;
  if (file.size < minimumSize)
    throw new Error("The selected file is not a valid Seller Footprints backup.");
  const headerPrefix = new Uint8Array(await file.slice(0, minimumSize).arrayBuffer());
  if (!BACKUP_MAGIC.every((value, index) => headerPrefix[index] === value)) {
    throw new Error(
      "The selected file does not have a Seller Footprints backup signature.",
    );
  }
  const headerLength = new DataView(
    headerPrefix.buffer,
    BACKUP_MAGIC.byteLength,
    4,
  ).getUint32(0, false);
  if (
    headerLength < 2 ||
    headerLength > 16 * 1024 ||
    minimumSize + headerLength > file.size
  ) {
    throw new Error("The backup header length is invalid.");
  }
  const header = JSON.parse(
    await file.slice(minimumSize, minimumSize + headerLength).text(),
  ) as BackupEncryptionHeader;
  if (
    header.format !== "SFPBACKUP" ||
    header.version !== 1 ||
    header.chunkSize !== BACKUP_CHUNK_SIZE
  ) {
    throw new Error("The backup uses an unsupported format.");
  }
  if (!header.archiveId || !header.salt || !header.noncePrefix) {
    throw new Error("The backup header is incomplete.");
  }
  return header;
}

export function backupSha256Hex(value: Uint8Array): string {
  return toHex(value);
}
