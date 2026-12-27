import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  normalize,
  select,
  unique,
  describe,
  counts,
  years,
  zones,
  calendar,
  frequency,
  correlation,
  difference,
  intervals,
  inArea,
  distance,
  ranked,
} from '../js/model.js';
import { verifiedCodes, regionCodes } from '../js/regions.js';
import { spec } from '../js/charts.js';
import { scope, serialize } from '../js/exports.js';
import { s } from '../js/core.js';
import { project } from '../js/atlas.js';
import { unzipSync, strFromU8 } from 'fflate';
const read = (p) => fs.readFileSync(p, 'utf8');
const source = read('USGS_Indonesia_2023-2025_M4p5.json'),
  raw = JSON.parse(source),
  geo = JSON.parse(read('data/regions.geojson'));
const { events: a, q } = normalize(raw, geo);
s.events = a;
test('Every indexed region matches classification, invalid or stale codes fall back', async () => {
  const index = JSON.parse(read('data/region-index.json'));
  const codes = await verifiedCodes(raw, geo, index);
  assert.equal(codes.length, 2106);
  assert.deepEqual(normalize(raw, geo, codes).events, a);
  assert.equal(
    await verifiedCodes({ ...raw, features: raw.features.slice().reverse() }, geo, index),
    null,
  );
  assert.equal(
    await verifiedCodes(raw, { ...geo, features: geo.features.slice().reverse() }, index),
    null,
  );
  const broken = { ...index, codes: (index.codes[0] === '0' ? '1' : '0') + index.codes.slice(1) };
  assert.equal(await verifiedCodes(raw, geo, broken), null);
  assert.deepEqual(await regionCodes(raw, geo, broken), Array.from(codes));
});
test('Untouched source, IDs, metadata, annual counts', () => {
  assert.equal(source, read('data/earthquakes.geojson'));
  assert.deepEqual(
    [q.valid, q.total, q.unique, q.duplicates, q.badTime, q.badCoord, q.badMag, q.reconciled],
    [2106, 2106, 2106, 0, 0, 0, 0, true],
  );
  assert.deepEqual(counts(a, 'year', years), [799, 620, 687]);
  assert.deepEqual([describe(a, 'mag').min, describe(a, 'mag').max], [4.5, 7.6]);
  assert.equal(raw.metadata.source_count - a.length, 594);
  assert.equal(unique(a.map((e) => e.ym)).length, 36);
});
test('Coordinates preserve GeoJSON order and depth', () => {
  for (const e of a) {
    assert.deepEqual([...e.xy, e.depth], e.feature.geometry.coordinates);
    const [x, y] = project(e.xy);
    assert.ok(Math.abs(x / 20 + 94 - e.lon) < 1e-8 && Math.abs(8 - y / 20 - e.lat) < 1e-8);
  }
});
test('Exhaustive partitions for entire archive and each year', () => {
  assert.deepEqual(counts(a, 'region', [0, 1, 2, 3, 4]), [261, 234, 8, 412, 1191]);
  assert.deepEqual(counts(a, 'zona', zones), [388, 1574, 144]);
  for (const y of [null, ...years]) {
    const f = y ? { years: [y] } : {},
      rows = select(a, f);
    for (const k of [
      'annual',
      'monthly',
      'daily',
      'hour',
      'quarter',
      'histogram',
      'magnitude',
      'depthHist',
      'depth',
      'across',
      'region',
      'zone',
      'magYear',
      'depthYear',
      'regionTime',
    ]) {
      const sum = spec(k, rows, f)
        .datasets.flatMap((ds) => ds.data)
        .reduce((s, n) => s + n, 0);
      assert.equal(sum, rows.length, k);
    }
  }
});
test('UTC custom range is inclusive, multi-filter, clear and reset', () => {
  assert.equal(calendar({ years: [2024] }).length, 366);
  assert.equal(calendar({ years: [2025] }).length, 365);
  assert.equal(calendar({ start: '2024-02-29', end: '2024-02-29' }).length, 1);
  assert.equal(calendar({ month: 2, quarter: 2 }).length, 0);
  const f = {
    years: [2023, 2025],
    month: 1,
    quarter: 1,
    semester: 1,
    mc: 0,
    dc: 0,
    zona: zones[1],
    minDepth: 4,
    maxDepth: 53,
    magType: 'mb',
  };
  const result = select(a, f);
  assert.ok(result.length);
  assert.ok(
    result.every(
      (e) =>
        e.year !== 2024 &&
        e.month === 1 &&
        e.depth >= 4 &&
        e.depth <= 53 &&
        e.mag < 5 &&
        e.zona === zones[1] &&
        e.magType === 'mb',
    ),
  );
  assert.equal(
    select(a, { start: a.at(-1).date, end: a.at(-1).date }).length,
    a.filter((e) => e.date === a.at(-1).date).length,
  );
  assert.equal(select(a, {}).length, 2106);
  assert.equal(select(a, { query: 'no match' }).length, 0);
});
test('Time windows conserve events and chronology', () => {
  for (const k of ['day', 'week', 'month']) {
    const steps = intervals({}, k);
    const rows = steps.flatMap(({ start, end }) => select(a, { start, end }));
    assert.deepEqual(
      rows.map((x) => x.id),
      a.map((x) => x.id),
    );
  }
});
test('Missing optional data and zero remain distinct. Reject corrupt fields and duplicates', () => {
  const cases = structuredClone(raw.features.slice(0, 6));
  cases[0].properties.mag = null;
  cases[1].geometry.coordinates[1] = 91;
  cases[2].properties.time = Infinity;
  cases[3].id = '';
  cases[4].geometry.coordinates[2] = 0;
  const r = normalize({ ...raw, features: [...cases, cases[5]] }, geo);
  assert.deepEqual(
    [r.q.badMag, r.q.badCoord, r.q.badTime, r.q.badId, r.q.duplicates, r.q.valid],
    [1, 1, 1, 1, 1, 2],
  );
  assert.ok(r.events.some((e) => e.depth === 0));
  assert.equal(a.filter((e) => e.felt == null).length, 1844);
  assert.equal(q.missing.tz, 2106);
  assert.equal(a.at(-1).tsunami, 0);
});
test('Geodesic distance, circle, polygon and rectangle', () => {
  const points = [
    [118, -8],
    [125, -8],
    [125, -1],
    [118, -1],
  ];
  const rect = select(a, { area: { kind: 'rect', points } }),
    poly = select(a, { area: { kind: 'polygon', points } });
  assert.ok(rect.length);
  assert.deepEqual(
    rect.map((e) => e.id),
    poly.map((e) => e.id),
  );
  assert.ok(Math.abs(distance([0, 0], [0, 1]) - 111.195) < 0.001);
  const p = a[0].xy;
  assert.ok(inArea(p, { kind: 'circle', center: p, km: 1 }));
  assert.equal(
    select(a, { area: { kind: 'circle', center: p, km: 100 } }).length,
    a.filter((e) => distance(e.xy, p) <= 100).length,
  );
});
test('Statistics, percentage changes, insufficient variance', () => {
  assert.deepEqual(difference(620, 687), [67, (67 * 100) / 620]);
  assert.equal(frequency(select(a, { years: [2024] }), { years: [2024] }), 620 / 366);
  assert.equal(correlation([]), null);
  assert.equal(correlation([a[0]]), null);
  assert.equal(difference(0, 1)[1], null);
  assert.deepEqual(describe([], 'mag'), { count: 0 });
  assert.equal(describe(a, 'mag').max, ranked(a)[0].mag);
  assert.ok(Math.abs(correlation(a)) <= 1);
});
test('Exports preserve scopes, source IDs, coordinates and precision', async () => {
  const area = { kind: 'circle', center: a[0].xy, km: 100 },
    rows = select(a, { area }),
    selected = new Set(a.slice(0, 5).map((e) => e.id));
  assert.equal(scope('all', a, rows, selected, area).length, 2106);
  assert.equal(scope('filtered', a, rows, selected, area).length, rows.length);
  assert.equal(scope('area', a, [], selected, area).length, rows.length);
  const chosen = scope('selected', a, rows, selected, area);
  assert.deepEqual(
    JSON.parse(await serialize(chosen, 'geojson')).features,
    chosen.map((e) => e.feature),
  );
  assert.deepEqual(
    JSON.parse(await serialize(chosen, 'json')).map((e) => e.id),
    [...selected],
  );
  assert.equal((await serialize(chosen, 'csv')).split('\r\n').length, 6);
  const xml = strFromU8(unzipSync(await serialize(chosen, 'xlsx'))['xl/worksheets/sheet1.xml']);
  assert.equal(xml.match(/<row /g).length, 6);
  for (const e of chosen) {
    assert.ok(xml.includes(e.id));
    assert.ok(xml.includes(String(e.depth)));
  }
});
