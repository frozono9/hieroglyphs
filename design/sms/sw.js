// Each installation owns only its own subdirectory, including its offline cache.
const prefix = 'jeroglific-sms:' + self.registration.scope + '|'
const cacheName = prefix + '9468f221969a'
const url = file => new URL(file,self.registration.scope).href
const files = ['index.html','sms.webmanifest','p-192.png','p-180.png','p-512.png'].map(url)
self.addEventListener('install',event=>event.waitUntil(
  caches.open(cacheName).then(cache=>cache.addAll(files)).then(()=>self.skipWaiting())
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
  event.respondWith(caches.open(cacheName).then(async cache=>{
    try {
      const response=await fetch(event.request)
      if(!response.ok)throw Error('offline')
      return response
    } catch {return (await cache.match(key))||Response.error()}
  }))
})
