const sharp = require('sharp');
async function run() {
  const w = 2560,
    h = 1138,
    d = new Float32Array(w * 1280);
  for (let x = 48; x <= 57; x++)
    for (let y = 30; y <= 34; y++) {
      const a = await sharp('tools/cache/' + x + '_' + y + '.png')
        .removeAlpha()
        .raw()
        .toBuffer();
      for (let i = 0; i < 65536; i++)
        d[((y - 30) * 256 + (i >> 8)) * w + (x - 48) * 256 + (i % 256)] =
          a[i * 3] * 256 + a[i * 3 + 1] + a[i * 3 + 2] / 256 - 32768;
    }
  const pixels = Buffer.alloc(w * h * 3),
    sea = Buffer.alloc(w * h);
  const clamp = (x) => Math.min(255, Math.max(0, x));
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const lat = ((10 - (y * 360) / 16384) * Math.PI) / 180;
      const i = Math.round(512 - (16384 * Math.asinh(Math.tan(lat))) / (2 * Math.PI)) * w + x;
      const e = Math.max(d[i], 0),
        s = (d[i - 1] - d[i + 1] + d[i - w] - d[i + w]) * 0.15,
        t = Math.min(1, Math.sqrt(e / 1600));
      const base = [206 - t * 80, 201 - t * 77, 163 - t * 68];
      for (let k = 0; k < 3; k++) pixels[(y * w + x) * 3 + k] = clamp(base[k] + s + (e > 1900 ? 42 : 0));
      const v = Math.floor(d[i] / 620);
      sea[y * w + x] =
        d[i] < -100 && (Math.floor(d[i - 1] / 620) !== v || Math.floor(d[i - w] / 620) !== v) ? 80 : 255;
    }
  await sharp(pixels, { raw: { width: w, height: h, channels: 3 } })
    .webp({ quality: 92 })
    .toFile('assets/relief.webp');
  await sharp(sea, { raw: { width: w, height: h, channels: 1 } })
    .blur(0.8)
    .webp({ quality: 85 })
    .toFile('assets/bathymetry.webp');
}
run();
