// Cache: imagens e app ficam salvos; dados (JSON) sempre tentam a rede primeiro.
const V='pg-v132';
self.addEventListener('install',e=>{self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const net=()=>fetch(e.request).then(r=>{if(r.ok&&(!u.pathname.startsWith('/img/')||/^image\//.test(r.headers.get('content-type')||''))){const c=r.clone();caches.open(V).then(x=>x.put(e.request,c))}return r});
  if(u.pathname.startsWith('/img/')){e.respondWith(caches.match(e.request).then(m=>m||net()));return}
  // código (HTML/JS/CSS): sempre a rede; cache só sem internet — evita misturar CSS velho com JS novo
  if(e.request.mode==='navigate'||/\.(js|css|html)$/.test(u.pathname)||u.pathname==='/'){e.respondWith(net().catch(()=>caches.match(e.request,{ignoreSearch:true})));return}
  // dados: rede primeiro, mas com limite: se demorar mais de 2,5 s e houver cópia salva, usa a cópia (a rede segue atualizando o cache)
  const n=net();
  e.respondWith(caches.match(e.request).then(m=>m?Promise.race([n,new Promise(r=>setTimeout(()=>r(m),2500))]).catch(()=>m):n.catch(()=>caches.match(e.request))));
  e.waitUntil(n.catch(()=>{}));
});
