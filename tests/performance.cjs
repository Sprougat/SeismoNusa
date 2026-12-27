// Compare the same local HTTP server and browser, with a deterministic copy of the pinned CDN response.
const fs = require('node:fs');
const { chromium } = require('playwright');
const root = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const label = process.argv[2] || 'current';
if (!/^[a-z0-9-]+$/i.test(label)) throw Error('Invalid label');
const dir = 'tests/output/' + label;
fs.mkdirSync(dir, { recursive: true });
const output = {};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function record(name, data) {
  output[name] = data;
  console.log(name, JSON.stringify(data));
  fs.writeFileSync(dir + '/profile.json', JSON.stringify(output, null, 2));
}
async function setup(browser, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.on('pageerror', (err) => {
    console.error(err);
    process.exitCode = 1;
  });
  await page.route('https://cdn.jsdelivr.net/**', (r) =>
    r.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      contentType: 'text/javascript',
      body: fs.readFileSync('vendor/chart.js'),
    }),
  );
  await page.addInitScript(() => {
    const m = (window.measure = { long: [] });
    const now = () => Math.round(performance.now());
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) m.long.push(Math.round(e.duration));
    }).observe({ type: 'longtask', buffered: true });
    new MutationObserver(() => {
      if (!m.insert && document.querySelector('.intro-copy')) {
        m.insert = now();
        requestAnimationFrame(() => {
          m.raf = now();
          requestAnimationFrame(() => {
            m.frame = now();
            m.gap = m.frame - m.raf;
          });
        });
      }
      if (m.insert && !m.end && !document.querySelector('.opening')) m.end = now();
    }).observe(document, { subtree: true, childList: true });
    document.addEventListener('animationend', (e) => {
      if (e.target.matches('.intro-copy')) m.heading = now();
    });
  });
  return { page, context };
}
async function loading(browser) {
  for (let n = 1; n <= 3; n++) {
    const { context, page } = await setup(browser);
    const net = [];
    context.on('response', (r) => {
      if (!r.url().startsWith(root) || r.fromServiceWorker() || r.status() !== 200) return;
      const f = r.url().slice(root.length).split('#')[0].split('?')[0] || 'index.html';
      if (fs.existsSync(f)) net.push({ f, bytes: fs.statSync(f).size });
    });
    for (const cold of [true, false]) {
      net.length = 0;
      if (cold) await page.goto(root + '#/', { waitUntil: 'domcontentloaded' });
      else await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => window.measure?.end && window.measure.frame);
      await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await pause(cold ? 1800 : 900);
      const m = await page.evaluate(() => window.measure);
      record((cold ? 'cold' : 'warm') + n, {
        ...m,
        bytes: net.reduce((a, b) => a + b.bytes, 0),
        requests: net.length,
        duplicates: net.length - new Set(net.map((x) => x.f)).size,
      });
    }
    await context.close();
  }
  const repeats = [];
  for (let i = 0; i < 5; i++) {
    const { page, context } = await setup(browser, { serviceWorkers: 'block' });
    await page.addInitScript(() => localStorage.setItem('sn.intro', '1'));
    await page.goto(root + '#/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.measure?.frame);
    await pause(280);
    repeats.push(await page.evaluate(() => window.measure));
    await context.close();
  }
  record('withoutIntro', repeats);
}
async function interactions(browser) {
  const { page, context } = await setup(browser, { serviceWorkers: 'block' });
  await page.goto(root + '#/overview', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.kpis');
  await pause(950);
  for (const name of ['overview', 'analytics']) {
    const data = await page.evaluate(async (name) => {
      const { s } = await import('./js/core.js');
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      if (s.route !== name) {
        s.go(name, {});
        await wait(950);
      }
      const rows = [];
      for (const year of [2023, 2024, 2025, 0, 2024, 2025, 0]) {
        const prev = Object.values(Chart.instances);
        const start = performance.now();
        document.querySelector('[data-act="year:' + year + '"]').click();
        const dom = performance.now();
        const plots = Object.values(Chart.instances);
        const first = await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve(performance.now()))),
        );
        const end = await new Promise((resolve) => {
          function step() {
            if (performance.now() - start > 1600 || plots.every((c) => !Chart.animator.running(c)))
              resolve(performance.now());
            else requestAnimationFrame(step);
          }
          step();
        });
        rows.push({
          year,
          n: s.rows.length,
          charts: plots.length,
          reused: plots.filter((c) => prev.includes(c)).length,
          handler: Math.round(dom - start),
          frame: Math.round(first - start),
          settled: Math.round(end - start),
        });
        await wait(120);
      }
      return rows;
    }, name);
    record(name, data);
  }
  await page.evaluate(async () => {
    const { s } = await import('./js/core.js');
    s.go('data', {});
  });
  await pause(500);
  const queries = ['us7000rlks', 'Bali', 'Sulawesi', '', 'X-NoSuch-ID', '5.8'];
  const results = [];
  for (const q of queries)
    results.push(
      await page.evaluate(async (q) => {
        const field = document.querySelector('[name=queryTable]');
        return await new Promise((resolve) => {
          const start = performance.now(),
            mo = new MutationObserver(() => {
              mo.disconnect();
              resolve({
                q,
                ms: Math.round(performance.now() - start),
                count: document.querySelector('.pager span').textContent,
              });
            });
          mo.observe(document.querySelector('#records'), { childList: true });
          field.value = q;
          field.dispatchEvent(new Event('input'));
        });
      }, q),
    );
  record('search', results);
  for (const mode of ['points', 'cluster', 'heat', 'points', 'heat']) {
    const gaps = await page.evaluate(async (mode) => {
      const { s } = await import('./js/core.js');
      s.go('map', {}, { mode });
      await new Promise((r) => setTimeout(r, 550));
      const canvas = document.querySelector('#map'),
        box = canvas.getBoundingClientRect();
      const frame = () => new Promise((r) => requestAnimationFrame(() => r(performance.now())));
      const times = [];
      let prev = await frame();
      for (let i = 0; i < 25; i++) {
        canvas.dispatchEvent(
          new WheelEvent('wheel', {
            clientX: box.x + box.width * 0.5,
            clientY: box.y + box.height * 0.5,
            deltaY: i <= 12 ? -6 : 6,
            bubbles: true,
            cancelable: true,
          }),
        );
        const at = await frame();
        times.push(Math.round(at - prev));
        prev = at;
      }
      return times;
    }, mode);
    record(mode, [...(output[mode] || []), ...gaps]);
  }
  await context.close();
}
async function screenshots(browser) {
  const { page, context } = await setup(browser, { serviceWorkers: 'block', reducedMotion: 'reduce' });
  await page.goto(root + '#/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.pin.active');
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    for (const route of ['', 'overview', 'analytics', 'map', 'map?mode=heat']) {
      await page.goto(root + '#/' + route, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector(route ? '.page.' + route.split('?')[0] : '.pin.active');
      await page.evaluate(() => document.fonts.ready.then(() => true));
      await pause(650);
      await page.screenshot({
        path: dir + '/' + width + '-' + (route.replace('?mode=', '-') || 'atlas') + '.png',
      });
    }
  }
  await context.close();
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
  try {
    record('edge', browser.version());
    await loading(browser);
    await interactions(browser);
    await screenshots(browser);
  } finally {
    await browser.close();
  }
})();
