// The side panel keeps still while a tool is measuring by itself, or while something is dragged.
//   1. A note whose text gets shorter keeps its height: until the auto measure is over (body.auto-run), or, in every other mode, until it has been quiet for a
//      moment. Then it glides to its new height. A note that needs more room glides open. So nothing under it jumps up and down.
//   2. An element with an id is only written when its text really changes. The tools write their panel many times a second; writing the same words again made the
//      browser lay the page out again each time.
// Each tool page loads this. (Owner, 2026-12-27: "the left sidebar seems to flicker back and forth during auto measure, make sure that it doesnt do that during the other modes at all".)
(function(){
  const side = document.querySelector('aside'); if (!side || side.__still) return;
  side.__still = true;
  const T = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent'), H = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'), C = Object.getOwnPropertyDescriptor(Element.prototype, 'className');
  const quiet = e => {
    if (e.__quiet || !(e instanceof HTMLElement)) return; e.__quiet = true; let hv = null, hs = null;
    Object.defineProperty(e, 'textContent', { configurable: true, get(){ return T.get.call(this); }, set(v){ v = v == null ? '' : String(v); if (this.childElementCount || T.get.call(this) !== v) T.set.call(this, v); } });
    Object.defineProperty(e, 'innerHTML', { configurable: true, get(){ return H.get.call(this); }, set(v){ v = v == null ? '' : String(v); if (v === hv && H.get.call(this) === hs) return; H.set.call(this, v); hv = v; hs = H.get.call(this); } });
    Object.defineProperty(e, 'className', { configurable: true, get(){ return C.get.call(this); }, set(v){ v = String(v); if (C.get.call(this) !== v) C.set.call(this, v); } });
  };
  const HOLD = 2400, notes = new Set(), calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const auto = () => document.body.classList.contains('auto-run');
  const boxH = e => { const c = getComputedStyle(e), h = e.getBoundingClientRect().height; return c.boxSizing === 'border-box' ? h : h - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom) - parseFloat(c.borderTopWidth) - parseFloat(c.borderBottomWidth); };
  function glide(e, a, b){
    if (e.__glide) e.__glide.cancel(); e.__glide = null; if (calm() || !e.animate || Math.abs(a - b) < 1) return;
    const g = e.__glide = e.animate([{ height: a + 'px', overflow: 'hidden' }, { height: b + 'px', overflow: 'hidden' }], { duration: 220, easing: 'cubic-bezier(.2,.7,.2,1)' });
    g.onfinish = g.oncancel = () => { if (e.__glide === g) e.__glide = null; };
  }
  function letGo(e){
    clearTimeout(e.__t); if (!e.style.minHeight) return;
    if (auto()){ e.__t = setTimeout(() => letGo(e), 500); return; }
    const a = boxH(e); e.style.minHeight = ''; const b = boxH(e); e.__h = b; if (e.offsetParent) glide(e, a, b);
  }
  const ro = window.ResizeObserver && new ResizeObserver(list => { for (const r of list){
    const e = r.target, w = r.contentRect.width, h = r.contentRect.height, h0 = e.__h, w0 = e.__w; if (e.__glide) continue;
    e.__w = w; if (h0 === undefined || Math.abs(w - w0) > 1 || !h || !h0){ e.__h = h; if (e.style.minHeight && w0 !== undefined && Math.abs(w - w0) > 1) e.style.minHeight = ''; continue; }   // (first look, a panel that opens or folds, or a new width: just take note of it)
    if (h < h0 - 1){ e.style.minHeight = (getComputedStyle(e).boxSizing === 'border-box' ? h0 + r.borderBoxSize[0].blockSize - h : h0) + 'px'; clearTimeout(e.__t); e.__t = setTimeout(() => letGo(e), HOLD); }
    else if (h > h0 + 1){ e.__h = h; if (e.style.minHeight){ e.style.minHeight = ''; clearTimeout(e.__t); } glide(e, h0, h); }
  } });
  const scan = () => {
    side.querySelectorAll('[id]').forEach(e => { if (!/^(SELECT|INPUT|TEXTAREA|CANVAS|SVG|OPTION)$/i.test(e.tagName)) quiet(e); });
    if (ro) side.querySelectorAll('.note,.chip').forEach(e => { if (!notes.has(e)){ notes.add(e); ro.observe(e); } });
  };
  scan(); if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); setTimeout(scan, 1500);
  // the run is over: whatever was held glides back
  let was = auto(); new MutationObserver(() => { const a = auto(); if (was && !a) notes.forEach(e => { clearTimeout(e.__t); e.__t = setTimeout(() => letGo(e), 700); }); was = a; }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
