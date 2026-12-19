// Cache: imagens e app ficam salvos; dados (JSON) sempre tentam a rede primeiro.
const V='pg-v7';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const net=()=>fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
  if(u.pathname.startsWith('/img/')){e.respondWith(caches.match(e.request).then(m=>m||net()));return}
  e.respondWith(net().catch(()=>caches.match(e.request)));
});
