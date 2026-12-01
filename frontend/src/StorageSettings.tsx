import { useEffect, useState } from "react";
import { exportEncryptedBackup, type BackupStoreName } from "./storage/backup-archive";
import { restoreEncryptedBackup } from "./storage/backup-restore";
import {
  clearMarketData,
  deleteAnalysisRun,
  deleteBacktestRun,
  deleteOriginalSourceBlob,
  deleteSessionData,
  getStorageInventory,
  type StorageInventory,
} from "./storage/repository";
import {
  getStorageDiagnostics,
  requestPersistentStorage,
  type StorageDiagnostics,
} from "./storage/manager";
import type { DeletionReceiptRecord, SourceManifestRecord } from "./storage/schema";

function formatBytes(value: number | null): string {
  if (value === null || !Number.isFinite(value) || value < 0) return "Unavailable";
  if (value < 1024) return value + " B";
  const units = ["KB", "MB", "GB", "TB"];
  let size = value / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return size.toFixed(1) + " " + units[unit];
}

function persistenceLabel(status: StorageDiagnostics["persistence"]): string {
  if (status === "granted") return "Persistent storage granted";
  if (status === "not-granted") return "Persistent storage not granted";
  if (status === "unsupported") return "Persistence request not supported";
  return "Persistence status unavailable";
}

