/* ألعاب سيليا - عامل الخدمة: الصفحات network-first (3.5 ثانية) والباقي من الكاش */
var FALLBACK="/celia-games/index.html";
var PRE='celia-off-';
function netfetch(r,o){return caches.open('celia-flag').then(function(c){return c.match('/__off')}).then(function(f){if(f)throw new Error('forced offline');return fetch(r,o)})}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
function newest(){return caches.keys().then(function(k){return k.filter(function(x){return x.indexOf(PRE)===0}).sort().reverse()})}
function find(req,loose){return newest().then(function(ks){var i=0;function nx(){if(i>=ks.length)return undefined;return caches.open(ks[i++]).then(function(c){return c.match(req,{ignoreSearch:loose})}).then(function(h){return h||nx()})}return nx()})}
function put(req,res){if(!res||!res.ok)return;var cp=res.clone();newest().then(function(ks){if(ks[0])caches.open(ks[0]).then(function(c){c.put(req,cp)})})}
self.addEventListener('install',function(e){e.waitUntil(self.skipWaiting())});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('celia-games-')===0||k.indexOf('soso-')===0}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  var r=e.request;if(r.method!=='GET')return;var u=new URL(r.url);if(u.origin!==location.origin)return;
  var name=u.pathname.split('/').pop();
  if(typeof ICONS!=='undefined'&&ICONS[name]){
    e.respondWith(fetch(ICONS[name]).then(function(x){return x.blob()}).then(function(bl){return new Response(bl,{headers:{'Content-Type':name.indexOf('.webp')>-1?'image/webp':'image/png','Cache-Control':'max-age=604800'}})}));return;}
  var page=r.mode==='navigate'||/\/$/.test(u.pathname)||/\.html$/.test(u.pathname)||/manifest\.webmanifest$/.test(u.pathname)||/offline-\d+\.json$/.test(u.pathname);
  if(page){
    e.respondWith(Promise.race([netfetch(r,{cache:'no-store'}).then(function(x){put(r,x);return x}),sleep(3500).then(function(){throw 0})]).catch(function(){return find(r,true).then(function(x){return x||find(FALLBACK,true)}).then(function(x){return x||netfetch(r)})}));
    return;}
  e.respondWith(find(r,false).then(function(x){return x||netfetch(r).then(function(y){put(r,y);return y}).catch(function(){return find(r,true).then(function(z){return z||Response.error()})})}));
});
