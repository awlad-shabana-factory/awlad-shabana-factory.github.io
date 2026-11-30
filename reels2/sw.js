const V='reels2-v2';
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);const l=await (await fetch('assets.json',{cache:'reload'})).json();await c.addAll(l.map(u=>new Request(u,{cache:'reload'})));self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('reels2-')&&k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')||u.pathname.endsWith('assets.json')||u.pathname.endsWith('sw.js');
 if(page){e.respondWith(fetch(r,{cache:'no-store'}).then(x=>{const y=x.clone();caches.open(V).then(c=>c.put(r,y));return x}).catch(()=>caches.match(r,{ignoreSearch:true})))}
 else e.respondWith(caches.match(r).then(x=>x||fetch(r).then(y=>{const z=y.clone();caches.open(V).then(c=>c.put(r,z));return y})))});
