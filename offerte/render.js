const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + __dirname + '/offerte.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.pdf({ path: __dirname + '/Offerte-Overload-Studios.pdf', format: 'A4', printBackground: true, preferCSSPageSize: true });
  await p.setViewportSize({ width: 794, height: 1123 });
  await p.screenshot({ path: __dirname + '/../../../../tmp/claude-0/-home-user-reset/274015f5-2ce6-5fac-be23-59bbe4d6dbba/scratchpad/preview.png', fullPage: true });
  await b.close();
})();
