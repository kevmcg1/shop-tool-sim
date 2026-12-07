/* Splitter between the 3D picture and the readings strip (the four cards) in the dial indicator, like the dial caliper's.
   Drag it, use the arrow keys (Shift = bigger steps) or double click to put it back. The height lives in --rh on #view and is remembered. */
(function () {
  const view = document.getElementById('view'); if (!view) return;
  const DEF = 68, KEY = 'ind-rh';
  let rh = DEF; try { const v = parseFloat(localStorage.getItem(KEY)); if (v >= 40) rh = v; } catch (e) {}
  const sp = document.createElement('div'); sp.className = 'ind-split'; sp.id = 'indSplit'; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'horizontal');
  sp.setAttribute('aria-label', 'Resize the readings panel'); sp.tabIndex = 0; sp.innerHTML = '<span></span>';
  sp.setAttribute('data-tip', 'Drag to resize\nDouble click to reset');
  view.appendChild(sp);
  const max = () => Math.max(DEF, view.clientHeight - 300);
  function apply(save) {
    rh = Math.max(56, Math.min(max(), Math.round(rh)));
    view.style.setProperty('--rh', rh + 'px');
    sp.setAttribute('aria-valuenow', String(rh)); sp.setAttribute('aria-valuemin', '56'); sp.setAttribute('aria-valuemax', String(max()));
    if (save) { try { localStorage.setItem(KEY, String(rh)); } catch (e) {} }
  }
  let drag = null;
  const move = e => { if (!drag) return; rh = drag.h - (e.clientY - drag.y); apply(false); };
  const end = () => { if (!drag) return; drag = null; sp.classList.remove('drag'); document.body.classList.remove('resizing'); window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', end, true); window.removeEventListener('pointercancel', end, true); apply(true); };
  sp.addEventListener('pointerdown', e => { drag = { y: e.clientY, h: rh }; sp.classList.add('drag'); document.body.classList.add('resizing'); window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', end, true); window.addEventListener('pointercancel', end, true); e.preventDefault(); });
  sp.addEventListener('dblclick', () => { rh = DEF; apply(true); });
  sp.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp') rh += e.shiftKey ? 64 : 16; else if (e.key === 'ArrowDown') rh -= e.shiftKey ? 64 : 16; else return;
    apply(true); e.preventDefault(); e.stopPropagation();
  });
  window.addEventListener('resize', () => apply(false));
  apply(false);
  window.__indSplit = { get: () => rh, set: v => { rh = v; apply(true); } };
})();
