// Two small view behaviours shared by the tools:
//  1. the mouse legend (gear, Rotate/Pan/Zoom) and the view buttons are wrapped in one vertical stack, centered at the left of the 3D view
//  2. the outline that runs around the message pill moves at a steady speed, so a long message takes longer to go round instead of rushing
(function(){
  function stack(){
    const legend = document.querySelector('.legend'), views = document.querySelector('.views'), quick = document.querySelector('.quick'), go = quick && quick.querySelector('.goto');
    if (!legend || !views || document.querySelector('.vstack')) return;
    // the view buttons make a vertical stack, centered at the left of the 3D view
    const box = document.createElement('div');
    box.className = 'vstack';
    views.parentNode.insertBefore(box, views);
    box.appendChild(views);
    // the mouse controls (settings gear and the three mouse buttons) sit in the bottom row, just right of the Go button
    // (the telescopic gauge keeps them in its reading HUD, where its own markup put them)
    if (!legend.closest('.hud')){ if (go) go.after(legend); else if (quick) quick.appendChild(legend); }
    // a clean mouse drawing in each .mouse (its class l / m / r says which button is lit; js/mouse-settings.js keeps that class up to date)
    const MS = '<svg viewBox="0 0 24 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="1.5" width="18" height="29" rx="9"/><path d="M3 12.5h18M12 1.5v11" stroke-width="1.5"/>' +
      '<path class="hl hl-l" d="M3 12.5v-2A9 9 0 0 1 12 1.5v11z" fill="currentColor" stroke="none"/><path class="hl hl-r" d="M21 12.5v-2A9 9 0 0 0 12 1.5v11z" fill="currentColor" stroke="none"/><rect class="hl hl-m" x="10" y="4.5" width="4" height="6.5" rx="2" fill="currentColor" stroke="none"/></svg>';
    legend.querySelectorAll('.mouse').forEach(m => { m.innerHTML = MS; });
    // each mouse button is a small white tile with its name written beside it, plain and without a box (the name is also its tooltip)
    legend.querySelectorAll('.mk').forEach(mk => {
      const tn = [...mk.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
      if (!tn) return;
      const name = tn.textContent.trim(), sp = document.createElement('span');
      sp.className = 'mk-t'; sp.textContent = name; mk.replaceChild(sp, tn);
      mk.setAttribute('data-tip', name + '\nMouse button. Change which one in the settings gear.'); mk.setAttribute('aria-label', name);
    });
  }
  function trace(){
    const t = document.getElementById('toast'); if (!t) return;
    const SPEED = 380;   // pixels of outline per second
    let obs = null;
    const run = () => {
      const show = t.classList.contains('show');
      if (!show){ if (t.classList.contains('trace')){ t.classList.remove('trace'); obs.takeRecords(); } return; }
      const p = 2 * (t.offsetWidth + t.offsetHeight);
      t.style.setProperty('--trace-dur', Math.max(1.1, p / SPEED).toFixed(2) + 's');
      t.classList.remove('trace'); void t.offsetWidth; t.classList.add('trace');   // every new message starts a new lap
      obs.takeRecords();   // (our own class change must not trigger another run)
    };
    obs = new MutationObserver(run);
    obs.observe(t, { attributes: true, attributeFilter: ['class'], childList: true, characterData: true, subtree: true });
  }

  // Pop-ups that open beside or under a control (the mouse settings, dropdown lists, the message pill) are slid back inside the window
  // when they would run past an edge, and the settings panel scrolls inside itself when the window is too short for it.
  function iconsOnly(){
    const st = document.createElement('style');
    st.textContent = '.quick .legend.ov-hide{visibility:visible}' +
      '.quick .legend{position:relative!important;right:auto!important;top:auto!important;left:auto!important;display:flex;flex-direction:row;flex-wrap:nowrap;align-items:center;gap:12px;margin-left:8px}' +
            '.quick .legend .mk{position:relative;background:none;padding:0;gap:10px;height:36px;color:#e6e9ef;font-size:12.5px;font-weight:600;letter-spacing:.03em;text-shadow:0 1px 5px rgba(0,0,0,.75);transition:color .2s ease}' +
      '.quick .legend .mk:hover{color:#fff}' +
      '.quick .legend .mk .mouse{position:relative;display:grid;place-items:center;width:36px;height:36px;margin:0;padding:0;box-sizing:border-box;flex:none;color:#fff;background:rgba(10,11,13,.55);border:1px solid rgba(255,255,255,.34);border-radius:8px;transition:border-color .2s ease}' +
      '.quick .legend .mk:hover .mouse{border-color:#fff}' +
      '.quick .legend .mk .mouse svg{display:block;width:16px!important;height:21px!important;color:#fff}' +
      '.quick .legend .mk .mouse b,.quick .legend .mk .mouse i{display:none}' +
      '.quick .legend .mouse .hl{opacity:0;transition:opacity .2s ease}.quick .legend .mouse.l .hl-l,.quick .legend .mouse.r .hl-r,.quick .legend .mouse.m .hl-m{opacity:1}' +
      '.quick .legend .ms-cog{width:36px;height:36px;border-radius:8px;background:rgba(10,11,13,.55)!important;color:#fff!important;border:1px solid rgba(255,255,255,.34)!important}' +
      '.quick .legend .ms-cog:hover,.quick .legend .ms-cog[aria-expanded="true"]{border-color:#fff!important}' +
      '.quick .legend .ms-cog svg{width:21px;height:21px}' +
      '.quick .legend .ms-panel{left:0;top:auto;bottom:calc(100% + 10px)}' +
      '@media (max-width:1100px){.quick .legend{gap:6px}.quick .legend .mk{gap:0}.quick .legend .mk .mk-t{display:none}}' +
      '@media (min-width:861px){.vstack .ib.shop-gfx{width:36px;height:36px;padding:0;gap:0}.vstack .ib.shop-gfx span{display:none}}';
    document.head.appendChild(st);
  }
  function guard(){
    const st = document.createElement('style');
    st.textContent = '.ms-panel{max-height:calc(100vh - 16px);overflow-y:auto;overscroll-behavior:contain}';
    document.head.appendChild(st);
    const SEL = '.ms-panel,.dd-list,.toast', M = 8;
    const fit = el => {   // (works out where the element would sit un-nudged and only writes when the nudge really changes, so it never keeps other observers busy)
      const prev = el.style.translate, pm = prev && prev.match(/(-?[d.]+)pxs+(-?[d.]+)px/), px = pm ? +pm[1] : 0, py = pm ? +pm[2] : 0;
      const q0 = el.getBoundingClientRect(); if (!q0.width && !q0.height) return;
      const r = { left: q0.left - px, right: q0.right - px, top: q0.top - py, bottom: q0.bottom - py };
      const W = innerWidth, H = innerHeight; let dx = 0, dy = 0;
      if (r.left < M) dx = M - r.left; else if (r.right > W - M) dx = W - M - r.right;
      if (r.top < M) dy = M - r.top; else if (r.bottom > H - M) dy = H - M - r.bottom;
      const next = (dx || dy) ? dx + 'px ' + dy + 'px' : '';
      if (next !== prev) el.style.translate = next;
    };
    let q = 0;
    const run = () => { cancelAnimationFrame(q); q = requestAnimationFrame(() => document.querySelectorAll(SEL).forEach(fit)); };
    new MutationObserver(run).observe(document.body, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true, childList: true });
    addEventListener('resize', run);
  }
  // the footer plate is drawn over the bottom of the page (the page runs on behind its sides), so each tool leaves that much room at the bottom
  // of its sidebar and of its reading panel, and its content never sits under the plate
  function footRoom(){
    const st = document.createElement('style');
    st.textContent = ':root{--foot:40px}aside{padding-bottom:calc(28px + var(--foot))!important}main{padding-bottom:var(--foot);background:var(--panel,#131416)}';
    document.head.appendChild(st);
  }
  // the column of view buttons never runs into the bottom row: in a short window it moves up to the top and, if it is still too tall for the room above the bottom row,
  // folds into a second column instead of hanging down over the Go box and the mouse hints
  function stackFit(){
    const box = document.querySelector('.vstack'), views = box && box.querySelector('.views'), view = document.getElementById('view'), quick = document.querySelector('.quick'), actions = document.querySelector('.actions');
    if (!box || !views || !view) return;
    const PAD = 12, GAP = 8; let raf = 0, busy = false;
    const reset = () => { views.style.maxHeight = ''; views.style.flexWrap = ''; views.style.alignContent = ''; box.style.top = ''; box.style.transform = ''; };
    const place = (top, H, qh) => {   // top-aligned at 'top'; folds into columns when it is taller than the room down to the bottom row
      box.style.top = top + 'px'; box.style.transform = 'none';
      views.style.maxHeight = ''; views.style.flexWrap = ''; views.style.alignContent = '';
      const free = H - top - PAD - qh;
      if (box.offsetHeight > free){ const cols = Math.ceil(box.offsetHeight / Math.max(110, free)), even = Math.ceil(box.offsetHeight / cols) + 22; views.style.maxHeight = Math.max(110, Math.min(free, even)) + 'px'; views.style.flexWrap = 'wrap'; views.style.alignContent = 'flex-start'; }
    };
    const run = () => {
      if (busy) return; busy = true;
      reset();
      if (getComputedStyle(box).position === 'absolute'){
        const H = view.clientHeight, nat = box.offsetHeight, qh = quick && quick.offsetParent ? quick.offsetHeight + GAP : 0;
        if (!(nat <= H - 2 * PAD - qh && (H + nat) / 2 <= H - PAD - qh)){
          place(PAD, H, qh);
          // the action row (side-panel button, Examine, Practice ...) sits at the top left in some tools: start the column below it when they would touch
          if (actions && actions.offsetParent){
            const ax = actions.offsetLeft, ay = actions.offsetTop, ar = ax + actions.offsetWidth, ab = ay + actions.offsetHeight, bl = box.offsetLeft, br = bl + box.offsetWidth;
            if (ax < br + 4 && ar > bl - 4 && ay < PAD + box.offsetHeight && ab > PAD - 4) place(ab + GAP, H, qh);
          }
        }
      }
      busy = false;
    };
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    if (window.ResizeObserver){ const ro = new ResizeObserver(queue); ro.observe(view); if (quick) ro.observe(quick); if (actions) ro.observe(actions); }
    addEventListener('resize', queue); queue(); setTimeout(queue, 400); setTimeout(queue, 1500);
  }
  // tools without an overlay planner (the height gage): the bottom row wraps narrower rather than run under the flat-view panel at its right
  function quickFit(){
    const quick = document.querySelector('.quick'), flat = document.querySelector('.flat'), view = document.getElementById('view');
    if (!quick || !flat || !view) return;
    let raf = 0, busy = false;
    const run = () => {
      if (busy) return; busy = true;
      if (!quick.classList.contains('ov')){
        quick.style.maxWidth = '';
        if (flat.offsetParent && quick.offsetParent){
          const q = quick.getBoundingClientRect(), f = flat.getBoundingClientRect();
          if (q.top < f.bottom && q.bottom > f.top && q.right > f.left - 8 && q.left < f.left){ const allow = f.left - 8 - q.left; if (allow >= 240) quick.style.maxWidth = Math.floor(allow) + 'px'; }
        }
      }
      busy = false;
    };
    const queue = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    if (window.ResizeObserver){ const ro = new ResizeObserver(queue); ro.observe(view); ro.observe(quick); ro.observe(flat); }
    new MutationObserver(queue).observe(flat, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', queue); queue(); setTimeout(queue, 400); setTimeout(queue, 1500);
  }
  // on a phone the practice question sits under the 3D view: when Practice starts, glide down to it once so the button never seems to do nothing
  function practiceNudge(){
    document.addEventListener('click', e => {
      if (!e.target.closest || !e.target.closest('#practiceBtn') || !matchMedia('(max-width:860px)').matches) return;
      setTimeout(() => { const g = document.getElementById('guess'); if (!g || !g.offsetParent) return; const r = g.getBoundingClientRect(); if (r.top > innerHeight - 90 || r.bottom < 0) g.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 450);
    });
  }
  function go(){ stack(); iconsOnly(); trace(); guard(); footRoom(); stackFit(); quickFit(); practiceNudge(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
