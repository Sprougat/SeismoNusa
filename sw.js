// Cache only this project's own public static assets, within its registration scope.
const prefix = 'seismonusa-' + self.registration.scope + '-';
const version = prefix + 'v1';
const files = [
  './',
  'index.html',
  'app.js',
  'style.css',
  'data/earthquakes.geojson',
  'data/regions.geojson',
  'data/world.json',
  'assets/fonts/plex.woff2',
  'assets/fonts/source.woff2',
  'assets/contour.svg',
  'assets/logo.svg',
  'assets/relief.webp',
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
    'map',
    'model',
    'pages',
    'scene',
  ].map((name) => 'js/' + name + '.js'),
  ...['chart', 'geo', 'icons', 'three', 'zip'].map((name) => 'vendor/' + name + '.js'),
  'vendor/LICENSES.txt',
];
const paths = new Set(files.map((v) => new URL(v, self.registration.scope).href));
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(version)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== version) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const request = e.request;
  const address = new URL(request.url);
  address.hash = '';
  const key = address.href;
  if (request.method !== 'GET' || !paths.has(key)) return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(version);
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(key, response.clone());
        return response;
      } catch {
        return (await cache.match(key)) || Response.error();
      }
    })(),
  );
});
