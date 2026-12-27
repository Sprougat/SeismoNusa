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
  zonesTime,
  go,
  filter,
  refresh,
  ext,
  periodTitle,
  empty,
  insights,
  animate,
  counter,
  table,
} from './core.js';
import { project, photos } from './config.js';
import {
  years,
  mags,
  zones,
  calendar,
  select,
  unique,
  timing,
  ranked,
  describe,
  peak,
  correlation,
} from './model.js';
import { categories, widget, calendarView, mountChart } from './charts.js';
import { filterBar } from './controls.js';
export function frame(content) {
  return `<div class="page ${s.route}"><div class="page-head"><div><small class="eyebrow">${t('Arsip historis', 'Historical archive')} · ${periodTitle()} / UTC</small><h1>${pageName(s.route)}</h1></div>${s.route === 'about' ? '' : `<div>${filterBar()}</div>`}</div>${s.q.reconciled ? '' : `<p role="alert">${t('Jumlah data berbeda dengan metadata USGS.', 'Record counts differ from USGS metadata.')}</p>`}${content}</div>`;
}
export function kpis(a) {
  const m = describe(a, 'mag'),
    d = describe(a, 'depth');
  const rows = [
    [t('Total gempa', 'Total events'), a.length, 0, '', 'data'],
    [t('Magnitudo maksimum', 'Maximum magnitude'), m.max, 1, 'M', 'event:' + ranked(a)[0]?.id],
    [t('Rata-rata magnitudo', 'Mean magnitude'), m.mean, 2, 'M', 'analytics:mag'],
    [t('Rata-rata kedalaman', 'Mean depth'), d.mean, 1, 'km', 'analytics:depth'],
    [t('Terdalam', 'Deepest'), d.max, 2, 'km', 'event:' + a.find((e) => e.depth === d.max)?.id],
    [t('Terdangkal', 'Shallowest'), d.min, 2, 'km', 'event:' + a.find((e) => e.depth === d.min)?.id],
  ];
  return `<div class="kpis">${rows.map(([title, v, digits, unit, act]) => `<button data-act="${act}"><small>${title} ${icon('ArrowUpRight', 13)}</small><strong>${unit === 'M' ? 'M ' : ''}${counter(v, digits)}${unit === 'km' ? ' km' : ''}</strong></button>`).join('')}</div>`;
}
export function overview() {
  if (!s.rows.length) return frame(empty());
  const a = s.rows;
  const tools = (k) =>
    btn('resize:' + k, t('Ubah lebar', 'Change width'), 'Ratio', 'only') +
    btn('shift:' + k, t('Pindah ke awal', 'Move to front'), 'GripVertical', 'only');
  const cards = {
    map: `<section class="panel preview" data-widget="map"><div class="panel-head"><h3>${t('Peta episentrum', 'Epicenter map')}</h3>${btn('goto:map', t('Jelajahi', 'Explore'), 'ArrowUpRight', 'soft')}</div><div class="map-preview"><canvas aria-label="Epicenters"></canvas></div></section>`,
  };
  for (const k of ['monthly', 'magnitude', 'depth', 'annual', 'zone']) cards[k] = widget(k, tools(k));
  for (const [k, title, html] of [
    ['top', t('Lima terkuat', 'Five strongest'), listing(ranked(a).slice(0, 5))],
    ['latest', t('Terakhir tercatat', 'Latest records'), listing(a.slice(-5).reverse())],
    ['insight', t('Catatan analisis', 'Observations'), insights(a)],
  ])
    cards[k] =
      `<section class="panel" data-widget="${k}"><div class="panel-head"><h3>${title}</h3><div>${tools(k)}</div></div>${html}</section>`;
  const order = unique([...(s.widgets.order || []), ...Object.keys(cards)]).filter((k) => cards[k]);
  s.widgets.order = order;
  return frame(
    kpis(a) +
      `<div class="section-head"><h2>${t('Sebaran gempa', 'Earthquake distribution')}</h2><div>${btn('layout', t('Atur ulang tata letak', 'Reset layout'), 'RotateCcw')} ${btn('views', t('Simpan', 'Save'), 'Save', 'soft')}</div></div><div class="grid overview-grid">${order.map((k) => cards[k].replace('class="panel ', `class="panel ${s.widgets[k] ? 'full ' : ''}`).replace('class="panel"', s.widgets[k] ? 'class="panel full"' : 'class="panel"')).join('')}</div>`,
  );
}
export function dashboardEvents() {
  const root = $('.overview-grid');
  if (!root) return;
  let drag;
  for (const card of $$('[data-widget]', root)) {
    card.draggable = true;
    card.ondragstart = (e) => {
      if (e.target !== card) return;
      drag = card;
      e.dataTransfer.setData('text/plain', card.dataset.widget);
    };
    card.ondragover = (e) => e.preventDefault();
    card.ondrop = (e) => {
      e.preventDefault();
      if (drag) {
        root.insertBefore(drag, card);
        s.widgets.order = $$('[data-widget]', root).map((x) => x.dataset.widget);
        save('widgets', s.widgets);
      }
    };
    card.ondragend = () => (drag = null);
    $('canvas', card)?.addEventListener('pointerdown', () => (card.draggable = false));
    card.onpointerup = () => (card.draggable = true);
  }
}
export const tabs = () => ({
  time: t('Waktu', 'Time'),
  mag: t('Magnitudo', 'Magnitude'),
  depth: t('Kedalaman', 'Depth'),
  geo: t('Wilayah', 'Geography'),
  stats: t('Statistik & korelasi', 'Statistics & correlation'),
});
export function stats(a) {
  const m = describe(a, 'mag'),
    d = describe(a, 'depth'),
    r = correlation(a);
  const labels = [
    'N',
    'Min',
    'Max',
    t('Rata-rata', 'Mean'),
    'Median',
    t('Simpangan baku', 'Standard deviation'),
    'Q1',
    'Q3',
    'IQR',
    'P95',
  ];
  return `<section class="panel"><h3>${t('Statistik deskriptif', 'Descriptive statistics')}</h3>${table(
    ['', 'M', 'km'],
    Object.keys(m).map((k, i) => [labels[i], num(m[k], i ? 3 : 0), num(d[k], i ? 3 : 0)]),
  )}</section><div><section class="panel"><small>Pearson · n = ${num(a.length)}</small><h2>r = ${num(r, 4)}</h2><p>${r == null ? t('Variasi tidak mencukupi.', 'Insufficient variance.') : t(`Hubungan linear ${Math.abs(r) < 0.1 ? 'mendekati nol' : r > 0 ? 'positif' : 'negatif'}. Korelasi tidak menunjukkan sebab akibat.`, `The linear association is ${Math.abs(r) < 0.1 ? 'near zero' : r > 0 ? 'positive' : 'negative'}. Correlation does not imply causation.`)}</p></section>${widget('scatter')}</div>`;
}
export function analytics() {
  const tab = Object.hasOwn(tabs(), s.params.tab) ? s.params.tab : 'time';
  return frame(
    `<div class="tabs">${Object.entries(tabs())
      .map(([k, v]) => btn('analytics:' + k, v, '', k === tab ? 'active' : ''))
      .join(
        '',
      )}${btn('help', t('Bantuan', 'Help'), 'CircleHelp', 'only')}</div>${s.rows.length ? `<div class="grid">${tab === 'stats' ? stats(s.rows) : categories[tab].map((k) => (k === 'calendar' ? calendarView() : widget(k))).join('')}<section class="panel full"><h3>${t('Temuan', 'Observations')}</h3>${insights(s.rows)}</section></div>` : empty()}`,
  );
}
// Only replace panels whose text or values depend on the current selection.
export function updatePanels() {
  const a = s.rows;
  $('.page-head > div:last-child').innerHTML = filterBar();
  $('.insights').outerHTML = insights(a);
  if (s.route === 'overview') {
    const previous = $$('.kpis [data-count]').map((node) => +node.dataset.count);
    $('.kpis').outerHTML = kpis(a);
    animate($('.kpis'), previous);
    $('[data-widget=top] .events').outerHTML = listing(ranked(a).slice(0, 5));
    $('[data-widget=latest] .events').outerHTML = listing(a.slice(-5).reverse());
  } else if ($('.cal')) {
    $('.cal').closest('.panel').outerHTML = calendarView();
  } else if (s.params.tab === 'stats') {
    const next = document.createElement('template');
    next.innerHTML = stats(a);
    for (const panel of $$('.analytics .grid .panel:not(.chart-panel):not(.full)')) {
      panel.replaceWith(next.content.querySelector('.panel'));
    }
  }
}
function columns() {
  return {
    id: 'ID',
    date: t('Tanggal', 'Date') + ' ' + pref.zone,
    time: t('Waktu', 'Time'),
    place: t('Lokasi USGS', 'USGS location'),
    region: t('Wilayah', 'Region'),
    zona: t('Zona', 'Zone'),
    mag: 'M',
    magType: t('Jenis', 'Type'),
    depth: 'km',
    lat: t('Lintang', 'Latitude'),
    lon: t('Bujur', 'Longitude'),
    sig: 'SIG',
    felt: 'Felt',
    tsunami: 'Tsunami',
    updated: 'Updated',
    status: 'Status',
    mmi: 'MMI',
    cdi: 'CDI',
    alert: 'Alert',
    net: 'Net',
    nst: 'NST',
    rms: 'RMS',
    gap: 'Gap',
  };
}
export function explorer() {
  return frame(`<div class="toolbar">${input('queryTable', t('Pencarian tabel', 'Table search'), s.table.q, 'search', 'placeholder="ID, USGS, M, …"')}<details><summary>${icon('Columns3')} ${t('Kolom', 'Columns')}</summary><div class="pop">${Object.entries(
    columns(),
  )
    .map(([k, v]) => check('column', v, !s.table.hidden.includes(k), k))
    .join('')}</div></details>
${dropdown('limit', t('Baris', 'Rows'), { 10: 10, 25: 25, 50: 50, 100: 100 }, s.table.n)}
<div id="selection"></div></div><p class="hint">${t('Shift + klik untuk urutan bertingkat. Seret batas kolom untuk mengubah lebar.', 'Shift + click to sort by multiple fields. Drag column edges to resize.')}</p>
<div id="records"></div>`);
}
const value = (e, k) =>
  k === 'date'
    ? stamp(e)[0]
    : k === 'time'
      ? stamp(e)[1]
      : k === 'updated'
        ? new Date(e.updated).toISOString()
        : k === 'mag'
          ? mag(e.mag)
          : (label(k, e[k]) ?? '—');
