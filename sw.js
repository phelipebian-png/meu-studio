const C='studio-v30',F=['./','index.html','manifest.webmanifest','agendar/index.html','agendar/core.js','fonts/inter.woff2','marca/logo.png','marca/monograma.png','icon-180.png','icon-192.png','icon-512.png','icon-maskable-192.png','icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(Promise.all(F.map(u=>fetch(u,{cache:'reload'}).then(r=>r.ok?caches.open(C).then(c=>c.put(u,r)):0).catch(()=>0))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('studio-')===0&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  if(new URL(e.request.url).pathname.indexOf(new URL('demo/',self.registration.scope).pathname)===0)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
