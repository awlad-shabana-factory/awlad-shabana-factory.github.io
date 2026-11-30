(function(){
  'use strict';
  var $ = function(id){ return document.getElementById(id); };
  var body = document.body;

  /* ---------- audio ---------- */
  var AC = null;
  function ac(){
    if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){ return null; } }
    if (AC.state === 'suspended') { try { AC.resume(); } catch(e){} }
    return AC;
  }
  var V = window.DUCKVOICE || {};
  var cacheA = {};
  var busyUntil = 0;
  function tts(t){
    try {
      var u = new SpeechSynthesisUtterance(t);
      u.lang = 'ar-EG'; u.rate = 0.9; u.pitch = 1.35;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch(e){}
  }
  function voice(key, fallbackText, cb){
    var src = V[key];
    if (src) {
      try {
        var a = cacheA[key];
        if (!a) { a = new Audio(src); a.preload = 'auto'; cacheA[key] = a; }
        a.onended = function(){ a.onended = null; if (cb) cb(); };
        a.currentTime = 0;
        var p = a.play();
        if (p && p.catch) p.catch(function(){ if (fallbackText) tts(fallbackText); if (cb) setTimeout(cb, 1200); });
        return;
      } catch(e){}
    }
    if (fallbackText) tts(fallbackText);
    if (cb) setTimeout(cb, 1200);
  }
  function tone(type, f0, f1, dur, vol, when, vibrato){
    var c = ac(); if (!c) return;
    var t = c.currentTime + (when || 0);
    var o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + dur);
    if (vibrato) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = vibrato; lg.gain.value = f0 * 0.05; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur); }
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
  function splash(){ noise(0.35, 0.28, 1400, 0.7); tone('sine', 900, 300, 0.18, 0.12, 0.02); tone('sine', 700, 250, 0.16, 0.1, 0.12); }
  function rustle(){ noise(0.28, 0.18, 2600, 0.6); noise(0.2, 0.12, 3400, 0.8, 0.12); }
  function beep(){ tone('square', 880, 880, 0.1, 0.16); tone('square', 1180, 1180, 0.1, 0.16, 0.13); }

  /* ---------- animation helpers ---------- */
  var duckWrap = $('duckWrap'), duckSvg = $('duckSvg');
  function anim(cls, ms){
    duckWrap.classList.remove(cls); void duckWrap.offsetWidth; duckWrap.classList.add(cls);
    setTimeout(function(){ duckWrap.classList.remove(cls); }, ms || 700);
  }
  function particles(kind, count){
    var layer = $('bubbleLayer');
    var r = duckWrap.getBoundingClientRect();
    for (var i = 0; i < count; i++) {
      var el = document.createElement('div');
      el.className = kind === 'bub' ? 'bub' : 'drop';
      var size = kind === 'bub' ? 14 + Math.random() * 26 : 8 + Math.random() * 6;
      el.style.width = size + 'px'; el.style.height = size + 'px';
      el.style.left = (r.left + r.width * (0.2 + Math.random() * 0.6)) + 'px';
      el.style.top = (r.top + r.height * (0.15 + Math.random() * 0.4)) + 'px';
      layer.appendChild(el);
      var dx = (Math.random() - 0.5) * 90, dy = kind === 'bub' ? -(60 + Math.random() * 120) : (60 + Math.random() * 90);
      var an = el.animate(
        [{ transform: 'translate(0,0) scale(.6)', opacity: 1 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.1)', opacity: 0 }],
        { duration: 900 + Math.random() * 700, easing: 'ease-out' }
      );
      an.onfinish = (function(node){ return function(){ node.remove(); }; })(el);
    }
  }

  /* ---------- state ---------- */
  var lastTouch = Date.now();
  var sleeping = false;
  var dressIndex = 0;
  var dressList = ['none', 'bow', 'cap', 'ring', 'pink', 'blue'];
  var lullabyTimer = null;
  var quackCount = 0;

  function touch(){ lastTouch = Date.now(); }

  /* ---------- duck taps ---------- */
  var tapTimes = [];
  function quack(){
    quackCount++;
    tapTimes.push(Date.now());
    tapTimes = tapTimes.filter(function(t){ return Date.now() - t < 2500; });
    if (tapTimes.length >= 5) {
      tapTimes = [];
      voice('love', 'أنا بحبك');
      anim('jump', 600);
      return;
    }
    voice('quack', 'كواك كواك');
    anim('flap', 700);
    particles('drop', 3);
  }
  function laugh(){
    voice('laugh', 'ههههههه');
    anim('jump', 600);
  }
  function ask(){
    voice('ask', 'إيه يا حبيبتي؟');
    anim('tilt', 700);
  }
  $('head').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); ask(); });
  $('eyes').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); ask(); });
  $('beak').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); ask(); });
  $('belly').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); laugh(); });
  $('body').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); quack(); });
  $('wing').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); quack(); });

  /* ---------- free play ---------- */
  $('sun').addEventListener('pointerdown', function(){
    touch();
    voice('laugh', 'ههههههه');
    var sun = $('sun');
    sun.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(20deg) scale(1.15)' }, { transform: 'rotate(0) scale(1)' }], { duration: 500 });
  });
  $('lake').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); splash(); particles('bub', 4); });
  $('grass').addEventListener('pointerdown', function(e){ e.stopPropagation(); touch(); rustle(); });
  $('duckling').addEventListener('pointerdown', function(e){
    e.stopPropagation(); touch(); beep();
    var d = $('duckling');
    d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(8deg)' }, { transform: 'scale(1)' }], { duration: 420 });
  });

  /* ---------- water ---------- */
  $('waterBtn').addEventListener('click', function(){
    touch();
    anim('drink', 900);
    particles('drop', 5);
    setTimeout(function(){ voice('water', 'آآه، ميّة حلوة!'); }, 350);
  });

  /* ---------- food ---------- */
  var picker = $('foodPicker');
  $('foodBtn').addEventListener('click', function(){
    touch();
    picker.classList.toggle('show');
    $('foodBtn').classList.toggle('on', picker.classList.contains('show'));
  });
  picker.addEventListener('click', function(e){
    var b = e.target.closest('button[data-food]');
    if (!b) return;
    touch();
    picker.classList.remove('show'); $('foodBtn').classList.remove('on');
    anim('eat', 1400);
    var food = b.getAttribute('data-food');
    var r = duckWrap.getBoundingClientRect();
    var el = document.createElement('div');
    el.textContent = food === 'apple' ? '🍎' : '🍌';
    el.style.cssText = 'position:absolute;font-size:30px;z-index:9;left:' + (r.left + r.width * 0.42) + 'px;top:' + (r.top + r.height * 0.3) + 'px';
    $('bubbleLayer').appendChild(el);
    el.animate([{ transform: 'translateY(0) scale(1)', opacity: 1 }, { transform: 'translateY(60px) scale(.4)', opacity: 0 }], { duration: 900 }).onfinish = function(){ el.remove(); };
    setTimeout(function(){ voice('eat', 'مممم، لذيذ أوي'); anim('jump', 600); }, 700);
  });

  /* ---------- bath ---------- */
  $('bathBtn').addEventListener('click', function(){
    touch();
    particles('bub', 14);
    splash();
    anim('jump', 600);
    setTimeout(function(){ voice('bath', 'يلا نتحمّم! كواك كواك'); }, 400);
    setTimeout(function(){ particles('bub', 8); }, 900);
  });

  /* ---------- dress up ---------- */
  function applyDress(){
    var d = dressList[dressIndex];
    $('bow').setAttribute('opacity', d === 'bow' ? '1' : '0');
    $('cap').setAttribute('opacity', d === 'cap' ? '1' : '0');
    $('ring').setAttribute('opacity', d === 'ring' ? '1' : '0');
    var col = d === 'pink' ? '#ffa8c5' : (d === 'blue' ? '#8fd6ff' : '#ffd43b');
    var bellyCol = d === 'pink' ? '#ffd0e0' : (d === 'blue' ? '#c8ecff' : '#ffe98a');
    $('body').setAttribute('fill', col);
    $('head').setAttribute('fill', col);
    $('belly').setAttribute('fill', bellyCol);
    $('wing').setAttribute('fill', d === 'pink' ? '#ff8fb1' : (d === 'blue' ? '#6fc4f0' : '#f0b429'));
  }
  $('dressBtn').addEventListener('click', function(){
    touch();
    dressIndex = (dressIndex + 1) % dressList.length;
    applyDress();
    anim('tilt', 700);
    voice('quack', 'كواك كواك');
  });

  /* ---------- bedtime ---------- */
  function startLullaby(){
    stopLullaby();
    var notes = [523.25, 587.33, 659.25, 523.25, 587.33, 493.88, 523.25, 440];
    var i = 0;
    lullabyTimer = setInterval(function(){
      if (!sleeping) return;
      tone('sine', notes[i % notes.length], 0, 1.1, 0.07);
      tone('sine', notes[i % notes.length] / 2, 0, 1.4, 0.04, 0.05);
      i++;
    }, 900);
  }
  function stopLullaby(){ if (lullabyTimer) { clearInterval(lullabyTimer); lullabyTimer = null; } }
  function sleep(){
    sleeping = true; body.classList.add('night');
    $('eyes').setAttribute('opacity', '0'); $('eyesClosed').setAttribute('opacity', '1');
    $('sleepBtn').classList.add('on');
    voice('night', 'يلا يا حبيبتي، ننام شوية.. تصبحى على خير يا روحي');
    startLullaby();
  }
  function wake(){
    sleeping = false; body.classList.remove('night');
    $('eyes').setAttribute('opacity', '1'); $('eyesClosed').setAttribute('opacity', '0');
    $('sleepBtn').classList.remove('on');
    stopLullaby();
    voice('morning', 'صباح الخير يا حبيبتي');
    anim('jump', 600);
  }
  $('sleepBtn').addEventListener('click', function(){ touch(); if (sleeping) wake(); else sleep(); });
  $('night').addEventListener('pointerdown', function(){ touch(); if (sleeping) wake(); });

  /* ---------- mimic / record ---------- */
  var recording = false, mediaRecorder = null, chunks = [], streamRef = null, recTimer = null;
  var mimicWords = [
    { key: 'mama', text: 'ماما' },
    { key: 'baba', text: 'بابا' },
    { key: 'bye', text: 'باي باي' },
    { key: 'quack', text: 'كواك كواك' }
  ];
  var mimicIndex = 0;

  function stopStream(){
    if (streamRef) { try { streamRef.getTracks().forEach(function(t){ t.stop(); }); } catch(e){} streamRef = null; }
  }
  function startMimic(){
    if (recording) { finishRecording(); return; }
    touch();
    var word = mimicWords[mimicIndex % mimicWords.length];
    mimicIndex++;
    $('micBtn').classList.remove('rec');
    voice(word.key, word.text, function(){ beginRecording(); });
    setTimeout(function(){ if (!recording) beginRecording(); }, 1800);
  }
  function beginRecording(){
    if (recording) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { voice('laugh', 'ههههههه'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function(stream){
      streamRef = stream;
      recording = true;
      chunks = [];
      $('micBtn').classList.add('rec');
      $('listen').classList.add('show');
      var mime = '';
      var cands = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', ''];
      for (var i = 0; i < cands.length; i++) {
        try { if (!cands[i] || MediaRecorder.isTypeSupported(cands[i])) { mime = cands[i]; break; } } catch(e){}
      }
      try {
        mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
      } catch(e){ mediaRecorder = null; }
      if (!mediaRecorder) { stopStream(); recording = false; $('listen').classList.remove('show'); voice('laugh', 'ههههههه'); return; }
      mediaRecorder.ondataavailable = function(ev){ if (ev.data && ev.data.size) chunks.push(ev.data); };
      mediaRecorder.onstop = function(){
        var blob = new Blob(chunks, { type: mediaRecorder.mimeType || 'audio/webm' });
        playBack(blob);
        stopStream();
        recording = false;
        $('micBtn').classList.remove('rec');
        $('listen').classList.remove('show');
      };
      mediaRecorder.start();
      recTimer = setTimeout(finishRecording, 4500);
    }).catch(function(){
      voice('laugh', 'ههههههه');
    });
  }
  function finishRecording(){
    if (recTimer) { clearTimeout(recTimer); recTimer = null; }
    if (mediaRecorder && mediaRecorder.state !== 'inactive') { try { mediaRecorder.stop(); } catch(e){} }
  }
  function playBack(blob){
    var c = ac();
    if (!c || !blob || !blob.size) { voice('laugh', 'ههههههه'); return; }
    var fr = new FileReader();
    fr.onload = function(){
      c.decodeAudioData(fr.result).then(function(buf){
        var src = c.createBufferSource();
        src.buffer = buf;
        src.playbackRate.value = 1.5;
        var g = c.createGain(); g.gain.value = 1.0;
        src.connect(g); g.connect(c.destination);
        src.start();
        src.onended = function(){
          setTimeout(function(){ voice('praise', 'برافو يا بتوتة!'); }, 250);
          setTimeout(function(){ voice('laugh', 'ههههههه'); }, 1600);
        };
      }).catch(function(){ voice('laugh', 'ههههههه'); });
    };
    fr.readAsArrayBuffer(blob);
  }
  $('micBtn').addEventListener('click', startMimic);

  /* ---------- idle call ---------- */
  setInterval(function(){
    if (sleeping || recording) return;
    if (Date.now() - lastTouch > 16000) {
      lastTouch = Date.now();
      voice('idle', 'ياااه، إنتي رحتي فين؟');
      anim('tilt', 800);
    }
  }, 4000);

  /* ---------- home: long press ---------- */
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

  /* ---------- unlock audio on first touch ---------- */
  window.addEventListener('pointerdown', function once(){ ac(); window.removeEventListener('pointerdown', once); }, { once: true });

  /* ---------- gentle blink ---------- */
  setInterval(function(){
    if (sleeping) return;
    $('eyes').setAttribute('opacity', '0'); $('eyesClosed').setAttribute('opacity', '1');
    setTimeout(function(){ if (!sleeping) { $('eyes').setAttribute('opacity', '1'); $('eyesClosed').setAttribute('opacity', '0'); } }, 150);
  }, 5200);

  /* ---------- service worker ---------- */
  if ('serviceWorker' in navigator) {
    addEventListener('load', function(){ navigator.serviceWorker.register('sw.js').catch(function(){}); });
  }
})();
