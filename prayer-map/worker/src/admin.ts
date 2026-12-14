/**
 * The moderation page Mat and Dara open from the church HighLevel sidebar (a Custom Menu Link to /admin?key=...).
 * It lists every pin with the private details and lets them approve, hide, show or delete one.
 */
export const adminPage = (): string => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Prayer Map moderation</title>
<style>
:root{--navy:#1d2a44;--gold:#c8a24a;--red:#b3262d;--cream:#f4efe6;--blue:#3c5a8c}
*{box-sizing:border-box}body{margin:0;font:15px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;background:var(--cream);color:var(--navy)}
header{background:var(--navy);color:#fff;padding:18px 24px;border-bottom:5px solid var(--gold);display:flex;align-items:center;gap:16px;flex-wrap:wrap}
h1{margin:0;font:700 22px/1 Oswald,Impact,sans-serif;letter-spacing:1px;text-transform:uppercase}
.tabs{display:flex;gap:6px;flex-wrap:wrap;margin-left:auto}.tabs button{border:0;background:rgba(255,255,255,.12);color:#fff;padding:8px 12px;font-weight:700;cursor:pointer}
.tabs button.on{background:var(--gold);color:var(--navy)}main{padding:20px 24px;max-width:1200px;margin:0 auto}
.empty{padding:40px;text-align:center;color:#666}table{width:100%;border-collapse:collapse;background:#fff}
th,td{padding:10px;border-bottom:1px solid #e6dfd2;text-align:left;vertical-align:top}th{background:#efe7d8;font-size:12px;text-transform:uppercase;letter-spacing:.5px}
.pill{display:inline-block;padding:2px 8px;font-size:12px;font-weight:700;color:#fff}.live{background:#2e7d4f}.held{background:var(--red)}.hidden{background:#777}.done{background:var(--blue)}
.why{color:var(--red);font-size:13px}.btns{display:flex;gap:6px;flex-wrap:wrap}.btns button{border:0;padding:6px 10px;font-weight:700;cursor:pointer;color:#fff}
.approve,.show{background:#2e7d4f}.hide{background:#777}.delete{background:var(--red)}.muted{color:#777;font-size:13px}
#gate{max-width:420px;margin:60px auto;background:#fff;padding:24px}#gate input{width:100%;padding:10px;font-size:16px;margin:10px 0}
#gate button{background:var(--navy);color:#fff;border:0;padding:10px 16px;font-weight:700}
</style></head><body>
<header><h1>🙏 Prayer Map</h1><div class="tabs" id="tabs"></div></header>
<main id="main"></main>
<script>
(function(){
  var params=new URLSearchParams(location.search);
  var key=params.get('key')||sessionStorage.getItem('pmKey')||'';
  var main=document.getElementById('main'),tabs=document.getElementById('tabs');
  var pins=[],now=Date.now(),tab='held';
  var TABS=[['held','Needs review'],['live','Live now'],['done','Finished'],['hidden','Hidden'],['all','All']];
  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function when(ms){return new Date(ms).toLocaleString('en-US',{timeZone:'America/Chicago',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});}
  function group(p){if(p.status==='held')return 'held';if(p.status==='hidden')return 'hidden';return p.endsAt>now?'live':'done';}
  function gate(msg){tabs.innerHTML='';main.innerHTML='<form id="gate"><strong>Prayer Map moderation</strong><p class="muted">'+(msg||'Enter the moderation key.')+'</p><input id="k" type="password" autocomplete="off"><button>Open</button></form>';
    document.getElementById('gate').onsubmit=function(e){e.preventDefault();key=document.getElementById('k').value.trim();load();};}
  function load(){
    if(!key){gate();return;}
    fetch('/admin/api/pins',{headers:{'x-admin-key':key}}).then(function(r){if(r.status===403)throw new Error('gate');return r.json();})
    .then(function(d){sessionStorage.setItem('pmKey',key);pins=d.pins;now=d.now;if(tab==='held'&&!pins.some(function(p){return p.status==='held';}))tab='live';render();})
    .catch(function(e){gate(e.message==='gate'?'That key did not work.':'Could not load pins.');});
  }
  function act(id,action){
    if(action==='delete'&&!confirm('Delete this pin for good?'))return;
    fetch('/admin/api/pins/'+id+'/'+action,{method:'POST',headers:{'x-admin-key':key}}).then(load);
  }
  function render(){
    tabs.innerHTML=TABS.map(function(t){var n=t[0]==='all'?pins.length:pins.filter(function(p){return group(p)===t[0];}).length;
      return '<button data-t="'+t[0]+'" class="'+(t[0]===tab?'on':'')+'">'+t[1]+' ('+n+')</button>';}).join('');
    var list=pins.filter(function(p){return tab==='all'||group(p)===tab;});
    if(!list.length){main.innerHTML='<div class="empty">Nothing here right now.</div>';return;}
    main.innerHTML='<table><thead><tr><th>Who</th><th>Praying over</th><th>When</th><th>Status</th><th></th></tr></thead><tbody>'+list.map(function(p){
      var g=group(p),b=[];
      if(p.status==='held')b.push('approve');if(p.status==='live')b.push('hide');if(p.status==='hidden')b.push('show');b.push('delete');
      return '<tr><td><strong>'+esc(p.firstName+' '+p.lastName)+'</strong><br><span class="muted">'+esc(p.email)+'<br>'+esc(p.phone)+'</span></td>'+
        '<td><strong>'+esc(p.label)+'</strong><br>'+esc(p.focus.join(', '))+'<br><span class="muted">'+(p.days===1?'1 day':p.days+' days')+(p.reminders?' · daily email':'')+'</span></td>'+
        '<td class="muted">'+when(p.createdAt)+'<br>to '+when(p.endsAt)+'</td>'+
        '<td><span class="pill '+g+'">'+{held:'Needs review',live:'Live',done:'Finished',hidden:'Hidden'}[g]+'</span>'+(p.heldReason?'<div class="why">'+esc(p.heldReason)+'</div>':'')+'</td>'+
        '<td><div class="btns">'+b.map(function(a){return '<button class="'+a+'" data-id="'+p.id+'" data-a="'+a+'">'+a.charAt(0).toUpperCase()+a.slice(1)+'</button>';}).join('')+'</div></td></tr>';
    }).join('')+'</tbody></table>';
  }
  tabs.onclick=function(e){var t=e.target.getAttribute('data-t');if(t){tab=t;render();}};
  main.onclick=function(e){var id=e.target.getAttribute('data-id');if(id)act(id,e.target.getAttribute('data-a'));};
  load();setInterval(load,60000);
})();
</script></body></html>`;
