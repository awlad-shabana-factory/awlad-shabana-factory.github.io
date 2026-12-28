/* شغل أولاد شبانة — service worker
   الشل بيتخزن للأوفلاين، والملفات الأساسية بتتجاب من النت الأول عشان أي تحديث يظهر. */
var CACHE = "ads-v3";
var SHELL = ["./", "./index.html", "./app.css", "./app.js", "./config.js",
             "./vendor/cairo.css", "./vendor/supabase.js",
             "./manifest.json", "./app.webmanifest",
             "./icon.svg", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).catch(function(){}).then(function(){
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function isFresh(req, url){
  if(req.mode === "navigate") return true;
  return /\/(manifest\.json|index\.html|app\.js|app\.css|config\.js|sw\.js)$/.test(url.pathname);
}

self.addEventListener("fetch", function(e){
  var req = e.request;
  if(req.method !== "GET") return;

  var url;
  try { url = new URL(req.url); } catch(err){ return; }
  if(url.origin !== self.location.origin) return;

  if(isFresh(req, url)){
    e.respondWith(
      fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return res;
      }).catch(function(){
        return caches.match(req).then(function(hit){
          return hit || caches.match("./index.html");
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(res){
        if(res && res.ok){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
