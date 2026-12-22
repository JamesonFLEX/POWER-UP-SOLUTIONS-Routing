// Bump VERSION together with APP_VERSION in index.html and version.json on every release.
const VERSION='19.1';
const CACHE='power-up-routing-v'+VERSION;
const CORE=['./','./index.html?v=19','./manifest.webmanifest','./apple-touch-icon.png','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./lincoln-routing.js','./privacy.html','./terms.html'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>Promise.all(CORE.map(u=>fetch(u,{cache:'no-store'}).then(r=>r.ok&&cache.put(u,r)).catch(()=>{})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('power-up-routing-')&&key!==CACHE)await caches.delete(key);
  await self.clients.claim();
  // Reload any open copy of the app (including ones running an old build) onto the new version.
  for(const c of await self.clients.matchAll({type:'window'}))try{c.navigate(c.url)}catch(e){}
})()));
self.addEventListener('message',e=>{if(e.data==='skipWaiting')self.skipWaiting()});
// Network-first, bypassing the browser HTTP cache, so an online phone always gets the newest files.
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||new URL(req.url).origin!==location.origin)return;
  const known=CORE.some(s=>new URL(s,self.registration.scope).pathname===new URL(req.url).pathname);if(!known)return;
  const isPage=req.mode==='navigate';
  event.respondWith(fetch(isPage?new Request(req.url,{cache:'no-store',credentials:'same-origin'}):new Request(req,{cache:'no-store'})).then(response=>{
    if(response.ok){const copy=response.clone();caches.open(CACHE).then(cache=>cache.put(req,copy))}
    return response;
  }).catch(()=>caches.match(req,{ignoreSearch:isPage}).then(cached=>cached||(isPage?caches.match('./index.html?v=19'):undefined))));
});
