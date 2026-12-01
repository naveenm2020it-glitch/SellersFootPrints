import { useEffect, useState, type MouseEvent } from "react";
import { FeedbackState } from "./FeedbackState";
import { InstallGuide } from "./InstallGuide";
import { StorageSettings } from "./StorageSettings";
import { resumePendingSessionDeletions } from "./storage/repository";
import { withLocalStorageOperationLock } from "./storage/manager";

const NAVIGATION = [
  { label: "Home", path: "/", icon: "home", description: "Your EOD workspace overview." },
  {
    label: "Analysis Setup",
    path: "/analysis-setup",
    icon: "sliders",
    description: "Choose the completed session and analysis inputs.",
  },
  {
    label: "NSE Data",
    path: "/nse-data",
    icon: "file",
    description: "Review official NSE reports selected for analysis.",
  },
  {
    label: "Footprints",
    path: "/footprints",
    icon: "chart",
    description: "Review aggregated option-positioning footprints.",
  },
  {
    label: "S/R Levels",
    path: "/sr-levels",
    icon: "levels",
    description: "Review estimated support and resistance reference zones.",
  },
  {
    label: "Backtesting",
    path: "/backtesting",
    icon: "history",
    description: "Evaluate historical reference-zone behaviour.",
  },
  {
    label: "Model Manager",
    path: "/model-manager",
    icon: "layers",
    description: "Review and manage approved analysis model versions.",
  },
  {
    label: "Settings",
    path: "/settings",
    icon: "settings",
    description: "Manage application preferences and local workspace settings.",
  },
] as const;

type NavigationItem = (typeof NAVIGATION)[number];

interface StorageRecoveryNoticeProps {
  databaseUpgradeBlocked: boolean;
  storageRecoveryError: boolean;
  storageRecoveryRetrying: boolean;
  onRetry: () => void;
  onReload: () => void;
}

export function StorageRecoveryNotice({
  databaseUpgradeBlocked,
  storageRecoveryError,
  storageRecoveryRetrying,
  onRetry,
  onReload,
}: StorageRecoveryNoticeProps) {
  return (
    <>
      {databaseUpgradeBlocked && (
        <div className="storage-message" role="alert">
          <p>
            A database upgrade is waiting for another open Seller Footprints tab.
            Close the other tab, then retry this connection.
          </p>
          <button
            className="storage-action-button"
            type="button"
            onClick={onReload}
          >
            Retry database connection
          </button>
        </div>
      )}
      {storageRecoveryError && (
        <div className="storage-message" role="alert">
          <p>
            A previous local-data operation could not finish. No completion receipt
            was recorded. Close other Seller Footprints tabs before retrying.
          </p>
          <button
            className="storage-action-button"
            type="button"
            onClick={onRetry}
            disabled={storageRecoveryRetrying}
          >
            {storageRecoveryRetrying ? "Retrying…" : "Retry local recovery"}
          </button>
        </div>
      )}
    </>
  );
}

function getCurrentPath() {
  return typeof window === "undefined" ? "/" : window.location.pathname;
}

function NavigationIcon({ name }: { name: NavigationItem["icon"] }) {
  const paths = {
    home: (
      <path d="m3.5 10.5 8.5-7 8.5 7v9a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 3.5 19.5zM9 21v-6h6v6" />
    ),
    sliders: <path d="M4 6h8m4 0h4M4 12h3m4 0h9M4 18h10m4 0h2M12 3v6m-5 0v6m7 0v6" />,
    file: (
      <path d="M6 3.5h8l4 4V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1ZM14 4v4h4M8 12h8M8 16h8" />
    ),
    chart: <path d="M4 20V11m5 9V5m5 15v-7m5 7V8M2.5 21h19" />,
    levels: <path d="M3 6h18M3 12h18M3 18h18M7 4v4m10 2v4m-6 2v4" />,
    history: <path d="M4 8V3m0 5h5M4.5 8a8 8 0 1 1-1 7M12 7v5l3 2" />,
    layers: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
    settings: (
      <path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Zm0-6v2m0 15v2m9-9h-2M5 12H3m15.36-6.36-1.42 1.42M7.06 16.94l-1.42 1.42m12.72 0-1.42-1.42M7.06 7.06 5.64 5.64" />
    ),
  };

  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}

