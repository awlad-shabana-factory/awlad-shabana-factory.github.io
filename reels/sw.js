const V='reels-v4';
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);const l=await (await fetch('assets.json',{cache:'reload'})).json();await c.addAll(l.map(u=>new Request(u,{cache:'reload'})));self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('reels-')&&k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
