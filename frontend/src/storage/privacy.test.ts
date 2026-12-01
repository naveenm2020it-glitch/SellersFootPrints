import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const storageAndAppSources = [
  "./db.ts",
  "./hash.ts",
  "./manager.ts",
  "./repository.ts",
  "./backup-archive.ts",
  "./backup-restore.ts",
  "./backup-crypto.ts",
  "../StorageSettings.tsx",
  "../App.tsx",
].map((path) => readFileSync(new URL(path, import.meta.url), "utf8"));

describe("local-data privacy boundaries", () => {
  it("does not give storage or app modules direct network egress APIs", () => {
    const forbiddenNetworkApis = [
      /\bfetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /\bsendBeacon\s*\(/,
      /\bWebSocket\b/,
      /\bEventSource\b/,
    ];

    for (const source of storageAndAppSources) {
      for (const pattern of forbiddenNetworkApis) {
        expect(source).not.toMatch(pattern);
      }
    }
  });

  it("does not load third-party scripts or telemetry packages", () => {
    const html = readFileSync(new URL("../../index.html", import.meta.url), "utf8");
    const packageJson = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const dependencies = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
    };
    const telemetryPackage =
      /analytics|telemetry|posthog|mixpanel|segment|sentry|datadog/i;

    expect(html).not.toMatch(/<script[^>]+src=["']https?:\/\//i);
    expect(
      Object.keys(dependencies).filter((name) => telemetryPackage.test(name)),
    ).toEqual([]);
  });
});
