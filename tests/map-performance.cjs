// Real canvas draws in Edge, with a repeatable input stream and no external requests.
const fs = require('node:fs');
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const label = process.argv[2] || 'map-current';
if (!/^[a-z0-9-]+$/i.test(label)) throw Error('Invalid label');
const dir = 'tests/output/' + label;
const paced = process.argv.includes('--paced');
const mobileOnly = process.argv.includes('--mobile');
const directZoom = process.argv.includes('--direct-zoom');
const screenshots = !paced && !process.argv.includes('--no-screenshot');
const steps = Number(process.env.MAP_STEPS || 180);
if (!Number.isSafeInteger(steps) || steps < 60 || steps % 60)
  throw Error('Use a positive multiple of 60 steps');
const revision = process.env.MAP_BASELINE;
if (revision && !/^[a-f0-9]{7,40}$/i.test(revision)) throw Error('Expected a commit id');
function baselineFiles(id) {
  const { execFileSync } = require('node:child_process');
  const files = ['app.js', 'style.css', 'js/map.js', 'js/atlas.js', 'js/heat.js'];
  const present = execFileSync('git', ['ls-tree', '--name-only', '-r', id, '--', ...files], {
    encoding: 'utf8',
  })
    .trim()
    .split(/\r?\n/);
  return present.map((file) => [file, execFileSync('git', ['show', id + ':' + file])]);
}
const baseline = revision && baselineFiles(revision);
fs.mkdirSync(dir, { recursive: true });
function summary(a) {
  const values = a.slice().sort((a, b) => a - b);
  const p = (q) => +values[Math.ceil(q * values.length) - 1].toFixed(2);
  return {
    n: a.length,
    p50: p(0.5),
    p95: p(0.95),
    p99: p(0.99),
    max: p(1),
    overBudget: a.filter((n) => n > 1000 / 60).length,
  };
}
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
  const result = { browser: browser.version(), paced, screenshots, directZoom, revision, profiles: [] };
  const errors = [];
  try {
    for (const [width, height, dpr] of [
      [1440, 900, 1],
      [1920, 1080, 1],
      [390, 844, 2],
    ]) {
      if (mobileOnly && width !== 390) continue;
      const page = await browser.newPage({
        viewport: { width, height },
        deviceScaleFactor: dpr,
        serviceWorkers: 'block',
      });
      page.on('pageerror', (e) => errors.push(e.message));
      await page.route('https://cdn.jsdelivr.net/**', (route) =>
        route.fulfill({
          headers: { 'Access-Control-Allow-Origin': '*' },
          body: fs.readFileSync('vendor/chart.js'),
          contentType: 'text/javascript',
        }),
      );
      if (baseline)
        for (const [file, body] of baseline) {
          await page.route(base + file, (r) =>
            r.fulfill({ body, contentType: file.endsWith('.js') ? 'text/javascript' : 'text/css' }),
          );
        }
      await page.addInitScript(() => {
        window.frame = () => new Promise((res) => requestAnimationFrame(() => res(performance.now())));
      });
      const profile = { width, height, dpr };
      result.profiles.push(profile);
      if (directZoom) {
        await page.goto(base + '#/map?mode=heat', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('#map');
      } else {
        await page.goto(base + '#/overview', { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.map-preview canvas');
        await page.evaluate(() => document.fonts.ready.then(() => true));
        await page.waitForTimeout(650);
        profile.navigation = await page.evaluate(async () => {
          const { s } = await import('./js/core.js');
          const wait = (ms) => new Promise((res) => setTimeout(res, ms));
          const native = document.startViewTransition?.bind(document);
          let active;
          if (native) document.startViewTransition = (fn) => (active = native(fn));
          const rows = [];
          for (let i = 0; i < 6; i++) {
            if (i) {
              s.go('overview', {});
              await wait(i === 5 ? 80 : 540);
            }
            const fromPreview = i % 2 === 1;
            const button = document.querySelector(
              fromPreview ? '.preview [data-act="goto:map"]' : 'header nav a[href^="#/map"]',
            );
            if (fromPreview) button.scrollIntoView({ block: 'center', behavior: 'instant' });
            await frame();
            active = null;
            const start = performance.now();
            button.click();
            while (!document.querySelector('#map')?.onwheel && performance.now() - start < 2000)
              await frame();
            const dom = performance.now();
            if (active) await active.ready;
            await frame();
            const shown = await frame();
            const animations = document
              .getAnimations()
              .filter((a) => Number.isFinite(a.effect?.getComputedTiming().endTime));
            await Promise.allSettled([...animations.map((a) => a.finished), active?.finished]);
            const end = performance.now();
            const canvas = document.querySelector('#map');
            if (!canvas?.onwheel || canvas.width < 1) throw Error('Map not ready');
            rows.push({ fromPreview, dom: dom - start, shown: shown - start, finished: end - start });
          }
          return rows;
        });
        for (const key of ['dom', 'shown', 'finished'])
          console.log(width, key, summary(profile.navigation.map((r) => r[key])));
        await page.evaluate(async () => {
          const { s } = await import('./js/core.js');
          s.go('map', {}, { mode: 'heat' });
        });
      }
      await page.waitForTimeout(650);
      const map = page.locator('#map');
      await map.scrollIntoViewIfNeeded();
      const box = await map.boundingBox();
      const x = box.x + box.width / 2,
        y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.waitForTimeout(150);
      if (screenshots) await page.screenshot({ path: dir + '/' + width + '-heat.png' });
      await page.evaluate(() => {
        window.drawCount = 0;
        // The canvas heat overlay is the last layer in this unselected map.
        // Measure CPU submission separately from waiting for the next frame.
        const draw = CanvasRenderingContext2D.prototype.drawImage;
        CanvasRenderingContext2D.prototype.drawImage = function (...args) {
          const value = draw.apply(this, args);
          if (this.canvas.id === 'map' && args[0] instanceof HTMLCanvasElement)
            window.drawEnd = performance.now();
          return value;
        };
        const set = CanvasRenderingContext2D.prototype.setTransform;
        CanvasRenderingContext2D.prototype.setTransform = function (...args) {
          if (this.canvas.id === 'map') {
            drawCount++;
            window.drawStart = performance.now();
          }
          return set.apply(this, args);
        };
      });
      for (const kind of directZoom ? ['zoom'] : ['zoom', 'pan']) {
        if (kind === 'pan') await page.mouse.down();
        const data = await page.evaluate(
          async ({ kind, x, y, paced, steps }) => {
            const canvas = document.querySelector('#map');
            const start = drawCount;
            let prev = await frame();
            const gaps = [],
              stalls = [],
              startTime = prev;
            for (let i = 0; i < steps; i++) {
              // For the paced run, deliver at most one input per display frame.
              // Keep the real clock and the first frame, including any stalls.
              if (paced) while (prev < startTime + (i * 1000) / 60) prev = await frame();
              const a = (2 * Math.PI * (i + 1)) / 60;
              const e =
                kind === 'zoom'
                  ? new WheelEvent('wheel', {
                      clientX: x,
                      clientY: y,
                      deltaY: i % 60 < 30 ? -6 : 6,
                      cancelable: true,
                      bubbles: true,
                    })
                  : new PointerEvent('pointermove', {
                      clientX: x + 60 * Math.sin(a),
                      clientY: y + 32 * Math.cos(a),
                      pointerId: 1,
                      buttons: 1,
                      pointerType: 'mouse',
                      bubbles: true,
                    });
              canvas.dispatchEvent(e);
              const now = await frame();
              gaps.push(now - prev);
              if (now - prev > 1000 / 60) {
                const measured = window.drawStart >= prev && window.drawEnd >= window.drawStart;
                stalls.push({
                  i,
                  gap: now - prev,
                  beforeDraw: measured ? drawStart - prev : null,
                  draw: measured ? drawEnd - drawStart : null,
                  afterDraw: measured ? now - drawEnd : null,
                });
              }
              prev = now;
            }
            return { gaps, stalls, draws: drawCount - start, elapsed: prev - startTime };
          },
          { kind, x, y, paced, steps },
        );
        if (kind === 'pan') await page.mouse.up();
        profile[kind] = data;
        console.log(width, kind, summary(data.gaps), 'draws', data.draws, 'ms', data.elapsed.toFixed(2));
        assert.equal(data.draws, data.gaps.length);
        await page.waitForTimeout(320);
      }
      await page.mouse.move(1, 1);
      await page.waitForTimeout(150);
      if (screenshots) await page.screenshot({ path: dir + '/' + width + '-moved.png' });
      fs.writeFileSync(dir + '/map.json', JSON.stringify(result, null, 2));
      await page.close();
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
