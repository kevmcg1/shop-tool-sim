// Layout guard for every tool page. Two promises, kept at every window size:
//   1. No button in the 3D view's floating HUD (the action row, the camera views, the quick controls and anything else that floats over the picture) ever overlaps
//      another: when two groups would touch, the smaller one is moved to the nearest spot where nothing touches and everything is still inside the view.
//   2. No text ever bleeds off the card, panel or window it sits in: text that would run out of its box first wraps, then (only if it still does not fit) gets
//      a little smaller, and as a last resort is cut with an ellipsis (its full text is then in its tooltip).
// It looks again whenever the window, the view or the page's text or classes change, and puts everything back first, so a fix never outlasts the problem.
(function(){
  if (window.__hudGuard) return;
  window.__hudGuard = true;
  var GAP = 6, MARGIN = 4, MIN_FS = 9, raf = 0, tmr = 0, lastRun = 0, busy = false, view = null, mo = null, ro = null;
  var css = document.createElement('style');
  css.id = 'hgCss';
  css.textContent =
    '.hg-fit{white-space:normal!important;overflow-wrap:normal!important;word-break:normal!important;text-overflow:clip!important}' +
        '.hg-ell{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}';
  (document.head || document.documentElement).appendChild(css);

  var fixes = [], moved = [];
  function undo(){
    fixes.forEach(function(f){ f.el.classList.remove('hg-fit', 'hg-shr', 'hg-ell'); if (f.fs) f.el.style.removeProperty('font-size'); if (f.title) f.el.removeAttribute('title'); });
    fixes = [];
    moved.forEach(function(el){ el.style.translate = ''; });
    moved = [];
  }
  function visible(el){ var r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; }
  function ownText(el){
    for (var n = el.firstChild; n; n = n.nextSibling) if (n.nodeType === 3 && n.nodeValue.trim()) return true;
    return false;
  }
  // ---- text that bleeds ----
  function leafs(x){
    var out = [], all = x.querySelectorAll('*');
    for (var i = 0; i < all.length; i++){
      var e = all[i], t = e.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'svg' || t === 'SVG' || t === 'CANVAS' || t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || t === 'OPTION') continue;
      if (e.closest && e.closest('svg')) continue;
      if (!ownText(e)) continue;
      var r = e.getBoundingClientRect(); if (r.width <= 2 || r.height <= 2) continue;   // (hidden-for-screen-readers text)
      out.push(e);
    }
    if (ownText(x)) out.push(x);
    return out;
  }
  function overflowing(x){
    return x.scrollWidth > x.clientWidth + 1 || (x.scrollHeight > x.clientHeight + 1 && /hidden|clip/.test(getComputedStyle(x).overflowY));
  }
  function suspects(){
    var out = [], all = document.body.getElementsByTagName('*');
    for (var i = 0; i < all.length; i++){
      var x = all[i], t = x.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || t === 'CANVAS' || t === 'svg' || t === 'SVG' || t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || t === 'IFRAME') continue;
      if (!x.clientWidth) continue;
      var cs = getComputedStyle(x), clips = /hidden|clip/.test(cs.overflowX);
      if (/auto|scroll/.test(cs.overflowX)) continue;     // (meant to scroll)
      if (!clips && !overflowing(x)) continue;
      if (cs.display === 'inline' || cs.position === 'fixed' && !x.clientHeight) continue;
      out.push(x);
    }
    return out;
  }
  function chain(l, x, add){ for (var p = l; p && p !== x.parentNode; p = p.parentNode){ if (p !== l && !p.classList.contains('hg-shr')){ p.classList.add('hg-shr'); add.push({ el: p }); } } }
  function textRect(l){
    var r = document.createRange(); r.selectNodeContents(l); var q = r.getBoundingClientRect(); return q;
  }
  function floating(l, x){ for (var p = l; p && p !== x; p = p.parentNode){ var pos = getComputedStyle(p).position; if (pos === "absolute" || pos === "fixed") return true; } return false; }
  function bleeds(l, x){   // does this text run out of the box of the container x?
    var q = textRect(l); if (!q.width) return false;
    var r = x.getBoundingClientRect(), L = r.left + x.clientLeft, T = r.top + x.clientTop, R = L + x.clientWidth, B = T + x.clientHeight, cs = getComputedStyle(x);
    if (q.right > R + 0.5 || q.left < L - 0.5) return true;
    return /hidden|clip/.test(cs.overflowY) && (q.bottom > B + 0.5);
  }
  function fixText(){
    for (var round = 0; round < 5; round++) if (!fixPass()) break;
  }
  function fixPass(){
    var sus = suspects(); if (!sus.length) return false;
    var work = [];
    sus.forEach(function(x){ var ls = leafs(x).filter(function(l){ return !l.classList.contains("hg-ell") && !floating(l, x) && bleeds(l, x); }); if (ls.length) work.push({ x: x, ls: ls }); });
    if (!work.length) return false;
    // 1. wrap
    work.forEach(function(w){ w.ls.forEach(function(l){ if (!l.classList.contains("hg-fit") && /\s/.test(l.textContent.trim()) && Math.min(l.clientWidth || 0, w.x.clientWidth) >= 48){ l.classList.add("hg-fit"); fixes.push({ el: l }); } }); });
    function still(w){ return w.ls.filter(function(l){ return bleeds(l, w.x); }); }
    work.forEach(function(w){ w.bad = still(w); });
    // 2. smaller, a pixel at a time
    for (var pass = 0; pass < 8; pass++){
      var any = false;
      work.forEach(function(w){ w.bad.forEach(function(l){
        var fs = parseFloat(getComputedStyle(l).fontSize);
        if (fs > MIN_FS){ any = true; l.style.fontSize = Math.max(MIN_FS, fs - 1) + "px"; var f = fixes.filter(function(q){ return q.el === l; })[0]; if (f) f.fs = 1; else fixes.push({ el: l, fs: 1 }); }
      }); });
      if (!any) break;
      work.forEach(function(w){ w.bad = w.bad.filter(function(l){ return bleeds(l, w.x); }); });
    }
    // 3. ellipsis
    work.forEach(function(w){ w.bad.forEach(function(l){ l.classList.remove("hg-fit"); l.classList.add("hg-ell"); if (!l.title){ l.title = l.textContent.trim(); fixes.push({ el: l, title: 1 }); } else fixes.push({ el: l }); }); });
    return true;
  }
  // ---- buttons that touch ----
  function rootOf(el){ var p = el; while (p && p.parentNode !== view) p = p.parentNode; return p; }
  function inflate(r){ return { l: r.left - GAP/2, t: r.top - GAP/2, r: r.right + GAP/2, b: r.bottom + GAP/2 }; }
  function hit(a, b){ return a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t; }
  function groups(){
    var btns = view.querySelectorAll('button, .hlsw, [role=button], select, input:not([type=hidden])'), map = [];
    for (var i = 0; i < btns.length; i++){
      var b = btns[i], r = b.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
      if (getComputedStyle(b).visibility === 'hidden') continue;
      var root = rootOf(b); if (!root || root.tagName === 'CANVAS') continue;
      var rr = root.getBoundingClientRect(); if (rr.width < 2 || rr.height < 2) continue;
      var pos = getComputedStyle(root).position; if (pos !== 'absolute' && pos !== 'fixed') continue;   // (in the page's flow it cannot overlap anything)
      var g = null; for (var k = 0; k < map.length; k++) if (map[k].root === root){ g = map[k]; break; }
      if (!g){ g = { root: root, rects: [], x: 0, y: 0 }; map.push(g); }
      g.rects.push(inflate(r));
    }
    return map;
  }
  function bbox(g){ var b = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 }; g.rects.forEach(function(r){ b.l = Math.min(b.l, r.l); b.t = Math.min(b.t, r.t); b.r = Math.max(b.r, r.r); b.b = Math.max(b.b, r.b); }); return b; }
  function shifted(r, dx, dy){ return { l: r.l + dx, t: r.t + dy, r: r.r + dx, b: r.b + dy }; }
  function clashes(g, dx, dy, all){
    var n = 0;
    for (var i = 0; i < all.length; i++){ var o = all[i]; if (o === g) continue;
      for (var a = 0; a < g.rects.length; a++){ var ra = shifted(g.rects[a], dx, dy);
        for (var c = 0; c < o.rects.length; c++) if (hit(ra, shifted(o.rects[c], o.x, o.y))) n++; } }
    return n;
  }
  function inside(g, dx, dy, vr){
    var b = shifted(bbox(g), dx, dy);
    return b.l >= vr.left + MARGIN - GAP/2 && b.t >= vr.top + MARGIN - GAP/2 && b.r <= vr.right - MARGIN + GAP/2 && b.b <= vr.bottom - MARGIN + GAP/2;
  }
  function fixButtons(){
    var all = groups(); if (all.length < 2) return;
    var vr = view.getBoundingClientRect();
    for (var pass = 0; pass < 10; pass++){
      var pair = null;
      for (var i = 0; i < all.length && !pair; i++) for (var j = i + 1; j < all.length && !pair; j++){
        var a = all[i], b = all[j];
        if (clashes(a, a.x, a.y, [b].map(function(o){ return o; })) ) pair = [a, b];
      }
      if (!pair) break;
      // the group with fewer buttons moves (the later one when equal)
      var m = pair[0].rects.length < pair[1].rects.length ? pair[0] : pair[1];
      var bb = shifted(bbox(m), m.x, m.y), dxs = [m.x], dys = [m.y];
      all.forEach(function(o){ if (o === m) return; o.rects.forEach(function(r){ var q = shifted(r, o.x, o.y);
        dxs.push(m.x + (q.r - bb.l), m.x + (q.l - bb.r)); dys.push(m.y + (q.b - bb.t), m.y + (q.t - bb.b)); }); });
      dxs.push(m.x + (vr.left + MARGIN - GAP/2 - bb.l), m.x + (vr.right - MARGIN + GAP/2 - bb.r)); dys.push(m.y + (vr.top + MARGIN - GAP/2 - bb.t), m.y + (vr.bottom - MARGIN + GAP/2 - bb.b));
      var cand = [];
      dxs.forEach(function(dx){ dys.forEach(function(dy){ cand.push([dx, dy]); }); });
      cand.sort(function(p, q){ return Math.abs(p[0]) + Math.abs(p[1]) - Math.abs(q[0]) - Math.abs(q[1]); });
      var best = null, bestN = 1e9;
      for (var c = 0; c < cand.length; c++){
        var dx = cand[c][0], dy = cand[c][1]; if (!inside(m, dx, dy, vr)) continue;
        var n = clashes(m, dx, dy, all); if (n === 0){ best = cand[c]; bestN = 0; break; } if (n < bestN){ bestN = n; best = cand[c]; }
      }
      if (!best || (best[0] === m.x && best[1] === m.y)) break;
      m.x = best[0]; m.y = best[1];
    }
    all.forEach(function(g){ if (g.x || g.y){ g.root.style.translate = Math.round(g.x) + 'px ' + Math.round(g.y) + 'px'; moved.push(g.root); } });
  }
  // ---- when to look ----
  function run(){
    if (busy) return; busy = true; lastRun = performance.now(); window.__hgRuns = (window.__hgRuns || 0) + 1;
    try { if (mo) mo.disconnect(); } catch (e) {}
    try {
      undo();
      try { fixText(); } catch (e) { window.__hgErr = String(e && e.stack || e); }
      try { if (view) fixButtons(); } catch (e) { window.__hgErr2 = String(e && e.stack || e); }
    } catch (e) { window.__hgErr3 = String(e); }
    try { if (mo) observe(); } catch (e) {}
    busy = false;
  }
  function observe(){
    mo.observe(document.body, { subtree: true, childList: true, characterData: true });   // (text only: class / style change constantly while a tool animates)
  }
  function schedule(){
    // never more than one look every 500 ms, and not at all while the tab is hidden: a look reads every element's style, which is a lot on a slow device
    if (tmr) return;
    var wait = Math.max(60, 500 - (performance.now() - lastRun));
    tmr = setTimeout(function(){ tmr = 0; if (document.hidden){ lastRun = performance.now(); return; } raf = requestAnimationFrame(function(){ raf = 0; run(); }); }, wait);
  }
  function start(){
    view = document.getElementById('view');
    if (window.MutationObserver){ mo = new MutationObserver(function(){ if (!busy) schedule(); }); observe(); }
    addEventListener('resize', schedule);
    if (window.ResizeObserver){ ro = new ResizeObserver(schedule); ro.observe(document.body); if (view) ro.observe(view); }
    document.addEventListener('transitionend', schedule, true);
    ['click', 'change', 'keyup'].forEach(function(t){ document.addEventListener(t, schedule, true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
    addEventListener('load', function(){ schedule(); setTimeout(schedule, 1500); });
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  window.__hudGuard = { run: run };
})();
