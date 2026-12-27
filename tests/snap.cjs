const { chromium } = require('playwright');
const fs = require('node:fs');
fs.mkdirSync('tests/output', { recursive: true });
(async () => {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
    page.on('pageerror', (e) => console.log(e));
    page.on('console', (m) => {
      if (m.type() === 'error') console.log(m.text());
    });
    await page.addInitScript(() => localStorage.setItem('sn.intro', '1'));
    await page.goto('http://127.0.0.1:4173/#/', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.stage', { timeout: 10000 });
    for (const arg of process.argv.slice(2)) {
      const [route, w, h] = arg.split(':');
      if (w) await page.setViewportSize({ width: +w, height: +h });
      if (route === 'story') await page.locator('.ticks button').nth(2).click();
      else
        await page.goto('http://127.0.0.1:4173/#/' + (route === 'atlas' ? '' : route), {
          waitUntil: 'domcontentloaded',
        });
      await page.waitForTimeout(1450);
      console.log(
        arg,
        await page.evaluate(() => [
          document.body.scrollWidth,
          document.body.scrollHeight,
          document.title,
          window.Chart?.version,
        ]),
      );
      await page.screenshot({ path: 'tests/output/' + arg.replace(/[^A-Za-z0-9]/g, '_') + '.png' });
    }
  } finally {
    await browser.close();
  }
})();
