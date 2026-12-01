import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App, { StorageRecoveryNotice } from "./App";
import { FeedbackState, type FeedbackKind } from "./FeedbackState";

describe("App layout", () => {
  it("renders the empty workspace without market data", () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain("Seller Footprints");
    expect(markup).toContain("No analysis yet");
    expect(markup).toContain("No market data has been imported.");
    expect(markup).toContain("ANDROID · CHROME");
    expect(markup).toContain("Install and create shortcut");
    expect(markup).toContain("Install app");
  });
});

describe("PWA manifest", () => {
  it("declares the app as installable", () => {
    const manifestPath = new URL("../public/manifest.webmanifest", import.meta.url);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

    expect(manifest.name).toBe("NIFTY Seller Footprints");
    expect(manifest.short_name).toBe("Seller Footprints");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
  });

  it("declares standard and maskable Android icons", () => {
    const manifestPath = new URL("../public/manifest.webmanifest", import.meta.url);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const iconPaths = manifest.icons.map((icon: { src: string }) => icon.src);

    expect(iconPaths).toContain("/icons/app-icon-192.png");
    expect(iconPaths).toContain("/icons/app-icon-512.png");
    expect(iconPaths).toContain("/icons/app-icon-maskable-512.png");
  });

  it("provides valid PNG icon files", () => {
    const iconFiles = [
      "../public/icons/app-icon-192.png",
      "../public/icons/app-icon-512.png",
      "../public/icons/app-icon-maskable-512.png",
    ];

    for (const file of iconFiles) {
      const iconPath = new URL(file, import.meta.url);
      const icon = readFileSync(iconPath);

      expect(icon.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    }
  });

  it("links the manifest and system theme colors in the HTML", () => {
    const htmlPath = new URL("../index.html", import.meta.url);
    const html = readFileSync(htmlPath, "utf8");

    expect(html).toContain("/manifest.webmanifest");
    expect(html).toContain("prefers-color-scheme: light");
    expect(html).toContain("prefers-color-scheme: dark");
  });
});

describe("Workspace navigation", () => {
  it("renders all eight approved navigation destinations", () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain('aria-label="Primary navigation"');
    expect(markup).toContain('href="/analysis-setup"');
    expect(markup).toContain('href="/nse-data"');
    expect(markup).toContain('href="/footprints"');
    expect(markup).toContain('href="/sr-levels"');
    expect(markup).toContain('href="/backtesting"');
    expect(markup).toContain('href="/model-manager"');
    expect(markup).toContain('href="/settings"');
  });
});

describe("Workspace feedback states", () => {
  const states: { kind: FeedbackKind; role: string; title: string }[] = [
    { kind: "loading", role: "status", title: "Preparing your workspace" },
    { kind: "empty", role: "status", title: "No analysis yet" },
    { kind: "validation-error", role: "alert", title: "This item needs attention" },
    { kind: "unsupported", role: "alert", title: "Browser feature unavailable" },
    { kind: "offline", role: "status", title: "You're offline" },
  ];

  for (const state of states) {
    it(`renders the ${state.kind} state accessibly`, () => {
      const markup = renderToStaticMarkup(
        createElement(FeedbackState, { kind: state.kind }),
      );

      expect(markup).toContain(`role="${state.role}"`);
      expect(markup.replaceAll("&#x27;", "'")).toContain(state.title);
      expect(markup).toContain("feedback-state");
    });
  }
});

describe("Local storage recovery notice", () => {
  it("shows an accessible retry action after interrupted local recovery", () => {
    const markup = renderToStaticMarkup(
      createElement(StorageRecoveryNotice, {
        databaseUpgradeBlocked: false,
        storageRecoveryError: true,
        storageRecoveryRetrying: false,
        onRetry: () => undefined,
        onReload: () => undefined,
      }),
    );

    expect(markup).toContain('role="alert"');
    expect(markup).toContain("A previous local-data operation could not finish.");
    expect(markup).toContain("Retry local recovery");
  });

  it("explains how to recover from a blocked database upgrade", () => {
    const markup = renderToStaticMarkup(
      createElement(StorageRecoveryNotice, {
        databaseUpgradeBlocked: true,
        storageRecoveryError: false,
        storageRecoveryRetrying: false,
        onRetry: () => undefined,
        onReload: () => undefined,
      }),
    );

    expect(markup).toContain(
      "A database upgrade is waiting for another open Seller Footprints tab.",
    );
    expect(markup).toContain("Retry database connection");
  });
});

describe("Workspace safety boundaries", () => {
  it("does not expose live-price, broker or order-execution controls", () => {
    const markup = renderToStaticMarkup(createElement(App));
    const hrefs = [...markup.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);

    expect(markup).toContain("No live prices, live OI or intraday seller");
    expect(markup).not.toContain("<button");
    expect(markup).not.toContain("<form");
    expect(markup).not.toContain("<input");
    expect(markup).not.toContain("Place order");
    expect(markup).not.toContain("Execute order");
    expect(hrefs.every((href) => href.startsWith("/") && !href.startsWith("//"))).toBe(
      true,
    );
  });
});
