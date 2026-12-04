const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [jobsFile, outRoot, filter] = process.argv.slice(2);
  let jobs = JSON.parse(fs.readFileSync(jobsFile));
  if (filter) jobs = jobs.filter(j => j.out.includes(filter));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  for (const j of jobs) {
    await page.setViewportSize({ width: j.w, height: j.h });
    await page.goto('file://' + j.html);
    await page.waitForLoadState('load');
    await page.evaluate(() => document.fonts.ready);
    const out = path.join(outRoot, j.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    await page.screenshot({ path: out });
    const fit = await page.evaluate(() => window.__fit);
    if (fit && fit.s < 0.55) console.log('SMALL', j.out, JSON.stringify(fit));
  }
  await browser.close();
  console.log('done', jobs.length);
})();
