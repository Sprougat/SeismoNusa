const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: process.env.CHANNEL || 'msedge', headless: true });
  try {
    const context = await browser.newContext();
    const p = await context.newPage();
    p.on('pageerror', (e) => console.log('Error', e));
    p.on('requestfailed', (r) => console.log(r.url(), r.failure().errorText));
    p.on('response', (r) => {
      if (r.url().endsWith('/')) console.log('Root', r.fromServiceWorker());
    });
    await p.goto('http://127.0.0.1:4173/#/about', { waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.prose');
    console.log(
      await p.evaluate(async () => {
        await navigator.serviceWorker.ready;
        return {
          keys: await caches.keys(),
          files: (await (await caches.open((await caches.keys())[0])).keys())
            .map((r) => r.url)
            .slice(0, 5),
          controller: navigator.serviceWorker.controller?.scriptURL,
        };
      }),
    );
    await p.waitForTimeout(450);
    console.log(await p.evaluate(() => navigator.serviceWorker.controller?.scriptURL));
    await context.setOffline(true);
    console.log(
      'fetch',
      await p.evaluate(async () => {
        try {
          return (await fetch('./')).status;
        } catch (e) {
          return e.message;
        }
      }),
    );
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.waitForSelector('.prose', { timeout: 6000 });
    console.log('Offline OK');
  } finally {
    await browser.close();
  }
})();
