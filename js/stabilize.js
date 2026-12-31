// Frame stabilizer: nothing is shown until the page is loaded and the frames are steady.
// It starts counting frames the moment the page is read (before the opening animation), and a cover of the same colour as that animation
// stays up after it until (1) the first tool is built and (2) the frames have been steady for a moment (a struggling device gets a few
// seconds for that, no more). The other tools load in the background afterwards, in quiet moments.
// A device that keeps stalling sees a short note saying so, and the tools start on a lighter graphics setting that matches what was measured.
// It never holds the page longer than CAP. One second after loading starts it shows the percentage, the time left, a Skip button and one
// sentence saying what skipping right now would cost. The time left is worked out from the files really downloaded (their sizes are in SIZES,
// written by sim-test-tools/sizes.js), the speed they are arriving at, and how long this device took to build a tool last time.
//
//   window.__perf = { tier, hz, avg, troubled, ready }     tier is 'high' | 'medium' | 'low' (null until measured); the tools read it in autoGfx()
(function(){
  if (window.__perf) return;
  // ---- tuning ----
  var CAP = 60000;            // never hold the page longer than a minute
  var STEADY_MS = 1000;       // frames must stay steady this long before the page is shown (2 s when struggling)
  var TROUBLE_MS = 2500;      // this much time lost in stalled frames (over twice a frame's budget) means the device is struggling
  var NOTE_MIN_MS = 3000;     // once shown, the note stays at least this long so it never flickers
  var CONTROLS_AT = 1000;     // the percentage, the time left and Skip come up this long after loading starts
  var WINDOW = 60;            // frames judged together (about a second)
  var RATES = [60, 75, 90, 120, 144, 165, 240];

  var root = document.documentElement, now = function(){ return performance.now(); };
  var P = window.__perf = { tier: null, hz: 60, budget: 1000/60, avg: 0, troubled: false, ready: false, onReady: function(f){ if (P.ready) f(P); else waiting.push(f); } };
  var waiting = [];
  var reduce = false; try { reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  var conn = navigator.connection, noWarm = !!(conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '')));   // (the shell skips its background loading then, so there is nothing to wait for)

  // ---- the cover: same colour as the opening animation, which fades out onto it ----
  var css = document.createElement('style');
  css.textContent =
    '.stab{position:fixed;inset:0;z-index:100000;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:radial-gradient(ellipse at 50% 40%,#141a26,#08090a 70%);color:#ececee;font-family:Inter,sans-serif;opacity:1;transition:opacity .45s ease}' +
    '.stab.out{opacity:0;pointer-events:none}' +
    '.intro-on .stab{pointer-events:none}.intro-on .stab .stab-skip{pointer-events:auto}' +   // (clicks still reach the opening animation under it; only Skip is taken here)
    '.stab-stat{display:flex;flex-direction:column;align-items:center;gap:2px;min-height:44px;visibility:hidden;font-variant-numeric:tabular-nums}' +
    '.stab-stat b{font-size:22px;font-weight:800;line-height:1.15;color:#ececee}.stab-stat span{font-size:12px;line-height:1.4;color:#9aa4b6}' +
    '.stab.ctl .stab-stat{visibility:visible;animation:stabNote .35s ease both}' +
    '.stab-in{position:relative;top:min(0px,calc((100vh - 860px) / 2));display:flex;flex-direction:column;align-items:center;gap:18px;visibility:hidden;text-align:center}' +
    '.stab-below{position:absolute;top:100%;left:50%;transform:translateX(-50%);width:min(400px,calc(100vw - 28px));display:flex;flex-direction:column;align-items:center;gap:10px;padding-top:12px}' +
    '.intro-on-go .stab-in,.stab.show .stab-in{visibility:visible}' +
    '.intro-on-go .stab-in{animation:stabIn .55s cubic-bezier(.2,.9,.3,1.2) both}' +
    '.stab-brand{margin:0;display:flex;flex-direction:row;align-items:center;gap:.22em;font:400 64px/.9 "Bebas Neue","Inter",sans-serif;letter-spacing:.06em;color:#ececee;text-transform:uppercase}' +
    '.stab-brand .brk{display:inline-block;font-size:1.55em;line-height:.78;color:#5b93ea;opacity:.9}' +
    '.intro-on-go .stab-brand .brk{animation:stabBr .6s cubic-bezier(.2,.9,.3,1) .1s both}.intro-on-go .stab-brand .brk:last-child{animation-name:stabBr2}' +
    '.stab-brand .stk{display:flex;flex-direction:column;align-items:center;gap:.04em}.stab-brand .top{white-space:nowrap}' +
    '.stab-brand .bot{font-style:italic;letter-spacing:.1em;text-indent:.1em;white-space:nowrap;color:transparent;-webkit-text-stroke:1.3px #ececee}' +
    '.stab-bar{width:160px;height:3px;border-radius:3px;background:#1d2128;overflow:hidden}' +
    '.stab-bar i{display:block;height:100%;background:#5b93ea;transform:scaleX(0);transform-origin:left;transition:transform .5s cubic-bezier(.4,0,.2,1);will-change:transform}' +
    '.stab-t,.stab-s{display:none}' +
    '.stab.note .stab-t,.stab.note .stab-s{display:block;margin:0;max-width:340px}' +
    '.stab-t{font-size:14px;line-height:1.5;font-weight:500;color:#ececee}' +
    '.stab-s{font-size:12px;line-height:1.4;color:#c3c7ce;opacity:.7}' +
    '.stab-skip{flex:none;padding:7px 22px;font:inherit;font-size:12.5px;font-weight:500;color:#ececee;background:transparent;border:1px solid rgba(226,229,235,.45);border-radius:8px;cursor:pointer;opacity:0;visibility:hidden;transition:opacity .4s ease,border-color .2s ease,color .2s ease}' +
    '.stab.ctl .stab-skip{opacity:1;visibility:visible;animation:stabNote .35s ease both}' +
    '.stab.note .stab-t,.stab.note .stab-s{animation:stabNote .6s ease both}' +
    '.stab-q{visibility:hidden;margin:0;max-width:360px;font-size:12px;line-height:1.5;color:#aeb6c6;text-wrap:balance}.stab.ctl .stab-q{visibility:visible;animation:stabNote .35s ease both}' +
    '.stab-skip:hover,.stab-skip:focus-visible{border-color:#fff;color:#fff;outline:none}' +
    '@keyframes stabNote{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes stabIn{from{opacity:0;transform:scale(.92)}to{opacity:1;transform:none}}@keyframes stabBr{from{opacity:0;transform:translateX(18px)}to{opacity:.9;transform:none}}@keyframes stabBr2{from{opacity:0;transform:translateX(-18px)}to{opacity:.9;transform:none}}' +
    '@media (max-width:560px){.stab-brand{font-size:44px}}' +
    '@media (prefers-reduced-motion:reduce){.stab,.stab-bar i,.stab-skip{transition:none}.intro-on-go .stab-in,.intro-on-go .stab-brand .brk,.stab.note .stab-t,.stab.note .stab-s,.stab.ctl .stab-stat,.stab.ctl .stab-skip,.stab.ctl .stab-q{animation:none}}';
  document.head.appendChild(css);
  var cover = document.createElement('div');
  cover.className = 'stab'; cover.setAttribute('role', 'status'); cover.setAttribute('aria-live', 'polite'); cover.setAttribute('aria-label', 'Loading Shop Tool Sim');
  // the same screen the opening animation shows (bracketed logo, bar), so the animation fades out onto it unchanged; the bar is the real progress
  cover.innerHTML = '<div class="stab-in"><div class="stab-brand"><span class="brk">[</span><span class="stk"><span class="top">Shop Tool</span><span class="bot">Sim</span></span><span class="brk">]</span></div>' +
    '<div class="stab-bar" role="progressbar" aria-label="Getting ready" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="stabF"></i></div>' +
    '<div class="stab-below"><div class="stab-stat" aria-hidden="true"><b id="stabP">0%</b><span id="stabE">Estimating time left…</span></div>' +
    '<button type="button" class="stab-skip" id="stabSkip">Skip</button>' +
    '</div>' +
    '<p class="stab-t" id="stabT"></p><p class="stab-s" id="stabS"></p></div></div>';
  root.appendChild(cover);
  var elT = cover.querySelector('#stabT'), elS = cover.querySelector('#stabS'), elF = cover.querySelector('#stabF'), elP = cover.querySelector('#stabP'), elE = cover.querySelector('#stabE'), bar = cover.querySelector('.stab-bar'), skip = cover.querySelector('#stabSkip');

  // ---- the frame counter ----
  var hist = [], last = 0, startAt = now(), stallMs = 0, steadySince = 0, noteAt = 0, noted = false, finished = false, introOver = false;
  var BIG = 250;   // a longer gap than this is a tab that was hidden, not a stall
  document.addEventListener('visibilitychange', function(){ last = 0; steadySince = 0; });
  function snap(ms){   // the screen's refresh rate, from the fastest frames seen
    var hz = 1000/Math.max(2, ms), best = 60, bd = 1e9;
    RATES.forEach(function(r){ var d = Math.abs(Math.log(r/hz)); if (d < bd){ bd = d; best = r; } });
    return best;
  }
  function stats(){
    var n = hist.length; if (!n) return null;
    var a = hist.slice().sort(function(x, y){ return x - y; }), sum = 0; for (var i = 0; i < n; i++) sum += a[i];
    return { n: n, avg: sum/n, p95: a[Math.min(n - 1, Math.floor(n*0.95))], worst: a[n - 1], fast: a[Math.floor(n*0.25)] };
  }
  function frame(t){
    if (finished) return;
    requestAnimationFrame(frame);
    if (document.hidden){ last = 0; return; }
    if (last){
      var d = t - last;
      if (d < BIG){
        hist.push(d); if (hist.length > WINDOW) hist.shift();
        if (d > 2*P.budget && t - startAt > 600) stallMs += d;   // (the first fraction of a second is the browser starting up)
      }
    }
    last = t;
    var s = stats(); if (!s || s.n < 20) return;
    P.hz = snap(s.fast); P.budget = 1000/P.hz; P.avg = s.avg;
    var steady = s.n >= WINDOW && s.avg <= P.budget*1.2 && s.p95 <= P.budget*1.6 && s.worst <= Math.max(50, P.budget*3);
    if (steady){ if (!steadySince) steadySince = t; } else steadySince = 0;
    if (!P.troubled && stallMs > TROUBLE_MS){ P.troubled = true; noteAt = now(); showNote(); }
  }
  requestAnimationFrame(frame);

  // ---- what the page is waiting for ----
  function shell(){ return window.__shell; }
  function toolReady(){
    try {
      var sh = shell(); if (!sh) return 0;
      var f = sh.frames[sh.current()]; if (!f) return 0;
      var w = f.contentWindow;
      return (w && w.document && w.document.readyState === 'complete' && !w.document.getElementById('loading') && (w.__phase === 'ready' || w.__phase === undefined)) ? 1 : 0;   // (the pin depth gage and the small mill tools have no phase: waiting for one held the loading screen for a whole minute)
    } catch (e) { return 0; }
  }
  function warmFraction(){
    try {
      var sh = shell(); if (!sh) return 0;
      var n = sh.APPS.length, ok = 0;
      sh.APPS.forEach(function(a){ var f = sh.frames[a.id]; if (f && !f.dataset.warm && (a.id !== sh.current() || toolReady())) ok++; });
      return ok/n;
    } catch (e) { return 0; }
  }
  function showNote(){
    if (noted) return; noted = true; noteAt = now();
    cover.classList.add('show', 'note');
    noteText();
  }
  function noteText(){
    var a = P.troubled ? 'I notice your device is having a bit of trouble with loading, making things smooth for you!' : 'Still loading. Waiting keeps everything below at its best.';
    if (elT.textContent !== a){ elT.textContent = a; elS.textContent = P.troubled ? 'This only takes a moment and means everything runs smoothly after.' : ''; }
  }
  // the cover is first seen once the opening animation has faded onto it (its frame is removed from the page then); until then it is hidden under that
  function watchIntro(){
    var iv = setInterval(function(){
      if (!document.getElementById('intro') && document.body){ introOver = true; clearInterval(iv); if (!finished){ cover.classList.add('show'); } }
    }, 100);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchIntro); else watchIntro();

  // ---- the tier the measurements point to ----
  function pickTier(){
    var t = 'high';
    if (cores <= 4 || mem <= 4) t = 'medium';
    if (cores <= 2 || mem <= 2) t = 'low';
    if (P.troubled){ t = P.avg > P.budget*2 ? 'low' : (t === 'low' ? 'low' : 'medium'); }
    return t;
  }
  var RANK = { low: 0, medium: 1, high: 2 };
  // lowers (never raises) the graphics setting of tools that are already built
  function pushTier(){
    try {
      var sh = shell(); if (!sh || !P.tier) return;
      Object.keys(sh.frames).forEach(function(id){
        try {
          var s = sh.frames[id].contentWindow.document.getElementById('gfxSel');
          if (s && RANK[P.tier] < RANK[s.value]){ s.value = P.tier; s.dispatchEvent(new Event('change')); }
        } catch (e) {}
      });
    } catch (e) {}
  }

  // ---- when to let go ----
  function finish(skipped){
    if (finished) return; finished = true;
    var early = skipped === true && !toolReady();
    if (skipped !== true && built) try { localStorage.setItem('pt-load-settle', Math.round(Math.min(SETTLE_MS, now() - built))); } catch (e) {}
    if (early){ window.__skipPct = disp; try { var sh0 = shell(), w0 = sh0 && sh0.frames[sh0.current()].contentWindow; if (w0 && w0.__load) w0.__load.set(disp); } catch (e) {} }   // (the tool's own loading bar carries on from here)
    var tf = pickTier(); if (!P.tier || RANK[tf] < RANK[P.tier]) P.tier = tf;
    P.ready = true; pushTier();
    if (!early){ elF.style.transform = 'scaleX(1)'; bar.setAttribute('aria-valuenow', 100); elP.textContent = '100%'; elE.textContent = 'Ready'; }
    cover.classList.add('out');
    setTimeout(function(){ if (cover.parentNode) cover.remove(); if (css.parentNode) css.remove(); }, 600);
    waiting.splice(0).forEach(function(f){ try { f(P); } catch (e) {} });
    try { window.dispatchEvent(new Event('perfready')); } catch (e) {}
  }
  skip.addEventListener('click', function(){ finish(true); if (window.__introEnd) window.__introEnd(); });
  setTimeout(function(){ if (!finished) cover.classList.add('show', 'ctl'); }, CONTROLS_AT);
  // tools that build later (the ones loading in the background) ask for the tier as they start; give it to them as soon as there is a guess
  P.tier = (cores <= 2 || mem <= 2) ? 'low' : null;
  // ---- how long is left, from what has really arrived ----
  /* sizes:begin */ var SIZES = {"js/stabilize.js":23,"js/bubbles.js":11,"js/loading.js":4,"js/hudguard.js":15,"js/icons.js":32,"js/popmotion.js":2,"js/dissolve.js":22,"js/holo.js":13,"js/plate.js":5,"js/bg-gradient.js":8,"js/mouse-settings.js":12,"js/viewfx.js":12,"js/pivot.js":4,"js/smooth.js":4,"js/tgauge.js":25,"js/paper.js":21,"js/spot.js":1,"js/ortho.js":3,"js/caliper.js":241,"js/color-dots.js":2,"js/dropdowns.js":7,"js/range-fill.js":3,"js/stillpanel.js":4,"js/quips.js":4,"js/gdrich.js":33,"js/guidebot.js":10,"js/guide.js":308,"js/tips.js":11,"js/howread.js":18,"js/flat-units.js":1,"js/version.js":4,"js/seeyou.js":4,"js/collapse.js":4,"js/oprow.js":1,"js/changelog.js":12,"js/glide.js":2,"js/pindepth.js":28,"js/squareblock.js":61,"vendor/three.r128.min.js":592,"vendor/OrbitControls.r128.js":26,"vendor/BufferGeometryUtils.r128.js":23,"js/micrometer.js":239,"vendor/clipper.js":199,"js/depth.js":224,"js/height.js":158,"js/telescopic.js":132,"js/cmm-body.js":17,"js/cmm.js":50,"js/practice3.js":33,"js/examine.js":10,"js/folds.js":4,"js/hudstd.js":10,"js/indicator-body.js":10,"js/indicator.js":143,"js/ind-split.js":2,"js/bore.js":130,"js/comparator.js":106,"js/milltools.js":207,"js/sawlayout.js":29,"js/microhite-body.js":18,"js/microhite.js":46,"js/profilometer-body.js":16,"js/profilometer.js":34,"js/drawer.js":63,"js/mobile-notice.js":3,"js/shell.js":62,"fonts/bebas-neue-latin-400-normal.woff2":13,"fonts/inter-latin-wght-normal.woff2":47,"css/shell.css":37,"css/icons.css":18,"css/chrome.css":3,"css/checkbox.css":2,"css/caliper.css":60,"css/embeds.css":3,"css/hud.css":3,"css/sidebar.css":10,"css/controls.css":7,"css/pindepth.css":10,"css/micrometer.css":59,"css/depth.css":62,"css/height.css":51,"css/telescopic.css":43,"css/comparator.css":26,"css/bore.css":27,"css/cmm.css":6,"css/examine.css":6,"css/indicator.css":19,"css/microhite.css":4,"css/milltools.css":5,"css/sawlayout.css":4,"css/profilometer.css":5,"css/drawer.css":2,"vendor/three/addons/controls/OrbitControls.js":31,"vendor/three/addons/environments/RoomEnvironment.js":4,"vendor/three/addons/utils/BufferGeometryUtils.js":31,"vendor/three/three.module.min.js":678}; /* sizes:end */
  var INTRO_MS = 2350, BUILD_KEY = 'pt-load-build';
  var BASE = ''; try { BASE = new URL('.', document.baseURI).href; } catch (e) {}
  function sizeOf(url){ var k = url.indexOf(BASE) === 0 ? url.slice(BASE.length) : url; k = k.split('?')[0].replace(/^\.\//, ''); return SIZES[k] || SIZES[k.split('/').pop()] || 25; }   // (KB)
  function entries(w){ try { var shift = w.performance.timeOrigin - performance.timeOrigin; return w.performance.getEntriesByType('resource').map(function(e){ return { name: e.name, from: (e.requestStart || e.startTime) + shift, wait: e.requestStart ? e.responseStart - e.requestStart : 0, to: e.responseEnd + shift, wire: e.transferSize || 0, body: e.encodedBodySize || 0 }; }); } catch (e) { return []; } }
  function files(){
    var sh = shell(); if (!sh || !sh.need || location.protocol === 'file:') return null;
    var urls = sh.need().map(function(u){ try { return new URL(u, document.baseURI).href; } catch (e) { return u; } });
    var f = sh.frames[sh.current()], here = entries(window), there = f ? entries(f.contentWindow) : [], have = {};
    here.concat(there).forEach(function(e){ have[e.name] = e; });
    // the speed: bytes that came over the network, divided by the time something was actually on its way
    var net = here.concat(there).filter(function(e){ return e.wire > 0 && e.body > 0 && e.to > e.from; }).sort(function(x, y){ return x.from - y.from; });
    var bytes = 0, busy = 0, upTo = -1, wait = 0, onDisk = 0, onWire = 0, lastAt = 0;
    net.forEach(function(e){ bytes += e.body; busy += Math.max(0, e.to - Math.max(e.from, upTo)); upTo = Math.max(upTo, e.to); wait += e.wait; lastAt = Math.max(lastAt, e.to); if (e.name.indexOf(BASE) === 0){ onWire += e.body/1024; onDisk += sizeOf(e.name); } });
    var link = conn && conn.downlink ? conn.downlink*125 : 800;   // (KB a second, until something has been measured)
    var rate = busy > 40 && bytes > 20000 ? bytes/1024/busy : link/1000;   // (KB a millisecond)
    var pack = onDisk > 40 ? Math.min(1.2, Math.max(0.15, onWire/onDisk)) : 1;   // (how much smaller files are on the wire)
    var left = 0, kb = 0; urls.forEach(function(u){ if (!have[u]){ left++; kb += sizeOf(u)*pack; } });
    var ms = 0;
    if (left){
      var whole = kb/rate + (net.length ? wait/net.length : 100)*Math.ceil(left/6), quiet = Math.max(0, now() - (lastAt || 0));
      ms = Math.max(whole - Math.min(quiet, whole*0.8), 200);   // (a file half way here has no timing yet: count the quiet time off, never all of it)
    }
    return { total: urls.length, left: left, kb: kb, ms: ms, frame: !!f };
  }
  function toolKey(){ var sh = shell(); return BUILD_KEY + ':' + ((sh && sh.current()) || location.hash.slice(1) || 'first'); }
  function buildGuess(){
    var v = 0; try { v = +localStorage.getItem(toolKey()) || 0; } catch (e) {}
    if (v > 100 && v < 30000) return v;
    var sh = shell(), light = sh && sh.need && sh.need().length < 25;   // (the three newer tools need few files and build quickly)
    return (light ? 1100 : 3200)*(cores <= 2 ? 2.4 : cores <= 4 ? 1.6 : 1);
  }
  var guess = 3200, guessed = false, introAt = 0, buildAt = 0, built = 0, due = null, overAt = 0, revisedAt = -1e9, ending = false;
  var SETTLE_MS = 6000;   // once the tool is built, the longest the page waits for the frames to settle
  var settleSeen = 0; try { settleSeen = Math.min(SETTLE_MS, +localStorage.getItem('pt-load-settle') || 0); } catch (e) {}   // (how long the frame check took here last time)
  var disp = 0, etaS = null, lastTick = now(), lastList = 0;
  function estimate(ready, steadyFor, need){
    var f = files(), t = now();
    if (!guessed && f){ guessed = true; guess = buildGuess(); }
    if (!introAt && root.classList.contains('intro-on-go')) introAt = t;
    var introLeft = introOver ? 0 : Math.max(0, INTRO_MS - (introAt ? t - introAt : 0));
    if (f && f.frame && !f.left && !buildAt) buildAt = t;
    if (ready && !built){
      built = t;
      if (buildAt && t - buildAt > 150){ var took = Math.round(t - buildAt); try { var key = toolKey(), was = +localStorage.getItem(key) || took; localStorage.setItem(key, Math.round((took + was)/2)); } catch (e) {} }
    }
    var spent = buildAt ? t - buildAt : 0, buildLeft = ready ? 0 : Math.max(guess - spent, spent*0.5, 200);
    // the frame check: normally a second; a device that has been stalling, or whose frames have not settled, usually takes the full settle time
    var rough = P.troubled || stallMs > 700 || (!ready && spent > guess*0.8) || (ready && !steadySince && t - built > 1500);
    var checkLeft = rough ? (ready ? Math.max(0, SETTLE_MS - (t - built)) : SETTLE_MS*0.8) : ready ? Math.max(0, need - steadyFor) : Math.max(need, settleSeen);
    var total = (ready ? introLeft : Math.max(introLeft, f ? f.ms : 0) + buildLeft) + checkLeft;
    if (ready) total = Math.min(total, introLeft + Math.max(0, SETTLE_MS - (t - built)));
    return { f: f, buildLeft: buildLeft, ms: f || ready ? total : null };   // (null: nothing to go on yet)
  }
  function secsOf(ms){ var s = Math.max(1, Math.round(ms/1000)); return s >= 60 ? Math.ceil(s/60) + ' min' : s + ' s'; }
  function missed(e, ready, steadyFor, need){
    var f = e.f;
    var s = !shell() ? 'Skip now and the page stays empty until it arrives.'
      : !ready ? 'Skip now and the tool is not ready: you would watch it load for about ' + secsOf(f && f.left ? f.ms + e.buildLeft : e.buildLeft) + '.'
      : steadyFor < need ? (P.troubled ? 'Skip now and expect some stutter at first.' : 'Skip now and you miss the smoothness check, so the first moments may stutter.')
      : 'Skip now and you miss nothing.';
    
  }
  // tools that build later (the ones loading in the background) ask for the tier as they start; give it to them as soon as there is a guess
  P.tier = (cores <= 2 || mem <= 2) ? 'low' : null;
  var poll = setInterval(function(){
    if (finished){ clearInterval(poll); return; }
    var t = now(), el = t - startAt, ready = toolReady(), warm = noWarm ? 1 : warmFraction();
    var steadyFor = steadySince ? t - steadySince : 0, need = P.troubled ? 2*STEADY_MS : STEADY_MS;
    var dt = Math.min(500, t - lastTick); lastTick = t;
    var e = estimate(ready, steadyFor, need);
    if (e.ms != null){
      // The clock commits to a finish time (due) and counts down to it a second per second. It only speeds up when things go quicker, and
      // only moves later when the new estimate is clearly later for a while; it never sits on one number and never creeps back and forth.
      var bound = Math.max(0, CAP - el), raw = Math.min(e.ms*1.15, bound), want = t + raw;   // (leaning late: finishing early is the better surprise)
      if (due == null) due = want;
      var left = due - t;
      if (want < due - Math.max(900, left*0.2)) { due = Math.max(want, due - dt*1.5); overAt = 0; }
      else if (want > due + (ending ? 3000 : Math.max(1500, left*0.35)) || (!ending && left < 1500 && raw > 3000)){
        if (!overAt) overAt = t;
        if (t - overAt > 700 && t - revisedAt > 4000){ due = want + raw*0.2; revisedAt = t; overAt = 0; ending = false; }
      } else overAt = 0;
      etaS = Math.max(0, due - t);
      if (etaS < 1200) ending = true;
      // the bar closes the rest of the distance in the time that is left: it only ever goes forward, and slows if the clock moves later
      disp += (0.995 - disp)*Math.min(1, dt/Math.max(700, etaS));
    } else disp = Math.max(disp, Math.min(0.08, el/20000));
    elF.style.transform = 'scaleX(' + disp.toFixed(3) + ')'; bar.setAttribute('aria-valuenow', Math.round(disp*100));
    elP.textContent = Math.round(disp*100) + '%';
    var count = etaS == null ? 0 : Math.max(1, Math.ceil(etaS/1000));
    var say = etaS == null ? 'Estimating time left…' : ending ? 'Finishing up…' : (t - revisedAt < 3500 ? 'Taking longer: about ' : 'About ') + count + ' s left';
    if (elE.textContent !== say) elE.textContent = say;
    if (t - lastList > 220){ lastList = t; missed(e, ready, steadyFor, need); if (noted) noteText(); }
    if (P.troubled){ var tt = pickTier(); if (!P.tier || RANK[tt] < RANK[P.tier]) P.tier = tt; pushTier(); }   // (the setting only ever goes lighter)
    var steadyOk = ready && introOver && (steadyFor >= need || (built && t - built > SETTLE_MS));
    if (steadyOk || el > CAP) finish();
  }, 100);
})();
