import { pip, distance } from '../vendor/geo.js';
export { distance };
export const years = [2023, 2024, 2025],
  zones = ['Daratan', 'Perairan kepulauan', 'Laut teritorial'],
  mags = ['4.5 – <5', '5 – <5.5', '5.5 – <6', '6 – <6.5', '6.5 – <7', '≥7'],
  day = 86400000;
export const dateKey = (t) => new Date(t).toISOString().slice(0, 10);
export function period(t) {
  const date = dateKey(t),
    year = +date.slice(0, 4),
    month = +date.slice(5, 7);
  return {
    year,
    month,
    date,
    ym: date.slice(0, 7),
    quarter: Math.ceil(month / 3),
    semester: Math.ceil(month / 6),
    hour: new Date(t).getUTCHours(),
  };
}
export const days = Array.from({ length: (Date.UTC(2026, 0) - Date.UTC(2023, 0)) / day }, (_, i) =>
  period(Date.UTC(2023, 0) + i * day),
);
export const unique = (a) => Array.from(new Set(a));
export function bounds(poly) {
  let a = Infinity,
    b = Infinity,
    c = -Infinity,
    d = -Infinity;
  for (const [x, y] of poly) {
    a = Math.min(a, x);
    b = Math.min(b, y);
    c = Math.max(c, x);
    d = Math.max(d, y);
  }
  return [a, b, c, d];
}
// Nearest point on coast in a local equirectangular plane centered at the event.
// Test containing polygons before assigning any offshore point.
export function classifier(geo) {
  const parts = geo.features.flatMap(({ geometry, id }) =>
    geometry.coordinates.map((coordinates) => ({
      id,
      ring: coordinates[0],
      box: bounds(coordinates[0]),
      shape: { type: 'Polygon', coordinates },
    })),
  );
  return ([x, y]) => {
    const k = Math.cos((y * Math.PI) / 180);
    let best = Infinity,
      winner;
    for (const {
      id,
      ring,
      box: [a, b, c, d],
      shape,
    } of parts) {
      const lower = (Math.max(a - x, 0, x - c) * k) ** 2 + Math.max(b - y, 0, y - d) ** 2;
      if (lower === 0 && pip([x, y], shape)) return id;
      if (lower > best) continue;
      for (let i = 1; i < ring.length; i++) {
        const u = (ring[i - 1][0] - x) * k,
          v = ring[i - 1][1] - y,
          dx = (ring[i][0] - x) * k - u,
          dy = ring[i][1] - y - v;
        const t = Math.max(0, Math.min(1, -(u * dx + v * dy) / (dx * dx + dy * dy || 1)));
        const dist = (u + t * dx) ** 2 + (v + t * dy) ** 2;
        if (dist < best) {
          best = dist;
          winner = id;
        }
      }
    }
    return winner;
  };
}
export function normalize(raw, geo, codes = null) {
  if (raw?.type !== 'FeatureCollection' || !Array.isArray(raw.features) || geo?.features?.length !== 5)
    throw Error('GeoJSON');
  const ids = new Set(),
    assign = codes ? null : classifier(geo);
  const q = {
      total: raw.features.length,
      duplicates: 0,
      badId: 0,
      badCoord: 0,
      badTime: 0,
      badMag: 0,
      badFeature: 0,
      missing: {},
      annual: {},
    },
    events = [];
  const allFields = new Set();
  for (const feature of raw.features) {
    for (const key of Object.keys(feature?.properties || {})) allFields.add(key);
  }
  const fields = [...allFields];
  for (const key of fields) q.missing[key] = 0;
  for (const [sourceIndex, f] of raw.features.entries()) {
    const p = f?.properties || {},
      id = f?.id;
    for (const key of fields)
      if (p[key] == null || p[key] === '' || (typeof p[key] === 'number' && !Number.isFinite(p[key])))
        q.missing[key]++;
    if (!id || typeof id !== 'string' || !id.trim()) {
      q.badId++;
      continue;
    }
    if (ids.has(id)) {
      q.duplicates++;
      continue;
    }
    ids.add(id);
    if (f.type !== 'Feature' || f.geometry?.type !== 'Point' || !Array.isArray(f.geometry.coordinates)) {
      q.badFeature++;
      continue;
    }
    const [lon, lat, depth] = f.geometry.coordinates;
    if (![lon, lat, depth].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      q.badCoord++;
      continue;
    }
    if (!Number.isFinite(p.mag) || p.mag < 4.5) {
      q.badMag++;
      continue;
    }
    if (!Number.isFinite(p.time) || !years.includes(new Date(p.time).getUTCFullYear())) {
      q.badTime++;
      continue;
    }
    const xy = [lon, lat],
      region = codes ? codes[sourceIndex] : assign(xy);
    if (region == null) throw Error('Region');
    events.push({
      ...p,
      id,
      ...period(p.time),
      depth,
      lon,
      lat,
      xy,
      region,
      mc: Math.min(5, Math.floor(2 * (p.mag - 4.5))),
      dc: depth < 70 ? 0 : depth < 300 ? 1 : 2,
      feature: f,
    });
  }
  q.unique = ids.size;
  q.valid = events.length;
  q.complete =
    fields.length && q.total
      ? 100 * (1 - Object.values(q.missing).reduce((a, b) => a + b, 0) / (q.total * fields.length))
      : 0;
  q.annual = Object.fromEntries(years.map((y) => [y, events.filter((e) => e.year === y).length]));
  q.reconciled =
    years.every((y) => q.annual[y] === raw.metadata?.counts_by_year_utc?.[y]) &&
    q.valid === raw.metadata?.count;
  return { events: events.sort((a, b) => a.time - b.time), q, meta: raw.metadata };
}
export function inArea(xy, area) {
  if (!area) return true;
  if (area.kind === 'circle') return distance(xy, area.center) <= area.km;
  if (area.kind === 'rect') {
    const [a, b, c, d] = bounds(area.points);
    return xy[0] >= a && xy[0] <= c && xy[1] >= b && xy[1] <= d;
  }
  return pip(xy, { type: 'Polygon', coordinates: [[...area.points, area.points[0]]] });
}
export const timing = ['years', 'month', 'quarter', 'semester', 'start', 'end', 'ym', 'date', 'hour'];
export const during = (e, f) =>
  (!f.years?.length || f.years.includes(e.year)) &&
  (!f.start || e.date >= f.start) &&
  (!f.end || e.date <= f.end) &&
  ['month', 'quarter', 'semester', 'ym', 'date'].every((k) => f[k] == null || e[k] == f[k]);
