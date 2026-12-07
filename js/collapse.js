// The categories in the left sidebar fold away: click (or press Enter or Space on) a heading and everything under it folds up into the
// heading, click again and it opens. Each tool remembers which ones were folded. A walkthrough opens whatever it needs to point at
// (window.__expandFor). Each tool page loads this.
(function(){
  const side = document.querySelector('aside'); if (!side) return;
  const key = 'sts-folded:' + (document.title || 'tool').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) {}
  const store = () => { try { localStorage.setItem(key, JSON.stringify(saved)); } catch (e) {} };
  const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  function fold(sec, head, folded, animate){
    const want = sec.__want !== undefined ? sec.__want : sec.classList.contains('folded');
    if (want === folded) return;
    sec.__want = folded; const rest = sec.classList.contains('folded');
    head.setAttribute('aria-expanded', String(!folded));
    const kids = [...sec.children].filter(c => c !== head);
    const h0 = sec.getBoundingClientRect().height, o0 = kids[0] ? +getComputedStyle(kids[0]).opacity : 1;
    (sec.__anims || []).forEach(a => { a.onfinish = a.oncancel = null; a.cancel(); }); sec.__anims = [];
    const clean = () => { sec.style.overflow = ''; sec.style.boxSizing = ''; sec.classList.remove('folding'); };
    sec.classList.toggle('folded', folded);
    if (!animate || calm() || !sec.animate){ clean(); return; }
    const h1 = sec.getBoundingClientRect().height;
    /* content stays on screen and fades while the box changes height, so nothing pops in or out in one frame */
    if (folded){ sec.classList.remove('folded'); sec.classList.add('folding'); } else sec.classList.remove('folding');
    sec.style.overflow = 'hidden'; sec.style.boxSizing = 'border-box';
    const A = [sec.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' })];
    kids.forEach(k => A.push(k.animate(folded ? [{ opacity: o0 }, { opacity: 0 }] : [{ opacity: rest ? 0 : o0 }, { opacity: 1 }], { duration: folded ? 150 : 220, delay: folded ? 0 : 40, easing: 'ease', fill: 'both' })));
    sec.__anims = A;
    A[0].onfinish = () => { if (sec.__anims !== A) return; sec.classList.toggle('folded', folded); A.forEach(a => { a.onfinish = a.oncancel = null; a.cancel(); }); sec.__anims = []; clean(); };
    A[0].oncancel = () => { if (sec.__anims === A){ A.forEach(a => a.cancel()); sec.__anims = []; sec.classList.toggle('folded', folded); clean(); } };
  }

  function setup(sec){
    const head = [...sec.children].find(c => c.tagName === 'H2');
    if (!head || head.classList.contains('sec-toggle')) return;
    const id = (sec.dataset.k || head.textContent.trim()).toLowerCase();
    head.classList.add('sec-toggle'); head.tabIndex = 0; head.setAttribute('role', 'button');
    head.setAttribute('aria-expanded', 'true');
    head.setAttribute('data-tip', 'Fold or open\nShows or hides everything under this heading.');
    if (saved[id]) fold(sec, head, true, false);
    const toggle = () => { const f = !(sec.__want !== undefined ? sec.__want : sec.classList.contains('folded')); fold(sec, head, f, true); if (f) saved[id] = 1; else delete saved[id]; store(); };
    const own = e => e.target !== head && e.target.closest && e.target.closest('.u,button,input,select');
    head.addEventListener('click', e => { if (!own(e)) toggle(); });
    head.addEventListener('keydown', e => { if (!own(e) && (e.key === 'Enter' || e.key === ' ')){ e.preventDefault(); e.stopPropagation(); toggle(); } });
  }

  const all = () => side.querySelectorAll(':scope > section').forEach(setup);
  all();
  new MutationObserver(all).observe(side, { childList: true });

  // a walkthrough, or anything else that needs to show a control, opens the category it is in
  window.__expandFor = el => {
    const sec = el && el.closest && el.closest('aside > section.folded'); if (!sec) return false;
    const head = [...sec.children].find(c => c.tagName === 'H2'); if (head) fold(sec, head, false, false);
    return true;
  };
})();
