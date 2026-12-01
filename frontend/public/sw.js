const CACHE_PREFIX = "seller-footprints-app-shell-";
const CACHE_NAME = `${CACHE_PREFIX}v1`;
const PRECACHE_PATHS = [
  "/manifest.webmanifest",
  "/icons/app-icon-192.png",
  "/icons/app-icon-512.png",
  "/icons/app-icon-maskable-512.png",
  "/icons/app-icon.svg",
];

function getBuildAssetPaths(html) {
  const paths = new Set();
  const attributes = /(?:src|href)=["']([^"']+)["']/g;
  let match;

  while ((match = attributes.exec(html)) !== null) {
    try {
      const url = new URL(match[1], self.location.origin);

      if (
        url.origin === self.location.origin &&
        !url.search &&
        !url.hash &&
        /^\/assets\/[^/]+\.(?:js|css)$/.test(url.pathname)
      ) {
        paths.add(url.pathname);
      }
    } catch {
      // Ignore malformed or unsupported asset references.
    }
  }

  return [...paths];
}

function isCacheableAppAsset(url) {
  return (
    url.origin === self.location.origin &&
    !url.search &&
    !url.hash &&
    (PRECACHE_PATHS.includes(url.pathname) ||
      /^\/assets\/[^/]+\.(?:js|css)$/.test(url.pathname))
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const documentResponse = await fetch("/", { cache: "reload" });

      if (!documentResponse.ok) {
        throw new Error("Unable to fetch the application shell for precaching.");
      }

      const html = await documentResponse.clone().text();
      const cache = await caches.open(CACHE_NAME);

      await cache.put(new URL("/", self.location.origin).href, documentResponse);
      await cache.addAll([...PRECACHE_PATHS, ...getBuildAssetPaths(html)]);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;

  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    if (url.pathname !== "/" && url.pathname !== "/index.html") {
      return;
    }

    event.respondWith(
      fetch(request).catch(async () => {
        const cachedShell = await caches.match(new URL("/", self.location.origin).href, {
          cacheName: CACHE_NAME,
        });

        return cachedShell || Response.error();
      }),
    );
    return;
  }

  if (!isCacheableAppAsset(url)) {
    return;
  }

  event.respondWith(
    (async () => {
      const cachedAsset = await caches.match(request, { cacheName: CACHE_NAME });

      if (cachedAsset) {
        return cachedAsset;
      }

      const response = await fetch(request);

      if (response.ok && response.type !== "opaque") {
        const cache = await caches.open(CACHE_NAME);
        await cache.put(request, response.clone());
      }

      return response;
    })(),
  );
});
