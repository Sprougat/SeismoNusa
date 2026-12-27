const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const root = process.env.BASE_URL || 'http://127.0.0.1:4173/';
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
  try {
    const context = await browser.newContext({ reducedMotion: 'reduce' });
    const p = await context.newPage();
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    // Force the same local Chart.js fallback both before and after going offline.
    await p.route('https://cdn.jsdelivr.net/**', (r) => r.abort('internetdisconnected'));
    await p.goto(root + '#/about', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.prose');
    await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await p.evaluate(async () => {
      const needed = [
        './index.html',
        './vendor/chart.js',
        './js/scene.js',
        './js/heat.js',
        './vendor/three.js',
        './data/world.json',
        './data/region-index.json',
        './js/region-worker.js',
        './assets/land.webp',
        './assets/images/4.webp',
        './vendor/LICENSES.txt',
      ];
      const deadline = performance.now() + 10000;
      while (performance.now() < deadline) {
        if (
          navigator.serviceWorker.controller &&
          (await Promise.all(needed.map((file) => caches.match(file)))).every((r) => r?.ok)
        )
          return;
        await new Promise((resolve) => setTimeout(resolve, 70));
      }
      throw Error('Offline cache did not finish');
    });
    await context.setOffline(true);
    assert.equal(await p.evaluate(async () => (await fetch('./')).status), 200);
    const navigation = await p.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(navigation.fromServiceWorker());
    await p.waitForSelector('.prose');
    await p.goto(root + '#/overview', { waitUntil: 'domcontentloaded' });
    await p.waitForFunction(() => Object.keys(window.Chart?.instances ?? {}).length === 5);
    assert.equal(await p.locator('.chips strong').innerText(), '2.106 kejadian');
    await p.goto(root + '#/', { waitUntil: 'domcontentloaded' });
    await p.locator('.pin.active').waitFor();
    await p.evaluate(async () => {
      for (const file of [
        'land.webp',
        'bathymetry.webp',
        ...Array.from({ length: 5 }, (_, n) => 'images/' + n + '.webp'),
      ]) {
        const img = new Image();
        img.src = './assets/' + file;
        await img.decode();
      }
      await import('./js/scene.js');
      if (!(await fetch('./data/world.json')).ok) throw Error('Missing globe geometry');
    });
    assert.deepEqual(errors, []);
    console.log('Offline reload, 5 charts, 5 regional photos, terrain and 3D assets OK');
  } finally {
    await browser.close();
  }
})();