function App() {
  const [currentPath, setCurrentPath] = useState(getCurrentPath);
  const [isOnline, setIsOnline] = useState(
    () => typeof navigator === "undefined" || navigator.onLine,
  );
  const [supportsServiceWorker, setSupportsServiceWorker] = useState<boolean | null>(
    null,
  );
  const [storageRecoveryError, setStorageRecoveryError] = useState(false);
  const [storageRecoveryRetrying, setStorageRecoveryRetrying] = useState(false);
  const [databaseUpgradeBlocked, setDatabaseUpgradeBlocked] = useState(false);
  const activePage = NAVIGATION.find((item) => item.path === currentPath);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    const handleDatabaseBlocked = () => setDatabaseUpgradeBlocked(true);
    const handleDatabaseReady = () => setDatabaseUpgradeBlocked(false);
    setIsOnline(navigator.onLine);
    setSupportsServiceWorker("serviceWorker" in navigator);
    void withLocalStorageOperationLock(resumePendingSessionDeletions).catch(() =>
      setStorageRecoveryError(true),
    );
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("seller-footprints-db-blocked", handleDatabaseBlocked);
    window.addEventListener("seller-footprints-db-ready", handleDatabaseReady);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("seller-footprints-db-blocked", handleDatabaseBlocked);
      window.removeEventListener("seller-footprints-db-ready", handleDatabaseReady);
    };
  }, []);

  async function retryStorageRecovery() {
    setStorageRecoveryRetrying(true);
    try {
      await withLocalStorageOperationLock(() =>
        resumePendingSessionDeletions({ force: true }),
      );
      setStorageRecoveryError(false);
    } catch {
      setStorageRecoveryError(true);
    } finally {
      setStorageRecoveryRetrying(false);
    }
  }

  function navigate(event: MouseEvent<HTMLAnchorElement>, path: string) {
    if (
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    event.preventDefault();

    if (window.location.pathname !== path) {
      window.history.pushState({}, "", path);
    }

    setCurrentPath(path);
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a
          className="brand"
          href="/"
          aria-label="NIFTY Seller Footprints home"
          onClick={(event) => navigate(event, "/")}
        >
          <span className="brand-mark" aria-hidden="true">
            SF
          </span>
          <span className="brand-name">Seller Footprints</span>
        </a>
        <span className="workspace-tag">EOD WORKSPACE</span>
      </header>

      <nav className="primary-nav" aria-label="Primary navigation">
        {NAVIGATION.map((item) => (
          <a
            key={item.path}
            className={currentPath === item.path ? "nav-link is-active" : "nav-link"}
            href={item.path}
            aria-current={currentPath === item.path ? "page" : undefined}
            onClick={(event) => navigate(event, item.path)}
          >
            <NavigationIcon name={item.icon} />
            <span>{item.label}</span>
          </a>
        ))}
      </nav>

      {(!isOnline ||
        supportsServiceWorker === false ||
        storageRecoveryError ||
        databaseUpgradeBlocked) && (
        <div
          className="environment-notices"
          role="region"
          aria-label="Application status"
        >
          {!isOnline && <FeedbackState kind="offline" />}
          {supportsServiceWorker === false && <FeedbackState kind="unsupported" />}
          <StorageRecoveryNotice
            databaseUpgradeBlocked={databaseUpgradeBlocked}
            storageRecoveryError={storageRecoveryError}
            storageRecoveryRetrying={storageRecoveryRetrying}
            onRetry={() => void retryStorageRecovery()}
            onReload={() => window.location.reload()}
          />
        </div>
      )}

      {currentPath === "/" ? (
        <main className="home-layout">
          <section className="intro" aria-labelledby="page-title">
            <p className="section-eyebrow">NEXT-SESSION REFERENCE WORKSPACE</p>
            <h1 id="page-title">A clearer view of market positioning.</h1>
            <p className="intro-copy">
              Prepare evidence-backed NIFTY reference zones from completed official NSE
              end-of-day reports.
            </p>
            <p className="scope-note">
              Built for next-session context. No live prices, live OI or intraday seller
              detection.
            </p>
          </section>

          <section className="workspace-card" aria-labelledby="workspace-title">
            <div className="card-topline">
              <span className="card-label">YOUR WORKSPACE</span>
              <span
                className={
                  isOnline && supportsServiceWorker !== false
                    ? "status-pill"
                    : "status-pill is-pending"
                }
              >
                <span className="status-dot" aria-hidden="true" />
                {!isOnline
                  ? "OFFLINE"
                  : supportsServiceWorker === false
                    ? "LIMITED"
                    : "READY"}
              </span>
            </div>
            <div className="empty-state-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48" fill="none">
                <path
                  d="M14 5.75h13l8 8V39a3.25 3.25 0 0 1-3.25 3.25h-17.5A3.25 3.25 0 0 1 11 39V9a3.25 3.25 0 0 1 3-3.25Z"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinejoin="round"
                />
                <path
                  d="M27 6v9h8M17.5 24h13M17.5 30h13M17.5 36h8"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <FeedbackState kind="empty" id="workspace-title" />
            <div className="card-divider" />
            <p className="card-footnote">
              Analysis will use verified reports for the selected completed trading
              session.
            </p>
          </section>
          <InstallGuide />
        </main>
      ) : currentPath === "/settings" ? (
        <StorageSettings />
      ) : (
        <main className="section-layout">
          <section className="section-intro" aria-labelledby="page-title">
            <p className="section-eyebrow">SELLER FOOTPRINTS WORKSPACE</p>
            <h1 id="page-title">{activePage?.label ?? "Page not found"}</h1>
            <p className="intro-copy">
              {activePage?.description ??
                "This address is not part of the approved workspace navigation."}
            </p>
          </section>

          <section className="workspace-card section-placeholder">
            <div className="card-topline">
              <span className="card-label">SECTION STATUS</span>
              <span className="status-pill is-pending">
                <span className="status-dot" aria-hidden="true" />
                {activePage ? "PLANNED" : "NOT FOUND"}
              </span>
            </div>
            <h2>
              {activePage ? "This section is not available yet" : "No matching section"}
            </h2>
            <p className="empty-state-copy">
              {activePage
                ? "The navigation is ready. This section will be implemented in its planned project step. No market data has been imported."
                : "Use the approved workspace navigation to open an available section."}
            </p>
            <div className="card-divider" />
            <p className="card-footnote">
              No live prices, live OI, intraday seller detection or trading actions are
              provided here.
            </p>
          </section>
        </main>
      )}

      <footer className="app-footer">
        <span>SELLER FOOTPRINTS</span>
        <p>
          EOD-derived reference zones are estimates, not guaranteed support or resistance
          and not trading signals.
        </p>
      </footer>
    </div>
  );
}

export default App;
