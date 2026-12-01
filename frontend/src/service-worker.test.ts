import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it, vi } from "vitest";

const workerSource = readFileSync(new URL("../public/sw.js", import.meta.url), "utf8");
const origin = "https://seller-footprints.test";
const buildHtml = `
  <script type="module" src="/assets/index-abc123.js"></script>
  <link rel="stylesheet" href="/assets/index-def456.css">
  <script src="/api/analysis.js"></script>
  <script src="/assets/market-data.json"></script>
`;

function createWorker() {
  const handlers = new Map<string, (event: Record<string, unknown>) => void>();
  const entries = new Map<string, Response>();
  const cacheName = "seller-footprints-app-shell-v1";
  const cache = {
    addAll: vi.fn(async (paths: string[]) => {
      for (const path of paths) {
        entries.set(new URL(path, origin).href, new Response(`cached ${path}`));
      }
    }),
    put: vi.fn(async (request: Request | string, response: Response) => {
      const key =
        typeof request === "string" ? new URL(request, origin).href : request.url;
      entries.set(key, response);
    }),
  };
  const caches = {
    open: vi.fn(async () => cache),
    keys: vi.fn(async () => ["seller-footprints-app-shell-v0", cacheName]),
    delete: vi.fn(async () => true),
    match: vi.fn(async (request: Request | string) => {
      const key =
        typeof request === "string" ? new URL(request, origin).href : request.url;
      return entries.get(key);
    }),
  };
  const fetch = vi.fn(async (request: Request | string) => {
    const url = new URL(typeof request === "string" ? request : request.url, origin);
    if (url.pathname === "/") {
      return new Response(buildHtml, { headers: { "Content-Type": "text/html" } });
    }
    return new Response(`network ${url.pathname}`);
  });
  const self = {
    location: { origin },
    addEventListener: (
      name: string,
      handler: (event: Record<string, unknown>) => void,
    ) => {
      handlers.set(name, handler);
    },
    skipWaiting: vi.fn(async () => undefined),
    clients: { claim: vi.fn(async () => undefined) },
  };

  runInNewContext(workerSource, { self, caches, fetch, URL, Promise, Set, Response });

  return { handlers, entries, cache, caches, fetch, self };
}

describe("service worker app-shell cache", () => {
  it("precaches only the app shell and built JavaScript/CSS assets", async () => {
    const worker = createWorker();
    let installPromise: Promise<void> | undefined;

    worker.handlers.get("install")?.({
      waitUntil: (promise: Promise<void>) => {
        installPromise = promise;
      },
    });
    await installPromise;

    const cachedPaths = [...worker.entries.keys()].map((key) => new URL(key).pathname);

    expect(cachedPaths).toContain("/");
    expect(cachedPaths).toContain("/manifest.webmanifest");
    expect(cachedPaths).toContain("/icons/app-icon-192.png");
    expect(cachedPaths).toContain("/icons/app-icon-512.png");
    expect(cachedPaths).toContain("/icons/app-icon-maskable-512.png");
    expect(cachedPaths).toContain("/icons/app-icon.svg");
    expect(cachedPaths).toContain("/assets/index-abc123.js");
    expect(cachedPaths).toContain("/assets/index-def456.css");
    expect(cachedPaths).not.toContain("/api/analysis.js");
    expect(cachedPaths).not.toContain("/assets/market-data.json");
  });

  it("does not intercept or cache reports, API data or analysis results", async () => {
    const worker = createWorker();
    let fetchHandler: ((event: Record<string, unknown>) => void) | undefined;
    worker.handlers.get("fetch")?.(({
      request: new Request(`${origin}/api/analysis-results`),
      respondWith: () => {
        fetchHandler = () => undefined;
      },
    } as unknown) as Record<string, unknown>);

    expect(fetchHandler).toBeUndefined();

    const reportRequest = new Request(`${origin}/downloads/nse-option-chain.csv`);
    let reportIntercepted = false;
    worker.handlers.get("fetch")?.({
      request: reportRequest,
      respondWith: () => {
        reportIntercepted = true;
      },
    });

    expect(reportIntercepted).toBe(false);
    const cachedAnalysisResult = [...worker.entries.keys()].some((key) =>
      key.includes("analysis-results"),
    );
    const cachedReport = [...worker.entries.keys()].some((key) =>
      key.includes("nse-option-chain"),
    );

    expect(cachedAnalysisResult).toBe(false);
    expect(cachedReport).toBe(false);
  });

  it("caches app JavaScript but ignores data files under /assets", async () => {
    const worker = createWorker();
    const assetRequest = new Request(`${origin}/assets/lazy-789.js`);
    let assetResponse: Promise<Response> | undefined;

    worker.handlers.get("fetch")?.({
      request: assetRequest,
      respondWith: (promise: Promise<Response>) => {
        assetResponse = promise;
      },
    });
    await assetResponse;

    expect(worker.entries.has(assetRequest.url)).toBe(true);

    let dataIntercepted = false;
    worker.handlers.get("fetch")?.({
      request: new Request(`${origin}/assets/normalized-market-data.json`),
      respondWith: () => {
        dataIntercepted = true;
      },
    });

    expect(dataIntercepted).toBe(false);
  });
});
