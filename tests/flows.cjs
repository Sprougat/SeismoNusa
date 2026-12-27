const { chromium } = require('playwright');
const assert = require('node:assert/strict'),
  fs = require('node:fs');
fs.mkdirSync('tests/output', { recursive: true });
const base = 'http://127.0.0.1:4173/#/';
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
  try {
    const page = await browser.newPage({
      reducedMotion: 'reduce',
      viewport: { width: 1440, height: 900 },
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const act = (k, root = '') =>
        page
          .locator(root + ' [data-act="' + k + '"]')
          .first()
          .click(),
      field = (n) => page.locator('#filters [name=' + n + ']').first();
    const open = async (r) => {
      await page.goto(base + r, { waitUntil: 'domcontentloaded' });
      await page.locator('main .' + r.split('?')[0]).waitFor();
    };
    await open('overview');
    const raw = JSON.parse(fs.readFileSync('data/earthquakes.geojson', 'utf8')).features;
    const sample = raw.find((f) => f.properties.mag > 6);
    const {
      id,
      properties: p,
      geometry: {
        coordinates: [x, y, d],
      },
    } = sample;
    const time = new Date(p.time),
      date = time.toISOString().slice(0, 10);
    await act('filter');
    await page.locator('#filters [value="' + time.getUTCFullYear() + '"][type=checkbox]').check();
    for (const [k, v] of Object.entries({
      month: time.getUTCMonth() + 1,
      quarter: Math.floor(time.getUTCMonth() / 3) + 1,
      semester: Math.floor(time.getUTCMonth() / 6) + 1,
      hour: time.getUTCHours(),
      mc: Math.min(5, Math.floor(2 * (p.mag - 4.5))),
      dc: d < 70 ? 0 : d < 300 ? 1 : 2,
      zona: p.zona,
      magType: p.magType,
    }))
      await field(k).selectOption(String(v));
    for (const [k, v] of Object.entries({
      start: date,
      end: date,
      minMag: p.mag,
      maxMag: p.mag,
      minDepth: d,
      maxDepth: d,
      query: p.place,
      id,
    }))
      await field(k).fill(String(v));
    await page.locator('#filters .primary').click();
    assert.equal(await page.locator('.chips strong').innerText(), '1 kejadian');
    await act('filter');
    await field('minMag').fill('10');
    await page.waitForTimeout(240);
    assert.equal(await page.locator('#filters .primary').isDisabled(), true);
    await act('close');
    await act('goto:reports', '.filterbar');
    const [file] = await Promise.all([page.waitForEvent('download'), act('file:geojson')]);
    assert.deepEqual(JSON.parse(fs.readFileSync(await file.path(), 'utf8')).features, [sample]);
    await act('reset');
    await page.locator('[name=scope]').selectOption('all');
    const [full] = await Promise.all([page.waitForEvent('download'), act('file:xlsx')]);
    const { unzipSync, strFromU8 } = require('fflate');
    assert.equal(
      strFromU8(unzipSync(fs.readFileSync(await full.path()))['xl/worksheets/sheet1.xml']).match(
        /<row /g,
      ).length,
      2107,
    );
    console.log('Filter bounds, one-record GeoJSON and complete XLSX OK');
    await open('map');
    await act('tool:viewport');
    assert.equal(await page.locator('.chips strong').innerText(), '2.106 kejadian');
    await act('tool:clear');
    for (const key of ['dc', 'year', 'zona', 'mc']) {
      await act('layers');
      await page.locator('[name=color]').selectOption(key);
      await page.locator('#layers button').click();
      await page.locator('.swatches button').first().click();
      assert.notEqual(await page.locator('.chips strong').innerText(), '2.106 kejadian');
      await page.locator('.swatches button').first().click();
      assert.equal(await page.locator('.chips strong').innerText(), '2.106 kejadian');
    }
    await act('zoomIn');
    const url = page.url();
    assert.match(url, /cam=/);
    await act('views', '.filterbar');
    await page.locator('#save button').click();
    await act('close');
    await act('zoomIn');
    await act('views', '.filterbar');
    await act('restore:0');
    assert.equal(page.url(), url);
    await open('analytics');
    const c = page.locator('canvas[data-chart=monthly]'),
      b = await c.boundingBox();
    await page.mouse.move(b.x + 80, b.y + 68);
    await page.mouse.down();
    await page.mouse.move(b.x + 260, b.y + 68, { steps: 4 });
    await page.mouse.up();
    assert.ok(await c.evaluate((c) => Chart.getChart(c).scales.x.max < 35));
    await page.locator('.chart-panel summary').first().click();
    await act('chartReset');
    const point = await c.evaluate((c) => {
      const box = Chart.getChart(c).legend.legendHitBoxes[0];
      return { x: box.left + 5, y: box.top + 4 };
    });
    await c.click({ position: point });
    await page.waitForTimeout(200);
    assert.ok(await c.evaluate((c) => !Chart.getChart(c).isDatasetVisible(0)));
    console.log('Map viewport, legend categories, saved camera, brush, reset and chart visibility OK');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.mouse.move(1, 1);
    await page.goto(base, { waitUntil: 'domcontentloaded' });
    await page.locator('.pin.active').waitFor();
    await page.waitForTimeout(2350);
    await page.screenshot({ path: 'tests/output/final-mobile.png' });
    await page.locator('.pin[data-region="2"]').click();
    const pic = await page.locator('article:not([inert]) .picture').boundingBox();
    await page.mouse.move(pic.x + pic.width * 0.8, pic.y + 90);
    await page.mouse.down();
    await page.mouse.move(pic.x + 35, pic.y + 90, { steps: 8 });
    await page.mouse.up();
    assert.equal(await page.locator('article:not([inert]) h2').innerText(), 'Sulawesi');
    await act('exploreRegion:3', 'dialog');
    assert.equal(await page.locator('.chips strong').innerText(), '412 kejadian');
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'tests/output/final-mobile-map.png' });
    console.log('Story drag and regional drill-down OK');
    const noGL = await browser.newPage();
    await noGL.addInitScript(() => {
      window.WebGL2RenderingContext = undefined;
    });
    await noGL.goto(base + 'map?mode=globe', { waitUntil: 'domcontentloaded' });
    await noGL.locator('[data-act="mode:points"].active').waitFor();
    console.log('WebGL fallback OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
