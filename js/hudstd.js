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
  // one organized strip down the left edge: the panel button, then the camera views, always in that order, top to bottom, on one left edge (never centered by itself,
  // never pushed sideways by the layout guard). In a short window it folds into a neat second column. The mouse row at the bottom stays where it is and the strip stops above it;
  // the comparator keeps its mouse settings in the strip as well, because its strip is a narrow lane beside the machine.
  const inStrip = document.body.classList.contains('cmp3d') ? [top, bar, bot] : [top, bar];
  const strip = document.createElement('div'); strip.className = 'hud-strip';
  bar.parentNode.insertBefore(strip, bar);
  inStrip.forEach(g => { if (g && g.parentNode) strip.appendChild(g); });
  const sst = document.createElement('style');
  sst.textContent = '#view .hud-strip{position:absolute;left:12px;top:12px;bottom:var(--strip-b,12px);z-index:4;display:flex;flex-direction:column;flex-wrap:wrap;align-content:flex-start;align-items:flex-start;gap:14px 10px;pointer-events:none}'
    + '#view .hud-strip > .cvs{position:static!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;margin:0;pointer-events:auto}'
    + '#view .hud-strip:has(.ms-open){z-index:30}';
  document.head.appendChild(sst);
  if (!strip.children.length) strip.remove();
  else {
    let rafS = 0;
    const runS = () => {
      if (!bot || strip.contains(bot) || !bot.offsetParent){ strip.style.removeProperty('--strip-b'); return; }
      const b = bot.getBoundingClientRect(), v = view.getBoundingClientRect();
      strip.style.setProperty('--strip-b', (b.top > v.top + v.height / 2 ? Math.max(12, Math.round(v.bottom - b.top + 8)) : 12) + 'px');
    };
    const qS = () => { cancelAnimationFrame(rafS); rafS = requestAnimationFrame(runS); };
    if (window.ResizeObserver){ const roS = new ResizeObserver(qS); roS.observe(view); if (bot) roS.observe(bot); }
    new MutationObserver(qS).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', qS); qS(); setTimeout(qS, 500); setTimeout(qS, 1800);
  }
  // when the reading panel is hidden the bottom row drops to the bottom edge (it keeps the button that brings the panel back); phones keep just that button
  const st = document.createElement('style');
  st.textContent = '#view .cvs.std-row{transition:bottom .34s cubic-bezier(.2,.7,.2,1)}body.panel-off #view .cvs.std-row{bottom:12px!important}'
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
