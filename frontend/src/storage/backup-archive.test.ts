import "fake-indexeddb/auto";
import { zipSync } from "fflate";
import { deleteDB } from "idb";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  exportEncryptedBackup,
  MAX_BACKUP_FILE_BYTES,
  verifyBackupArchiveHeader,
} from "./backup-archive";
import { closeStorageDatabase, openStorageDatabase } from "./db";
import { STORAGE_DATABASE_NAME, STORAGE_WRITE_BATCH_SIZE } from "./schema";
import {
  BACKUP_CHUNK_SIZE,
  createBackupEncryptionContext,
  encryptBackupChunk,
} from "./backup-crypto";
import { saveSourceReport, getSourceReport } from "./repository";
import { restoreEncryptedBackup } from "./backup-restore";

const TEST_BACKUP_PASSPHRASE = "correct horse battery staple";

function makeLengthFrame(length: number): Uint8Array<ArrayBuffer> {
  const frame = new Uint8Array(4);
  new DataView(frame.buffer).setUint32(0, length, false);
  return frame;
}

function makeModelManifest(archiveId: string, count = 0): string {
  return JSON.stringify({
    format: "SFP-LOCAL-WORKSPACE",
    version: 1,
    archiveId,
    createdAt: "2026-12-01T00:00:00.000Z",
    databaseSchemaVersion: 1,
    includedStores: ["modelConfigurations"],
    storeCounts: { modelConfigurations: count },
    sourceFiles: [],
  });
}

async function createEncryptedFixture(
  entries: Record<string, string>,
  archiveId = "synthetic-hostile-archive",
): Promise<Blob> {
  const zipEntries = Object.fromEntries(
    Object.entries(entries).map(([name, value]) => [
      name,
      new TextEncoder().encode(value),
    ]),
  );
  const zipBytes = zipSync(zipEntries);
  const plaintext = new Uint8Array(new ArrayBuffer(zipBytes.byteLength));
  plaintext.set(zipBytes);
  const encryption = await createBackupEncryptionContext(
    TEST_BACKUP_PASSPHRASE,
    archiveId,
  );
  const headerBytes = new TextEncoder().encode(JSON.stringify(encryption.header));
  const parts: BlobPart[] = [
    new TextEncoder().encode("SFPBACKUP1\n"),
    makeLengthFrame(headerBytes.byteLength),
    headerBytes,
  ];

  for (
    let offset = 0, chunkIndex = 0;
    offset < plaintext.byteLength;
    offset += BACKUP_CHUNK_SIZE, chunkIndex += 1
  ) {
    const chunk = plaintext.slice(
      offset,
      Math.min(offset + BACKUP_CHUNK_SIZE, plaintext.byteLength),
    );
    const encrypted = await encryptBackupChunk(encryption, chunkIndex, chunk);
    parts.push(makeLengthFrame(encrypted.byteLength), encrypted);
  }

  return new Blob(parts, { type: "application/vnd.seller-footprints.backup" });
}

afterEach(async () => {
  closeStorageDatabase();
  await deleteDB(STORAGE_DATABASE_NAME);
});

