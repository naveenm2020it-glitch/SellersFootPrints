import "fake-indexeddb/auto";
import { deleteDB, openDB } from "idb";
import { afterEach, describe, expect, it, vi } from "vitest";
import { closeStorageDatabase, openStorageDatabase } from "./db";
import { sha256Blob } from "./hash";
import {
  clearMarketData,
  deleteAnalysisRun,
  deleteOriginalSourceBlob,
  deleteSessionData,
  getSourceReport,
  getStorageInventory,
  resumePendingSessionDeletions,
  saveNormalizedRows,
  saveSourceReport,
} from "./repository";
import { StorageOperationBlockedError, StorageQuotaExceededError } from "./manager";
import { STORAGE_DATABASE_NAME, STORAGE_WRITE_BATCH_SIZE } from "./schema";

afterEach(async () => {
  closeStorageDatabase();
  await deleteDB(STORAGE_DATABASE_NAME);
  vi.unstubAllGlobals();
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
    expect([...db.transaction("sourceFiles").store.indexNames]).toContain(
      "by-session-id",
    );
    expect([...db.transaction("analysisRuns").store.indexNames]).toContain(
      "by-session-id",
    );
  });

  it("notifies when another open tab blocks a database upgrade", async () => {
    const eventTarget = new EventTarget();
    vi.stubGlobal("window", eventTarget);
    const appDatabase = await openStorageDatabase();
    const blockingDatabase = await openDB(STORAGE_DATABASE_NAME, 1);
    const blockedEvent = new Promise<void>((resolve) => {
      eventTarget.addEventListener("seller-footprints-db-blocked", () => resolve(), {
        once: true,
      });
    });
    const upgrade = openDB(STORAGE_DATABASE_NAME, 2, {
      upgrade(database) {
        database.createObjectStore("migrationProbe");
      },
    });

    try {
      await blockedEvent;
      blockingDatabase.close();
      const upgradedDatabase = await upgrade;
      expect(upgradedDatabase.version).toBe(2);
      upgradedDatabase.close();
      expect(appDatabase.version).toBe(1);
    } finally {
      blockingDatabase.close();
      closeStorageDatabase();
      vi.unstubAllGlobals();
    }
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

  it("retains local records after closing and reopening the database connection", async () => {
    await saveSourceReport({
      sourceId: "reopened-source",
      sessionId: "reopened-session",
      fileName: "synthetic.csv",
      blob: new Blob(["synthetic persistence fixture"]),
    });

    closeStorageDatabase();
    const reopenedDatabase = await openStorageDatabase();
    const report = await getSourceReport("reopened-source");

    expect(reopenedDatabase.version).toBe(1);
    expect(report.file?.blob.size).toBe(29);
    expect(report.manifest?.sessionId).toBe("reopened-session");
  });

  it("deletes only the raw Blob and preserves the source manifest", async () => {
    await saveSourceReport({
      sourceId: "source-2",
      sessionId: "session-2",
      fileName: "synthetic-report.csv",
      blob: new Blob(["synthetic"]),
    });
    const db = await openStorageDatabase();
    await db.put("normalizedIndexRows", {
      rowId: "source-2-row",
      sessionId: "session-2",
      sourceId: "source-2",
      recordVersion: 1,
      payload: { synthetic: true },
    });

    await deleteOriginalSourceBlob("source-2");
    const stored = await getSourceReport("source-2");

    expect(stored.file).toBeUndefined();
    expect(stored.manifest?.blobState).toBe("deleted");
    expect(stored.manifest?.sha256).toBeTruthy();
    expect(await db.count("normalizedIndexRows")).toBe(1);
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

  it("collects session IDs from normalized rows for the storage inventory", async () => {
    await saveSourceReport({
      sourceId: "inventory-source",
      sessionId: "inventory-session",
      fileName: "synthetic.csv",
      blob: new Blob(["synthetic"]),
    });
    await saveNormalizedRows("normalizedIndexRows", [
      {
        rowId: "inventory-row",
        sessionId: "inventory-session",
        sourceId: "inventory-source",
        recordVersion: 1,
        payload: { synthetic: true },
      },
    ]);

    const inventory = await getStorageInventory();

    expect(inventory.sessionIds).toContain("inventory-session");
    expect(inventory.sourceManifests).toHaveLength(1);
  });

  it("rolls back every staged normalized batch when a later batch conflicts", async () => {
    const db = await openStorageDatabase();
    await saveSourceReport({
      sourceId: "atomic-source",
      sessionId: "atomic-session",
      fileName: "synthetic.csv",
      blob: new Blob(["synthetic"]),
    });
    await db.put("normalizedIndexRows", {
      rowId: "conflict-row",
      sessionId: "atomic-session",
      sourceId: "atomic-source",
      recordVersion: 1,
      payload: { preexisting: true },
    });
    const rows = Array.from({ length: 251 }, (_, index) => ({
      rowId: index === 250 ? "conflict-row" : "staged-row-" + index,
      sessionId: "atomic-session",
      sourceId: "atomic-source",
      recordVersion: 1,
      payload: { synthetic: true, index },
    }));

    await expect(saveNormalizedRows("normalizedIndexRows", rows)).rejects.toMatchObject({
      name: "ConstraintError",
    });

    const saved = await db.getAll("normalizedIndexRows");
    expect(saved).toHaveLength(1);
    expect(saved[0].rowId).toBe("conflict-row");
    expect(saved[0].payload).toEqual({ preexisting: true });
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("does not leave a partial source report when storage quota is exceeded", async () => {
    const db = await openStorageDatabase();
    const originalAdd = IDBObjectStore.prototype.add;
    const addSpy = vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (this.name === "sourceManifests") {
        throw new DOMException("Synthetic quota failure", "QuotaExceededError");
      }
      return originalAdd.call(this, value, key);
    });

    try {
      await expect(
        saveSourceReport({
          sourceId: "quota-source",
          sessionId: "quota-session",
          fileName: "synthetic.csv",
          blob: new Blob(["synthetic"]),
        }),
      ).rejects.toBeInstanceOf(StorageQuotaExceededError);
      expect(await db.count("sourceFiles")).toBe(0);
      expect(await db.count("sourceManifests")).toBe(0);
    } finally {
      addSpy.mockRestore();
    }
  });

  it("rolls back earlier normalized batches when a later batch hits quota", async () => {
    const db = await openStorageDatabase();
    await saveSourceReport({
      sourceId: "quota-normalized-source",
      sessionId: "quota-normalized-session",
      fileName: "synthetic.csv",
      blob: new Blob(["synthetic"]),
    });
    const originalAdd = IDBObjectStore.prototype.add;
    let normalizedAdds = 0;
    const addSpy = vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
      key?: IDBValidKey,
    ) {
      if (
        this.name === "normalizedIndexRows" &&
        ++normalizedAdds === STORAGE_WRITE_BATCH_SIZE + 1
      ) {
        throw new DOMException("Synthetic quota failure", "QuotaExceededError");
      }
      return originalAdd.call(this, value, key);
    });
    const rows = Array.from({ length: STORAGE_WRITE_BATCH_SIZE + 1 }, (_, index) => ({
      rowId: "quota-row-" + index,
      sessionId: "quota-normalized-session",
      sourceId: "quota-normalized-source",
      recordVersion: 1,
      payload: { index },
    }));

    try {
      await expect(
        saveNormalizedRows("normalizedIndexRows", rows),
      ).rejects.toBeInstanceOf(StorageQuotaExceededError);
    } finally {
      addSpy.mockRestore();
    }

    expect(await db.count("normalizedIndexRows")).toBe(0);
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("resumes an interrupted session deletion and writes a completion receipt", async () => {
    const db = await openStorageDatabase();
    await saveSourceReport({
      sourceId: "resume-source",
      sessionId: "resume-session",
      fileName: "synthetic.csv",
      blob: new Blob(["synthetic"]),
    });
    await db.delete("sourceFiles", "resume-source");
    const now = new Date().toISOString();
    await db.add("operationJournal", {
      operationId: "interrupted-session-delete",
      operationType: "session-delete",
      status: "active",
      targetSessionId: "resume-session",
      storeCursor: 0,
      counts: { sourceFiles: 1 },
      startedAt: now,
      updatedAt: now,
    });

    await resumePendingSessionDeletions({ force: true });

    expect(await db.count("sourceFiles")).toBe(0);
    expect(await db.count("sourceManifests")).toBe(0);
    expect(await db.count("operationJournal")).toBe(0);
    const receipts = await db.getAll("deletionReceipts");
    expect(receipts).toHaveLength(1);
    expect(receipts[0].counts.sourceFiles).toBe(1);
    expect(receipts[0].counts.sourceManifests).toBe(1);
  });

  it("warns before retrying a recent operation when cross-tab locks are unavailable", async () => {
    const db = await openStorageDatabase();
    vi.stubGlobal("navigator", { locks: undefined });
    const now = new Date().toISOString();
    await db.put("operationJournal", {
      operationId: "recent-normalization-operation",
      operationType: "normalization-write",
      status: "active",
      targetSessionId: "recovery-session",
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    });

    await expect(resumePendingSessionDeletions()).rejects.toBeInstanceOf(
      StorageOperationBlockedError,
    );
    expect(await db.count("operationJournal")).toBe(1);

    await resumePendingSessionDeletions({ force: true });
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("retries interrupted restore and normalization rollback after explicit user action", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("normalizedOptionRows", {
      rowId: "restore-staged-row",
      sessionId: "recovery-session",
      sourceId: "recovery-source",
      recordVersion: 1,
      payload: { synthetic: true },
      restoreBatchId: "interrupted-restore",
    });
    await db.put("normalizedIndexRows", {
      rowId: "normalization-staged-row",
      sessionId: "recovery-session",
      sourceId: "recovery-source",
      recordVersion: 1,
      payload: { synthetic: true },
      writeBatchId: "interrupted-normalization",
    });
    await db.put("operationJournal", {
      operationId: "interrupted-restore",
      operationType: "restore",
      status: "active",
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    });
    await db.put("operationJournal", {
      operationId: "interrupted-normalization",
      operationType: "normalization-write",
      status: "active",
      targetSessionId: "recovery-session",
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    });

    await resumePendingSessionDeletions({ force: true });

    expect(await db.count("normalizedOptionRows")).toBe(0);
    expect(await db.count("normalizedIndexRows")).toBe(0);
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("deletes a session and all dependent records but preserves model configurations", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("sourceFiles", {
      sourceId: "source-4",
      sessionId: "session-4",
      blob: new Blob(["synthetic"]),
      byteSize: 9,
      contentType: "text/csv",
      storedAt: now,
    });
    await db.put("sourceManifests", {
      sourceId: "source-4",
      sessionId: "session-4",
      originalFileName: "synthetic.csv",
      contentType: "text/csv",
      byteSize: 9,
      sha256: "synthetic-hash",
      blobState: "present",
      importedAt: now,
      updatedAt: now,
      schemaVersion: 1,
    });
    await db.put("normalizedIndexRows", {
      rowId: "index-4",
      sessionId: "session-4",
      sourceId: "source-4",
      recordVersion: 1,
      payload: { synthetic: true },
    });
    await db.put("normalizedOptionRows", {
      rowId: "option-4",
      sessionId: "session-4",
      sourceId: "source-4",
      recordVersion: 1,
      payload: { synthetic: true },
    });
    await db.put("analysisRuns", {
      runId: "analysis-4",
      sessionIds: ["session-4"],
      sourceIds: ["source-4"],
      status: "complete",
      createdAt: now,
      result: {},
    });
    await db.put("backtestRuns", {
      runId: "backtest-4",
      sessionIds: ["session-4"],
      sourceIds: ["source-4"],
      status: "complete",
      createdAt: now,
      result: {},
    });
    await db.put("reportSummaries", {
      reportId: "report-4",
      parentType: "analysis",
      parentId: "analysis-4",
      sessionIds: ["session-4"],
      createdAt: now,
      summary: {},
    });
    await db.put("modelConfigurations", {
      configId: "model-1",
      version: 1,
      name: "Synthetic model",
      configuration: {},
      createdAt: now,
      updatedAt: now,
    });

    const receipt = await deleteSessionData("session-4");

    expect(receipt.targetId).toBe("session-4");
    expect(receipt.counts.sourceFiles).toBe(1);
    expect(await db.count("sourceFiles")).toBe(0);
    expect(await db.count("sourceManifests")).toBe(0);
    expect(await db.count("normalizedIndexRows")).toBe(0);
    expect(await db.count("normalizedOptionRows")).toBe(0);
    expect(await db.count("analysisRuns")).toBe(0);
    expect(await db.count("backtestRuns")).toBe(0);
    expect(await db.count("reportSummaries")).toBe(0);
    expect(await db.count("modelConfigurations")).toBe(1);
    expect(await db.count("operationJournal")).toBe(0);
    expect(await db.count("deletionReceipts")).toBe(1);
  });

  it("clears market data while preserving model configurations and app metadata", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("sourceFiles", {
      sourceId: "clear-source",
      sessionId: "clear-session",
      blob: new Blob(["synthetic"]),
      byteSize: 9,
      contentType: "text/csv",
      storedAt: now,
    });
    await db.put("sourceManifests", {
      sourceId: "clear-source",
      sessionId: "clear-session",
      originalFileName: "synthetic.csv",
      contentType: "text/csv",
      byteSize: 9,
      sha256: "synthetic-hash",
      blobState: "present",
      importedAt: now,
      updatedAt: now,
      schemaVersion: 1,
    });
    await db.put("normalizedIndexRows", {
      rowId: "clear-row",
      sessionId: "clear-session",
      sourceId: "clear-source",
      recordVersion: 1,
      payload: { synthetic: true },
    });
    await db.put("modelConfigurations", {
      configId: "preserved-model",
      version: 1,
      name: "Preserved model",
      configuration: { synthetic: true },
      createdAt: now,
      updatedAt: now,
    });
    await db.put("deletionReceipts", {
      receiptId: "old-receipt",
      operationType: "run-delete",
      targetId: "old-run",
      deletedAt: now,
      counts: {},
    });

    const receipt = await clearMarketData();

    expect(receipt.targetId).toBe("ALL_MARKET_DATA");
    expect(receipt.counts.sourceFiles).toBe(1);
    expect(receipt.counts.normalizedIndexRows).toBe(1);
    expect(await db.count("sourceFiles")).toBe(0);
    expect(await db.count("sourceManifests")).toBe(0);
    expect(await db.count("normalizedIndexRows")).toBe(0);
    expect(await db.count("deletionReceipts")).toBe(1);
    expect(
      (await db.getAll("deletionReceipts")).some(
        (item) => item.receiptId === receipt.receiptId,
      ),
    ).toBe(true);
    expect(await db.count("modelConfigurations")).toBe(1);
    expect(await db.get("appMeta", "schemaVersion")).toBeTruthy();
    expect(await db.count("operationJournal")).toBe(0);
  });

  it("records a receipt when an interrupted market-data clear is recovered", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("sourceFiles", {
      sourceId: "recovered-clear-source",
      sessionId: "recovered-clear-session",
      blob: new Blob(["synthetic"]),
      byteSize: 9,
      contentType: "text/csv",
      storedAt: now,
    });
    await db.put("operationJournal", {
      operationId: "interrupted-market-clear",
      operationType: "clear-market-data",
      status: "active",
      storeCursor: 0,
      counts: {},
      startedAt: now,
      updatedAt: now,
    });

    await resumePendingSessionDeletions({ force: true });

    expect(await db.count("sourceFiles")).toBe(0);
    expect(await db.count("operationJournal")).toBe(0);
    const receipts = await db.getAll("deletionReceipts");
    expect(receipts).toHaveLength(1);
    expect(receipts[0].operationType).toBe("clear-market-data");
    expect(receipts[0].targetId).toBe("ALL_MARKET_DATA");
    expect(receipts[0].counts.sourceFiles).toBe(1);
  });

  it("deletes one analysis run and its summaries without deleting source data", async () => {
    const db = await openStorageDatabase();
    const now = new Date().toISOString();
    await db.put("analysisRuns", {
      runId: "analysis-5",
      sessionIds: ["session-5"],
      sourceIds: ["source-5"],
      status: "complete",
      createdAt: now,
      result: {},
    });
    await db.put("reportSummaries", {
      reportId: "report-5",
      parentType: "analysis",
      parentId: "analysis-5",
      sessionIds: ["session-5"],
      createdAt: now,
      summary: {},
    });
    await db.put("sourceFiles", {
      sourceId: "source-5",
      sessionId: "session-5",
      blob: new Blob(["synthetic"]),
      byteSize: 9,
      contentType: "text/csv",
      storedAt: now,
    });

    await deleteAnalysisRun("analysis-5");

    expect(await db.count("analysisRuns")).toBe(0);
    expect(await db.count("reportSummaries")).toBe(0);
    expect(await db.count("sourceFiles")).toBe(1);
  });
});
