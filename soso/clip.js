/* البطّة بالفيديو: بيبدّل الصورة الثابتة بمقاطع فيديو حسب الحالة */
(function(){
  'use strict';
  var C = window.DUCKCLIPS;
  if (!C) return;
  var scene = document.getElementById('scene');
  if (!scene) return;
  if (document.getElementById('clip')) return;

  var face = document.getElementById('face');
  if (face) face.style.display = 'none';

  var srcs = {
    idle: C.idle || '',
    talk: (C.talk && C.talk.length) ? C.talk : [],
    fall: C.fall || '',
    drink: C.drink || '',
    sleep: C.sleep || ''
  };

  function mkVideo(id){
    var el = document.createElement('video');
    el.id = id;
    el.muted = true;
    el.defaultMuted = true;
    el.playsInline = true;
    el.setAttribute('playsinline', '');
    el.setAttribute('muted', '');
    el.preload = 'auto';
    el.disablePictureInPicture = true;
    el.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;' +
                       'opacity:0;transition:opacity .32s linear;z-index:3;pointer-events:none';
    scene.appendChild(el);
    return el;
  }
  var A = mkVideo('clip'), B = mkVideo('clipB');
  var front = A, back = B;

  var mode = 'idle', cur = '', talkIdx = -1, talkActive = 0, talkTimer = 0,
      falling = false, idleTimer = 0, swapping = false, endedHandler = null;

  function clearEnded(){
    if (endedHandler) { front.removeEventListener('ended', endedHandler); endedHandler = null; }
  }
  function tryPlay(el, n){
    n = n || 0;
    var p = el.play();
    if (p && p.catch) p.catch(function(){ if (n < 3) setTimeout(function(){ tryPlay(el, n + 1); }, 120); });
  }
  function seek0(el){
    try { el.pause(); } catch(e){}
    try { el.currentTime = 0; } catch(e){}
    if (el.currentTime > 0.05) { try { el.currentTime = 0; } catch(e){} }
  }
  /* بيحط المقطع على العنصر الخلفي وبيعمل تبديل ناعم */
  function show(src, loop, fadeMs, force){
    if (!src) return false;
    if (!force && cur === src && !front.paused && !front.ended) { front.loop = !!loop; return true; }
    swapping = true;
    cur = src;
    clearEnded();
    back.loop = !!loop;
    if (back.getAttribute('src') !== src) back.src = src;
    seek0(back);
    tryPlay(back);
    var ms = (fadeMs === 0) ? 0 : 320;
    back.style.transition = 'opacity ' + ms + 'ms linear';
    front.style.transition = 'opacity ' + ms + 'ms linear';
    back.style.opacity = '1';
    front.style.opacity = '0';
    var oldFront = front;
    front = back; back = oldFront;
    setTimeout(function(){
      try { back.pause(); } catch(e){}
      swapping = false;
    }, ms + 60);
    return true;
  }
  function toIdle(){
    mode = 'idle';
    clearEnded();
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    if (!srcs.idle) {
      front.style.opacity = '0';
      setTimeout(function(){ if (mode === 'idle') try { front.pause(); } catch(e){} }, 340);
      return;
    }
    show(srcs.idle, true, 0);
    /* لو المقطع مش بيرجع لنفس الوضع، بنعمل تبديل ناعم قبل الآخر بشوية */
    front.addEventListener('timeupdate', idleWatch);
  }
  function idleWatch(){
    if (mode !== 'idle' || swapping) return;
    var d = front.duration;
    if (!d || !isFinite(d)) return;
    if (d - front.currentTime < 0.36 && d - front.currentTime > 0.1) {
      var el = front;
      el.removeEventListener('timeupdate', idleWatch);
      show(srcs.idle, true, 340, true);
      front.addEventListener('timeupdate', idleWatch);
    }
  }
  function talk(){
    if (mode === 'fall' || mode === 'drink' || mode === 'sleep') return;
    if (!srcs.talk.length) return;
    var wasTalk = (mode === 'talk') && !front.paused && !front.ended;
    mode = 'talk';
    talkActive = Date.now() + 1200;
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = 0; }
    if (!wasTalk) {
      front.removeEventListener('timeupdate', idleWatch);
      talkIdx = (talkIdx + 1) % srcs.talk.length;
      clearEnded();
      show(srcs.talk[talkIdx], false, 200);
      endedHandler = function(){
        clearEnded();
        if (mode !== 'talk') return;
        if (Date.now() < talkActive) { show(srcs.talk[talkIdx], false, 120); }
        else { toIdle(); }
      };
      front.addEventListener('ended', endedHandler);
    }
    if (talkTimer) clearTimeout(talkTimer);
    talkTimer = setTimeout(function(){
      talkTimer = 0;
      if (mode === 'talk' && (front.paused || front.ended)) toIdle();
    }, 1400);
  }
  function once(name, after){
    var src = srcs[name];
    if (!src) { if (after) after(); return false; }
    mode = name;
    clearEnded();
    front.removeEventListener('timeupdate', idleWatch);
    show(src, false, 200);
    endedHandler = function(){ clearEnded(); if (after) after(); };
    front.addEventListener('ended', endedHandler);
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
      front.removeEventListener('timeupdate', idleWatch);
      show(srcs.sleep, false, 320);
      /* بتفضل على آخر لقطة وهي نايمة، لحد ما تصحى */
      endedHandler = function(){ clearEnded(); };
      front.addEventListener('ended', endedHandler);
    },
    state: function(){ return mode; }
  };

  /* بنجهّز مقاطع الكلام من الأول عشان أول تاتش يشتغل على طول */
  if (srcs.talk.length) { try { back.src = srcs.talk[0]; } catch(e){} }
  toIdle();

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
