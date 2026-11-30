const V='reels2-v5';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
self.addEventListener('install',e=>{e.waitUntil((async()=>{const c=await caches.open(V);const l=await (await fetch('assets.json',{cache:'reload'})).json();
 for(const u of l){let ok=false;for(let t=0;t<3&&!ok;t++){try{await c.add(new Request(u,{cache:'reload'}));ok=true}catch(x){await sleep(1500)}}if(!ok)throw new Error('precache failed '+u)}
 self.skipWaiting()})())});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('reels2-')&&k!==V)await caches.delete(k);await self.clients.claim()})())});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
 const page=r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')||u.pathname.endsWith('assets.json')||u.pathname.endsWith('sw.js');
 if(page){const fb=()=>caches.open(V).then(c=>c.match(r,{ignoreSearch:true})).then(x=>x||caches.match(r,{ignoreSearch:true}));
  e.respondWith(Promise.race([fetch(r,{cache:'no-store'}).then(x=>{if(x.ok){const y=x.clone();caches.open(V).then(c=>c.put(r,y))}return x}),sleep(3500).then(()=>{throw 0})]).catch(()=>fb().then(x=>x||fetch(r))))}
 else e.respondWith(caches.match(r).then(x=>x||fetch(r).then(y=>{if(y.ok){const z=y.clone();caches.open(V).then(c=>c.put(r,z))}return y})))});
