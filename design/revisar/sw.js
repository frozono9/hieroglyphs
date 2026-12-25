// The network first, so a new version always shows. The copy is for when there is none.
const NAME='revisar-retos',FILES=['./','retos.json','letra.woff2','revisar.webmanifest','icono-180.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{
    if(r.ok){const copy=r.clone();e.waitUntil(caches.open(NAME).then(c=>c.put(e.request,copy)))}
    return r;
  }).catch(async()=>(await caches.match(e.request,{cacheName:NAME,ignoreSearch:true}))||Response.error()));
});
