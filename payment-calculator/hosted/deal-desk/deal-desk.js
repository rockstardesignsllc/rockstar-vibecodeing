/* Rockstar Deal Desk v3.23 | dealer and quote pages | hosted engine
   Served from https://assets.rockstarinfo.com/deal-desk/ . Built by payment-calculator/build_hosted.py. Do not edit here. */
(function () {
  var root = document.getElementById('rsec');
  if (!root || root.dataset.rsddStarted) return;
  root.dataset.rsddStarted = '1';
  var BASE = 'https://assets.rockstarinfo.com/deal-desk';
  var client = (root.dataset.client || 'rockstar-master').replace(/[^a-z0-9-]/g, '');
  var mode = root.dataset.mode || 'builder';

  function fail(msg) {
    root.innerHTML = '<div style="font:15px/1.5 Arial,sans-serif;max-width:640px;margin:40px auto;padding:20px 24px;border:2px solid #d70015;border-radius:14px;color:#0b0b0d"><b>This page did not finish loading.</b><br>' + msg + '</div>';
  }

  if (!document.getElementById('rsdd-css-rsec')) {
    var st = document.createElement('style');
    st.id = 'rsdd-css-rsec';
    st.textContent = "@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');\n#rsec{--ink:#0b0b0d;--ink2:#1d1d1f;--paper:#f5f5f7;--steel:#6e6e73;--line:#e3e3e8;--acc:#d70015;\n  font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:var(--ink);max-width:1180px;margin:24px auto;padding:0 16px;-webkit-font-smoothing:antialiased;line-height:1.5}\n#rsec *{box-sizing:border-box}\n#rsec h1,#rsec h2,#rsec h3,#rsec p{margin:0}\n#rsec button,#rsec input,#rsec select{font:inherit}\n#rsec a{color:inherit}\n\n/* shared */\n#rsec .ec-kicker{font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--acc);margin-bottom:10px}\n#rsec .ec-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:2px solid transparent;border-radius:999px;padding:14px 24px;font-weight:700;font-size:15px;cursor:pointer;text-decoration:none;transition:transform .15s,filter .15s,background .15s,color .15s;white-space:nowrap}\n#rsec .ec-btn:hover{transform:translateY(-1px)}\n#rsec .ec-btn--acc{background:var(--acc);color:#fff;box-shadow:0 8px 22px rgba(0,0,0,.18)}\n#rsec .ec-btn--acc:hover{filter:brightness(.9)}\n#rsec .ec-btn--ghost{background:transparent;border-color:var(--ink);color:var(--ink)}\n#rsec .ec-btn--ghost:hover{background:var(--ink);color:#fff}\n#rsec .ec-btn--light{background:transparent;border-color:rgba(255,255,255,.6);color:#fff}\n#rsec .ec-btn--light:hover{background:#fff;color:var(--ink)}\n#rsec .ec-btn--block{width:100%}\n#rsec .ec-btn[hidden]{display:none}\n#rsec .ec-card{background:#fff;border-radius:22px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 12px 40px rgba(0,0,0,.07)}\n#rsec input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:6px;border-radius:6px;background:var(--line);outline:none;margin:14px 0 4px;cursor:pointer}\n#rsec input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:24px;height:24px;border-radius:50%;background:#fff;border:5px solid var(--acc);box-shadow:0 2px 8px rgba(0,0,0,.25)}\n#rsec input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:5px solid var(--acc)}\n#rsec .ec-fine{font-size:12px;color:var(--steel)}\n\n/* ---------- BUILDER ---------- */\n#rsec .ec-top{display:flex;align-items:center;gap:14px;background:var(--ink);color:#fff;padding:16px 22px;border-radius:22px 22px 0 0}\n#rsec .ec-top img{width:38px;height:auto}\n#rsec .ec-top b{font-size:17px;letter-spacing:-.01em}\n#rsec .ec-top span{margin-left:auto;font-size:11px;font-weight:700;letter-spacing:.14em;color:#a1a1a6;text-transform:uppercase}\n#rsec .ec-toplink{margin-left:14px;padding:7px 14px;border:1.5px solid rgba(255,255,255,.5);border-radius:999px;color:#fff;font-size:13px;font-weight:700;text-decoration:none;white-space:nowrap}\n#rsec .ec-toplink:hover{background:#fff;color:var(--ink)}\n#rsec .ec-toplink+.ec-toplink{margin-left:0}\n#rsec .ec-shell{background:var(--paper);border-radius:0 0 22px 22px;padding:34px 28px}\n#rsec .ec-intro{max-width:720px;margin-bottom:28px}\n#rsec .ec-intro h1{font-size:40px;line-height:1.08;font-weight:900;letter-spacing:-.04em;margin-bottom:12px}\n#rsec .ec-intro p{color:var(--steel);font-size:17px}\n#rsec .ec-builder{display:grid;grid-template-columns:minmax(0,1fr) 360px;gap:24px;align-items:start}\n#rsec .ec-form{padding:30px}\n#rsec .ec-sec{padding:26px 0;border-top:1px solid var(--line)}\n#rsec .ec-sec:first-child{padding-top:0;border-top:0}\n#rsec .ec-sec h3{font-size:18px;font-weight:800;letter-spacing:-.01em;margin-bottom:4px}\n#rsec .ec-sec>p{font-size:14px;color:var(--steel);margin-bottom:16px}\n#rsec .ec-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}\n#rsec .ec-grid--5{grid-template-columns:repeat(5,minmax(0,1fr))}\n#rsec .ec-grid--5 .ec-field{display:flex;flex-direction:column;gap:6px}\n#rsec .ec-grid--5 .ec-field input{margin-top:auto}\n#rsec .ec-field{display:block;font-size:12px;font-weight:700;color:var(--steel)}\n#rsec .ec-field input,#rsec .ec-field select{display:block;width:100%;margin-top:6px;border:1px solid var(--line);border-radius:12px;padding:12px 14px;font-size:15px;color:var(--ink);background:#fff;outline:none;transition:border-color .15s}\n#rsec .ec-field input:focus,#rsec .ec-field select:focus{border-color:var(--acc)}\n#rsec .ec-field input[type=color]{height:46px;padding:4px;cursor:pointer}\n#rsec .ec-field input.ec-bad{border-color:#d70015}\n#rsec .ec-taxauto{margin-top:8px;font-size:13px;line-height:1.5;color:var(--ink);background:var(--paper);border-radius:12px;padding:10px 12px}\n#rsec .ec-taxauto .ec-textbtn{margin-top:6px}\n#rsec .ec-field input.ec-ro{background:var(--paper)}\n#rsec .ec-offers{margin-top:14px}\n#rsec .ec-fo{border-top:1px solid var(--line);padding:10px 0}\n#rsec .ec-fo:first-of-type{border-top:0}\n#rsec .ec-fo.on b{color:var(--acc)}\n#rsec .ec-fo .ec-amt{float:right;font-weight:700}\n#rsec .ec-fo details{margin-top:4px;font-size:12px}\n#rsec .ec-fo summary{cursor:pointer;color:var(--acc)}\n#rsec .ec-fo .ec-textbtn{display:block;margin-top:6px}\n#rsec .ec-odo{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:end}\n#rsec .ec-warn{font-size:12px;font-weight:700;color:#d70015;margin-top:6px}\n#rsec .ec-lockedlogo{display:block;max-height:48px;max-width:100%;margin-bottom:6px}\n#rsec .ec-lockedval{margin-top:6px;border:1px dashed var(--line);border-radius:12px;padding:12px 14px;font-size:14px;color:var(--ink);background:var(--paper)}\n#rsec .ec-callout{margin-top:14px;padding:14px 16px;border-radius:14px;background:var(--paper);font-size:14px;font-weight:600}\n#rsec .ec-callout.pos{background:#eaf7ef;color:#1d6b3a}\n#rsec .ec-callout.neg{background:#fdecee;color:#a1000f}\n#rsec .ec-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}\n#rsec .ec-seg--2{grid-template-columns:repeat(2,1fr)}\n#rsec .ec-seg button{border:1px solid var(--line);background:#fff;border-radius:14px;padding:12px 10px;cursor:pointer;text-align:left}\n#rsec .ec-seg button b{display:block;font-size:14px}\n#rsec .ec-seg button small{display:block;font-size:12px;color:var(--steel);margin-top:2px}\n#rsec .ec-seg button.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset;background:#fff}\n#rsec .ec-chips{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-bottom:16px}\n#rsec .ec-chip{display:flex;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line);border-radius:12px;padding:11px 4px;font-size:14px;font-weight:700;cursor:pointer;background:#fff}\n#rsec .ec-chip:has(input:checked){border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}\n#rsec .ec-chip input{margin:0;accent-color:var(--acc)}\n#rsec .ec-saved{margin-left:8px;font-size:12px;font-weight:700;color:#1d6b3a}\n#rsec .ec-textbtn{background:none;border:0;padding:0;color:var(--acc);font-size:12px;font-weight:700;cursor:pointer;text-decoration:underline}\n#rsec .ec-side{position:sticky;top:20px;padding:26px;background:var(--ink);color:#fff}\n#rsec .ec-side .ec-kicker{color:#ff4d5e}\n#rsec .ec-side-pay{font-size:52px;font-weight:900;letter-spacing:-.05em;line-height:1}\n#rsec .ec-side-pay small{font-size:16px;color:#a1a1a6;font-weight:600;letter-spacing:0}\n#rsec .ec-side dl{display:grid;grid-template-columns:1fr auto;gap:10px 12px;margin:22px 0;font-size:14px;padding-top:18px;border-top:1px solid #2a2a2e}\n#rsec .ec-side dt{color:#a1a1a6}\n#rsec .ec-side dd{margin:0;font-weight:700;text-align:right}\n#rsec .ec-side .ec-btn{margin-top:10px}\n#rsec .ec-side .ec-fine{color:#86868b;margin-top:14px;text-align:center}\n\n/* ---------- CUSTOMER OFFER ---------- */\n#rsec .ec-offer{background:var(--paper);border-radius:22px;overflow:hidden}\n#rsec .ec-bar{display:flex;align-items:center;gap:14px;background:#fff;padding:16px 26px;border-bottom:1px solid var(--line)}\n#rsec .ec-bar img{height:66px;max-width:255px;object-fit:contain}\n#rsec .ec-mark{width:42px;height:42px;border-radius:12px;background:var(--acc);color:#fff;display:grid;place-items:center;font-weight:900;font-size:18px}\n#rsec .ec-bar b{font-size:17px}\n#rsec .ec-bar--dark{border-bottom-color:transparent;color:#fff}\n#rsec .ec-bar--dark span{color:#c7c7cc}\n#rsec .ec-bar span{margin-left:auto;font-size:11px;font-weight:700;letter-spacing:.14em;color:var(--steel);text-transform:uppercase;text-align:right}\n#rsec .ec-alert{margin:20px 26px 0;padding:14px 18px;border-radius:14px;background:#fdecee;color:#a1000f;font-size:14px;font-weight:600}\n#rsec .ec-hero{display:flex;justify-content:space-between;align-items:flex-end;gap:24px;padding:36px 26px 30px}\n#rsec .ec-hero h1{font-size:46px;line-height:1.04;font-weight:900;letter-spacing:-.045em}\n#rsec .ec-hero .ec-sub{margin-top:10px;color:var(--steel);font-size:15px}\n#rsec .ec-total{text-align:right;flex:none}\n#rsec .ec-total small{display:block;font-size:13px;color:var(--steel)}\n#rsec .ec-total strong{display:block;font-size:34px;font-weight:900;letter-spacing:-.03em;margin:2px 0}\n#rsec .ec-main{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:0;margin:0 26px;border-radius:26px;overflow:hidden;box-shadow:0 30px 70px rgba(0,0,0,.14)}\n#rsec .ec-paybox{background:var(--ink);color:#fff;padding:34px 30px;position:relative;overflow:hidden}\n#rsec .ec-paybox:before{content:'';position:absolute;right:-40%;bottom:-50%;width:120%;height:90%;background:radial-gradient(closest-side,var(--acc),transparent);opacity:.35;pointer-events:none}\n#rsec .ec-paybox>*{position:relative}\n#rsec .ec-paybox .ec-kicker{color:#fff;opacity:.7}\n#rsec .ec-big{font-size:64px;font-weight:900;letter-spacing:-.05em;line-height:1}\n#rsec .ec-big small{font-size:18px;color:#a1a1a6;font-weight:600;letter-spacing:0}\n#rsec .ec-paybox p{color:#a1a1a6;font-size:14px;margin-top:12px}\n#rsec .ec-paybox label{display:flex;justify-content:space-between;margin-top:22px;font-size:13px;font-weight:700;color:#d2d2d7}\n#rsec .ec-paybox input[type=range]{background:#2a2a2e}\n#rsec .ec-mini{display:grid;grid-template-columns:1fr auto;gap:8px 12px;margin:22px 0 6px;padding-top:18px;border-top:1px solid #2a2a2e;font-size:14px}\n#rsec .ec-mini span{color:#a1a1a6}\n#rsec .ec-mini b{text-align:right}\n#rsec .ec-paybox .ec-btn{margin-top:12px}\n#rsec .ec-paybox .ec-fine{color:#86868b;text-align:center;margin-top:10px}\n#rsec .ec-controls{background:#fff;padding:34px 30px}\n#rsec .ec-ctrl{padding-bottom:24px;margin-bottom:24px;border-bottom:1px solid var(--line)}\n#rsec .ec-ctrl:last-child{border:0;margin:0;padding:0}\n#rsec .ec-ctrl-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}\n#rsec .ec-ctrl-head span{font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--steel)}\n#rsec .ec-ctrl-head b{font-size:18px;font-weight:800}\n#rsec .ec-ctrl .ec-fine{margin-top:6px}\n#rsec .ec-terms{display:grid;grid-template-columns:repeat(auto-fit,minmax(60px,1fr));gap:8px;margin-top:14px}\n#rsec .ec-terms button{border:1px solid var(--line);background:#fff;border-radius:12px;padding:11px 4px;font-weight:700;font-size:14px;cursor:pointer;color:var(--ink)}\n#rsec .ec-terms button.on{background:var(--ink);border-color:var(--ink);color:#fff}\n#rsec .ec-tradebox{display:grid;grid-template-columns:1fr auto;gap:6px 12px;font-size:14px;margin-top:12px}\n#rsec .ec-tradebox span{color:var(--steel)}\n#rsec .ec-tradebox b{text-align:right}\n#rsec .ec-below{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr);gap:22px;margin:22px 26px 0}\n#rsec .ec-breakdown{padding:26px 28px}\n#rsec .ec-breakdown h3,#rsec .ec-rep h3{font-size:18px;font-weight:800;margin-bottom:12px}\n#rsec .ec-breakdown table{width:100%;border-collapse:collapse;font-size:15px}\n#rsec .ec-breakdown td{padding:10px 0;border-bottom:1px solid var(--line)}\n#rsec .ec-breakdown td:last-child{text-align:right;font-weight:700}\n#rsec .ec-breakdown tr.ec-strong td{font-weight:800}\n#rsec .ec-breakdown tr.ec-final td{border-bottom:0;font-size:20px;font-weight:900;color:var(--acc)}\n#rsec .ec-rep{padding:26px 28px}\n#rsec .ec-rep p{color:var(--steel);font-size:15px}\n#rsec .ec-rep .ec-btn{margin-top:14px}\n#rsec .ec-fallback{margin:22px 26px 0;padding:24px 28px;border:2px solid var(--acc)}\n#rsec .ec-fallback h3{font-size:18px;font-weight:800;margin-bottom:6px}\n#rsec .ec-fallback p{color:var(--steel);font-size:15px}\n#rsec .ec-fallback .ec-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:14px}\n#rsec .ec-disc{padding:24px 26px 0;font-size:12px;line-height:1.65;color:var(--steel)}\n#rsec .ec-disc strong{color:var(--ink)}\n#rsec .ec-powered{display:flex;align-items:center;justify-content:center;gap:8px;padding:22px 26px 26px;font-size:12px;color:var(--steel)}\n#rsec .ec-powered img{width:18px}\n#rsec .ec-desk .ec-big{font-size:84px}\n#rsec .ec-desk input[type=range]{height:10px}\n#rsec .ec-desk input[type=range]::-webkit-slider-thumb{width:34px;height:34px}\n#rsec .ec-desk .ec-terms button{padding:16px 4px;font-size:17px}\n#rsec .ec-empty{padding:60px 30px;text-align:center}\n#rsec .ec-empty h1{font-size:30px;font-weight:900;letter-spacing:-.03em;margin-bottom:10px}\n#rsec .ec-empty p{color:var(--steel)}\n\n#rsec .ec-check{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:800;color:var(--ink);cursor:pointer;margin-bottom:8px}\n#rsec .ec-check input{width:20px;height:20px;margin:0;accent-color:var(--acc)}\n#rsec .ec-money{display:inline-flex;align-items:center;gap:2px;font-size:18px;font-weight:800}\n#rsec .ec-numin{width:116px;border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:18px;font-weight:800;color:var(--ink);background:#fff;text-align:right;outline:none;-moz-appearance:textfield;appearance:textfield}\n#rsec .ec-numin:focus{border-color:var(--acc)}\n#rsec .ec-numin::-webkit-inner-spin-button,#rsec .ec-numin::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}\n#rsec .ec-lease{margin:22px 26px 0;padding:28px}\n#rsec .ec-lease-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap}\n#rsec .ec-lease-head h3{font-size:22px;font-weight:900;letter-spacing:-.02em}\n#rsec .ec-lease-head span{font-size:14px;font-weight:700;color:var(--steel)}\n#rsec .ec-lease .ec-ctrl{margin:18px 0 0;padding:0;border:0}\n#rsec .ec-lterms{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin-top:22px}\n#rsec .ec-lterm{display:block;width:100%;text-align:left;color:var(--ink);border:2px solid var(--line);border-radius:18px;padding:22px;background:var(--paper);cursor:pointer;transition:border-color .15s,box-shadow .15s}\n#rsec .ec-lterm:hover{border-color:var(--acc)}\n#rsec .ec-lterm.on{border-color:var(--acc);background:#fff;box-shadow:0 10px 24px rgba(0,0,0,.12)}\n#rsec .ec-lterm.on small{color:var(--acc)}\n#rsec .ec-lterm .ec-fine{display:block}\n#rsec .ec-lactions{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;margin-top:16px}\n#rsec .ec-lactions:empty{display:none}\n#rsec .ec-details{margin:22px 26px 0;padding:26px 28px}\n#rsec .ec-details h3{font-size:18px;font-weight:800;margin-bottom:4px}\n#rsec .ec-details-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:6px 28px}\n#rsec .ec-details h4{margin:14px 0 2px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--steel)}\n#rsec .ec-details table{width:100%;border-collapse:collapse;font-size:14px}\n#rsec .ec-details td{padding:7px 0;border-bottom:1px solid var(--line);vertical-align:top}\n#rsec .ec-details td:first-child{color:var(--steel);padding-right:12px}\n#rsec .ec-details td:last-child{text-align:right;font-weight:700;overflow-wrap:anywhere}\n#rsec .ec-footnote{text-align:center;margin-top:22px}\n#rsec .ec-codehelp{max-width:460px;margin:10px auto 0;text-align:center}\n#rsec .ec-linkbtn{background:none;border:0;padding:4px;color:var(--steel);font-size:13px;font-weight:700;text-decoration:underline;cursor:pointer}\n#rsec .ec-codeform{display:flex;gap:10px;align-items:flex-end;margin-top:10px;text-align:left}\n#rsec .ec-codeform[hidden]{display:none}\n#rsec .ec-codeform .ec-field{flex:1}\n#rsec .ec-codeform .ec-btn{padding:12px 18px}\n@media (max-width:520px){#rsec .ec-codeform{flex-direction:column;align-items:stretch}}\n#rsec .ec-namewarn{text-align:center;color:#ff4d5e;margin-top:12px}\n#rsec .ec-lterm small{display:block;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--steel)}\n#rsec .ec-lterm strong{display:block;font-size:40px;font-weight:900;letter-spacing:-.04em;line-height:1.1;margin:8px 0 2px}\n#rsec .ec-lterm strong em{font-style:normal;font-size:15px;font-weight:600;letter-spacing:0;color:var(--steel)}\n#rsec .ec-desk .ec-lterm strong{font-size:52px}\n#rsec .ec-grid--3{grid-template-columns:repeat(3,minmax(0,1fr))}\n#rsec .ec-grid--3 .ec-field{display:flex;flex-direction:column;gap:6px}\n#rsec .ec-grid--3 .ec-field input,#rsec .ec-grid--3 .ec-field select{margin-top:auto}\n#rsec .ec-gtab{width:100%;border-collapse:separate;border-spacing:6px;table-layout:fixed;margin-top:8px}\n#rsec .ec-gtab th{font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--steel);text-align:center;padding:2px}\n#rsec .ec-gtab tbody th{text-align:left;font-size:14px;letter-spacing:0;text-transform:none;color:var(--ink)}\n#rsec .ec-gtab td{padding:0;text-align:center}\n#rsec .ec-gtab td button{width:100%;border:1px solid var(--line);background:#fff;border-radius:12px;padding:14px 2px;font-weight:800;font-size:17px;color:var(--ink);cursor:pointer;transition:background .15s,color .15s,border-color .15s}\n#rsec .ec-gtab td button:hover{border-color:var(--acc)}\n#rsec .ec-gtab td.on button{background:var(--acc);border-color:var(--acc);color:#fff;box-shadow:0 8px 20px rgba(0,0,0,.18)}\n#rsec .ec-desk .ec-gtab td button{padding:22px 2px;font-size:22px}\n#rsec .ec-side .ec-gtab{margin:4px 0 0}\n#rsec .ec-side .ec-gtab th{color:#a1a1a6}\n#rsec .ec-side .ec-gtab tbody th{color:#fff;font-size:13px}\n#rsec .ec-side .ec-gtab td{background:#1d1d1f;border-radius:10px;padding:10px 2px;font-weight:800;font-size:15px}\n#rsec .ec-side .ec-gtab td.on{background:var(--acc)}\n\n@media(max-width:980px){\n  #rsec .ec-builder{grid-template-columns:1fr}\n  #rsec .ec-side{position:static}\n  #rsec .ec-main,#rsec .ec-below{grid-template-columns:1fr}\n  #rsec .ec-grid--5{grid-template-columns:repeat(3,minmax(0,1fr))}\n}\n@media(max-width:640px){\n  #rsec{padding:0 10px}\n  #rsec .ec-shell{padding:24px 16px}\n  #rsec .ec-form{padding:22px 18px}\n  #rsec .ec-intro h1{font-size:30px}\n  #rsec .ec-grid{grid-template-columns:1fr}\n  #rsec .ec-grid--5{grid-template-columns:repeat(2,minmax(0,1fr))}\n  #rsec .ec-seg{grid-template-columns:1fr}\n  #rsec .ec-chips{grid-template-columns:repeat(3,1fr)}\n  #rsec .ec-grid--3{grid-template-columns:repeat(3,minmax(0,1fr))}\n  #rsec .ec-gtab{border-spacing:4px}\n  #rsec .ec-gtab td button{font-size:15px;padding:12px 1px}\n  #rsec .ec-top span,#rsec .ec-bar span{display:none}\n  #rsec .ec-top{flex-wrap:wrap}\n  #rsec .ec-toplink{margin-left:auto}\n  #rsec .ec-toplink+.ec-toplink{margin-left:0}\n  #rsec .ec-hero{display:block;padding:28px 18px 24px}\n  #rsec .ec-hero h1{font-size:34px}\n  #rsec .ec-total{text-align:left;margin-top:18px}\n  #rsec .ec-main,#rsec .ec-below,#rsec .ec-fallback,#rsec .ec-lease,#rsec .ec-details{margin-left:12px;margin-right:12px}\n  #rsec .ec-alert{margin:16px 12px 0}\n  #rsec .ec-paybox,#rsec .ec-controls{padding:26px 20px}\n  #rsec .ec-big{font-size:52px}\n  #rsec .ec-breakdown,#rsec .ec-rep,#rsec .ec-fallback,#rsec .ec-lease,#rsec .ec-details{padding:22px 20px}\n  #rsec .ec-disc{padding:20px 14px 0}\n}\n";
    // Put the style next to the page element, not in <head>: HighLevel rewrites <head> and drops added tags.
    root.parentNode.insertBefore(st, root);
  }

  function start(cfg) {
    window.__RSDD = { cfg: cfg, mode: mode, client: client };
(() => {
  /* ================= DEALER SETTINGS (optional) =================
     Leave blank when Rockstar hosts the tool for many dealers.
     Fill in when a dealer pastes this on their own site. */
  const CONFIG = {
    dealerName:  '',   /* example: 'Smith Chevrolet' */
    dealerEmail: '',   /* where "Lock in this payment" emails go */
    dealerLogo:  '',   /* full URL to the dealer logo image */
    accentColor: '',   /* example: '#0055a5' (blank uses Rockstar red) */
    webhookUrl:  '',   /* GHL inbound webhook for quote alerts; blank adds a webhook field to the dealer page */
    calculatorType: 'standard',   /* 'standard' or 'subprime' (subprime: no lease, no credit score slider, hidden rate by default) */
    vertical: '',   /* 'powersports' (24 to 144 month terms, freight and setup lines, miles or hours, factory offers, no lease) or blank for auto */
    headerColor: '',   /* customer page header bar color, example: '#0a0b09' (blank is white); use the logo background color for dark logos */
    paymentLayout: '',   /* starting payment layout: 'adjustable' (blank) or 'grid' (3 terms by 3 down payments) */
    gridTerms: '',   /* starting grid terms in months, example: '48,60,72' (each one of 24, 36, 48, 60, 72, 84; powersports also 96 to 144) */
    gridDownPayments: '',   /* starting grid down payments in dollars, example: '1000,2000,3000' */
    fixedRate: '',   /* starting APR % for the Fixed and Hidden rate options, example: '14.99' */
    rateDisplay: '',   /* starting rate option: 'shown' (Fixed rate) or 'hidden' (Hidden rate); blank keeps the usual default */
    quoteStoreUrl: '',   /* Rockstar quote store endpoint (https://.../quotes); blank turns quote saving off */
    quotePagePath: '/quote',
    savedQuotesPath: '/saved-quotes',   /* the dealer's saved quotes page; the dealer page links to it while quote saving is on */
    introKicker: '',   /* small line above the dealer page headline; blank uses the default, 'none' hides it */
    introTitle: '',   /* dealer page headline; blank uses the default */
    introText: '',   /* line under the dealer page headline; blank uses the default */
    salespeople: ''   /* comma separated salesperson names, example: 'Mike Smith, Ana Lopez'; turns Salesperson name into a pick list and the pick is sent as salesperson so the CRM can assign the customer */
  };
  Object.assign(CONFIG, (window.__RSDD && window.__RSDD.cfg) || {});
  /* =============================================================== */

  const VERSION = '3.23';
  const root = document.getElementById('rsec');
  if (!root) return;
  root.dataset.version = VERSION;

  const LOGO = 'data:image/png;base64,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';
  const LOGO_WHITE = 'data:image/png;base64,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';
  const SUBPRIME = String(CONFIG.calculatorType || '').trim().toLowerCase() === 'subprime';
  const RATE_MODES = SUBPRIME ? ['f', 'h'] : ['t', 'f', 'h'];
  const POWERSPORTS = String(CONFIG.vertical || '').trim().toLowerCase() === 'powersports';
  const NO_LEASE = SUBPRIME || POWERSPORTS;
  const INTRO_KICKER = String(CONFIG.introKicker || '').trim();
  const INTRO_TITLE = String(CONFIG.introTitle || '').trim();
  const INTRO_TEXT = String(CONFIG.introText || '').trim();
  const SALESPEOPLE = [...new Set(String(CONFIG.salespeople || '').split(',').map(s => s.trim()).filter(Boolean))];
  const TERMS = POWERSPORTS ? [24, 36, 48, 60, 72, 84, 96, 108, 120, 132, 144] : [24, 36, 48, 60, 72, 84];
  /* placeholders and starting price for the kind of vehicle this desk sells */
  const EX = POWERSPORTS
    ? { mk: 'Polaris', md: 'RZR XP 1000', tr: 'Ultimate', mi: '350', tmk: 'Honda', tmd: 'Rancher', ttr: 'ES', tmi: '1200', pr: 18000 }
    : { mk: 'Ford', md: 'F-150', tr: 'XLT', mi: '12500', tmk: 'Chevrolet', tmd: 'Silverado', ttr: 'LT', tmi: '84000', pr: 30000 };
  const TIERS = [
    { min: 781, label: 'Excellent', range: '781+' },
    { min: 721, label: 'Very good', range: '721 to 780' },
    { min: 661, label: 'Good', range: '661 to 720' },
    { min: 601, label: 'Fair', range: '601 to 660' },
    { min: 0, label: 'Rebuilding', range: '600 and below' }
  ];
  const MIN_FINANCED = 250;
  const STORE = 'rsec-dealer-profile-v2';
  const SALT = 'rockstar-engagement-v2';
  /* payment layouts: 'a' adjustable sliders, 'g' multi-payment grid (rows are down payments, columns are terms) */
  const PAY_MODES = ['a', 'g'];
  const okTerm = t => TERMS.includes(t);
  const okDown = n => Number.isFinite(n) && n >= 0;
  /* exactly three values that all pass ok, from an array or a comma list, otherwise null */
  const listOf = (v, ok) => {
    const a = (Array.isArray(v) ? v : String(v ?? '').split(',')).map(s => String(s).trim() === '' ? NaN : Number(s));
    return a.length === 3 && a.every(ok) ? a : null;
  };
  const CFG_RATE = String(CONFIG.fixedRate || '').trim();
  const CFG_RM = { shown: 'f', hidden: 'h' }[String(CONFIG.rateDisplay || '').trim().toLowerCase()];
  const CFG_GRID = String(CONFIG.paymentLayout || '').trim().toLowerCase() === 'grid';
  const DEF = {
    dn: '', de: '', dl: '', ac: '', wh: '', sp: '', sc: '',
    fn: '', ln: '', em: '', ph: '', ad: '', ci: '', sa: '', zp: '',
    st: '', yr: '', mk: '', md: '', tr: '', vn: '', mi: '',
    ty: '', tmk: '', tmd: '', ttr: '', tvn: '', tmi: '',
    pr: EX.pr, tx: 0, fe: 0, fr: 0, su: 0, df: 0, dp: 1000, ta: 0, tb: 0, rb: 0, at: '1', nu: '', ou: 'mi', tou: 'mi',
    rm: CFG_RM || (SUBPRIME ? 'h' : CFG_GRID ? 'f' : 't'),
    ra: CFG_RATE !== '' && okDown(+CFG_RATE) ? +CFG_RATE : 7.49,
    rt: [5.49, 6.49, 8.99, 12.99, 17.99], cs: 720,
    ls: '', ld: 0, lm: '', l1: 36, p1: 0, l2: 39, p2: 0,
    tm: TERMS.slice(), t: 60, id: '', cd: '',
    pm: CFG_GRID ? 'g' : 'a',
    gt: listOf(CONFIG.gridTerms, okTerm) || [48, 60, 72],
    gd: listOf(CONFIG.gridDownPayments, okDown) || [1000, 2000, 3000]
  };
  const NUM = ['pr', 'tx', 'fe', 'fr', 'su', 'df', 'dp', 'ta', 'tb', 'rb', 'ra', 'cs', 't', 'ld', 'l1', 'p1', 'l2', 'p2'];
  const BLANK_WHEN_ZERO = ['rb', 'p1', 'p2'];
  const LEASE_KEYS = ['ls', 'ld', 'lm', 'l1', 'p1', 'l2', 'p2'];
  const LEASE_MAX_DOWN = 10000;
  const PROFILE = ['dn', 'de', 'dl', 'ac', 'wh', 'sp', 'sc', 'rm', 'rt', 'pm', 'gt', 'gd', 'at'];
  const CFG_KEY = { dn: 'dealerName', de: 'dealerEmail', dl: 'dealerLogo', ac: 'accentColor', wh: 'webhookUrl' };
  const cfg = k => (CFG_KEY[k] && String(CONFIG[CFG_KEY[k]] || '').trim()) || '';
  const isLocked = k => !!cfg(k);
  const path = () => '/' + String(CONFIG.quotePagePath || '/quote').replace(/^\/+|\/+$/g, '');
  const savedPath = () => '/' + String(CONFIG.savedQuotesPath || '/saved-quotes').replace(/^\/+|\/+$/g, '');

  /* ---------- helpers ---------- */
  const num = (v, d = 0) => (v !== '' && v !== null && v !== undefined && Number.isFinite(+v)) ? +v : d;
  const money = n => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
    .format(Math.max(0, Number.isFinite(n) ? n : 0));
  const pct = n => Number(n).toFixed(2) + '%';
  const esc = v => String(v ?? '').replace(/[&<>'"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
  const clone = o => JSON.parse(JSON.stringify(o));
  const closest = (t, list) => list.reduce((b, x) => Math.abs(x - t) < Math.abs(b - t) ? x : b, list[0]);
  const b64 = s => { let bin = ''; new TextEncoder().encode(s).forEach(b => { bin += String.fromCharCode(b); }); return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = s => { const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))); };
  const canon = o => JSON.stringify(Object.keys(o).sort().reduce((a, k) => { a[k] = o[k]; return a; }, {}));
  const fnv = (s, seed) => { let h = seed >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h.toString(16).padStart(8, '0'); };
  const sign = o => { const s = SALT + canon(o); return (fnv(s, 2166136261) + fnv(s, 3141592653)).slice(0, 12); };
  const newId = () => 'Q' + Date.now().toString(36).toUpperCase().slice(-5) + Math.floor(Math.random() * 1296).toString(36).toUpperCase().padStart(2, '0');
  const validColor = c => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(c || '').trim());
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) { return {}; } },
    set(o) { try { localStorage.setItem(STORE, JSON.stringify(o)); } catch (e) { /* storage unavailable */ } },
    clear() { try { localStorage.removeItem(STORE); } catch (e) { /* storage unavailable */ } }
  };

  function normalize(raw) {
    const o = clone(DEF);
    Object.keys(DEF).forEach(k => {
      const v = raw[k];
      if (v === undefined || v === null) return;
      if (NUM.includes(k)) o[k] = num(v, DEF[k]);
      else if (k === 'rt') { const a = (Array.isArray(v) ? v : String(v).split(',')).map(Number); if (a.length === 5 && a.every(Number.isFinite)) o.rt = a; }
      else if (k === 'tm') { const a = (Array.isArray(v) ? v : String(v).split(',')).map(Number); const al = TERMS.filter(t => a.includes(t)); if (al.length) o.tm = al; }
      else if (k === 'gt' || k === 'gd') { const a = listOf(v, k === 'gt' ? okTerm : okDown); if (a) o[k] = a; }
      else o[k] = String(v);
    });
    /* links made before v3.0 carry one full name in cn */
    if (raw.cn && !o.fn && !o.ln) {
      const parts = String(raw.cn).trim().split(/\s+/);
      o.fn = parts.shift() || '';
      o.ln = parts.join(' ');
    }
    if (!PAY_MODES.includes(o.pm)) o.pm = DEF.pm;
    if (!RATE_MODES.includes(o.rm)) o.rm = DEF.rm;
    /* the grid uses one fixed rate, shown or hidden; the credit score slider is adjustable only */
    if (o.pm === 'g' && o.rm === 't') o.rm = 'f';
    if (o.ls !== '1' || NO_LEASE) o.ls = '';
    if (!['mi', 'h'].includes(o.ou)) o.ou = 'mi';
    if (!['mi', 'h'].includes(o.tou)) o.tou = 'mi';
    o.cs = Math.min(850, Math.max(300, Math.round(o.cs)));
    o.t = closest(o.t, o.tm);
    Object.keys(CFG_KEY).forEach(k => { if (isLocked(k)) o[k] = cfg(k); });
    return o;
  }

  /* only non default, non locked values travel in the link */
  function compact(src) {
    const out = {};
    Object.keys(DEF).forEach(k => {
      if (isLocked(k)) return;
      if (JSON.stringify(src[k]) !== JSON.stringify(DEF[k])) out[k] = src[k];
    });
    return out;
  }

  /* ---------- page mode ---------- */
  /* This file is locked to one job: 'builder' (dealer page) or 'offer' (customer results page). */
  const PAGE_MODE = (window.__RSDD && window.__RSDD.mode) || 'builder';
  const q = new URLSearchParams(location.search);
  const IS_OFFER = PAGE_MODE === 'offer';
  const PREVIEW = q.get('pv') === '1' || q.get('desk') === '1';
  const DESK = q.get('desk') === '1';
  let MODIFIED = false;

  function readOffer() {
    if (!q.has('p')) return null;
    try {
      const payload = JSON.parse(unb64(q.get('p')));
      const k = payload.k; delete payload.k;
      MODIFIED = !k || k !== sign(payload);
      return normalize(payload);
    } catch (e) { return null; }
  }

  let d = IS_OFFER ? readOffer() : normalize({ ...DEF, ...store.get() });
  if (d) {
    const accent = validColor(d.ac) ? d.ac.trim() : '#d70015';
    root.style.setProperty('--acc', accent);
  }

  /* ---------- deal math ---------- */
  const freight = () => num(d.fr) + num(d.su);
  const total = () => num(d.pr) + num(d.tx) + num(d.fe) + freight();
  const netTrade = () => num(d.ta) - num(d.tb);
  const hasTrade = () => num(d.ta) > 0 || num(d.tb) > 0;
  const rebate = () => Math.max(0, num(d.rb));
  const hasRebate = () => rebate() > 0;
  const baseFinanced = () => total() - netTrade() - rebate();
  const maxDown = () => Math.max(0, baseFinanced() - MIN_FINANCED);
  const clampDown = v => Math.max(0, Math.min(maxDown(), num(v)));
  /* the purchase on offer: the grid pick in grid layout, otherwise the adjustable down payment and term */
  const down = () => clampDown(isGrid() ? d.gd[gridSel[0]] : d.dp);
  const term = () => isGrid() ? d.gt[gridSel[1]] : d.t;
  const financed = () => Math.max(0, baseFinanced() - down());
  const tierIdx = () => { const i = TIERS.findIndex(t => d.cs >= t.min); return i < 0 ? TIERS.length - 1 : i; };
  const rate = () => d.rm === 't' ? num(d.rt[tierIdx()], 0) : num(d.ra);
  const pay = (p, apr, n) => { if (p <= 0) return 0; const r = apr / 100 / 12; return r ? p * r / (1 - Math.pow(1 + r, -n)) : p / n; };
  const monthly = () => pay(financed(), rate(), term());

  /* ---------- shared data from assets.rockstarinfo.com: each file is fetched once, then state.onLoad redraws ---------- */
  const ASSET_URL = 'https://assets.rockstarinfo.com/deal-desk';
  /* the How-to Guide matches this calculator's settings, so it only shows on the hosted (live loader) pages */
  const GUIDE_CLIENT = window.__RSDD && window.__RSDD.client ? String(window.__RSDD.client) : '';
  const GUIDE_URL = GUIDE_CLIENT ? ASSET_URL + '/guide/?client=' + encodeURIComponent(GUIDE_CLIENT) + '&site=' + encodeURIComponent(location.host) : '';
  function assetFetch(state, path, done) {
    if (state.pending[path]) return;
    state.pending[path] = true;
    fetch(ASSET_URL + '/' + path, { cache: 'no-cache' })
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(j => { done(j); if (typeof state.onLoad === 'function') state.onLoad(); })
      .catch(() => { state.failed = true; if (typeof state.onLoad === 'function') state.onLoad(); });
  }

  /* ---------- automatic sales tax: customer's state and ZIP, state vehicle rules, ZIP local rates ---------- */
  const TAX = { rules: null, prefix: null, zips: {}, pending: {}, failed: false };
  const taxFetch = (path, done) => assetFetch(TAX, 'tax/' + path, done);
  function taxState(rules) {
    const raw = String(d.sa || '').trim().toUpperCase();
    if (rules[raw] && raw.length === 2) return raw;
    const byName = Object.keys(rules).find(k => k.length === 2 && rules[k].name.toUpperCase() === raw);
    if (byName) return byName;
    const zip = String(d.zp || '').trim().slice(0, 5);
    if (!/^\d{5}$/.test(zip) || !TAX.prefix) return '';
    const cands = (TAX.prefix[zip.slice(0, 3)] || []).filter(st => rules[st]);
    if (cands.length === 1) return cands[0];
    return cands.find(st => TAX.zips[st] && TAX.zips[st][zip]) || '';
  }
  /* returns null while data loads, or { tax, state, region, lines, notes } */
  function autoTax() {
    if (!TAX.rules) { taxFetch('rules.json', j => { TAX.rules = j; }); return null; }
    if (!TAX.prefix) { taxFetch('prefix.json', j => { TAX.prefix = j; }); }
    const rules = TAX.rules;
    const zip = String(d.zp || '').trim().slice(0, 5);
    const okZip = /^\d{5}$/.test(zip);
    if (!String(d.sa || '').trim() && TAX.prefix && okZip) (TAX.prefix[zip.slice(0, 3)] || []).forEach(st => { if (rules[st] && !TAX.zips[st]) taxFetch('zip/' + st + '.json', j => { TAX.zips[st] = j; }); });
    const st = taxState(rules);
    if (!st) return { error: okZip || String(d.sa || '').trim() ? 'Enter the customer\'s 2-letter state (for example TN) to calculate tax.' : 'Enter the customer\'s state and ZIP code to calculate tax.' };
    const rule = rules[st];
    let loc = null;
    if (rule.base === 'zip') {
      if (!TAX.zips[st]) { taxFetch('zip/' + st + '.json', j => { TAX.zips[st] = j; }); return null; }
      loc = okZip ? TAX.zips[st][zip] || null : null;
    }
    const price = num(d.pr), docFee = Math.min(num(d.df), num(d.fe));
    const lines = [], notes = [];
    let base = price;
    if (freight()) { base += freight(); lines.push('Freight and setup ' + money(freight()) + ' taxed with the price'); }
    if (rule.docFeeTaxable && docFee) { base += docFee; lines.push('Doc fee ' + money(docFee) + ' is taxable'); }
    if (rule.rebateReducesTax && rebate()) { base -= rebate(); lines.push('Rebate ' + money(rebate()) + ' lowers the taxable price'); }
    const tradeOk = rule.trade === 'full' || (rule.trade === 'new-only' && d.nu === 'n');
    if (num(d.ta) > 0) {
      if (tradeOk) {
        const credit = rule.tradeCap ? Math.min(num(d.ta), rule.tradeCap) : num(d.ta);
        base -= credit;
        lines.push('Trade credit ' + money(credit) + (credit < num(d.ta) ? ' (capped)' : ''));
      } else lines.push(rule.trade === 'new-only' ? 'No trade credit unless the vehicle is new' : 'No trade-in credit in ' + rule.name);
    }
    base = Math.max(0, base);
    let tax = 0;
    if (rule.base !== 'none') {
      /* ZIP states: the state share and the local share (combined minus state) come from the ZIP table; without a ZIP, the rule's state rate */
      const rate = loc ? loc[1] : rule.highRate && price > rule.highOver ? rule.highRate : rule.rate;
      tax += base * (rate + (rule.extra || 0));
      lines.unshift(rule.name + ' ' + pct((rate + (rule.extra || 0)) * 100) + ' on ' + money(base));
      if (rule.base === 'zip') {
        const local = loc ? Math.max(0, loc[0] - loc[1]) : 0;
        if (local > 0) {
          const lb = rule.localCap ? Math.min(base, rule.localCap) : base;
          tax += lb * local;
          lines.push(loc[2] + ' local ' + pct(local * 100) + ' on ' + money(lb));
        } else if (!loc) notes.push(okZip ? 'ZIP ' + zip + ' is not in the ' + rule.name + ' table, so local tax is not included.' : 'Add the customer\'s ZIP to include local tax.');
      }
      if (rule.singleArticle) {
        const sa = rule.singleArticle, band = Math.max(0, Math.min(base, sa.to) - sa.from);
        if (band) { tax += band * sa.rate; lines.push('Single article ' + pct(sa.rate * 100) + ' on ' + money(band)); }
      }
      if (rule.maxTax && tax > rule.maxTax) { tax = rule.maxTax; lines.push('Capped at ' + money(rule.maxTax)); }
    }
    if (rule.note) notes.push(rule.note);
    return { tax: Math.round(tax * 100) / 100, state: st, region: loc ? loc[2] : '', lines, notes };
  }
  /* ---------- factory offers: collected weekly from manufacturer sites, approved by Rockstar, matched on make, year and model ---------- */
  const OFFERS = { index: null, brands: {}, pending: {}, failed: false };
  const OFFER_FILLER = new Set(['all', 'new', 'select', 'models', 'model', 'and', 'the', 'series', 'edition', 'with']);
  const words = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const tokens = s => words(s).split(' ').filter(w => w && !OFFER_FILLER.has(w));
  function offerBrand() {
    const mk = words(d.mk);
    return Object.keys(OFFERS.index.brands).find(slug => OFFERS.index.brands[slug].makes.some(m => words(m) === mk)) || '';
  }
  /* 2: the offer names this model. 1: the offer covers every model, or may cover it (check the trim). 0: another model or year. */
  function offerFit(o) {
    const yr = parseInt(d.yr, 10);
    if (o.modelYears.length && yr && !o.modelYears.includes(yr)) return 0;
    const have = tokens(d.md + ' ' + d.tr);
    if (!o.models.length || !have.length) return 1;
    const haveSet = new Set(have), model = new Set(tokens(d.md));
    return o.models.reduce((best, m) => {
      const t = tokens(m);
      if (t.length && t.every(w => haveSet.has(w))) return 2;
      return model.size && [...model].every(w => t.includes(w)) ? Math.max(best, 1) : best;
    }, 0);
  }
  /* returns null while data loads, or { error }, or { brand, name, updated, matches: [{ o, fit }], others: [offer] } */
  function vehicleOffers() {
    if (!OFFERS.index) {
      if (OFFERS.failed) return { error: 'Factory offers could not load.' };
      assetFetch(OFFERS, 'offers/index.json', j => { OFFERS.index = j; });
      return null;
    }
    if (!String(d.mk || '').trim()) return { error: 'Enter the make, year and model to see current factory offers.' };
    const slug = offerBrand();
    if (!slug) return { error: 'No factory offers on file for ' + String(d.mk).trim() + '.' };
    const brand = OFFERS.index.brands[slug];
    if (!brand.count) return { error: 'No current ' + brand.name + ' offers on file.' };
    if (!OFFERS.brands[slug]) {
      if (OFFERS.failed) return { error: brand.name + ' offers could not load.' };
      assetFetch(OFFERS, 'offers/' + slug + '.json', j => { OFFERS.brands[slug] = j; });
      return null;
    }
    const now = today();
    const scored = OFFERS.brands[slug].offers.filter(o => !o.end || o.end >= now).map(o => ({ o, fit: offerFit(o) }));
    return {
      brand: slug, name: brand.name, updated: brand.updated,
      matches: scored.filter(x => x.fit).sort((a, b) => b.fit - a.fit),
      others: scored.filter(x => !x.fit).map(x => x.o)
    };
  }

  /* multi-payment grid: rows are d.gd down payments, columns are d.gt terms; the customer's pick is [row, column] */
  const isGrid = () => d.pm === 'g';
  const GRID_START = [1, 1];
  let gridSel = GRID_START.slice();
  const gridPay = (t, dp) => pay(Math.max(0, baseFinanced() - clampDown(dp)), rate(), t);
  const gridLines = () => d.gd.map(dp => money(clampDown(dp)) + ' down: ' + d.gt.map(t => t + ' months ' + money(gridPay(t, dp)) + '/mo').join(', '));
  function gridHtml(sel, tap) {
    return '<table class="ec-gtab"><thead><tr><th>Down</th>' + d.gt.map(t => '<th>' + t + ' mo</th>').join('') + '</tr></thead><tbody>' +
      d.gd.map((dp, r) => '<tr><th>' + money(clampDown(dp)) + '</th>' + d.gt.map((t, c) => {
        const p = money(gridPay(t, dp));
        return '<td' + (sel && sel[0] === r && sel[1] === c ? ' class="on"' : '') + '>' +
          (tap ? '<button type="button" data-g="' + r + ',' + c + '" aria-label="' + t + ' months with ' + money(clampDown(dp)) + ' down, ' + p + ' a month">' + p + '</button>' : p) + '</td>';
      }).join('') + '</tr>').join('') + '</tbody></table>';
  }
  const downFor = target => {
    const r = rate() / 100 / 12, n = d.t;
    const f = r ? target * (1 - Math.pow(1 + r, -n)) / r : target * n;
    return Math.max(0, Math.min(maxDown(), baseFinanced() - f));
  };
  /* lease: dealer payments are quoted at d.ld down; the customer's lease down shifts each payment by the difference spread over the term */
  const leaseTerms = () => [[num(d.l1), num(d.p1)], [num(d.l2), num(d.p2)]].filter(([t, p]) => t > 0 && p > 0);
  const hasLease = () => d.ls === '1' && leaseTerms().length > 0;
  const leaseMaxDown = () => Math.max(LEASE_MAX_DOWN, num(d.ld));
  let leaseDownNow = null;
  const leaseDown = () => Math.max(0, Math.min(leaseMaxDown(), leaseDownNow === null ? num(d.ld) : leaseDownNow));
  const leasePay = (term, basePay) => Math.max(0, basePay - (leaseDown() - num(d.ld)) / term);
  const leaseMiles = () => {
    const m = String(d.lm || '').trim(), n = Number(m.replace(/,/g, ''));
    return m === '' ? '' : (Number.isFinite(n) ? n.toLocaleString('en-US') : m) + ' miles per year';
  };
  const leaseOffer = (t, p) => t + ' months at ' + money(leasePay(t, p)) + '/mo with ' + money(leaseDown()) + ' down' + (leaseMiles() ? ', ' + leaseMiles() : '');
  const leaseQuote = () => 'Lease: ' + leaseTerms().map(([t, p]) => t + ' months at ' + money(leasePay(t, p)) + '/mo').join(' or ') +
    ' with ' + money(leaseDown()) + ' down' + (leaseMiles() ? ', ' + leaseMiles() : '');
  const leaseDefaults = () => Object.fromEntries(LEASE_KEYS.map(k => [k, clone(DEF[k])]));
  const dealerName = () => d.dn || 'Your dealership';
  const customerName = () => [d.fn, d.ln].map(s => String(s || '').trim()).filter(Boolean).join(' ');
  const vehicle = () => [d.yr, d.mk, d.md, d.tr].filter(Boolean).join(' ');
  const tradeVehicle = () => [d.ty, d.tmk, d.tmd, d.ttr].filter(Boolean).join(' ');
  const odo = (v, unit) => v === '' ? '' : (Number.isFinite(+v) ? Number(v).toLocaleString('en-US') : v) + (unit === 'h' ? ' hours' : ' miles');
  const miles = () => odo(d.mi, d.ou);
  const cityLine = () => [d.ci, [d.sa, d.zp].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  /* customer, vehicle and trade details; only the rows that were filled in */
  function detailSections() {
    const keep = list => list.filter(([, v]) => String(v || '').trim() !== '');
    return [
      ['Customer', keep([['Name', customerName()], ['Street address', d.ad], ['City, state, ZIP', cityLine()], ['Phone', d.ph], ['Email', d.em]])],
      ['Vehicle', keep([['Vehicle', vehicle()], ['Stock number', d.st], ['VIN', d.vn], ['Odometer', miles()]])],
      ['Trade-in', keep([['Vehicle', tradeVehicle()], ['VIN', d.tvn], ['Odometer', odo(d.tmi, d.tou)]])]
    ].filter(([, list]) => list.length);
  }
  /* local calendar date as YYYY-MM-DD */
  const today = () => { const t = new Date(); return [t.getFullYear(), t.getMonth() + 1, t.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  /* storage name: MM-DD-YYYY-FirstName-LastName-StockNumber-Make-Model */
  function quoteName() {
    const [y, m, day] = (d.cd || today()).split('-');
    const part = s => String(s || '').replace(/[^A-Za-z0-9]/g, '');
    return [m, day, y, part(d.fn), part(d.ln), part(d.st), part(d.mk), part(d.md)].filter(Boolean).join('-');
  }
  const tradeLine = () => netTrade() >= 0
    ? ['Trade equity (lowers amount financed)', money(netTrade())]
    : ['Negative trade equity (added to amount financed)', money(-netTrade())];

  /* worksheet leaves out the lines that depend on one chosen payment, for the printed grid worksheet */
  function rows(worksheet) {
    const r = [
      ['Purchase price', money(d.pr)],
      ['Sales tax', money(d.tx)],
      ['Title, registration and dealer fees', money(d.fe)],
      ...(num(d.fr) ? [['Freight', money(d.fr)]] : []),
      ...(num(d.su) ? [['Setup and prep', money(d.su)]] : []),
      ['Total price', money(total()), 'ec-strong']
    ];
    if (hasTrade()) r.push(['Trade allowance', money(d.ta)], ['Trade balance owed', money(d.tb)], tradeLine());
    if (!worksheet) r.push(['Down payment', money(down())]);
    if (hasRebate()) r.push(['Rebate', '-' + money(rebate())]);
    if (!worksheet) r.push(['Amount financed', money(financed()), 'ec-strong']);
    if (d.rm === 't') r.push(['Credit score', d.cs + ' (' + TIERS[tierIdx()].label + ')']);
    if (d.rm !== 'h') r.push(['APR', pct(rate())]);
    if (!worksheet) r.push(['Term', term() + ' months'], ['Estimated monthly payment', money(monthly()), 'ec-final']);
    return r;
  }

  function leaseRows() {
    const r = [['Lease down payment', money(leaseDown())]];
    if (leaseMiles()) r.push(['Annual mileage', leaseMiles()]);
    leaseTerms().forEach(([t, p]) => r.push([t + '-month lease payment', money(leasePay(t, p)) + '/mo']));
    return r;
  }

  const rowsHtml = list => list.map(([a, b, c]) => '<tr class="' + (c || '') + '"><td>' + esc(a) + '</td><td>' + esc(b) + '</td></tr>').join('');

  function summaryText() {
    return [
      'Vehicle offer' + (d.id ? ' #' + d.id : ''),
      MODIFIED ? 'NOTE: this link was changed after the dealer sent it. Please verify all numbers.' : '',
      ...detailSections().flatMap(([h, list]) => ['', h.toUpperCase(), ...list.map(([a, b]) => a + ': ' + b)]),
      '',
      ...rows().map(([a, b]) => a + ': ' + b),
      ...(isGrid() ? ['', 'All payment options' + (d.rm === 'h' ? '' : ' at ' + pct(rate()) + ' APR'), ...gridLines()] : []),
      ...(hasLease() ? ['', 'Lease option', ...leaseRows().map(([a, b]) => a + ': ' + b)] : []),
      '',
      'Offer link: ' + location.href
    ].filter((x, i, a) => x !== '' || a[i - 1] !== '').join('\n');
  }

  /* ---------- alerts (optional webhook) ---------- */
  const plain = n => (Number.isFinite(n) ? n : 0).toFixed(2);
  const leaseFields = (t, p) => ({
    lease_term: t + ' months', lease_payment: money(leasePay(t, p)), lease_down: money(leaseDown()),
    lease_miles: leaseMiles(), lease_line: 'Lease: ' + leaseOffer(t, p)
  });
  /* the deal_ fields carry the deal the customer chose as plain numbers: the lease when lease is [term, payment], otherwise the purchase */
  const dealFields = lease => lease
    ? { deal_type: 'lease', deal_rate: '', deal_term: String(lease[0]), deal_down_payment: plain(leaseDown()), deal_monthly_payment: plain(leasePay(lease[0], lease[1])) }
    : { deal_type: 'purchase', deal_rate: plain(rate()), deal_term: String(term()), deal_down_payment: plain(down()), deal_monthly_payment: plain(monthly()) };

  const STORE_URL = String(CONFIG.quoteStoreUrl || '').trim();
  const isHttps = u => /^https:\/\//i.test(u);
  const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
  /* asks the quote store to email this dealer's saved quotes access code; resolves to the message shown to the dealer */
  async function requestCodeEmail(email) {
    const fallback = 'That did not go through. Try again, or ask Rockstar Designs for your code.';
    try {
      const res = await fetch(new URL(STORE_URL).origin + '/access-code/email', {
        method: 'POST', body: new URLSearchParams({ dealer: dealerName(), email, saved_quotes_path: savedPath() })
      });
      if (res.status === 202) return 'Sent. Your code is on its way to ' + email + '.';
      if (res.status === 429) return 'Your code was emailed a few minutes ago. Check your inbox, or try again in 5 minutes.';
      if (res.status === 503) return 'Code emails are not set up yet. Ask Rockstar Designs for your code.';
      return fallback;
    } catch (e) { return fallback; }
  }
  /* the same alert goes to the dealer's webhook and, when CONFIG.quoteStoreUrl is set, to the quote store */
  function hook(event, lease, extra) {
    const targets = [String(d.wh || '').trim(), STORE_URL].filter(isHttps);
    if (!targets.length || PREVIEW) return;
    try {
      const body = new URLSearchParams({
        event, quote_id: d.id || '', quote_name: quoteName(), quote_date: d.cd || today(), link_modified: MODIFIED ? 'yes' : 'no',
        customer_name: customerName(), customer_first_name: d.fn, customer_last_name: d.ln, customer_email: d.em, customer_phone: d.ph,
        customer_street: d.ad, customer_city: d.ci, customer_state: d.sa, customer_zip: d.zp,
        vehicle: vehicle(), stock: d.st || '',
        vehicle_stock: d.st, vehicle_year: d.yr, vehicle_make: d.mk, vehicle_model: d.md, vehicle_trim: d.tr, vehicle_vin: d.vn, vehicle_odometer: d.mi,
        vehicle_odometer_unit: d.ou === 'h' ? 'hours' : 'miles', vehicle_price: plain(num(d.pr)),
        vehicle_freight: plain(num(d.fr)), vehicle_setup: plain(num(d.su)),
        trade_year: d.ty, trade_make: d.tmk, trade_model: d.tmd, trade_trim: d.ttr, trade_vin: d.tvn, trade_odometer: d.tmi, trade_odometer_unit: d.tou === 'h' ? 'hours' : 'miles',
        trade_allowance_amount: plain(num(d.ta)), trade_amount_owed: plain(num(d.tb)),
        ...dealFields(lease),
        salesperson: d.sp || '', salesperson_cell: d.sc || '', dealer: dealerName(), dealer_email: d.de || '',
        monthly_payment: money(monthly()), down_payment: money(down()), amount_financed: money(financed()),
        term_months: String(term()), apr: d.rm === 'h' ? 'hidden' : pct(rate()), credit_score: d.rm === 't' ? String(d.cs) : '',
        rebate: hasRebate() ? money(rebate()) : '', rebate_line: hasRebate() ? 'Rebate: ' + money(rebate()) : '',
        lease_quote: hasLease() ? leaseQuote() : '',
        payment_layout: isGrid() ? 'grid' : 'adjustable', payment_grid: isGrid() ? gridLines().join(' | ') : '',
        payment_grid_line: isGrid() ? 'All payment options' + (d.rm === 'h' ? '' : ' at ' + pct(rate()) + ' APR') + ': ' + gridLines().join(' | ') : '',
        offer_url: IS_OFFER ? location.href : linkFor('send'), timestamp: new Date().toISOString(),
        ...(lease ? leaseFields(lease[0], lease[1]) : {}), ...(extra || {})
      });
      targets.forEach(url => fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, body }).catch(() => { /* alerts are optional */ }));
    } catch (e) { /* alerts are optional */ }
  }

  /* ---------- range fill ---------- */
  function fill(el) {
    if (!el) return;
    const min = +el.min || 0, max = +el.max || 100, v = +el.value;
    const p = max > min ? ((v - min) / (max - min)) * 100 : 0;
    const track = el.closest('.ec-paybox') ? '#2a2a2e' : '#e3e3e8';
    el.style.background = 'linear-gradient(90deg,var(--acc) ' + p + '%,' + track + ' ' + p + '%)';
  }

  /* ================= DEALER BUILDER ================= */
  let lastSig = '';
  function linkFor(mode) {
    const src = hasLease() ? d : { ...d, ...leaseDefaults() };
    const sig = canon(compact({ ...src, id: '', cd: '' }));
    if (!d.id || sig !== lastSig) { d.id = newId(); d.cd = today(); lastSig = sig; }
    const payload = compact({ ...src, id: d.id, cd: d.cd });
    payload.k = sign(payload);
    const extra = mode === 'preview' ? '&pv=1' : mode === 'desk' ? '&desk=1' : '';
    return location.origin + path() + '?proposal=1' + extra + '&p=' + b64(JSON.stringify(payload));
  }

  function saveProfile() {
    const o = {}; PROFILE.forEach(k => { o[k] = d[k]; }); store.set(o);
  }

  /* powersports units can be measured in miles or hours; the dealer picks per vehicle */
  function odoField(k, unitKey, label, ph) {
    if (!POWERSPORTS) return field(k, label, 'text', ph, 'inputmode="numeric"');
    return '<div class="ec-odo">' + field(k, label, 'text', ph, 'inputmode="numeric"') +
      '<label class="ec-field">Unit<select data-k="' + unitKey + '" aria-label="' + esc(label) + ' unit">' +
      [['mi', 'Miles'], ['h', 'Hours']].map(([v, t]) => '<option value="' + v + '"' + (d[unitKey] === v ? ' selected' : '') + '>' + t + '</option>').join('') +
      '</select></label></div>';
  }
  function field(k, label, type, ph, attrs) {
    if (isLocked(k)) {
      const shown = k === 'dl' ? '<img class="ec-lockedlogo" src="' + esc(cfg(k)) + '" alt="Dealer logo">' : esc(cfg(k));
      return '<div class="ec-field">' + label + '<div class="ec-lockedval">' + shown + ' <span class="ec-fine">(set in code settings)</span></div></div>';
    }
    const value = BLANK_WHEN_ZERO.includes(k) && !num(d[k]) ? '' : d[k];
    return '<label class="ec-field">' + label + '<input data-k="' + k + '" type="' + (type || 'text') + '" value="' + esc(value) + '" placeholder="' + esc(ph || '') + '" ' + (attrs || '') + '></label>';
  }

  /* with a salesperson list the name is picked, so the CRM can match it to a user */
  function spPick() {
    return '<label class="ec-field">Salesperson<select data-k="sp"><option value="">Choose salesperson</option>' +
      SALESPEOPLE.map(n => '<option value="' + esc(n) + '"' + (d.sp === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') +
      '</select></label>';
  }

  function builder() {
    if (SALESPEOPLE.length && d.sp && !SALESPEOPLE.includes(d.sp)) d.sp = '';
    const allDealerLocked = ['dn', 'de', 'dl', 'ac', 'wh'].every(isLocked);
    root.innerHTML =
      '<div class="ec-top"><img src="' + LOGO_WHITE + '" alt="Rockstar Designs"><b>Rockstar ' + (POWERSPORTS ? 'Powersports ' : '') + 'Deal Desk</b><span>Dealer workspace &middot; v' + VERSION + '</span>' +
        (GUIDE_URL ? '<a class="ec-toplink" href="' + esc(GUIDE_URL) + '" target="_blank" rel="noopener">How-to Guide</a>' : '') +
        (isHttps(STORE_URL) ? '<a class="ec-toplink" href="' + esc(savedPath()) + '">Saved quotes</a>' : '') + '</div>' +
      '<div class="ec-shell">' +
        '<div class="ec-intro">' + (INTRO_KICKER.toLowerCase() === 'none' ? '' : '<div class="ec-kicker">' + esc(INTRO_KICKER || 'Build the deal. Send the link. Get the yes.') + '</div>') +
          '<h1>' + esc(INTRO_TITLE || 'Create a quote your customer can work.') + '</h1>' +
          '<p>' + esc(INTRO_TEXT || 'Fill in the deal, then text or email the link to your customer, or open it at the desk and work the numbers together.') + '</p></div>' +
        '<div class="ec-builder">' +
          '<div class="ec-card ec-form">' +
            (allDealerLocked ? '' :
            '<div class="ec-sec"><h3>Dealership</h3><p>Saved on this device as you type, so you only enter it once.<span class="ec-saved" id="ec-saved" hidden>Saved</span> <button type="button" class="ec-textbtn" id="ec-forget">Forget saved info</button></p>' +
              '<div class="ec-grid">' +
                field('dn', 'Dealer name', 'text', 'Your dealership') +
                field('dl', 'Dealer logo image URL (optional)', 'url', 'https://') +
                (isLocked('ac') ? field('ac', 'Brand color') : '<label class="ec-field">Brand color (buttons and sliders)<input data-k="ac" type="color" value="' + (validColor(d.ac) ? esc(d.ac) : '#d70015') + '"></label>') +
              '</div>' +
              (isLocked('wh') ? '' : '<div class="ec-grid" style="margin-top:14px">' + field('wh', 'Quote alert webhook URL (optional)', 'url', 'GHL inbound webhook or Zapier URL') + '<div class="ec-fine" style="align-self:end">Get a ping when a customer opens or requests a quote. Leave blank to turn alerts off.</div></div>') +
            '</div>') +
            '<div class="ec-sec"><h3>Salesperson</h3><p>Shows on the quote so the customer knows who to reach. Quote alerts go to the notification email.</p><div class="ec-grid">' +
              (SALESPEOPLE.length ? spPick() : field('sp', 'Salesperson name', 'text', 'Mike Smith')) + field('sc', 'Salesperson cell (adds a Text button)', 'tel', '(555) 555 5555') +
              field('de', 'Salesperson notification email', 'email', 'mike@yourstore.com') +
            '</div></div>' +
            '<div class="ec-sec"><h3>Customer</h3><p>First and last name are required so the quote can be pulled back up.</p><div class="ec-grid">' +
              field('fn', 'First name (required)', 'text', '', 'autocomplete="off"') + field('ln', 'Last name (required)', 'text', '', 'autocomplete="off"') +
              field('em', 'Email', 'email', 'name@email.com', 'autocomplete="off"') + field('ph', 'Phone', 'tel', '(555) 555 5555', 'autocomplete="off"') +
              field('ad', 'Street address', 'text', '', 'autocomplete="off"') + field('ci', 'City', 'text', '', 'autocomplete="off"') +
              field('sa', 'State', 'text', 'TX', 'autocomplete="off"') + field('zp', 'ZIP code', 'text', '', 'autocomplete="off" inputmode="numeric"') +
            '</div></div>' +
            '<div class="ec-sec"><h3>Vehicle</h3><div class="ec-grid">' +
              field('st', 'Stock number') + field('vn', 'VIN', 'text', '17 characters', 'maxlength="17"') +
              field('yr', 'Year', 'text', '2025', 'inputmode="numeric"') + field('mk', 'Make', 'text', EX.mk) +
              field('md', 'Model', 'text', EX.md) + field('tr', 'Trim', 'text', EX.tr) +
              odoField('mi', 'ou', 'Odometer', EX.mi) +
            '</div></div>' +
            '<div class="ec-sec"><h3>Pricing</h3><p>Enter whole dollar amounts.</p><div class="ec-grid">' +
              field('pr', 'Purchase price', 'number', '', 'min="0"') +
              '<div>' + field('tx', 'Total sales tax in dollars', 'number', 'example: 2150', 'min="0"') + '<div class="ec-warn" id="ec-taxwarn" hidden>That looks like a percentage. Enter the total tax in dollars.</div>' +
                '<div class="ec-taxauto" id="ec-taxauto"><div id="ec-taxinfo"></div><button type="button" class="ec-textbtn" id="ec-taxtoggle"></button></div></div>' +
              field('fe', 'Title, registration and dealer fees in dollars', 'number', 'example: 899', 'min="0"') +
              field('df', 'Of those fees, the dealer doc fee', 'number', 'example: 499', 'min="0"') +
              (POWERSPORTS ? field('fr', 'Freight in dollars', 'number', 'example: 695', 'min="0"') + field('su', 'Setup and prep in dollars', 'number', 'example: 450', 'min="0"') : '') +
              '<label class="ec-field">Vehicle is<select data-k="nu"><option value="">Choose</option><option value="n"' + (d.nu === 'n' ? ' selected' : '') + '>New</option><option value="u"' + (d.nu === 'u' ? ' selected' : '') + '>Used</option></select></label>' +
              '<div id="ec-dp-wrap">' + field('dp', 'Starting down payment', 'number', '', 'min="0"') + '</div>' +
              field('rb', 'Rebate (leave blank if none)', 'number', 'example: 1500', 'min="0"') +
            '</div>' + (POWERSPORTS ? '<div class="ec-taxauto ec-offers" id="ec-offers"></div>' : '') + '</div>' +
            '<div class="ec-sec"><h3>Trade</h3><p>Leave the amounts at 0 and the vehicle blank if there is no trade.</p><div class="ec-grid">' +
              field('ta', 'Trade allowance (what it is worth)', 'number', '', 'min="0"') + field('tb', 'Trade balance owed (what the customer owes)', 'number', '', 'min="0"') +
            '</div><div class="ec-callout" id="ec-tradecall" hidden></div><div class="ec-grid" style="margin-top:14px">' +
              field('ty', 'Trade year', 'text', '2018', 'inputmode="numeric"') + field('tmk', 'Trade make', 'text', EX.tmk) +
              field('tmd', 'Trade model', 'text', EX.tmd) + field('ttr', 'Trade trim', 'text', EX.ttr) +
              field('tvn', 'Trade VIN', 'text', '17 characters', 'maxlength="17"') + odoField('tmi', 'tou', 'Trade odometer', EX.tmi) +
            '</div></div>' +
            '<div class="ec-sec"><h3>Payment layout</h3><p>Choose how payments are presented to the customer.</p>' +
              '<div class="ec-seg ec-seg--2">' +
                '<button type="button" data-pm="a"><b>Adjustable</b><small>Customer slides the payment, down payment and term.</small></button>' +
                '<button type="button" data-pm="g"><b>Multi-Payment grid</b><small>Customer picks from 9 payments: 3 terms by 3 down payments.</small></button>' +
              '</div>' +
            '</div>' +
            '<div class="ec-sec"><h3>Interest rate</h3><p id="ec-rm-p">Choose how the rate works on the customer\'s quote.</p>' +
              '<div class="ec-seg' + (SUBPRIME ? ' ec-seg--2' : '') + '" id="ec-rmseg">' +
                (SUBPRIME ? '' : '<button type="button" data-rm="t"><b>Credit score slider</b><small>Customer slides their score. You set the rate for each tier.</small></button>') +
                '<button type="button" data-rm="f"><b>Fixed rate</b><small>Rate is shown but the customer cannot change it.</small></button>' +
                '<button type="button" data-rm="h"><b>Hidden rate</b><small>Payment uses your rate. No rate is shown.</small></button>' +
              '</div>' +
              (SUBPRIME ? '' : '<div id="ec-rm-t"><div class="ec-grid ec-grid--5">' +
                TIERS.map((t, i) => '<label class="ec-field">' + t.range + ' APR %<input data-tier="' + i + '" type="number" step="0.01" min="0" value="' + d.rt[i] + '"></label>').join('') +
              '</div><div class="ec-grid" style="margin-top:14px">' + field('cs', 'Starting credit score', 'number', '720', 'min="300" max="850"') + '<div class="ec-fine" style="align-self:end">Tier rates are saved on this device.</div></div></div>') +
              '<div id="ec-rm-f">' + '<div class="ec-grid"><label class="ec-field"><span id="ec-ralabel">APR %</span><input data-k="ra" type="number" step="0.01" min="0" value="' + esc(d.ra) + '"></label></div></div>' +
            '</div>' +
            '<div class="ec-sec"><h3 id="ec-term-h">Finance term</h3><p id="ec-term-p"></p>' +
              '<div id="ec-pm-a">' +
                '<div class="ec-chips">' + TERMS.map(t => '<label class="ec-chip"><input type="checkbox" data-term="' + t + '" ' + (d.tm.includes(t) ? 'checked' : '') + '>' + t + '</label>').join('') + '</div>' +
                '<div class="ec-grid"><label class="ec-field">Starting term<select id="ec-term"></select></label></div>' +
              '</div>' +
              '<div id="ec-pm-g">' +
                '<div class="ec-grid ec-grid--3">' + d.gt.map((g, i) => '<label class="ec-field">Term ' + (i + 1) + '<select data-gt="' + i + '">' +
                  TERMS.map(t => '<option value="' + t + '" ' + (t === g ? 'selected' : '') + '>' + t + ' months</option>').join('') + '</select></label>').join('') + '</div>' +
                '<div class="ec-grid ec-grid--3" style="margin-top:14px">' + d.gd.map((g, i) => '<label class="ec-field">Down payment ' + (i + 1) +
                  '<input data-gd="' + i + '" type="number" min="0" step="100" value="' + esc(g) + '"></label>').join('') + '</div>' +
                '<div class="ec-warn" id="ec-gridwarn" hidden></div>' +
              '</div>' +
            '</div>' +
            (NO_LEASE ? '' : '<div class="ec-sec"><h3>Lease</h3>' +
              '<label class="ec-check"><input type="checkbox" id="ec-ls" ' + (d.ls === '1' ? 'checked' : '') + '>Present Lease</label>' +
              '<p>Shows a lease option under the purchase. The lease and the purchase never change each other.</p>' +
              '<div id="ec-lease-fields"><div class="ec-grid">' +
                field('ld', 'Lease down payment', 'number', 'example: 3000', 'min="0"') +
                field('lm', 'Annual mileage', 'text', 'example: 10000') +
                field('l1', 'Term 1 (months)', 'number', '36', 'min="1"') +
                field('p1', 'Term 1 monthly payment', 'number', 'example: 1427', 'min="0"') +
                field('l2', 'Term 2 (months)', 'number', '39', 'min="1"') +
                field('p2', 'Term 2 monthly payment', 'number', 'example: 1411', 'min="0"') +
              '</div><p class="ec-fine" style="margin-top:10px">Enter each payment at the lease down payment above. When the customer moves the lease down payment, each payment changes by the difference divided by the months. Leave a payment blank to show only one term.</p>' +
              '<div class="ec-warn" id="ec-leasewarn" hidden>Enter at least one term and monthly payment to show the lease.</div></div>' +
            '</div>') +
          '</div>' +
          '<aside class="ec-card ec-side">' +
            '<div class="ec-kicker" id="ec-s-kick"></div>' +
            '<div class="ec-side-pay" id="ec-s-pay"></div>' +
            '<div id="ec-s-grid"></div>' +
            '<dl>' +
              '<dt>Total price</dt><dd id="ec-s-total"></dd>' +
              '<dt id="ec-s-tradel">Net trade</dt><dd id="ec-s-trade"></dd>' +
              '<dt id="ec-s-rebl">Rebate</dt><dd id="ec-s-reb"></dd>' +
              '<dt id="ec-s-downl">Down payment</dt><dd id="ec-s-down"></dd>' +
              '<dt id="ec-s-finl">Amount financed</dt><dd id="ec-s-fin"></dd>' +
              '<dt>Rate</dt><dd id="ec-s-rate"></dd>' +
              '<dt id="ec-s-terml">Term</dt><dd id="ec-s-term"></dd>' +
              '<dt id="ec-s-lsl">Lease</dt><dd id="ec-s-ls"></dd>' +
            '</dl>' +
            '<button type="button" class="ec-btn ec-btn--acc ec-btn--block" id="ec-copy">Copy customer link</button>' +
            '<button type="button" class="ec-btn ec-btn--light ec-btn--block" id="ec-desk">Copy desking link</button>' +
            '<button type="button" class="ec-btn ec-btn--light ec-btn--block" id="ec-print">Print this offer</button>' +
            '<a class="ec-btn ec-btn--light ec-btn--block" id="ec-prev" target="_blank" rel="noopener">Preview customer view</a>' +
            '<div class="ec-warn ec-namewarn" id="ec-namewarn" hidden>Enter the customer\'s first and last name first.</div>' +
            '<p class="ec-fine">Copying a link or printing sends the quote to your webhook. Preview and desk views never send alerts. Each new version of a deal gets its own quote ID.</p>' +
            '<p class="ec-fine" id="ec-idline"></p>' +
          '</aside>' +
        '</div>' +
        (isHttps(STORE_URL) ? '<p class="ec-fine ec-footnote">All quotes will be deleted after 90 days.</p>' +
          '<div class="ec-codehelp"><button type="button" class="ec-linkbtn" id="ec-codelink" aria-expanded="false">Forgot your saved quotes code?</button>' +
          '<form class="ec-codeform" id="ec-codeform" hidden novalidate><label class="ec-field">Email my code to' +
          '<input id="ec-codeemail" type="email" autocomplete="email" placeholder="you@yourstore.com" maxlength="254"></label>' +
          '<button type="submit" class="ec-btn ec-btn--ghost" id="ec-codesend">Email my code</button></form>' +
          '<p class="ec-fine" id="ec-codemsg" aria-live="polite"></p></div>' : '') +
      '</div>';

    const $ = s => root.querySelector(s);
    const termSel = $('#ec-term');

    function applyTax() {
      const auto = d.at === '1';
      const info = $('#ec-taxinfo'), btn = $('#ec-taxtoggle'), input = $('[data-k="tx"]');
      btn.textContent = auto ? 'Enter tax by hand' : 'Calculate tax from customer ZIP';
      const r = auto ? autoTax() : null;
      const locked = !!(r && r.lines);
      input.readOnly = locked;
      input.classList.toggle('ec-ro', locked);
      if (!auto) { info.innerHTML = ''; return; }
      if (!r && TAX.failed) { info.innerHTML = '<span class="ec-warn">Tax rates could not load. Enter the tax by hand.</span>'; return; }
      if (!r) { info.innerHTML = '<span class="ec-fine">Loading tax rates...</span>'; return; }
      if (r.error) { info.innerHTML = '<span class="ec-fine">' + esc(r.error) + '</span>'; return; }
      if (num(d.tx) !== r.tax) { d.tx = r.tax; }
      if (document.activeElement !== input) input.value = r.tax ? r.tax.toFixed(2) : '0';
      info.innerHTML = '<b>Estimated ' + esc(r.state) + ' tax ' + money(r.tax) + '</b>' + r.lines.map(l => '<br>' + esc(l)).join('') +
        (r.notes.length ? '<br><span class="ec-fine">' + r.notes.map(esc).join(' ') + '</span>' : '') +
        '<br><span class="ec-fine">Estimate from ' + esc(TAX.rules._rates || 'current rate tables') + '. Confirm before contracting.</span>';
    }
    TAX.onLoad = () => refresh();

    /* offers added to the rebate; typing in the rebate field clears them */
    const picked = new Map();
    let offersSig = '';
    function offerHtml(o, fit) {
      const value = o.type === 'apr' ? (o.apr != null ? pct(o.apr) + ' APR' + (o.termMonths ? ', up to ' + o.termMonths + ' mo' : '') : '') : o.amount ? money(o.amount) : '';
      const meta = [fit === 1 && o.models.length ? 'Check the model: ' + o.models.join(', ') : '', o.eligibility, o.combinable, o.end ? 'Ends ' + o.end : ''].filter(Boolean).join(' | ');
      const source = /^https:\/\//.test(o.sourceUrl) ? ' <a href="' + esc(o.sourceUrl) + '" target="_blank" rel="noopener">Source</a>' : '';
      let btn = '';
      if (o.type === 'apr' && o.apr != null) btn = '<button type="button" class="ec-textbtn" data-offer-apr="' + esc(o.id) + '">' + (d.rm === 't' ? 'Use this rate (switches to a fixed rate)' : 'Use this rate') + '</button>';
      else if ((o.type === 'cash' || o.type === 'bonus') && o.amount) btn = '<button type="button" class="ec-textbtn" data-offer="' + esc(o.id) + '">' + (picked.has(o.id) ? 'Remove from rebate' : 'Add to rebate') + '</button>';
      return '<div class="ec-fo' + (picked.has(o.id) ? ' on' : '') + '">' + (value ? '<span class="ec-amt">' + esc(value) + '</span>' : '') + '<b>' + esc(o.title) + '</b>' +
        (meta ? '<br><span class="ec-fine">' + esc(meta) + '</span>' : '') +
        '<details><summary>Fine print</summary>' + esc(o.finePrint || 'See the manufacturer\'s offer page.') + source + '</details>' + btn + '</div>';
    }
    function applyOffers() {
      const box = $('#ec-offers');
      if (!box) return;
      const r = vehicleOffers();
      const sig = JSON.stringify([d.mk, d.yr, d.md, d.tr, d.rm, [...picked.keys()], !!r, r && r.error, r && r.brand && !!OFFERS.brands[r.brand]]);
      if (sig === offersSig) return;
      offersSig = sig;
      if (!r) { box.innerHTML = '<span class="ec-fine">Loading factory offers...</span>'; return; }
      if (r.error) { box.innerHTML = '<span class="ec-fine">' + esc(r.error) + '</span>'; return; }
      const head = '<b>' + esc(r.name) + ' factory offers</b> <span class="ec-fine">checked ' + esc(r.updated) + '</span>';
      const list = r.matches.length ? r.matches.map(x => offerHtml(x.o, x.fit)).join('') : '<p class="ec-fine">No current ' + esc(r.name) + ' offers match this year and model.</p>';
      const more = r.others.length ? '<details><summary>' + r.others.length + ' other ' + esc(r.name) + ' offers</summary>' + r.others.map(o => offerHtml(o, 0)).join('') + '</details>' : '';
      box.innerHTML = head + list + more + '<p class="ec-fine">From the manufacturer\'s public offer pages. Confirm the program, dates and eligibility before contracting.</p>';
    }
    OFFERS.onLoad = () => refresh();
    function offerById(id) {
      const r = vehicleOffers();
      return r && r.brand ? OFFERS.brands[r.brand].offers.find(o => o.id === id) : null;
    }

    function refresh() {
      applyTax();
      applyOffers();
      termSel.innerHTML = d.tm.map(t => '<option value="' + t + '" ' + (t === d.t ? 'selected' : '') + '>' + t + ' months</option>').join('');
      const grid = isGrid();
      root.querySelectorAll('[data-pm]').forEach(b => b.classList.toggle('on', b.dataset.pm === d.pm));
      const sliderBtn = root.querySelector('[data-rm="t"]');
      if (sliderBtn) sliderBtn.hidden = grid;
      $('#ec-rmseg').classList.toggle('ec-seg--2', SUBPRIME || grid);
      $('#ec-rm-p').textContent = grid ? 'The grid uses one fixed rate. Choose whether the customer sees it.' : 'Choose how the rate works on the customer\'s quote.';
      $('#ec-term-h').textContent = grid ? 'Payment grid' : 'Finance term';
      $('#ec-term-p').textContent = grid ? 'Pick 3 terms and 3 down payments. The calculator fills in all 9 payments at your rate.'
        : 'Check the terms your customer can choose. Check only one to lock the term.';
      $('#ec-pm-a').hidden = grid;
      $('#ec-pm-g').hidden = !grid;
      $('#ec-dp-wrap').hidden = grid;
      const gridWarn = [
        new Set(d.gt).size < 3 ? 'Two terms are the same.' : '',
        new Set(d.gd).size < 3 ? 'Two down payments are the same.' : '',
        d.gd.some(v => v > maxDown()) ? 'A down payment is more than the amount being financed, so it is capped at ' + money(maxDown()) + '.' : ''
      ].filter(Boolean).join(' ');
      $('#ec-gridwarn').hidden = !grid || !gridWarn;
      $('#ec-gridwarn').textContent = gridWarn;
      $('#ec-s-kick').textContent = grid ? 'Payment grid' : 'Estimated payment';
      $('#ec-s-pay').hidden = grid;
      $('#ec-s-grid').hidden = !grid;
      $('#ec-print').hidden = !grid;
      $('#ec-s-grid').innerHTML = grid ? gridHtml(GRID_START, false) + '<p class="ec-fine">Monthly payments. The customer starts on the highlighted one.</p>' : '';
      ['down', 'fin', 'term'].forEach(k => { $('#ec-s-' + k + 'l').hidden = $('#ec-s-' + k).hidden = grid; });
      root.querySelectorAll('[data-rm]').forEach(b => b.classList.toggle('on', b.dataset.rm === d.rm));
      if ($('#ec-rm-t')) $('#ec-rm-t').hidden = d.rm !== 't';
      $('#ec-rm-f').hidden = d.rm === 't';
      $('#ec-ralabel').textContent = d.rm === 'h' ? 'APR % used for the payment (not shown to customer)' : 'APR % shown to the customer';
      $('#ec-s-pay').innerHTML = money(monthly()) + '<small>/mo</small>';
      $('#ec-s-total').textContent = money(total());
      $('#ec-s-rebl').hidden = $('#ec-s-reb').hidden = !hasRebate();
      $('#ec-s-reb').textContent = '-' + money(rebate());
      $('#ec-s-fin').textContent = money(financed());
      $('#ec-s-rate').textContent = pct(rate()) + (d.rm === 't' ? ' at ' + d.cs : d.rm === 'h' ? ' (hidden)' : '');
      $('#ec-s-term').textContent = d.t + ' months';
      if ($('#ec-lease-fields')) {
        $('#ec-lease-fields').hidden = d.ls !== '1';
        $('#ec-leasewarn').hidden = d.ls !== '1' || leaseTerms().length > 0;
      }
      $('#ec-s-lsl').hidden = $('#ec-s-ls').hidden = !hasLease();
      $('#ec-s-ls').innerHTML = leaseTerms().map(([t, p]) => money(leasePay(t, p)) + '/mo &middot; ' + t + ' mo').join('<br>');
      const nt = netTrade();
      $('#ec-s-tradel').textContent = nt >= 0 ? 'Trade equity' : 'Negative equity';
      $('#ec-s-trade').textContent = (nt < 0 ? '+' : '-') + money(Math.abs(nt));
      $('#ec-s-tradel').hidden = $('#ec-s-trade').hidden = !hasTrade();
      $('#ec-s-down').textContent = '-' + money(down());
      const call = $('#ec-tradecall');
      call.hidden = !hasTrade();
      call.className = 'ec-callout ' + (nt > 0 ? 'pos' : nt < 0 ? 'neg' : '');
      call.textContent = nt > 0 ? 'Trade equity of ' + money(nt) + ' lowers the amount financed.'
        : nt < 0 ? 'Negative equity of ' + money(-nt) + ' is added to the amount financed.'
        : 'Trade allowance and balance owed are even. No change to the amount financed.';
      const tax = $('[data-k="tx"]');
      const taxPct = num(d.tx) > 0 && num(d.tx) < 100 && num(d.pr) > 5000;
      $('#ec-taxwarn').hidden = !taxPct;
      if (tax) tax.classList.toggle('ec-bad', taxPct);
      $('#ec-prev').href = linkFor('preview');
      $('#ec-idline').textContent = 'Current quote ID: ' + d.id;
      root.style.setProperty('--acc', validColor(d.ac) ? d.ac : '#d70015');
    }

    const saved = $('#ec-saved');
    let savedTimer = 0;
    function flashSaved() {
      if (!saved) return;
      saved.hidden = false;
      clearTimeout(savedTimer);
      savedTimer = setTimeout(() => { saved.hidden = true; }, 1500);
    }

    /* 'change' covers browser autofill and password managers that skip 'input' */
    root.querySelectorAll('input[data-k]').forEach(el => {
      const onEdit = () => {
        const k = el.dataset.k;
        d[k] = NUM.includes(k) ? num(el.value, 0) : el.value;
        if (k === 'cs') d.cs = Math.min(850, Math.max(300, num(el.value, 720)));
        if (k === 'rb') picked.clear();
        /* a different vehicle drops the offers picked for the last one */
        if (['mk', 'yr', 'md', 'tr'].includes(k) && picked.size) {
          if (num(d.rb) === [...picked.values()].reduce((a, b) => a + b, 0)) { d.rb = 0; $('[data-k="rb"]').value = ''; }
          picked.clear();
        }
        if (PROFILE.includes(k)) { saveProfile(); flashSaved(); }
        refresh();
      };
      el.addEventListener('input', onEdit);
      el.addEventListener('change', onEdit);
    });
    $('#ec-taxtoggle').addEventListener('click', () => { d.at = d.at === '1' ? '' : '1'; saveProfile(); refresh(); });
    if ($('#ec-offers')) $('#ec-offers').addEventListener('click', e => {
      const btn = e.target.closest('[data-offer],[data-offer-apr]');
      const o = btn && offerById(btn.dataset.offer || btn.dataset.offerApr);
      if (!o) return;
      if (btn.dataset.offer) {
        if (picked.has(o.id)) picked.delete(o.id); else picked.set(o.id, o.amount);
        d.rb = [...picked.values()].reduce((a, b) => a + b, 0);
        $('[data-k="rb"]').value = d.rb || '';
      } else {
        d.ra = o.apr;
        $('[data-k="ra"]').value = o.apr;
        if (d.rm === 't') { d.rm = 'f'; saveProfile(); }
        if (o.termMonths && TERMS.includes(o.termMonths) && !isGrid()) {
          if (!d.tm.includes(o.termMonths)) { d.tm = TERMS.filter(t => t === o.termMonths || d.tm.includes(t)); root.querySelector('[data-term="' + o.termMonths + '"]').checked = true; }
          d.t = o.termMonths;
        }
      }
      refresh();
    });
    root.querySelectorAll('select[data-k]').forEach(el => el.addEventListener('change', () => {
      d[el.dataset.k] = el.value;
      if (PROFILE.includes(el.dataset.k)) { saveProfile(); flashSaved(); }
      refresh();
    }));
    root.querySelectorAll('input[data-tier]').forEach(el => {
      el.addEventListener('input', () => { d.rt[+el.dataset.tier] = num(el.value, 0); saveProfile(); refresh(); });
    });
    root.querySelectorAll('[data-rm]').forEach(b => {
      b.addEventListener('click', () => { d.rm = b.dataset.rm; saveProfile(); refresh(); });
    });
    root.querySelectorAll('[data-pm]').forEach(b => {
      b.addEventListener('click', () => { d.pm = b.dataset.pm; if (isGrid() && d.rm === 't') d.rm = 'f'; saveProfile(); refresh(); });
    });
    root.querySelectorAll('select[data-gt]').forEach(el => {
      el.addEventListener('change', () => { d.gt[+el.dataset.gt] = num(el.value, d.gt[+el.dataset.gt]); saveProfile(); refresh(); });
    });
    root.querySelectorAll('input[data-gd]').forEach(el => {
      const onEdit = () => { d.gd[+el.dataset.gd] = Math.max(0, num(el.value, 0)); saveProfile(); refresh(); };
      el.addEventListener('input', onEdit);
      el.addEventListener('change', onEdit);
    });
    root.querySelectorAll('input[data-term]').forEach(el => {
      el.addEventListener('change', () => {
        const al = TERMS.filter(t => root.querySelector('[data-term="' + t + '"]').checked);
        if (!al.length) { el.checked = true; return; }
        d.tm = al; d.t = closest(d.t, al); refresh();
      });
    });
    termSel.addEventListener('change', () => { d.t = num(termSel.value, d.tm[0]); refresh(); });
    if ($('#ec-ls')) $('#ec-ls').addEventListener('change', e => { d.ls = e.target.checked ? '1' : ''; refresh(); });
    const codeLink = $('#ec-codelink');
    if (codeLink) {
      const form = $('#ec-codeform'), emailIn = $('#ec-codeemail'), send = $('#ec-codesend'), msg = $('#ec-codemsg');
      codeLink.onclick = () => {
        form.hidden = !form.hidden;
        codeLink.setAttribute('aria-expanded', form.hidden ? 'false' : 'true');
        if (!form.hidden) emailIn.focus();
      };
      form.onsubmit = async e => {
        e.preventDefault();
        const email = emailIn.value.trim();
        if (!EMAIL_RE.test(email)) { msg.textContent = 'Enter a valid email address.'; emailIn.focus(); return; }
        send.disabled = true;
        msg.textContent = 'Sending...';
        msg.textContent = await requestCodeEmail(email);
        send.disabled = false;
      };
    }
    const forget = $('#ec-forget');
    if (forget) forget.onclick = () => { store.clear(); PROFILE.forEach(k => { d[k] = clone(DEF[k]); }); Object.keys(CFG_KEY).forEach(k => { if (isLocked(k)) d[k] = cfg(k); }); builder(); };
    /* a quote needs the customer's first and last name before it is sent, copied or printed */
    function nameReady() {
      const missing = ['fn', 'ln'].filter(k => !String(d[k] || '').trim());
      ['fn', 'ln'].forEach(k => { const el = $('[data-k="' + k + '"]'); if (el) el.classList.toggle('ec-bad', missing.includes(k)); });
      $('#ec-namewarn').hidden = !missing.length;
      if (missing.length) {
        const el = $('[data-k="' + missing[0] + '"]');
        if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
      }
      return !missing.length;
    }
    /* quote_created and quote_printed go out once per quote version and source, so copying the same link twice does not repeat the alert */
    const sent = new Set();
    function created(event, source) {
      const key = event + '|' + source + '|' + d.id;
      if (sent.has(key)) return;
      sent.add(key);
      hook(event, null, { quote_source: source });
    }
    function copyLinkButton(btn, mode, source) {
      const label = btn.textContent;
      btn.onclick = () => {
        if (!nameReady()) return;
        const url = linkFor(mode);
        created('quote_created', source);
        const done = () => { btn.textContent = 'Link copied'; setTimeout(() => { btn.textContent = label; }, 2000); };
        (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(done).catch(() => { window.prompt('Copy this link:', url); });
        refresh();
      };
    }
    copyLinkButton($('#ec-copy'), 'send', 'customer_link');
    copyLinkButton($('#ec-desk'), 'desk', 'desk_link');
    $('#ec-print').onclick = () => {
      if (!isGrid() || !nameReady()) return;
      linkFor('send');
      created('quote_printed', 'print');
      savePdf(true, isGrid());
      refresh();
    };
    root.querySelectorAll('[data-k="fn"],[data-k="ln"]').forEach(el => el.addEventListener('input', () => {
      if (!$('#ec-namewarn').hidden && d.fn.trim() && d.ln.trim()) nameReady();
    }));
    refresh();
  }

  /* ================= CUSTOMER OFFER ================= */
  function copyText(text, btn, label) {
    const done = () => { if (btn) { btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = label; }, 2000); } };
    if (navigator.clipboard) { navigator.clipboard.writeText(text).then(done).catch(() => fallbackCopy(text, done)); }
    else fallbackCopy(text, done);
  }
  function fallbackCopy(text, done) {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); done(); } catch (e) { window.prompt('Copy your quote:', text); }
    t.remove();
  }

  /* sms: links only work on phones and tablets, so text buttons are shown there only */
  const IS_MOBILE = /Android|iPhone|iPad|iPod|Mobile|Silk|Kindle|BlackBerry|Opera Mini|IEMobile/i.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const canText = () => !!d.sc && !DESK && IS_MOBILE;
  const smsTo = deal => 'sms:' + String(d.sc || '').replace(/[^0-9+]/g, '') + '?&body=' + encodeURIComponent(
    'Hi ' + (d.sp || 'there') + ', this is ' + (customerName() || 'your customer') + '. I would like to move forward on the ' + (vehicle() || 'vehicle') + ' ' + deal + '. Quote #' + d.id + '.');
  const smsHref = () => smsTo('at ' + money(monthly()) + '/mo with ' + money(down()) + ' down for ' + term() + ' months');
  const leaseSmsHref = (t, p) => smsTo('lease: ' + leaseOffer(t, p));

  /* sign adds the "Lock in Your Deal" signature block for offers printed at the dealership.
     worksheet prints every grid payment with none chosen, so the salesperson can walk the customer through all of them. */
  function printable(sign, worksheet) {
    const logo = d.dl ? '<img src="' + esc(d.dl) + '" alt="" onerror="this.remove()">' : '';
    const acc = validColor(d.ac) ? d.ac : '#d70015';
    const r = rowsHtml(rows(worksheet));
    const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const det = [d.st ? 'Stock #' + d.st : '', miles(), d.id ? 'Quote #' + d.id : ''].filter(Boolean).join('  |  ');
    const details = detailSections().map(([h, list]) => '<div><h4>' + esc(h) + '</h4><table>' + rowsHtml(list) + '</table></div>').join('');
    const signBlock = sign
      ? '<section class="sign"><h3>Lock in Your Deal</h3><p>By signing, I confirm I reviewed this preliminary offer and want ' + esc(dealerName()) +
        ' to work toward final terms. This is not a contract, a credit application, or a commitment to finance or sell.</p>' +
        (worksheet ? '<div class="lines"><div><span></span>Down payment chosen</div><div><span></span>Term chosen</div><div class="date"><span></span>Monthly payment</div></div>' : '') +
        '<div class="lines"><div><span></span>Customer printed name</div><div><span></span>Customer signature</div><div class="date"><span></span>Date</div></div></section>'
      : '';
    return '<!doctype html><html><head><meta charset="utf-8"><title>' + esc(dealerName() + ' offer ' + (vehicle() || '') + (customerName() ? ' for ' + customerName() : '')) + '</title>' +
      '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;800;900&display=swap" rel="stylesheet">' +
      '<style>body{font-family:Inter,Arial,sans-serif;color:#0b0b0d;margin:40px;max-width:720px}header{display:flex;align-items:center;gap:16px;border-bottom:3px solid #0b0b0d;padding-bottom:16px}header img{max-height:84px;max-width:270px;object-fit:contain}h1{font-size:22px;margin:0}header p{margin:2px 0 0;color:#6e6e73;font-size:13px}h2{font-size:30px;letter-spacing:-.03em;margin:28px 0 4px}.sub{color:#6e6e73;margin:0 0 22px}table{width:100%;border-collapse:collapse;font-size:15px}td{padding:10px 0;border-bottom:1px solid #e3e3e8}td:last-child{text-align:right;font-weight:700}tr.ec-strong td{font-weight:800}tr.ec-final td{font-size:22px;font-weight:900;color:' + acc + ';border-bottom:3px solid ' + acc + '}.rep{margin-top:22px;font-size:15px}.flag{background:#fdecee;color:#a1000f;padding:10px 14px;border-radius:10px;font-weight:600;font-size:13px;margin-top:16px}.disc{font-size:10px;line-height:1.6;color:#6e6e73;margin-top:26px}h3{font-size:20px;margin:28px 0 6px}.ec-gtab th,.ec-gtab td{text-align:center;padding:8px 4px;border-bottom:1px solid #e3e3e8;font-weight:700}.ec-gtab tbody th{text-align:left}.ec-gtab td.on{color:' + acc + ';font-weight:900;font-size:17px}' +
      '.details{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px 24px;margin:0 0 18px}h4{font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6e6e73;margin:10px 0 0}.details td{padding:5px 0;font-size:13px}.details td:first-child{color:#6e6e73;padding-right:10px}' +
      '.sign{margin-top:26px;border:2px solid #0b0b0d;border-radius:12px;padding:16px 20px;break-inside:avoid}.sign h3{margin:0 0 6px}.sign p{font-size:12px;color:#3a3a3c;margin:0}.lines{display:grid;grid-template-columns:1fr 1fr 150px;gap:22px;margin-top:34px;font-size:11px;color:#6e6e73}.lines span{display:block;border-bottom:1px solid #0b0b0d;height:26px;margin-bottom:4px}' +
      '.opts{break-before:page}.opts .ec-gtab{break-inside:avoid}.opts h3{margin-top:0}' +
      '@page{margin:14mm}</style></head><body>' +
      '<header>' + logo + '<div><h1>' + esc(dealerName()) + '</h1><p>' + (sign ? 'Preliminary offer' : 'Personalized vehicle offer') + ' &middot; ' + esc(date) + '</p></div></header>' +
      (MODIFIED ? '<div class="flag">This offer link was changed after it was sent. The dealer will confirm all numbers.</div>' : '') +
      '<h2>' + esc(customerName() ? customerName() + '\'s ' : 'Your ') + esc(vehicle() || 'vehicle') + '</h2><p class="sub">' + esc(det) + '</p>' +
      (details ? '<div class="details">' + details + '</div>' : '') +
      '<table>' + r + '</table>' +
      (isGrid() ? '<section class="opts"><h3>' + (worksheet ? 'Payment options' : 'All payment options') + '</h3>' + gridHtml(worksheet ? null : gridSel, false) +
        '<p class="sub" style="margin-top:8px">Estimated monthly payments' + (d.rm === 'h' ? '' : ' at ' + pct(rate()) + ' APR') +
        (worksheet ? '. Circle the payment that works best for you.' : '. Your choice is highlighted.') + '</p></section>' : '') +
      (hasLease() ? '<h3>Lease option</h3><table>' + rowsHtml(leaseRows()) + '</table>' : '') +
      ((d.sp || d.de) ? '<p class="rep">Questions? Contact ' + esc(d.sp || dealerName()) + (d.sc ? ' at ' + esc(d.sc) : d.de ? ' at ' + esc(d.de) : '') + '.</p>' : '') +
      signBlock +
      '<p class="disc"><strong>Important financing estimate disclosure</strong><br>' + esc(disclaimer(sign)) + '</p></body></html>';
  }

  /* optional header bar color from CONFIG.headerColor; text turns light on dark colors */
  function barStyle() {
    const c = String(CONFIG.headerColor || '').trim();
    if (!validColor(c)) return '"';
    const h = c.length === 4 ? c.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3') : c;
    const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    const dark = (0.299 * r + 0.587 * g + 0.114 * b) < 140;
    return (dark ? ' ec-bar--dark' : '') + '" style="background:' + c + '"';
  }

  /* sign adds the preliminary offer terms for the signed printout */
  function disclaimer(sign) {
    return (sign ? 'This is a preliminary quote only. It is not a retail installment sales contract, a lease agreement, a credit application, or a commitment by ' +
      dealerName() + ' or any lender to extend credit, sell or lease the vehicle. All financing, payments, rates, terms, down payments and trade values are subject to credit approval and lender terms. ' +
      'A signature on this page only acknowledges that the customer reviewed this estimate and does not obligate the customer, ' + dealerName() + ' or any lender. ' +
      'Final terms are only those stated in a fully signed contract. ' : '') +
      (SUBPRIME ? 'All payments are subject to lender approval. ' : '') + 'This estimate is for informational purposes only and is not an offer to finance, a credit decision, or a guarantee of financing. ' +
      'It is based on the APR, term, down payment, rebates, vehicle price, trade values, taxes and fees shown. Actual payment, APR, amount financed, required down payment, ' +
      'rebate eligibility, trade values, taxes, fees, lender terms, vehicle price and availability may change based on credit approval, lender requirements, verification, final contract terms and prior sale. ' +
      (hasLease() ? 'Lease payments are estimates based on the lease down payment, term and annual mileage shown and are subject to credit approval and lender terms. ' +
        'Taxes, fees, and charges for excess mileage and wear may apply. Changing the lease down payment adjusts each estimate by the difference divided by the number of months. ' : '') +
      'Contact ' + dealerName() + ' to confirm all details before making a ' + (NO_LEASE ? 'purchase' : 'purchase or lease') + ' decision.';
  }

  function savePdf(sign, worksheet) {
    const w = window.open('', '_blank');
    if (!w) { window.print(); return; }
    w.document.open(); w.document.write(printable(sign === true, worksheet === true)); w.document.close();
    const imgs = Array.from(w.document.images).map(i => i.complete ? null : new Promise(res => { i.onload = i.onerror = res; }));
    Promise.all(imgs).then(() => setTimeout(() => { w.focus(); w.print(); }, 400));
  }

  function offer() {
    const logo = d.dl ? '<img src="' + esc(d.dl) + '" alt="' + esc(dealerName()) + ' logo" onerror="this.style.display=\'none\'">'
      : '<div class="ec-mark">' + esc(dealerName().charAt(0).toUpperCase()) + '</div>';
    const det = [d.st ? 'Stock #' + esc(d.st) : '', esc(miles()), d.id ? 'Quote #' + esc(d.id) : ''].filter(Boolean).join('  &middot;  ');

    let rateCtrl = '';
    if (d.rm === 't') rateCtrl =
      '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Credit score</span><b id="ec-cs"></b></div>' +
      '<input id="ec-cs-r" type="range" min="500" max="850" step="10" value="' + d.cs + '"><div class="ec-fine" id="ec-cs-note"></div></div>';
    else if (d.rm === 'f') rateCtrl =
      '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Interest rate</span><b>' + pct(d.ra) + ' APR</b></div><div class="ec-fine">Rate set by ' + esc(dealerName()) + '</div></div>';

    const termCtrl = d.tm.length === 1
      ? '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Finance term</span><b>' + d.t + ' months</b></div><div class="ec-fine">Term set by ' + esc(dealerName()) + '</div></div>'
      : '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Finance term</span><b id="ec-tv"></b></div><div class="ec-terms">' + d.tm.map(t => '<button type="button" data-t="' + t + '">' + t + '</button>').join('') + '</div></div>';

    const gridCtrl = '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Choose your payment</span><b id="ec-gsel"></b></div>' +
      '<div id="ec-grid">' + gridHtml(gridSel, true) + '</div>' +
      '<div class="ec-fine">Estimated monthly payments. Each row is a down payment and each column is a term in months.</div></div>';

    const tradeCtrl = hasTrade()
      ? '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Your trade</span><b id="ec-trade-head"></b></div><div class="ec-tradebox">' +
        '<span>Trade allowance</span><b>' + money(d.ta) + '</b><span>Balance owed</span><b>' + money(d.tb) + '</b></div></div>'
      : '';

    const moneyInput = (id, label) => '<label class="ec-money">$<input id="' + id + '" class="ec-numin" type="number" inputmode="numeric" min="0" step="100" aria-label="' + label + '"></label>';
    const leaseCard = hasLease()
      ? '<div class="ec-card ec-lease"><div class="ec-lease-head"><h3>Lease option</h3>' + (leaseMiles() ? '<span>' + esc(leaseMiles()) + '</span>' : '') + '</div>' +
        '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Lease down payment</span>' + moneyInput('ec-ldv', 'Lease down payment') + '</div>' +
        '<input id="ec-ld-r" type="range" min="0" step="100"></div>' +
        (leaseTerms().length > 1 ? '<p class="ec-fine" style="margin-top:18px">Tap a lease to choose it.</p>' : '') +
        '<div class="ec-lterms">' + leaseTerms().map(([t], i) => '<button type="button" class="ec-lterm" data-lease="' + i + '" aria-pressed="false"><small>' + t + ' months</small><strong id="ec-lp' + i + '"></strong>' +
          '<span class="ec-fine">Estimated monthly lease payment</span></button>').join('') +
        '</div>' +
        '<div class="ec-lactions">' +
          (DESK ? '' : '<button type="button" class="ec-btn ec-btn--acc ec-btn--block" id="ec-llock">Lock in this lease</button>') +
          (canText() ? '<a class="ec-btn ec-btn--ghost ec-btn--block" id="ec-ltext" href="#">Text this lease to my salesperson</a>' : '') +
        '</div></div>'
      : '';

    const sections = detailSections();
    const detailsCard = sections.length
      ? '<div class="ec-card ec-details"><h3>Your deal details</h3><div class="ec-details-grid">' +
        sections.map(([h, list]) => '<div><h4>' + esc(h) + '</h4><table>' + rowsHtml(list) + '</table></div>').join('') + '</div></div>'
      : '';

    const rep = (d.sp || d.sc || d.de)
      ? '<div class="ec-card ec-rep"><h3>' + (d.sp ? 'Your salesperson' : 'Questions?') + '</h3><p>' +
        (d.sp ? '<b style="color:#0b0b0d">' + esc(d.sp) + '</b><br>' : '') + esc(dealerName()) +
        (d.sc ? '<br>' + esc(d.sc) : '') + (d.de ? '<br>' + esc(d.de) : '') + '</p>' +
        (canText() ? '<a class="ec-btn ec-btn--acc ec-btn--block" id="ec-text2" href="' + smsHref() + '">Text ' + esc(d.sp ? d.sp.split(' ')[0] : 'my salesperson') + '</a>' : '') +
        '</div>'
      : '';

    root.innerHTML =
      '<div class="ec-offer' + (DESK ? ' ec-desk' : '') + '">' +
        '<div class="ec-bar' + barStyle() + '>' + logo + '<b>' + esc(dealerName()) + '</b><span>Personalized vehicle offer</span></div>' +
        (MODIFIED ? '<div class="ec-alert">Heads up: this offer link was changed after it was sent. ' + esc(dealerName()) + ' will confirm all numbers with you.</div>' : '') +
        '<div class="ec-hero"><div><div class="ec-kicker">Hello, ' + esc(d.fn || 'there') + '</div>' +
          '<h1>Your ' + esc(vehicle() || 'next vehicle') + '.</h1><p class="ec-sub">' + det + '</p></div>' +
          '<div class="ec-total"><small>Total price</small><strong>' + money(total()) + '</strong><small>Price ' + money(d.pr) + '  &middot;  ' + (freight() ? 'Tax, fees, freight and setup ' : 'Tax and fees ') + money(num(d.tx) + num(d.fe) + freight()) + '</small></div></div>' +
        '<div class="ec-main">' +
          '<div class="ec-paybox">' +
            '<div class="ec-kicker">Your estimated payment</div>' +
            '<div class="ec-big" id="ec-pay"></div>' +
            (isGrid() ? '<p>Tap any payment in the grid to choose it.</p>' :
              '<p>Slide to the payment that works for you. Your down payment updates automatically.</p>' +
              '<label for="ec-pay-r"><span>Target monthly payment</span><span id="ec-pay-lbl"></span></label>' +
              '<input id="ec-pay-r" type="range" step="5">') +
            '<div class="ec-mini"><span>Down payment</span><b id="ec-m-down"></b>' +
              (hasRebate() ? '<span>Rebate</span><b>-' + money(rebate()) + '</b>' : '') +
              '<span>Amount financed</span><b id="ec-m-fin"></b>' +
              (d.rm !== 'h' ? '<span>APR</span><b id="ec-m-apr"></b>' : '') + '<span>Term</span><b id="ec-m-term"></b></div>' +
            (DESK ? '' :
              '<button type="button" class="ec-btn ec-btn--acc ec-btn--block" id="ec-lock">Lock in this payment</button>' +
              (canText() ? '<a class="ec-btn ec-btn--light ec-btn--block" id="ec-text" href="#">Text this deal to my salesperson</a>' : '')) +
            '<button type="button" class="ec-btn ec-btn--light ec-btn--block" id="ec-pdf">Save this offer as a PDF</button>' +
          '</div>' +
          '<div class="ec-controls">' + rateCtrl + (isGrid() ? gridCtrl : termCtrl +
            '<div class="ec-ctrl"><div class="ec-ctrl-head"><span>Down payment</span>' + moneyInput('ec-dv', 'Down payment') + '</div><input id="ec-down-r" type="range" min="0" step="100"></div>') +
            tradeCtrl +
          '</div>' +
        '</div>' +
        leaseCard +
        '<div id="ec-fallback-slot"></div>' +
        detailsCard +
        '<div class="ec-below">' +
          '<div class="ec-card ec-breakdown"><h3>Deal breakdown</h3><table id="ec-table"></table></div>' +
          rep +
        '</div>' +
        '<div class="ec-disc"><strong>Important financing estimate disclosure</strong><br>' + esc(disclaimer()) + '</div>' +
        '<div class="ec-powered"><img src="' + LOGO + '" alt="">Powered by RockstarAI</div>' +
      '</div>';

    const $ = s => root.querySelector(s);
    const payR = $('#ec-pay-r'), downR = $('#ec-down-r'), csR = $('#ec-cs-r'), dvIn = $('#ec-dv');
    const ldR = $('#ec-ld-r'), ldIn = $('#ec-ldv');
    let leaseSel = 0;
    /* the lease term the customer tapped, as [term, payment] */
    const chosenLease = () => leaseTerms()[leaseSel] || leaseTerms()[0];
    /* typed amounts are left alone while the box has focus and normalized when it loses focus */
    const syncInput = (el, v) => { if (el && document.activeElement !== el) el.value = Math.round(v); };

    function update() {
      if (!isGrid()) d.dp = down();
      const p = monthly();
      $('#ec-pay').innerHTML = money(p) + '<small> /mo</small>';
      if (payR) {
        const minP = pay(baseFinanced() - maxDown(), rate(), d.t);
        const maxP = pay(baseFinanced(), rate(), d.t);
        payR.min = Math.floor(minP / 5) * 5; payR.max = Math.max(+payR.min + 5, Math.ceil(maxP / 5) * 5);
        payR.value = Math.min(maxP, Math.max(minP, p));
        $('#ec-pay-lbl').textContent = money(p);
      }
      if (downR) {
        downR.max = Math.max(0, Math.floor(maxDown())); downR.value = d.dp;
        syncInput(dvIn, d.dp);
      }
      if (isGrid()) {
        root.querySelectorAll('[data-g]').forEach(b => b.parentElement.classList.toggle('on', b.dataset.g === gridSel.join(',')));
        $('#ec-gsel').textContent = term() + ' mo, ' + money(down()) + ' down';
      }
      $('#ec-m-down').textContent = money(down());
      $('#ec-m-fin').textContent = money(financed());
      if ($('#ec-m-apr')) $('#ec-m-apr').textContent = pct(rate());
      $('#ec-m-term').textContent = term() + ' months';
      if ($('#ec-tv')) $('#ec-tv').textContent = d.t + ' months';
      root.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', +b.dataset.t === d.t));
      if (csR) {
        const tier = TIERS[tierIdx()];
        $('#ec-cs').textContent = d.cs + '  ' + tier.label;
        $('#ec-cs-note').textContent = tier.label + ' credit (' + tier.range + ') estimated at ' + pct(rate()) + ' APR';
      }
      if ($('#ec-trade-head')) {
        const nt = netTrade();
        $('#ec-trade-head').textContent = nt >= 0 ? money(nt) + ' equity' : money(-nt) + ' owed over value';
      }
      $('#ec-table').innerHTML = rowsHtml(rows());
      const t1 = $('#ec-text'); if (t1) t1.href = smsHref();
      const t2 = $('#ec-text2'); if (t2) t2.href = smsHref();
      [payR, downR, csR].forEach(fill);
    }

    if (payR) payR.oninput = () => { d.dp = downFor(num(payR.value)); update(); };
    if (downR) {
      downR.oninput = () => { d.dp = num(downR.value); update(); };
      dvIn.addEventListener('input', () => { d.dp = num(dvIn.value, 0); update(); });
      dvIn.addEventListener('change', () => { dvIn.value = Math.round(d.dp); });
    }
    root.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => { gridSel = b.dataset.g.split(',').map(Number); update(); }; });

    function leaseUpdate() {
      leaseDownNow = leaseDown();
      ldR.max = leaseMaxDown(); ldR.value = leaseDownNow;
      syncInput(ldIn, leaseDownNow);
      leaseTerms().forEach(([t, p], i) => {
        $('#ec-lp' + i).innerHTML = money(leasePay(t, p)) + '<em> /mo</em>';
      });
      root.querySelectorAll('[data-lease]').forEach(b => {
        const on = +b.dataset.lease === leaseSel;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      const tx = $('#ec-ltext'); if (tx) tx.href = leaseSmsHref(...chosenLease());
      fill(ldR);
    }

    function requestLease([t, p]) {
      const text = 'I want this lease: ' + leaseOffer(t, p) + '.\n\n' + summaryText();
      hook('lease_requested', [t, p]);
      if (d.de) {
        const subj = encodeURIComponent('I want to lease: ' + (vehicle() || 'vehicle') + ', ' + t + ' months' + (d.id ? ' (Quote #' + d.id + ')' : ''));
        location.href = 'mailto:' + encodeURIComponent(d.de) + '?subject=' + subj + '&body=' + encodeURIComponent(text + '\n\nPlease contact me to finalize this lease.');
      }
      setTimeout(() => showFallback(text, ''), 900);
    }

    if (ldR) {
      ldR.oninput = () => { leaseDownNow = num(ldR.value); leaseUpdate(); };
      ldIn.addEventListener('input', () => { leaseDownNow = num(ldIn.value, 0); leaseUpdate(); });
      ldIn.addEventListener('change', () => { ldIn.value = Math.round(leaseDown()); });
      root.querySelectorAll('[data-lease]').forEach(b => { b.onclick = () => { leaseSel = +b.dataset.lease; leaseUpdate(); }; });
      const llock = $('#ec-llock'); if (llock) llock.onclick = () => requestLease(chosenLease());
      const ltext = $('#ec-ltext'); if (ltext) ltext.addEventListener('click', () => hook('text_clicked', chosenLease()));
      leaseUpdate();
    }
    if (csR) csR.oninput = () => { d.cs = num(csR.value, 720); update(); };
    root.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => { d.t = num(b.dataset.t); update(); }; });
    $('#ec-pdf').onclick = () => savePdf(DESK);

    const lock = $('#ec-lock');
    if (lock) lock.onclick = () => {
      hook('quote_requested');
      if (d.de) {
        const subj = encodeURIComponent('I want to lock in my offer: ' + (vehicle() || 'vehicle') + (d.id ? ' (Quote #' + d.id + ')' : ''));
        const body = encodeURIComponent(summaryText() + '\n\nPlease contact me to finalize this deal.');
        location.href = 'mailto:' + encodeURIComponent(d.de) + '?subject=' + subj + '&body=' + body;
      }
      setTimeout(() => showFallback(summaryText(), canText() ? smsHref() : ''), 900);
    };
    root.querySelectorAll('#ec-text,#ec-text2').forEach(a => a.addEventListener('click', () => hook('text_clicked')));

    /* sms is the pre-filled text link for this request, or '' to offer copy and email only */
    function showFallback(text, sms) {
      const slot = $('#ec-fallback-slot');
      slot.innerHTML = '<div class="ec-card ec-fallback"><h3>' + (d.de ? 'Did your email open?' : 'Send your offer to the dealer') + '</h3>' +
        '<p>' + (d.de ? 'If your email app did not open, copy your offer and send it to <b style="color:#0b0b0d">' + esc(d.de) + '</b>' : 'Copy your offer and send it to ' + esc(dealerName())) +
        (sms ? ', or text it straight to ' + esc(d.sp || 'your salesperson') + '.' : '.') + '</p>' +
        '<div class="ec-actions"><button type="button" class="ec-btn ec-btn--acc" id="ec-copyq">Copy my offer</button>' +
        (sms ? '<a class="ec-btn ec-btn--ghost" href="' + sms + '">Text ' + esc(d.sp ? d.sp.split(' ')[0] : 'my salesperson') + '</a>' : '') +
        (d.de ? '<a class="ec-btn ec-btn--ghost" href="mailto:' + esc(d.de) + '">Email ' + esc(dealerName()) + '</a>' : '') + '</div></div>';
      const c = $('#ec-copyq');
      c.onclick = () => copyText(text, c, 'Copy my offer');
      slot.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    update();

    /* quote opened alert: once per browser session per quote */
    try {
      const key = 'rsec-opened-' + d.id;
      if (!sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); hook('quote_opened'); }
    } catch (e) { hook('quote_opened'); }
  }

  function invalid() {
    root.innerHTML = '<div class="ec-offer"><div class="ec-empty"><h1>This offer link is incomplete.</h1>' +
      '<p>Part of the link may have been cut off. Please ask your salesperson to send it again.</p></div>' +
      '<div class="ec-powered"><img src="' + LOGO + '" alt="">Powered by RockstarAI</div></div>';
  }

  try {
    if (PAGE_MODE === 'builder') builder();
    else if (d) offer();
    else invalid();
  } catch (e) {
    root.innerHTML = '<div style="font:15px/1.5 Arial,sans-serif;max-width:640px;margin:40px auto;padding:20px 24px;border:2px solid #d70015;border-radius:14px">' +
      '<b>The calculator hit an error.</b><br>Please send this message to Rockstar support: ' + esc(e && e.message) + '</div>';
  }
})();

  }

  fetch(BASE + '/clients/' + client + '.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error('settings ' + r.status); return r.json(); })
    .then(function (cfg) { delete cfg.label; start(cfg); })
    .catch(function (e) { fail('The calculator settings for "' + client + '" could not be loaded (' + (e && e.message) + '). Refresh the page. If it keeps happening, tell Rockstar support.'); });
})();
