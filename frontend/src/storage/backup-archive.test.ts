import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { afterEach, describe, expect, it } from "vitest";
import {
  exportEncryptedBackup,
  MAX_BACKUP_FILE_BYTES,
  verifyBackupArchiveHeader,
} from "./backup-archive";
import { closeStorageDatabase, openStorageDatabase } from "./db";
import { STORAGE_DATABASE_NAME } from "./schema";
import { saveSourceReport, getSourceReport } from "./repository";
import { restoreEncryptedBackup } from "./backup-restore";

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
