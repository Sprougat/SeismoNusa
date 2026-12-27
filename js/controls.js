import {
  s,
  pref,
  t,
  $,
  $$,
  btn,
  icon,
  esc,
  modal,
  close,
  save,
  read,
  toast,
  dropdown,
  input,
  check,
  options,
  regions,
  depths,
  zoneNames,
  label,
  pages,
  pageName,
  modes,
  num,
  mag,
  listing,
  stamp,
  go,
  filter,
  refresh,
  ext,
  zonesTime,
} from './core.js';
import { defaults, routes } from './config.js';
import { years, mags, zones, calendar, select, unique, timing, matches } from './model.js';
export const keys = () => ({
  years: t('Tahun', 'Years'),
  month: t('Bulan', 'Month'),
  quarter: t('Triwulan', 'Quarter'),
  semester: t('Semester', 'Half-year'),
  start: t('Mulai', 'Start'),
  end: t('Sampai', 'Through'),
  ym: t('Periode', 'Period'),
  date: t('Tanggal', 'Date'),
  hour: t('Jam UTC', 'Hour UTC'),
  minMag: 'Min M',
  maxMag: 'Max M',
  minDepth: t('Min km', 'Min km'),
  maxDepth: 'Max km',
  mc: t('Magnitudo', 'Magnitude'),
  dc: t('Kedalaman', 'Depth'),
  region: t('Wilayah', 'Region'),
  zona: t('Zona', 'Zone'),
  magType: t('Jenis M', 'M type'),
  query: t('Lokasi / ID', 'Place / ID'),
  id: 'ID',
  area: t('Area terpilih', 'Selected area'),
  hidden: t('Disembunyikan', 'Hidden'),
});
export function summary(f) {
  return Object.keys(f)
    .filter((k) => f[k] != null && Object.hasOwn(keys(), k))
    .map((k) => [
      k,
      keys()[k] +
        (k === 'area'
          ? ''
          : ' · ' +
            (k === 'hidden' ? f[k].values.map((v) => label(f[k].key, v)).join(', ') : label(k, f[k]))),
    ]);
}
export function filterBar() {
  const y = s.filters.years;
  return `<div class="filterbar"><div class="seg">${[0, ...years].map((n) => btn('year:' + n, n || t('Semua Tahun', 'All years'), '', (n ? y?.includes(n) : !y?.length) ? 'active' : '')).join('')}</div><div class="actions">${btn('filter', t('Filter', 'Filters'), 'SlidersHorizontal', 'soft')}${btn('views', t('Tersimpan', 'Saved'), 'BookMarked', 'only soft')}${btn('share', t('Salin tautan', 'Copy link'), 'Share2', 'only soft')}${s.route !== 'reports' ? btn('goto:reports', t('Ekspor', 'Export'), 'Download', 'soft export') : ''}</div></div><div class="chips"><strong>${num(s.rows.length)} ${t('kejadian', 'events')}</strong>${summary(
    s.filters,
  )
    .map(([k, v]) => btn('clear:' + k, v, 'X', 'chip'))
    .join('')}${summary(s.filters).length ? btn('reset', 'Reset', 'RotateCcw') : ''}</div>`;
}
const keyed = (a) => Object.fromEntries(a.map((k) => [k, k]));
export function filters() {
  const f = s.filters,
    k = keys(),
    sel = (name, obj) => dropdown(name, k[name], obj, f[name], true),
    field = (name, type = 'number', attr = 'step="any" min="0"') =>
      input(name, k[name], f[name], type, attr),
    dates = 'min="2023-01-01" max="2025-12-31"';
  modal(
    t('Filter lanjutan', 'Advanced filters'),
    `<form id="filters"><p>${t('Semua syarat digabungkan. Tanggal akhir termasuk dalam rentang UTC. Pilihan tahun kosong mencakup semua tahun.', 'Conditions intersect. The UTC end date is inclusive. No years selected includes all years.')}</p><div class="row">${years.map((y) => check('years', y, f.years?.includes(y), y)).join('')}</div>
<div class="fields">${sel('month', keyed(Array.from({ length: 12 }, (_, i) => i + 1)))}${sel('quarter', keyed([1, 2, 3, 4]))}${sel('semester', keyed([1, 2]))}${sel('hour', keyed(Array.from({ length: 24 }, (_, i) => i)))}${field('start', 'date', dates)}${field('end', 'date', dates)}
${['minMag', 'maxMag', 'minDepth', 'maxDepth'].map((x) => field(x)).join('')}
${sel('mc', mags)}${sel('dc', depths())}${sel('region', regions())}${sel('zona', Object.fromEntries(zones.map((z, i) => [z, zoneNames()[i]])))}${sel('magType', keyed(unique(s.events.map((x) => x.magType))))}${field('query', 'search', '')}${field('id', 'text', '')}</div>
${['area', 'hidden', 'ym', 'date']
  .filter((name) => f[name] != null)
  .map((name) => check(name, esc(summary({ [name]: f[name] })[0][1]), true))
  .join('')}
<div class="row stick"><output></output>${btn('reset', 'Reset', 'RotateCcw')}<button class="primary">${t('Terapkan', 'Apply')}</button></div></form>`,
    'drawer',
  );
  const form = $('#filters');
  let next;
  function update() {
    next = {};
    const fd = new FormData(form);
    for (const [name, v] of fd)
      if (String(v).trim() !== '') {
        if (name === 'years') next.years = fd.getAll(name).map(Number);
        else if (['area', 'hidden', 'ym', 'date'].includes(name)) next[name] = f[name];
        else
          next[name] = ['start', 'end', 'zona', 'magType', 'query', 'id'].includes(name)
            ? v.trim()
            : Number(v);
      }
    let bad = next.minMag > next.maxMag || next.minDepth > next.maxDepth || !calendar(next).length;
    $('output', form).value = bad
      ? t('Rentang tidak valid', 'Invalid range')
      : num(select(s.events, next).length) + ' ' + t('kejadian', 'events');
    $('button.primary', form).disabled = bad;
  }
  let timer;
  form.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(update, 130);
  };
  update();
  form.onsubmit = (e) => {
    e.preventDefault();
    update();
    if (!$('button.primary', form).disabled) go(s.route, next, { ...s.params, event: undefined }, true);
  };
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('Disalin', 'Copied'));
  } catch {
    modal(t('Salin teks', 'Copy text'), `<textarea readonly>${esc(text)}</textarea>`);
  }
}
export function event(id) {
  const e = s.events.find((x) => x.id === id);
  if (!e) return;
  const rows = [
    ['ID', e.id],
    [t('Magnitudo', 'Magnitude'), 'M ' + mag(e.mag) + ' · ' + e.magType],
    [pref.zone, stamp(e).join(' · ')],
    [t('Lintang', 'Latitude'), e.lat + '°'],
    [t('Bujur', 'Longitude'), e.lon + '°'],
    [t('Kedalaman', 'Depth'), e.depth + ' km · ' + depths()[e.dc]],
    [t('Zona', 'Zone'), label('zona', e.zona)],
    [t('Wilayah', 'Region'), regions()[e.region]],
    [t('Signifikansi', 'Significance'), e.sig],
    [t('Laporan dirasakan', 'Felt reports'), e.felt ?? '—'],
  ];
  modal(
    t('Detail gempa', 'Earthquake details'),
    `<div class="eventmag">M ${mag(e.mag)}</div><h3>${esc(e.place)}</h3><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('')}</dl><div class="row">
${btn('locate:' + id, t('Lihat di peta', 'View on map'), 'LocateFixed', 'primary')}${btn('record:' + id, t('Buka tabel', 'Open table'), 'Table2', 'soft')}
${btn('bookmark:' + id, s.book.includes(id) ? t('Hapus penanda', 'Unbookmark') : t('Tandai', 'Bookmark'), 'Bookmark', 'soft')}${btn('coords:' + id, t('Salin koordinat', 'Copy coordinates'), 'Copy', 'soft')}${btn('send:' + id, t('Bagikan', 'Share'), 'Share2', 'soft')}${ext(e.url, 'USGS')}</div>`,
    'drawer',
  );
}
export function views() {
  modal(
    t('Tampilan tersimpan', 'Saved views'),
    `<form id="save" class="row">${input('name', t('Nama tampilan', 'View name'), pageName(s.route), 'text', 'required maxlength="60"')}<button class="primary">${t('Simpan', 'Save')}</button></form>
${s.saved.map((v, i) => `<div class="saved">${btn('restore:' + i, v.name, 'Map')}${btn('rename:' + i, t('Ubah nama', 'Rename'), 'Pencil', 'only')}${btn('delete:' + i, t('Hapus', 'Delete'), 'Trash2', 'only')}</div>`).join('')}
<h3>${t('Penanda', 'Bookmarks')} · ${s.book.length}</h3>${listing(s.events.filter((x) => s.book.includes(x.id)))}`,
  );
  $('#save').onsubmit = (e) => {
    e.preventDefault();
    s.saved.push({ name: e.target.elements.name.value, url: s.url() });
    save('saved', s.saved);
    views();
  };
}
export function settings() {
  modal(
    t('Pengaturan', 'Preferences'),
    `<form id="pref" class="fields">
${dropdown('theme', t('Tema', 'Theme'), { light: t('Terang', 'Light'), dark: t('Gelap', 'Dark'), auto: t('Sistem', 'System') }, pref.theme)}
${dropdown('lang', t('Bahasa', 'Language'), { id: 'Bahasa Indonesia', en: 'English' }, pref.lang)}
${dropdown('zone', t('Zona waktu tampilan', 'Display time zone'), keyed(Object.keys(zonesTime)), pref.zone)}
${dropdown('number', t('Angka', 'Numbers'), { auto: 'Auto', 'id-ID': '1.234,56', 'en-US': '1,234.56' }, pref.number)}
${dropdown('date', t('Tanggal', 'Dates'), { local: t('Lokal', 'Local'), iso: 'ISO' }, pref.date)}
${dropdown('motion', t('Animasi', 'Animation'), { auto: t('Sistem', 'System'), off: t('Kurangi', 'Reduce'), on: t('Aktif', 'On') }, pref.motion)}
${dropdown('map', t('Mode peta awal', 'Default map mode'), modes(), pref.map)}
<div class="row">${btn('resetPref', 'Reset')}<button class="primary">${t('Simpan', 'Save')}</button></div></form><p>${t('Agregasi waktu selalu menggunakan UTC.', 'Time aggregation always uses UTC.')}</p>${btn('intro', t('Putar intro', 'Replay intro'), 'Play', 'soft')} ${btn('help', t('Bantuan', 'Help'), 'CircleHelp', 'soft')}`,
  );
  $('#pref').onsubmit = (e) => {
    e.preventDefault();
    Object.assign(pref, Object.fromEntries(new FormData(e.target)));
    updatePrefs();
  };
}
export function updatePrefs() {
  save('pref', pref);
  refresh();
  toast(t('Pengaturan disimpan', 'Preferences saved'));
}
export function help() {
  modal(
    t('Panduan atlas', 'Atlas guide'),
    `<p>Ctrl / ⌘ + K · ${t('Cari dan jalankan perintah. Esc menutup panel. Gunakan ← → pada cerita dan tabel.', 'Search and run commands. Esc closes panels. Use ← → in stories and tables.')}</p>
<p>${t('Pilih tahun atau gabungkan filter lanjutan. Klik titik atau batang untuk menyaring. Seret grafik untuk memperbesar, Shift + seret untuk menggeser, klik legenda untuk menyembunyikan seri.', 'Choose a year or combine filters. Click points or bars to filter. Drag to zoom, Shift + drag to pan and click legends to hide series.')}</p>
<p>${t('Geser peta atau cubit untuk memperbesar. Pilih alat ukur lalu dua titik. Untuk poligon pilih minimal tiga titik lalu Selesai. Riak hanya penanda visual.', 'Pan or pinch the map. Choose the ruler and two points. For polygons select three or more points then Finish. Ripples only indicate selection.')}</p>
<p>${t('Episentrum adalah titik di permukaan tepat di atas hiposenter, lokasi awal gempa di bawah permukaan. Magnitudo mengukur ukuran gempa.', 'The epicenter lies directly above the hypocenter, where the earthquake starts. Magnitude measures earthquake size.')}</p>${btn('tour:0', t('Mulai tur', 'Start tour'), 'Play', 'primary')} ${btn('goto:about', t('Metodologi', 'Methodology'), 'BookOpen', 'soft')}`,
  );
}
export function tour(i) {
  const [r, body] = [
    [
      'overview',
      t(
        'Gunakan pilihan tahun untuk menghitung ulang ringkasan. Pilih sebuah angka untuk melihat kejadian.',
        'Use year buttons to recompute the overview. Choose a metric to inspect records.',
      ),
    ],
    [
      'map',
      t(
        'Pilih mode peta, arahkan kursor ke titik, atau gambar area dengan alat geometri.',
        'Change map modes, hover over points, or draw a spatial selection.',
      ),
    ],
    [
      'analytics',
      t(
        'Beralih antar analisis. Coba klik satu bulan untuk menyaring semua halaman.',
        'Switch analyses. Click a month to filter all pages.',
      ),
    ],
    [
      'data',
      t(
        'Urutkan kolom, pilih kejadian dan buka Laporan untuk mengekspor.',
        'Sort columns, select events, and open Reports to export.',
      ),
    ],
  ][i];
  go(r);
  modal(
    '0' + (i + 1) + ' / 04 · ' + pageName(r),
    `<p>${body}</p><div class="row">${btn('close', t('Lewati', 'Skip'))}${btn(i === 3 ? 'close' : 'tour:' + (i + 1), i === 3 ? t('Selesai', 'Finish') : t('Lanjut', 'Next'), 'ArrowRight', 'primary')}</div>`,
    'tour',
  );
}
export function search() {
  const cmds = [
    ...routes.map((r, i) => ['goto:' + r, pages()[i]]),
    ['strong', t('Magnitudo ≥ 6', 'Magnitude ≥ 6')],
    ['year:2025', '2025'],
    ['compare23', '2023 vs 2025'],
    ['globe', 'Globe 3D'],
    ['reset', 'Reset'],
    ['theme', t('Ganti tema', 'Toggle theme')],
    ['filter', t('Filter lanjutan', 'Advanced filters')],
    ['settings', t('Pengaturan', 'Preferences')],
    ['views', t('Tersimpan', 'Saved')],
    ['help', t('Bantuan', 'Help')],
    ...regions().map((r, i) => ['exploreRegion:' + i, r]),
    ...s.saved.map((v, i) => ['restore:' + i, v.name]),
  ];
  const d = modal(
    t('Pencarian & perintah', 'Search & commands'),
    `<input autofocus type="search" aria-label="Search" placeholder="${t('Lokasi, ID, lintang, bujur, halaman…', 'Place, ID, latitude, longitude, page…')}"><div id="results"></div>`,
  );
  const field = $('input', d),
    list = $('#results');
  let index;
  function render() {
    const q = field.value.toLowerCase().trim(),
      xy = q.split(/,\s*/).map(Number);
    const results = cmds.filter(([, v]) => v.toLowerCase().includes(q));
    if (q)
      results.push(
        ...s.events
          .filter(
            (e) =>
              matches(e, q) ||
              (xy.length === 2 && Math.abs(e.lat - xy[0]) < 0.1 && Math.abs(e.lon - xy[1]) < 0.1),
          )
          .slice(0, 60)
          .map((e) => ['event:' + e.id, 'M ' + mag(e.mag) + ' · ' + e.place + ' · ' + e.id]),
      );
    list.innerHTML =
      results.map(([k, v]) => btn(k, v, 'ArrowUpRight')).join('') || t('Tidak ditemukan', 'No results');
    index = 0;
    highlight();
  }
  function highlight() {
    $$('button', list).forEach((el, i) => el.classList.toggle('chosen', i === index));
    $('.chosen', list)?.scrollIntoView({ block: 'nearest' });
  }
  field.oninput = render;
  field.onkeydown = (e) => {
    if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
      e.preventDefault();
      let n = list.childElementCount || 1;
      index = (index + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      highlight();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      $('.chosen', list)?.click();
    }
  };
  render();
}
