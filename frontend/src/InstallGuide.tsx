export function InstallGuide() {
  return (
    <section className="install-guide-card" aria-labelledby="install-guide-title">
      <div className="card-topline">
        <span className="card-label">SUPPORTED MOBILE BROWSER</span>
        <span className="install-guide-browser">ANDROID · CHROME</span>
      </div>
      <h2 id="install-guide-title">Install this workspace on your phone</h2>
      <p className="install-guide-intro">
        Add Seller Footprints to your Android app list for a standalone app-style launch.
      </p>
      <ol className="install-guide-steps">
        <li>
          <span className="install-step-number" aria-hidden="true">
            1
          </span>
          <div>
            <strong>Open this site in Chrome</strong>
            <p>Use the Chrome app on your Android phone and open this workspace.</p>
          </div>
        </li>
        <li>
          <span className="install-step-number" aria-hidden="true">
            2
          </span>
          <div>
            <strong>Open the More menu</strong>
            <p>Tap the three-dot menu (⋮) beside the address bar.</p>
          </div>
        </li>
        <li>
          <span className="install-step-number" aria-hidden="true">
            3
          </span>
          <div>
            <strong>Install the web app</strong>
            <p>
              Choose “Install and create shortcut” or “Install app”, then select “Install”
              and follow Android’s prompt.
            </p>
          </div>
        </li>
      </ol>
      <p className="install-guide-note">
        Menu wording can vary by Chrome version. After installation, open Seller
        Footprints from your Home screen or app list.
      </p>
    </section>
  );
}
