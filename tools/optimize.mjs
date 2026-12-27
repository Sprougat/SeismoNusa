// Bake static spatial calculations only. Never rewrite the USGS files.
import fs from 'node:fs/promises';
import sharp from 'sharp';
import { geography } from '../js/atlas.js';
import { signature, assignCodes } from '../js/regions.js';
const read = async (path) => JSON.parse(await fs.readFile(path, 'utf8'));
const raw = await read('data/earthquakes.geojson'),
  geo = await read('data/regions.geojson');
const codes = assignCodes(
  raw.features.map((f) => f.geometry.coordinates),
  geo,
);
if (!codes.every((i) => Number.isInteger(i) && i >= 0 && i < 5)) throw Error('Unassigned event');
await fs.writeFile(
  'data/region-index.json',
  JSON.stringify({ signature: await signature(raw, geo, codes.join('')), codes: codes.join('') }),
);
// Rasterize the same five island paths at the native DEM resolution. Keep the
// live SVG outlines, pointer targets and regional photo clips in the browser.
const source = 'assets/relief.webp';
const { width, height } = await sharp(source).metadata();
const paths = geography(geo)
  .map(({ d }) => `<path d="${d}" fill-rule="evenodd"/>`)
  .join('');
const mask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="-80 -40 1125 500">${paths}</svg>`,
);
const info = await sharp(source)
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .webp({ quality: 95, alphaQuality: 100, effort: 6 })
  .toFile('assets/land.webp');
console.log(codes.length, 'region codes | relief bytes', info.size);
