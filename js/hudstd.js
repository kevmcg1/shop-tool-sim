// Puts the HUD of a newer tool in the same places as the caliper, micrometer, depth and height pages:
// the side-panel button at the top left, the camera views in a column at the left middle, and at the bottom left the reading-panel button
// followed by the mouse settings with the Rotate / Pan / Zoom labels. Runs after folds.js has added the panel buttons.
(function(){
  const bar = document.querySelector('.cvs'), view = document.getElementById('view');
  if (!bar || !view || bar.dataset.std) return;
  bar.dataset.std = '1';
  const mk = (cls) => { const d = document.createElement('div'); d.className = 'cvs ' + cls; return d; };
  const top = mk('std-top'), bot = mk('std-row'); top.setAttribute('role', 'group'); top.setAttribute('aria-label', 'Panels');
  const sb = document.getElementById('sideBtn'), pb = document.getElementById('panelBtn');
  if (sb) top.appendChild(sb);
  if (pb) bot.appendChild(pb);
  const au = document.getElementById('hudAuto'); if (au) top.appendChild(au);   // the dial indicator's Auto measure button sits with the panel buttons
  const legend = bar.querySelector('.legend'); if (legend) bot.appendChild(legend);
  bar.parentNode.insertBefore(top, bar); bar.parentNode.insertBefore(bot, bar.nextSibling);
  if (!top.children.length) top.remove();
  if (!bot.children.length) bot.remove();
  // one organized strip down the left edge: the panel button, then the camera views, always in that order, top to bottom, on one left edge. Its size and its columns belong to
  // the WINDOW, never to a mode: they are chosen once for the smallest room the strip ever has at this window size (with the analysis or practice panel open), so no run, panel
  // or mode ever moves or resizes an icon. Biggest icons in one column first, then smaller ones, then two columns. Only a resized window lays it out again, and then the
  // buttons slide to their new places. The layout guard never moves it.
  // The comparator keeps its mouse settings in the strip as well, because its strip is a narrow lane beside the machine (its own layout in comparator.css).
  const lane = document.body.classList.contains('cmp3d'), inStrip = lane ? [top, bar, bot] : [top, bar];
  const strip = document.createElement('div'); strip.className = 'hud-strip';
  bar.parentNode.insertBefore(strip, bar);
  inStrip.forEach(g => { if (g && g.parentNode) strip.appendChild(g); });
  const sst = document.createElement('style');
  sst.textContent = (lane ? '#view .hud-strip{position:absolute;left:12px;top:12px;bottom:12px;z-index:4;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;align-items:flex-start;gap:14px 10px;pointer-events:none}'
    + '#view .hud-strip > .cvs{position:static!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;margin:0;pointer-events:auto}'
    : '#view .hud-strip{position:absolute;left:12px;top:12px;z-index:4;display:grid;grid-auto-flow:column;grid-template-rows:repeat(var(--strip-n,12),auto);gap:8px 10px;align-items:start;justify-items:start;pointer-events:none}'
    + '#view .hud-strip > .cvs{display:contents!important}#view .hud-strip > .cvs > *{pointer-events:auto}#view .hud-strip .ib{width:var(--ib,36px)!important;height:var(--ib,36px)!important;font-size:var(--ibf,15px)!important;transition:width .3s cubic-bezier(.2,.7,.2,1),height .3s cubic-bezier(.2,.7,.2,1),background-color .22s ease,color .22s ease,border-color .22s ease,transform .12s ease}'
    + '#view .hud-strip.still .ib{transition:none}#view .hud-strip.one > .cvs + .cvs > :first-child{margin-top:6px}'
    + '@media (max-width:620px){#view .hud-strip{left:8px;top:6px;grid-auto-flow:row;grid-template-rows:none;grid-template-columns:repeat(9,auto);gap:4px}#view .hud-strip.one > .cvs + .cvs > :first-child{margin-top:0}}')
    + '#view .hud-strip:has(.ms-open){z-index:30}'
    + '#view .hud-strip .ib,#view .std-row .ib{background:#0e1013;color:#fff;border-color:rgba(255,255,255,.34)}#view .hud-strip .ib:hover,#view .hud-strip .ib:focus-visible,#view .std-row .ib:hover,#view .std-row .ib:focus-visible{background:#26292e;color:#fff;border-color:rgba(255,255,255,.62)}'
    + '#view .hud-strip .ib[aria-pressed="true"]:not(#sideBtn),#view .std-row .ib[aria-pressed="true"]:not(#panelBtn){background:color-mix(in srgb,#6ea8ff 18%,#0e1013);color:#a9cbff;border-color:#6ea8ff}#view .hud-strip .ib[aria-pressed="true"]:not(#sideBtn):hover,#view .std-row .ib[aria-pressed="true"]:not(#panelBtn):hover{background:color-mix(in srgb,#6ea8ff 28%,#0e1013)}';
  document.head.appendChild(sst);
  if (!strip.children.length) strip.remove();
  else if (!lane) {
    let rafS = 0, laid = '', at = '', least = 1e9;
    const dock = document.getElementById('autoDock');
    const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    // where a size or a distance ends up: the end of the transition that is running on it, or what it is now
    const rest = (el, prop) => { let v = NaN; if (el.getAnimations) for (const a of el.getAnimations()) if (a.transitionProperty === prop){ const k = a.effect.getKeyframes(); v = parseFloat(k[k.length - 1][prop]); } return isNaN(v) ? parseFloat(getComputedStyle(el)[prop]) : v; };
    const runS = () => {
      const kids = [...strip.querySelectorAll('.cvs > *')].filter(k => k.offsetParent), n = kids.length, H = view.clientHeight; if (!n || !H) return;
      const phone = innerWidth <= 620, win = innerWidth + 'x' + innerHeight; if (win !== at){ at = win; least = 1e9; }
      const botH = bot && bot.isConnected && bot.offsetParent && bot.firstElementChild ? rest(bot.firstElementChild, 'height') || 36 : 0;
      let low = H - 12;
      if (dock) low = H - Math.max(170, Math.min(300, H * .4)) - 12 - (bot && bot.firstElementChild && !phone ? 40 : 0);   // the analysis panel (js/bore.js, fitDock) is as tall as this; the column leaves room under itself for the bottom row
      else if (botH){ const b = rest(bot, 'bottom'); if (!isNaN(b)) low = Math.min(low, H - b - botH - 8); }
      least = Math.min(least, low - 12);
      let sz = 36, cols = 1; const need = k => n * (k + 8) - 2;
      if (phone) sz = 30; else if (need(36) <= least) sz = 36; else if (need(32) <= least) sz = 32;
      else { sz = 32; const fit = Math.max(2, Math.floor((least + 8) / 40)); cols = Math.max(2, Math.ceil(n / fit)); }
      const want = Math.ceil(n / cols), key = want + ' ' + sz + ' ' + cols;
      if (dock && !phone){ const foot = 12 + (cols > 1 ? want * (sz + 8) - 8 : need(sz)), room = H - Math.max(170, Math.min(300, H * .4)) - 36 - (foot + 8);   // how far above the panel the bottom row can stand and still be under the column
        view.style.setProperty('--row-g', Math.max(8, Math.min(100, room)) + 'px'); view.style.setProperty('--strip-r', room < 8 ? 12 + cols * (sz + 10) + 'px' : '12px'); }
      if (key === laid) return;
      const from = laid && !calm() ? kids.map(k => k.getBoundingClientRect()) : null; laid = key;
      if (!from){ strip.classList.add('still'); setTimeout(() => strip.classList.remove('still'), 80); }   // (the first layout is there at once, nothing glides into place while the page opens)
      kids.forEach(k => { if (k.__slide){ k.__slide.cancel(); k.__slide = null; } });
      strip.style.setProperty('--strip-n', want); strip.style.setProperty('--ib', sz + 'px'); strip.style.setProperty('--ibf', (sz > 32 ? 15 : 13) + 'px'); strip.classList.toggle('one', cols === 1);
      if (from) kids.forEach((k, i) => { const r = k.getBoundingClientRect(), dx = from[i].left - r.left, dy = from[i].top - r.top; if (Math.abs(dx) + Math.abs(dy) > .5 && k.animate) k.__slide = k.animate([{ translate: dx + 'px ' + dy + 'px' }, { translate: '0px 0px' }], { duration: 340, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
    };
    const qS = () => { cancelAnimationFrame(rafS); rafS = requestAnimationFrame(runS); };
    if (window.ResizeObserver) new ResizeObserver(qS).observe(view);
    new MutationObserver(qS).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(qS).observe(view, { attributes: true, attributeFilter: ['class', 'style'] });
    addEventListener('resize', qS); runS(); qS(); setTimeout(qS, 500); setTimeout(qS, 1800);
  }
  // when the reading panel is hidden the bottom row drops to the bottom edge (it keeps the button that brings the panel back); phones keep just that button
  const st = document.createElement('style');
  st.textContent = '#view .cvs.std-row{transition:bottom .34s cubic-bezier(.2,.7,.2,1),left .34s cubic-bezier(.2,.7,.2,1)}body.panel-off #view .cvs.std-row{bottom:12px!important}'
    + '@media (max-width:620px){#view .cvs.std-row{display:flex!important}#view .cvs.std-row .legend{display:none!important}}'
    + '@media (prefers-reduced-motion:reduce){#view .cvs.std-row{transition:none}}';
  document.head.appendChild(st);
  const hint = document.getElementById('hint'); if (hint) hint.title = hint.textContent;
  // the reading cards never sit on the bottom row (settings gear, Rotate / Pan / Zoom): if they would touch it at this window width they slide right, clear of it
  const cards = document.getElementById('cards');
  if (cards && bot){
    let raf = 0, busy = false;
    const run = () => {
      if (busy) return; busy = true;
      cards.style.left = '';
      const list = [...cards.querySelectorAll('.card')].filter(c => c.offsetParent), v = view.getBoundingClientRect();
      if (list.length && bot.offsetParent && getComputedStyle(cards).position === 'absolute'){
        const rs = list.map(c => c.getBoundingClientRect()), L = Math.min(...rs.map(r => r.left)), Rr = Math.max(...rs.map(r => r.right)), T = Math.min(...rs.map(r => r.top)), B = Math.max(...rs.map(r => r.bottom));
        const kids = [...bot.children].filter(k => k.offsetParent).map(k => k.getBoundingClientRect()), br = { right: Math.max(...kids.map(r => r.right)), top: Math.min(...kids.map(r => r.top)), bottom: Math.max(...kids.map(r => r.bottom)) };
        if (kids.length && T < br.bottom + 8 && B > br.top - 8 && L < br.right + 10){
          const dx = br.right + 10 - L;
          if (Rr + dx <= v.right - 12) cards.style.left = Math.round((parseFloat(getComputedStyle(cards).left) || 12) + 2 * dx) + 'px';
        }
      }
      busy = false;
    };
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    if (window.ResizeObserver){ const ro = new ResizeObserver(queue); ro.observe(view); ro.observe(bot); ro.observe(cards); cards.querySelectorAll('.card').forEach(c => ro.observe(c)); }
    new MutationObserver(queue).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', queue); queue(); setTimeout(queue, 500); setTimeout(queue, 1800);
  }
  // the help line at the bottom never runs under the settings gear, the mouse buttons or the view buttons: it starts clear of whatever it would touch
  const hintEl = document.getElementById('hint') || document.querySelector('#view .hint');
  if (hintEl){
    let raf2 = 0, busy2 = false;
    const run2 = () => {
      if (busy2) return; busy2 = true;
      hintEl.style.left = '';
      if (hintEl.offsetParent){
        const obs = [...document.querySelectorAll('#view .std-row > *, #view .std-top > *, #view .vstack, #view .vstack .views > *')].filter(e => e.offsetParent).map(e => e.getBoundingClientRect());
        for (let k = 0; k < 4; k++){
          const h = hintEl.getBoundingClientRect(); let need = 0;
          for (const o of obs) if (Math.min(h.right, o.right) - Math.max(h.left, o.left) > 1 && Math.min(h.bottom, o.bottom) - Math.max(h.top, o.top) > 1) need = Math.max(need, o.right + 10 - h.left);
          if (!need) break;
          hintEl.style.left = Math.round((parseFloat(getComputedStyle(hintEl).left) || 0) + need) + 'px';
        }
      }
      busy2 = false;
    };
    const queue2 = () => { cancelAnimationFrame(raf2); raf2 = requestAnimationFrame(run2); };
    if (window.ResizeObserver){ const ro2 = new ResizeObserver(queue2); ro2.observe(view); if (bot) ro2.observe(bot); ro2.observe(hintEl); }
    new MutationObserver(queue2).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', queue2); queue2(); setTimeout(queue2, 500); setTimeout(queue2, 1800);
  }
})();
