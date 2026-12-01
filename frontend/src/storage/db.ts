import { openDB, type IDBPDatabase } from "idb";
import {
  STORAGE_DATABASE_NAME,
  STORAGE_DATABASE_VERSION,
  type StorageDatabase,
} from "./schema";

let databasePromise: Promise<IDBPDatabase<StorageDatabase>> | undefined;
let activeDatabase: IDBPDatabase<StorageDatabase> | undefined;

function createSchema(db: IDBPDatabase<StorageDatabase>) {
  const sourceFiles = db.createObjectStore("sourceFiles", { keyPath: "sourceId" });
  sourceFiles.createIndex("by-session-id", "sessionId");
  sourceFiles.createIndex("by-restore-batch", "restoreBatchId");

  const sourceManifests = db.createObjectStore("sourceManifests", {
    keyPath: "sourceId",
  });
  sourceManifests.createIndex("by-session-id", "sessionId");
  sourceManifests.createIndex("by-blob-state", "blobState");
  sourceManifests.createIndex("by-restore-batch", "restoreBatchId");

  const normalizedIndexRows = db.createObjectStore("normalizedIndexRows", {
    keyPath: "rowId",
  });
  normalizedIndexRows.createIndex("by-session-id", "sessionId");
  normalizedIndexRows.createIndex("by-source-id", "sourceId");
  normalizedIndexRows.createIndex("by-restore-batch", "restoreBatchId");
  normalizedIndexRows.createIndex("by-write-batch", "writeBatchId");

  const normalizedOptionRows = db.createObjectStore("normalizedOptionRows", {
    keyPath: "rowId",
  });
  normalizedOptionRows.createIndex("by-session-id", "sessionId");
  normalizedOptionRows.createIndex("by-source-id", "sourceId");
  normalizedOptionRows.createIndex("by-restore-batch", "restoreBatchId");
  normalizedOptionRows.createIndex("by-write-batch", "writeBatchId");

  const analysisRuns = db.createObjectStore("analysisRuns", { keyPath: "runId" });
  analysisRuns.createIndex("by-session-id", "sessionIds", { multiEntry: true });
  analysisRuns.createIndex("by-restore-batch", "restoreBatchId");

  const backtestRuns = db.createObjectStore("backtestRuns", { keyPath: "runId" });
  backtestRuns.createIndex("by-session-id", "sessionIds", { multiEntry: true });
  backtestRuns.createIndex("by-restore-batch", "restoreBatchId");

  const modelConfigurations = db.createObjectStore("modelConfigurations", {
    keyPath: "configId",
  });
  modelConfigurations.createIndex("by-version", "version");
  modelConfigurations.createIndex("by-restore-batch", "restoreBatchId");

  const reportSummaries = db.createObjectStore("reportSummaries", {
    keyPath: "reportId",
  });
  reportSummaries.createIndex("by-session-id", "sessionIds", { multiEntry: true });
  reportSummaries.createIndex("by-parent-id", "parentId");
  reportSummaries.createIndex("by-restore-batch", "restoreBatchId");

  db.createObjectStore("appMeta", { keyPath: "key" });

  const operationJournal = db.createObjectStore("operationJournal", {
    keyPath: "operationId",
  });
  operationJournal.createIndex("by-operation-type", "operationType");
  operationJournal.createIndex("by-status", "status");
  operationJournal.createIndex("by-target-session", "targetSessionId");

  const deletionReceipts = db.createObjectStore("deletionReceipts", {
    keyPath: "receiptId",
  });
  deletionReceipts.createIndex("by-deleted-at", "deletedAt");
}

export async function openStorageDatabase(): Promise<IDBPDatabase<StorageDatabase>> {
  if (!databasePromise) {
    const pending = openDB<StorageDatabase>(
      STORAGE_DATABASE_NAME,
      STORAGE_DATABASE_VERSION,
      {
        upgrade(db, oldVersion) {
          if (oldVersion < 1) createSchema(db);
        },
        blocked() {
          if (typeof window !== "undefined") {
            window.dispatchEvent(new Event("seller-footprints-db-blocked"));
          }
        },
        blocking() {
          activeDatabase?.close();
          activeDatabase = undefined;
          databasePromise = undefined;
        },
        terminated() {
          activeDatabase = undefined;
          databasePromise = undefined;
        },
      },
    );
    databasePromise = pending;
    pending.then(
      (db) => {
        activeDatabase = db;
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("seller-footprints-db-ready"));
        }
      },
      () => {
        if (databasePromise === pending) databasePromise = undefined;
      },
    );
  }

  const db = await databasePromise;
  const schemaMeta = await db.get("appMeta", "schemaVersion");
  if (!schemaMeta) {
    await db.put("appMeta", {
      key: "schemaVersion",
      value: STORAGE_DATABASE_VERSION,
      updatedAt: new Date().toISOString(),
    });
  }
  return db;
}

export function closeStorageDatabase() {
  activeDatabase?.close();
  activeDatabase = undefined;
  databasePromise = undefined;
}