function downloadReceipt(receipt: DeletionReceiptRecord) {
  const blob = new Blob([JSON.stringify(receipt, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "seller-footprints-deletion-receipt-" + receipt.receiptId + ".json";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function StorageSettings() {
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);
  const [inventory, setInventory] = useState<StorageInventory | null>(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [busyAction, setBusyAction] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [clearConfirmation, setClearConfirmation] = useState("");
  const [lastReceipt, setLastReceipt] = useState<DeletionReceiptRecord | null>(null);
  const [backupGroups, setBackupGroups] = useState({
    reports: true,
    normalized: true,
    analysis: true,
    backtests: true,
    models: true,
    summaries: true,
  });
  const [backupPassphrase, setBackupPassphrase] = useState("");
  const [passphraseSaved, setPassphraseSaved] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [restorePassphrase, setRestorePassphrase] = useState("");
  const [restoring, setRestoring] = useState(false);

  async function refresh() {
    setLoading(true);
    setError("");
    try {
      const [nextDiagnostics, nextInventory] = await Promise.all([
        getStorageDiagnostics(),
        getStorageInventory(),
      ]);
      setDiagnostics(nextDiagnostics);
      setInventory(nextInventory);
      if (nextInventory.deletionReceipts.length > 0) {
        setLastReceipt((current) => current ?? nextInventory.deletionReceipts[0]);
      }
    } catch {
      setError(
        "Local storage could not be opened. Existing data has not been intentionally cleared.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function handleRequestPersistence() {
    setRequesting(true);
    setMessage("");
    setError("");
    try {
      const result = await requestPersistentStorage();
      await refresh();
      if (result === "granted") {
        setMessage("The browser granted persistent storage for this app.");
      } else if (result === "not-granted") {
        setMessage(
          "The browser did not grant persistent storage. The app will continue using browser-managed storage.",
        );
      } else if (result === "unsupported") {
        setMessage("This browser does not support requesting persistent storage.");
      } else {
        setMessage("The browser could not confirm persistent storage status.");
      }
    } finally {
      setRequesting(false);
    }
  }

  async function performAction(actionId: string, action: () => Promise<void>) {
    setBusyAction(actionId);
    setMessage("");
    setError("");
    try {
      await action();
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The local storage operation failed.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleDeleteSource(source: SourceManifestRecord) {
    setBusyAction("source:" + source.sourceId);
    setMessage("");
    setError("");
    try {
      const receipt = await deleteOriginalSourceBlob(source.sourceId);
      setLastReceipt(receipt);
      setMessage(
        "The original file was removed from this app. Its manifest and normalized history remain.",
      );
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The source file could not be deleted.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleDeleteSession(sessionId: string) {
    setBusyAction("session:" + sessionId);
    setMessage("");
    setError("");
    try {
      const receipt = await deleteSessionData(sessionId);
      setLastReceipt(receipt);
      setMessage(
        "The selected session and all dependent analysis/backtest records were deleted.",
      );
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The session could not be deleted.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleDeleteRun(kind: "analysis" | "backtest", runId: string) {
    await performAction(kind + ":" + runId, async () => {
      if (kind === "analysis") await deleteAnalysisRun(runId);
      else await deleteBacktestRun(runId);
      setMessage("The selected " + kind + " run and its report summaries were deleted.");
    });
  }

  async function handleClearMarketData() {
    if (clearConfirmation !== "CLEAR MARKET DATA") return;
    setBusyAction("clear-market-data");
    setMessage("");
    setError("");
    try {
      const receipt = await clearMarketData();
      setLastReceipt(receipt);
      setClearConfirmation("");
      setMessage(
        "All application market data was cleared. Model configurations and app preferences were preserved. Download the receipt now if you need a copy.",
      );
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Market data could not be cleared.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleExportBackup() {
    if (backupPassphrase.length < 12 || !passphraseSaved) return;
    const stores: BackupStoreName[] = [];
    if (backupGroups.reports) stores.push("sourceFiles", "sourceManifests");
    if (backupGroups.normalized)
      stores.push("normalizedIndexRows", "normalizedOptionRows");
    if (backupGroups.analysis) stores.push("analysisRuns");
    if (backupGroups.backtests) stores.push("backtestRuns");
    if (backupGroups.models) stores.push("modelConfigurations");
    if (backupGroups.summaries) stores.push("reportSummaries");
    if (stores.length === 0) {
      setError("Select at least one data group for the backup.");
      return;
    }

    setExporting(true);
    setError("");
    setMessage("");
    setExportProgress({ completed: 0, total: 0 });
    try {
      const backup = await exportEncryptedBackup({
        selectedStores: stores,
        passphrase: backupPassphrase,
        onProgress: (completed, total) => setExportProgress({ completed, total }),
      });
      const url = URL.createObjectURL(backup.blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = backup.fileName;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      setBackupPassphrase("");
      setPassphraseSaved(false);
      setMessage(
        "Encrypted backup created. The saved file is now outside this app's browser-managed storage. Keep your passphrase separately; it cannot be recovered.",
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "The backup could not be created.",
      );
    } finally {
      setExporting(false);
      setExportProgress(null);
    }
  }

  async function handleRestoreBackup() {
    if (!restoreFile || restorePassphrase.length < 12) return;
    setRestoring(true);
    setError("");
    setMessage("");
    try {
      const result = await restoreEncryptedBackup(restoreFile, restorePassphrase);
      setRestoreFile(null);
      setRestorePassphrase("");
      setMessage(
        "Backup restored. " +
          Object.values(result.restoredCounts).reduce(
            (total, count) => total + count,
            0,
          ) +
          " records added; " +
          result.skippedIdenticalRecords +
          " identical records skipped. Existing records were not overwritten.",
      );
      await refresh();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "The backup could not be restored. Existing data was preserved.",
      );
    } finally {
      setRestoring(false);
    }
  }

  function toggleBackupGroup(group: keyof typeof backupGroups) {
    setBackupGroups((current) => ({ ...current, [group]: !current[group] }));
  }

  const persistence = diagnostics?.persistence ?? "error";
  const usagePercent =
    diagnostics?.usageRatio === null || diagnostics?.usageRatio === undefined
      ? null
      : Math.min(100, Math.max(0, diagnostics.usageRatio * 100));

  return (
    <main className="section-layout storage-settings-layout">
      <section className="section-intro" aria-labelledby="page-title">
        <p className="section-eyebrow">LOCAL WORKSPACE CONTROLS</p>
        <h1 id="page-title">Storage and privacy</h1>
        <p className="intro-copy">
          Review phone-local storage, browser persistence and the data you can export or
          delete. All controls operate on this browser's local workspace.
        </p>
      </section>
      <section
        className="workspace-card storage-settings-card"
        aria-labelledby="storage-title"
      >
        <div className="card-topline">
          <span className="card-label">PHONE-LOCAL STORAGE</span>
          <span
            className={
              persistence === "granted" ? "status-pill" : "status-pill is-pending"
            }
          >
            <span className="status-dot" aria-hidden="true" />
            {loading
              ? "CHECKING"
              : diagnostics?.supported
                ? "BROWSER STORAGE"
                : "UNAVAILABLE"}
          </span>
        </div>
        <h2 id="storage-title">Storage status</h2>
        {loading ? (
          <p className="empty-state-copy">Checking browser storage support…</p>
        ) : (
          <>
            <div className="storage-metrics">
              <div>
                <span className="storage-metric-label">Estimated usage</span>
                <strong>{formatBytes(diagnostics?.usageBytes ?? null)}</strong>
              </div>
              <div>
                <span className="storage-metric-label">Estimated quota</span>
                <strong>{formatBytes(diagnostics?.quotaBytes ?? null)}</strong>
              </div>
            </div>
            {usagePercent !== null && (
              <div
                className="storage-progress"
                role="meter"
                aria-label="Estimated storage usage"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(usagePercent)}
              >
                <span style={{ width: usagePercent + "%" }} />
              </div>
            )}
            <p className="storage-persistence-status">{persistenceLabel(persistence)}</p>
            {persistence !== "granted" && persistence !== "unsupported" && (
              <button
                className="storage-action-button"
                type="button"
                disabled={requesting}
                onClick={() => void handleRequestPersistence()}
              >
                {requesting ? "Requesting…" : "Request persistent storage"}
              </button>
            )}
            {diagnostics?.persistence === "unsupported" && (
              <p className="card-footnote">
                This browser does not expose the persistent-storage permission. The app
                can still use IndexedDB.
              </p>
            )}
          </>
        )}
        <div className="card-divider" />
        <h3 className="storage-warning-title">Important storage limitation</h3>
        <p className="empty-state-copy">
          Browser storage is managed by the phone's browser. A persistence request may be
          denied. Even when granted, it is not a backup against device loss, uninstalling
          the app, or manually clearing browser data.
        </p>
        <p className="card-footnote">
          Usage and quota are browser estimates, not a guaranteed amount of free space. No
          market data is sent to a server to calculate these figures.
        </p>
      </section>

      {error && (
        <p className="storage-message storage-error" role="alert">
          {error}
        </p>
      )}
      {message && (
        <p className="storage-message" role="status">
          {message}
        </p>
      )}

      <section
        className="workspace-card storage-data-card"
        aria-labelledby="backup-title"
      >
        <span className="card-label">ENCRYPTED LOCAL BACKUP</span>
        <h2 id="backup-title">Export selected data</h2>
        <p className="empty-state-copy">
          Choose the local data groups to include. The backup is encrypted before it
          leaves this app. Required source manifests and input history are added
          automatically when selected data depends on them.
        </p>
        <div className="storage-backup-options">
          <label>
            <input
              type="checkbox"
              checked={backupGroups.reports}
              onChange={() => toggleBackupGroup("reports")}
            />{" "}
            Original reports and provenance
          </label>
          <label>
            <input
              type="checkbox"
              checked={backupGroups.normalized}
              onChange={() => toggleBackupGroup("normalized")}
            />{" "}
            Normalized index and option rows
          </label>
          <label>
            <input
              type="checkbox"
              checked={backupGroups.analysis}
              onChange={() => toggleBackupGroup("analysis")}
            />{" "}
            Analysis runs
          </label>
          <label>
            <input
              type="checkbox"
              checked={backupGroups.backtests}
              onChange={() => toggleBackupGroup("backtests")}
            />{" "}
            Backtest runs
          </label>
          <label>
            <input
              type="checkbox"
              checked={backupGroups.models}
              onChange={() => toggleBackupGroup("models")}
            />{" "}
            Model configurations
          </label>
          <label>
            <input
              type="checkbox"
              checked={backupGroups.summaries}
              onChange={() => toggleBackupGroup("summaries")}
            />{" "}
            Report summaries
          </label>
        </div>
        <label className="storage-confirm-label" htmlFor="backup-passphrase">
          Backup passphrase (minimum 12 characters)
        </label>
        <input
          id="backup-passphrase"
          className="storage-confirm-input"
          type="password"
          autoComplete="new-password"
          value={backupPassphrase}
          onChange={(event) => setBackupPassphrase(event.target.value)}
          placeholder="Create a strong backup passphrase"
        />
        <label className="storage-backup-confirm">
          <input
            type="checkbox"
            checked={passphraseSaved}
            onChange={(event) => setPassphraseSaved(event.target.checked)}
          />
          I have saved this passphrase separately. Losing it means the backup cannot be
          restored.
        </label>
        {exportProgress && (
          <p className="storage-message" role="status">
            Preparing encrypted archive…{" "}
            {exportProgress.total > 0
              ? Math.round((exportProgress.completed / exportProgress.total) * 100) + "%"
              : ""}
          </p>
        )}
        <button
          className="storage-action-button"
          type="button"
          disabled={
            exporting ||
            busyAction !== "" ||
            backupPassphrase.length < 12 ||
            !passphraseSaved
          }
          onClick={() => void handleExportBackup()}
        >
          {exporting ? "Creating encrypted backup…" : "Create encrypted backup"}
        </button>
        <p className="card-footnote">
          The backup file may contain original NSE reports and derived market data.
          Saving, sharing or synchronizing it creates another copy outside browser
          storage. The app cannot delete that copy.
        </p>
        <p className="card-footnote">
          Configured backup limits are 128 MiB compressed, 64 MiB per entry and 256 MiB
          uncompressed in total. Split larger workspaces into smaller data groups. These
          limits do not guarantee successful operation on every phone; device performance
          testing is still required.
        </p>
      </section>

      <section
        className="workspace-card storage-data-card"
        aria-labelledby="restore-title"
      >
        <span className="card-label">RESTORE LOCAL BACKUP</span>
        <h2 id="restore-title">Restore a .sfpbackup file</h2>
        <p className="empty-state-copy">
          Restore is additive. Identical records are skipped; if an ID already exists with
          different content, the restore stops and removes only its staged records. Your
          existing workspace is not overwritten.
        </p>
        <label className="storage-confirm-label" htmlFor="backup-restore-file">
          Select an encrypted Seller Footprints backup
        </label>
        <input
          id="backup-restore-file"
          className="storage-file-input"
          type="file"
          accept=".sfpbackup,application/octet-stream"
          onChange={(event) => setRestoreFile(event.target.files?.[0] ?? null)}
        />
        <label className="storage-confirm-label" htmlFor="restore-passphrase">
          Backup passphrase
        </label>
        <input
          id="restore-passphrase"
          className="storage-confirm-input"
          type="password"
          autoComplete="current-password"
          value={restorePassphrase}
          onChange={(event) => setRestorePassphrase(event.target.value)}
          placeholder="Enter the passphrase used for this backup"
        />
        <button
          className="storage-action-button"
          type="button"
          disabled={
            restoring ||
            exporting ||
            busyAction !== "" ||
            !restoreFile ||
            restorePassphrase.length < 12
          }
          onClick={() => void handleRestoreBackup()}
        >
          {restoring ? "Validating and restoring…" : "Restore selected backup"}
        </button>
        <p className="card-footnote">
          The archive is decrypted and validated in this browser. No backup file or
          restored record is uploaded to a server. Keep the app open until the restore
          completes.
        </p>
        <p className="card-footnote">
          Restore accepts backups up to 128 MiB compressed and 256 MiB uncompressed in
          total. Oversized or suspiciously compressed archives are rejected before data is
          committed.
        </p>
      </section>

      <section
        className="workspace-card storage-data-card"
        aria-labelledby="reports-title"
      >
        <div className="card-topline">
          <span className="card-label">LOCAL DATA INVENTORY</span>
          <button
            className="storage-link-button"
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
        <h2 id="reports-title">Original reports</h2>
        {loading ? (
          <p className="empty-state-copy">Reading local records…</p>
        ) : inventory?.sourceManifests.length ? (
          <div className="storage-record-list">
            {inventory.sourceManifests.map((source) => (
              <div className="storage-record" key={source.sourceId}>
                <div className="storage-record-details">
                  <strong>{source.originalFileName}</strong>
                  <span>
                    {source.sessionDate ?? source.sessionId ?? "Session not assigned"} ·{" "}
                    {formatBytes(source.byteSize)} ·{" "}
                    {source.blobState === "present"
                      ? "Original stored"
                      : "Original deleted"}
                  </span>
                </div>
                {source.blobState === "present" && (
                  <button
                    className="storage-small-button"
                    type="button"
                    disabled={busyAction !== ""}
                    onClick={() => void handleDeleteSource(source)}
                  >
                    {busyAction === "source:" + source.sourceId
                      ? "Deleting…"
                      : "Delete original"}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state-copy">
            No original reports are stored in this browser yet.
          </p>
        )}
        <div className="card-divider" />
        <h2>Trading sessions</h2>
        {inventory?.sessionIds.length ? (
          <div className="storage-record-list">
            {inventory.sessionIds.map((sessionId) => (
              <div className="storage-record" key={sessionId}>
                <div className="storage-record-details">
                  <strong>{sessionId}</strong>
                  <span>
                    Deleting this session also removes every analysis/backtest result that
                    used it.
                  </span>
                </div>
                <button
                  className="storage-small-button storage-danger-button"
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={() => void handleDeleteSession(sessionId)}
                >
                  {busyAction === "session:" + sessionId ? "Deleting…" : "Delete session"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state-copy">
            No session data is stored in this browser yet.
          </p>
        )}
      </section>

      <section className="workspace-card storage-data-card" aria-labelledby="runs-title">
        <span className="card-label">DERIVED DATA</span>
        <h2 id="runs-title">Analysis runs</h2>
        {inventory?.analysisRuns.length ? (
          <div className="storage-record-list">
            {inventory.analysisRuns.map((run) => (
              <div className="storage-record" key={run.runId}>
                <div className="storage-record-details">
                  <strong>{run.runId}</strong>
                  <span>
                    {run.status} · {run.sessionIds.length} input sessions
                  </span>
                </div>
                <button
                  className="storage-small-button"
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={() => void handleDeleteRun("analysis", run.runId)}
                >
                  {busyAction === "analysis:" + run.runId ? "Deleting…" : "Delete run"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state-copy">
            No analysis runs are stored in this browser yet.
          </p>
        )}
        <div className="card-divider" />
        <h2>Backtest runs</h2>
        {inventory?.backtestRuns.length ? (
          <div className="storage-record-list">
            {inventory.backtestRuns.map((run) => (
              <div className="storage-record" key={run.runId}>
                <div className="storage-record-details">
                  <strong>{run.runId}</strong>
                  <span>
                    {run.status} · {run.sessionIds.length} input sessions
                  </span>
                </div>
                <button
                  className="storage-small-button"
                  type="button"
                  disabled={busyAction !== ""}
                  onClick={() => void handleDeleteRun("backtest", run.runId)}
                >
                  {busyAction === "backtest:" + run.runId ? "Deleting…" : "Delete run"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="empty-state-copy">
            No backtest runs are stored in this browser yet.
          </p>
        )}
      </section>

      {lastReceipt && (
        <section
          className="workspace-card storage-data-card"
          aria-labelledby="receipt-title"
        >
          <div className="card-topline">
            <span className="card-label">DELETION RECEIPT</span>
            <button
              className="storage-link-button"
              type="button"
              onClick={() => downloadReceipt(lastReceipt)}
            >
              Download receipt
            </button>
          </div>
          <h2 id="receipt-title">Last deletion summary</h2>
          <p className="empty-state-copy">
            {lastReceipt.targetId} · {new Date(lastReceipt.deletedAt).toLocaleString()}
          </p>
          <ul className="storage-count-list">
            {Object.entries(lastReceipt.counts).map(([store, count]) => (
              <li key={store}>
                <span>{store}</span>
                <strong>{count}</strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section
        className="workspace-card storage-danger-card"
        aria-labelledby="clear-title"
      >
        <span className="card-label">DESTRUCTIVE ACTION</span>
        <h2 id="clear-title">Clear all application market data</h2>
        <p className="empty-state-copy">
          This removes original reports, source manifests, normalized rows, analysis runs,
          backtest runs, report summaries and deletion receipts from this app. Model
          configurations and app preferences are preserved.
        </p>
        <p className="card-footnote">
          This cannot delete copies saved in the phone's Downloads folder or other apps.
          Exported copies must be deleted separately. Download the completion receipt
          before leaving this screen; a clear-all operation removes locally stored
          receipts.
        </p>
        <label className="storage-confirm-label" htmlFor="clear-market-data-confirm">
          Type CLEAR MARKET DATA to enable this operation
        </label>
        <input
          id="clear-market-data-confirm"
          className="storage-confirm-input"
          value={clearConfirmation}
          onChange={(event) => setClearConfirmation(event.target.value)}
          autoComplete="off"
          spellCheck={false}
          placeholder="CLEAR MARKET DATA"
        />
        <button
          className="storage-action-button storage-clear-button"
          type="button"
          disabled={busyAction !== "" || clearConfirmation !== "CLEAR MARKET DATA"}
          onClick={() => void handleClearMarketData()}
        >
          {busyAction === "clear-market-data"
            ? "Clearing market data…"
            : "Clear all application market data"}
        </button>
      </section>
    </main>
  );
}