export function dataEvents() {
  const q = $('[name=queryTable]'),
    state = s.table,
    root = $('#records');
  // This index lives for one table view, so locale and time-zone changes invalidate it.
  const fields = Object.keys(columns()),
    index = new WeakMap();
  function searchText(e) {
    if (!index.has(e)) {
      const dateTime = stamp(e);
      const values = fields.map((k) =>
        k === 'date' ? dateTime[0] : k === 'time' ? dateTime[1] : value(e, k),
      );
      index.set(e, values.map(String).join('\0').toLowerCase());
    }
    return index.get(e);
  }
  let timer, idle;
  if (window.requestIdleCallback) {
    let i = 0;
    function prepare(deadline) {
      const end = Math.min(i + 200, s.rows.length);
      while (i < end && deadline.timeRemaining() > 2) searchText(s.rows[i++]);
      if (i < s.rows.length) idle = requestIdleCallback(prepare);
    }
    idle = requestIdleCallback(prepare);
  }
  s.clean.push(() => {
    clearTimeout(timer);
    if (idle != null) cancelIdleCallback(idle);
  });
  q.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = q.value;
      state.page = 0;
      render();
    }, 40);
  };
  $('[name=limit]').onchange = (e) => {
    state.n = +e.target.value;
    state.page = 0;
    render();
  };
  for (const el of $$('[name=column]'))
    el.onchange = () => {
      state.hidden = $$('[name=column]:not(:checked)').map((x) => x.value);
      save('columns', state.hidden);
      render();
    };
  function render() {
    if (!root.isConnected) return;
    const keys = fields.filter((k) => !state.hidden.includes(k));
    const query = state.q.toLowerCase();
    const a = query ? s.rows.filter((e) => searchText(e).includes(query)) : s.rows.slice();
    a.sort((a, b) => {
      for (let [k, dir] of state.sort) {
        const x =
            k === 'time' && state.sort[0][0] !== 'time'
              ? stamp(a)[1]
              : k === 'date'
                ? Math.floor((a.time + zonesTime[pref.zone] * 3600000) / 86400000)
                : label(k, a[k]),
          y =
            k === 'time' && state.sort[0][0] !== 'time'
              ? stamp(b)[1]
              : k === 'date'
                ? Math.floor((b.time + zonesTime[pref.zone] * 3600000) / 86400000)
                : label(k, b[k]);
        if (x !== y) return x == null ? 1 : y == null ? -1 : (x < y ? -1 : 1) * dir;
      }
      return 0;
    });
    const n = Math.max(1, Math.ceil(a.length / state.n));
    state.page = Math.min(n - 1, Math.max(0, state.page));
    const rows = a.slice(state.page * state.n, (state.page + 1) * state.n);
    const actions = (e) =>
      btn('event:' + e.id, t('Detail', 'Details'), 'Info', 'only') +
      btn('locate:' + e.id, t('Peta', 'Map'), 'MapPin', 'only') +
      btn(
        'bookmark:' + e.id,
        t('Tandai', 'Bookmark'),
        'Bookmark',
        'only ' + (s.book.includes(e.id) ? 'chosen' : ''),
      ) +
      btn('coords:' + e.id, t('Koordinat', 'Coordinates'), 'Copy', 'only') +
      btn('send:' + e.id, t('Bagikan', 'Share'), 'Share2', 'only') +
      ext(e.url, 'USGS');
    root.innerHTML = `<div class="pager"><span>${num(a.length)} ${t('baris', 'rows')}</span>${btn('allRows', t('Pilih hasil', 'Select results'))}${btn('prev', t('Sebelumnya', 'Previous'), 'ChevronLeft', 'only soft', !state.page ? 'disabled' : '')} ${state.page + 1} / ${n} ${btn('next', t('Berikut', 'Next'), 'ChevronRight', 'only soft', state.page + 1 === n ? 'disabled' : '')}</div>${
      rows.length
        ? `<div class="scroll data-scroll"><table><thead><tr><th>${check('page', '')}</th><th>${t('Aksi', 'Actions')}</th>${keys
            .map((k) => {
              const rank = state.sort.findIndex(([x]) => x === k);
              return `<th><button data-col="${k}">${columns()[k]} ${icon(rank >= 0 ? (state.sort[rank][1] === 1 ? 'ArrowUp' : 'ArrowDown') : 'ChevronsUpDown', 13)}${rank >= 0 ? rank + 1 : ''}</button><i></i></th>`;
            })
            .join(
              '',
            )}</tr></thead><tbody>${rows.map((e) => `<tr tabindex="0" data-id="${e.id}"><td>${check('selectRow', '', s.selected.has(e.id), e.id)}</td><td>${actions(e)}</td>${keys.map((k) => `<td data-title="${columns()[k]}">${esc(value(e, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
        : t('Tidak ada hasil', 'No results')
    }`;
    const sync = () => {
      $('#selection').innerHTML =
        `<strong>${num(s.selected.size)} ${t('terpilih', 'selected')}</strong> ${btn('deselect', t('Kosongkan', 'Clear'), 'X', 'only')} ${btn('exportSelected', t('Ekspor pilihan', 'Export selection'), 'Download', 'primary', s.selected.size ? '' : 'disabled')}`;
      $('[data-act=deselect]').onclick = () => {
        s.selected.clear();
        render();
      };
      const c = $('[name=page]', root);
      if (c) {
        c.checked = rows.every((e) => s.selected.has(e.id));
        c.setAttribute('aria-label', t('Pilih halaman', 'Select page'));
      }
    };
    sync();
    const page = (i) => {
      state.page = i;
      render();
    };
    $('[data-act=prev]', root).onclick = () => page(state.page - 1);
    $('[data-act=next]', root).onclick = () => page(state.page + 1);
    $('[data-act=allRows]').onclick = () => {
      a.forEach((e) => s.selected.add(e.id));
      render();
    };
    if (!rows.length) return;
    $('[name=page]', root).onchange = (e) => {
      rows.forEach((x) => s.selected[e.target.checked ? 'add' : 'delete'](x.id));
      render();
    };
    for (const el of $$('[name=selectRow]', root)) {
      el.setAttribute('aria-label', el.value);
      el.onchange = () => {
        s.selected[el.checked ? 'add' : 'delete'](el.value);
        sync();
      };
    }
    for (const el of $$('[data-col]', root)) {
      const k = el.dataset.col;
      el.onclick = (e) => {
        const dir = state.sort.find((x) => x[0] === k)?.[1] || -1;
        state.sort = [...(e.shiftKey ? state.sort.filter((x) => x[0] !== k) : []), [k, -dir]];
        page(0);
      };
      const edge = el.nextElementSibling,
        th = el.parentElement;
      if (state.widths?.[k]) th.style.minWidth = state.widths[k];
      edge.onpointerdown = (e) => {
        edge.setPointerCapture(e.pointerId);
        const start = e.clientX,
          w = th.offsetWidth;
        state.widths ??= {};
        edge.onpointermove = (ev) =>
          (state.widths[k] = th.style.minWidth = Math.max(68, w + ev.clientX - start) + 'px');
        edge.onpointerup = () => (edge.onpointermove = null);
      };
    }
    for (const tr of $$('tr[data-id]', root)) {
      tr.onclick = (e) => {
        if (!e.target.closest('input,label,button,a')) s.event(tr.dataset.id);
      };
      tr.onkeydown = (e) => {
        if (e.target !== tr) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          s.event(tr.dataset.id);
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          (e.key === 'ArrowDown' ? tr.nextElementSibling : tr.previousElementSibling)?.focus();
        }
        if (e.key === 'ArrowRight') page(state.page + 1);
        if (e.key === 'ArrowLeft') page(state.page - 1);
      };
    }
  }
  render();
}
export function about() {
  const { q, meta, events } = s;
  const text = (title, body) => `<section><h2>${title}</h2>${body}</section>`;
  const members = project.team.map((member) => {
    const nim = member.match(/\s*\((\d+)\)\s*$/);
    return nim ? [esc(member.slice(0, nim.index)), nim[1]] : [esc(member), ''];
  });
  return frame(`<div class="about-grid"><aside>
<div class="photo"></div><small>${photos[1][0]} · ${photos[1][1]}</small>
<h2>SeismoNusa</h2>
<p>${t('Dashboard Visualisasi Interaktif Persebaran dan Karakteristik Gempa Bumi di Indonesia Tahun', 'Interactive Geospatial Analytics of Earthquakes in Indonesia')} ${periodTitle()}</p>
<small>${esc(project.course)}<br>${esc(project.faculty)}</small>
${members.length ? table([t('Anggota kelompok', 'Team members'), t('NIM', 'Student ID')], members) : `<p>${t('Tim belum dicantumkan', 'Team not listed')}</p>`}
${project.repository ? ext(project.repository, 'GitHub') : ''}
</aside>
<div class="prose">
${text(t('Sumber dan cakupan', 'Sources and coverage'), `<p>${t('Atlas ini memudahkan penelusuran catatan historis', 'Explore the historical catalog of the')} ${ext('https://earthquake.usgs.gov/earthquakes/search/', 'United States Geological Survey')} · M ≥ ${mag(describe(events, 'mag').min)} · 01 Jan ${years[0]} – 31 Dec ${years.at(-1)} UTC.</p><p>${num(meta.source_count)} ${t('hasil awal', 'initial records')} − ${num(meta.source_count - q.total)} ${t('di luar cakupan', 'outside scope')} = ${num(q.total)} ${t('kejadian', 'events')}.</p>${ext(meta.url, 'USGS API · GeoJSON')}<p>${t('Uji titik dalam poligon pada episentrum WGS84 memeriksa daratan, lalu laut teritorial 12 mil laut, kemudian perairan kepulauan. ZEE di luarnya dikecualikan. Nama tempat USGS dapat merujuk kota terdekat di negara lain. Seleksi ini dipertahankan dari berkas asli.', 'The supplied point-in-polygon test checks WGS84 epicenters against land, then the 12 nautical mile territorial sea and archipelagic waters. The outer EEZ is excluded. USGS may name a nearby town abroad. The original selection is preserved.')}</p>`)}
${text(
  t('Lima wilayah analisis', 'Five analytical regions'),
  `<p>${t('Kelompok editorial ini bukan batas administratif. Provinsi Natural Earth 1:10 juta digabungkan menurut kepulauan. Titik dalam poligon mengikuti wilayah tersebut. Untuk titik di luar daratan, dipilih segmen pantai terdekat pada proyeksi silinder sama jarak lokal. Ini perkiraan, terutama di sekitar pulau kecil dan selat. Zona asli tetap dipertahankan. Koordinat atlas adalah titik acuan wilayah.', 'These editorial groups are not administrative boundaries. Natural Earth 1:10m provinces are merged by island group. Points inside a polygon take its group. Otherwise the nearest coastline segment in a local equirectangular projection is used. This approximation is sensitive to small islands and straits. Source zones remain unchanged. Atlas coordinates are regional anchors.')}</p>${table(
    [t('Wilayah', 'Region'), 'N'],
    regions().map((r, i) => [r, num(events.filter((e) => e.region === i).length)]),
  )}`,
)}
${text(t('Definisi dan batasan', 'Definitions and limitations'), `<p>${t('Kedalaman (km) dari koordinat ketiga', 'Depth (km) from coordinate three')} · ${depths()[0]} &lt;70 · ${depths()[1]} 70–&lt;300 · ${depths()[2]} ≥300. M · ${mags.join(' / ')}.</p><p>${t('Rerata aritmetika, simpangan baku populasi, persentil dengan interpolasi linear pada indeks (n−1)p. Median P50, Q1 P25, Q3 P75, IQR = Q3 − Q1. Diagram kotak memakai minimum hingga maksimum. Pearson mengukur hubungan linear, tanpa menyimpulkan sebab akibat.', 'Arithmetic mean, population standard deviation, percentiles interpolated at index (n−1)p. Median P50, Q1 P25, Q3 P75, IQR = Q3 − Q1. Boxplot whiskers show minima and maxima. Pearson measures linear association without establishing causation.')}</p><p>${t('Katalog ini dibatasi ambang magnitudo, periode, dan cakupan spasial. Konsentrasi catatan bukan prediksi atau peta bahaya resmi. Nilai kosong ditandai dengan garis.', 'Magnitude, time and area limit the catalog. Observed concentrations are not predictions or an official hazard map. Dashes denote missing values.')}</p>`)}
${text(
  t('Kualitas data', 'Data quality'),
  table(
    ['', 'N'],
    [
      [t('Total', 'Total'), q.total],
      ['ID ' + t('unik', 'unique'), q.unique],
      [t('Duplikat', 'Duplicates'), q.duplicates],
      [t('Koordinat invalid', 'Invalid coordinates'), q.badCoord],
      [t('Waktu tidak valid', 'Invalid times'), q.badTime],
      [t('ID tidak valid', 'Invalid IDs'), q.badId],
      [t('Magnitudo tidak valid', 'Invalid magnitude'), q.badMag],
      [t('Diproses', 'Processed'), q.valid],
      [t('Kelengkapan properti', 'Property completeness'), num(q.complete, 2) + '%'],
    ],
  ) +
    `<details><summary>${t('Kamus data & nilai kosong', 'Data dictionary & missing values')}</summary>${table(
      [t('Kolom', 'Field'), t('Arti', 'Meaning'), t('Kosong', 'Missing')],
      Object.entries(q.missing).map(([k, n], i) => [
        k,
        t(
          [
            'Magnitudo',
            'Lokasi',
            'Waktu UTC (ms)',
            'Pembaruan (ms)',
            'Offset lokal',
            'Tautan',
            'Detail',
            'Laporan dirasakan',
            'Intensitas komunitas',
            'Intensitas model',
            'Peringatan',
            'Penanda tsunami',
            'Signifikansi',
            'Jaringan',
            'Kode',
            'Identitas',
            'Sumber',
            'Produk',
            'Stasiun',
            'Jarak sudut',
            'Galat RMS',
            'Celah azimut',
            'Jenis magnitudo',
            'Jenis kejadian',
            'Judul',
            'Tahun UTC',
            'Kode negara',
            'Negara',
            'Zona',
          ][i],
          [
            'Magnitude',
            'Location',
            'UTC epoch ms',
            'Updated ms',
            'Local offset',
            'URL',
            'Detail',
            'Felt reports',
            'Community intensity',
            'Model intensity',
            'Alert',
            'Tsunami flag',
            'Significance',
            'Network',
            'Code',
            'Identifiers',
            'Sources',
            'Products',
            'Stations',
            'Angular distance',
            'RMS error',
            'Azimuth gap',
            'Magnitude type',
            'Event type',
            'Title',
            'UTC year',
            'Country code',
            'Country',
            'Zone',
          ][i],
        ),
        n,
      ]),
    )}</details>`,
)}
${text(t('Kredit dan teknologi', 'Credits and technology'), `<p>${ext(meta.land_url, 'geoBoundaries · OpenStreetMap contributors / Wambacher ODbL 1.0')}<br>${meta.marine_urls.map((url, i) => ext(url, 'Marine Regions v4 · VLIZ 2023 CC BY 4.0 · ' + [49204, 49590][i])).join('<br>')}<br>${ext('https://www.naturalearthdata.com/', 'Natural Earth · world-atlas')} · ${ext('https://github.com/tilezen/joerd/blob/master/docs/attribution.md', 'AWS Terrain Tiles · Mapzen / sources')} · ETOPO1 © NOAA · GMTED2010 & SRTM / USGS · © Commonwealth of Australia (Geoscience Australia) 2017</p><p>HTML5 · CSS3 · JavaScript · Chart.js · Three.js · Turf · Lucide · Fontsource · fflate · ${ext('vendor/LICENSES.txt', t('Lisensi', 'Licenses'))}</p><p>${t('Foto Wikimedia Commons, diperkecil dan dikonversi ke WebP.', 'Wikimedia Commons photos, resized and converted to WebP.')} ${ext('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}</p>${photos.map(([name, author, file], i) => `<div>${ext('https://commons.wikimedia.org/wiki/File:' + file, name)} · ${author} · ${i < 2 ? 'Public domain' : 'CC BY-SA 4.0'}</div>`).join('')}`)}
</div></div>`);
}
