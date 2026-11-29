const fs = require('fs');
const path = require('path');
const {chromium} = require('/Users/kriti/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const here = __dirname;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.BROWSER_BIN || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage({viewport: {width: 1500, height: 920}, deviceScaleFactor: 1});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('file://' + path.join(here, 'walkthrough.html'));
  await page.waitForFunction(() => window.JAIPUR_TILE_DRAFT_READY || window.JAIPUR_TILE_DRAFT_ERROR, null, {timeout: 90000});
  const tileError = await page.evaluate(() => window.JAIPUR_TILE_DRAFT_ERROR);
  if (tileError) throw new Error(tileError);
  await page.evaluate(() => window.JAIPUR.setNight(false));
  const ids = ['overview', 'living', 'living-reverse', 'kitchen', 'master', 'bedroom-2', 'lobby'];
  for (const id of ids) {
    const uri = await page.evaluate(id => JAIPUR.capture(id, 1800, 1200), id);
    fs.writeFileSync(path.join(here, id + '.png'), Buffer.from(uri.split(',')[1], 'base64'));
  }
  await page.evaluate(() => window.JAIPUR.setNight(true));
  const eveningUri = await page.evaluate(() => JAIPUR.capture('living', 1800, 1200));
  fs.writeFileSync(path.join(here, 'living-evening.png'), Buffer.from(eveningUri.split(',')[1], 'base64'));
  const audit = await page.evaluate(() => ({
    floorMaterial: [...new Set(JAIPUR.P.rooms.map(r => {
      const o = JAIPUR.building.getObjectByName(r.name + ' flooring');
      return o ? [r.id, o.material.name] : null;
    }).filter(Boolean).map(x => x.join(':')))],
    tileReady: window.JAIPUR_TILE_DRAFT_READY
  }));
  fs.writeFileSync(path.join(here, 'render-check.json'), JSON.stringify({errors, audit}, null, 2));
  console.log(JSON.stringify({images: [...ids, 'living-evening'], errors, audit}, null, 2));
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
