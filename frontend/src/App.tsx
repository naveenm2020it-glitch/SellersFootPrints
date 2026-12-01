function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="NIFTY Seller Footprints home">
          <span className="brand-mark" aria-hidden="true">
            SF
          </span>
          <span className="brand-name">Seller Footprints</span>
        </a>
        <span className="workspace-tag">EOD WORKSPACE</span>
      </header>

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
            <span className="status-pill">
              <span className="status-dot" aria-hidden="true" />
              READY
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
          <h2 id="workspace-title">No analysis yet</h2>
          <p className="empty-state-copy">
            No market data has been imported. Your workspace is ready for the setup and
            report-import steps.
          </p>
          <div className="card-divider" />
          <p className="card-footnote">
            Analysis will use verified reports for the selected completed trading session.
          </p>
        </section>
      </main>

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
