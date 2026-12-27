// Compare two runs from tests/performance.cjs. Timings are descriptive, not CI limits.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const sharp = require('sharp');
const [before = 'before', after = 'after'] = process.argv.slice(2);
const folder = (label) => {
  if (!/^[a-z0-9-]+$/i.test(label)) throw Error('Invalid label');
  return 'tests/output/' + label + '/';
};
const dirs = [folder(before), folder(after)];
const [prev, next] = dirs.map((dir) => JSON.parse(fs.readFileSync(dir + 'profile.json', 'utf8')));
assert.equal(prev.edge, next.edge, 'Browser versions differ');
assert.deepEqual(
  prev.search.map((x) => [x.q, x.count]),
  next.search.map((x) => [x.q, x.count]),
);
for (const key of ['overview', 'analytics']) {
  const counts = (p) => p[key].map((x) => [x.year, x.n, x.charts]);
  assert.deepEqual(counts(prev), counts(next));
}
function summarize(p) {
  const median = (values) => {
    const a = [...values].sort((a, b) => a - b);
    return (a[Math.floor((a.length - 1) / 2)] + a[Math.floor(a.length / 2)]) / 2;
  };
  const result = {};
  const fields = {
    cold: ['frame', 'heading', 'end', 'bytes', 'requests', 'duplicates'],
    warm: ['frame', 'bytes', 'requests'],
    withoutIntro: ['frame', 'gap'],
    overview: ['handler', 'frame', 'settled', 'reused'],
    analytics: ['handler', 'frame', 'settled', 'reused'],
    search: ['ms'],
  };
  for (const [group, names] of Object.entries(fields)) {
    const samples = p[group] || [1, 2, 3].map((i) => p[group + i]);
    for (const name of names) result[group + '.' + name] = median(samples.map((item) => item[name]));
  }
  for (const k of ['points', 'cluster', 'heat']) {
    const a = [...p[k]].sort((a, b) => a - b);
    result[k + '.median'] = median(a);
    result[k + '.p95'] = a[Math.ceil(0.95 * a.length) - 1];
  }
  return result;
}
const old = summarize(prev),
  current = summarize(next);
console.table(
  Object.keys(old).map((metric) => ({
    metric,
    before: old[metric],
    after: current[metric],
    delta: old[metric] ? (100 * (current[metric] / old[metric] - 1)).toFixed(1) + '%' : '–',
  })),
);
(async () => {
  const diffs = [];
  for (const name of fs.readdirSync(dirs[0]).filter((f) => f.endsWith('.png'))) {
    const [left, right] = await Promise.all(
      dirs.map((dir) =>
        sharp(dir + name)
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true }),
      ),
    );
    assert.deepEqual(left.info, right.info, name);
    let sum = 0,
      changed = 0,
      max = 0;
    for (let i = 0; i < left.data.length; i += 3) {
      let diff = 0;
      for (let ch = i; ch < i + 3; ch++) {
        const d = Math.abs(left.data[ch] - right.data[ch]);
        sum += d;
        diff = Math.max(diff, d);
      }
      if (diff > 12) changed++;
      max = Math.max(max, diff);
    }
    diffs.push({
      name,
      mean: (sum / left.data.length).toFixed(4),
      max,
      percentAbove12: ((300 * changed) / left.data.length).toFixed(4),
    });
  }
  console.table(diffs);
})();
