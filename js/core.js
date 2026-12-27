import icons from '../vendor/icons.js';
import { defaults, routes } from './config.js';
import { mags, zones, select, peak, ranked, frequency, describe, counts, years } from './model.js';
export const $ = (q, root = document) => root.querySelector(q),
  $$ = (q, root = document) => [...root.querySelectorAll(q)];
export const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem('sn.' + key)) ?? fallback;
  } catch {
    return fallback;
  }
};
export function save(key, value) {
  try {
    localStorage.setItem('sn.' + key, JSON.stringify(value));
  } catch {
    toast(t('Penyimpanan lokal tidak tersedia', 'Local storage unavailable'));
  }
}
export const pref = { ...defaults, ...read('pref', {}) };
export const s = {
  route: '',
  filters: {},
  params: {},
  selected: new Set(),
  book: read('book', []),
  saved: read('saved', []),
  areas: read('areas', []),
  clean: [],
  widgets: read('widgets', {}),
  table: {
    page: 0,
    n: 25,
    sort: [['time', -1]],
    q: '',
    hidden: read('columns', [
      'sig',
      'felt',
      'tsunami',
      'updated',
      'status',
      'mmi',
      'cdi',
      'alert',
      'net',
      'nst',
      'rms',
      'gap',
    ]),
  },
};
export const t = (id, en) => (pref.lang === 'en' ? en : id);
export const lang = () => t('id-ID', 'en-US');
const numbers = new Map();
export function num(v, n = 0) {
  if (!Number.isFinite(v)) return '—';
  const locale = pref.number === 'auto' ? lang() : pref.number,
    key = locale + ':' + n;
  if (!numbers.has(key))
    numbers.set(
      key,
      new Intl.NumberFormat(locale, { maximumFractionDigits: n, minimumFractionDigits: n }),
    );
  return numbers.get(key).format(v);
}
export const mag = (v) => num(v, 1),
  pad = (n) => String(n).padStart(2, '0');
export const zonesTime = { UTC: 0, WIB: 7, WITA: 8, WIT: 9 };
const formatters = new Map();
export function stamp(e) {
  if (!formatters.has(lang()))
    formatters.set(
      lang(),
      new Intl.DateTimeFormat(lang(), {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
      }),
    );
  const d = new Date(e.time + zonesTime[pref.zone] * 36e5);
  return [
    pref.date === 'iso' ? d.toISOString().slice(0, 10) : formatters.get(lang()).format(d),
    d.toISOString().slice(11, 19),
  ];
}
const monthLabels = new Map();
export function monthName(m) {
  if (!monthLabels.has(lang())) {
    const formatter = new Intl.DateTimeFormat(lang(), { month: 'short', timeZone: 'UTC' });
    monthLabels.set(
      lang(),
      Array.from({ length: 12 }, (_, i) => formatter.format(Date.UTC(2023, i))),
    );
  }
  return monthLabels.get(lang())[m - 1];
}
export const regions = () => [
  'Sumatra',
  t('Jawa, Bali & Nusa Tenggara', 'Java, Bali & Nusa Tenggara'),
  t('Kalimantan', 'Kalimantan'),
  'Sulawesi',
  'Maluku & Papua',
];
export const depths = () => [t('Dangkal', 'Shallow'), t('Menengah', 'Intermediate'), t('Dalam', 'Deep')];
export const zoneNames = () => t(zones, ['Land', 'Archipelagic waters', 'Territorial sea']);
export function label(k, v) {
  switch (k) {
    case 'region':
      return regions()[v];
    case 'dc':
      return depths()[v];
    case 'mc':
      return mags[v];
    case 'zona':
      return zoneNames()[zones.indexOf(v)];
    case 'month':
      return monthName(+v);
    default:
      return v;
  }
}
export const pages = () =>
  t(
    ['Atlas', 'Ringkasan', 'Peta', 'Analisis', 'Perbandingan', 'Data', 'Laporan', 'Tentang'],
    ['Atlas', 'Overview', 'Map', 'Analytics', 'Comparison', 'Data', 'Reports', 'About'],
  );
