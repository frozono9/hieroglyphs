// Each installation owns only its own subdirectory, including its offline cache.
const prefix = 'jeroglific-sms:' + self.registration.scope + '|'
const cacheName = prefix + '0ac9b62caf07'
const url = file => new URL(file,self.registration.scope).href
const files = ['index.html','sms.webmanifest','p-192.png','p-180.png','p-512.png'].map(url)
// A new worker may arrive while the browser still considers last release's
// index.html fresh. Fetch all five files again before activating this version.
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName)
    .then(cache=>cache.addAll(files.map(file=>new Request(file,{cache:'reload'}))))
    .then(()=>self.skipWaiting())
))
self.addEventListener('activate',event=>event.waitUntil(
  caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cacheName).map(k=>caches.delete(k))))
  .then(()=>self.clients.claim())
))
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return
  const path = event.request.url.split('?')[0].split('#')[0]
  const key = path===self.registration.scope?files[0]:path
  if(!files.includes(key))return
  event.respondWith((async()=>{
    try {
      const response=await fetch(event.request,{cache:'no-cache'})
      if(response.ok)return response
    } catch {}
    return (await caches.match(key,{cacheName}))||Response.error()
  })())
})
