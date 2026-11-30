/* البطّة بالفيديو: بيبدّل الصورة الثابتة بمقاطع فيديو حسب الحالة */
(function(){
  'use strict';
  var C = window.DUCKCLIPS;
  if (!C) return;
  var scene = document.getElementById('scene');
  if (!scene) return;
  if (document.getElementById('clip')) return;

  var v = document.createElement('video');
  v.id = 'clip';
  v.muted = true;
  v.defaultMuted = true;
  v.playsInline = true;
  v.setAttribute('playsinline', '');
  v.setAttribute('muted', '');
  v.preload = 'auto';
  v.disablePictureInPicture = true;
  v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;' +
                    'transition:opacity .2s linear;z-index:3;pointer-events:none';
  scene.appendChild(v);

  /* الصورة الثابتة تفضل تحت الفيديو، فلو المقطع مش موجود أو لسه بيحمّل يبان هو */
  var face = document.getElementById('face');
  if (face) face.style.display = 'none';

  var srcs = {
    idle: C.idle || '',
    talk: (C.talk && C.talk.length) ? C.talk : [],
    fall: C.fall || '',
    drink: C.drink || '',
    sleep: C.sleep || ''
  };
  var mode = 'idle', cur = '', talkIdx = -1, talkActive = 0, talkTimer = 0, falling = false, endedHandler = null;

  function clearEnded(){
    if (endedHandler) { v.removeEventListener('ended', endedHandler); endedHandler = null; }
  }
  function tryPlay(n){
    n = n || 0;
    var p = v.play();
    if (p && p.catch) {
      p.catch(function(){
        /* أحيانًا المتصفح بيرفض أول طلب وهو لسه بيفك الترميز أو بيعمل seek */
        if (n < 3) setTimeout(function(){ tryPlay(n + 1); }, 120);
      });
    }
  }
  function start(src, loop, fromZero){
    cur = src;
    v.loop = !!loop;
    if (v.getAttribute('src') !== src) {
      v.src = src;
      fromZero = true;
    }
    if (fromZero) {
      try { v.pause(); } catch(e){}
      try { v.currentTime = 0; } catch(e){}
      if (v.currentTime > 0.05) { try { v.currentTime = 0; } catch(e){} }
    }
    tryPlay();
    v.style.opacity = '1';
  }
  function fadeOut(){
    v.style.opacity = '0';
    setTimeout(function(){ if (v.style.opacity === '0') { try { v.pause(); } catch(e){} } }, 260);
  }
  var idleTimer = 0;
  function idleOnce(){
    if (mode !== 'idle') return;
    start(srcs.idle, false, true);
    endedHandler = function(){
      clearEnded();
      if (mode !== 'idle') return;
      fadeOut();
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = setTimeout(function(){ idleTimer = 0; idleOnce(); }, 1600);
    };
    v.addEventListener('ended', endedHandler);
  }
  function toIdle(){
    mode = 'idle';
    clearEnded();
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    if (srcs.idle) idleOnce();
    else fadeOut();
  }
  function talk(){
    if (mode === 'fall' || mode === 'drink' || mode === 'sleep') return;
    if (!srcs.talk.length) return;
    var wasTalk = (mode === 'talk') && !v.paused && !v.ended;
    mode = 'talk';
    talkActive = Date.now() + 1200;
    if (!wasTalk) {
      talkIdx = (talkIdx + 1) % srcs.talk.length;
      clearEnded();
      if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
      start(srcs.talk[talkIdx], false, true);
      endedHandler = function(){
        clearEnded();
        if (mode !== 'talk') return;
        if (Date.now() < talkActive) { start(srcs.talk[talkIdx], false, true); }
        else { toIdle(); }
      };
      v.addEventListener('ended', endedHandler);
    }
    if (talkTimer) clearTimeout(talkTimer);
    talkTimer = setTimeout(function(){
      talkTimer = 0;
      if (mode === 'talk' && (v.paused || v.ended)) toIdle();
    }, 1400);
  }
  function once(name, after){
    var src = srcs[name];
    if (!src) { if (after) after(); return false; }
    mode = name;
    clearEnded();
    start(src, false, true);
    endedHandler = function(){ clearEnded(); if (after) after(); };
    v.addEventListener('ended', endedHandler);
    return true;
  }
  function fall(){
    if (falling || mode === 'fall') return;
    falling = true;
    once('fall', function(){ falling = false; toIdle(); });
    setTimeout(function(){ if (falling) { falling = false; toIdle(); } }, 9000);
  }

  window.DUCKCLIP = {
    idle: toIdle,
    talk: talk,
    fall: fall,
    drink: function(){ if (mode === 'fall') return; once('drink', toIdle); },
    sleep: function(){
      if (mode === 'fall') return;
      if (!srcs.sleep) { toIdle(); return; }
      mode = 'sleep';
      clearEnded();
      start(srcs.sleep, true, true);
    },
    state: function(){ return mode; }
  };

  /* بنجهّز المقطع من الأول عشان أول تاتش يشتغل على طول */
  if (srcs.talk.length) { v.src = srcs.talk[0]; try { v.load(); } catch(e){} }
  toIdle();

  /* دبل تاتش على الرجلين: تقع */
  var lastTap = 0;
  scene.addEventListener('pointerdown', function(e){
    var r = scene.getBoundingClientRect();
    if (!r.height) return;
    var y = (e.clientY - r.top) / r.height;
    if (y < 0.72) return;
    var now = Date.now();
    if (now - lastTap < 450) { lastTap = 0; fall(); }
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
