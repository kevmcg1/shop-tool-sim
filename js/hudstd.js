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
  const legend = bar.querySelector('.legend'); if (legend) bot.appendChild(legend);
  bar.parentNode.insertBefore(top, bar); bar.parentNode.insertBefore(bot, bar.nextSibling);
  if (!top.children.length) top.remove();
  if (!bot.children.length) bot.remove();
  // when the reading panel is hidden the bottom row drops to the bottom edge (it keeps the button that brings the panel back); phones keep just that button
  const st = document.createElement('style');
  st.textContent = '#view .cvs.std-row{transition:bottom .34s cubic-bezier(.2,.7,.2,1)}body.panel-off #view .cvs.std-row{bottom:12px!important}'
    + '@media (max-width:620px){#view .cvs.std-row{display:flex!important}#view .cvs.std-row .legend{display:none!important}}'
    + '@media (prefers-reduced-motion:reduce){#view .cvs.std-row{transition:none}}';
  document.head.appendChild(st);
  const hint = document.getElementById('hint'); if (hint) hint.title = hint.textContent;
})();