export const pageName = (r) => pages()[routes.indexOf(r)];
export const modes = () =>
  Object.fromEntries(
    ['points', 'heat', 'cluster', 'globe', 'depth', 'time', 'split'].map((k, i) => [
      k,
      t(
        ['Titik', 'Kepadatan', 'Klaster', 'Globe 3D', 'Kedalaman 3D', 'Linimasa', 'Peta ganda'],
        ['Points', 'Heatmap', 'Clusters', '3D Globe', '3D Depth', 'Timeline', 'Split map'],
      )[i],
    ]),
  );
export const reduced = () =>
  pref.motion === 'off' ||
  (pref.motion === 'auto' && matchMedia('(prefers-reduced-motion:reduce)').matches);
export const esc = (v) =>
  String(v ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
export const icon = (key, size = 18) =>
  `<svg aria-hidden="true" class="ic" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${icons[key] || ''}</svg>`;
export const btn = (action, title, ico = '', cls = '', extra = '') =>
  `<button type="button" data-act="${esc(action)}" class="${cls}" ${extra} title="${esc(title)}" aria-label="${esc(title)}">${ico ? icon(ico) : ''}${cls.includes('only') ? '' : esc(title)}</button>`;
export const options = (obj, v) =>
  Object.entries(obj)
    .map(([k, x]) => `<option value="${esc(k)}" ${String(v) === k ? 'selected' : ''}>${esc(x)}</option>`)
    .join('');
export const dropdown = (name, title, obj, v, empty = false) =>
  `<label>${title}<select name="${name}">${empty ? '<option value="">' + t('Semua', 'All') + '</option>' : ''}${options(obj, v)}</select></label>`;
export const input = (name, title, v = '', type = 'text', attr = '') =>
  `<label>${title}<input name="${name}" type="${type}" value="${esc(v)}" ${attr}></label>`;
export const check = (name, title, checked = false, v = 1) =>
  `<label class="check"><input type="checkbox" name="${name}" value="${v}" ${checked ? 'checked' : ''}>${title}</label>`;
export const ext = (url, title) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(title)} ${icon('ArrowUpRight', 14)}</a>`;
export const periodTitle = () => [s.events[0].year, s.events.at(-1).year].join('–');
export const empty = () =>
  `<div class="empty">${icon('Search', 28)}<h3>${t('Tidak ada kejadian yang sesuai', 'No matching events')}</h3>${btn('reset', t('Hapus semua filter', 'Clear filters'), 'RotateCcw', 'soft')}</div>`;
export function toast(msg) {
  let el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(s.timeout);
  s.timeout = setTimeout(() => el.classList.remove('show'), 3100);
}
export const close = () => {
  const d = $('dialog');
  if (d.open) d.close();
  s.cleanDialog?.();
  s.cleanDialog = null;
  if (!d.classList.contains('story')) d.replaceChildren();
};
export function modal(title, html, cls = '') {
  const d = $('dialog');
  s.cleanDialog?.();
  s.cleanDialog = null;
  d.className = cls;
  d.innerHTML = `<div class="dialog-head"><h2 id="dialogTitle">${title}</h2>${btn('close', t('Tutup', 'Close'), 'X', 'only')}</div><div class="dialog-body">${html}</div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
  $('[autofocus]', d)?.focus();
  return d;
}
export function listen(node, type, fn, opts) {
  node.addEventListener(type, fn, opts);
  s.clean.push(() => node.removeEventListener(type, fn, opts));
}
export const go = (...args) => s.go(...args);
export const filter = (patch) =>
  go(s.route, { ...s.filters, ...patch }, { ...s.params, event: undefined }, true);
