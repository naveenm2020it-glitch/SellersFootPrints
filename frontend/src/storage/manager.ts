export type PersistenceStatus =
  | "granted"
  | "not-granted"
  | "unsupported"
  | "error";

export interface StorageDiagnostics {
  supported: boolean;
  usageBytes: number | null;
  quotaBytes: number | null;
  usageRatio: number | null;
  persistence: PersistenceStatus;
}

function getStorageManager(): StorageManager | undefined {
  if (typeof navigator === "undefined") return undefined;
  return navigator.storage;
}

export async function getStorageDiagnostics(): Promise<StorageDiagnostics> {
  const storage = getStorageManager();
  if (!storage) {
    return {
      supported: false,
      usageBytes: null,
      quotaBytes: null,
      usageRatio: null,
      persistence: "unsupported",
    };
  }

  let usageBytes: number | null = null;
  let quotaBytes: number | null = null;
  let persistence: PersistenceStatus = "unsupported";

  try {
    const estimate = await storage.estimate();
    usageBytes = typeof estimate.usage === "number" ? estimate.usage : null;
    quotaBytes = typeof estimate.quota === "number" ? estimate.quota : null;
  } catch {
    // Storage estimates are advisory and may be unavailable.
  }

  if (typeof storage.persisted === "function") {
    try {
      persistence = (await storage.persisted()) ? "granted" : "not-granted";
    } catch {
      persistence = "error";
    }
  }

  return {
    supported: true,
    usageBytes,
    quotaBytes,
    usageRatio:
      usageBytes !== null && quotaBytes !== null && quotaBytes > 0
        ? usageBytes / quotaBytes
        : null,
    persistence,
  };
}

export async function requestPersistentStorage(): Promise<PersistenceStatus> {
  const storage = getStorageManager();
  if (!storage || typeof storage.persist !== "function") return "unsupported";

  try {
    return (await storage.persist()) ? "granted" : "not-granted";
  } catch {
    return "error";
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "name" in error &&
    (error as { name?: string }).name === "QuotaExceededError"
  );
}

export class StorageQuotaExceededError extends Error {
  constructor(message = "The browser storage quota was exceeded.") {
    super(message);
    this.name = "StorageQuotaExceededError";
  }
}

export class StorageOperationBlockedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StorageOperationBlockedError";
  }
}
