(function(){
  'use strict';
  var MAN='/celia-games/offline-1.json', KEY='celia-off-ready';
  if(!('serviceWorker' in navigator)||!window.caches) return;
  function reg(){ try{ navigator.serviceWorker.register('/celia-games/sw.js',{scope:'/celia-games/'}).catch(function(){}); navigator.serviceWorker.register('/soso/sw.js',{scope:'/soso/'}).catch(function(){}); }catch(e){} }
  if(document.readyState==='complete') reg(); else addEventListener('load',reg);
  var bar=null, fill=null, txt=null;
  function ui(){
    if(bar) return;
    var st=document.createElement('style');
    st.textContent='#cofb{position:fixed;left:0;right:0;top:0;z-index:2147483000;height:30px;background:#5f3dc4;color:#fff;font:bold 15px/30px "Segoe UI",Tahoma,Arial,sans-serif;text-align:center;direction:rtl;pointer-events:none;overflow:hidden;transition:opacity .5s}#cofb i{position:absolute;left:0;top:0;bottom:0;width:0;background:#7950f2}#cofb span{position:relative}#cofb.ok{background:#2f9e44}#cofb.bad{background:#e67700}';
    document.head.appendChild(st);
    bar=document.createElement('div'); bar.id='cofb'; bar.innerHTML='<i></i><span></span>';
    document.body.appendChild(bar); fill=bar.firstChild; txt=bar.lastChild;
  }
  function show(t,cls,pct){ ui(); bar.className=cls||''; bar.style.opacity='1'; txt.textContent=t; fill.style.width=(pct||0)+'%'; if(cls==='ok'||cls==='bad'){ fill.style.width='100%'; } }
  function hide(ms){ setTimeout(function(){ if(bar) bar.style.opacity='0'; },ms); }
  function fetchOne(u,c){
    return c.match(u).then(function(h){
      if(h) return true;
      var n=0;
      function go(){ return fetch(u,{cache:'reload'}).then(function(r){ if(!r.ok) throw 0; return c.put(u,r); }).then(function(){return true;}).catch(function(){ if(++n<3) return new Promise(function(ok){setTimeout(ok,1200);}).then(go); return false; }); }
      return go();
    });
  }
  fetch(MAN,{cache:'no-store'}).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(m){
    var name='celia-off-'+m.v, list=m.urls;
    return caches.has(name).then(function(has){
      if(has&&localStorage.getItem(KEY)===m.v) return;
      return caches.open(name).then(function(c){
        var total=list.length, done=0, bad=0, i=0;
        show('جاري التحميل للاستخدام بدون نت... 0%','',0);
        if(navigator.storage&&navigator.storage.persist) navigator.storage.persist();
        return new Promise(function(fin){
          var active=0;
          function pump(){
            while(active<4&&i<total){
              (function(u){ active++; fetchOne(u,c).then(function(ok){ if(!ok) bad++; done++; active--; var p=Math.round(done*100/total); show('جاري التحميل للاستخدام بدون نت... '+p+'%','',p); if(done===total) fin(); else pump(); }); })(list[i++]);
            }
          }
          pump();
        }).then(function(){
          if(bad===0){
            localStorage.setItem(KEY,m.v);
            show('✅ جاهز بدون نت','ok',100); hide(3500);
            caches.keys().then(function(ks){ ks.forEach(function(k){ if(k.indexOf('celia-off-')===0&&k!==name) caches.delete(k); }); });
          } else { show('⚠️ لسه فيه ملفات ناقصة، هنكمل المرة الجاية','bad',100); hide(4000); }
        });
      });
    });
  }).catch(function(){});
})();
