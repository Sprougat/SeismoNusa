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
  animate,
  periodTitle,
  reduced,
} from './js/core.js';
import { regionCodes } from './js/regions.js';
import { routes, routeIcons, defaults } from './js/config.js';
import { select, years, normalize, timing, calendar } from './js/model.js';
import { landing, geography, mountLanding, intro } from './js/atlas.js';
import { mountChart } from './js/charts.js';
import {
  updatePanels,
  overview,
  analytics,
  explorer,
  about,
  dataEvents,
  dashboardEvents,
} from './js/pages.js';
import {
  keys,
  filters,
  copy,
  event,
  views,
  settings,
  updatePrefs,
  help,
  tour,
  search,
} from './js/controls.js';
import { map2d, mapPage, mountMap } from './js/map.js';
import { comparison, mountComparison } from './js/compare.js';
import { reports, reportEvents } from './js/exports.js';
const renderers = {
  '': landing,
  overview,
  map: mapPage,
  analytics,
  comparison,
  data: explorer,
  reports,
  about,
};
const theme = () =>
  pref.theme === 'auto'
    ? matchMedia('(prefers-color-scheme:dark)').matches
      ? 'dark'
      : 'light'
    : pref.theme;
function appearance() {
  document.documentElement.lang = pref.lang;
  document.documentElement.dataset.theme = theme();
  document.documentElement.classList.toggle('reduce', reduced());
}
function url(r = s.route, f = s.filters, p = s.params) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...f, ...p }))
    if (v != null && v !== '') params.set(k, typeof v === 'object' ? JSON.stringify(v) : v);
  return '#/' + r + (params.size ? '?' + params : '');
}
function parse() {
  const [r, q] = location.hash.slice(2).split('?'),
    f = {},
    p = {};
  s.route = routes.includes(r) ? r : '';
  for (const [key, v] of new URLSearchParams(q)) {
    if (!v || v.length > 8192) continue;
    if (Object.hasOwn(keys(), key)) {
      if (['area', 'years', 'hidden'].includes(key)) {
        const val = JSON.parse(v);
        const pair = (x) => Array.isArray(x) && x.length === 2 && x.every(Number.isFinite);
        if (key === 'years' && Array.isArray(val) && val.length && val.every((y) => years.includes(y)))
          f[key] = val;
        if (
          key === 'hidden' &&
          ['mc', 'dc', 'zona', 'year'].includes(val.key) &&
          Array.isArray(val.values) &&
          val.values.every((x) => typeof x === 'string')
        )
          f[key] = val;
        if (
          key === 'area' &&
          ((val.kind === 'circle' && pair(val.center) && Number.isFinite(val.km) && val.km > 0) ||
            (['rect', 'polygon'].includes(val.kind) &&
              Array.isArray(val.points) &&
              val.points.length >= (val.kind === 'rect' ? 2 : 3) &&
              val.points.every(pair)))
        )
          f[key] = val;
      } else if (['id', 'query', 'zona', 'magType', 'start', 'end', 'ym', 'date'].includes(key))
        f[key] = v;
      else if (Number.isFinite(+v)) f[key] = +v;
    } else if (key === 'viewpoint') {
      const a = JSON.parse(v);
      if (Array.isArray(a) && a.length === 6 && a.every((x) => Number.isFinite(x) && Math.abs(x) < 100))
        p.viewpoint = a;
    } else if (key === 'cam') {
      const a = JSON.parse(v);
      if (Array.isArray(a) && a.length === 3 && a.every(Number.isFinite) && a[2] > 0) p.cam = a;
    } else if (
      /^(mode|event|base|tab|color|scope|compare|[ab]|[AB](month|year|quarter|semester|start|end|region|area))$/.test(
        key,
      ) &&
      /^[\w-]+$/.test(v)
    )
      p[key] = v;
  }
  s.filters = f;
  s.params = p;
}
s.url = url;
s.event = event;
s.sync = () => {
  const path = url();
  history.replaceState(null, '', path);
  save('session', path);
};
s.go = (r, f = s.filters, p = {}, keep = false) => {
  if (!routes.includes(r)) return;
  if (r === s.route && r === 'map' && s.params.cam && !p.cam && p.mode === s.params.mode && !p.event)
    p = { ...p, cam: s.params.cam };
  s.flushCamera?.();
  const next = url(r, f, p);
  const openingMap = s.route === 'overview' && r === 'map';
  const origin = openingMap && !reduced() ? $('.map-preview')?.getBoundingClientRect() : null;
  // Keep the same filtered rows and magnitude order when opening their full map.
  const rows = openingMap && f === s.filters ? s.rows : null;
  if (location.hash !== next) history.pushState(null, '', next);
  const same = keep && r === s.route && p.tab === s.params.tab && ['overview', 'analytics'].includes(r);
  parse();
  if (!same || !updateDashboard()) render(keep, rows, origin);
};
function header() {
  const home = !s.route;
  const nav = (r, text = pageName(r)) =>
    `<a href="${esc(url(r, s.filters))}" ${r === s.route ? 'aria-current="page"' : ''}>${text}</a>`;
  $('header').className = home ? 'home' : 'inside';
  $('header').innerHTML =
    `<a href="${esc(url('', s.filters))}" class="brand"><img src="assets/logo.svg" alt="">SeismoNusa</a>
<nav>${(home ? ['', 'overview', 'map', 'analytics', 'about'] : routes.slice(1)).map((r) => nav(r, home && r === 'map' ? t('Eksplorasi', 'Explore') : pageName(r))).join('')}</nav>
<div class="actions">
${home ? '' : btn('search', t('Cari', 'Search') + ' · Ctrl K', 'Search', 'only')}
${btn('lang', pref.lang.toUpperCase(), 'Globe', 'lang')}
${btn('theme', t('Ganti tema', 'Toggle theme'), theme() === 'dark' ? 'Sun' : 'Moon', 'only')}
${home ? `<a class="darkbtn" href="${esc(url('overview', s.filters))}">${t('Buka Dashboard', 'Open Dashboard')} ${icon('ArrowUpRight', 17)}</a>` : btn('settings', t('Pengaturan', 'Settings'), 'Settings', 'only')}
${btn('menu', 'Menu', 'Menu', 'only hamburger')}
</div>`;
  $('footer').innerHTML =
    `<div class="footline"><small>SeismoNusa · USGS / ${periodTitle()}</small><div class="actions">${btn('search', t('Cari', 'Search') + ' · Ctrl K', 'Search')}${btn('views', t('Tersimpan', 'Saved'), 'Bookmark')}${btn('settings', t('Pengaturan', 'Settings'), 'Settings')}${btn('help', t('Bantuan', 'Help'), 'CircleHelp')}</div></div>${
      !home
        ? `<div class="mobilebar">${routes
            .slice(1, 5)
            .map((r, i) =>
              btn('goto:' + r, pageName(r), routeIcons[i + 1], s.route === r ? 'active' : ''),
            )
            .join('')}${btn('menu', 'Menu', 'Menu')}</div>`
        : ''
    }`;
  $('.skip').textContent = t('Ke konten', 'Skip to content');
}
function menu() {
  modal(
    'Menu',
    `<div class="menu">${routes.map((r, i) => btn('goto:' + r, pageName(r), routeIcons[i])).join('')}<hr>${btn('search', t('Cari', 'Search'), 'Search')}${btn('views', t('Tersimpan', 'Saved'), 'Bookmark')}${btn('settings', t('Pengaturan', 'Settings'), 'Settings')}${btn('help', t('Bantuan', 'Help'), 'CircleHelp')}</div>`,
    'drawer',
  );
}
let preview;
function updateDashboard() {
  const plots = $$('main canvas[data-chart]').map((canvas) => window.Chart?.getChart(canvas));
  if (!plots.length || plots.some((c) => !c?.refreshSeries)) return false;
  const rows = select(s.events, s.filters);
  if (!rows.length) return false;
  close();
  s.rows = rows;
  header();
  updatePanels();
  preview?.set(rows, s.filters.area);
  for (const plot of plots) plot.refreshSeries(rows);
  save('session', url());
  return true;
}
function render(keep = false, rows = null, origin = null) {
  preview = null;
  close();
  for (const fn of s.clean.splice(0)) fn();
  appearance();
  s.rows = rows ?? select(s.events, s.filters);
  header();
  document.title = pageName(s.route) + ' · SeismoNusa';
  if (!keep) scrollTo(0, 0);
  $('main').innerHTML = renderers[s.route]();
  if (origin) $('.page.map').classList.add('from-overview');
  if (!keep) $('main').focus({ preventScroll: true });
  if (!s.route) mountLanding();
  else {
    for (const c of $$('canvas[data-chart]')) mountChart(c, c.dataset.chart, s.rows);
    switch (s.route) {
      case 'overview':
        if (s.rows.length) {
          preview = map2d($('.map-preview canvas'), s.rows, { preview: true, area: s.filters.area });
          dashboardEvents();
        }
        break;
      case 'analytics':
        break;
      case 'map':
        mountMap(origin);
        break;
      case 'comparison':
        mountComparison();
        break;
      case 'data':
        dataEvents();
        break;
      case 'reports':
        reportEvents();
        break;
    }
  }
  animate($('main'));
  save('session', url());
}
s.render = render;
function handle(act) {
  const [k, v] = act.split(':');
  const item = () => s.events.find((e) => e.id === v);
  const actions = {
    goto: () => go(v),
    lang: () => {
      pref.lang = t('en', 'id');
      updatePrefs();
    },
    theme: () => {
      pref.theme = theme() === 'dark' ? 'light' : 'dark';
      updatePrefs();
    },
    close,
    search,
    menu,
    settings,
    help,
    views,
    tour: () => tour(+v),
    resetPref: () => {
      Object.assign(pref, defaults);
      updatePrefs();
    },
    intro: () => {
      go('');
      intro();
    },
    year: () => {
      const f = { ...s.filters };
      for (const key of timing) delete f[key];
      if (+v) f.years = [+v];
      go(s.route || 'overview', f, { ...s.params, event: undefined }, true);
    },
    filter: filters,
    reset: () => {
      s.table.q = '';
      s.table.page = 0;
      go(s.route, {}, { ...s.params, event: undefined }, true);
    },
    clear: () => filter({ [v]: undefined }),
    day: () => filter({ date: v }),
    share: () => copy(new URL(url(), location.href).href),
    event: () => event(v),
    locate: () =>
      go('map', s.rows.includes(item()) ? s.filters : {}, {
        mode: 'points',
        event: v,
        cam: [...item().xy, 7],
      }),
    record: () => {
      s.table.q = '';
      s.table.page = 0;
      go('data', { id: v });
    },
    send: () => copy(new URL(url('map', {}, { mode: 'points', event: v }), location.href).href),
    coords: () => copy(item().lat + ', ' + item().lon),
    bookmark: () => {
      s.book = s.book.includes(v) ? s.book.filter((x) => x !== v) : [...s.book, v];
      save('book', s.book);
      if ($('dialog').open) event(v);
      else if (s.route === 'data') dataEvents();
      toast(t('Penanda diperbarui', 'Bookmarks updated'));
    },
    exploreRegion: () => go('map', { region: +v }, { mode: 'points' }),
    analyseRegion: () => go('analytics', { region: +v }, { tab: 'geo' }),
    analytics: () => go('analytics', s.filters, { tab: v }, s.route === 'analytics'),
    data: () => go('data'),
    exportSelected: () => go('reports', s.filters, { scope: 'selected' }),
    scopeArea: () => go('reports', s.filters, { scope: 'area' }),
    layout: () => {
      s.widgets = {};
      save('widgets', {});
      refresh();
    },
    resize: () => {
      s.widgets[v] = !s.widgets[v];
      save('widgets', s.widgets);
      refresh();
    },
    shift: () => {
      s.widgets.order = [v, ...s.widgets.order.filter((k) => k !== v)];
      save('widgets', s.widgets);
      refresh();
    },
    saveArea: () => {
      if (!s.areas.some((a) => JSON.stringify(a) === JSON.stringify(s.filters.area)))
        s.areas.push(s.filters.area);
      save('areas', s.areas);
      toast(t('Area tersimpan', 'Area saved') + ' · ' + s.areas.length);
    },
    restore: () => {
      close();
      history.pushState(null, '', s.saved[v].url);
      parse();
      render();
    },
    rename: () => {
      modal(
        t('Ubah nama', 'Rename'),
        `<form id="rename">${input('name', t('Nama', 'Name'), s.saved[v].name, 'text', 'required maxlength="60"')}<button class="primary">OK</button></form>`,
      );
      $('#rename').onsubmit = (e) => {
        e.preventDefault();
        s.saved[v].name = e.target.elements.name.value;
        save('saved', s.saved);
        views();
      };
    },
    delete: () => {
      modal(
        t('Hapus tampilan?', 'Delete view?'),
        btn('del:' + v, t('Hapus', 'Delete'), 'Trash2', 'primary') + btn('views', t('Batal', 'Cancel')),
      );
    },
    del: () => {
      s.saved.splice(+v, 1);
      save('saved', s.saved);
      views();
    },
    globe: () => go('map', s.filters, { mode: 'globe' }),
    strong: () => go('overview', { minMag: 6 }),
    compare23: () => go('comparison', s.filters, { Ayear: '2023', Byear: '2025' }),
  };
  if (Object.hasOwn(actions, k)) actions[k]();
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'),
    a = e.target.closest('a[href^="#"]');
  if (a && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
    if (a.classList.contains('skip')) $('main').focus();
    else go(a.hash.slice(2).split('?')[0]);
    return;
  }
  if (b) handle(b.dataset.act);
  for (const el of $$('details[open]'))
    if (!el.contains(e.target) && el.querySelector('.pop')) el.open = false;
});
document.addEventListener('keydown', (e) => {
  if (!s.events) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    if (!$('dialog').classList.contains('story') || !$('dialog').open) search();
  }
  if (e.key === 'Escape' && !$('dialog').open) {
    $('.expanded')?.classList.remove('expanded');
    $$('details[open]').forEach((el) => (el.open = false));
  }
});
$('dialog').addEventListener('close', () => {
  if (!$('dialog').open) {
    s.cleanDialog?.();
    s.cleanDialog = null;
  }
});
function loadRoute() {
  try {
    parse();
    render();
  } catch (err) {
    console.error(err);
    failure();
  }
}
function failure() {
  $('main').innerHTML =
    `<div class="empty"><h2>${t('Atlas gagal dimuat', 'Unable to load atlas')}</h2><p>${t('Buka melalui server HTTP dan periksa berkas lokal.', 'Open via HTTP and check the local files.')}</p>${btn('retry', t('Coba kembali', 'Retry'), 'RefreshCw', 'primary')}</div>`;
  $('[data-act=retry]').onclick = () => {
    history.replaceState(null, '', '#/');
    location.reload();
  };
}
async function loadChart() {
  if (window.Chart) return;
  const cdn = $('#chartcdn');
  if (!cdn.dataset.failed && navigator.onLine !== false)
    await new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        resolve();
      };
      const timer = setTimeout(done, 380);
      cdn.addEventListener('load', done, { once: true });
      cdn.addEventListener('error', done, { once: true });
    });
  if (window.Chart) return;
  await new Promise((resolve) => {
    const fallback = document.createElement('script');
    fallback.src = './vendor/chart.js';
    fallback.onload = fallback.onerror = resolve;
    document.head.append(fallback);
  });
  // A late CDN response must not replace the registry of already mounted charts.
  const active = window.Chart;
  if (active) cdn.addEventListener('load', () => (window.Chart = active), { once: true });
}
function warmOffline() {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.ready
    .then(() => {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const warm = () => navigator.serviceWorker.controller?.postMessage('warm');
          if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 700 });
          else setTimeout(warm, 80);
        }),
      );
    })
    .catch(() => {});
}
async function init() {
  appearance();
  const fetchFile = async (name) => {
    const r = await fetch('./data/' + name + '.geojson');
    if (!r.ok) throw Error(name);
    return r.json();
  };
  s.chartReady = loadChart().finally(() => {
    s.chartReady = null;
  });
  const [raw, geo, index] = await Promise.all([
    fetchFile('earthquakes'),
    fetchFile('regions'),
    fetch('./data/region-index.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);
  const codes = await regionCodes(raw, geo, index);
  Object.assign(s, normalize(raw, geo, codes), { geo, shapes: geography(geo) });
  if (!s.events.length) throw Error('GeoJSON');
  if (!location.hash) history.replaceState(null, '', read('session', '#/'));
  if (!['#/', '#/about', '#/data', '#/map'].includes(location.hash.split('?')[0])) await s.chartReady;
  loadRoute();
  warmOffline();
  window.addEventListener('hashchange', loadRoute);
  matchMedia('(prefers-color-scheme:dark)').onchange = () => {
    if (pref.theme === 'auto') refresh();
  };
}
init().catch((e) => {
  console.error(e);
  failure();
});
