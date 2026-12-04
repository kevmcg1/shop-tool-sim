/* Optical comparator (profile projector): a lit glass screen shows the part magnified 10x, 20x or 50x. The crosshair stays put; the stage (X and Y) and
   the focus head (Z) move, and the DRO reads where the crosshair is on the part. The protractor ring turns the crosshair for angles.
   Contour light = the shadow outline (edges). Surface light = the top faces, so heights can be found by focusing on each face.
   A part is { name, faces:[{pts,z}], holes:[{pts,z}] } in inches; window.__setCamPart(json) turns a CAM part into one. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id), D2R = Math.PI / 180, SCREEN_IN = 12;   // the glass is 12 inches across
  const circle = (cx, cy, r, n) => { n = n || 72; const p = []; for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

  /* ---------- the parts ---------- */
  const PARTS = {
    bracket: { name: 'Bracket plate', note: '3.000 × 2.000 in plate, 0.250 thick, one corner cut at 45°, four Ø0.250 holes, a Ø0.875 bore through a 0.500-high boss.', faces: [
        { z: .25, pts: [[0, 0], [3, 0], [3, 1.625], [2.625, 2], [0, 2]] }, { z: .5, pts: circle(1.5, 1, .75) }],
      holes: [{ z: .25, pts: circle(.5, .5, .125, 36) }, { z: .25, pts: circle(2.5, .5, .125, 36) }, { z: .25, pts: circle(.5, 1.5, .125, 36) }, { z: .25, pts: circle(2.4, 1.4, .125, 36) }, { z: .25, pts: circle(1.5, 1, .4375) }, { z: .5, pts: circle(1.5, 1, .4375) }] },
    pin: { name: 'Stepped pin (side view)', note: '4.000 in long: Ø0.500 end, Ø0.750 body 1.500 long, Ø0.500 end with a 0.050 chamfer.', faces: [
        { z: .375, pts: [[0, -.25], [1, -.25], [1, -.375], [2.5, -.375], [2.5, -.25], [3.95, -.25], [4, -.2], [4, .2], [3.95, .25], [2.5, .25], [2.5, .375], [1, .375], [1, .25], [0, .25]] }], holes: [] },
    flange: { name: 'Flange with bolt circle', note: 'Ø2.500 flange, Ø0.750 bore, six Ø0.250 holes on a 2.000 bolt circle, 60° apart.', faces: [
        { z: .3, pts: circle(0, 0, 1.25, 120) }, { z: .55, pts: circle(0, 0, .6, 72) }],
      holes: [{ z: .3, pts: circle(0, 0, .375) }, { z: .55, pts: circle(0, 0, .375) }].concat([0, 1, 2, 3, 4, 5].map(i => ({ z: .3, pts: circle(Math.cos(i * 60 * D2R), Math.sin(i * 60 * D2R), .125, 36) }))) }
  };
  const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.faces.forEach(f => f.pts.forEach(q => { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); })); return { x0: a, y0: b, x1: c, y1: d }; };

  /* ---------- state ---------- */
  const S = { mag: 10, light: 'contour', x: 0, y: 0, z: 1, a: 0, o: { x: 0, y: 0, z: 0, a: 0 }, mm: false, key: 'bracket', mark: null, onEdge: false, focus: 0, zUnder: null, pts: [], circle: null, msg: '' };
  let part = PARTS.bracket;
  const cv = $('scr'), cx = cv.getContext('2d');
  let W = 600;
  const ppi = () => W / SCREEN_IN * S.mag;
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* ---------- geometry helpers (all in inches) ---------- */
  function inside(pts, x, y){ let c = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const a = pts[i], b = pts[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  function segDist(pts, x, y){ let m = 1e9; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++){ const a = pts[j], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let t = l ? ((x - a[0]) * dx + (y - a[1]) * dy) / l : 0; t = lim(t, 0, 1); m = Math.min(m, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); } return m; }

  /* ---------- drawing ---------- */
  const blurPx = z => Math.max(0, Math.abs(z - S.z) * S.mag * 6 - .6) * (W / 900);
  function poly(pts, fill, blur, stroke){
    cx.filter = blur > .35 ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
    cx.beginPath();
    const k = ppi(), c = W / 2;
    pts.forEach((p, i) => { const X = c + (p[0] - S.x) * k, Y = c - (p[1] - S.y) * k; i ? cx.lineTo(X, Y) : cx.moveTo(X, Y); });
    cx.closePath(); cx.fillStyle = fill; cx.fill();
    if (stroke){ cx.strokeStyle = stroke; cx.lineWidth = 1.2 * (W / 900); cx.stroke(); }
    cx.filter = 'none';
  }
  const shade = z => { const s = Math.round(78 + 150 * lim(z / .8, 0, 1)); return 'rgb(' + s + ',' + Math.round(s * 1.02) + ',' + Math.round(s * 1.06) + ')'; };
  function draw(){
    const c = W / 2, R = W / 2;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, W);
    cx.save(); cx.beginPath(); cx.arc(c, c, R, 0, 7); cx.clip();
    const bg = S.light === 'contour' ? '#d9f1c9' : S.light === 'both' ? '#8ea887' : '#05070a';
    cx.fillStyle = bg; cx.fillRect(0, 0, W, W);
    const faces = part.faces.slice().sort((a, b) => a.z - b.z);
    faces.forEach(f => {
      const fill = S.light === 'contour' ? '#06080a' : shade(f.z);
      poly(f.pts, fill, blurPx(f.z), S.light === 'contour' ? null : 'rgba(255,255,255,.35)');
      part.holes.filter(h => h.z === f.z).forEach(h => poly(h.pts, S.light === 'contour' ? bg : S.light === 'both' ? bg : '#030405', blurPx(h.z), S.light === 'contour' ? null : 'rgba(255,255,255,.18)'));
    });
    // a soft lamp glow on the glass
    const g = cx.createRadialGradient(c, c, R * .2, c, c, R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,.45)'); cx.fillStyle = g; cx.fillRect(0, 0, W, W);
    // the fitted circle and the points taken, drawn on the glass
    { const k = ppi(), cc = W / 2; cx.lineWidth = 1.6 * W / 900; cx.strokeStyle = '#ffcf6b'; cx.fillStyle = '#ffcf6b';
      S.pts.forEach(p => { const X = cc + (p.x - S.x) * k, Y = cc - (p.y - S.y) * k; cx.beginPath(); cx.moveTo(X - 7, Y); cx.lineTo(X + 7, Y); cx.moveTo(X, Y - 7); cx.lineTo(X, Y + 7); cx.stroke(); });
      if (S.circle){ cx.setLineDash([8, 6]); cx.beginPath(); cx.arc(cc + (S.circle.cx - S.x) * k, cc - (S.circle.cy - S.y) * k, S.circle.d / 2 * k, 0, 7); cx.stroke(); cx.setLineDash([]); cx.beginPath(); cx.arc(cc + (S.circle.cx - S.x) * k, cc - (S.circle.cy - S.y) * k, 4, 0, 7); cx.fill(); } }
    // the protractor ring turns with the angle; the index at the top stays
    cx.save(); cx.translate(c, c); cx.rotate(-(S.a) * D2R);
    const rr = R * .955; cx.fillStyle = 'rgba(8,11,16,.72)'; cx.beginPath(); cx.arc(0, 0, R, 0, 7); cx.arc(0, 0, rr - 40 * W / 900, 0, 7, true); cx.fill('evenodd');   // (a dark band, so the ring reads on a light or a dark screen)
    cx.strokeStyle = 'rgba(228,235,248,.92)'; cx.fillStyle = 'rgba(228,235,248,.95)'; cx.lineWidth = 1; cx.font = (11 * W / 900) + 'px Inter,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.beginPath(); cx.arc(0, 0, rr, 0, 7); cx.stroke();
    for (let d = 0; d < 360; d++){ const a = (d - 90) * D2R, l = d % 10 === 0 ? 16 : d % 5 === 0 ? 11 : 6, s = W / 900; cx.beginPath(); cx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); cx.lineTo(Math.cos(a) * (rr - l * s), Math.sin(a) * (rr - l * s)); cx.stroke(); if (d % 30 === 0){ const t = rr - 30 * s; cx.save(); cx.translate(Math.cos(a) * t, Math.sin(a) * t); cx.rotate(a + Math.PI / 2); cx.fillText(String(d), 0, 0); cx.restore(); } }
    // the crosshair, turned with the ring
    cx.strokeStyle = S.light === 'contour' ? 'rgba(210,40,40,.9)' : 'rgba(255,90,90,.95)'; cx.lineWidth = 1.4 * W / 900;
    cx.beginPath(); cx.moveTo(-rr + 40 * W / 900, 0); cx.lineTo(rr - 40 * W / 900, 0); cx.moveTo(0, -rr + 40 * W / 900); cx.lineTo(0, rr - 40 * W / 900); cx.stroke();
    cx.restore();
    // the fixed index
    cx.fillStyle = '#e6c200'; cx.beginPath(); cx.moveTo(c, c - R * .955 + 2); cx.lineTo(c - 7 * W / 900, c - R * .955 - 12 * W / 900); cx.lineTo(c + 7 * W / 900, c - R * .955 - 12 * W / 900); cx.closePath(); cx.fill();
    cx.restore();
  }

  /* ---------- measuring what is under the crosshair ---------- */
  function probe(){
    let best = 1e9, bz = null;
    part.faces.forEach(f => { const d = segDist(f.pts, S.x, S.y); if (d < best){ best = d; bz = f.z; } });
    part.holes.forEach(h => { const d = segDist(h.pts, S.x, S.y); if (d < best){ best = d; bz = h.z; } });
    S.onEdge = best * ppi() < 1.8 * (W / 900);
    let zu = null;
    for (const f of part.faces.slice().sort((a, b) => b.z - a.z)){ if (inside(f.pts, S.x, S.y) && !part.holes.some(h => h.z === f.z && inside(h.pts, S.x, S.y))){ zu = f.z; break; } }
    S.zUnder = best * ppi() < 40 * (W / 900) ? bz : zu;
    S.focus = S.zUnder == null ? 0 : Math.exp(-Math.pow(Math.abs(S.zUnder - S.z) * S.mag * 6 / 3, 2));
  }
  const f1 = (v, mm) => (mm ? (v * 25.4).toFixed(3) : v.toFixed(4)).replace('-0.0000', '0.0000').replace('-0.000', '0.000');
  const dms = a => { const s = a < 0 ? '−' : '', t = Math.round(Math.abs(a) * 60); return s + Math.floor(t / 60) + '° ' + String(t % 60).padStart(2, '0') + '′'; };
  function ui(){
    $('dX').textContent = f1(S.x - S.o.x, S.mm); $('dY').textContent = f1(S.y - S.o.y, S.mm); $('dZ').textContent = f1(S.z - S.o.z, S.mm); $('dA').textContent = dms(S.a - S.o.a);
    if (S.mark){ $('dDX').textContent = f1(S.x - S.mark.x, S.mm); $('dDY').textContent = f1(S.y - S.mark.y, S.mm); } else { $('dDX').textContent = '—'; $('dDY').textContent = '—'; }
    $('edgeLamp').classList.toggle('on', S.onEdge); $('fFill').style.width = (S.focus * 100).toFixed(0) + '%'; $('fPct').textContent = S.zUnder == null ? '—' : (S.focus * 100).toFixed(0) + '%';
    $('dCir').textContent = S.circle ? f1(S.circle.d, S.mm) : '—'; $('ctrBtn').disabled = !S.circle;
    $('cirInfo').textContent = S.msg || (S.circle ? 'Center X ' + f1(S.circle.cx - S.o.x, S.mm) + '  Y ' + f1(S.circle.cy - S.o.y, S.mm) : S.pts.length ? 'Point ' + S.pts.length + ' of 3 taken. Move to another spot on the edge.' : '3-point circle: put the crosshair on the edge and press Pt, three times.');
    $('magTag').textContent = S.mag + '×'; $('uBtn').textContent = S.mm ? 'mm' : 'in';
    const fov = SCREEN_IN / S.mag; $('fovNote').textContent = 'The screen shows ' + (S.mm ? (fov * 25.4).toFixed(1) + ' mm' : fov.toFixed(3) + ' in') + ' of the part across. Smallest step on the DRO: ' + (S.mm ? '0.001 mm' : '0.0001 in') + '.';
    $('xR').value = Math.round(S.x * 1000); $('yR').value = Math.round(S.y * 1000); $('zR').value = Math.round(S.z * 1000); $('aR').value = Math.round(S.a * 10);
  }
  let queued = 0;
  function render(){ probe(); ui(); if (queued) return; queued = requestAnimationFrame(() => { queued = 0; draw(); }); }   // (the readouts update at once; only the picture waits for a frame)

  /* ---------- the 3-point circle: three points on an edge give the center and the diameter (some DROs do this) ---------- */
  function circleOf(p){ const [a, b, c] = p, d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-9) return null; const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y, ux = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d, uy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d; return { cx: ux, cy: uy, d: 2 * Math.hypot(a.x - ux, a.y - uy) }; }
  function takePoint(){ if (!S.onEdge){ S.msg = 'Not on an edge: put the crosshair on the edge first (the lamp lights).'; render(); return false; } if (S.pts.length >= 3) S.pts = []; S.pts.push({ x: S.x, y: S.y }); S.circle = S.pts.length === 3 ? circleOf(S.pts) : null; S.msg = ''; render(); return true; }
  function clearPoints(){ S.pts = []; S.circle = null; S.msg = ''; render(); }
  /* ---------- the controls ---------- */
  function set(ax, v){
    if (ax === 'x') S.x = lim(v, -6, 6); else if (ax === 'y') S.y = lim(v, -6, 6); else if (ax === 'z') S.z = lim(v, -1, 3); else if (ax === 'a') S.a = lim(v, -360, 360);
    probe(); render();   // (the edge lamp and the focus are worked out at once, so a tutorial step that moves things sees the new state)
  }
  ['x', 'y', 'z'].forEach(ax => $(ax + 'R').addEventListener('input', e => set(ax, +e.target.value / 1000)));
  $('aR').addEventListener('input', e => set('a', +e.target.value / 10));
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const ax = n.dataset.ax, d = +b.dataset.d; set(ax, S[ax] + (ax === 'a' ? d / 10 : d / 1000)); }));
  document.querySelectorAll('.z[data-z]').forEach(b => b.addEventListener('click', () => { const ax = b.dataset.z; S.o[ax] = S[ax]; probe(); render(); }));
  $('ptBtn').addEventListener('click', takePoint); $('ptClr').addEventListener('click', clearPoints); $('ctrBtn').addEventListener('click', () => { if (S.circle){ set('x', S.circle.cx); set('y', S.circle.cy); } });
  $('mark').addEventListener('click', () => { S.mark = S.mark ? null : { x: S.x, y: S.y }; $('mark').textContent = S.mark ? 'Clear' : 'Mark'; render(); });
  $('lensSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.mag = +b.dataset.m; [...$('lensSeg').children].forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('lightSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.light = b.dataset.l; [...$('lightSeg').children].forEach(x => x.classList.toggle('on', x === b)); render(); });
  const toggleUnits = () => { S.mm = !S.mm; render(); };
  $('uBtn').addEventListener('click', toggleUnits); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleUnits(); } });
  // drag the screen to move the stage (the image follows the hand), scroll to focus; Shift = fine
  let drag = null;
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', e => { if (!drag) return; const k = (W / cv.clientWidth) / ppi() * (e.shiftKey ? .1 : 1); S.x -= (e.clientX - drag.x) * k; S.y += (e.clientY - drag.y) * k; drag.x = e.clientX; drag.y = e.clientY; render(); });
  cv.addEventListener('pointerup', () => { drag = null; }); cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); set('z', S.z - Math.sign(e.deltaY) * (e.shiftKey ? .0002 : .002)); }, { passive: false });

  /* ---------- parts ---------- */
  function home(){ const b = bbox(part); S.x = +((b.x0 + b.x1) / 2).toFixed(3); S.y = +((b.y0 + b.y1) / 2).toFixed(3); const top = Math.max.apply(null, part.faces.map(f => f.z)); S.z = +top.toFixed(3); S.o = { x: 0, y: 0, z: 0, a: 0 }; S.a = 0; S.mark = null; $('mark').textContent = 'Mark'; }
  function usePart(key){ S.key = key; part = PARTS[key]; $('partNote').textContent = part.note || ''; home(); probe(); render(); }
  $('partSel').addEventListener('change', e => usePart(e.target.value));
  // a CAM part: {name, units:'in'|'mm', outline:[[x,y]..], holes:[{x,y,d}], pockets:[{pts,depth}], thickness}
  window.__setCamPart = function(j){
    try {
      const k = j.units === 'mm' ? 1 / 25.4 : 1, T = (j.thickness || 0.5) * k, conv = pts => pts.map(p => [p[0] * k, p[1] * k]);
      const faces = [{ z: T, pts: conv(j.outline) }], holes = [];
      (j.pockets || []).forEach(p => { faces.push({ z: Math.max(.02, T - (p.depth || .1) * k), pts: conv(p.pts) }); });
      (j.holes || []).forEach(h => { const r = h.d * k / 2, pts = circle(h.x * k, h.y * k, r, 48); faces.forEach(f => { if (inside(f.pts, h.x * k, h.y * k)) holes.push({ z: f.z, pts }); }); });
      PARTS.cam = { name: j.name || 'Current CAM part', note: (j.name || 'Your CAM part') + ': ' + faces.length + ' face' + (faces.length === 1 ? '' : 's') + ', ' + (j.holes || []).length + ' hole' + ((j.holes || []).length === 1 ? '' : 's') + ', from the CAM tab.', faces, holes };
      let o = $('partSel').querySelector('option[value=cam]'); if (!o){ o = document.createElement('option'); o.value = 'cam'; $('partSel').appendChild(o); }
      o.textContent = 'Current CAM part: ' + PARTS.cam.name; $('partSel').value = 'cam'; usePart('cam'); return true;
    } catch (e) { return false; }
  };
  window.__partInfo = () => ({ type: S.key, mats: [] });
  window.__cmp = { S, PARTS, set, usePart, draw, probe, takePoint, clearPoints, get part(){ return part; } };

  /* ---------- size and start ---------- */
  function size(){ const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(200, Math.round(cv.clientWidth * dpr)); if (w !== W || cv.width !== w){ W = w; cv.width = w; cv.height = w; } render(); }
  new ResizeObserver(size).observe($('glass')); window.addEventListener('resize', size);
  usePart('bracket'); size();
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
