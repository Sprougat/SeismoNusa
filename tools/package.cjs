// Whitelist only project sources, prepared assets and redistributable dependencies.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { zipSync, unzipSync } = require('fflate');
const sources = [
  '.gitattributes',
  '.gitignore',
  '.vercelignore',
  'USGS_Indonesia_2023-2025_M4p5.json',
  'README.md',
  'PERFORMANCE.md',
  'app.js',
  'sw.js',
  'index.html',
  'style.css',
  'package.json',
  'package-lock.json',
  'vercel.json',
  'data/earthquakes.geojson',
  'data/regions.geojson',
  'data/region-index.json',
  'data/world.json',
];
for (const dir of ['assets', 'assets/fonts', 'assets/images', 'js', 'tools', 'tests', 'vendor']) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile() && /\.(?:woff2|webp|svg|[cm]?js|txt)$/.test(entry.name))
      sources.push(dir + '/' + entry.name);
  }
}
const input = Object.fromEntries(sources.map((file) => [file, fs.readFileSync(file)]));
const archive = zipSync(input, { level: 6 });
const decoded = unzipSync(archive);
assert.equal(Object.keys(decoded).length, sources.length);
for (const [path, buf] of Object.entries(input)) assert.ok(buf.equals(decoded[path]), path);
assert.ok(input['data/earthquakes.geojson'].equals(input['USGS_Indonesia_2023-2025_M4p5.json']));
fs.writeFileSync('SeismoNusa-source.zip', archive);
console.log(sources.length, 'verified source files, archive bytes', archive.length);
