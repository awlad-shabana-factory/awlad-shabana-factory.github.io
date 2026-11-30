(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var body = document.body;
  var scene = $('scene');

  /* ---------- خلفية المشهد ---------- */
  if (window.DUCKSCENE) scene.style.backgroundImage = "url('" + window.DUCKSCENE + "')";

  /* ---------- صوت ---------- */
  var AC = null;
  function ac(){
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ return null; } }
    if (AC.state === 'suspended') { try { AC.resume(); } catch(e){} }
    return AC;
  }
  var analyser = null;
  function ensureAnalyser(c){
    if (!analyser) {
      try {
        analyser = c.createAnalyser();
        analyser.fftSize = 512;
        analyser.smoothingTimeConstant = 0.55;
        analyser.connect(c.destination);
      } catch(e){ analyser = null; }
    }
    return analyser;
  }
  var V = window.DUCKVOICE || {};
  var V2 = window.DUCKVOICE2 || {};
  for (var _vk in V2) { if (V2[_vk]) V[_vk] = V2[_vk]; }
  if (V.v57) V.quack = V.v57;
  var V3 = window.DUCKVOICE3 || {};
  for (var _sk in V3) { if (V3[_sk]) V[_sk] = V3[_sk]; }
  var cacheA = {};
  /* بنجهّز الأصوات كروابط blob مرة واحدة عشان أول تشغيل يبقى فوري */
  var VU = {};
  (function(){
    for (var k in V) {
      try {
        var str = V[k], i = str.indexOf(',');
        var bin = atob(str.slice(i + 1)), n = bin.length, arr = new Uint8Array(n);
        for (var j = 0; j < n; j++) arr[j] = bin.charCodeAt(j);
        VU[k] = URL.createObjectURL(new Blob([arr], { type: 'audio/mp4' }));
      } catch(e) { VU[k] = V[k]; }
    }
  })();
  var duckBusyUntil = 0;

  function tts(t){
    try {
      var u = new SpeechSynthesisUtterance(t);
      u.lang = 'ar-EG'; u.rate = 0.9; u.pitch = 1.35;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch(e){}
  }
  var lastVoiceAt = 0;
  function voice(key, fallbackText, cb){
    if (Date.now() - lastVoiceAt < 900) return;
    lastVoiceAt = Date.now();
    duckBusyUntil = Date.now() + 6000;
    if (window.DUCKCLIP) window.DUCKCLIP.talk();
    var src = VU[key] || V[key];
    if (src) {
      try {
        var a = cacheA[key];
        if (!a) { a = new Audio(src); a.preload = 'auto'; cacheA[key] = a; }
        for (var _ok in cacheA) { var _oa = cacheA[_ok]; if (_oa && _oa !== a) { try { _oa.pause(); _oa.currentTime = 0; } catch(e){} } }
        try {
          var cc = ac();
          if (cc) {
            var an = ensureAnalyser(cc);
            if (an) {
              if (!a._ms) { a._ms = cc.createMediaElementSource(a); a._ms._to = an; a._ms.connect(an); }
              else if (a._ms._to !== an) { a._ms.disconnect(); a._ms.connect(an); a._ms._to = an; }
            }
          }
        } catch(e){}
        a.onended = function(){ a.onended = null; duckBusyUntil = Date.now() + 350; if (window.DUCKCLIP) window.DUCKCLIP.idle(); if (cb) cb(); };
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function(){ duckBusyUntil = Date.now() + 1200; if (fallbackText) tts(fallbackText); if (cb) setTimeout(cb, 1200); });
        return;
      } catch(e){}
    }
    duckBusyUntil = Date.now() + 1200;
    if (fallbackText) tts(fallbackText);
    if (cb) setTimeout(cb, 1200);
  }
  var LINES = {
    v19: 'صباح الخير يا سوسو! إنتي صحيتي؟ يلا تعالي نلعب سوا!',
    v20: 'سوسو حبيبتي، إنتي لسه صاحية؟ تعالي نلعب شوية بهدوء.',
    v21: 'سووووسو! إنتي جيتي! وحشتيني أوي يا حبيبتي!',
    v22: 'بتدغدغيني! هههه',
    v23: 'يا حبيبتي إنتي!',
    v24: 'بصي، أنا جميلة؟',
    v25: 'تعالي حضن!',
    v26: 'قوليلي يا سوسو، عايزة تقولي إيه؟',
    v27: 'إيه يا حبيبتي؟ قوليلي تاني، لولو سامعاكي.',
    v28: 'سوسو، أنا عطشانة! هاتيلي ميّه يا حبيبتي.',
    v29: 'شطورة يا سوسو، شكراً يا قلبي!',
    v30: 'مممم، إيه الحلاوة دي!',
    v31: 'عايزة كمان يا سوسو!',
    v32: 'بطني شبعت، بحبك يا سوسو!',
    v33: 'المَيّه دافية أوي!',
    v34: 'ياااه، أنا بقيت نضيفة!',
    v35: 'بصي الفقاقيع يا سوسو!',
    v36: 'يلا يا سوسو، لولو هتنام شوية.',
    v37: 'تصبحي على خير يا حبيبتي، بحبك.',
    v38: 'ششش، لولو بتنام يا سوسو.',
    v39: 'فرقعي الفقاقيع يا سوسو!',
    v40: 'سوسو، فين اللون الأحمر؟',
    v41: 'سوسو، فين اللون الأصفر؟',
    v42: 'سوسو، فين اللون الأزرق؟',
    v43: 'شطووورة يا سوسو! برافو عليكي!',
    v44: 'حلوة دي! طب تعالي نجرب اللون التاني.',
    v45: 'يا قلب لولو!',
    v46: 'يا قمر!',
    v47: 'يا روح البطّة!',
    v48: 'أنا بحبك يا سوسو.',
    v49: 'تعالي نلعب.',
    v50: 'بتعملي إيه يا حبيبتي؟',
    v51: 'مياااو! أنا بقيت قطة يا سوسو!',
    v52: 'هوهو! أنا بقيت كلب!',
    v53: 'موووو! أنا بقيت بقرة!',
    v54: 'تويت تويت! أنا بقيت عصفورة!',
    v55: 'عايزة آكل.',
    v56: 'أنا نعسانة.',
    v57: 'كواااااك!'
  };
  /* بنقول الجملة المسجّلة وبنكتب نفس كلامها في الفقاعة */
  function say(key){
    var t = LINES[key];
    if (!t) return;
    voice(key, t);
    bubble(t);
  }
  window.DUCKSAY = say;
  function tone(type, f0, f1, dur, vol, when){
    var c = ac(); if (!c) return;
    var t = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, freq, q, when){
    var c = ac(); if (!c) return;
    var t = c.currentTime + (when || 0);
    var n = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) { var k = 1 - i / n; d[i] = (Math.random() * 2 - 1) * k; }
    var s = c.createBufferSource(); s.buffer = buf;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 1;
    var g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t);
  }
  function birds(){
    var c = ac(); if (!c) return;
    for (var i = 0; i < 5; i++) {
      (function(k){
        setTimeout(function(){
          tone('sine', 2200 + Math.random() * 900, 3200 + Math.random() * 800, 0.09, 0.05);
          setTimeout(function(){ tone('sine', 2600, 3600, 0.07, 0.035); }, 110);
        }, k * 230 + Math.random() * 120);
      })(i);
    }
  }
  function splash(){ noise(0.35, 0.28, 1400, 0.7); tone('sine', 900, 300, 0.18, 0.12, 0.02); tone('sine', 700, 250, 0.16, 0.1, 0.12); }
  function rustle(){ noise(0.28, 0.18, 2600, 0.6); noise(0.2, 0.12, 3400, 0.8, 0.12); }

  /* ---------- مساعدات ---------- */
  var lastTouch = Date.now();
  function touch(){ lastTouch = Date.now(); }

  function pulse(cls, ms){
    scene.classList.remove('pulse', 'jump', 'tilt');
    void scene.offsetWidth;
    scene.classList.add(cls);
    setTimeout(function(){ scene.classList.remove(cls); }, ms || 700);
  }

  var bubbleEl = $('bubble'), bubbleTimer = null;
  function bubble(text){
    if (!text) return;
    bubbleEl.textContent = text;
    bubbleEl.classList.add('show');
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(function(){ bubbleEl.classList.remove('show'); }, Math.max(1900, text.length * 95));
  }

  function scenePoint(){
    var r = scene.getBoundingClientRect();
    return { x: r.left + r.width * 0.5, y: r.top + r.height * 0.42, r: r };
  }

  function particles(kind, count, cx, cy){
    var layer = $('fx');
    var pt = scenePoint();
    var baseX = (typeof cx === 'number') ? cx : pt.x;
    var baseY = (typeof cy === 'number') ? cy : pt.y;
    for (var i = 0; i < count; i++) {
      var el = document.createElement('div');
      var isEmoji = kind.indexOf('spark:') === 0;
      if (isEmoji) { el.className = 'spark'; el.textContent = kind.slice(6); }
      else { el.className = kind === 'bub' ? 'bub' : 'drop'; }
      var size = isEmoji ? 20 + Math.random() * 10 : (kind === 'bub' ? 14 + Math.random() * 26 : 9 + Math.random() * 6);
      el.style.width = size + 'px'; el.style.height = size + 'px';
      el.style.left = (baseX + (Math.random() - 0.5) * pt.r.width * 0.42) + 'px';
      el.style.top = (baseY + (Math.random() - 0.5) * pt.r.height * 0.16) + 'px';
      layer.appendChild(el);
      var dx = (Math.random() - 0.5) * 110, dy = (kind === 'bub' || isEmoji) ? -(70 + Math.random() * 130) : (60 + Math.random() * 90);
      var an = el.animate(
        [{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.1)', opacity: 0 }],
        { duration: 900 + Math.random() * 700, easing: 'ease-out' }
      );
      an.onfinish = (function(node){ return function(){ node.remove(); }; })(el);
    }
  }

  /* ---------- ردود البطّة ---------- */
  var sleeping = false, quackCount = 0, tapTimes = [], petName = 0, flowerN = 0;

  function quack(cx, cy){
    quackCount++;
    tapTimes.push(Date.now());
    tapTimes = tapTimes.filter(function(t){ return Date.now() - t < 2500; });
    if (tapTimes.length >= 5) {
      tapTimes = [];
      say('v48');
      pulse('jump', 700);
      particles('spark:💗', 5, cx, cy);
      return;
    }
    if (quackCount % 5 === 0) {
      say(['v45', 'v46', 'v47'][petName++ % 3]);
      pulse('jump', 700);
      return;
    }
    voice('quack', 'كواك كواك');
    bubble('كواك كواك');
    if (window.DUCKCLIP && window.DUCKCLIP.foot) window.DUCKCLIP.foot();
    pulse('pulse', 600);
    particles('drop', 3, cx, cy);
  }
  var petIdx = 0, petKeys = ['v23', 'v24', 'v25'];
  function ask(cx, cy){
    say(petKeys[petIdx++ % petKeys.length]);
    if (window.DUCKCLIP && window.DUCKCLIP.head) window.DUCKCLIP.head();
    pulse('tilt', 800);
  }
  function laugh(cx, cy){
    voice('sfxLaugh');
    setTimeout(function(){ say('v22'); }, 3200);
    if (window.DUCKCLIP && window.DUCKCLIP.belly) window.DUCKCLIP.belly();
    pulse('jump', 700);
    particles('spark:💛', 4, cx, cy);
  }

  /* ---------- نقاط اللمس ---------- */
  var hotspots = document.querySelectorAll('.hs');
  for (var hi = 0; hi < hotspots.length; hi++) {
    hotspots[hi].addEventListener('pointerdown', function(e){
      e.stopPropagation();
      touch();
      var act = this.getAttribute('data-act');
      var x = e.clientX, y = e.clientY;
      if (sleeping && act !== 'sun') { return; }
      if (act === 'ask') { ask(x, y); }
      else if (act === 'laugh') { laugh(x, y); }
      else if (act === 'quack') { quack(x, y); }
      else if (act === 'bow') {
        say('v24');
        setTimeout(function(){ voice('sfxKiss'); }, 2700);
        if (window.DUCKCLIP && window.DUCKCLIP.shy) window.DUCKCLIP.shy();
        pulse('tilt', 800);
        particles('spark:💗', 4, x, y);
      }
      else if (act === 'sun') {
        voice('sfxLaugh');
        bubble('الشمس بتضحك ☀️');
        particles('spark:✨', 6, x, y);
      }
      else if (act === 'lake') {
        splash(); particles('bub', 6, x, y);
        if (window.DUCKCLIP && window.DUCKCLIP.wing) window.DUCKCLIP.wing();
        setTimeout(function(){ say('v28'); }, 320);
        setTimeout(function(){ say('v29'); }, 4200);
      }
      else if (act === 'bucket') {
        particles('drop', 6, x, y);
        say('v28');
        if (window.DUCKCLIP && window.DUCKCLIP.drink) window.DUCKCLIP.drink();
        pulse('tilt', 800);
      }
      else if (act === 'flower') {
        rustle();
        particles('spark:🌸', 5, x, y);
        say(['v49', 'v50'][flowerN++ % 2]);
      }
    });
  }

  /* ---------- مية ---------- */
  $('waterBtn').addEventListener('click', function(){
    touch();
    if (window.DUCKCLIP) window.DUCKCLIP.drink();
    pulse('tilt', 900);
    particles('drop', 5);
    setTimeout(function(){ say('v28'); }, 300);
    setTimeout(function(){ say('v29'); }, 4200);
    setTimeout(function(){ voice('sfxSneeze'); }, 7000);
  });

  /* ---------- أكل ---------- */
  var picker = $('foodPicker');
  var foodIdx = 0;
  $('foodBtn').addEventListener('click', function(){
    touch();
    picker.classList.toggle('show');
    $('foodBtn').classList.toggle('on', picker.classList.contains('show'));
    if (picker.classList.contains('show')) say('v55');
  });
  picker.addEventListener('click', function(e){
    var b = e.target.closest ? e.target.closest('button[data-food]') : null;
    if (!b) return;
    touch();
    picker.classList.remove('show'); $('foodBtn').classList.remove('on');
    var food = b.getAttribute('data-food');
    var r = scene.getBoundingClientRect();
    var el = document.createElement('div');
    var FE = {apple:'🍎', banana:'🍌', carrot:'🥕', bread:'🍞', corn:'🌽', melon:'🍉'};
    el.textContent = FE[food] || '🍎';
    el.style.cssText = 'position:absolute;font-size:34px;left:' + (r.left + r.width * 0.55) + 'px;top:' + (r.top + r.height * 0.42) + 'px';
    $('fx').appendChild(el);
    el.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(90px) scale(.35)', opacity: 0 }], { duration: 950 }).onfinish = function(){ el.remove(); };
    pulse('pulse', 600);
    var fk = ['v30', 'v31', 'v32'][foodIdx++ % 3];
    setTimeout(function(){ say(fk); pulse('jump', 700); }, 650);
  });

  /* ---------- حمام ---------- */
  $('bathBtn').addEventListener('click', function(){
    touch();
    particles('bub', 16);
    splash();
    pulse('jump', 700);
    setTimeout(function(){ say('v33'); }, 350);
    setTimeout(function(){ say('v34'); }, 3500);
    setTimeout(function(){ say('v35'); }, 6300);
    setTimeout(function(){ particles('bub', 9); }, 900);
  });

  /* ---------- شكل جديد ---------- */
  var dressList = ['none', 'cap', 'crown', 'hearts'];
  var dressIndex = 0;
  function applyDress(){
    var d = dressList[dressIndex];
    $('accCap').classList.toggle('show', d === 'cap');
    $('accCrown').classList.toggle('show', d === 'crown');
    $('accHearts').classList.toggle('show', d === 'hearts');
  }
  $('dressBtn').addEventListener('click', function(){
    touch();
    dressIndex = (dressIndex + 1) % dressList.length;
    applyDress();
    pulse('tilt', 800);
    voice('quack', 'كواك كواك');
    bubble('كواك كواك');
  });

  /* ---------- نوم ---------- */
  var lullabyTimer = null;
  function startLullaby(){
    stopLullaby();
    var notes = [523.25, 587.33, 659.25, 523.25, 587.33, 493.88, 523.25, 440];
    var i = 0;
    lullabyTimer = setInterval(function(){
      if (!sleeping) return;
      tone('sine', notes[i % notes.length], 0, 1.1, 0.06);
      tone('sine', notes[i % notes.length] / 2, 0, 1.4, 0.035, 0.05);
      i++;
    }, 950);
  }
  function stopLullaby(){ if (lullabyTimer) { clearInterval(lullabyTimer); lullabyTimer = null; } }
  function sleepNow(){
    if (window.DUCKCLIP) window.DUCKCLIP.sleep();
    sleeping = true; body.classList.add('night');
    $('sleepBtn').classList.add('on');
    say('v56');
    setTimeout(function(){ say('v36'); }, 2000);
    setTimeout(function(){ voice('sfxYawn'); }, 5600);
    setTimeout(function(){ say('v38'); }, 8300);
    bubble('يلا ننام 💤');
    startLullaby();
  }
  function wakeNow(){
    if (window.DUCKCLIP) window.DUCKCLIP.idle();
    sleeping = false; body.classList.remove('night');
    $('sleepBtn').classList.remove('on');
    stopLullaby();
    say('v19');
    pulse('jump', 700);
  }
  $('sleepBtn').addEventListener('click', function(){ touch(); if (sleeping) wakeNow(); else sleepNow(); });
  $('night').addEventListener('pointerdown', function(){ touch(); if (sleeping) wakeNow(); });

  /* ---------- سماع مستمر (كشف الكلام) ---------- */
  var micStream = null, procNode = null, listening = false, capturing = false;
  var noiseFloor = 0.004, capChunks = [], history = [], silenceMs = 0, speechMs = 0;
  var srGlobal = 44100;

  function setBadge(state){ var b = $('micBadge'); if (b) b.className = state; }
  function canHear(){ return listening && !sleeping && !capturing && Date.now() > duckBusyUntil; }
  function showPerm(on){ var p = $('perm'); if (p) p.classList.toggle('show', !!on); }

  function startListening(){
    if (listening) return Promise.resolve(true);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(false);
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
      .then(function(stream){
        micStream = stream;
        var c = ac();
        if (!c) return false;
        srGlobal = c.sampleRate;
        var srcNode = c.createMediaStreamSource(stream);
        procNode = c.createScriptProcessor(2048, 1, 1);
        procNode.onaudioprocess = onAudio;
        srcNode.connect(procNode);
        var sink = c.createGain(); sink.gain.value = 0;
        procNode.connect(sink); sink.connect(c.destination);
        listening = true; setBadge('on');
        setTimeout(function(){ say('v26'); }, 400);
        return true;
      })
      .catch(function(){ listening = false; setBadge('off'); return false; });
  }
  function stopListening(){
    listening = false; setBadge('off');
    if (procNode) { try { procNode.disconnect(); } catch(e){} procNode = null; }
    if (micStream) { try { micStream.getTracks().forEach(function(t){ t.stop(); }); } catch(e){} micStream = null; }
  }
  function onAudio(e){
    if (!canHear()) return;
    var data = e.inputBuffer.getChannelData(0);
    var sum = 0, i;
    for (i = 0; i < data.length; i++) sum += data[i] * data[i];
    var rms = Math.sqrt(sum / data.length);
    var ms = (data.length / srGlobal) * 1000;
    if (!capturing) {
      noiseFloor = noiseFloor * 0.97 + rms * 0.03;
      history.push(new Float32Array(data));
      var maxHist = Math.ceil(1200 / ms);
      while (history.length > maxHist) history.shift();
    }
    var thr = Math.max(0.018, noiseFloor * 2.8);
    if (rms > thr) { speechMs += ms; silenceMs = 0; }
    else { silenceMs += ms; speechMs = Math.max(0, speechMs - ms * 0.5); }

    if (!capturing && rms > thr && speechMs >= 80) {
      capturing = true;
      capChunks = history.slice();
      speechMs = 0;
      setBadge('hear');
      touch();
    }
    if (capturing) {
      capChunks.push(new Float32Array(data));
      var capMs = capChunks.length * ms;
      if (silenceMs > 650 || capMs > 6000) {
        capturing = false;
        history = [];
        var chunks = capChunks; capChunks = [];
        setBadge(listening ? 'on' : 'off');
        if (capMs > 400) repeatVoice(chunks);
        else setTimeout(function(){ say('v27'); }, 500);
      }
    }
  }
  function repeatVoice(chunks){
    var c = ac();
    if (!c) return;
    var len = 0, i;
    for (i = 0; i < chunks.length; i++) len += chunks[i].length;
    if (len < 2000) return;
    var buf = c.createBuffer(1, len, srGlobal);
    var ch = buf.getChannelData(0), off = 0;
    for (i = 0; i < chunks.length; i++) { ch.set(chunks[i], off); off += chunks[i].length; }
    var s = c.createBufferSource();
    s.buffer = buf;
    s.playbackRate.value = 1.55;
    var shelf = c.createBiquadFilter();
    shelf.type = 'highshelf'; shelf.frequency.value = 2200; shelf.gain.value = 4;
    var g = c.createGain(); g.gain.value = 1.0;
    var an2 = ensureAnalyser(c);
    s.connect(shelf); shelf.connect(g); g.connect(an2 || c.destination);
    var durMs = (len / srGlobal) * 1000 / 1.55;
    duckBusyUntil = Date.now() + durMs + 900;
    pulse('jump', 700);
    s.onended = function(){
      setTimeout(function(){
        if (Math.random() < 0.7) { voice('praise', 'برافو يا بتوتة!'); bubble('برافو يا بتوتة!'); }
        else { voice('soso2', 'يا سوسو يا حبيبتي، يا قمر!'); bubble('يا سوسو يا حبيبتي، يا قمر!'); }
      }, 320);
    };
    s.start();
  }

  $('permYes').addEventListener('click', function(){
    touch();
    startListening().then(function(ok){
      if (ok) { showPerm(false); voice('soso1', 'ياسوسو! تعالي العبي معايا!'); bubble('ياسوسو! تعالي العبي معايا!'); }
      else {
        var m = $('permMsg');
        if (m) m.textContent = 'معلش، البطّة مش سامعة. تقدري تلعبي معاها باللمس، ولو عايزة تسمّعها اسمحي بالميكروفون من إعدادات المتصفح.';
        showPerm(true);
      }
    });
  });
  $('permNo').addEventListener('click', function(){ touch(); showPerm(false); });
  $('micBadge').addEventListener('click', function(){
    touch();
    if (listening) { stopListening(); }
    else { showPerm(true); }
  });
  /* إذن الميكروفون بيطلب بس لما تدوس على زرار الميكروفون */
  if (navigator.permissions && navigator.permissions.query) {
    try {
      navigator.permissions.query({ name: 'microphone' }).then(function(p){
        if (p.state === 'granted') { startListening(); }
      }).catch(function(){});
    } catch(e){}
  }

  /* ---------- حركة الوش: الكلام والرمش ---------- */
  var mouthEl = $('mouth');
  var talkBuf = null, amp = 0;
  function talkLoop(){
    if (analyser && Date.now() < duckBusyUntil) {
      if (!talkBuf) talkBuf = new Uint8Array(analyser.fftSize);
      analyser.getByteTimeDomainData(talkBuf);
      var sum = 0, i, v;
      for (i = 0; i < talkBuf.length; i++) { v = (talkBuf[i] - 128) / 128; sum += v * v; }
      var rms = Math.sqrt(sum / talkBuf.length);
      var target = Math.min(1, rms * 3.4);
      amp += (target - amp) * 0.4;
      if (mouthEl) mouthEl.style.transform = 'scaleY(' + (0.08 + amp * 0.92).toFixed(3) + ')';
      scene.style.translate = '0 ' + (amp * 4.5).toFixed(2) + 'px';
    }
    requestAnimationFrame(talkLoop);
  }
  requestAnimationFrame(talkLoop);

  /* ---------- صباح الخير أول ما تصحى ---------- */
  var greeted = false;
  function greet(now){
    if (greeted) return;
    greeted = true;
    birds();
    var hr = new Date().getHours(), gk = (hr >= 18 || hr < 5) ? 'v20' : 'v19';
    if (now) { say(gk); return; }
    setTimeout(function(){ say(gk); }, 350);
  }
  /* أول لمسة في اللعبة = بنسلّم عليها بالصوت المسجّل (الصوت محتاج لمسة عشان يشتغل) */
  window.addEventListener('pointerdown', function(){ if (!greeted) greet(true); }, { once: true, capture: true });
  window.addEventListener('duckawake', function(){
    bubble('صباح الخير يا سوسو ☀️');
  });

  /* ---------- وحشتيني لما ترجع ---------- */
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 45000 && !sleeping) {
      hiddenAt = 0;
      say('v21');
      pulse('jump', 700);
    }
  });

  /* ---------- تنادي عليها لو سابتها ---------- */
  var calls = [
    { key: 'idle', text: 'ياااه، إنتي رحتي فين؟' },
    { key: 'soso1', text: 'ياسوسو! تعالي العبي معايا!' },
    { key: 'soso2', text: 'يا سوسو يا حبيبتي، يا قمر!' },
    { key: 'soso3', text: 'سوسو، وحشتيني أوي!' }
  ];
  var callIndex = 0;
  setInterval(function(){
    if (sleeping || capturing || Date.now() < duckBusyUntil) return;
    if (false && Date.now() - lastTouch > 16000) {
      lastTouch = Date.now();
      var c = calls[callIndex % calls.length];
      callIndex++;
      voice(c.key, c.text);
      bubble(c.text);
      pulse('tilt', 900);
    }
  }, 4000);

  /* ---------- الرئيسية: ضغط طويل ---------- */
  var homeTimer = null, ring = document.querySelector('#home circle.ring');
  function startHome(){
    var t0 = Date.now();
    ring.style.strokeDashoffset = '132';
    homeTimer = setInterval(function(){
      var p = Math.min(1, (Date.now() - t0) / 1200);
      ring.style.strokeDashoffset = String(132 * (1 - p));
      if (p >= 1) { clearInterval(homeTimer); homeTimer = null; location.href = 'index.html'; }
    }, 40);
  }
  function cancelHome(){
    if (homeTimer) { clearInterval(homeTimer); homeTimer = null; }
    ring.style.strokeDashoffset = '132';
  }
  var homeEl = $('home');
  homeEl.addEventListener('pointerdown', function(e){ e.stopPropagation(); startHome(); });
  homeEl.addEventListener('pointerup', cancelHome);
  homeEl.addEventListener('pointerleave', cancelHome);
  homeEl.addEventListener('pointercancel', cancelHome);

  /* ---------- فتح الصوت من أول لمسة ---------- */
  window.addEventListener('pointerdown', function once(){ ac(); window.removeEventListener('pointerdown', once); }, { once: true });

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator) {
    addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); });
  }
})();
