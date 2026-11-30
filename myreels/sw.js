const V='myreels-v2';const A=['./','index.html','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>Promise.all(A.map(u=>c.add(new Request(u,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('myreels-')&&k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;
 e.respondWith(Promise.race([fetch(r,{cache:'no-store'}).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x}),new Promise((_,j)=>setTimeout(j,3500))]).catch(()=>caches.open(V).then(c=>c.match(r,{ignoreSearch:true})).then(x=>x||(r.mode==='navigate'?caches.match('index.html'):null)||fetch(r))))});
