const C='demo-v25',F=['./','index.html','manifest.webmanifest','demo.js','../agendar/index.html','../agendar/core.js','../fonts/inter.woff2','../fonts/fraunces.woff2','../icon-180.png','../icon-192.png','../icon-512.png','../icon-maskable-192.png','../icon-maskable-512.png'];
self.addEventListener('install',e=>{e.waitUntil(Promise.all(F.map(u=>fetch(u,{cache:'reload'}).then(r=>r.ok?caches.open(C).then(c=>c.put(u,r)):0).catch(()=>0))));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.indexOf('demo-')===0&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
