"use strict";
/* ======================================================================
   THE HOSTED VERSION
   Gives the game the same helpers it has inside Claude, but from this
   site's own server: replies, voices, listening, and the phone link.
   No account needed. Everything here talks to /api and /ws only.
   ====================================================================== */
(()=>{
 const LS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}},ABC='ABCDEFGHJKMNPQRSTUVWXYZ',LOOKS={0:'Q',2:'Z',5:'S',6:'G',8:'B'};
 const clean=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/[02568]/g,c=>LOOKS[c]),good=s=>/^[A-HJKMNP-Z]{5}$/.test(s);
 const from=clean(new URLSearchParams(location.search).get('p'));let role='pc';
 const fresh=()=>{const a=new Uint32Array(5);crypto.getRandomValues(a);return[...a].map(n=>ABC[n%ABC.length]).join('')};
 let mine=LS.get('op-room');if(!good(mine||'')){mine=fresh();LS.set('op-room',mine)}
 const alone=()=>matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone;
 window.PAIR={
  arrived:()=>good(from)||alone()&&LS.get('op-role')==='phone'&&good(LS.get('op-phone-room')||''),
  code:phone=>phone?(good(from)?from:LS.get('op-phone-room')||''):mine,
  set(v){v=clean(v);if(!v){LS.set('op-role','');LS.set('op-phone-room','');history.replaceState(null,'','/');return true}if(!good(v))return false;role='phone';LS.set('op-role','phone');LS.set('op-phone-room',v);history.replaceState(null,'','/?p='+v);return true},
  addr:()=>location.host,
  qr(){try{const q=qrcode(0,'M');q.addData(location.origin+'/?p='+mine);q.make();const n=q.getModuleCount();let d='';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))d+=`M${x} ${y}h1v1h-1z`;return`<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Code to scan with your phone"><path d="${d}" fill="#0b0f12"/></svg>`}catch{return''}}};
 /* the link: one room, two documents, whoever writes last wins */
 const room=()=>{const code=role==='phone'?LS.get('op-phone-room'):mine,subs={},last={},want={};let ws=null,wait=800,ping;
  const flush=()=>{if(ws?.readyState!==1)return;for(const k in want){ws.send(JSON.stringify({doc:k,data:want[k]}));delete want[k]}};
  const open=()=>{ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}/ws/${code}`);ws.onopen=()=>{wait=800;flush();clearInterval(ping);ping=setInterval(()=>ws.readyState===1&&ws.send('ping'),25000)};ws.onmessage=e=>{if(e.data==='pong')return;try{const m=JSON.parse(e.data);last[m.doc]=m.data;(subs[m.doc]||[]).forEach(f=>f({exists:true,data:()=>m.data}))}catch{}};ws.onclose=()=>{clearInterval(ping);setTimeout(open,wait);wait=Math.min(12000,wait*1.7)}};open();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ws?.readyState>1){wait=300}});
  return{collection:()=>({doc:k=>({set:async d=>{want[k]=d;flush()},get:async()=>({exists:k in last,data:()=>last[k]}),onSnapshot(f){(subs[k]??=[]).push(f);if(k in last)f({exists:true,data:()=>last[k]});return()=>{subs[k]=subs[k].filter(x=>x!==f)}}})})}};
 const post=async(u,b,h={})=>{const r=await fetch(u,{method:'POST',headers:b instanceof Blob?{'content-type':b.type||'application/octet-stream',...h}:{'content-type':'application/json',...h},body:b instanceof Blob?b:JSON.stringify(b)});if(!r.ok){const e=new Error('HTTP '+r.status);e.code=r.status===429?'rate_limited':r.status===503?'capability_disabled':'upstream_error';throw e}return r};
 window.HOST={};const can=fetch('/api/hello').then(r=>r.ok?r.json():{}).catch(()=>({}));
 can.then(c=>{if(c.voice)HOST.voice=async(who,text)=>{const r=await post('/api/say',{who,text}),b=await r.blob(),u=URL.createObjectURL(b);setTimeout(()=>URL.revokeObjectURL(u),90000);return u};if(c.hear)HOST.hear=async b=>(await(await post('/api/hear',b)).json()).text||''});
 const ask=async(p,o)=>({text:(await(await post('/api/ask',{prompt:p,...(o?.talk?{talk:1}:{})})).json()).text});
 ask.json=async(p,o)=>{const t=(await ask(p,o)).text,i=t.search(/[\[{]/),j=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));return JSON.parse(t.slice(i,j+1))};
 const b64=b=>new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.onerror=x;f.readAsDataURL(b)});
 HOST.see=async(p,b)=>{const t=(await(await post('/api/ask',{prompt:p,image:await b64(b)})).json()).text,i=t.search(/[\[{]/),j=Math.max(t.lastIndexOf('}'),t.lastIndexOf(']'));return JSON.parse(t.slice(i,j+1))};
 window.claude={use:async n=>n==='sample'?((await can).ai?ask:null):n==='user'?{id:async()=>'me'}:n==='db'?room():null};
 /* on a small screen the computer is drawn at desktop size and scaled to fit */
 const vp=document.querySelector('meta[name=viewport]'),base=vp.content;let was='';
 const fit=()=>{const small=Math.min(screen.width,screen.height)<600,desk=!document.querySelector('#desk')?.hidden&&!document.body.classList.contains('isph'),w=matchMedia('(orientation:landscape)').matches?1080:600,v=small&&desk?`width=${w},viewport-fit=cover`:base;if(v!==was){was=v;vp.content=v}};setInterval(fit,700);
 if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
})();
