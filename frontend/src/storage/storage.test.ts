import "fake-indexeddb/auto";
import { deleteDB } from "idb";
import { afterEach, describe, expect, it } from "vitest";
import { closeStorageDatabase, openStorageDatabase } from "./db";
import { sha256Blob } from "./hash";
import { deleteOriginalSourceBlob, getSourceReport, saveNormalizedRows, saveSourceReport } from "./repository";
import { STORAGE_DATABASE_NAME } from "./schema";

afterEach(async () => {
  closeStorageDatabase();
  await deleteDB(STORAGE_DATABASE_NAME);
});

describe("phone-local IndexedDB foundation", () => {
  it("creates the versioned stores and required indexes", async () => {
    const db = await openStorageDatabase();

    expect(db.version).toBe(1);
    expect([...db.objectStoreNames]).toEqual(
      expect.arrayContaining([
        "sourceFiles",
        "sourceManifests",
        "normalizedIndexRows",
        "normalizedOptionRows",
        "analysisRuns",
        "backtestRuns",
        "modelConfigurations",
        "reportSummaries",
        "appMeta",
        "operationJournal",
        "deletionReceipts",
      ]),
    );
    expect([...db.transaction("sourceFiles").store.indexNames]).toContain("by-session-id");
    expect([...db.transaction("analysisRuns").store.indexNames]).toContain("by-session-id");
  });

  it("computes standard SHA-256 from bounded Blob slices", async () => {
    const digest = await sha256Blob(new Blob(["abc"]), { chunkSize: 2 });

    expect(digest).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("stores the original Blob separately from its immutable manifest", async () => {
    const manifest = await saveSourceReport({
      sourceId: "source-1",
      sessionId: "session-1",
      fileName: "synthetic-report.csv",
      blob: new Blob(["synthetic,test"], { type: "text/csv" }),
      reportType: "SYNTHETIC_FIXTURE",
      sessionDate: "2026-01-02",
    });
    const stored = await getSourceReport("source-1");

    expect(manifest.sha256).toBe(
      "f4455642b6e578cde959b5d58b73eb7c4e95ec817d541ea9a382640c8970a5cb",
    );
    expect(stored.file?.blob.size).toBe(14);
    expect(stored.manifest?.blobState).toBe("present");
  });

  it("deletes only the raw Blob and preserves the source manifest", async () => {
    await saveSourceReport({
      sourceId: "source-2",
      sessionId: "session-2",
      fileName: "synthetic-report.csv",
      blob: new Blob(["synthetic"]),
    });

    await deleteOriginalSourceBlob("source-2");
    const stored = await getSourceReport("source-2");

    expect(stored.file).toBeUndefined();
    expect(stored.manifest?.blobState).toBe("deleted");
    expect(stored.manifest?.sha256).toBeTruthy();
  });

  it("writes normalized rows in bounded batches and links the source manifest", async () => {
    await saveSourceReport({
      sourceId: "source-3",
      sessionId: "session-3",
      fileName: "synthetic-report.csv",
      blob: new Blob(["synthetic"]),
    });
    const rows = Array.from({ length: 251 }, (_, index) => ({
      rowId: "row-" + index,
      sessionId: "session-3",
      sourceId: "source-3",
      recordVersion: 1,
      payload: { synthetic: true, index },
    }));

    const written = await saveNormalizedRows("normalizedIndexRows", rows);
    const db = await openStorageDatabase();
    const saved = await db.getAll("normalizedIndexRows");

    expect(written).toBe(251);
    expect(saved).toHaveLength(251);
    expect(saved.every((row) => row.sessionId === "session-3")).toBe(true);
  });
});
