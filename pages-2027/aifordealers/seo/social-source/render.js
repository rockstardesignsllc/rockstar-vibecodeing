const { chromium } = require('playwright');
const fs = require('fs');
const logo = 'data:image/png;base64,' + fs.readFileSync(__dirname + '/logo0.png').toString('base64');
const logoW = 'data:image/png;base64,' + fs.readFileSync(__dirname + '/logo1.png').toString('base64');
const items = JSON.parse(fs.readFileSync(__dirname + '/items.json', 'utf8'));
const tpl = (i) => `<!doctype html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1200px;height:630px;overflow:hidden}
body{font-family:"Helvetica Neue",Arial,"Liberation Sans",sans-serif;color:#fff;position:relative;
background:radial-gradient(700px 420px at 760px 640px,rgba(150,0,15,.75) 0%,rgba(150,0,15,0) 70%),radial-gradient(420px 300px at 0 0,rgba(120,0,10,.7) 0%,rgba(120,0,10,0) 70%),#0b0b0d}
.mark{position:absolute;right:-40px;top:20px;width:440px;opacity:.22;filter:grayscale(1) brightness(2.2)}
.eye{position:absolute;left:72px;top:64px;font-size:21px;font-weight:700;letter-spacing:4px;color:#ff2a3a}
h1{position:absolute;left:72px;top:104px;width:1000px;font-size:${i.size||80}px;line-height:1.06;letter-spacing:-2.6px;font-weight:800}
h1 em{display:block;font-style:normal;color:#ff1f33}
.sub{position:absolute;left:72px;top:${i.subTop||306}px;width:640px;font-size:27px;line-height:1.42;color:#c9c9cf}
.rule{position:absolute;left:72px;right:72px;top:501px;height:1px;background:rgba(255,255,255,.16)}
.brand{position:absolute;left:72px;top:528px;display:flex;align-items:center;gap:14px}
.brand img{width:48px;height:46px}
.brand b{display:block;font-size:21px}
.brand span{display:block;font-size:15px;color:#b8b8bf;font-weight:700;margin-top:4px}
.pill{position:absolute;right:72px;top:528px;height:48px;padding:0 22px;border-radius:999px;background:#d70015;display:flex;align-items:center;font-size:19px;font-weight:700}
</style></head><body>
<img class="mark" src="${logo}">
<div class="eye">${i.eye}</div>
<h1>${i.h1}<em>${i.h2}</em></h1>
<p class="sub">${i.sub}</p>
<div class="rule"></div>
<div class="brand"><img src="${logoW}"><div><b>RockstarAI for Automotive</b><span>Communicate Better.</span></div></div>
<div class="pill">aifordealers.com/${i.slug}</div>
</body></html>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  for (const i of items) {
    await p.setContent(tpl(i));
    await p.screenshot({ path: __dirname + '/' + i.file, type: 'png' });
    console.log(i.file);
  }
  await b.close();
})();
