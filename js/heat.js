// The original 32px radial opacity profile, sampled at quarter-pixel offsets.
// Store runs of non-transparent pixels. Blend in event order to keep rounding identical.
const kernels = new Map();
function kernel(size) {
  if (kernels.has(size)) return kernels.get(size);
  const r = size / 2;
  const stamps = Array.from({ length: 16 }, (_, phase) => {
    const cx = r + (phase & 3) * 0.25 - 0.5,
      cy = r + (phase >> 2) * 0.25 - 0.5;
    const weights = new Uint16Array(size * size);
    const begin = new Uint8Array(size),
      end = new Uint8Array(size);
    for (let y = 0; y < size; y++) {
      let left = size,
        right = 0;
      for (let x = 0; x < size; x++) {
        const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
        const alpha = Math.round(68 * (1 - d / r));
        if (alpha <= 0) continue;
        weights[y * size + x] = alpha << 8;
        left = Math.min(left, x);
        right = x + 1;
      }
      begin[y] = left;
      end[y] = right;
    }
    return { weights, begin, end };
  });
  kernels.set(size, stamps);
  return stamps;
}
let blend, colors;
function palette() {
  if (blend) return;
  blend = new Uint8Array(69 * 256);
  for (let a = 0; a <= 68; a++)
    for (let b = 0; b < 256; b++) blend[(a << 8) + b] = Math.round(a + b * (1 - a / 255));
  const rgba = new Uint8ClampedArray(256 * 4);
  colors = new Uint32Array(rgba.buffer);
  for (let a = 1; a < 256; a++) {
    const v = a / 255;
    rgba.set([a * 2, 210 * (1 - v) + 40, 160 * (1 - v), a * 0.9], a * 4);
  }
}

// Run the same small blend loop for each point from the first full draw,
// so the first zoom can already reuse the optimized code.
function stamp(field, stride, dst, size, kernel, lut) {
  const { weights, begin, end } = kernel;
  for (let row = 0; row < size; row++, dst += stride) {
    let at = dst + begin[row],
      src = row * size + begin[row];
    const last = dst + end[row];
    while (at < last) {
      field[at] = lut[weights[src++] + field[at]];
      at++;
    }
  }
}

// Both resolutions use the same hot loops. Coordinates are quantized in
// integer quarter pixels to keep the first zoom as cheap as subsequent ones.
function accumulate(field, stride, margin, list, units, size, stamps, lut) {
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;
  for (let j = 0; j < list.length; j++) {
    const p = list[j].p;
    const x = Math.round(p[0] * units),
      y = Math.round(p[1] * units);
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    const dst = ((y >> 2) + margin) * stride + (x >> 2) + margin;
    stamp(field, stride, dst, size, stamps[((y & 3) << 2) + (x & 3)], lut);
  }

  return { minX: minX >> 2, maxX: maxX >> 2, minY: minY >> 2, maxY: maxY >> 2 };
}
function surface(scale) {
  const size = 64 * scale,
    radius = size / 2,
    stamps = kernel(size);
  const tmp = document.createElement('canvas'),
    c = tmp.getContext('2d');
  let field, image, pixels;
  function prepare(width, height) {
    const w = Math.ceil(width * scale),
      h = Math.ceil(height * scale);
    // Keep the full kernel for points up to 20 CSS pixels outside the viewport.
    const margin = 20 * scale + 1,
      pad = radius + margin,
      stride = w + 2 * pad;
    const rows = h + 2 * pad;
    if (!field || tmp.width !== stride || tmp.height !== rows) {
      tmp.width = stride;
      tmp.height = rows;
      field = new Uint8Array(stride * rows);
      image = c.createImageData(stride, rows);
      pixels = new Uint32Array(image.data.buffer);
    }
    return { w, h, margin, pad, stride, rows };
  }
  function paint(ctx, list, width, height) {
    const { w, h, margin, pad, stride, rows } = prepare(width, height);
    field.fill(0);
    c.clearRect(0, 0, stride, rows);
    const { minX, minY, maxX, maxY } = accumulate(
      field,
      stride,
      margin,
      list,
      4 * scale,
      size,
      stamps,
      blend,
    );
    // Preserve the margins of clipped kernels so a pan can reveal them.
    const left = minX + margin - 1,
      top = minY + margin - 1;
    const right = maxX + margin + size + 1,
      bottom = maxY + margin + size + 1;
    for (let y = top; y < bottom; y++) {
      const stop = y * stride + right;
      for (let i = y * stride + left; i < stop; i++) pixels[i] = colors[field[i]];
    }
    c.putImageData(image, 0, 0, left, top, right - left, bottom - top);
    ctx.drawImage(tmp, pad, pad, w, h, 0, 0, w / scale, h / scale);
    return pad;
  }
  return { tmp, paint, prepare };
}

export function heatLayer() {
  palette();
  const full = surface(1),
    moving = surface(0.5);
  let cached;
  return (ctx, list, width, height, inMotion, zoom, rows) => {
    if (!list.length) return;
    // A pure translation of a complete layer needs no recalculation.
    // Reproject the hits each frame and reuse the full-size bitmap only if every
    // original record is still visible. Zoom, clipping or data changes invalidate it.
    const [x, y] = list[0].p;
    if (
      inMotion &&
      cached &&
      cached.rows === rows &&
      cached.zoom === zoom &&
      list.length === rows.length
    ) {
      ctx.drawImage(full.tmp, x - cached.x - cached.pad, y - cached.y - cached.pad);
      return;
    }
    if (!inMotion) moving.prepare(width, height);
    const pad = (inMotion ? moving : full).paint(ctx, list, width, height);
    if (!inMotion) cached = list.length === rows.length ? { rows, zoom, x, y, pad } : null;
  };
}
