/* ألعاب سوسو: ألوان، حيوانات، فقاقيع + ديكور الحكاية (فراشات وسحاب) */
(function () {
  'use strict';

  var say = function (k) { if (window.DUCKSAY) window.DUCKSAY(k); };
  var ac = null;
  function actx() {
    if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
    if (ac && ac.state === 'suspended') { try { ac.resume(); } catch (e) {} }
    return ac;
  }
  function blip(f, dur, vol) {
    var c = actx(); if (!c) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f, c.currentTime);
    o.frequency.exponentialRampToValueAtTime(f * 1.9, c.currentTime + dur);
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(vol || 0.12, c.currentTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur + 0.02);
  }

  /* ---------- ستايل ---------- */
  var css = document.createElement('style');
  css.textContent = [
    '#gameBtn{width:min(15vw,66px);height:min(15vw,66px);border-radius:50%;border:none;background:#fff;box-shadow:0 5px 0 rgba(0,0,0,.13),0 8px 16px rgba(0,0,0,.12);font-size:min(7.5vw,32px);display:flex;align-items:center;justify-content:center;cursor:pointer}',
    '#gameBtn:active{transform:scale(.9)}',
    '.gwrap{position:fixed;inset:0;z-index:70;display:none;flex-direction:column;align-items:center;justify-content:flex-start;padding:14px;background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}',
    '.gwrap.show{display:flex}',
    '.ghead{width:100%;display:flex;align-items:center;justify-content:space-between;margin-bottom:6px}',
    '.gtitle{font-size:20px;font-weight:800;color:#e64980}',
    '.gclose{width:52px;height:52px;border-radius:50%;border:none;background:#ffe3ec;color:#e64980;font-size:26px;font-weight:900;box-shadow:0 4px 0 rgba(0,0,0,.1)}',
    '.gq{font-size:26px;font-weight:800;color:#1c7ed6;text-align:center;margin:4px 0 10px;line-height:1.35}',
    '.grow{display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:center;margin-top:8px}',
    '.gcard{width:min(27vw,110px);height:min(27vw,110px);border-radius:24px;border:5px solid #fff;box-shadow:0 8px 18px rgba(0,0,0,.16);font-size:min(13vw,52px);display:flex;flex-direction:column;align-items:center;justify-content:center;background:#f8f9fa;gap:2px}',
    '.gcard small{font-size:13px;font-weight:800;color:#495057}',
    '.gcard:active{transform:scale(.93)}',
    '.gdot{width:min(26vw,116px);height:min(26vw,116px);border-radius:50%;border:6px solid #fff;box-shadow:0 8px 18px rgba(0,0,0,.18)}',
    '.gdot:active{transform:scale(.92)}',
    '.gok{animation:gpop .5s ease}',
    '@keyframes gpop{0%{transform:scale(1)}40%{transform:scale(1.22)}100%{transform:scale(1)}}',
    '.gno{animation:gshake .4s ease}',
    '@keyframes gshake{0%,100%{transform:translateX(0)}25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}',
    '.gbub{position:absolute;border-radius:50%;background:radial-gradient(circle at 32% 28%,rgba(255,255,255,.95),rgba(120,220,255,.55) 55%,rgba(60,180,240,.35));border:2px solid rgba(255,255,255,.85);box-shadow:inset -6px -8px 14px rgba(255,255,255,.55),0 6px 14px rgba(0,0,0,.08);transition:transform .12s}',
    '.gbub.pop{transform:scale(1.6);opacity:0;transition:transform .25s,opacity .25s}',
    '@keyframes gfloat{0%{transform:translateY(0)}50%{transform:translateY(-14px)}100%{transform:translateY(0)}}',
    '.bbar{position:absolute;left:0;right:0;bottom:10px;text-align:center;font-size:18px;font-weight:800;color:#e8590c}',
    '.fly{position:fixed;z-index:5;pointer-events:none;font-size:26px;will-change:transform}',
    '.cloud{position:fixed;z-index:4;pointer-events:none;font-size:44px;opacity:.85;will-change:transform}'
  ].join('\n');
  document.head.appendChild(css);

  /* ---------- الديكور: فراشات وسحاب ---------- */
  function decor() {
    var b1 = document.createElement('div'); b1.className = 'fly'; b1.textContent = '🦋';
    var b2 = document.createElement('div'); b2.className = 'fly'; b2.textContent = '🦋';
    var c1 = document.createElement('div'); c1.className = 'cloud'; c1.textContent = '☁️';
    var c2 = document.createElement('div'); c2.className = 'cloud'; c2.textContent = '☁️';
    b1.style.left = '4%'; b1.style.top = '74%';
    b2.style.left = '86%'; b2.style.top = '70%';
    c1.style.left = '-20%'; c1.style.top = '8%';
    c2.style.left = '-40%'; c2.style.top = '20%';
    var b3 = document.createElement('div'); b3.className = 'fly'; b3.textContent = '🦋';
    var b4 = document.createElement('div'); b4.className = 'fly'; b4.textContent = '🌸';
    b3.style.left = '70%'; b3.style.top = '30%';
    b4.style.left = '22%'; b4.style.top = '38%';
    [b1, b2, b3, b4, c1, c2].forEach(function (e) { document.body.appendChild(e); });
    if (!window.__decorAnim) {
      window.__decorAnim = true;
      var t0 = performance.now();
      (function loop(now) {
        var t = (now - t0) / 1000;
        b1.style.transform = 'translate(' + (Math.sin(t * 1.1) * 46).toFixed(1) + 'px,' + (Math.cos(t * 1.7) * 30).toFixed(1) + 'px) rotate(' + (Math.sin(t * 2.3) * 14).toFixed(0) + 'deg)';
        b2.style.transform = 'translate(' + (Math.sin(t * 0.9 + 2) * 54).toFixed(1) + 'px,' + (Math.cos(t * 1.4 + 1) * 26).toFixed(1) + 'px) rotate(' + (Math.sin(t * 2 + 1) * 12).toFixed(0) + 'deg)';
        c1.style.transform = 'translateX(' + ((t * 12) % (window.innerWidth + 220)).toFixed(0) + 'px)';
        c2.style.transform = 'translateX(' + ((t * 7 + 160) % (window.innerWidth + 320)).toFixed(0) + 'px)';
        b3.style.transform = 'translate(' + (Math.sin(t * 1.3 + 3) * 60).toFixed(1) + 'px,' + (Math.cos(t * 1.9 + 2) * 34).toFixed(1) + 'px) rotate(' + (Math.sin(t * 2.6) * 16).toFixed(0) + 'deg)';
        b4.style.transform = 'translate(' + (Math.sin(t * 0.7 + 1) * 18).toFixed(1) + 'px,' + (Math.cos(t * 1.1) * 10).toFixed(1) + 'px)';
        requestAnimationFrame(loop);
      })(t0);
    }
  }

  /* ---------- الألعاب ---------- */
  var wrap = document.createElement('div'); wrap.className = 'gwrap';
  wrap.innerHTML = '<div class="ghead"><div class="gtitle" id="gTitle">ألعاب</div><button class="gclose" id="gClose">✕</button></div><div class="gq" id="gQ"></div><div id="gBody" style="position:relative;width:100%;flex:1"></div>';
  document.body.appendChild(wrap);
  var gQ = wrap.querySelector('#gQ'), gBody = wrap.querySelector('#gBody'), gTitle = wrap.querySelector('#gTitle');
  wrap.querySelector('#gClose').addEventListener('click', function () { closeAll(); });

  function open(title) { wrap.classList.add('show'); gTitle.textContent = title; gBody.innerHTML = ''; gQ.textContent = ''; }
  function closeAll() { wrap.classList.remove('show'); gBody.innerHTML = ''; gQ.textContent = ''; }

  /* ----- ألوان ----- */
  var COLOR_NAME = { red: 'الأحمر', yellow: 'الأصفر', blue: 'الأزرق' };
  var COLOR_CSS = { red: '#ff4d4f', yellow: '#ffd43b', blue: '#4dabf7' };
  function startColors() {
    open('لعبة الألوان 🎨');
    var order = ['red', 'yellow', 'blue'], keys = { red: 'v40', yellow: 'v41', blue: 'v42' };
    var step = 0, locked = false;
    var row = document.createElement('div'); row.className = 'grow';
    ['red', 'yellow', 'blue'].forEach(function (c) {
      var d = document.createElement('button'); d.className = 'gdot'; d.style.background = COLOR_CSS[c];
      d.setAttribute('data-c', c);
      d.addEventListener('click', function () {
        if (locked) return;
        blip(520, 0.12, 0.1);
        if (c === order[step]) {
          d.classList.add('gok');
          setTimeout(function () { d.classList.remove('gok'); }, 500);
          say('v43');
          locked = true;
          setTimeout(function () {
            locked = false;
            step++;
            if (step >= order.length) { gQ.textContent = 'خلصنا الألوان! 🎉'; setTimeout(closeAll, 2600); return; }
            gQ.textContent = 'فين اللون ' + COLOR_NAME[order[step]] + '؟';
            say(keys[order[step]]);
          }, 2900);
        } else {
          d.classList.add('gno');
          setTimeout(function () { d.classList.remove('gno'); }, 420);
          gQ.textContent = 'مش ده يا حبيبتي، جرّبي تاني 💛';
        }
      });
      row.appendChild(d);
    });
    gBody.appendChild(row);
    gQ.textContent = 'فين اللون ' + COLOR_NAME[order[0]] + '؟';
    say(keys[order[0]]);
  }

  /* ----- حيوانات ----- */
  var ANIMALS = [
    { emoji: '🐱', key: 'v51', name: 'قطة' },
    { emoji: '🐶', key: 'v52', name: 'كلب' },
    { emoji: '🐮', key: 'v53', name: 'بقرة' },
    { emoji: '🐦', key: 'v54', name: 'عصفورة' }
  ];
  function startAnimals() {
    open('لعبة الحيوانات 🐾');
    var step = 0, locked = false;
    var row = document.createElement('div'); row.className = 'grow';
    ANIMALS.forEach(function (a) {
      var b = document.createElement('button'); b.className = 'gcard'; b.textContent = a.emoji;
      b.addEventListener('click', function () {
        if (locked) return;
        blip(480, 0.12, 0.1);
        if (a.key === ANIMALS[step].key) {
          b.classList.add('gok'); setTimeout(function () { b.classList.remove('gok'); }, 500);
          say('v43');
          locked = true;
          setTimeout(function () {
            locked = false; step++;
            if (step >= ANIMALS.length) { gQ.textContent = 'عرفتي كل الحيوانات! 🎉'; setTimeout(closeAll, 2600); return; }
            gQ.textContent = 'مين ده؟ ' + ANIMALS[step].emoji;
            say(ANIMALS[step].key);
          }, 2900);
        } else {
          b.classList.add('gno'); setTimeout(function () { b.classList.remove('gno'); }, 420);
          gQ.textContent = 'لأ يا حبيبتي، جرّبي تاني 💛';
        }
      });
      row.appendChild(b);
    });
    gBody.appendChild(row);
    gQ.textContent = 'مين ده؟ ' + ANIMALS[0].emoji;
    say(ANIMALS[0].key);
  }

  /* ----- فقاقيع ----- */
  function startBubbles() {
    open('الفقاقيع 🫧');
    say('v39');
    var left = 10;
    var bar = document.createElement('div'); bar.className = 'bbar';
    var box = document.createElement('div'); box.style.cssText = 'position:absolute;inset:0';
    gBody.appendChild(box); gBody.appendChild(bar);
    bar.textContent = 'فاضل 10 فقاقيع';
    function spawn() {
      var b = document.createElement('button');
      b.className = 'gbub';
      var size = 54 + Math.random() * 46;
      b.style.width = size + 'px'; b.style.height = size + 'px';
      b.style.left = (6 + Math.random() * 78) + '%';
      b.style.top = (10 + Math.random() * 70) + '%';
      b.style.animation = 'gfloat ' + (2.6 + Math.random() * 2).toFixed(1) + 's ease-in-out ' + (Math.random() * 2).toFixed(1) + 's infinite';
      b.addEventListener('click', function () {
        if (b.classList.contains('pop')) return;
        b.classList.add('pop');
        blip(760 + Math.random() * 260, 0.09, 0.09);
        left--;
        bar.textContent = left > 0 ? ('فاضل ' + left + ' فقاقيع') : '';
        setTimeout(function () { b.remove(); }, 260);
        if (left <= 0) { say('v43'); setTimeout(closeAll, 2800); }
      });
      box.appendChild(b);
    }
    for (var i = 0; i < 10; i++) spawn();
  }

  /* ----- زر الألعاب ----- */
  var btn = document.createElement('button');
  btn.id = 'gameBtn'; btn.textContent = '🎲'; btn.title = 'ألعاب';
  var items = document.getElementById('items');
  if (items) items.insertBefore(btn, items.firstChild);
  btn.addEventListener('click', function () {
    if (wrap.classList.contains('show')) { closeAll(); return; }
    open('ألعاب سوسو 🎲');
    var row = document.createElement('div'); row.className = 'grow';
    [['🎨', 'الألوان', startColors], ['🐾', 'الحيوانات', startAnimals], ['🫧', 'الفقاقيع', startBubbles]].forEach(function (g) {
      var b = document.createElement('button'); b.className = 'gcard';
      b.innerHTML = '<span style="font-size:min(11vw,44px)">' + g[0] + '</span><small>' + g[1] + '</small>';
      b.addEventListener('click', function () { blip(600, 0.1, 0.08); g[2](); });
      row.appendChild(b);
    });
    gBody.appendChild(row);
  });

  if (document.readyState === 'complete' || document.readyState === 'interactive') decor();
  else window.addEventListener('load', decor);
})();