describe("encrypted local backup export", () => {
  it("rejects oversized restore files before parsing their archive header", async () => {
    const oversized = Object.defineProperty(new Blob(), "size", {
      value: MAX_BACKUP_FILE_BYTES + 1,
    }) as Blob;

    await expect(
      restoreEncryptedBackup(oversized, "correct horse battery staple"),
    ).rejects.toThrow("mobile-safe 128 MB restore limit");
  });

  it("rejects a truncated encrypted archive without changing existing data", async () => {
    const db = await openStorageDatabase();
    await db.put("modelConfigurations", {
      configId: "preserved-before-truncated-restore",
      version: 1,
      name: "Existing configuration",
      configuration: { preserved: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const backup = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations"],
      passphrase: "correct horse battery staple",
    });
    const truncated = backup.blob.slice(0, backup.blob.size - 5);

    await expect(
      restoreEncryptedBackup(truncated, "correct horse battery staple"),
    ).rejects.toThrow();
    expect(
      await db.get("modelConfigurations", "preserved-before-truncated-restore"),
    ).toBeDefined();
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("exports and restores records across multiple bounded key pages", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    const tx = db.transaction("modelConfigurations", "readwrite");
    for (let index = 0; index < 300; index += 1) {
      await tx.store.put({
        configId: "paged-config-" + String(index).padStart(3, "0"),
        version: 1,
        name: "Paged configuration " + index,
        configuration: { index },
        createdAt: now,
        updatedAt: now,
      });
    }
    await tx.done;

    const backup = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations"],
      passphrase: "correct horse battery staple",
    });
    closeStorageDatabase();
    await deleteDB(STORAGE_DATABASE_NAME);

    const restored = await restoreEncryptedBackup(
      backup.blob,
      "correct horse battery staple",
    );

    expect(restored.restoredCounts.modelConfigurations).toBe(300);
    expect(await (await openStorageDatabase()).count("modelConfigurations")).toBe(300);
  });

  it("restores a highly compressible entry when later entries keep the total ratio safe", async () => {
    const db = await openStorageDatabase();
    const passphrase = "correct horse battery staple";
    const now = new Date().toISOString();
    await db.put("modelConfigurations", {
      configId: "compression-ratio-config",
      version: 1,
      name: "Compression ratio fixture",
      configuration: { payload: "A".repeat(9 * 1024 * 1024) },
      createdAt: now,
      updatedAt: now,
    });
    const sourceBytes = new Uint8Array(9 * 1024 * 1024);
    let seed = 123456789;
    for (let index = 0; index < sourceBytes.length; index += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      sourceBytes[index] = seed >>> 24;
    }
    await saveSourceReport({
      sourceId: "compression-ratio-source",
      sessionId: "compression-ratio-session",
      fileName: "synthetic-random.bin",
      blob: new Blob([sourceBytes]),
    });

    const backup = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations", "sourceFiles"],
      passphrase,
    });
    closeStorageDatabase();
    await deleteDB(STORAGE_DATABASE_NAME);

    const restored = await restoreEncryptedBackup(backup.blob, passphrase);

    expect(restored.restoredCounts.modelConfigurations).toBe(1);
    expect(restored.restoredCounts.sourceFiles).toBe(1);
  });

  it("rejects malformed JSONL without changing the existing workspace", async () => {
    const db = await openStorageDatabase();
    await db.put("modelConfigurations", {
      configId: "preserved-malformed-jsonl",
      version: 1,
      name: "Preserved configuration",
      configuration: { preserved: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const archiveId = "malformed-jsonl-archive";
    const backup = await createEncryptedFixture(
      {
        "manifest.json": makeModelManifest(archiveId, 1),
        "records/modelConfigurations.jsonl": "{not valid JSON}\n",
      },
      archiveId,
    );

    await expect(
      restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE),
    ).rejects.toThrow();
    expect(await db.count("modelConfigurations")).toBe(1);
    expect(
      await db.get("modelConfigurations", "preserved-malformed-jsonl"),
    ).toBeDefined();
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("rejects unexpected archive entries before staging records", async () => {
    const db = await openStorageDatabase();
    const archiveId = "unexpected-entry-archive";
    const backup = await createEncryptedFixture(
      {
        "manifest.json": makeModelManifest(archiveId),
        "records/modelConfigurations.jsonl": "",
        "records/unexpected.jsonl": "",
      },
      archiveId,
    );

    await expect(restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE)).rejects.toThrow(
      "unexpected or missing archive entries",
    );
    expect(await db.count("modelConfigurations")).toBe(0);
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("rejects manifests with missing store dependencies", async () => {
    const archiveId = "missing-dependencies-archive";
    const manifest = JSON.stringify({
      format: "SFP-LOCAL-WORKSPACE",
      version: 1,
      archiveId,
      createdAt: "2026-12-01T00:00:00.000Z",
      databaseSchemaVersion: 1,
      includedStores: ["analysisRuns"],
      storeCounts: { analysisRuns: 0 },
      sourceFiles: [],
    });
    const backup = await createEncryptedFixture({ "manifest.json": manifest }, archiveId);

    await expect(restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE)).rejects.toThrow(
      "missing required data dependencies",
    );
  });

  it("rejects unsupported database schema versions", async () => {
    const archiveId = "unsupported-schema-archive";
    const manifest = JSON.stringify({
      format: "SFP-LOCAL-WORKSPACE",
      version: 1,
      archiveId,
      createdAt: "2026-12-01T00:00:00.000Z",
      databaseSchemaVersion: 2,
      includedStores: ["modelConfigurations"],
      storeCounts: { modelConfigurations: 0 },
      sourceFiles: [],
    });
    const backup = await createEncryptedFixture({ "manifest.json": manifest }, archiveId);

    await expect(restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE)).rejects.toThrow(
      "incomplete or unsupported",
    );
  });

  it("rejects duplicate source-file paths in the archive manifest", async () => {
    const archiveId = "duplicate-source-path-archive";
    const sourceFile = {
      sourceId: "duplicate-source",
      path: "source-files/duplicate-source.blob",
      byteSize: 5,
      sha256: "0".repeat(64),
    };
    const manifest = JSON.stringify({
      format: "SFP-LOCAL-WORKSPACE",
      version: 1,
      archiveId,
      createdAt: "2026-12-01T00:00:00.000Z",
      databaseSchemaVersion: 1,
      includedStores: ["sourceFiles", "sourceManifests"],
      storeCounts: { sourceFiles: 2, sourceManifests: 0 },
      sourceFiles: [sourceFile, sourceFile],
    });
    const backup = await createEncryptedFixture({ "manifest.json": manifest }, archiveId);

    await expect(restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE)).rejects.toThrow(
      "invalid metadata",
    );
  });

  it("rejects source Blobs whose SHA-256 differs from the manifest", async () => {
    const db = await openStorageDatabase();
    const archiveId = "source-hash-mismatch-archive";
    const sourceId = "source-hash-mismatch";
    const now = "2026-12-01T00:00:00.000Z";
    const wrongHash = "0".repeat(64);
    const sourceManifest = {
      sourceId,
      sessionId: "source-hash-session",
      originalFileName: "synthetic.csv",
      contentType: "text/csv",
      byteSize: 5,
      sha256: wrongHash,
      blobState: "present",
      importedAt: now,
      updatedAt: now,
      schemaVersion: 1,
    };
    const manifest = JSON.stringify({
      format: "SFP-LOCAL-WORKSPACE",
      version: 1,
      archiveId,
      createdAt: now,
      databaseSchemaVersion: 1,
      includedStores: ["sourceFiles", "sourceManifests"],
      storeCounts: { sourceFiles: 1, sourceManifests: 1 },
      sourceFiles: [
        {
          sourceId,
          path: "source-files/" + encodeURIComponent(sourceId) + ".blob",
          byteSize: 5,
          sha256: wrongHash,
        },
      ],
    });
    const backup = await createEncryptedFixture(
      {
        "manifest.json": manifest,
        "records/sourceManifests.jsonl": JSON.stringify(sourceManifest) + "\n",
        ["source-files/" + encodeURIComponent(sourceId) + ".blob"]: "wrong",
      },
      archiveId,
    );

    await expect(restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE)).rejects.toThrow(
      "SHA-256 does not match",
    );
    expect(await db.count("sourceFiles")).toBe(0);
    expect(await db.count("sourceManifests")).toBe(0);
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("rejects oversized encryption headers before reading their contents", async () => {
    const archiveId = "oversized-header-archive";
    const backup = await createEncryptedFixture(
      {
        "manifest.json": makeModelManifest(archiveId),
        "records/modelConfigurations.jsonl": "",
      },
      archiveId,
    );
    const magic = new TextEncoder().encode("SFPBACKUP1\n");
    const oversizedHeader = new Blob([
      magic,
      makeLengthFrame(16 * 1024 + 1),
      backup.slice(magic.byteLength + 4),
    ]);

    await expect(
      restoreEncryptedBackup(oversizedHeader, TEST_BACKUP_PASSPHRASE),
    ).rejects.toThrow("header");
  });

  it("rejects highly compressed archives that exceed the aggregate ratio limit", async () => {
    const archiveId = "compression-bomb-archive";
    const backup = await createEncryptedFixture(
      {
        "manifest.json": makeModelManifest(archiveId),
        "records/modelConfigurations.jsonl": "A".repeat(9 * 1024 * 1024),
      },
      archiveId,
    );

    await expect(restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE)).rejects.toThrow(
      "compression-ratio limit",
    );
  });

  it("rejects unsupported encryption header versions and invalid chunk lengths", async () => {
    const archiveId = "invalid-header-archive";
    const backup = await createEncryptedFixture(
      {
        "manifest.json": makeModelManifest(archiveId),
        "records/modelConfigurations.jsonl": "",
      },
      archiveId,
    );
    const magic = new TextEncoder().encode("SFPBACKUP1\n");
    const prefix = magic.byteLength + 4;
    const prefixBytes = new Uint8Array(
      await backup.slice(magic.byteLength, prefix).arrayBuffer(),
    );
    const headerLength = new DataView(prefixBytes.buffer).getUint32(0, false);
    const headerBytes = new Uint8Array(
      await backup.slice(prefix, prefix + headerLength).arrayBuffer(),
    );
    const header = JSON.parse(new TextDecoder().decode(headerBytes));
    header.version = 2;
    const unsupportedHeader = new Blob([
      magic,
      makeLengthFrame(new TextEncoder().encode(JSON.stringify(header)).byteLength),
      new TextEncoder().encode(JSON.stringify(header)),
      backup.slice(prefix + headerLength),
    ]);

    await expect(
      restoreEncryptedBackup(unsupportedHeader, TEST_BACKUP_PASSPHRASE),
    ).rejects.toThrow("unsupported format");

    const frameOffset = prefix + headerLength;
    const invalidChunkLength = new Blob([
      backup.slice(0, frameOffset),
      makeLengthFrame(BACKUP_CHUNK_SIZE + 17),
      backup.slice(frameOffset + 4),
    ]);
    await expect(
      restoreEncryptedBackup(invalidChunkLength, TEST_BACKUP_PASSPHRASE),
    ).rejects.toThrow("invalid chunk length");
  });

  it("rolls back earlier restore batches when a later batch hits quota", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    for (let index = 0; index < STORAGE_WRITE_BATCH_SIZE + 1; index += 1) {
      await db.put("modelConfigurations", {
        configId: "quota-restore-" + index,
        version: 1,
        name: "Synthetic model " + index,
        configuration: { index },
        createdAt: now,
        updatedAt: now,
      });
    }
    const backup = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations"],
      passphrase: TEST_BACKUP_PASSPHRASE,
    });
    closeStorageDatabase();
    await deleteDB(STORAGE_DATABASE_NAME);
    const restoredDb = await openStorageDatabase();
    const originalAdd = IDBObjectStore.prototype.add;
    let modelAdds = 0;
    const addSpy = vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (
        this.name === "modelConfigurations" &&
        ++modelAdds === STORAGE_WRITE_BATCH_SIZE + 1
      ) {
        throw new DOMException("Synthetic quota failure", "QuotaExceededError");
      }
      return originalAdd.call(this, value, key);
    });

    try {
      await expect(
        restoreEncryptedBackup(backup.blob, TEST_BACKUP_PASSPHRASE),
      ).rejects.toMatchObject({ name: "QuotaExceededError" });
    } finally {
      addSpy.mockRestore();
    }

    expect(await restoredDb.count("modelConfigurations")).toBe(0);
    expect(await restoredDb.count("operationJournal")).toBe(0);
  });

  it("adds required provenance and input stores for selected analysis data", async () => {
    const db = await openStorageDatabase();
    const result = await exportEncryptedBackup({
      selectedStores: ["analysisRuns"],
      passphrase: "correct horse battery staple",
    });
    const header = await verifyBackupArchiveHeader(result.blob);

    expect(result.fileName.endsWith(".sfpbackup")).toBe(true);
    expect(result.blob.size).toBeGreaterThan(0);
    expect(header.format).toBe("SFPBACKUP");
    expect(result.manifest.includedStores).toContain("analysisRuns");
    expect(result.manifest.includedStores).toContain("sourceManifests");
    expect(result.manifest.includedStores).toContain("normalizedIndexRows");
    expect(result.manifest.includedStores).toContain("normalizedOptionRows");
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("includes transitive dependencies when only report summaries are selected", async () => {
    const result = await exportEncryptedBackup({
      selectedStores: ["reportSummaries"],
      passphrase: "correct horse battery staple",
    });

    expect(result.manifest.includedStores).toContain("reportSummaries");
    expect(result.manifest.includedStores).toContain("analysisRuns");
    expect(result.manifest.includedStores).toContain("backtestRuns");
    expect(result.manifest.includedStores).toContain("normalizedIndexRows");
    expect(result.manifest.includedStores).toContain("normalizedOptionRows");
    expect(result.manifest.includedStores).toContain("sourceManifests");
    await expect(
      restoreEncryptedBackup(result.blob, "correct horse battery staple"),
    ).resolves.toMatchObject({ archiveId: result.manifest.archiveId });
  });

  it("includes selected model configuration records", async () => {
    const db = await openStorageDatabase();
    await db.put("modelConfigurations", {
      configId: "model-backup-test",
      version: 1,
      name: "Synthetic configuration",
      configuration: { synthetic: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const result = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations"],
      passphrase: "correct horse battery staple",
    });

    expect(result.manifest.includedStores).toEqual(["modelConfigurations"]);
    expect(result.manifest.storeCounts.modelConfigurations).toBe(1);
  });

  it("restores a selected encrypted backup without overwriting existing data", async () => {
    const db = await openStorageDatabase();
    await saveSourceReport({
      sourceId: "backup-source-1",
      sessionId: "backup-session-1",
      fileName: "synthetic.csv",
      blob: new Blob(["synthetic backup report"], { type: "text/csv" }),
      reportType: "SYNTHETIC_FIXTURE",
      sessionDate: "2026-01-05",
    });
    await db.put("modelConfigurations", {
      configId: "backup-model-1",
      version: 1,
      name: "Synthetic model",
      configuration: { synthetic: true },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const backup = await exportEncryptedBackup({
      selectedStores: ["sourceFiles", "modelConfigurations"],
      passphrase: "correct horse battery staple",
    });
    closeStorageDatabase();
    await deleteDB(STORAGE_DATABASE_NAME);

    const restoredDb = await openStorageDatabase();
    const result = await restoreEncryptedBackup(
      backup.blob,
      "correct horse battery staple",
    );
    const restoredSource = await getSourceReport("backup-source-1");

    expect(result.restoredCounts.sourceFiles).toBe(1);
    expect(result.restoredCounts.sourceManifests).toBe(1);
    expect(await restoredDb.count("sourceFiles")).toBe(1);
    expect(await restoredDb.count("modelConfigurations")).toBe(1);
    expect(restoredSource.file?.blob.size).toBe(23);
    expect(restoredSource.manifest?.blobState).toBe("present");
    expect(await restoredDb.count("operationJournal")).toBe(0);
  });

  it("skips exact duplicates when the same backup is restored more than once", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("modelConfigurations", {
      configId: "existing-model",
      version: 1,
      name: "Existing",
      configuration: { stable: true },
      createdAt: now,
      updatedAt: now,
    });
    const backup = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations"],
      passphrase: "correct horse battery staple",
    });

    const first = await restoreEncryptedBackup(
      backup.blob,
      "correct horse battery staple",
    );
    const second = await restoreEncryptedBackup(
      backup.blob,
      "correct horse battery staple",
    );

    expect(first.restoredCounts.modelConfigurations).toBe(0);
    expect(first.skippedIdenticalRecords).toBe(1);
    expect(second.skippedIdenticalRecords).toBe(1);
    expect(await db.count("modelConfigurations")).toBe(1);
  });

  it("refuses to back up a Blob that no longer matches its source manifest", async () => {
    const db = await openStorageDatabase();
    await saveSourceReport({
      sourceId: "tampered-source",
      sessionId: "tampered-session",
      fileName: "synthetic.csv",
      blob: new Blob(["original synthetic report"]),
    });
    const stored = await db.get("sourceFiles", "tampered-source");
    if (!stored) throw new Error("Synthetic source record was not saved.");
    await db.put("sourceFiles", {
      ...stored,
      blob: new Blob(["modified synthetic report"]),
      byteSize: 25,
    });

    await expect(
      exportEncryptedBackup({
        selectedStores: ["sourceFiles"],
        passphrase: "correct horse battery staple",
      }),
    ).rejects.toThrow("SHA-256 does not match");
  });

  it("blocks backup export while a normalized write is staged", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("operationJournal", {
      operationId: "active-write",
      operationType: "normalization-write",
      status: "active",
      targetSessionId: "session-active",
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    });

    await expect(
      exportEncryptedBackup({
        selectedStores: ["normalizedIndexRows"],
        passphrase: "correct horse battery staple",
      }),
    ).rejects.toThrow("Finish the current local storage");
  });

  it("rejects conflicting IDs without overwriting existing workspace records", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("modelConfigurations", {
      configId: "conflicting-model",
      version: 1,
      name: "Backup version",
      configuration: { source: "backup" },
      createdAt: now,
      updatedAt: now,
    });
    const backup = await exportEncryptedBackup({
      selectedStores: ["modelConfigurations"],
      passphrase: "correct horse battery staple",
    });
    await db.put("modelConfigurations", {
      configId: "conflicting-model",
      version: 1,
      name: "Local version",
      configuration: { source: "local" },
      createdAt: now,
      updatedAt: now,
    });

    await expect(
      restoreEncryptedBackup(backup.blob, "correct horse battery staple"),
    ).rejects.toThrow("Restore conflict");

    const existing = await db.get("modelConfigurations", "conflicting-model");
    expect(existing?.name).toBe("Local version");
    expect(existing?.configuration).toEqual({ source: "local" });
    expect(await db.count("operationJournal")).toBe(0);
  });

  it(
    "rejects records that do not match the declared store schema",
    async () => {
      const db = await openStorageDatabase();
      const archiveId = "invalid-record-schema-archive";
      const invalidRecord = JSON.stringify({
        configId: "invalid-model",
        version: 1,
        name: "",
        configuration: [],
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      });
      const backup = await createEncryptedFixture(
        {
          "manifest.json": makeModelManifest(archiveId, 1),
          "records/modelConfigurations.jsonl": invalidRecord + "\n",
        },
        archiveId,
      );

      await expect(
        restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE),
      ).rejects.toThrow("invalid modelConfigurations record field");
      expect(await db.count("modelConfigurations")).toBe(0);
      expect(await db.count("operationJournal")).toBe(0);
    },
  );

  it(
    "rejects normalized rows whose source manifest has no matching session",
    async () => {
      const db = await openStorageDatabase();
      const archiveId = "mismatched-session-reference-archive";
      const now = "2026-12-01T00:00:00.000Z";
      const sourceManifest = {
        sourceId: "sessionless-source",
        originalFileName: "synthetic.csv",
        contentType: "text/csv",
        byteSize: 5,
        sha256: "0".repeat(64),
        blobState: "deleted",
        importedAt: now,
        updatedAt: now,
        schemaVersion: 1,
      };
      const normalizedRow = {
        rowId: "orphaned-normalized-row",
        sessionId: "unrelated-session",
        sourceId: "sessionless-source",
        recordVersion: 1,
        payload: { synthetic: true },
      };
      const manifest = JSON.stringify({
        format: "SFP-LOCAL-WORKSPACE",
        version: 1,
        archiveId,
        createdAt: now,
        databaseSchemaVersion: 1,
        includedStores: ["sourceManifests", "normalizedIndexRows"],
        storeCounts: { sourceManifests: 1, normalizedIndexRows: 1 },
        sourceFiles: [],
      });
      const backup = await createEncryptedFixture(
        {
          "manifest.json": manifest,
          "records/sourceManifests.jsonl": JSON.stringify(sourceManifest) + "\n",
          "records/normalizedIndexRows.jsonl": JSON.stringify(normalizedRow) + "\n",
        },
        archiveId,
      );

      await expect(
        restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE),
      ).rejects.toThrow("conflicting session association");
      expect(await db.count("sourceManifests")).toBe(0);
      expect(await db.count("normalizedIndexRows")).toBe(0);
      expect(await db.count("operationJournal")).toBe(0);
    },
  );

  it(
    "rejects duplicate record IDs inside one backup without changing the workspace",
    async () => {
      const db = await openStorageDatabase();
      const archiveId = "duplicate-record-id-archive";
      const now = "2026-12-01T00:00:00.000Z";
      const record = JSON.stringify({
        configId: "duplicate-config",
        version: 1,
        name: "Synthetic duplicate",
        configuration: { value: 1 },
        createdAt: now,
        updatedAt: now,
      });
      const backup = await createEncryptedFixture(
        {
          "manifest.json": makeModelManifest(archiveId, 2),
          "records/modelConfigurations.jsonl": record + "\n" + record + "\n",
        },
        archiveId,
      );

      await expect(
        restoreEncryptedBackup(backup, TEST_BACKUP_PASSPHRASE),
      ).rejects.toThrow("duplicate record ID");
      expect(await db.count("modelConfigurations")).toBe(0);
      expect(await db.count("operationJournal")).toBe(0);
    },
  );

  it("rejects an empty selection and a malformed backup signature", async () => {
    await expect(
      exportEncryptedBackup({
        selectedStores: [],
        passphrase: "correct horse battery staple",
      }),
    ).rejects.toThrow("Select at least one data group");

    await expect(verifyBackupArchiveHeader(new Blob(["X".repeat(15)]))).rejects.toThrow(
      "does not have a Seller Footprints backup signature",
    );
  });
});
