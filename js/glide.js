// The tri mic, the optical comparator and the dial indicator used to jump to every new value. This lets the picture glide there instead,
// while the tool's own state (readouts, tutorial checks, tests) changes at once, as before.
//
//   const glide = window.__glide(S, { x: 'lin', bz: 'deg', mag: 'log' }, { skip: () => dragging });
//   glide(moving => { ...draw from S; S holds the in-between values while this runs... });   // once a frame
window.__glide = function(S, keys, opt){
  opt = opt || {};
  const shown = {}, real = {}, names = Object.keys(keys);
  const still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  let last = performance.now(), was = false, ready = false;
  return function(draw){
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!ready){ names.forEach(n => shown[n] = S[n]); ready = true; }
    const k = 1 - Math.exp(-dt * (opt.rate || 14)), jump = still.matches || (opt.skip && opt.skip());
    let moving = false;
    names.forEach(n => {
      const mode = keys[n], to = S[n];
      if (jump){ shown[n] = to; return; }
      if (mode === 'log'){ const d = Math.log(to / shown[n]); if (Math.abs(d) < .003) shown[n] = to; else { shown[n] *= Math.exp(d * k); moving = true; } }
      else { let d = to - shown[n]; if (mode === 'deg') d = ((d % 360) + 540) % 360 - 180; if (Math.abs(d) < (mode === 'deg' ? .05 : 3e-5)) shown[n] = to; else { shown[n] += d * k; moving = true; } }
    });
    if (!moving && !was) return draw(false);
    was = moving;
    names.forEach(n => { real[n] = S[n]; S[n] = shown[n]; });
    try { draw(true); } finally { names.forEach(n => S[n] = real[n]); }
  };
};
// a switch that changes what is on show (type, graduation, lens, light, a view button, a frame size, Go) fades the new picture in
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('.seg button, #examBtn, #exitExam, #flatMaxBtn, #flatBtn, #goBtn, #faceBtn, #realBtn, [aria-label="Frame size"] button, [aria-label$="measured face"]');
  if (!b || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  document.querySelectorAll('canvas').forEach(c => { if (c.clientWidth > 200 && c.animate) c.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 280, easing: 'ease-out' }); });
}, true);
