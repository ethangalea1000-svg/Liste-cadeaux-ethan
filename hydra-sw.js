const CACHE = "hydra-os-static-v10";
const OLD = ["hydra-os-v9"];
const STATIC = ["./", "index.html", "hydra-interactive.html", "hydra-manifest.json", "hydra-webos-config.json", "hydra-terminal-config.json", "hydra-audio.js", "hydra-vm-pix.js", "hydra-vm-expansion.js"];

const scope = new URL(self.registration.scope);
const staticUrls = new Set(STATIC.map(path => new URL(path, scope).href));

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Une ressource manquante ne bloque pas les autres pages hors ligne.
    await Promise.all([...staticUrls].map(async url => {
      try {
        const response = await fetch(url, {cache:"reload", redirect:"error"});
        if (response.ok) await cache.put(url, response);
      } catch {}
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(name => OLD.includes(name)).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => {
  const request = event.request;
  // Aucun URL avec paramètre d'invitation, réponse externe ou donnée d'API en cache.
  if(request.method !== "GET" || !staticUrls.has(request.url) || request.headers.has("range")) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if(response.ok && !response.redirected && response.url === request.url) {
        try { await cache.put(request, response.clone()); } catch {}
      }
      return response;
    } catch {
      return await cache.match(request) || Response.error();
    }
  })());
});
