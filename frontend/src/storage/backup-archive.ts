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
import { STORAGE_CHUNK_SIZE } from "./schema";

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

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const buffer = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(buffer).set(bytes);
  return buffer;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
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

  if (stores.has("analysisRuns") || stores.has("backtestRuns")) {
    stores.add("normalizedIndexRows");
    stores.add("normalizedOptionRows");
  }

  if (stores.has("reportSummaries")) {
    stores.add("analysisRuns");
    stores.add("backtestRuns");
  }

  return BACKUP_STORE_NAMES.filter((name) => stores.has(name));
}

function makeLengthFrame(length: number): Uint8Array {
  const frame = new Uint8Array(4);
  new DataView(frame.buffer).setUint32(0, length, false);
  return frame;
}

async function createZipBlob(
  archiveManifest: BackupArchiveManifest,
  selectedStores: BackupStoreName[],
  options: BackupExportOptions,
): Promise<Blob> {
  const db = await openStorageDatabase();
  const zipParts: BlobPart[] = [];
  let resolveZip!: (blob: Blob) => void;
  let rejectZip!: (error: Error) => void;
  const zipComplete = new Promise<Blob>((resolve, reject) => {
    resolveZip = resolve;
    rejectZip = reject;
  });
  const zip = new Zip((error, chunk, final) => {
    if (error) {
      rejectZip(error);
      return;
    }
    if (chunk.byteLength > 0) zipParts.push(toArrayBuffer(chunk));
    if (final) resolveZip(new Blob(zipParts, { type: "application/zip" }));
  });

  try {
    const manifestStream = new ZipDeflate("manifest.json", { level: 6 });
    zip.add(manifestStream);
    manifestStream.push(new TextEncoder().encode(JSON.stringify(archiveManifest)), true);

    for (const storeName of selectedStores) {
      if (options.signal?.aborted)
        throw new DOMException("Backup export was cancelled.", "AbortError");
      if (storeName === "sourceFiles") continue;

      const tx = db.transaction(storeName, "readonly");
      const stream = new ZipDeflate("records/" + storeName + ".jsonl", { level: 6 });
      zip.add(stream);
      const encoder = new TextEncoder();
      let cursor = await tx.store.openCursor();
      while (cursor) {
        if (options.signal?.aborted) {
          tx.abort();
          throw new DOMException("Backup export was cancelled.", "AbortError");
        }
        const cleanedRecord = cleanBackupRecord(cursor.value) as Record<string, unknown>;
        const record =
          storeName === "sourceManifests" && !selectedStores.includes("sourceFiles")
            ? { ...cleanedRecord, blobState: "deleted" }
            : cleanedRecord;
        stream.push(encoder.encode(JSON.stringify(record) + "\n"));
        cursor = await cursor.continue();
      }
      stream.push(new Uint8Array(0), true);
      await tx.done;
    }

    if (selectedStores.includes("sourceFiles")) {
      const sourceFiles = await db.getAll("sourceFiles");
      for (const source of sourceFiles) {
        if (options.signal?.aborted) {
          throw new DOMException("Backup export was cancelled.", "AbortError");
        }
        const path = "source-files/" + encodeURIComponent(source.sourceId) + ".blob";
        const stream = new ZipPassThrough(path);
        zip.add(stream);
        for (let offset = 0; offset < source.blob.size; offset += STORAGE_CHUNK_SIZE) {
          if (options.signal?.aborted) {
            throw new DOMException("Backup export was cancelled.", "AbortError");
          }
          const bytes = new Uint8Array(
            await source.blob
              .slice(offset, Math.min(offset + STORAGE_CHUNK_SIZE, source.blob.size))
              .arrayBuffer(),
          );
          stream.push(bytes);
        }
        stream.push(new Uint8Array(0), true);
      }
    }

    zip.end();
  } catch (error) {
    rejectZip(
      error instanceof Error ? error : new Error("Backup archive creation failed."),
    );
  }

  return zipComplete;
}

export function exportEncryptedBackup(
  options: BackupExportOptions,
): Promise<EncryptedBackupExport> {
  return withLocalStorageOperationLock(() =>
    exportEncryptedBackupWithLock(options),
  );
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
    const sourceFiles = selectedStores.includes("sourceFiles")
      ? await db.getAll("sourceFiles")
      : [];
    const sourceManifests = selectedStores.includes("sourceManifests")
      ? await db.getAll("sourceManifests")
      : [];
    const manifestById = new Map(sourceManifests.map((item) => [item.sourceId, item]));
    const fileEntries: BackupArchiveManifest["sourceFiles"] = [];
    for (const source of sourceFiles) {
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
        throw new Error("A source file's recorded size does not match its stored Blob.");
      }
      const sha256 = await sha256Blob(source.blob, { signal: options.signal });
      if (sha256 !== sourceManifest.sha256) {
        throw new Error("A source file's SHA-256 does not match its provenance manifest.");
      }
      fileEntries.push({
        sourceId: source.sourceId,
        path: "source-files/" + encodeURIComponent(source.sourceId) + ".blob",
        byteSize: source.byteSize,
        sha256,
      });
    }
    const storeCounts: Partial<Record<BackupStoreName, number>> = {};
    for (const storeName of selectedStores) {
      storeCounts[storeName] =
        storeName === "sourceFiles" ? sourceFiles.length : await db.count(storeName);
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
  
    options.onProgress?.(
      0,
      sourceFiles.reduce((total, item) => total + item.byteSize, 0),
    );
    const zipBlob = await createZipBlob(archiveManifest, selectedStores, options);
    const encryption = await createBackupEncryptionContext(options.passphrase, archiveId);
    const headerBytes = new TextEncoder().encode(JSON.stringify(encryption.header));
    if (headerBytes.byteLength > 16 * 1024) {
      throw new Error("The backup encryption header is unexpectedly large.");
    }
  
    const outputParts: BlobPart[] = [
      toArrayBuffer(BACKUP_MAGIC),
      toArrayBuffer(makeLengthFrame(headerBytes.byteLength)),
      toArrayBuffer(headerBytes),
    ];
    let completedBytes = 0;
    let chunkIndex = 0;
    for (let offset = 0; offset < zipBlob.size; offset += BACKUP_CHUNK_SIZE) {
      if (options.signal?.aborted) {
        throw new DOMException("Backup export was cancelled.", "AbortError");
      }
      const plaintext = new Uint8Array(
        await zipBlob
          .slice(offset, Math.min(offset + BACKUP_CHUNK_SIZE, zipBlob.size))
          .arrayBuffer(),
      );
      const encrypted = await encryptBackupChunk(encryption, chunkIndex, plaintext);
      outputParts.push(
        toArrayBuffer(makeLengthFrame(encrypted.byteLength)),
        toArrayBuffer(encrypted),
      );
      completedBytes += plaintext.byteLength;
      chunkIndex += 1;
      options.onProgress?.(completedBytes, zipBlob.size);
    }
  
    const blob = new Blob(outputParts, {
      type: "application/vnd.seller-footprints.backup",
    });
    return {
      blob,
      fileName: "seller-footprints-" + new Date().toISOString().slice(0, 10) + ".sfpbackup",
      manifest: archiveManifest,
      encryptionHeader: encryption.header,
    };
  }
  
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
