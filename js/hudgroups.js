// The button column at the left of the 3D view of the newer tools, sorted into three labeled groups so it reads at a glance:
// PANELS (hide the side or reading panel), VIEWS (the camera shortcuts), MOUSE (the settings cog and the three mouse pictures).
(function(){
  const bar = document.querySelector('.cvs');
  if (!bar || bar.dataset.groups) return;
  const first = bar.querySelector('#sideBtn'), view = bar.querySelector('.ib[data-view]'), mouse = bar.querySelector('.legend');
  if (!first || !view) return;
  bar.dataset.groups = '1';
  const st = document.createElement('style');
  st.textContent = '.cvs .hg{flex:none;align-self:stretch;display:flex;align-items:center;gap:5px;margin:4px 0 0;font:700 8px/1 Inter,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.46);user-select:none;pointer-events:none}'
    + '.cvs .hg::before,.cvs .hg::after{content:"";flex:1;height:1px;background:rgba(255,255,255,.16)}'
    + '.cvs[data-groups]{gap:6px;top:12px!important;transform:none!important}.cvs .hg:first-child{margin-top:0}body.exam .cvs .hg{display:none}';
  document.head.appendChild(st);
  const cap = (txt, before) => { const d = document.createElement('div'); d.className = 'hg'; d.setAttribute('role', 'presentation'); d.textContent = txt; bar.insertBefore(d, before); };
  cap('Panels', first); cap('Views', view); if (mouse){ cap('Mouse', mouse); const mc = mouse.previousSibling, sync = () => { mc.style.display = getComputedStyle(mouse).display === 'none' ? 'none' : ''; }; sync(); window.addEventListener('resize', sync); if (window.ResizeObserver) new ResizeObserver(sync).observe(document.body); }
})();
