import type { DBSchema } from "idb";

export const STORAGE_DATABASE_NAME = "seller-footprints-local";
export const STORAGE_DATABASE_VERSION = 1;
export const STORAGE_CHUNK_SIZE = 1024 * 1024;
export const STORAGE_WRITE_BATCH_SIZE = 250;

export type OperationType =
  | "session-delete"
  | "clear-market-data"
  | "restore"
  | "normalization-write"
  | "backup-export"
  | "migration";

export type OperationStatus = "active" | "completed" | "failed";

export interface SourceFileRecord {
  sourceId: string;
  sessionId?: string;
  blob: Blob;
  byteSize: number;
  contentType: string;
  storedAt: string;
  restoreBatchId?: string;
}

export interface SourceManifestRecord {
  sourceId: string;
  sessionId?: string;
  originalFileName: string;
  contentType: string;
  byteSize: number;
  sha256: string;
  blobState: "present" | "deleted";
  importedAt: string;
  updatedAt: string;
  reportType?: string;
  sessionDate?: string;
  schemaVersion: number;
  restoreBatchId?: string;
}

export interface NormalizedRecord {
  rowId: string;
  sessionId: string;
  sourceId: string;
  recordVersion: number;
  payload: Record<string, unknown>;
  restoreBatchId?: string;
  writeBatchId?: string;
}

export interface AnalysisRunRecord {
  runId: string;
  sessionIds: string[];
  sourceIds: string[];
  status: "complete" | "incomplete" | "invalid";
  createdAt: string;
  result: Record<string, unknown>;
  restoreBatchId?: string;
}

export interface BacktestRunRecord {
  runId: string;
  sessionIds: string[];
  sourceIds: string[];
  status: "complete" | "incomplete" | "invalid";
  createdAt: string;
  result: Record<string, unknown>;
  restoreBatchId?: string;
}

export interface ModelConfigurationRecord {
  configId: string;
  version: number;
  name: string;
  configuration: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  restoreBatchId?: string;
}

export interface ReportSummaryRecord {
  reportId: string;
  parentType: "analysis" | "backtest";
  parentId: string;
  sessionIds: string[];
  createdAt: string;
  summary: Record<string, unknown>;
  restoreBatchId?: string;
}

export interface AppMetaRecord {
  key: string;
  value: unknown;
  updatedAt: string;
}

export interface OperationJournalRecord {
  operationId: string;
  operationType: OperationType;
  status: OperationStatus;
  targetSessionId?: string;
  storeCursor: number;
  counts: Record<string, number>;
  startedAt: string;
  updatedAt: string;
  error?: string;
}

export interface DeletionReceiptRecord {
  receiptId: string;
  operationType: "session-delete" | "clear-market-data" | "run-delete" | "source-delete";
  targetId: string;
  deletedAt: string;
  counts: Record<string, number>;
}

export interface StorageDatabase extends DBSchema {
  sourceFiles: {
    key: string;
    value: SourceFileRecord;
    indexes: { "by-session-id": string; "by-restore-batch": string };
  };
  sourceManifests: {
    key: string;
    value: SourceManifestRecord;
    indexes: {
      "by-session-id": string;
      "by-blob-state": "present" | "deleted";
      "by-restore-batch": string;
    };
  };
  normalizedIndexRows: {
    key: string;
    value: NormalizedRecord;
    indexes: {
      "by-session-id": string;
      "by-source-id": string;
      "by-restore-batch": string;
      "by-write-batch": string;
    };
  };
  normalizedOptionRows: {
    key: string;
    value: NormalizedRecord;
    indexes: {
      "by-session-id": string;
      "by-source-id": string;
      "by-restore-batch": string;
      "by-write-batch": string;
    };
  };
  analysisRuns: {
    key: string;
    value: AnalysisRunRecord;
    indexes: { "by-session-id": string; "by-restore-batch": string };
  };
  backtestRuns: {
    key: string;
    value: BacktestRunRecord;
    indexes: { "by-session-id": string; "by-restore-batch": string };
  };
  modelConfigurations: {
    key: string;
    value: ModelConfigurationRecord;
    indexes: { "by-version": number; "by-restore-batch": string };
  };
  reportSummaries: {
    key: string;
    value: ReportSummaryRecord;
    indexes: {
      "by-session-id": string;
      "by-parent-id": string;
      "by-restore-batch": string;
    };
  };
  appMeta: {
    key: string;
    value: AppMetaRecord;
  };
  operationJournal: {
    key: string;
    value: OperationJournalRecord;
    indexes: {
      "by-operation-type": OperationType;
      "by-status": OperationStatus;
      "by-target-session": string;
    };
  };
  deletionReceipts: {
    key: string;
    value: DeletionReceiptRecord;
    indexes: { "by-deleted-at": string };
  };
}
