/* celiaCrop(file, cb): full-screen circular crop. cb(dataURL) on "تمام", cb(null) on cancel.
   Drag to move, pinch / mouse-wheel to zoom. Output square JPEG up to 800px. Nothing is uploaded. */
(function(){
  if (window.celiaCrop) return;
  var css = document.createElement('style');
  css.textContent =
  '#ccrop{position:fixed;inset:0;z-index:99999;background:#111;touch-action:none;user-select:none;-webkit-user-select:none;direction:rtl;font-family:inherit}'+
  '#ccrop .st{position:absolute;inset:0;overflow:hidden;touch-action:none}'+
  '#ccrop img{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;pointer-events:none;-webkit-user-drag:none}'+
  '#ccrop .fr{position:absolute;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 100vmax rgba(0,0,0,.62);pointer-events:none}'+
  '#ccrop .tip{position:absolute;left:0;right:0;top:14px;text-align:center;color:#fff;font-size:17px;font-weight:bold;text-shadow:0 1px 4px #000;pointer-events:none}'+
  '#ccrop .bar{position:absolute;left:0;right:0;bottom:0;display:flex;gap:14px;justify-content:center;padding:14px 16px calc(18px + env(safe-area-inset-bottom));background:linear-gradient(0deg,rgba(0,0,0,.8),rgba(0,0,0,0))}'+
  '#ccrop button{flex:1;max-width:190px;min-height:58px;border:0;border-radius:30px;font-size:22px;font-weight:bold;font-family:inherit;color:#fff;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.35)}'+
  '#ccrop .ok{background:#2f9e44}#ccrop .no{background:#868e96}#ccrop button:active{transform:scale(.95)}';
  document.head.appendChild(css);

  window.celiaCrop = function(file, cb){
    var url = URL.createObjectURL(file), im = new Image();
    im.onerror = function(){ URL.revokeObjectURL(url); cb(null); };
    im.onload = function(){
      var nw = im.naturalWidth, nh = im.naturalHeight;
      var W = window.innerWidth, H = window.innerHeight;
      var D = Math.round(Math.min(W*0.84, H*0.6, 420));
      var fx = W/2, fy = Math.round((H-90)/2 + 10);
      var smin = D/Math.min(nw,nh), smax = smin*8;
      var s = smin, cx = nw/2, cy = nh/2;
      var ov = document.createElement('div'); ov.id='ccrop';
      ov.innerHTML = '<div class="st"></div><div class="fr"></div><div class="tip">حرّك الصورة وكبّرها واختار الجزء اللي عايزه</div><div class="bar"><button class="ok" type="button">تمام</button><button class="no" type="button">إلغاء</button></div>';
      var st = ov.querySelector('.st'), fr = ov.querySelector('.fr');
      fr.style.cssText = 'width:'+D+'px;height:'+D+'px;left:'+(fx-D/2)+'px;top:'+(fy-D/2)+'px';
      im.style.width = nw+'px'; im.style.height = nh+'px';
      st.appendChild(im);
      document.body.appendChild(ov);
      function clamp(){
        s = Math.max(smin, Math.min(smax, s));
        var half = D/2/s;
        cx = Math.max(half, Math.min(nw-half, cx));
        cy = Math.max(half, Math.min(nh-half, cy));
      }
      function draw(){
        clamp();
        im.style.transform = 'translate('+(fx-cx*s)+'px,'+(fy-cy*s)+'px) scale('+s+')';
      }
      draw();
      var ptr = {};
      function cnt(){ return Object.keys(ptr).length; }
      function pts(){ return Object.keys(ptr).map(function(k){return ptr[k];}); }
      st.addEventListener('pointerdown', function(e){
        try{ st.setPointerCapture(e.pointerId); }catch(x){}
        ptr[e.pointerId] = {x:e.clientX, y:e.clientY};
      });
      st.addEventListener('pointermove', function(e){
        var p = ptr[e.pointerId]; if(!p) return;
        if (cnt()===1){
          cx -= (e.clientX-p.x)/s; cy -= (e.clientY-p.y)/s;
          p.x=e.clientX; p.y=e.clientY; draw();
        } else if (cnt()>=2){
          var a = pts(), d0 = Math.hypot(a[0].x-a[1].x, a[0].y-a[1].y);
          var m0x=(a[0].x+a[1].x)/2, m0y=(a[0].y+a[1].y)/2;
          p.x=e.clientX; p.y=e.clientY;
          var b = pts(), d1 = Math.hypot(b[0].x-b[1].x, b[0].y-b[1].y);
          var m1x=(b[0].x+b[1].x)/2, m1y=(b[0].y+b[1].y)/2;
          if (d0>5){ s *= d1/d0; }
          cx -= (m1x-m0x)/s; cy -= (m1y-m0y)/s;
          draw();
        }
      });
      function up(e){ delete ptr[e.pointerId]; }
      st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
      st.addEventListener('wheel', function(e){ e.preventDefault(); s *= (e.deltaY<0?1.1:1/1.1); draw(); }, {passive:false});
      function close(res){ document.body.removeChild(ov); URL.revokeObjectURL(url); cb(res); }
      ov.querySelector('.no').addEventListener('click', function(){ close(null); });
      ov.querySelector('.ok').addEventListener('click', function(){
        clamp();
        var size = D/s, sx = cx-size/2, sy = cy-size/2, o = Math.max(64, Math.min(800, Math.round(size)));
        var c = document.createElement('canvas'); c.width=c.height=o;
        c.getContext('2d').drawImage(im, sx, sy, size, size, 0, 0, o, o);
        close(c.toDataURL('image/jpeg', 0.9));
      });
    };
    im.src = url;
  };
})();
