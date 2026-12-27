import {
  s,
  t,
  $,
  $$,
  btn,
  icon,
  table,
  monthName,
  regions,
  depths,
  zoneNames,
  num,
  mag,
  empty,
  modal,
  esc,
  filter,
  go,
  reduced,
  png,
  toast,
  close,
  options,
  lang,
} from './core.js';
import { mags, years, zones, counts, calendar, unique, describe, ranked, correlation } from './model.js';
import { palette } from './config.js';
export const categories = {
  time: ['monthly', 'annual', 'daily', 'hour', 'across', 'cumulative', 'calendar', 'quarter'],
  mag: ['histogram', 'magnitude', 'magTime', 'magBox', 'largest', 'magYear'],
  depth: ['depthHist', 'depth', 'depthTime', 'scatter', 'depthBox', 'depthYear'],
  geo: ['region', 'zone', 'regionMag', 'regionDepth', 'regionTime'],
};
export const titles = () => ({
  monthly: t('Frekuensi bulanan', 'Monthly frequency'),
  annual: t('Gempa per tahun', 'Events by year'),
  daily: t('Frekuensi harian', 'Daily frequency'),
  hour: t('Jam kejadian · UTC', 'Hour of occurrence · UTC'),
  across: t('Bulan lintas tahun', 'Months across years'),
  cumulative: t('Jumlah kumulatif', 'Cumulative events'),
  calendar: t('Kalender aktivitas UTC', 'Activity calendar · UTC'),
  quarter: t('Frekuensi per triwulan', 'Quarterly frequency'),
  histogram: t('Histogram magnitudo · Δ0,1', 'Magnitude histogram · Δ0.1'),
  magnitude: t('Kelompok magnitudo', 'Magnitude classes'),
  magTime: t('Magnitudo dari waktu ke waktu', 'Magnitude over time'),
  magBox: t('Sebaran magnitudo per tahun', 'Magnitude spread by year'),
  largest: t('Sepuluh gempa terkuat', 'Ten strongest events'),
  magYear: t('Kelas magnitudo per tahun', 'Magnitude classes by year'),
  depthHist: t('Histogram kedalaman · km', 'Depth histogram · km'),
  depth: t('Kelompok kedalaman', 'Depth categories'),
  depthTime: t('Kedalaman dari waktu ke waktu · km', 'Depth over time · km'),
  scatter: t('Magnitudo dan kedalaman · km', 'Magnitude and depth · km'),
  depthBox: t('Sebaran kedalaman per tahun · km', 'Depth spread by year · km'),
  depthYear: t('Kelas kedalaman per tahun', 'Depth classes by year'),
  region: t('Kejadian per wilayah', 'Events by region'),
  zone: t('Zona geografis', 'Geographic zones'),
  regionMag: t('Rerata magnitudo per wilayah', 'Mean magnitude by region'),
  regionDepth: t('Rerata kedalaman per wilayah · km', 'Mean depth by region · km'),
  regionTime: t('Pola bulanan per wilayah', 'Monthly patterns by region'),
});
const series = (label, data) => ({ label, data });
export function spec(key, a, f) {
  const dates = calendar(f),
    months = unique(dates.map((x) => x.ym)),
    yrs = unique(dates.map((x) => x.year)),
    m12 = Array.from({ length: 12 }, (_, i) => i + 1),
    ids = [0, 1, 2, 3, 4],
    unit = t('Kejadian', 'Events');
  const group = (field, keys, labels = keys, type = 'bar') => ({
    type,
    labels,
    datasets: [series(unit, counts(a, field, keys))],
    pick: (i) => ({ [field]: keys[i] }),
  });
  const multi = (field, keys, labels, by, groups, names, type = 'bar') => ({
    type,
    labels,
    datasets: groups.map((g, i) =>
      series(
        String(names[i]),
        counts(
          a.filter((e) => e[by] === g),
          field,
          keys,
        ),
      ),
    ),
    pick: (i, j) => ({ [field]: keys[i], [by]: groups[j] }),
  });
  const byYear = yrs.map(String);
  switch (key) {
    case 'monthly':
      return group('ym', months, months, 'line');
    case 'annual':
      return { ...group('year', yrs, byYear), pick: (i) => ({ years: [yrs[i]] }) };
    case 'daily':
    case 'calendar':
      return group(
        'date',
        dates.map((d) => d.date),
        undefined,
        'line',
      );
    case 'hour':
      return group(
        'hour',
        Array.from({ length: 24 }, (_, i) => i),
      );
    case 'across':
      return multi('month', m12, m12.map(monthName), 'year', yrs, byYear, 'line');
    case 'cumulative': {
      let sum = 0;
      return {
        type: 'line',
        labels: months,
        datasets: [
          series(
            unit,
            counts(a, 'ym', months).map((n) => (sum += n)),
          ),
        ],
      };
    }
    case 'quarter':
      return group('quarter', [1, 2, 3, 4], ['Q1', 'Q2', 'Q3', 'Q4']);
    case 'magnitude':
      return group('mc', [0, 1, 2, 3, 4, 5], mags);
    case 'depth':
      return group('dc', [0, 1, 2], depths(), 'doughnut');
    case 'histogram':
    case 'depthHist': {
      const depth = key === 'depthHist',
        k = depth ? 'depth' : 'mag',
        step = depth ? 50 : 0.1,
        min = depth ? 0 : 4.5,
        keys = Array.from(
          { length: Math.floor((describe(s.events, k).max - min + 1e-7) / step) + 1 },
          (_, i) => +(min + i * step).toFixed(1),
        );
      const values = counts(
        a.map((e) => ({ bin: +(Math.floor((e[k] + 1e-8) / step) * step).toFixed(1) })),
        'bin',
        keys,
      );
      return {
        type: 'bar',
        labels: keys.map((x) => (depth ? x + '–<' + (x + 50) : mag(x))),
        datasets: [series(unit, values)],
      };
    }
    case 'magTime':
    case 'depthTime':
    case 'scatter': {
      const data = a.map((e) => ({
        x: key === 'scatter' ? e.mag : e.time,
        y: key === 'magTime' ? e.mag : e.depth,
        id: e.id,
      }));
      const sets = [series(key === 'magTime' ? 'M' : 'km', data)];
      if (key === 'scatter' && correlation(a) != null) {
        const m = describe(a, 'mag'),
          d = describe(a, 'depth'),
          b = (correlation(a) * d.sd) / m.sd;
        sets.push({
          label: t('Tren linier', 'Linear fit'),
          showLine: true,
          pointRadius: 0,
          data: [m.min, m.max].map((x) => ({ x, y: d.mean + b * (x - m.mean) })),
        });
      }
      return {
        type: 'scatter',
        datasets: sets,
        dates: key !== 'scatter',
        pick: (i, j) => (j ? null : data[i].id),
      };
    }
    case 'magBox':
    case 'depthBox': {
      const vals = yrs.map((y) =>
        describe(
          a.filter((x) => x.year === y),
          key === 'magBox' ? 'mag' : 'depth',
        ),
      );
      return {
        type: 'bar',
        labels: byYear,
        boxes: vals,
        datasets: [
          series(
            'Q1 – Q3',
            vals.map((d) => (d.count ? [d.q1, d.q3] : null)),
          ),
        ],
      };
    }
    case 'largest': {
      const top = ranked(a).slice(0, 10);
      return {
        type: 'bar',
        labels: top.map((e) => e.id),
        datasets: [
          series(
            'M',
            top.map((e) => e.mag),
          ),
        ],
        pick: (i) => top[i].id,
      };
    }
    case 'magYear':
      return multi('mc', [0, 1, 2, 3, 4, 5], mags, 'year', yrs, byYear);
    case 'depthYear':
      return multi('dc', [0, 1, 2], depths(), 'year', yrs, byYear);
    case 'zone':
      return group('zona', zones, zoneNames(), 'doughnut');
    case 'region':
      return group('region', ids, regions());
    case 'regionMag':
    case 'regionDepth':
      return {
        type: 'bar',
        labels: regions(),
        datasets: [
          series(
            key === 'regionMag' ? 'M' : 'km',
            ids.map(
              (i) =>
                describe(
                  a.filter((e) => e.region === i),
                  key === 'regionMag' ? 'mag' : 'depth',
                ).mean ?? null,
            ),
          ),
        ],
        pick: (i) => ({ region: i }),
      };
    case 'regionTime':
      return multi('ym', months, months, 'region', ids, regions(), 'line');
  }
}
export function widget(k, extra = '') {
  return `<section class="panel chart-panel" data-widget="${k}"><div class="panel-head"><h3>${titles()[k]}</h3><div class="actions">${extra}${btn('chartTable', t('Tabel grafik', 'Chart table'), 'Table2', 'only')}${btn('chartSize', t('Perbesar', 'Expand'), 'Maximize', 'only')}<details><summary aria-label="${t('Alat grafik', 'Chart tools')}">${icon('Ellipsis')}</summary><div class="pop">${btn('chartPng', 'PNG', 'Download')}${btn('chartFull', t('Layar penuh', 'Fullscreen'), 'Maximize2')}${btn('chartReset', t('Atur ulang zoom', 'Reset zoom'), 'RotateCcw')}</div></details></div></div><div class="plot"><canvas data-chart="${k}"></canvas></div></section>`;
}
function dataTable(d) {
  if (d.boxes)
    return table(
      ['', 'Min', 'Q1', 'Median', 'Q3', 'Max'],
      d.labels.map((x, i) => [
        x,
        ...['min', 'q1', 'median', 'q3', 'max'].map((k) => num(d.boxes[i][k], 3)),
      ]),
    );
  if (d.type === 'scatter')
    return table(
      ['ID', d.dates ? 'UTC' : 'M', d.datasets[0].label],
      d.datasets[0].data.map((p) => [p.id, d.dates ? new Date(p.x).toISOString() : p.x, p.y]),
    );
  return table(
    ['', ...d.datasets.map((x) => x.label)],
    d.labels.map((v, i) => [
      esc(v),
      ...d.datasets.map((x) => (Number.isFinite(x.data[i]) ? +x.data[i].toFixed(4) : '—')),
    ]),
  );
}
const charts = new Set();
function drawExtras(c, d) {
  const {
    ctx,
    scales: { x, y },
    chartArea,
  } = c;
  ctx.save();
  ctx.strokeStyle = c.options.color;
  if (d.boxes && c.isDatasetVisible(0))
    d.boxes.forEach((v, i) => {
      if (!v.count) return;
      const mid = x.getPixelForValue(i),
        at = (k) => y.getPixelForValue(v[k]);
      ctx.beginPath();
      ctx.moveTo(mid, at('min'));
      ctx.lineTo(mid, at('max'));
      for (const k of ['min', 'max', 'median']) {
        let w = k === 'median' ? c.getDatasetMeta(0).data[i].width / 2 : 10;
        ctx.moveTo(mid - w, at(k));
        ctx.lineTo(mid + w, at(k));
      }
      ctx.stroke();
    });
  if (c.cursor != null && x && x.type === 'category' && c.cursor < d.labels.length) {
    const pos = x.getPixelForValue(c.cursor);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(pos, chartArea.top);
    ctx.lineTo(pos, chartArea.bottom);
    ctx.stroke();
  }
  ctx.restore();
}
export function mountChart(canvas, key, a, opts = {}) {
  if (!canvas) return;
  if (s.chartReady) {
    let chart,
      disposed = false;
    s.chartReady.then(() => {
      if (!disposed && canvas.isConnected) chart = mountChart(canvas, key, a, opts);
    });
    return {
      destroy() {
        disposed = true;
        chart?.destroy();
      },
    };
  }
  let d = opts.data || spec(key, a, opts.filters ?? s.filters);
  const panel = canvas.closest('.panel'),
    root = canvas.parentElement,
    title = opts.title || titles()[key] || key,
    compact = opts.story || opts.landing;
  if (!d) return;
  canvas.setAttribute('aria-label', title);
  canvas.setAttribute('role', 'img');
  if (!a.length && !opts.data) {
    root.innerHTML = empty();
    panel?.querySelector('.actions')?.remove();
    return;
  }
  if (!window.Chart) {
    root.innerHTML = dataTable(d);
    panel?.querySelector('.actions')?.remove();
    return;
  }
  const ink = opts.story
      ? getComputedStyle(root).color
      : getComputedStyle(document.body).getPropertyValue('--ink').trim(),
    paper = opts.story
      ? getComputedStyle(canvas.closest('article')).getPropertyValue('--color')
      : getComputedStyle(document.body).getPropertyValue('--surface').trim();
  const colors = ['#c35933', '#39776c', '#5269be', '#c3952b', '#986088', '#608196'];
  const circular = d.type === 'doughnut',
    scatter = d.type === 'scatter';
  function pick(p) {
    if (!p || !d.pick || opts.story || opts.passive) return;
    const patch = d.pick(p.index, p.datasetIndex);
    if (!patch) return;
    if (typeof patch === 'string') {
      s.event(patch);
      return;
    }
    if (patch.year) {
      patch.years = [patch.year];
      delete patch.year;
    }
    if (opts.landing) go('analytics', patch);
    else filter(patch);
  }
  const makeDatasets = () =>
    d.datasets.map((ds, i) => {
      const col = opts.story ? ink : colors[i % colors.length];
      return {
        borderColor: circular ? paper : col,
        borderWidth: scatter ? 1 : d.type === 'bar' ? 0 : 2,
        barPercentage: 0.86,
        categoryPercentage: 0.86,
        backgroundColor:
          circular || key === 'magnitude'
            ? key === 'magnitude'
              ? palette
              : colors
            : col + (d.type === 'line' ? '16' : scatter ? '99' : 'da'),
        pointRadius: d.labels?.length > 80 ? 0 : scatter ? 2.8 : compact ? 1 : 3,
        pointHitRadius: 6,
        tension: 0.16,
        fill: d.type === 'line' && d.datasets.length === 1,
        ...ds,
      };
    });
  const formatX = (v) => (d.dates ? new Date(v).toISOString().slice(0, 10) : v);
  const ticks = {
    color: ink,
    font: { family: 'Plex,monospace', size: 10 },
    maxRotation: 30,
    maxTicksLimit: compact ? 5 : 9,
  };
  function infoBox({ tooltip }) {
    let tip = $('.chart-tip', root);
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tip';
      root.appendChild(tip);
    }
    tip.hidden = !tooltip.opacity;
    if (tip.hidden) return;
    tip.textContent = [...tooltip.title, ...tooltip.body.flatMap((row) => row.lines)].join('\n');
    tip.style.left =
      Math.max(0, Math.min(tooltip.caretX + 10, root.clientWidth - tip.offsetWidth)) + 'px';
    tip.style.top = Math.max(0, tooltip.caretY - tip.offsetHeight - 12) + 'px';
  }
  const chart = new Chart(canvas, {
    type: d.type,
    data: { labels: d.labels, datasets: makeDatasets() },
    plugins: [
      {
        id: 'paper',
        beforeDraw(c) {
          const ctx = c.ctx;
          ctx.save();
          ctx.fillStyle = paper;
          ctx.fillRect(0, 0, c.width, c.height);
          ctx.restore();
        },
        afterDatasetsDraw: (c) => drawExtras(c, d),
      },
    ],
    options: {
      responsive: true,
      maintainAspectRatio: false,
      locale: lang(),
      color: ink,
      animation: reduced() ? false : { duration: opts.passive ? 0 : 380 },
      interaction: { mode: 'nearest', intersect: true },
      onClick: (_, items) => {
        if (!moved && items.length)
          queueMicrotask(() => {
            if (canvas.isConnected) pick(items[0]);
          });
      },
      onHover: (e, items) => {
        canvas.style.cursor = items.length && d.pick ? 'pointer' : 'default';
      },
      plugins: {
        legend: {
          display: !compact,
          position: 'bottom',
          labels: {
            color: ink,
            font: { family: 'Plex,monospace', size: 10 },
            usePointStyle: true,
            pointStyle: 'circle',
            boxHeight: 7,
            padding: 12,
          },
        },
        tooltip: {
          enabled: !!compact,
          external: compact ? undefined : infoBox,
          callbacks: {
            title: (items) =>
              scatter ? formatX(items[0].parsed.x) + ' ' + (items[0].raw.id || '') : items[0]?.label,
            label: (ctx) =>
              d.boxes
                ? ['min', 'q1', 'median', 'q3', 'max'].map(
                    (k) => k + ' ' + num(d.boxes[ctx.dataIndex][k], 3),
                  )
                : ctx.dataset.label + ' · ' + (scatter ? num(ctx.parsed.y, 3) : ctx.formattedValue),
          },
        },
      },
      scales: circular
        ? {}
        : {
            x: {
              type: scatter ? 'linear' : 'category',
              grid: { display: false },
              ticks: scatter ? { ...ticks, callback: formatX } : ticks,
            },
            y: {
              beginAtZero: !scatter && !d.boxes,
              suggestedMin: d.boxes
                ? Math.min(...d.boxes.filter((v) => v.count).map((v) => v.min))
                : undefined,
              suggestedMax: d.boxes
                ? Math.max(...d.boxes.filter((v) => v.count).map((v) => v.max))
                : undefined,
              grid: { color: '#90827232' },
              ticks: { ...ticks, precision: scatter || d.boxes ? undefined : 0 },
            },
          },
    },
  });
  let moved = false;
  if (!opts.story && !canvas.closest('dialog')) {
    charts.add(chart);
    s.clean.push(() => {
      charts.delete(chart);
      chart.destroy();
    });
  }
  if (!panel || opts.passive) return chart;
  chart.refreshSeries = (rows) => {
    chart.stop();
    chart.setActiveElements([]);
    chart.tooltip?.setActiveElements([], { x: 0, y: 0 });
    chart.cursor = null;
    moved = false;
    d = spec(key, rows, s.filters);
    const prev = new Map(chart.data.datasets.map((ds) => [ds.label, ds]));
    chart.data.labels = d.labels || [];
    chart.data.datasets = makeDatasets().map((ds, i) => {
      if (chart.config.type !== d.type) {
        ds.borderWidth = chart.config.type === 'bar' ? 0 : 2;
        ds.backgroundColor = chart.config.type === 'bar' ? colors[i] : colors[i] + '22';
      }
      return Object.assign(prev.get(ds.label) || {}, ds);
    });
    if (!circular) {
      const { x, y } = chart.options.scales;
      x.min = x.max = undefined;
      if (d.boxes) {
        const boxes = d.boxes.filter((v) => v.count);
        y.suggestedMin = Math.min(...boxes.map((v) => v.min));
        y.suggestedMax = Math.max(...boxes.map((v) => v.max));
      }
    }
    if (chart.options.animation) chart.options.animation.duration = 165;
    chart.update();
  };
  const head = $('.actions', panel);
  const handle = (k, fn) => {
    const el = $('[data-act=' + k + ']', panel);
    if (el)
      el.onclick = () => {
        $$('details', panel).forEach((d) => (d.open = false));
        fn();
      };
  };
  handle('chartTable', () => modal(title, dataTable(d), 'wide'));
  handle('chartPng', () => png(canvas, key));
  handle('chartFull', () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : panel.requestFullscreen?.().catch(() => panel.classList.toggle('expanded')),
  );
  handle('chartSize', () => {
    panel.classList.toggle('expanded');
    chart.resize();
  });
  if (!circular && !scatter && !d.boxes) {
    head
      .querySelector('.pop')
      .insertAdjacentHTML(
        'beforeend',
        btn('chartSwitch', t('Garis / batang', 'Line / bar'), 'ChartLine'),
      );
    handle('chartSwitch', () => {
      chart.config.type = chart.config.type === 'bar' ? 'line' : 'bar';
      chart.data.datasets.forEach((ds, i) => {
        ds.borderWidth = chart.config.type === 'bar' ? 0 : 2;
        ds.backgroundColor = chart.config.type === 'bar' ? colors[i] : colors[i] + '22';
      });
      chart.update();
    });
  }
  if (circular) {
    $('[data-act=chartReset]', panel)?.remove();
    return chart;
  }
  function zoom(lo, hi) {
    const x = chart.options.scales.x;
    x.min = lo;
    x.max = hi;
    chart.update('none');
  }
  handle('chartReset', () => zoom(undefined, undefined));
  let start;
  const at = (x) => chart.scales.x.getValueForPixel(x);
  canvas.onpointerdown = (e) => {
    moved = false;
    start = [e.offsetX, chart.scales.x.min, chart.scales.x.max];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!scatter) {
      const index = at(e.offsetX);
      for (const c of charts) {
        const labels = c.data.labels;
        if (
          c.cursor !== index &&
          (labels === d.labels || (labels?.length === d.labels.length && labels[0] === d.labels[0]))
        ) {
          c.cursor = index;
          c.draw();
        }
      }
    }
    if (start && Math.abs(start[0] - e.offsetX) > 6) moved = true;
  };
  canvas.onpointerleave = () => {
    for (const c of charts)
      if (c.cursor != null) {
        c.cursor = null;
        c.draw();
      }
  };
  canvas.onpointerup = (e) => {
    if (!start || !moved) {
      start = null;
      return;
    }
    const [px, min, max] = start,
      l = at(px),
      r = at(e.offsetX);
    if (e.shiftKey) zoom(min + l - r, max + l - r);
    else if (r !== l) zoom(Math.min(l, r), Math.max(l, r));
    start = null;
  };
  canvas.onwheel = (e) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    const x = at(e.offsetX),
      { min, max } = chart.scales.x,
      k = e.deltaY > 0 ? 1.35 : 0.72;
    zoom(
      scatter ? x + (min - x) * k : Math.round(x + (min - x) * k),
      scatter ? x + (max - x) * k : Math.round(x + (max - x) * k),
    );
  };
  return chart;
}
export function calendarView() {
  const dates = calendar(s.filters).map((x) => x.date),
    n = counts(s.rows, 'date', dates),
    max = Math.max(...n, 1);
  const months = new Map();
  dates.forEach((d, i) => {
    const m = d.slice(0, 7),
      title = d + ' · ' + n[i];
    if (!months.has(m)) months.set(m, []);
    months
      .get(m)
      .push(
        `<button data-act="day:${d}" title="${title}" aria-label="${title}" style="grid-column:${+d.slice(-2) + 1};background:rgba(195,89,51,${0.05 + (0.95 * n[i]) / max})"></button>`,
      );
  });
  return `<section class="panel full"><h3>${titles().calendar}</h3><small>${t('Lebih pekat berarti lebih banyak gempa', 'Darker cells indicate more events')} · 0 – ${max}</small><div class="cal">${[...months].map(([m, cells]) => `<div><b>${m}</b>${cells.join('')}</div>`).join('')}</div></section>`;
}
