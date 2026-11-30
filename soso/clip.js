/* البطّة بالفيديو: المقاطع محضّرة مقدماً (blob) عشان التبديل يبقى فوري */
(function(){
  'use strict';
  var C = window.DUCKCLIPS;
  if (!C) return;
  var scene = document.getElementById('scene');
  if (!scene) return;
  var face = document.getElementById('face');
  if (face) face.style.display = 'none';

  /* بنحوّل الـ base64 لرابط blob مرة واحدة بس وقت التحميل */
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
    sleep: toURL(C.sleep)
  };

  var LAYER = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' +
              'opacity:0;pointer-events:none;z-index:3;will-change:opacity;' +
              'transition:opacity .18s linear;background:transparent';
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

  var idleA = mk(URLS.idle, 'clip');
  var idleB = mk(URLS.idle, 'clipB');
  var talkV = mk(URLS.talk[0] || '', 'clipTalk');
  var fallV = mk(URLS.fall, 'clipFall');
  var drinkV = mk(URLS.drink, 'clipDrink');
  var sleepV = mk(URLS.sleep, 'clipSleep');

  var mode = 'idle', idleFront = idleA, idleBack = idleB, talkIdx = 0,
      falling = false, talkActive = 0, talkTimer = 0, swapped = false;

  function pause(el){ try { el.pause(); } catch(e){} }
  function play(el){
    try { el.currentTime = 0; } catch(e){}
    var p = el.play();
    if (p && p.catch) p.catch(function(){ setTimeout(function(){ var q = el.play(); if (q && q.catch) q.catch(function(){}); }, 90); });
  }
  /* إظهار عنصر واحد فوراً وإخفاء الباقي */
  function only(el){
    for (var i = 0; i < all.length; i++) {
      var v = all[i];
      if (v === el) { v.style.opacity = '1'; }
      else if (v.style.opacity !== '0') { v.style.opacity = '0'; setTimeout((function(x){ return function(){ if (x.style.opacity === '0') pause(x); }; })(v), 200); }
    }
  }
  function stopAllExcept(el){
    for (var i = 0; i < all.length; i++) if (all[i] !== el) pause(all[i]);
  }

  function toIdle(){
    mode = 'idle';
    var el = idleFront;
    if (!URLS.idle) { only(null); return; }
    el.loop = false;
    if (el.ended || el.paused) play(el);
    only(el);
    stopAllExcept(el);
    if (!el._watch) {
      el._watch = function(){
        if (mode !== 'idle') return;
        var d = el.duration;
        if (!d || !isFinite(d)) return;
        if (d - el.currentTime < 0.36 && d - el.currentTime > 0.08) crossIdle();
      };
      el.addEventListener('timeupdate', el._watch);
    }
  }
  /* تبديل ناعم بين نسختين من نفس مقطع الأيدل عشان نقطة التكرار متبانش */
  function crossIdle(){
    if (mode !== 'idle' || swapped) return;
    swapped = true;
    var from = idleFront, to = idleBack;
    to.loop = false;
    play(to);
    to.style.opacity = '1';
    from.style.opacity = '0';
    idleFront = to; idleBack = from;
    setTimeout(function(){ pause(from); swapped = false; }, 220);
  }

  function talk(){
    if (mode === 'fall' || mode === 'drink' || mode === 'sleep') return;
    if (!URLS.talk.length) return;
    var wasTalk = (mode === 'talk') && !talkV.paused && !talkV.ended;
    mode = 'talk';
    talkActive = Date.now() + 1200;
    if (!wasTalk) {
      play(talkV);
      only(talkV);
      stopAllExcept(talkV);
      talkV.onended = function(){
        if (mode !== 'talk') return;
        if (Date.now() < talkActive) { play(talkV); }
        else { toIdle(); }
      };
    }
    if (talkTimer) clearTimeout(talkTimer);
    talkTimer = setTimeout(function(){
      talkTimer = 0;
      if (mode === 'talk' && (talkV.paused || talkV.ended)) toIdle();
    }, 1400);
  }

  function once(el, name, after){
    if (!el || !el.src) { if (after) after(); return false; }
    mode = name;
    play(el);
    only(el);
    stopAllExcept(el);
    el.onended = function(){ if (after) after(); };
    return true;
  }

  function fall(){
    if (falling || mode === 'fall') return;
    falling = true;
    once(fallV, 'fall', function(){ falling = false; toIdle(); });
    setTimeout(function(){ if (falling) { falling = false; toIdle(); } }, 9000);
  }

  window.DUCKCLIP = {
    idle: toIdle,
    talk: talk,
    fall: fall,
    drink: function(){ if (mode === 'fall') return; once(drinkV, 'drink', toIdle); },
    sleep: function(){
      if (mode === 'fall') return;
      if (!sleepV || !sleepV.src) { toIdle(); return; }
      mode = 'sleep';
      play(sleepV);
      only(sleepV);
      stopAllExcept(sleepV);
      sleepV.onended = function(){ /* بتفضل على آخر لقطة وهي نايمة */ };
    },
    state: function(){ return mode; },
    warm: function(){ for (var i = 0; i < all.length; i++) { try { all[i].load(); } catch(e){} } }
  };

  toIdle();
  /* بنسخّن باقي المقاطع في وقت الفراغ عشان أول تاتش يبقى جاهز */
  var warmTimer = setTimeout(function(){ if (window.DUCKCLIP) window.DUCKCLIP.warm(); }, 1200);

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
