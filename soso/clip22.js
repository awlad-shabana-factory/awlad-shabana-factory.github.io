/* البطّة بالفيديو: ساكنة في الراحة، وبتتحرك بس لما تتكلم أو تتلمس */
(function(){
  'use strict';
  var C = window.DUCKCLIPS;
  if (!C) return;
  var scene = document.getElementById('scene');
  if (!scene) return;
  var face = document.getElementById('face');
  if (face) face.style.display = 'none';

  /* base64 -> blob URL مرة واحدة وقت التحميل */
  function toURL(src){
    if (!src) return '';
    try {
      var i = src.indexOf(',');
      var bin = atob(src.slice(i + 1));
      var n = bin.length, arr = new Uint8Array(n);
      for (var k = 0; k < n; k++) arr[k] = bin.charCodeAt(k);
      return URL.createObjectURL(new Blob([arr], { type: 'video/mp4' }));
    } catch(e){ return src; }
  }

  var URLS = {
    idle: toURL(C.idle),
    talk: (C.talk || []).map(toURL),
    fall: toURL(C.fall),
    drink: toURL(C.drink),
    sleep: toURL(C.sleep),
    head: toURL(C.head),
    foot: toURL(C.foot),
    wing: toURL(C.wing),
    laugh: toURL(C.laugh),
    shy: toURL(C.shy),
    wake: toURL(C.wake)
  };

  var LAYER = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' +
              'opacity:0;pointer-events:none;z-index:3;will-change:opacity;' +
              'transition:opacity .16s linear';
  var all = [];

  function mk(url, id){
    var el = document.createElement('video');
    if (id) el.id = id;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    el.setAttribute('playsinline', '');
    el.setAttribute('muted', '');
    el.preload = 'auto';
    el.disablePictureInPicture = true;
    el.style.cssText = LAYER;
    if (url) el.src = url;
    scene.appendChild(el);
    all.push(el);
    return el;
  }

  var idleV = mk(URLS.idle, 'clip');
  var talkV = mk(URLS.talk[0] || '', 'clipTalk');
  var fallV = mk(URLS.fall, 'clipFall');
  var drinkV = mk(URLS.drink, 'clipDrink');
  var sleepV = mk(URLS.sleep, 'clipSleep');
  var headV = mk(URLS.head, 'clipHead');
  var footV = mk(URLS.foot, 'clipFoot');
  var wingV = mk(URLS.wing, 'clipWing');
  var bellyV = mk(URLS.laugh, 'clipBelly');
  var shyV = mk(URLS.shy, 'clipShy');
  var wakeV = mk(URLS.wake, 'clipWake');

  var mode = 'idle', falling = false;

  /* كل حاجة ترجع ساكنة: بنخفي الفيديو ونقفل عليه، والصورة الثابتة هي اللي تبان */
  function still(){
    for (var i = 0; i < all.length; i++) {
      var v = all[i];
      v.style.opacity = '0';
      (function(x){ setTimeout(function(){ if (x.style.opacity === '0') { try { x.pause(); } catch(e){} } }, 200); })(v);
    }
  }
  function show(el){
    for (var i = 0; i < all.length; i++) all[i].style.opacity = (all[i] === el) ? '1' : '0';
  }
  function start(el){
    try { el.currentTime = 0; } catch(e){}
    var p = el.play();
    if (p && p.catch) p.catch(function(){});
  }

  function toIdle(force){
    if (!force && mode === 'zone') return;
    mode = 'idle';
    still();
  }

  function playOnce(el, name, after){
    if (!el || !el.src) { if (after) after(); return false; }
    mode = name;
    start(el);
    show(el);
    el.onended = function(){ el.onended = null; if (after) after(); };
    return true;
  }

  /* حركة قصيرة خاصة بلمسة معينة، وبترجع ساكنة لوحدها */
  function zonePlay(el){
    if (!el || !el.src) return false;
    mode = 'zone';
    start(el);
    show(el);
    el.onended = function(){ el.onended = null; toIdle(true); };
    return true;
  }

  function talk(){
    if (mode === 'fall' || mode === 'drink' || mode === 'sleep' || mode === 'zone') return;
    if (!talkV.src) return;
    mode = 'talk';
    start(talkV);
    show(talkV);
    talkV.onended = function(){ talkV.onended = null; if (mode === 'talk') toIdle(); };
  }

  function fall(){
    if (falling || mode === 'fall') return;
    falling = true;
    playOnce(fallV, 'fall', function(){ falling = false; toIdle(); });
    setTimeout(function(){ if (falling) { falling = false; toIdle(); } }, 9000);
  }

  window.DUCKCLIP = {
    idle: toIdle,
    talk: talk,
    fall: fall,
    drink: function(){ if (mode === 'fall') return; playOnce(drinkV, 'drink', toIdle); },
    wake: function(){ playOnce(wakeV, 'wake', function(){ awake(); }); },
    sleep: function(){
      if (mode === 'fall') return;
      if (!sleepV || !sleepV.src) { toIdle(); return; }
      mode = 'sleep';
      start(sleepV);
      show(sleepV);
      sleepV.onended = function(){ /* بتفضل على آخر لقطة وهي نايمة */ };
    },
    wave: function(){ playOnce(idleV, 'wave', toIdle); },
    head: function(){ return zonePlay(headV) || talk(); },
    foot: function(){ return zonePlay(footV) || talk(); },
    wing: function(){ return zonePlay(wingV) || talk(); },
    belly: function(){ return zonePlay(bellyV) || talk(); },
    shy: function(){ return zonePlay(shyV) || talk(); },
    state: function(){ return mode; },
    warm: function(){ for (var i = 0; i < all.length; i++) { try { all[i].load(); } catch(e){} } }
  };

  /* مشهد البداية: نايمة، الشمس بتطلع، وبعدين تصحى وتسلم */
  var woke = false;
  function awake(){
    if (woke) return;
    woke = true;
    if (window.DUCKSCENE) scene.style.backgroundImage = "url('" + window.DUCKSCENE + "')";
    toIdle(true);
    try { window.dispatchEvent(new CustomEvent('duckawake')); } catch(e){}
  }
  function opening(){
    if (window.DUCKSCENE_SLEEP) scene.style.backgroundImage = "url('" + window.DUCKSCENE_SLEEP + "')";
    document.body.classList.add('dawn');
    setTimeout(function(){
      document.body.classList.remove('dawn');
      if (wakeV && wakeV.src) {
        mode = 'wake';
        start(wakeV);
        show(wakeV);
        wakeV.onended = function(){ wakeV.onended = null; awake(); };
        setTimeout(awake, 4600);
      } else { awake(); }
    }, 1700);
  }
  opening();
  setTimeout(function(){ if (window.DUCKCLIP) window.DUCKCLIP.warm(); }, 1500);

  /* دبل تاتش على الرجلين: تقع */
  var lastTap = 0;
  scene.addEventListener('pointerdown', function(e){
    var r = scene.getBoundingClientRect();
    if (!r.height) return;
    var y = (e.clientY - r.top) / r.height;
    if (y < 0.72) return;
    var now = Date.now();
    if (now - lastTap < 700) { lastTap = 0; fall(); }
    else { lastTap = now; }
  }, true);

  /* رجّة الموبايل: تقع */
  window.addEventListener('devicemotion', function(e){
    var a = e.accelerationIncludingGravity;
    if (!a) return;
    var m = Math.abs(a.x || 0) + Math.abs(a.y || 0) + Math.abs(a.z || 0);
    if (m > 34) fall();
  }, { passive: true });
})();
