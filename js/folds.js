// The newer tools get the same two buttons the older ones have: hide the side panel (the 3D view takes the whole width) and hide the
// bottom reading panel (the 3D view takes the whole height). Same saved choice as the older tools (pt-fold-side, pt-fold-panel).
(function(){
  const side = document.getElementById('panel'), bar = document.querySelector('.cvs');
  if (!side || !bar || document.getElementById('sideBtn')) return;
  const st = document.createElement('style');
  // folding is animated, not switched: the side panel slides its width to nothing and fades, the reading panel fades and drops away, and the 3D view grows with them
  const EASE = 'cubic-bezier(.2,.7,.2,1)', BOT = '#cards,#dro,#ptsBox,#graphBox,#hint';
  st.textContent = '@media (min-width:901px){#panel{transition:width .38s ' + EASE + ',padding .38s ' + EASE + ',opacity .26s ease,border-width .38s}'
    + 'body.side-off #panel{width:0!important;min-width:0!important;padding-left:0!important;padding-right:0!important;border-right-width:0!important;opacity:0;overflow:hidden!important;pointer-events:none}}'
    + '@media (max-width:900px){body.side-off #panel{display:none!important}}'
    + BOT + '{transition:opacity .24s ease,transform .34s ' + EASE + ',visibility 0s}'
    + BOT.split(',').map(x => 'body.panel-off ' + x).join(',') + '{opacity:0;transform:translateY(14px);visibility:hidden;pointer-events:none;transition:opacity .24s ease,transform .34s ' + EASE + ',visibility 0s linear .34s}'
    + '#stage{transition:bottom .34s ' + EASE + '}body.panel-off #stage{bottom:0!important}'
    + '@media (prefers-reduced-motion:reduce){#panel,#stage,' + BOT + '{transition:none!important}}';
  document.head.appendChild(st);
  // a canvas that is resized goes blank until the next frame is drawn: that is the flicker while a panel slides. Draw again, in the same moment, right after every resize.
  if (window.THREE && THREE.WebGLRenderer && !THREE.WebGLRenderer.prototype.__keep){ const P = THREE.WebGLRenderer.prototype, rd = P.render, sz = P.setSize; P.__keep = true; P.render = function (sc, cam){ this.__last = [sc, cam]; return rd.apply(this, arguments); }; P.setSize = function (){ const o = sz.apply(this, arguments); if (this.__last) rd.apply(this, this.__last); return o; }; }
  const spec = {
    side: { id: 'sideBtn', cls: 'side-off', off: 'fa-angles-left', on: 'fa-angles-right', what: 'side panel', tip: 'Gives the 3D view the whole width.' },
    panel: { id: 'panelBtn', cls: 'panel-off', off: 'fa-angles-down', on: 'fa-angles-up', what: 'reading panel', tip: 'Gives the 3D view the whole height.' }
  };
  function paint(k, off){
    const s = spec[k], b = document.getElementById(s.id);
    b.setAttribute('aria-pressed', String(off)); b.setAttribute('aria-label', (off ? 'Show the ' : 'Hide the ') + s.what);
    b.dataset.tip = off ? 'Show the ' + s.what : 'Hide the ' + s.what + '\n' + s.tip;
    b.firstChild.className = 'fa-solid ' + (off ? s.on : s.off);
  }
  function set(k, off, quiet){
    document.body.classList.toggle(spec[k].cls, off); paint(k, off);
    try { localStorage.setItem('pt-fold-' + k, off ? '1' : '0'); } catch (e) {}
    if (!quiet) setTimeout(() => window.dispatchEvent(new Event('resize')), 30);
  }
  ['panel', 'side'].forEach(k => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ib'; b.id = spec[k].id; b.appendChild(document.createElement('i'));
    bar.insertBefore(b, bar.firstChild); paint(k, false);
    b.addEventListener('click', () => set(k, !document.body.classList.contains(spec[k].cls)));
  });
  try { ['side', 'panel'].forEach(k => { if (localStorage.getItem('pt-fold-' + k) === '1') set(k, true, true); }); setTimeout(() => window.dispatchEvent(new Event('resize')), 60); } catch (e) {}
})();
