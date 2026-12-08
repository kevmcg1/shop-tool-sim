/* the + and = signs between the reading cards: a sign that ends up at the very end of a row (the next card wrapped to the line below) points at nothing, so it fades out;
   it comes back when the row is wide enough again. Runs on resize and when the cards change. */
(function(){
  const bd = document.querySelector('.reading .bd') || document.querySelector('.bd'); if (!bd) return;
  let raf = 0;
  function fix(){
    raf = 0; const k = [...bd.children];
    k.forEach((e, i) => {
      if (!e.classList.contains('op')) return;
      const n = k.slice(i + 1).find(x => x.offsetParent && !x.classList.contains('op')), er = e.getBoundingClientRect(), nr = n && n.getBoundingClientRect();
      const lone = !!nr && nr.top >= er.bottom - 1 && er.height > 0;
      if (!e.style.transition) e.style.transition = 'opacity .25s ease';
      e.style.opacity = lone ? '0' : '';
    });
  }
  const go = () => { if (!raf) raf = requestAnimationFrame(fix); };
  if (window.ResizeObserver) new ResizeObserver(go).observe(bd);
  new MutationObserver(go).observe(bd, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
  window.addEventListener('resize', go); go();
})();
