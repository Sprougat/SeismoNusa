// Check in-place updates against a fresh render, plus both the delayed CDN and worker paths.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const root = process.env.BASE_URL || 'http://127.0.0.1:4173/';
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
  try {
    const page = await browser.newPage({ serviceWorkers: 'block', reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.setDefaultTimeout(10000);
    let worker = false;
    page.on('worker', (w) => {
      if (w.url().endsWith('/js/region-worker.js')) worker = true;
    });
    await page.route('**/region-index.json', (r) => r.fulfill({ status: 404, body: '' }));
    let release;
    const hold = new Promise((resolve) => (release = resolve));
    await page.route('https://cdn.jsdelivr.net/**', async (r) => {
      await hold;
      await r.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        contentType: 'text/javascript',
        body: fs.readFileSync('vendor/chart.js'),
      });
    });
    await page.goto(root + '#/overview', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.kpis');
    assert.ok(worker);
    assert.equal(await page.locator('.chips strong').innerText(), '2.106 kejadian');

    const chartId = await page.evaluate(() => Object.values(Chart.instances)[0].id);
    await Promise.all([
      page.waitForEvent('requestfinished', (r) => r.url().includes('cdn.jsdelivr.net')),
      Promise.resolve(release()),
    ]);
    await page.waitForLoadState('load');
    assert.equal(await page.evaluate(() => Object.values(Chart.instances)[0].id), chartId);
    console.log('Worker and local Chart.js with slow CDN OK');
    const results = await page.evaluate(async () => {
      const { s, $, $$, filter } = await import('./js/core.js');
      const { tabs } = await import('./js/pages.js');
      const snapshot = () =>
        JSON.stringify({
          text: $('main').textContent,
          days: $$('.cal button').map((x) => x.title),
          charts: $$('main canvas[data-chart]').map((el) => {
            const c = Chart.getChart(el);
            return [
              el.dataset.chart,
              c.data.labels,
              c.data.datasets.map((ds) => [ds.label, ds.data]),
              c.scales.y?.min,
              c.scales.y?.max,
            ];
          }),
        });
      const results = [];
      for (const tab of ['overview', ...Object.keys(tabs())]) {
        s.go(tab === 'overview' ? 'overview' : 'analytics', {}, tab === 'overview' ? {} : { tab });
        const prev = Object.values(Chart.instances);
        for (const years of [[2023], [2024], [2025], undefined, [2024]]) filter({ years });
        const reused = prev.every((c) => c.canvas?.isConnected && Chart.getChart(c.canvas) === c);
        const after = snapshot();
        s.render(true);
        results.push({ tab, n: s.rows.length, reused, equal: after === snapshot() });
      }
      filter({ minMag: 10 });
      if (!$('.empty') || Object.keys(Chart.instances).length) throw Error('Expected empty state');
      $('[data-act=reset]').click();
      if (!$('.chart-panel') || s.rows.length !== 2106) throw Error('Reset failed');
      return results;
    });
    assert.ok(
      results.every((r) => r.n === 620 && r.reused && r.equal),
      JSON.stringify(results),
    );
    console.log(
      'All six dashboard views match a fresh render after rapid filters, empty state and reset OK',
    );
    await page.goto(root + '#/overview', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-act="year:2024"]').click();
    const widget = page.locator('[data-widget=monthly]');
    await widget.locator('[data-act=chartTable]').click();
    assert.equal(await page.locator('dialog tbody tr').count(), 12);
    assert.equal(await page.locator('dialog tbody td').first().innerText(), '2024-01');
    await page.locator('dialog [data-act=close]').click();
    const point = await widget.locator('canvas').evaluate((c) => {
      const { x, y } = Chart.getChart(c).getDatasetMeta(0).data[3];
      return { x, y };
    });
    await widget.locator('canvas').click({ position: point });
    await page.waitForURL(/ym=2024-04/);
    console.log('Chart detail table and drill-down use the updated period');
    await page.goto(root + '#/map?mode=time', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.hist i');
    await page.evaluate(async () => {
      const { s, $, num, mag } = await import('./js/core.js');
      const { intervals, describe } = await import('./js/model.js');
      for (const interval of ['day', 'week', 'month']) {
        const select = $('[name=interval]'),
          range = $('.timeline [name=time]');
        select.value = interval;
        select.onchange();
        const spans = intervals(s.filters, interval);
        for (const i of [0, 1, Math.floor(spans.length / 2), spans.length - 1]) {
          const { start, end } = spans[i];
          for (const cum of [true, false]) {
            $('[name=cum]').checked = cum;
            range.value = i;
            range.oninput();
            const rows = s.rows.filter((e) => e.date <= end && (cum || e.date >= start));
            const text = $('.timeline output').textContent;
            if (
              !text.includes(
                `UTC · ${num(rows.length)} kejadian · Max M ${mag(describe(rows, 'mag').max)}`,
              )
            )
              throw Error(text);
          }
        }
      }
    });
    await page.goto(root + '#/map?mode=heat', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#map');
    await page.evaluate(() => document.fonts.ready.then(() => true));
    await page.waitForTimeout(450);
    const restored = await page.evaluate(async () => {
      const canvas = document.querySelector('#map'),
        box = canvas.getBoundingClientRect();
      const before = canvas.toDataURL();
      for (const deltaY of [-12, 12]) {
        canvas.dispatchEvent(
          new WheelEvent('wheel', {
            clientX: box.x + box.width / 2,
            clientY: box.y + box.height / 2,
            deltaY,
            cancelable: true,
          }),
        );
        await new Promise((r) => requestAnimationFrame(r));
      }
      await new Promise((r) => setTimeout(r, 250));
      return before === canvas.toDataURL();
    });
    assert.ok(restored, 'Heatmap restores full resolution after motion');
    console.log('Full heatmap restored after zoom OK');
    assert.deepEqual(errors, []);
    console.log('Daily, weekly and monthly timeline with and without accumulation OK');
  } finally {
    await browser.close();
  }
})();
