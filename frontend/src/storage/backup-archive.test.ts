import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { afterEach, describe, expect, it } from "vitest";
import {
  exportEncryptedBackup,
  verifyBackupArchiveHeader,
} from "./backup-archive";
import { closeStorageDatabase, openStorageDatabase } from "./db";
import { STORAGE_DATABASE_NAME } from "./schema";

afterEach(async () => {
  closeStorageDatabase();
  await deleteDB(STORAGE_DATABASE_NAME);
});

describe("encrypted local backup export", () => {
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

  it("rejects an empty selection and a malformed backup signature", async () => {
    await expect(
      exportEncryptedBackup({
        selectedStores: [],
        passphrase: "correct horse battery staple",
      }),
    ).rejects.toThrow("Select at least one data group");

    await expect(
      verifyBackupArchiveHeader(new Blob(["not-a-backup"])),
    ).rejects.toThrow("does not have a Seller Footprints backup signature");
  });
});
