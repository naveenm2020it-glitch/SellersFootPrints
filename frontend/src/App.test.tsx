import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("App layout", () => {
  it("renders a responsive workspace without requiring market data", () => {
    const markup = renderToStaticMarkup(createElement(App));

    expect(markup).toContain("Seller Footprints");
    expect(markup).toContain("A clearer view of market positioning.");
    expect(markup).toContain("No analysis yet");
    expect(markup).toContain("No market data has been imported.");
    expect(markup).toContain(
      "No live prices, live OI or intraday seller detection.",
    );
  });
});

describe("PWA manifest", () => {
  it("defines the installable app identity, display mode, colors and icon", () => {
    const manifest = JSON.parse(
      readFileSync(
        new URL("../public/manifest.webmanifest", import.meta.url),
        "utf8",
      ),
    );
    const icon = readFileSync(
      new URL("../public/icons/app-icon.svg", import.meta.url),
      "utf8",
    );
    const icon192 = readFileSync(
      new URL("../public/icons/app-icon-192.png", import.meta.url),
    );
    const icon512 = readFileSync(
      new URL("../public/icons/app-icon-512.png", import.meta.url),
    );
    const maskableIcon = readFileSync(
      new URL("../public/icons/app-icon-maskable-512.png", import.meta.url),
    );

    expect(manifest.name).toBe("NIFTY Seller Footprints");
    expect(manifest.short_name).toBe("Seller Footprints");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
    expect(manifest.theme_color).toBe("#f5f8ff");
    expect(manifest.background_color).toBe("#f4f7fc");
    expect(manifest.icons).toContainEqual({
      src: "/icons/app-icon-192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "any",
    });
    expect(manifest.icons).toContainEqual({
      src: "/icons/app-icon-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "any",
    });
    expect(manifest.icons).toContainEqual({
      src: "/icons/app-icon-maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    });
    expect(icon192.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(icon512.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(maskableIcon.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(icon).toContain("<svg");
    expect(icon).toContain('fill="#2864dc"');
  });

  it("links the manifest and matches browser theme color to system appearance", () => {
    const html = readFileSync(
      new URL("../index.html", import.meta.url),
      "utf8",
    );

    expect(html).toContain(
      '<link rel="manifest" href="/manifest.webmanifest" />',
    );
    expect(html).toContain('media="(prefers-color-scheme: light)"');
    expect(html).toContain('media="(prefers-color-scheme: dark)"');
  });
});