let lastPeriod, lastDays;
export function calendar(f) {
  const key = JSON.stringify([f.years, f.month, f.quarter, f.semester, f.start, f.end, f.ym, f.date]);
  if (key !== lastPeriod) {
    lastPeriod = key;
    lastDays = days.filter((d) => during(d, f));
  }
  return lastDays;
}
export const matches = (e, v) =>
  [e.id, e.place, e.lon, e.lat].some((x) => String(x).toLowerCase().includes(v.toLowerCase()));
export function select(events, f = {}) {
  const area = f.area;
  const box = area?.kind === 'rect' ? bounds(area.points) : null;
  const poly =
    area?.kind === 'polygon'
      ? { type: 'Polygon', coordinates: [[...area.points, area.points[0]]] }
      : null;
  const inside = box
    ? ([x, y]) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3]
    : poly
      ? (xy) => pip(xy, poly)
      : (xy) => inArea(xy, area);

  return events.filter(
    (e) =>
      during(e, f) &&
      ['region', 'zona', 'magType', 'mc', 'dc', 'hour'].every((k) => f[k] == null || e[k] == f[k]) &&
      (f.minMag == null || e.mag >= f.minMag) &&
      (f.maxMag == null || e.mag <= f.maxMag) &&
      (f.minDepth == null || e.depth >= f.minDepth) &&
      (f.maxDepth == null || e.depth <= f.maxDepth) &&
      (!f.query || matches(e, f.query)) &&
      (!f.id || e.id.toLowerCase().includes(f.id.toLowerCase())) &&
      (!f.hidden || !f.hidden.values.includes(String(e[f.hidden.key]))) &&
      (!area || inside(e.xy)),
  );
}
export function counts(arr, key, bins) {
  const map = new Map();
  for (const e of arr) map.set(e[key], (map.get(e[key]) || 0) + 1);
  return bins.map((b) => map.get(b) || 0);
}
// A filtered selection keeps its identity until the next filter change.
const distributionCache = new WeakMap();
export function describe(arr, key) {
  if (arr.length < 100) return distribution(arr, key);
  if (!distributionCache.has(arr)) distributionCache.set(arr, new Map());
  const summaries = distributionCache.get(arr);
  if (!summaries.has(key)) summaries.set(key, distribution(arr, key));
  return summaries.get(key);
}
function distribution(arr, key) {
  const a = arr
      .map((e) => e[key])
      .filter(Number.isFinite)
      .sort((a, b) => a - b),
    count = a.length;
  if (!count) return { count };
  const quant = (p) => {
    const idx = p * (count - 1),
      n = Math.floor(idx);
    return a[n] + (a[Math.ceil(idx)] - a[n]) * (idx - n);
  };
  const mean = a.reduce((s, x) => s + x, 0) / count;
  return {
    count,
    min: a[0],
    max: a.at(-1),
    mean,
    median: quant(0.5),
    sd: Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / count),
    q1: quant(0.25),
    q3: quant(0.75),
    iqr: quant(0.75) - quant(0.25),
    p95: quant(0.95),
  };
}
export function correlation(arr) {
  const pairs = arr.filter((e) => Number.isFinite(e.mag) && Number.isFinite(e.depth));
  const m = describe(pairs, 'mag'),
    d = describe(pairs, 'depth');
  if (!m.sd || !d.sd || m.max === m.min || d.max === d.min) return null;
  return Math.min(
    1,
    Math.max(
      -1,
      pairs.reduce((s, x) => s + (x.mag - m.mean) * (x.depth - d.mean), 0) / pairs.length / m.sd / d.sd,
    ),
  );
}
const rankings = new WeakMap();
export function ranked(a) {
  if (!rankings.has(a))
    rankings.set(
      a,
      [...a].sort((a, b) => b.mag - a.mag || b.time - a.time),
    );
  return rankings.get(a);
}
export const difference = (a, b) =>
  Number.isFinite(a) && Number.isFinite(b) ? [b - a, a ? ((b - a) * 100) / a : null] : [null, null];
export const frequency = (a, f) => (calendar(f).length ? a.length / calendar(f).length : null);
export function peak(a, key) {
  if (!a.length) return [];
  const keys = unique(a.map((e) => e[key])).sort(),
    n = counts(a, key, keys),
    max = Math.max(...n);
  return keys.filter((_, i) => n[i] === max);
}
export function intervals(f, step) {
  const result = [];
  for (const d of calendar(f)) {
    const key =
      step === 'month'
        ? d.ym
        : step === 'week'
          ? Math.floor((Date.parse(d.date) - Date.UTC(2023, 0, 2)) / day / 7)
          : d.date;
    if (result.at(-1)?.key !== key) result.push({ key, start: d.date });
    result.at(-1).end = d.date;
  }
  return result;
}
