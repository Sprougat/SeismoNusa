const fs = require('node:fs'),
  assert = require('node:assert/strict'),
  { chromium } = require('playwright');
const base = process.env.BASE_URL || 'http://127.0.0.1:4173/';
const dir = 'tests/output';
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({
    channel: process.env.CHANNEL || 'msedge',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  const errors = [],
    context = await browser.newContext({
      viewport: { width: 1440, height: 810 },
      acceptDownloads: true,
    });
  const p = await context.newPage();
  p.setDefaultTimeout(5500);
  p.on('pageerror', (e) => {
    console.log('ERROR', e);
    errors.push(e.message);
  });
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url() + ' ' + r.status());
  });
  p.on('console', (m) => {
    if (m.type() === 'error' && !m.location().url.includes('cdn.jsdelivr.net'))
      console.log('Console:', m.text().slice(0, 200));
  });
  if (!process.env.ONLINE)
    await p.route('https://cdn.jsdelivr.net/**', (r) =>
      r.fulfill({
        body: fs.readFileSync('vendor/chart.js'),
        headers: { 'Access-Control-Allow-Origin': '*' },
        contentType: 'text/javascript',
      }),
    );
  const loc = (v) => p.locator(v).first(),
    act = (k, root = '') => loc(root + ' [data-act="' + k + '"]').click(),
    name = (v) => loc('[name="' + v + '"]'),
    goto = async (r) => {
      await p.goto(base + '#/' + r, { waitUntil: 'domcontentloaded' });
      await loc('.' + (r.split('?')[0] || 'hero')).waitFor({ state: 'visible' });
    };
  const txt = (q) => loc(q).innerText(),
    wait = (n) => p.waitForTimeout(n);
  const snap = (name) => p.screenshot({ path: dir + '/' + name + '.png' });
  const dl = async (k, root) => {
    const [file] = await Promise.all([p.waitForEvent('download'), act(k, root)]);
    return fs.readFileSync(await file.path());
  };
  async function navigate(path) {
    await loc('header nav a[href^="#/' + path + '"]').click();
    await loc('.page.' + path).waitFor();
  }
  try {
    await goto('');
    await act('skipIntro');
    assert.equal(await p.evaluate(() => Chart.version), '4.4.9');
    for (let i = 0; i < 5; i++) {
      await p.locator('.ticks button').nth(i).hover();
      assert.equal(await loc('.pin.active').getAttribute('data-region'), String(i));
    }
    await loc('.pin.active').click();
    await wait(1100);
    await p.keyboard.press('ArrowLeft');
    await wait(200);
    assert.equal(await loc('article:not([inert]) h2').innerText(), 'Sulawesi');
    await act('prevStory');
    await act('nextStory');
    await p.keyboard.press('Escape');
    await wait(300);
    await act('theme', 'header');
    await act('lang', 'header');
    await wait(900);
    await snap('dark');
    assert.match(await txt('h1'), /Explore/);
    await act('lang', 'header');
    await act('theme', 'header');
    await navigate('overview');
    console.log('Intro, 5 regions, stories, keyboard, EN, dark mode OK');
    for (const [y, count] of [
      [2023, 799],
      [2024, 620],
      [2025, 687],
      [0, '2.106'],
    ]) {
      await act('year:' + y);
      assert.equal(await txt('.chips strong'), count + ' kejadian');
    }
    await act('filter');
    await name('month').selectOption('1');
    await name('years').check();
    await name('minMag').fill('5');
    await loc('#filters .primary').click();
    assert.ok(p.url().includes('month=1'));
    await act('clear:month');
    await act('reset');
    await act('resize:monthly');
    await act('shift:monthly');
    await act('layout');
    await act('views', '.filterbar');
    await loc('#save button').click();
    await act('rename:0');
    await name('name').fill('Saved A');
    await loc('#rename button').click();
    await act('restore:0');
    await act('views', '.filterbar');
    await act('delete:0');
    await act('del:0');
    await act('close');
    await navigate('analytics');
    await wait(800);
    await act('chartTable');
    assert.equal(await p.locator('dialog tbody tr').count(), 36);
    await act('close');
    await act('chartSize');
    await p.keyboard.press('Escape');
    await loc('.chart-panel summary').click();
    await act('chartSwitch');
    await loc('.chart-panel summary').click();
    assert.ok((await dl('chartPng')).length > 500);
    await wait(700);
    const pt = await loc('.chart-panel canvas').evaluate((c) => {
      let { x, y } = Chart.getChart(c).getDatasetMeta(0).data[24];
      return { x, y: y + 2 };
    });
    await loc('.chart-panel canvas').click({ position: pt });
    await wait(300);
    assert.match(p.url(), /ym=2025-01/);
    await act('reset');
    for (const tab of ['mag', 'depth', 'geo', 'stats', 'time']) {
      await act('analytics:' + tab);
      await wait(300);
      assert.ok(await p.locator('.plot canvas').count());
    }
    await act('day:2024-01-01');
    await act('reset');
    console.log(
      'Years, combined filters, layout, saved views, chart click, table, type, PNG, calendar, analytical tabs OK',
    );
    await navigate('map');
    await act('zoomIn');
    await act('zoomOut');
    await act('center');
    await wait(850);
    await act('fullmap');
    await p.keyboard.press('Escape');
    await act('layers');
    await name('base').selectOption('terrain');
    await name('color').selectOption('year');
    await loc('#layers button').click();
    await loc('.swatches button').click();
    assert.match(p.url(), /hidden/);
    await act('reset');
    for (const k of ['heat', 'cluster', 'split', 'time', 'globe', 'depth', 'points']) {
      await act('mode:' + k);
      await wait(['depth', 'globe'].includes(k) ? 1500 : 350);
      assert.equal(await loc('.map-tabs .active').getAttribute('data-act'), 'mode:' + k);
      if (k === 'split') await loc('#splita').selectOption('2023');
      if (k === 'time') {
        await name('interval').selectOption('week');
        await name('speed').selectOption('10');
        await act('play');
        await wait(540);
        await act('play');
        assert.ok(Number(await name('time').inputValue()) > 0);
        await act('prevTime');
        await act('nextTime');
        await act('restart');
        await name('loop').check();
        await name('cum').uncheck();
        await name('interval').selectOption('day');
      }
      if (k === 'depth') {
        await name('factor').selectOption('4');
        await name('guides').uncheck();
        await name('section').check();
        await name('latitude').press('ArrowUp');
        assert.match(await txt('#sliceText'), /±/);
        await name('section').uncheck();
        await name('orbit').check();
        await wait(350);
      }
      if (k === 'globe' || k === 'depth') {
        assert.ok(await loc('#map').evaluate((c) => !!c.getContext('webgl2')));
        await act('zoomIn');
        await act('center');
        await snap(k);
      }
    }
    assert.ok((await dl('mapPNG')).length > 500);
    console.log('Seven map modes, timeline playback, layers, legend, 3D zoom, map PNG OK');
    const map = loc('#map'),
      b = await map.boundingBox(),
      point = (x, y) => map.click({ position: { x: b.width * x, y: b.height * y } });
    await act('tool:measure');
    await point(0.3, 0.35);
    await point(0.58, 0.65);
    assert.match(await txt('.map-status'), /km/);
    await act('tool:cancel');
    await act('tool:rect');
    await point(0.24, 0.21);
    await point(0.77, 0.85);
    await act('spatial');
    await act('saveArea');
    await act('close');
    await act('tool:edit');
    await loc('#editGeo button').click();
    await act('tool:clear');
    await act('tool:polygon');
    await point(0.6, 0.25);
    await point(0.77, 0.72);
    await point(0.3, 0.6);
    await act('finish');
    await act('spatial');
    await act('saveArea');
    await act('close');
    await act('tool:clear');
    await act('tool:circle');
    await point(0.58, 0.51);
    await name('km').fill('500');
    await act('finish');
    await act('spatial');
    await act('scopeArea');
    assert.equal(await name('scope').inputValue(), 'area');
    await act('reset');
    await navigate('comparison');
    assert.match(await txt('.comparison .full h3'), /67/);
    for (const k of ['month', 'quarter', 'semester', 'custom', 'region', 'area', 'year']) {
      await name('compare').selectOption(k);
      await wait(200);
      assert.equal(await p.locator('.compare-panel').count(), 2);
    }
    await name('Ayear').selectOption('2023');
    await act('presentation');
    await wait(300);
    assert.ok(await loc('.map-pair').isVisible());
    await act('presentation');
    await navigate('data');
    await name('queryTable').fill('us7000rlks');
    await wait(500);
    assert.equal(await p.locator('tbody tr').count(), 1);
    await loc('tr[data-id]').press('Enter');
    await act('bookmark:us7000rlks', 'dialog');
    await act('close');
    await name('queryTable').fill('');
    await wait(350);
    await loc('[data-col=mag]').click();
    await loc('[data-col=depth]').click({ modifiers: ['Shift'] });
    await act('next');
    await act('prev');
    await name('limit').selectOption('10');
    await name('page').check();
    await act('exportSelected');
    assert.equal(await name('scope').inputValue(), 'selected');
    for (const format of ['geojson', 'json', 'csv', 'xlsx']) {
      const blob = await dl('file:' + format);
      if (format === 'geojson') assert.equal(JSON.parse(blob).features.length, 10);
      if (format === 'json') assert.equal(JSON.parse(blob).length, 10);
      if (format === 'csv') assert.equal(blob.toString().split('\r\n').length, 11);
      if (format === 'xlsx') assert.equal(blob.subarray(0, 2).toString(), 'PK');
    }
    await name('title').fill('SeismoNusa');
    await name('include').uncheck();
    await wait(300);
    assert.ok((await p.pdf({ format: 'A4', printBackground: true })).length > 3000);
    await navigate('about');
    await p.goBack();
    await loc('.reports').waitFor();
    await p.goForward();
    await loc('.about').waitFor();
    await p.keyboard.press('Control+k');
    await loc('dialog input').fill('us7000rlks');
    await p.keyboard.press('Enter');
    await act('locate:us7000rlks');
    await loc('#map').waitFor();
    await act('settings', 'header');
    await name('zone').selectOption('WITA');
    await name('motion').selectOption('off');
    await loc('#pref .primary').click();
    await act('help', 'footer');
    await act('tour:0');
    await act('tour:1');
    await act('close');
    await goto('overview?minMag=9');
    assert.ok(await loc('.empty').isVisible());
    await act('reset');
    console.log(
      'Spatial tools, comparisons, data table, bookmarks, 4 downloads, PDF in memory, history, search, settings, tour, empty state OK',
    );
    for (const [width, height] of [
      [1920, 1080],
      [1440, 900],
      [1440, 810],
      [1366, 768],
      [1024, 768],
      [768, 1024],
      [430, 932],
      [390, 844],
      [360, 800],
    ]) {
      await p.setViewportSize({ width, height });
      for (const r of ['', 'overview', 'analytics', 'comparison', 'map', 'data', 'reports', 'about']) {
        await goto(r);
        await wait(100);
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        if (overflow > 1) errors.push('Overflow ' + width + ' ' + r + ' ' + overflow);
      }
      console.log('Responsive', width, height);
    }
    const mobile = await browser.newContext({
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const touch = await mobile.newPage();
    await touch.goto(base + '#/', { waitUntil: 'domcontentloaded' });
    await touch.locator('.pin.active').tap();
    await touch.locator('[data-act=nextStory]').tap();
    await touch.locator('[data-act=backStory]').tap();
    await touch.locator('.textlink').tap();
    await touch.locator('[data-act="mode:cluster"]').tap();
    await touch.locator('[data-act="mode:heat"]').tap();
    const heat = touch.locator('#map');
    await heat.scrollIntoViewIfNeeded();
    const rect = await heat.boundingBox();
    const cx = rect.x + rect.width / 2,
      cy = rect.y + rect.height / 2;
    const session = await mobile.newCDPSession(touch);
    const gesture = (type, points) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })),
      });
    const camera = () => touch.evaluate(async () => (await import('./js/core.js')).s.params.cam);
    await gesture('touchStart', [
      [cx - 42, cy],
      [cx + 42, cy],
    ]);
    for (let d = 46; d <= 102; d += 4)
      await gesture('touchMove', [
        [cx - d, cy],
        [cx + d, cy],
      ]);
    await gesture('touchEnd', []);
    const zoomed = await camera();
    assert.ok(zoomed[2] > 2.3 && zoomed[2] < 2.5, 'Pinch should update the heatmap scale');
    await gesture('touchStart', [[cx, cy]]);
    for (let d = 4; d <= 48; d += 4) await gesture('touchMove', [[cx - d, cy + d]]);
    await gesture('touchEnd', []);
    const panned = await camera();
    assert.ok(
      panned[0] > zoomed[0] && panned[1] > zoomed[1] && panned[2] === zoomed[2],
      'Pan should preserve zoom',
    );
    console.log('Touch pinch and pan on heatmap OK');
    await mobile.close();
    // Intercept the actual data request, with no service worker or cached response.
    const blocked = await browser.newPage({ serviceWorkers: 'block' });
    await blocked.route('**/earthquakes.geojson', (r) => r.fulfill({ status: 404, body: 'missing' }));
    await blocked.goto(base, { waitUntil: 'domcontentloaded' });
    await blocked.locator('[data-act=retry]').waitFor();
    await blocked.unroute('**/earthquakes.geojson');
    await blocked.locator('[data-act=retry]').click();
    await blocked.locator('.hero').waitFor();
    console.log('Touch and retry OK');
    await p.setViewportSize({ width: 1440, height: 810 });
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await context.setOffline(true);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await loc('.prose').waitFor();
    await navigate('overview');
    assert.equal(await txt('.chips strong'), '2.106 kejadian');
    await context.setOffline(false);
    console.log('Offline reload OK');
    assert.deepEqual(errors, []);
  } catch (e) {
    console.error(p.url());
    await snap('failed');
    throw e;
  } finally {
    await browser.close();
  }
})();