export const refresh = () => s.render(true);
export function table(head, rows) {
  return `<div class="scroll"><table><thead><tr>${head.map((x) => '<th>' + x + '</th>').join('')}</tr></thead><tbody>${rows.map((r) => '<tr>' + r.map((x) => '<td>' + x + '</td>').join('') + '</tr>').join('')}</tbody></table></div>`;
}
export function listing(arr) {
  return `<div class="events">${arr.map((e) => `<button data-act="event:${e.id}"><b>M ${mag(e.mag)}</b><span>${esc(e.place)}<small>${stamp(e).join(' · ')} ${pref.zone} · ${num(e.depth, 1)} km</small></span>${icon('ArrowUpRight')}</button>`).join('')}</div>`;
}
export function insights(a, f = s.filters) {
  if (!a.length) return empty();
  const top = ranked(a)[0],
    dominant = (k) =>
      peak(a, k)
        .map((x) => label(k, x))
        .join(', '),
    pct = (x) => num((100 * x) / a.length, 1) + '%';
  const month = peak(a, 'ym'),
    byYear = peak(a, 'year'),
    most = month.slice(0, 3).join(', ') + (month.length > 3 ? ' …' : '');
  const lines = [
    t(
      `Puncak bulanan tercatat pada ${most} (${num(a.filter((x) => x.ym === month[0]).length)} kejadian${month.length > 1 ? ', seri' : ''}). Tahun dengan kejadian terbanyak adalah ${byYear.join(', ')}.`,
      `Peak month(s) were ${most} (${num(a.filter((x) => x.ym === month[0]).length)} events${month.length > 1 ? ', tied' : ''}). The highest annual count occurred in ${byYear.join(', ')}.`,
    ),
    t(
      `Magnitudo tertinggi mencapai M ${mag(top.mag)} pada ${top.date} UTC (${esc(top.place)}). Sebanyak ${pct(a.filter((e) => e.mag >= 6).length)} mencapai M ≥ 6.`,
      `The maximum was M ${mag(top.mag)} on ${top.date} UTC (${esc(top.place)}). ${pct(a.filter((e) => e.mag >= 6).length)} reached M ≥ 6.`,
    ),
    t(
      `Kelompok terbanyak mencakup M ${dominant('mc')} dan kedalaman ${dominant('dc').toLowerCase()}. Rata-rata ${num(frequency(a, f), 3)} kejadian per hari kalender terpilih.`,
      `Most frequent groups include M ${dominant('mc')} and ${dominant('dc').toLowerCase()} depth. Mean frequency was ${num(frequency(a, f), 3)} events per selected calendar day.`,
    ),
    t('Wilayah dengan catatan terbanyak', 'Leading region(s)') +
      ' · ' +
      dominant('region') +
      '. ' +
      counts(a, 'zona', zones)
        .map((n, i) => zoneNames()[i] + ' ' + pct(n))
        .join(' · ') +
      '.',
  ];
  return '<ol class="insights">' + lines.map((l) => '<li>' + l + '</li>').join('') + '</ol>';
}
export function animate(root = document, previous = []) {
  if (reduced()) return;
  const start = performance.now(),
    duration = previous.length ? 160 : 400;
  const counters = $$('[data-count]', root)
    .map((node, i) => ({
      node,
      target: +node.dataset.count,
      digits: +node.dataset.digits || 0,
      from: previous[i] ?? 0,
    }))
    .filter((c) => c.from !== c.target);
  function frame(t) {
    const k = Math.max(0, Math.min(1, (t - start) / duration));
    let active = false;
    for (const { node, target, digits, from } of counters) {
      if (!node.isConnected) continue;
      const text = num(target + (from - target) * (1 - k) ** 3, digits);
      if (node.textContent !== text) node.textContent = text;
      active = true;
    }
    if (active && k < 1) requestAnimationFrame(frame);
  }
  frame(start);
}
export const counter = (n, d = 0) =>
  Number.isFinite(n) ? `<span data-count="${n}" data-digits="${d}">${num(n, d)}</span>` : '—';
export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'SeismoNusa-' + name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast(t('Unduhan disiapkan', 'Download ready') + ' · ' + name);
}
export const png = (canvas, name) =>
  canvas.toBlob((blob) =>
    blob ? download(blob, name + '.png') : toast(t('Gambar tidak tersedia', 'Image unavailable')),
  );
