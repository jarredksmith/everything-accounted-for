/* Keeps pictures and code ready so the game opens fast and survives a bad connection. Sound and video are left to the browser. */
const C='eaf-b04a705b2b';
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin||/^\/(api|ws)\//.test(u.pathname)||/\.(mp3|mp4)$/.test(u.pathname))return;
 const key=e.request.mode==='navigate'?'/':e.request,save=r=>{if(r.ok){const c=r.clone();caches.open(C).then(x=>x.put(key,c))}return r};
 e.respondWith(/\.(webp|png)$/.test(u.pathname)?caches.match(key).then(r=>r||fetch(e.request).then(save)):fetch(e.request).then(save).catch(()=>caches.match(key).then(r=>r||Response.error())))});
