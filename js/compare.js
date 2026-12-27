import {
  s,
  t,
  $,
  $$,
  btn,
  dropdown,
  input,
  num,
  mag,
  table,
  esc,
  options,
  regions,
  depths,
  go,
  refresh,
  empty,
  icon,
} from './core.js';
import {
  timing,
  years,
  days,
  calendar,
  select,
  describe,
  counts,
  frequency,
  difference,
  mags,
  peak,
  unique,
} from './model.js';
import { frame } from './pages.js';
import { map2d } from './map.js';
import { mountChart } from './charts.js';
import { summary } from './controls.js';
const types = () => ({
  year: t('Tahun', 'Year'),
  month: t('Bulan', 'Month'),
  quarter: t('Triwulan', 'Quarter'),
  semester: t('Semester', 'Half-year'),
  custom: t('Periode khusus', 'Custom dates'),
  region: t('Wilayah', 'Region'),
  area: t('Area tersimpan', 'Saved area'),
});
const keyed = (a) => Object.fromEntries(a.map((x) => [x, x]));
export function comparison() {
  const mode = Object.hasOwn(types(), s.params.compare) ? s.params.compare : 'year',
    space = ['region', 'area'].includes(mode);
  const f = { ...s.filters };
  for (const k of space ? [mode] : timing) delete f[k];
  const sets = [],
    periods = [];
  const panels = ['A', 'B'].map((l, i) => {
    const y = Number(s.params[l + 'year']) || 2024 + i;
    const v = Number(s.params[l + mode] ?? (space ? i : i + 1)),
      a = s.params[l + 'start'] || y + '-01-01',
      b = s.params[l + 'end'] || y + '-12-31';
    const spec =
      mode === 'custom'
        ? { start: a, end: b }
        : space
          ? { [mode]: mode === 'area' ? s.areas[v] : v }
          : { years: [y], ...(mode !== 'year' ? { [mode]: v } : {}) };
    const range = { ...f, ...spec };
    periods.push(range);
    const list = select(s.events, range);
    sets.push(list);
    const n = { month: 12, quarter: 4, semester: 2 }[mode];
    return `<div class="panel compare-panel"><div class="row"><h2>${l}</h2>${!space && mode !== 'custom' ? dropdown(l + 'year', types().year, keyed(years), y) : ''}
${mode === 'custom' ? input(l + 'start', t('Mulai', 'Start'), a, 'date', 'min="2023-01-01" max="2025-12-31"') + input(l + 'end', t('Hingga', 'Through'), b, 'date', 'min="2023-01-01" max="2025-12-31"') : mode === 'year' ? '' : dropdown(l + mode, types()[mode], mode === 'region' ? regions() : mode === 'area' ? s.areas.map((x, j) => t('Area ', 'Area ') + (j + 1) + ' · ' + x.kind) : keyed(Array.from({ length: n }, (_, i) => i + 1)), v)}</div><h2>${num(list.length)} <small>${t('gempa', 'events')} · ${calendar(range).length} ${t('hari', 'days')}</small></h2></div>`;
  });
  const pick = `<div class="toolbar">${dropdown('compare', t('Bandingkan', 'Compare'), types(), mode)}<p>${space ? t('Dimensi wilayah atau area yang dibandingkan menggantikan filter sejenis.', 'The comparison replaces the matching spatial filter.') : t('Periode independen menggantikan semua filter waktu.', 'Independent periods replace all time filters.')} ${t('Filter aktif', 'Active filters')} · ${esc(
    summary(f)
      .map((x) => x[1])
      .join(' / ') || '—',
  )}</p></div>`;
  if (mode === 'area' && s.areas.length < 2)
    return frame(
      pick +
        `<div class="empty">${t('Gambar dan simpan dua area berbeda pada peta.', 'Draw and save two different areas on the map.')} ${btn('goto:map', t('Buka peta', 'Open map'), 'Map', 'primary')}</div>`,
    );
  if (periods.some((p) => !calendar(p).length))
    return frame(
      pick +
        '<div class="grid">' +
        panels.join('') +
        '</div><p role="alert">' +
        t('Periksa urutan tanggal dan periode observasi.', 'Check the dates and observation period.') +
        '</p>',
    );
  const stats = sets.map((a, i) => {
    const m = describe(a, 'mag'),
      d = describe(a, 'depth');
    return [
      a.length,
      frequency(a, periods[i]),
      m.max,
      m.mean,
      m.median,
      d.mean,
      d.median,
      peak(a, 'dc')
        .map((k) => depths()[k])
        .join(', ') || '—',
      ...counts(a, 'mc', [0, 1, 2, 3, 4, 5]).map((n) => (a.length ? (100 * n) / a.length : null)),
    ];
  });
  const labels = [
    t('Total gempa', 'Events'),
    t('Kejadian / hari', 'Events / day'),
    'Max M',
    t('Rerata M', 'Mean M'),
    'Median M',
    t('Rerata km', 'Mean km'),
    'Median km',
    t('Kedalaman dominan', 'Dominant depth'),
    ...mags.map((m) => 'M ' + m + ' (%)'),
  ];
  const rows = labels.map((l, i) => {
    const a = stats[0][i],
      b = stats[1][i],
      [diff, pct] = difference(a, b),
      fmt = (x) => (typeof x === 'string' ? x : num(x, i === 0 ? 0 : i === 1 ? 4 : 2));
    return [
      l,
      fmt(a),
      fmt(b),
      fmt(diff) + (i > 7 && diff != null ? ' pp' : ''),
      pct == null ? '—' : num(pct, 2) + '%',
    ];
  });
  s.comparison = { sets, periods };
  const [delta, pct] = difference(...sets.map((a) => a.length));
  return frame(
    pick +
      `<div class="grid">${panels.join('')}<div class="panel full"><h3>${t('Selisih B − A', 'Difference B − A')} · ${num(delta)} ${t('kejadian', 'events')} (${pct == null ? '—' : num(pct, 2) + '%'})</h3><p>${t('Luas wilayah dan durasi dapat berbeda. Frekuensi per hari memperhitungkan tahun kabisat, tanpa normalisasi luas.', 'Area and duration may differ. Daily rates account for leap years without normalizing for land area.')}</p>${table(['', 'A', 'B', 'Δ', 'Δ %'], rows)}</div>
${[t('Tren harian · hari ke-', 'Daily trend · day index'), t('Kelompok magnitudo', 'Magnitude classes'), 'A · ' + t('Kedalaman', 'Depth'), 'B · ' + t('Kedalaman', 'Depth')].map((v) => `<div class="panel"><h3>${v}</h3><div class="plot"><canvas></canvas></div></div>`).join('')}
<div class="panel full"><div class="panel-head"><h3>A ↔ B</h3>${btn('presentation', t('Berdampingan / geser', 'Side by side / split'), 'Columns3', 'soft')}</div><div class="map-pair" hidden>${['A', 'B'].map((l) => `<div class="compare-map"><canvas aria-label="${l}"></canvas><span>${l}</span></div>`).join('')}</div><div class="compare-map split-main"><canvas></canvas><input aria-label="A / B" class="divider" type="range" min="1" max="99" value="50"></div></div></div>`,
  );
}
export function mountComparison() {
  for (const el of $$('select,input:not(.divider)', $('.comparison')))
    el.onchange = () => {
      const p = el.name === 'compare' ? {} : { ...s.params };
      p[el.name] = el.value;
      go('comparison', s.filters, p, true);
    };
  const canvases = $$('.plot canvas');
  if (!canvases.length) return;
  const { sets, periods } = s.comparison;
  const dates = periods.map((p) => calendar(p).map((x) => x.date));
  const daily = {
    type: 'line',
    labels: Array.from({ length: Math.max(...dates.map((d) => d.length)) }, (_, i) => i + 1),
    datasets: sets.map((a, i) => ({ label: i ? 'B' : 'A', data: counts(a, 'date', dates[i]) })),
  };
  const grouped = {
    type: 'bar',
    labels: mags,
    datasets: sets.map((a, i) => ({ label: i ? 'B' : 'A', data: counts(a, 'mc', [0, 1, 2, 3, 4, 5]) })),
  };
  canvases.forEach((c, i) =>
    mountChart(c, i < 2 ? 'annual' : 'depth', sets[i - 2] || [], {
      data: [daily, grouped][i],
      passive: true,
      title: c.parentElement.previousElementSibling.textContent,
    }),
  );
  const api = map2d($('.split-main canvas'), [], { split: sets });
  const pair = $('.map-pair');
  let left, right;
  $('[data-act=presentation]').onclick = () => {
    pair.hidden = !pair.hidden;
    $('.split-main').hidden = !pair.hidden;
    if (!left) {
      left = map2d($('canvas', pair), sets[0], { change: (cam) => right.follow(cam) });
      right = map2d($$('canvas', pair)[1], sets[1], { change: (cam) => left.follow(cam) });
    }
  };
  $('.divider').oninput = (e) => api.divide(e.target.value / 100);
}
