// A single versioned cache per scope. Only cache the application's public, local files.
const prefix = 'seismonusa-' + self.registration.scope + '-';
const version = prefix + 'v5';
const files = [
  'index.html',
  'app.js',
  'style.css',
  'data/earthquakes.geojson',
  'data/regions.geojson',
  'data/region-index.json',
  'data/world.json',
  'assets/fonts/plex.woff2',
  'assets/fonts/source.woff2',
  'assets/contour.svg',
  'assets/logo.svg',
  'assets/land.webp',
  'assets/bathymetry.webp',
  ...[0, 1, 2, 3, 4].map((n) => 'assets/images/' + n + '.webp'),
  ...[
    'atlas',
    'charts',
    'compare',
    'config',
    'controls',
    'core',
    'exports',
    'heat',
    'map',
    'model',
    'pages',
    'regions',
    'region-worker',
    'scene',
  ].map((name) => 'js/' + name + '.js'),
  ...['chart', 'geo', 'icons', 'three', 'zip'].map((name) => 'vendor/' + name + '.js'),
  'vendor/LICENSES.txt',
];
const address = (file) => new URL(file, self.registration.scope).href;
const paths = new Set(files.map(address));
const pending = new Map();
const storage = caches.open(version);
const home = address('index.html');

// Share concurrent foreground and offline requests. Respond to the page as soon
// as bytes arrive, while cache writes finish under the fetch event's lifetime.
async function resource(key, request, extend) {
  const cache = await storage;
  const hit = await cache.match(key);
  if (hit) return hit;
  let entry = pending.get(key);
  if (!entry) {
    const response = fetch(request);
    const saved = response
      .then((r) => (r.ok ? cache.put(key, r.clone()) : undefined))
      .finally(() => pending.delete(key));
    entry = { response, saved };
    pending.set(key, entry);
  }
  extend(entry.saved.catch(() => {}));
  return (await entry.response).clone();
}

self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== version) await caches.delete(name);
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  url.hash = '';
  const key = url.href === self.registration.scope ? home : url.href;
  if (req.method !== 'GET' || !paths.has(key)) return;
  event.respondWith(resource(key, req, (p) => event.waitUntil(p)).catch(() => fetch(req)));
});

// Populate only missing offline assets after the first view is painted. Bound
// concurrency so background photos cannot monopolize connections.
let warming;
async function warm() {
  const cache = await storage;
  const existing = new Set((await cache.keys()).map((r) => r.url));
  const queue = [...paths].filter((k) => !existing.has(k));
  async function next() {
    while (queue.length) {
      const key = queue.shift();
      try {
        let saved;
        const response = await resource(key, new Request(key, { priority: 'low' }), (p) => (saved = p));
        if (response.body) response.body.cancel().catch(() => {});
        await saved;
      } catch {
        /* Optional assets can be filled on the next visit. */
      }
    }
  }
  await Promise.all([next(), next()]);
}
self.addEventListener('message', (event) => {
  if (event.data !== 'warm') return;
  warming ??= warm().finally(() => (warming = null));
  event.waitUntil(warming);
});
