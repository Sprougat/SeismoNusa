import {
  regions,
  depths,
  s,
  t,
  esc,
  btn,
  input,
  dropdown,
  check,
  $,
  $$,
  num,
  mag,
  table,
  toast,
  download,
  go,
  empty,
  insights,
  png,
  periodTitle,
  lang,
} from './core.js';
import { select, describe, calendar } from './model.js';
import { summary } from './controls.js';
import { frame } from './pages.js';
import { map2d } from './map.js';
import { mountChart, titles } from './charts.js';
export function scope(source, all, filtered, selected, area) {
  if (source === 'all') return all;
  if (source === 'selected') return all.filter((e) => selected.has(e.id));
  if (source === 'area') return area ? select(all, { area }) : [];
  return filtered;
}
export const record = (e) => {
  const { feature, xy, ...rest } = e;
  return {
    ...rest,
    utc: new Date(e.time).toISOString(),
    region: regions()[e.region],
    dc: depths()[e.dc],
  };
};
const csvCell = (x) => {
  if (x == null) return '';
  if (typeof x === 'number') return x;
  const text = String(x);
  return '"' + (/^[=+@-]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
};
export function csv(a) {
  if (!a.length) return '';
  const rows = a.map(record),
    cols = Object.keys(rows[0]);
  return (
    '\uFEFF' +
    [cols.join(','), ...rows.map((x) => cols.map((k) => csvCell(x[k])).join(','))].join('\r\n')
  );
}
function col(i) {
  return i < 26 ? String.fromCharCode(65 + i) : col(Math.floor(i / 26) - 1) + col(i % 26);
}
export async function xlsx(a) {
  const { zipSync, strToU8 } = await import('../vendor/zip.js');
  const records = a.map(record),
    keys = Object.keys(records[0]),
    rows = [keys, ...records.map((e) => keys.map((k) => e[k]))];
  const ns = 'http://schemas.openxmlformats.org',
    office = ns + '/officeDocument/2006/relationships',
    main = ns + '/spreadsheetml/2006/main';
  const rel = (type, target) =>
    `<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${office}/${type}" Target="${target}"/></Relationships>`;
  const xml = rows
    .map(
      (r, i) =>
        `<row r="${i + 1}">${r.map((v, j) => (v == null ? '' : `<c r="${col(j)}${i + 1}" ${typeof v === 'number' ? `t="n"><v>${v}</v>` : `t="inlineStr"><is><t>${esc(v)}</t></is>`}</c>`)).join('')}</row>`,
    )
    .join('');
  return zipSync(
    {
      '[Content_Types].xml': strToU8(
        `<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
      ),
      '_rels/.rels': strToU8(rel('officeDocument', 'xl/workbook.xml')),
      'xl/workbook.xml': strToU8(
        `<workbook xmlns="${main}" xmlns:r="${office}"><sheets><sheet name="SeismoNusa" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ),
      'xl/_rels/workbook.xml.rels': strToU8(rel('worksheet', 'worksheets/sheet1.xml')),
      'xl/worksheets/sheet1.xml': strToU8(
        `<worksheet xmlns="${main}"><sheetData>${xml}</sheetData><autoFilter ref="A1:${col(keys.length - 1)}${rows.length}"/></worksheet>`,
      ),
    },
    { level: 5 },
  );
}
export async function serialize(a, format) {
  if (format === 'geojson')
    return JSON.stringify({ type: 'FeatureCollection', features: a.map((e) => e.feature) });
  if (format === 'json') return JSON.stringify(a.map(record));
  if (format === 'xlsx') return xlsx(a);
  return csv(a);
}
const chartKeys = ['monthly', 'annual', 'magnitude', 'depth', 'zone', 'region'];
export function reports() {
  const scoped = s.params.scope || 'filtered';
  const a = scope(scoped, s.events, s.rows, s.selected, s.filters.area);
  const f = scoped === 'filtered' ? s.filters : scoped === 'area' ? { area: s.filters.area } : {};
  const scopes = {
    filtered: t('Hasil filter', 'Filtered records'),
    all: t('Semua data', 'Entire archive'),
    selected: t('Baris terpilih', 'Selected rows'),
    area: t('Seluruh area pilihan', 'Spatial selection only'),
  };
  s.exportRows = a;
  s.exportFilters = f;
  const m = describe(a, 'mag'),
    d = describe(a, 'depth');
  const dates = calendar(f);
  return frame(`<div class="report-layout"><aside class="panel">${dropdown('scope', t('Cakupan ekspor', 'Export scope'), scopes, scoped)}<h2>${num(a.length)} <small>${t('kejadian', 'events')}</small></h2>
<div class="row">${['csv', 'json', 'geojson', 'xlsx'].map((k) => btn('file:' + k, k.toUpperCase(), 'Download', 'soft', a.length ? '' : 'disabled')).join('')}</div>
<hr><h3>${t('Susun laporan', 'Report builder')}</h3>
${input('title', t('Judul', 'Title'), s.reportTitle ?? t('Sebaran gempa Indonesia', 'Earthquake distribution in Indonesia'))}
${[...chartKeys, 'map'].map((k) => check('include', titles()[k] || t('Peta', 'Map'), (s.included || ['monthly', 'magnitude', 'map']).includes(k), k)).join('')}
${btn('print', t('Cetak / Simpan PDF', 'Print / Save PDF'), 'Printer', 'primary', a.length ? '' : 'disabled')}
</aside>
<article class="panel" id="print">${
    !a.length
      ? `<h2>${t('Cakupan kosong', 'Empty scope')}</h2><p>${t('Pilih baris di Data, gambar area di Peta, atau ubah cakupan.', 'Select rows in Data, draw an area on the map, or change the export scope.')}</p>`
      : `<small>SeismoNusa · ${new Date().toLocaleDateString(lang())} / ${scopes[scoped]}</small><h2 id="printtitle">${esc(s.reportTitle ?? t('Sebaran gempa Indonesia', 'Earthquake distribution in Indonesia'))}</h2>
<p>${dates[0]?.date} — ${dates.at(-1)?.date} UTC · ${esc(
          summary(f)
            .map((x) => x[1])
            .join(' / '),
        )}</p>
${table(['N', 'Max M', t('Rerata M', 'Mean M'), t('Rerata km', 'Mean km'), 'Median km'], [[num(a.length), mag(m.max), num(m.mean, 2), num(d.mean, 2), num(d.median, 2)]])}
${insights(a, f)}
${[...chartKeys, 'map'].map((k) => `<section data-print="${k}"><div class="panel-head"><h3>${titles()[k] || t('Peta episentrum', 'Epicenters')}</h3>${btn('picture:' + k, 'PNG', 'Download', 'soft')}</div><div class="plot"><canvas aria-label="${k}"></canvas></div></section>`).join('')}
<p>USGS · Natural Earth · geoBoundaries · Marine Regions · ${t('Arsip historis, waktu UTC, pengelompokan lepas pantai berdasarkan pantai terdekat. Batas kedalaman 70 dan 300 km.', 'Historical UTC archive. Offshore assignment uses nearest coastline. Depth cutoffs are 70 and 300 km.')}</p>`
  }</article></div>`);
}
export function reportEvents() {
  $('[name=scope]').onchange = (e) => go('reports', s.filters, { scope: e.target.value }, true);
  $('[name=title]').oninput = (e) => {
    s.reportTitle = e.target.value;
    if ($('#printtitle')) $('#printtitle').textContent = s.reportTitle;
  };
  const a = s.exportRows;
  if (!a.length) return;
  const charts = {};
  function include() {
    s.included = $$('[name=include]:checked').map((el) => el.value);
    for (const el of $$('[data-print]')) {
      const k = el.dataset.print;
      el.hidden = !s.included.includes(k);
      if (el.hidden || charts[k]) continue;
      const canvas = $('canvas', el);
      charts[k] =
        k === 'map'
          ? map2d(canvas, a, { preview: true, area: s.exportFilters.area })
          : mountChart(canvas, k, a, { filters: s.exportFilters, passive: true });
      $('button', el).onclick = () => png(canvas, k);
    }
  }
  include();
  $$('[name=include]').forEach((el) => (el.onchange = include));
  $('[data-act=print]').onclick = () => window.print();
  for (const el of $$('[data-act^="file:"]'))
    el.onclick = async () => {
      const type = el.dataset.act.split(':')[1];
      el.disabled = true;
      try {
        const content = await serialize(a, type);
        download(
          new Blob([content], {
            type: {
              xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              csv: 'text/csv;charset=utf-8',
              json: 'application/json',
              geojson: 'application/geo+json',
            }[type],
          }),
          'USGS-' + a.length + '.' + type,
        );
      } catch {
        toast(t('Ekspor gagal. Coba kembali.', 'Export failed. Try again.'));
      } finally {
        el.disabled = false;
      }
    };
}
