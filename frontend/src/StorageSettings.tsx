import { useEffect, useState } from "react";
import {
  getStorageDiagnostics,
  requestPersistentStorage,
  type StorageDiagnostics,
} from "./storage/manager";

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

export function StorageSettings() {
  const [diagnostics, setDiagnostics] = useState<StorageDiagnostics | null>(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");

  async function refreshDiagnostics() {
    setLoading(true);
    try {
      setDiagnostics(await getStorageDiagnostics());
      setMessage("");
    } catch {
      setMessage("Browser storage details could not be read.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshDiagnostics();
  }, []);

  async function handleRequestPersistence() {
    setRequesting(true);
    setMessage("");
    try {
      const result = await requestPersistentStorage();
      await refreshDiagnostics();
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
          Review how much browser-managed storage this app is using and whether the
          browser has granted persistent storage.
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
        {message && (
          <p className="storage-message" role="status">
            {message}
          </p>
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
    </main>
  );
}
