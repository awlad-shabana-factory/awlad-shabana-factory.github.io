(function(){
  var hub=document.getElementById('hub'); if(!hub) return;
  var h1=hub.querySelector('h1'); if(!h1) return;
  var st=document.createElement('style');
  st.textContent='#cphoto{display:flex;flex-direction:column;align-items:center;gap:6px;margin:6px auto 8px;flex-shrink:0;cursor:pointer;-webkit-tap-highlight-color:transparent}'+
  '#cphoto .ring{position:relative;width:clamp(150px,42vw,200px);height:clamp(150px,42vw,200px);border-radius:50%;background:linear-gradient(135deg,#ffd6e7,#d0ebff);border:6px solid #fff;box-shadow:0 8px 0 rgba(194,37,92,.18),0 12px 28px rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;overflow:hidden;transition:transform .1s}'+
  '#cphoto:active .ring{transform:scale(.94)}'+
  '#cphoto .ring img{width:100%;height:100%;object-fit:cover;display:none}'+
  '#cphoto .ph{font-size:72px;line-height:1}'+
  '#cphoto .cap{font-size:15px;font-weight:bold;color:#c2255c;text-align:center}'+
  '#cphoto.has img{display:block}#cphoto.has .ph,#cphoto.has .cap{display:none}'+
  '#cphoto .edit{display:none;position:absolute;bottom:2px;left:2px;width:40px;height:40px;border-radius:50%;background:#fff;align-items:center;justify-content:center;font-size:22px;box-shadow:0 2px 6px rgba(0,0,0,.25)}'+
  '#cphoto.has .edit{display:flex}'+
  '#cphoto .wrap{position:relative}#hub{justify-content:flex-start !important;overflow-y:auto;-webkit-overflow-scrolling:touch;padding-top:18px;padding-bottom:90px}#hub>*{flex-shrink:0}';
  document.head.appendChild(st);
  var box=document.createElement('div'); box.id='cphoto';
  box.innerHTML='<div class="wrap"><div class="ring"><span class="ph">👧</span><img alt="سيليا"></div><span class="edit">✏️</span></div><div class="cap">اضغط واختار صورة سيليا</div>';
  var inp=document.createElement('input'); inp.type='file'; inp.accept='image/*'; inp.style.display='none';
  box.appendChild(inp);
  hub.insertBefore(box,h1);
  var img=box.querySelector('img');
  function show(url){ if(!url) return; img.src=url; box.classList.add('has'); }
  var KEY='celia-photo';
  function dbOpen(cb){
    try{ var r=indexedDB.open('celia-hub',1);
      r.onupgradeneeded=function(){r.result.createObjectStore('kv');};
      r.onsuccess=function(){cb(r.result);}; r.onerror=function(){cb(null);};
    }catch(e){cb(null);}
  }
  function load(){
    dbOpen(function(db){
      if(!db){ try{show(localStorage.getItem(KEY));}catch(e){} return; }
      try{ var q=db.transaction('kv').objectStore('kv').get(KEY);
        q.onsuccess=function(){ if(q.result) show(q.result); else { try{show(localStorage.getItem(KEY));}catch(e){} } };
        q.onerror=function(){};
      }catch(e){}
    });
  }
  function save(url){
    dbOpen(function(db){
      var ok=false;
      if(db){ try{ var t=db.transaction('kv','readwrite'); t.objectStore('kv').put(url,KEY); ok=true; }catch(e){} }
      if(!ok){ try{localStorage.setItem(KEY,url);}catch(e){} }
    });
  }
  box.addEventListener('click',function(e){ if(e.target!==inp) inp.click(); });
  inp.addEventListener('change',function(){
    var f=inp.files&&inp.files[0]; if(!f) return;
    var u=URL.createObjectURL(f), im=new Image();
    im.onload=function(){
      var s=Math.min(im.naturalWidth,im.naturalHeight), sx=(im.naturalWidth-s)/2, sy=(im.naturalHeight-s)/2;
      var o=Math.min(800,s), c=document.createElement('canvas'); c.width=c.height=o;
      c.getContext('2d').drawImage(im,sx,sy,s,s,0,0,o,o);
      var d=c.toDataURL('image/jpeg',0.9); URL.revokeObjectURL(u);
      show(d); save(d); inp.value='';
    };
    im.onerror=function(){ URL.revokeObjectURL(u); };
    im.src=u;
  });
  load();
})();
