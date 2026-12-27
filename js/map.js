import {
  s,
  pref,
  t,
  $,
  $$,
  icon,
  btn,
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
  modes,
  num,
  mag,
  listing,
  stamp,
  go,
  filter,
  refresh,
  empty,
  insights,
  png,
  reduced,
  listen,
} from './core.js';
import {
  years,
  zones,
  mags,
  intervals,
  distance,
  bounds,
  ranked,
  describe,
  select,
  counts,
  calendar,
} from './model.js';
import { palette, anchors } from './config.js';
import { mountChart } from './charts.js';
import { heatLayer } from './heat.js';
import { frame } from './pages.js';
const mode = () => (Object.hasOwn(modes(), s.params.mode) ? s.params.mode : pref.map);
const enc = () => (['year', 'mc', 'dc', 'zona'].includes(s.params.color) ? s.params.color : 'mc');
const base = () => s.params.base || 'atlas';
const groups = { year: years, mc: [0, 1, 2, 3, 4, 5], dc: [0, 1, 2], zona: zones };
const bins = (k) => groups[k];
const accents = ['#127d72', '#bc582d', '#5655b2'];
export const color = (e, k = enc()) => (k === 'mc' ? palette : accents)[bins(k).indexOf(e[k])];
function swatches(k) {
  return bins(k)
    .map(
      (v, i) =>
        `<button data-key="${k}" data-code="${v}" class="${s.filters.hidden?.key === k && s.filters.hidden.values.includes(String(v)) ? 'off' : ''}"><i style="background:${color({ [k]: v }, k)}"></i>${label(k, v)}</button>`,
    )
    .join('');
}
const tools = () => ({
  rect: [t('Persegi panjang', 'Rectangle'), 'Square'],
  polygon: [t('Poligon', 'Polygon'), 'Pentagon'],
  circle: [t('Radius', 'Radius'), 'Circle'],
  measure: [t('Ukur jarak', 'Measure distance'), 'Ruler'],
  viewport: [t('Area terlihat', 'Visible area'), 'Scan'],
  edit: [t('Sunting area', 'Edit area'), 'Pencil'],
  clear: [t('Hapus area', 'Clear area'), 'Trash2'],
});
export function mapPage() {
  const m = mode(),
    three = ['globe', 'depth'].includes(m),
    area = s.filters.area;
  return frame(`<div class="map-box" id="mapbox"><div class="map-tabs">${Object.entries(modes())
    .map(([k, v]) => btn('mode:' + k, v, '', m === k ? 'active' : ''))
    .join('')}</div>
<div class="map-field">
<canvas id="map" tabindex="0" aria-label="${t('Peta gempa', 'Earthquake map')}"></canvas><div class="tooltip" hidden></div>
<div class="map-tools">
${btn('search', t('Cari', 'Search'), 'Search', 'only')}${btn('zoomIn', 'Zoom +', 'Plus', 'only')}${btn('zoomOut', 'Zoom −', 'Minus', 'only')}${btn('center', t('Kembali ke Indonesia', 'Reset camera'), 'Compass', 'only')}${btn('fullmap', t('Layar penuh', 'Fullscreen'), 'Maximize', 'only')}${btn('mapPNG', 'PNG', 'Camera', 'only')}
</div>
<div class="map-right">${btn('layers', t('Lapisan', 'Layers'), 'Layers', 'only')}${btn('eventList', t('Daftar gempa', 'Event list'), 'List', 'only')}
${
  !three && m !== 'split'
    ? Object.entries(tools())
        .filter(([k]) => area || !['edit', 'clear'].includes(k))
        .map(([k, [title, ico]]) => btn('tool:' + k, title, ico, 'only'))
        .join('')
    : ''
}</div>
<div class="map-status" hidden></div>
<div class="map-credit"><span id="cursor"></span> · USGS / Natural Earth</div>
${m === 'split' ? `<div class="split-controls">${['a', 'b'].map((k, i) => `<select aria-label="${k}" id="split${k}">${options(Object.fromEntries(years.map((y) => [y, y])), s.params[k] || 2024 + i)}</select>`).join('')}</div><input type="range" class="divider" aria-label="Split" min="5" max="95" value="50">` : ''}
</div>
<div class="map-bottom">${m === 'heat' ? `<small>${t('Kepadatan relatif layar · rendah', 'Screen density · low')} <i class="heat"></i> ${t('tinggi', 'high')}</small>` : `<div class="swatches">${swatches(m === 'depth' ? 'dc' : enc())}</div>`}
${three ? `<div class="row">${check('orbit', t('Putar', 'Rotate'))}${m === 'depth' ? check('guides', t('Garis', 'Guides'), true) + dropdown('factor', t('Skala vertikal', 'Vertical scale'), { 1: '1×', 2: '2×', 4: '4×', 8: '8×' }, 2) + check('section', t('Irisan lintang', 'Latitude slice')) + input('latitude', '°', -4, 'range', 'min="-11" max="6" step=".5" disabled') + '<small id="sliceText"></small>' : ''}</div>` : ''}
${area ? btn('spatial', t('Statistik area', 'Area statistics'), 'ChartColumn', 'primary') : ''}</div>
${m === 'time' || three ? timeline() : ''}</div>${!s.rows.length && m !== 'split' ? empty() : ''}
<p class="hint">${m === 'split' ? t('Periode A dan B menggantikan filter waktu global.', 'A and B replace global time filters.') : m === 'depth' ? t('Hiposenter berada di bawah episentrum pada permukaan. Jarak vertikal dikalikan faktor skala yang ditampilkan.', 'Hypocenters lie below surface epicenters. Vertical distances use the displayed multiplier.') : t('Lingkaran lebih besar menunjukkan magnitudo lebih tinggi. Riak menandai pilihan, tanpa simulasi gelombang.', 'Larger circles indicate higher magnitudes. Ripples mark selection only.')}</p>`);
}
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const sorted = new WeakMap();
function byMagnitude(a) {
  if (!sorted.has(a))
    sorted.set(
      a,
      a.slice().sort((a, b) => a.mag - b.mag),
    );
  return sorted.get(a);
}
let terrain;
export function map2d(canvas, arr, config = {}) {
  const ctx = canvas.getContext('2d'),
    field = canvas.parentElement;
  let camera = config.cam || [118, -2, 1],
    w,
    h,
    k,
    current = arr,
    points = [],
    selected = config.selected,
    ratio,
    drawId,
    animation,
    dead = false,
    split = config.split,
    frac = 0.5;
  const tip = $('.tooltip', field);
  const to = ([x, y]) => [w / 2 + (x - camera[0]) * k, h / 2 - (y - camera[1]) * k],
    from = ([x, y]) => [camera[0] + (x - w / 2) / k, camera[1] - (y - h / 2) / k];
  const coord = (e) => {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };
  const paths = (s.landPaths ??= s.shapes.map(({ d }) => new Path2D(d)));
  const paintHeat = config.mode === 'heat' ? heatLayer() : null;
  const fills = paintHeat
    ? (s.heatFills ??= s.shapes.flatMap(({ d, batches = [d] }) =>
        batches.map((path) => new Path2D(path)),
      ))
    : paths;
  let heatRows, heatPoints, settleHeat;
  let heatMoving = false;
  if (!terrain) {
    terrain = new Image();
    terrain.src = 'assets/land.webp';
  }
  if (!terrain.complete) terrain.addEventListener('load', schedule, { once: true });
  const theme = config.base || 'atlas',
    dark = theme === 'dark' || (theme === 'atlas' && document.documentElement.dataset.theme === 'dark');
  const ink = dark ? '#ded9c9' : '#423d35',
    water = dark ? '#1c2828' : theme === 'light' ? '#f5f9fa' : '#f3efe4';
  function schedule() {
    if (!dead && drawId == null)
      drawId = requestAnimationFrame(() => {
        drawId = null;
        draw(heatMoving);
      });
  }
  function projectPath(list) {
    ctx.beginPath();
    list.forEach((p, i) => (i ? ctx.lineTo(...to(p)) : ctx.moveTo(...to(p))));
  }
  function baseMap() {
    ctx.fillStyle = water;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = dark ? '#384544' : '#dfdbce';
    ctx.lineWidth = 0.65;
    const interval = camera[2] > 8 ? 1 : k < 10 ? 10 : 5;
    ctx.fillStyle = ink;
    ctx.font = '10px Plex, monospace';
    ctx.textAlign = 'left';
    for (let x = 90; x < 150; x += interval) {
      const a = to([x, 0])[0];
      ctx.beginPath();
      ctx.moveTo(a, 0);
      ctx.lineTo(a, h);
      ctx.stroke();
      if (a > 50 && a < w - 42) ctx.fillText(x + '°E', a + 3, 16);
    }
    for (let y = -20; y <= 20; y += interval) {
      const b = to([0, y])[1];
      ctx.beginPath();
      ctx.moveTo(0, b);
      ctx.lineTo(w, b);
      ctx.stroke();
      if (b > 50 && b < h - 40)
        ctx.fillText(Math.abs(y) + '°' + (y === 0 ? '' : y > 0 ? 'N' : 'S'), 8, b - 4);
    }
    ctx.save();
    ctx.translate(...to([94, 8]));
    ctx.scale(k / 20, k / 20);
    ctx.lineWidth = (0.82 * 20) / k;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = dark ? '#b6c9ac' : '#796f5c';
    ctx.fillStyle = dark ? '#3d5142' : theme === 'light' ? '#d3e1db' : '#d9d6bc';
    for (const p of fills) ctx.fill(p, 'evenodd');
    if (terrain.naturalWidth && (theme === 'atlas' || theme === 'terrain')) {
      ctx.globalAlpha = theme === 'terrain' ? 1 : 0.5;
      ctx.drawImage(terrain, -80, -40, 1125, 500);
      ctx.globalAlpha = 1;
    }
    for (const p of paths) ctx.stroke(p);
    ctx.restore();
    if (config.labels !== false && k >= 13) {
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.font = '11px Plex, monospace';
      anchors.forEach((p, i) =>
        ctx.fillText(i === 1 ? t('Jawa', 'Java') : i === 4 ? 'Papua' : regions()[i], ...to(p)),
      );
    }
    const kmPerPixel = distance(from([w / 2, h / 2]), from([w / 2 + 1, h / 2]));
    const length =
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].filter((x) => x < kmPerPixel * w * 0.21).at(-1) ||
      1;
    ctx.textAlign = 'left';
    ctx.fillStyle = ink;
    ctx.fillText(length + ' km', 14, h - 23);
    ctx.fillRect(14, h - 19, length / kmPerPixel, 2);
  }
  function density(a, moving) {
    if (heatRows !== a) {
      heatRows = a;
      heatPoints = byMagnitude(a).map((e) => ({
        e,
        p: [0, 0],
        r: 0,
        size: Math.sqrt(8 + (e.mag - 4.5) ** 2 * 14),
      }));
    }
    const scale = clamp(k / 18, 0.48, 1);
    for (const pt of heatPoints) {
      const x = w / 2 + (pt.e.lon - camera[0]) * k,
        y = h / 2 - (pt.e.lat - camera[1]) * k;
      if (x <= -20 || y <= -20 || x >= w + 20 || y >= h + 20) continue;
      pt.p[0] = x;
      pt.p[1] = y;
      pt.r = pt.size * scale;
      points.push(pt);
    }
    paintHeat(ctx, points, w, h, moving, k, a);
  }
  function marks(a) {
    const cluster = config.mode === 'cluster',
      list = [];
    for (const e of cluster ? a : byMagnitude(a)) {
      const x = w / 2 + (e.lon - camera[0]) * k,
        y = h / 2 - (e.lat - camera[1]) * k;
      if (x > -20 && y > -20 && x < w + 20 && y < h + 20) list.push({ e, p: [x, y] });
    }
    let data = list;
    if (cluster) {
      const bins = new Map();
      for (const {
        e,
        p: [x, y],
      } of list) {
        const id = Math.floor(x / 44) + '-' + Math.floor(y / 44);
        if (!bins.has(id)) bins.set(id, []);
        bins.get(id).push(e);
      }
      data = [...bins.values()].map((a) => ({
        e: a[0],
        n: a.length,
        p: to(a.reduce((p, e) => [p[0] + e.lon / a.length, p[1] + e.lat / a.length], [0, 0])),
      }));
    }
    if (cluster) data.sort((a, b) => a.e.mag - b.e.mag);
    for (const pt of data) {
      const {
          e,
          p: [x, y],
          n,
        } = pt,
        r = (pt.r =
          n > 1
            ? 9 + Math.log(n) * 1.7
            : Math.sqrt(8 + (e.mag - 4.5) ** 2 * 14) *
              (config.preview ? 0.8 : 1) *
              Math.min(1, Math.max(0.48, k / 18)));
      points.push(pt);
      ctx.globalAlpha = selected && selected !== e.id ? 0.32 : 0.85;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = n > 1 ? '#994526' : color(e, config.color || 'mc');
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = '#fff7e6';
      ctx.stroke();
      if (n > 1) {
        ctx.fillStyle = 'white';
        ctx.font = '11px Plex';
        ctx.textAlign = 'center';
        ctx.fillText(n, x, y + 4);
      }
    }
    ctx.globalAlpha = 1;
  }
  let tool = '',
    vertices = [],
    radius = 50;
  function geometry(area) {
    if (!area) return;
    if (area.kind === 'circle') {
      // Spherical circle, using the same mean Earth radius as the distance filter.
      const [lon, lat] = area.center.map((d) => (d * Math.PI) / 180),
        angle = area.km / 6371.0088;
      projectPath(
        Array.from({ length: 181 }, (_, i) => {
          const bearing = (i * Math.PI) / 90;
          const y = Math.asin(
            Math.sin(lat) * Math.cos(angle) + Math.cos(lat) * Math.sin(angle) * Math.cos(bearing),
          );
          const x =
            lon +
            Math.atan2(
              Math.sin(bearing) * Math.sin(angle) * Math.cos(lat),
              Math.cos(angle) - Math.sin(lat) * Math.sin(y),
            );
          return [(x * 180) / Math.PI, (y * 180) / Math.PI];
        }),
      );
      ctx.closePath();
    } else if (area.kind === 'rect') {
      const [a, b, c, d] = bounds(area.points);
      ctx.beginPath();
      ctx.rect(...to([a, d]), (c - a) * k, (d - b) * k);
    } else {
      projectPath(area.points);
      ctx.closePath();
    }
    ctx.fillStyle = '#2f55d41b';
    ctx.strokeStyle = '#4164ce';
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();
  }
  let lastDraw = -Infinity;
  // Time the final full-size draw from the last motion frame. A delayed
  // animation callback must not consume the timer and skip the motion frame.
  function settle() {
    settleHeat = null;
    if (dead || drawId != null) return;
    const remaining = 90 - (performance.now() - lastDraw);
    if (remaining > 0) settleHeat = setTimeout(settle, Math.ceil(remaining));
    else {
      heatMoving = false;
      schedule();
    }
  }
  function draw(moving = false) {
    if (dead || !w || !h) return;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    if (paintHeat) {
      lastDraw = performance.now();
      if (moving && settleHeat == null) settleHeat = setTimeout(settle, 90);
    }
    k = Math.min(w / 51, h / 21) * camera[2];
    points.length = 0;
    baseMap();
    if (split) {
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(i ? frac * w : 0, 0, w * (i ? 1 - frac : frac), h);
        ctx.clip();
        const start = points.length;
        marks(split[i]);
        points = points.filter(({ p }, j) => j < start || (i ? p[0] >= frac * w : p[0] < frac * w));
        ctx.restore();
      }
      ctx.fillStyle = ink;
      ctx.fillRect(frac * w, 0, 1.6, h);
    } else if (paintHeat) density(current, moving);
    else marks(current);
    const target = selected && points.find((p) => p.e.id === selected);
    if (target) {
      const [x, y] = target.p;
      ctx.strokeStyle = '#c9562c';
      ctx.lineWidth = 2;
      for (const r of [13, 21]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    geometry(config.area);
    if (vertices.length) {
      geometry({ kind: tool, points: vertices, center: vertices[0], km: radius });
      for (const p of vertices) {
        ctx.beginPath();
        ctx.arc(...to(p), 4, 0, Math.PI * 2);
        ctx.fillStyle = '#3855c5';
        ctx.fill();
      }
    }
  }
  const ro = new ResizeObserver(resize);
  function resize() {
    const width = canvas.clientWidth,
      height = canvas.clientHeight,
      dpr = Math.min(devicePixelRatio || 1, 2);
    if (w === width && h === height && ratio === dpr) return;
    w = width;
    h = height;
    ratio = dpr;
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    draw();
  }
  ro.observe(canvas);
  resize();
  function change(cam, done = true, continuous = false) {
    camera = [clamp(cam[0], 90, 146), clamp(cam[1], -16, 12), clamp(cam[2], 0.75, 120)];
    if (paintHeat) heatMoving = true;
    // Supersede a late callback when a fresh input can already be drawn.
    // Coalesce faster bursts into a single pending frame.
    if (paintHeat && performance.now() - lastDraw >= 12) {
      if (drawId != null) cancelAnimationFrame(drawId);
      drawId = null;
      draw(true);
    } else schedule();
    if (done)
      config.change?.(
        camera.map((v) => +v.toFixed(5)),
        continuous,
      );
  }
  function fly(x, y, z) {
    cancelAnimationFrame(animation);
    const start = performance.now(),
      origin = camera;
    function frame(time) {
      const p = reduced() ? 1 : Math.min(1, (time - start) / 750);
      change(
        [x, y, z].map((v, i) => origin[i] + (v - origin[i]) * (1 - (1 - p) ** 4)),
        p === 1,
      );
      if (p < 1) animation = requestAnimationFrame(frame);
    }
    animation = requestAnimationFrame(frame);
  }
  function zoom(f, p = [w / 2, h / 2], continuous = false) {
    // Several wheel events can arrive before k updates in the next draw.
    const scale = Math.min(w / 51, h / 21) * camera[2],
      origin = [camera[0] + (p[0] - w / 2) / scale, camera[1] - (p[1] - h / 2) / scale],
      z = clamp(camera[2] * f, 0.75, 120);
    change(
      [
        origin[0] + ((camera[0] - origin[0]) * camera[2]) / z,
        origin[1] + ((camera[1] - origin[1]) * camera[2]) / z,
        z,
      ],
      true,
      continuous,
    );
  }
  function hit(p) {
    let closest,
      dist = Infinity;
    for (const v of points) {
      const dx = p[0] - v.p[0],
        dy = p[1] - v.p[1],
        d = dx * dx + dy * dy;
      if (d < dist && d <= Math.max(49, v.r * v.r)) {
        dist = d;
        closest = v;
      }
    }
    return closest;
  }
  function status(html) {
    const el = $('.map-status', field);
    if (!el) return;
    el.hidden = !html;
    el.innerHTML = html;
  }
  function pick(xy) {
    if (tool === 'circle') {
      vertices = [xy];
      status(
        input(
          'km',
          t('Radius (km)', 'Radius (km)'),
          radius,
          'number',
          'min=".1" max="6000" step="any"',
        ) + btn('finish', 'OK', 'Check', 'primary'),
      );
      $('[name=km]', field).oninput = (e) => {
        radius = +e.target.value;
        schedule();
      };
      $('[data-act=finish]', field).onclick = () => {
        if (radius >= 0.1 && radius <= 6000)
          filter({ area: { kind: 'circle', center: xy, km: radius } });
      };
    } else {
      vertices.push(xy);
      if (tool === 'measure' && vertices.length === 2) {
        status(
          num(distance(...vertices), 2) + ' km ' + btn('tool:cancel', t('Selesai', 'Done'), 'Check'),
        );
        tool = '';
      }
      if (tool === 'rect' && vertices.length === 2) filter({ area: { kind: 'rect', points: vertices } });
      if (tool === 'polygon') {
        status(
          `${vertices.length} · ` +
            btn('undoPoint', t('Urungkan', 'Undo'), 'Undo2', 'only') +
            btn(
              'finish',
              t('Selesai', 'Finish'),
              'Check',
              'soft',
              vertices.length < 3 ? 'disabled' : '',
            ),
        );
        $('[data-act=finish]', field).onclick = () =>
          filter({ area: { kind: 'polygon', points: vertices } });
        $('[data-act=undoPoint]', field).onclick = () => {
          vertices.pop();
          schedule();
          $('.map-status', field).firstChild.textContent = vertices.length + ' · ';
          $('[data-act=finish]', field).disabled = vertices.length < 3;
        };
      }
    }
    schedule();
  }
  function toolset(v) {
    if (v === 'clear') return filter({ area: undefined });
    if (v === 'viewport')
      return filter({ area: { kind: 'rect', points: [from([0, h]), from([w, 0])] } });
    tool = v === 'cancel' ? '' : v;
    vertices = [];
    status('');
    schedule();
    if (v === 'edit') {
      tool = '';
      const a = config.area;
      modal(
        t('Sunting geometri', 'Edit geometry'),
        `<form id="editGeo">${(a.points || [a.center]).map(([x, y], i) => `<div class="fields">${input('x' + i, 'Lon', x, 'number', 'required step="any" min="-180" max="180"')}${input('y' + i, 'Lat', y, 'number', 'required step="any" min="-90" max="90"')}</div>`).join('')}${a.km ? input('km', 'km', a.km, 'number', 'required min=".1" max="6000" step="any"') : ''}<button class="primary">OK</button></form>`,
      );
      $('#editGeo').onsubmit = (e) => {
        e.preventDefault();
        const fd = new FormData(e.target),
          p = (a.points || [a.center]).map((_, i) => [+fd.get('x' + i), +fd.get('y' + i)]);
        filter({
          area: a.km ? { kind: a.kind, center: p[0], km: +fd.get('km') } : { kind: a.kind, points: p },
        });
      };
      return;
    }
    if (tool)
      status(
        tools()[v][0] +
          ' · ' +
          t('Pilih titik pada peta', 'Select points on map') +
          btn('tool:cancel', t('Batal', 'Cancel'), 'X', 'only'),
      );
  }
  const active = new Map();
  let start,
    pinch,
    moved = false;
  canvas.onpointerdown = (e) => {
    cancelAnimationFrame(animation);
    canvas.setPointerCapture(e.pointerId);
    const p = coord(e);
    active.set(e.pointerId, p);
    start = [p, camera];
    moved = false;
    if (active.size === 2) {
      const [a, b] = active.values();
      pinch = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  };
  canvas.onpointermove = (e) => {
    const p = coord(e),
      [x, y] = from(p);
    if (config.main) $('#cursor').textContent = y.toFixed(3) + '°, ' + x.toFixed(3) + '°';
    if (active.has(e.pointerId) && start) {
      active.set(e.pointerId, p);
      if (active.size === 2) {
        const [a, b] = active.values(),
          dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        zoom(dist / (pinch || dist), undefined, true);
        pinch = dist;
        moved = true;
        return;
      }
      const [[u, v], [lon, lat, z]] = start;
      if (Math.hypot(p[0] - u, p[1] - v) > 4) moved = true;
      if (moved) change([lon - (p[0] - u) / k, lat + (p[1] - v) / k, z], !config.main);
      return;
    }
    const item = hit(p);
    canvas.style.cursor = tool ? 'crosshair' : item ? 'pointer' : 'grab';
    if (tip) {
      tip.hidden = !item || !!tool;
      if (item) {
        tip.style.left = clamp(p[0] + 12, 2, Math.max(2, w - 220)) + 'px';
        tip.style.top = Math.max(5, p[1] - 76) + 'px';
        tip.textContent =
          item.n > 1
            ? item.n + ' ' + t('gempa', 'events')
            : `M ${mag(item.e.mag)} · ${item.e.date} UTC · ${item.e.place}`;
      }
    }
  };
  canvas.onpointerleave = () => {
    if (tip) tip.hidden = true;
  };
  canvas.onpointercancel = () => {
    active.clear();
    start = null;
  };
  canvas.onpointerup = (e) => {
    active.delete(e.pointerId);
    if (!start) return;
    start = null;
    if (moved) {
      change(camera);
      return;
    }
    const p = coord(e),
      item = hit(p);
    if (tool) return pick(from(p));
    if (item?.n > 1) return fly(...from(item.p), camera[2] * 2);
    if (item) {
      selected = item.e.id;
      schedule();
      if (config.main) {
        s.params.event = selected;
        s.sync();
        fly(...item.e.xy, Math.max(camera[2], 4));
      }
      s.event(selected);
    } else if (config.preview) go('map');
  };
  canvas.onwheel = (e) => {
    if (config.preview && !e.ctrlKey) return;
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.002), coord(e), true);
  };
  canvas.onkeydown = (e) => {
    if (e.key === '+' || e.key === '-') zoom(e.key === '+' ? 1.4 : 0.7);
    else if (e.key === 'Escape') toolset('cancel');
    else if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      change([
        camera[0] + ((e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * 50) / k,
        camera[1] + ((e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0) * 50) / k,
        camera[2],
      ]);
    }
  };
  const api = {
    follow: (cam) => change(cam, false),
    records: () => (split ? [...new Set(split.flat())] : current),
    zoom,
    fly,
    toolset,
    reset: () => fly(118, -2, 1),
    set: (a, area) => {
      current = a;
      if (config.preview) {
        config.area = area;
        selected = undefined;
      }
      schedule();
    },
    divide: (v) => {
      frac = v;
      schedule();
    },
    capture: () => {
      draw();
      png(canvas, 'map');
    },
    destroy() {
      dead = true;
      clearTimeout(settleHeat);
      terrain.removeEventListener('load', schedule);
      cancelAnimationFrame(animation);
      cancelAnimationFrame(drawId);
      ro.disconnect();
    },
  };
  s.clean.push(api.destroy);
  return api;
}
function timeline() {
  return `<div class="timeline"><div class="row">${btn('play', t('Putar', 'Play'), 'Play', 'only soft')}${btn('restart', t('Ulang', 'Restart'), 'RotateCcw', 'only')}${btn('prevTime', t('Mundur', 'Back'), 'SkipBack', 'only')}${btn('nextTime', t('Maju', 'Next'), 'SkipForward', 'only')}${dropdown('interval', t('Interval', 'Interval'), { day: t('Hari', 'Day'), week: t('Minggu', 'Week'), month: t('Bulan', 'Month') }, 'month')}${dropdown('speed', t('Laju', 'Speed'), { 0.5: '.5×', 1: '1×', 2: '2×', 5: '5×', 10: '10×' }, 1)}${check('loop', t('Ulang', 'Loop'))}${check('cum', t('Kumulatif', 'Cumulative'), true)}${check('major', t('Sorot M ≥ 6', 'Follow M ≥ 6'))}</div><div class="hist"></div><input name="time" aria-label="Timeline" type="range" min="0"><output></output></div>`;
}
function play(api) {
  const box = $('.timeline'),
    get = (n) => $('[name=' + n + ']', box),
    range = get('time'),
    button = (k) => $('[data-act=' + k + ']', box);
  let spans, index, timer;
  function tick(i) {
    if (!spans.length) return;
    index = clamp(i, 0, spans.length - 1);
    range.value = index;
    const { start, end, lo, hi, top } = spans[index],
      cumulative = get('cum').checked,
      a = s.rows.slice(cumulative ? 0 : lo, hi),
      last = a.at(-1);
    api.set(a);
    if (top?.mag >= 6 && get('major').checked) api.fly(top.lon, top.lat, 5);
    $('output', box).textContent =
      `${get('cum').checked ? spans[0].start : start} → ${end} UTC · ${num(a.length)} ${t('kejadian', 'events')} · Max M ${mag(cumulative ? spans[index].peak : top?.mag)} ${last ? ' · ' + new Date(last.time).toISOString() + ' · ' + last.place : ''}`;
    $('.hist', box).style.setProperty('--filled', ((index + 1) / spans.length) * 100 + '%');
  }
  function setup() {
    spans = intervals(s.filters, get('interval').value);
    range.max = Math.max(0, spans.length - 1);
    // UTC rows and intervals are both chronological. Walk them once, even for daily playback.
    let cursor = 0,
      peak;
    const n = spans.map((span) => {
        span.lo = cursor;
        while (cursor < s.rows.length && s.rows[cursor].date <= span.end) cursor++;
        span.hi = cursor;
        span.top = ranked(s.rows.slice(span.lo, span.hi))[0];
        if (span.top && (peak == null || span.top.mag > peak)) peak = span.top.mag;
        span.peak = peak;
        return span.hi - span.lo;
      }),
      max = Math.max(...n, 1);
    $('.hist', box).innerHTML = n.map((v) => `<i style="height:${(v / max) * 100}%"></i>`).join('');
    tick(mode() === 'time' ? 0 : spans.length - 1);
  }
  function pause() {
    clearInterval(timer);
    timer = null;
    button('play').innerHTML = icon('Play');
    button('play').ariaLabel = t('Putar', 'Play');
  }
  function start() {
    if (index === spans.length - 1) tick(0);
    timer = setInterval(
      () => {
        if (index === spans.length - 1) {
          if (get('loop').checked) tick(0);
          else pause();
        } else tick(index + 1);
      },
      1100 / Number(get('speed').value),
    );
    button('play').innerHTML = icon('Pause');
    button('play').ariaLabel = t('Jeda', 'Pause');
  }
  button('play').onclick = () => (timer ? pause() : start());
  button('restart').onclick = () => tick(0);
  button('nextTime').onclick = () => tick(index + 1);
  button('prevTime').onclick = () => tick(index - 1);
  range.oninput = () => tick(+range.value);
  get('cum').onchange = () => tick(index);
  get('interval').onchange = setup;
  get('speed').onchange = () => {
    if (timer) {
      pause();
      start();
    }
  };
  setup();
  s.clean.push(pause);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) pause();
  });
}
export function spatial() {
  const a = s.rows,
    m = describe(a, 'mag');
  const d = modal(
    t('Analisis area', 'Spatial analysis'),
    `<div class="row">${btn('saveArea', t('Simpan area', 'Save area'), 'Save', 'soft')}${btn('goto:comparison', t('Bandingkan', 'Compare'), 'GitCompareArrows', 'soft')}${btn('scopeArea', t('Ekspor', 'Export'), 'Download', 'primary')}</div>${a.length ? `<h3>${num(a.length)} · Max M ${mag(m.max)}</h3><p>${t('Rerata M', 'Mean M')} ${num(m.mean, 2)} · Median M ${mag(m.median)} · ${t('Rerata', 'Mean')} ${num(describe(a, 'depth').mean, 2)} km</p>${insights(a)}${['magnitude', 'monthly', 'depth'].map((k) => `<div class="plot"><canvas data-key="${k}"></canvas></div>`).join('')}${listing(ranked(a).slice(0, 5))}` : empty()}`,
    'drawer',
  );
  const plots = $$('canvas', d).map((el) => mountChart(el, el.dataset.key, a, { passive: true }));
  s.cleanDialog = () => plots.forEach((p) => p?.destroy());
}
// Animate the live map on the compositor, without snapshotting the whole dashboard.
function enterMap(canvas, origin) {
  if (!origin || !canvas.animate || origin.bottom <= 0 || origin.top >= innerHeight) return;
  const dest = canvas.getBoundingClientRect();
  const scale = Math.min(origin.width / dest.width, origin.height / dest.height, 1);
  if (!scale) return;
  const dx = origin.left + origin.width / 2 - dest.left - dest.width / 2;
  const dy = origin.top + origin.height / 2 - dest.top - dest.height / 2;
  const motion = canvas.animate(
    [
      { transform: `translate(${dx}px,${dy}px) scale(${scale})`, opacity: 0.85 },
      { transform: 'none', opacity: 1 },
    ],
    { duration: 150, easing: 'cubic-bezier(.2,.8,.3,1)' },
  );
  const finish = () => {
    if (motion.playState === 'running') motion.finish();
  };
  for (const ev of ['pointerdown', 'wheel', 'keydown'])
    canvas.addEventListener(ev, finish, { capture: true, once: true, passive: true });
  const cleanup = () => {
    for (const ev of ['pointerdown', 'wheel', 'keydown']) canvas.removeEventListener(ev, finish, true);
  };
  motion.onfinish = motion.oncancel = cleanup;
  s.clean.push(() => {
    motion.cancel();
    cleanup();
  });
}
export async function mountMap(origin) {
  // Keep share/save parameters current during gestures. Batch history and disk writes.
  let syncTimer;
  function flushCamera() {
    clearTimeout(syncTimer);
    if (syncTimer != null) s.sync();
    syncTimer = null;
  }
  listen(window, 'pagehide', flushCamera);
  s.flushCamera = flushCamera;
  s.clean.push(() => {
    clearTimeout(syncTimer);
    s.flushCamera = null;
  });
  const m = mode(),
    canvas = $('#map'),
    box = $('#mapbox'),
    a = s.rows;
  const config = {
    mode: m,
    color: enc(),
    base: base(),
    cam: s.params.cam,
    selected: s.params.event,
    area: s.filters.area,
    main: true,
    viewpoint: s.params.viewpoint,
    view: (viewpoint) => {
      s.params.viewpoint = viewpoint;
      s.sync();
    },
    change: (cam, continuous) => {
      s.params.cam = cam;
      clearTimeout(syncTimer);
      if (continuous) syncTimer = setTimeout(flushCamera, 100);
      else {
        syncTimer = null;
        s.sync();
      }
    },
  };
  if (m === 'split') {
    const f = { ...s.filters };
    for (const k of ['years', 'start', 'end', 'ym', 'date', 'month', 'semester', 'quarter', 'hour'])
      delete f[k];
    config.split = ['a', 'b'].map((key) => {
      const el = $('#split' + key);
      el.onchange = () => {
        s.params[key] = el.value;
        s.sync();
        refresh();
      };
      return select(s.events, { ...f, years: [+el.value] });
    });
  }
  let api;
  if (['globe', 'depth'].includes(m)) {
    try {
      if (!window.WebGL2RenderingContext) throw Error('WebGL');
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) throw Error('WebGL');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      const { scene } = await import('./scene.js');
      if (!canvas.isConnected) return;
      api = await scene(canvas, a, config);
      if (!canvas.isConnected) {
        api?.destroy();
        return;
      }
      s.clean.push(api.destroy);
    } catch {
      if (!canvas.isConnected) return;
      go('map', s.filters, { ...s.params, mode: 'points' }, true);
      toast(t('WebGL tidak tersedia. Peta 2D aktif.', 'WebGL unavailable. Using 2D map.'));
      return;
    }
  } else api = map2d(canvas, a, config);
  enterMap(canvas, origin);
  const selected = s.events.find((e) => e.id === s.params.event);
  if (selected && !s.params.cam && !s.params.viewpoint) api.fly(...selected.xy, 6);
  for (const el of $$('[data-key]', box))
    el.onclick = () => {
      const { key, code } = el.dataset,
        prev = s.filters.hidden,
        values = new Set(prev?.key === key ? prev.values : []);
      values.has(code) ? values.delete(code) : values.add(code);
      filter({ hidden: values.size ? { key, values: [...values] } : undefined });
    };
  for (const el of $$('button[data-act]', box)) {
    const [k, v] = el.dataset.act.split(':');
    const actions = {
      mode: () =>
        go('map', s.filters, { ...s.params, mode: v, cam: undefined, viewpoint: undefined }, true),
      zoomIn: () => api.zoom(1.5),
      zoomOut: () => api.zoom(1 / 1.5),
      center: api.reset,
      mapPNG: api.capture,
      tool: () => api.toolset(v),
      fullmap: () => box.classList.toggle('fullscreen'),
      spatial,
      eventList: () => {
        const records = api.records?.() ?? a;
        modal(
          t('Kejadian', 'Events') + ' · ' + num(records.length),
          listing(records.slice().reverse()),
          'drawer',
        );
      },
      layers: () => {
        modal(
          t('Pengaturan peta', 'Map settings'),
          `<form id="layers">${dropdown('base', t('Peta dasar', 'Basemap'), { atlas: 'Atlas', light: t('Terang', 'Light'), dark: t('Gelap', 'Dark'), terrain: t('Medan', 'Terrain') }, base())}${m === 'depth' ? '' : dropdown('color', t('Warna titik', 'Point color'), { mc: t('Magnitudo', 'Magnitude'), dc: t('Kedalaman', 'Depth'), year: t('Tahun', 'Year'), zona: t('Zona', 'Zone') }, enc())}<button class="primary">OK</button></form>`,
        );
        $('#layers').onsubmit = (e) => {
          e.preventDefault();
          go('map', s.filters, { ...s.params, ...Object.fromEntries(new FormData(e.target)) }, true);
        };
      },
    };
    if (actions[k]) el.onclick = actions[k];
  }
  if ($('.timeline')) play(api);
  if ($('.divider')) $('.divider').oninput = (e) => api.divide(e.target.value / 100);
  listen(document, 'keydown', (e) => {
    if (e.key === 'Escape' && !$('dialog').open) box.classList.remove('fullscreen');
  });
}
