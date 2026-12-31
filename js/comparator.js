/* Optical comparator (profile projector): a lit glass screen shows the part magnified 10x, 20x, 50x or 100x. The crosshair stays put; the platform moves (X across,
   Z up and down, Y forward and back to focus; in the code S.y is that height and S.z the focus travel), and the DRO reads where the crosshair is on the part. The protractor ring turns the crosshair for angles.
   Contour light = the shadow outline (edges). Surface light = the top faces, so heights can be found by focusing on each face.
   A part is { name, faces:[{pts,z}], holes:[{pts,z}] } in inches; window.__setCamPart(json) turns a CAM part into one. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id), D2R = Math.PI / 180, SCREEN_IN = 14;   // the glass is 14 inches across
  const slotP = (x1, x2, y, r) => { const p = []; for (let i = 0; i <= 18; i++){ const a = -Math.PI / 2 + i / 18 * Math.PI; p.push([x2 + r * Math.cos(a), y + r * Math.sin(a)]); } for (let i = 0; i <= 18; i++){ const a = Math.PI / 2 + i / 18 * Math.PI; p.push([x1 + r * Math.cos(a), y + r * Math.sin(a)]); } return p; };
  const hexP = (cx, cy, af) => { const R = af / Math.sqrt(3), p = []; for (let i = 0; i < 6; i++){ const a = (i * 60 + 30) * Math.PI / 180; p.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); } return p; };
  const gearP = (n, rt, rr) => { const p = []; for (let i = 0; i < n; i++){ const c = i * 360 / n, q = (a, r) => p.push([r * Math.cos((c + a) * Math.PI / 180), r * Math.sin((c + a) * Math.PI / 180)]); q(-15, rr); q(-9, rr); q(-5, rt); q(5, rt); q(9, rr); } return p; };
  const keyP = () => { const r = .5, hw = .125, a1 = Math.atan2(Math.sqrt(r * r - hw * hw), hw), a2 = Math.PI - a1 - 2 * Math.PI, p = []; for (let i = 0; i <= 90; i++){ const a = a1 + (a2 - a1) * i / 90; p.push([r * Math.cos(a), r * Math.sin(a)]); } p.push([-hw, .375], [hw, .375]); return p; };
  const camP = () => { const p = []; for (let i = 0; i < 90; i++){ const a = i / 90 * Math.PI * 2; p.push([(.6 + .4 * Math.pow(Math.sin(a / 2), 2)) * Math.cos(a), (.6 + .4 * Math.pow(Math.sin(a / 2), 2)) * Math.sin(a)]); } return p; };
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
,
    washer: { name: 'Shim washer', note: 'Ø1.250 outside, Ø0.500 bore, 0.100 thick. A plain ring: measure both diameters.', faces: [{ z: .1, pts: circle(0, 0, .625, 96) }], holes: [{ z: .1, pts: circle(0, 0, .25, 72) }] },
    slot: { name: 'Slotted plate', note: '2.500 × 1.250 in plate, 0.200 thick, one 1.500-long slot 0.375 wide (centers 1.000 apart), two Ø0.250 holes.', faces: [{ z: .2, pts: [[0, 0], [2.5, 0], [2.5, 1.25], [0, 1.25]] }],
      holes: [{ z: .2, pts: slotP(.75, 1.75, .625, .1875) }, { z: .2, pts: circle(.3, .3, .125, 36) }, { z: .2, pts: circle(2.2, .95, .125, 36) }] },
    hex: { name: 'Hex nut', note: '1.000 across the flats (1.1547 across the corners), Ø0.500 bore, 0.400 thick.', faces: [{ z: .4, pts: hexP(0, 0, 1) }], holes: [{ z: .4, pts: circle(0, 0, .25, 72) }] },
    gear: { name: 'Spur gear blank, 12 teeth', note: '12 teeth, Ø1.500 over the tips, Ø1.300 at the roots, Ø0.500 bore. Teeth are 30° apart.', faces: [{ z: .3, pts: gearP(12, .75, .65) }], holes: [{ z: .3, pts: circle(0, 0, .25, 72) }] },
    dovetail: { name: 'Dovetail slide', note: '60° dovetail, 2.500 wide at the base and 0.500 high. The sloping sides lean 60° from the base.', faces: [{ z: .3, pts: [[0, 0], [2.5, 0], [2.2113, .5], [.2887, .5]] }], holes: [] },
    eccam: { name: 'Eccentric cam', note: 'Radius grows from 0.600 to 1.000 over half a turn, Ø0.375 bore at the center.', faces: [{ z: .3, pts: camP() }], holes: [{ z: .3, pts: circle(0, 0, .1875, 60) }] },
    step: { name: 'Stepped block', note: '3.000 × 1.500 base 0.200 high with a 1.000 × 1.500 pad 0.450 high, a Ø0.500 hole in the base and a Ø0.3125 hole in the pad.', faces: [{ z: .2, pts: [[0, 0], [3, 0], [3, 1.5], [0, 1.5]] }, { z: .45, pts: [[2, 0], [3, 0], [3, 1.5], [2, 1.5]] }],
      holes: [{ z: .2, pts: circle(.9, .75, .25, 72) }, { z: .45, pts: circle(2.5, .75, .15625, 48) }] },
    lbrk: { name: 'L-bracket (end view)', note: 'An L: 3.000 wide, 2.500 tall, both legs 0.500 thick. The inside corner is square: check it with the angle.', faces: [{ z: .3, pts: [[0, 0], [3, 0], [3, .5], [.5, .5], [.5, 2.5], [0, 2.5]] }], holes: [] },
    gusset: { name: '30-60-90 gusset', note: 'A right triangle, 3.000 along the base and 1.732 high: the angles are 30°, 60° and 90°. A Ø0.375 hole sits near the right angle. Measure all three angles.', faces: [{ z: .25, pts: [[0, 0], [3, 0], [0, 1.732]] }], holes: [{ z: .25, pts: circle(.55, .5, .1875, 48) }] },
    vee: { name: 'V-block profile', note: 'A block 2.500 wide and 2.000 tall with a 90° vee on top: the vee is 1.000 wide at the top and 0.500 deep, so each side leans 45°.', faces: [{ z: .6, pts: [[0, 0], [2.5, 0], [2.5, 2], [1.75, 2], [1.25, 1.5], [.75, 2], [0, 2]] }], holes: [] },
    keyway: { name: 'Keyway shaft end', note: 'Ø1.000 shaft end with a 0.250-wide keyway cut along the top: the bottom of the slot is 0.375 above the center line (0.125 deep from the top).', faces: [{ z: .5, pts: keyP() }], holes: [] },
    bushing: { name: 'Flanged bushing', note: 'Ø1.500 flange 0.150 thick on a Ø1.000 body 0.600 tall, Ø0.625 bore through both. Measure the three diameters.', faces: [{ z: .15, pts: circle(0, 0, .75, 96) }, { z: .6, pts: circle(0, 0, .5, 96) }], holes: [{ z: .15, pts: circle(0, 0, .3125, 72) }, { z: .6, pts: circle(0, 0, .3125, 72) }] },
    grid: { name: 'Six-hole plate', note: '4.000 × 2.500 plate, 0.250 thick, six Ø0.250 holes in two rows of three: centers 1.250 apart across, 1.000 apart up. Find a hole center with the 3-point circle, then measure the spacing.', faces: [{ z: .25, pts: [[0, 0], [4, 0], [4, 2.5], [0, 2.5]] }], holes: [[.75, .75], [2, .75], [3.25, .75], [.75, 1.75], [2, 1.75], [3.25, 1.75]].map(c => ({ z: .25, pts: circle(c[0], c[1], .125, 36) })) }
  };
  const bbox = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; p.faces.forEach(f => f.pts.forEach(q => { a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); })); return { x0: a, y0: b, x1: c, y1: d }; };

  /* ---------- state ---------- */
  const S = { mag: 10, inv: false, light: 'contour', x: 0, y: 0, z: 1, a: 0, o: { x: 0, y: 0, z: 0, a: 0 }, mm: false, key: 'bracket', mark: null, onEdge: false, focus: 0, zUnder: null, pts: [], circle: null, msg: '' };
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
  function poly(pts, holes, fill, blur, stroke){
    cx.filter = blur > .35 ? 'blur(' + blur.toFixed(1) + 'px)' : 'none';
    cx.beginPath();
    const k = ppi(), c = W / 2;
    [pts].concat(holes).forEach(l => { l.forEach((p, i) => { const X = c + (p[0] - S.x) * k, Y = c - (p[1] - S.y) * k; i ? cx.lineTo(X, Y) : cx.moveTo(X, Y); }); cx.closePath(); });
    cx.fillStyle = fill; cx.fill('evenodd');
    if (stroke){ cx.strokeStyle = stroke; cx.lineWidth = 1.2 * (W / 900); cx.stroke(); }
    cx.filter = 'none';
  }
  const shade = z => { const s = Math.round(78 + 150 * lim(z / .8, 0, 1)); return 'rgb(' + s + ',' + Math.round(s * 1.02) + ',' + Math.round(s * 1.06) + ')'; };
  // a new part: the old picture on the glass breaks into small tiles that drop out one by one (the 3D machine dissolves the same way, below)
  let dis2 = null;
  const hash2 = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  function disOverlay(){
    if (!dis2) return; const p = (performance.now() - dis2.t0) / dis2.ms;
    if (p >= 1){ dis2 = null; return; }
    const N = 28, at = k => Math.round(k * W / N); cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.beginPath(); cx.arc(W / 2, W / 2, W / 2, 0, 7); cx.clip(); cx.beginPath();
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++){ const thr = ((i + j) / (2 * N - 2)) * .6 + hash2(i, j) * .4; if (p < thr) cx.rect(at(i), at(j), at(i + 1) - at(i), at(j + 1) - at(j)); }
    cx.clip(); cx.drawImage(dis2.img, 0, 0);   // (all tiles that are left in one go, not one picture each)
    cx.restore(); flatDirty = true;
  }
  /* the 'Read a radius from a ring' step: the round edge it is about is picked out in blue, and a dashed white ring in the middle shows the spot it has to reach */
  let hintC = null, hintP = null; const hintOn = () => { const h = document.querySelector('.gd-card h4, .gd-card h3'); return !!h && /read a radius from a ring/i.test(h.textContent); };
  function hintCirc(){ if (hintP === part && hintC) return hintC; hintP = part; hintC = null; const fieldR = SCREEN_IN / S.mag / 2, all = [].concat(part.faces || [], part.holes || []).filter(f => f.pts && f.pts.length >= 24), cs = all.map(f => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; f.pts.forEach(p => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }); return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, r: (x1 - x0) / 2, w: x1 - x0, h: y1 - y0 }; }).filter(c => Math.abs(c.w - c.h) < 1e-3 && c.r > 0.02); const fit = cs.filter(c => c.r <= fieldR * .8).sort((a, b) => b.r - a.r)[0] || cs.sort((a, b) => a.r - b.r)[0]; hintC = fit || null; return hintC; }
  let hintPrev = false; setInterval(() => { const on = hintOn(); if (on !== hintPrev){ hintPrev = on; render(); } }, 300);
  let ringP = null, ringW = 0;
  function draw(){ draw0(); disOverlay(); }
  function draw0(){
    const c = W / 2, R = W / 2;
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, W);
    cx.save(); cx.beginPath(); cx.arc(c, c, R, 0, 7); cx.clip();
    const bg = S.light === 'contour' ? '#dcf27c' : S.light === 'both' ? '#93a95a' : '#05070a';
    cx.fillStyle = bg; cx.fillRect(0, 0, W, W);
    // the lamp's glow on the glass: brightest in the middle, falling off to the rim
    if (S.light !== 'surface'){ const g = cx.createRadialGradient(c, c, R * .2, c, c, R); g.addColorStop(0, 'rgba(255,255,226,.16)'); g.addColorStop(.35, 'rgba(255,255,226,0)'); g.addColorStop(1, 'rgba(18,44,0,.55)'); cx.fillStyle = g; cx.fillRect(0, 0, W, W); }
    cx.save(); if (S.inv){ cx.translate(c, c); cx.rotate(Math.PI); cx.translate(-c, -c); }   // (many horizontal projectors show the picture upside down and reversed)
    const faces = part.faces.slice().sort((a, b) => a.z - b.z);
    faces.forEach(f => {
      const fill = S.light === 'contour' ? '#06080a' : shade(f.z);
      poly(f.pts, f.h, fill, blurPx(f.z), S.light === 'contour' ? null : 'rgba(255,255,255,.35)');   // (its holes are left open, so whatever is lower shows through them)
    });
    // the fitted circle and the points taken, drawn on the glass
    { const k = ppi(), cc = W / 2; cx.lineWidth = 1.6 * W / 900; cx.strokeStyle = '#ffcf6b'; cx.fillStyle = '#ffcf6b';
      S.pts.forEach(p => { const X = cc + (p.x - S.x) * k, Y = cc - (p.y - S.y) * k; cx.beginPath(); cx.moveTo(X - 7, Y); cx.lineTo(X + 7, Y); cx.moveTo(X, Y - 7); cx.lineTo(X, Y + 7); cx.stroke(); });
      if (S.circle){ cx.setLineDash([8, 6]); cx.beginPath(); cx.arc(cc + (S.circle.cx - S.x) * k, cc - (S.circle.cy - S.y) * k, S.circle.d / 2 * k, 0, 7); cx.stroke(); cx.setLineDash([]); cx.beginPath(); cx.arc(cc + (S.circle.cx - S.x) * k, cc - (S.circle.cy - S.y) * k, 4, 0, 7); cx.fill(); } }
    if (hintOn()){ const hc = hintCirc(); if (hc){ const k = ppi(), cc = W / 2, X = cc + (hc.cx - S.x) * k, Y = cc - (hc.cy - S.y) * k, pr = hc.r * k, u = W / 900; cx.save(); cx.lineWidth = 3.2 * u; cx.strokeStyle = '#2fb7ff'; cx.shadowColor = '#2fb7ff'; cx.shadowBlur = 12 * u; cx.beginPath(); cx.arc(X, Y, pr, 0, 7); cx.stroke(); cx.shadowBlur = 0; cx.beginPath(); cx.arc(X, Y, 4 * u, 0, 7); cx.fillStyle = '#2fb7ff'; cx.fill();
      cx.setLineDash([10 * u, 8 * u]); cx.lineWidth = 2.4 * u; cx.strokeStyle = '#ffffff'; cx.beginPath(); cx.arc(cc, cc, pr, 0, 7); cx.stroke(); cx.setLineDash([]); cx.beginPath(); cx.moveTo(cc - 10 * u, cc); cx.lineTo(cc + 10 * u, cc); cx.moveTo(cc, cc - 10 * u); cx.lineTo(cc, cc + 10 * u); cx.stroke(); cx.restore(); } }
    cx.restore();
    // the protractor ring turns with the angle; the index at the top stays
    cx.save(); cx.translate(c, c); cx.rotate(-(S.a) * D2R);
    const rr = R * .955; cx.fillStyle = 'rgba(8,11,16,.72)'; cx.beginPath(); cx.arc(0, 0, R, 0, Math.PI * 2); cx.arc(0, 0, rr - 40 * W / 900, Math.PI * 2, 0, true); cx.fill('evenodd');   // (a dark band, so the ring reads on a light or a dark screen)
    cx.strokeStyle = 'rgba(228,235,248,.92)'; cx.fillStyle = 'rgba(228,235,248,.95)'; cx.lineWidth = 1; cx.font = '600 ' + (17 * W / 900) + 'px Inter,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.beginPath(); cx.arc(0, 0, rr, 0, 7); cx.stroke();
    if (ringW !== W){ ringW = W; ringP = new Path2D(); for (let d = 0; d < 360; d++){ const a = (d - 90) * D2R, l = d % 10 === 0 ? 16 : d % 5 === 0 ? 11 : 6, s = W / 900; ringP.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); ringP.lineTo(Math.cos(a) * (rr - l * s), Math.sin(a) * (rr - l * s)); } }
    cx.stroke(ringP);
    for (let d = 0; d < 360; d += 30){ const a = (d - 90) * D2R, s = W / 900; { const t = rr - 28 * s; cx.save(); cx.translate(Math.cos(a) * t, Math.sin(a) * t); cx.rotate(a + Math.PI / 2); cx.fillText(String(d), 0, 0); cx.restore(); } }
    // the radius chart (a reticle cover on the glass): rings .005 apart, a heavier, labeled one every .025, along the right-hand axis. Radii are on the PART: a ring of radius .050 matches a .050 radius edge.
    if (S.chart){ const pp = ppi(), lim = rr - 40 * W / 900, step = .005; cx.lineWidth = Math.max(.6, W / 900 * .8); cx.font = '600 ' + (11 * W / 900) + 'px Inter,sans-serif'; cx.textAlign = 'left'; cx.textBaseline = 'bottom';
      const dense = step * pp < 6 * W / 900; for (let k = 1; k <= 400; k++){ const r = k * step * pp; if (r > lim) break; const major = k % 5 === 0; if (dense && !major) continue; cx.strokeStyle = major ? 'rgba(255,140,30,.85)' : 'rgba(255,140,30,.38)'; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.stroke();
        if (major && r > 14){ cx.fillStyle = 'rgba(255,170,60,.95)'; cx.fillText((k * step).toFixed(3).slice(1), r + 2, -2); } } }
    // the crosshair, turned with the ring
    cx.strokeStyle = S.light === 'contour' ? 'rgba(210,40,40,.9)' : 'rgba(255,90,90,.95)'; cx.lineWidth = 1.4 * W / 900;
    cx.beginPath(); cx.moveTo(-rr + 40 * W / 900, 0); cx.lineTo(rr - 40 * W / 900, 0); cx.moveTo(0, -rr + 40 * W / 900); cx.lineTo(0, rr - 40 * W / 900); cx.stroke();
    cx.restore();
    // the fixed index
    cx.fillStyle = '#e6c200'; cx.beginPath(); cx.moveTo(c, c - R * .955 + 2); cx.lineTo(c - 7 * W / 900, c - R * .955 - 12 * W / 900); cx.lineTo(c + 7 * W / 900, c - R * .955 - 12 * W / 900); cx.closePath(); cx.fill();
    cx.restore();
  }

  /* ================= the machine in 3D (1 scene unit = 1 inch) =================
     A bench-top horizontal projector: the light runs level from the lamp house, past the part standing on the platform, into the lens on the main cabinet; the
     screen above shows the same picture as the flat view (the 2D canvas is its texture). The platform does all three moves. */
  const T = THREE, gl = $('gl');
  const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : { out: (o, p) => { if (p && p.done) p.done(); }, in: () => {} };   // (js/dissolve.js)
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .78;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = window.__orthoCam ? window.__orthoCam(T, 30, 1, .5, 300) : new T.PerspectiveCamera(30, 1, .5, 300);
  const controls = new T.OrbitControls(camera, renderer.domElement); if (camera.__orthoAttach) camera.__orthoAttach(controls);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);   // turn round what is under the pointer, and the cog that picks the mouse buttons (js/pivot.js)
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;   // the wheel glides (js/smooth.js)
  const VIEW = { pos: [40, 27, 48.5], at: [1.8, 11, -1.5] };
  camera.position.set(VIEW.pos[0], VIEW.pos[1], VIEW.pos[2]); controls.target.set(VIEW.at[0], VIEW.at[1], VIEW.at[2]);
  controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 5; controls.maxDistance = 110; controls.maxPolarAngle = Math.PI * .52; controls.update();
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(16, 6, new T.Color(6, 6, 6), [0, 11, 3]); panel(4, 10, new T.Color(3.5, 3.6, 3.8), [-11, 3, 6]); panel(4, 12, new T.Color(2.2, 2.4, 2.8), [11, 2, -4]); panel(10, 2, new T.Color(3, 3, 3), [0, 1, 11]); panel(24, 24, new T.Color(.05, .05, .06), [0, -11.5, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, .55); key.position.set(8, 18, 14); scene.add(key);
  const rim = new T.DirectionalLight(0xbcd4ff, .45); rim.position.set(-12, 8, -10); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .22));
  const std = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r });
  const blue = std(0x5c0a0c, .25, .46), hoodMat = std(0x17191d, .3, .62), plinth = std(0x1b1d22, .3, .66), white = std(0xcfd4dc, .15, .5), dark = std(0x1d222c, .45, .55), steel = std(0xc6cedb, .85, .3), chrome = std(0xeef2f8, .95, .18), black = std(0x15171c, .5, .45);
  const box = (w, h, d, mat, x, y, z, parent) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (parent || scene).add(m); return m; };
  const cyl = (r0, r1, h, mat, x, y, z, parent, seg) => { const m = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 48), mat); m.position.set(x, y, z); (parent || scene).add(m); return m; };
  const zcyl = (r0, r1, h, mat, x, y, z, parent, seg) => { const m = cyl(r0, r1, h, mat, x, y, z, parent, seg); m.rotation.x = Math.PI / 2; return m; };   // (along the light, r0 toward +z)
  const xcyl = (r, h, mat, x, y, z, parent) => { const m = cyl(r, r, h, mat, x, y, z, parent, 32); m.rotation.z = Math.PI / 2; return m; };
  const BASE = 2, AY = 8;                                       // the base's top, and the height of the light's path (it runs along Z; the focus plane is Z = 0)
  const LENS_Z = -2.4, LAMP_Z = 9;
  // (request 50: the round floor disc is gone)    const ground = new T.Mesh(new T.CircleGeometry(30, 72), new T.MeshBasicMaterial({ color: 0x04060a, toneMapped: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.02; scene.add(ground);
  // the long low base
  box(13, BASE, 27, plinth, 0, BASE / 2, -2); box(13.3, .35, 27.3, dark, 0, .18, -2);
  // the main cabinet, with the projection lens on its face
  box(11.4, 9.4, 9.6, blue, 0, BASE + 4.7, -9.2);
  /* ---------- shaping helpers for the machined parts ---------- */
  [blue, hoodMat, plinth].forEach(m => { m.envMapIntensity = .55; });
  const paint = new T.MeshStandardMaterial({ color: 0x5c0a0c, metalness: .25, roughness: .46, envMapIntensity: .55 }), ground2 = std(0xb4bac3, .92, .38), satin = std(0x8b929d, .85, .45), gloss = std(0xe9edf3, 1, .16), rubber = std(0x101215, .15, .82), blackOx = std(0x1c1f25, .7, .42);
  const add = (geo, mat, parent, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (parent || scene).add(m); return m; };
  const turned = (profile, mat, parent, x, y, z, axis) => { const g = new T.LatheGeometry(profile.map(q => new T.Vector2(q[0], q[1])), 72); if (axis === 'z') g.rotateX(Math.PI / 2); else if (axis === 'x') g.rotateZ(-Math.PI / 2); return add(g, mat, parent, x, y, z); };   // (a lathe part: [radius, length along the axis])
  const knurled = (r, len, teeth, mat, parent, x, y, z, axis) => { const s = new T.Shape(); for (let i = 0; i <= teeth * 2; i++){ const a = i / (teeth * 2) * Math.PI * 2, k = i % 2 ? r * .955 : r; i ? s.lineTo(Math.cos(a) * k, Math.sin(a) * k) : s.moveTo(k, 0); } const g = new T.ExtrudeGeometry(s, { depth: len - .03, bevelEnabled: true, bevelSize: .012, bevelOffset: -.012, bevelThickness: .015, bevelSegments: 1 }); g.translate(0, 0, -(len - .03) / 2); if (axis === 'x') g.rotateY(Math.PI / 2); else if (axis === 'y') g.rotateX(Math.PI / 2); return add(g, mat, parent, x, y, z); };
  const block3 = (w, h, d, r, mat, parent, x, y, z) => { const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.moveTo(-a, -h / 2); s.lineTo(a, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -b); s.lineTo(w / 2, b); s.quadraticCurveTo(w / 2, h / 2, a, h / 2); s.lineTo(-a, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, b); s.lineTo(-w / 2, -b); s.quadraticCurveTo(-w / 2, -h / 2, -a, -h / 2); const bv = Math.min(r, d / 4, .05), g = new T.ExtrudeGeometry(s, { depth: d - 2 * bv, bevelEnabled: true, bevelSize: bv, bevelOffset: -bv, bevelThickness: bv, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -(d - 2 * bv) / 2); return add(g, mat, parent, x, y, z); };
  const socketScrew = (r, parent, x, y, z, axis) => { const g = new T.Group(); g.position.set(x, y, z); if (axis === 'y') g.rotation.x = -Math.PI / 2; else if (axis === 'x') g.rotation.y = Math.PI / 2; (parent || scene).add(g); zcyl(r, r, r * .7, blackOx, 0, 0, r * .2, g, 24); zcyl(r * .5, r * .5, .01, rubber, 0, 0, r * .56, g, 6); };
  // the projection lens: a bolted flange, a stepped barrel with a knurled ring, a chamfered bezel and coated glass set back inside it
  turned([[0, 0], [1.62, 0], [1.62, .14], [1.55, .2], [1.3, .2], [1.3, .34], [1.18, .34], [1.18, .72], [1.1, .78], [0, .78]], satin, scene, 0, AY, -4.42, 'z');
  for (let i = 0; i < 6; i++){ const a = i / 6 * Math.PI * 2 + .26; socketScrew(.085, scene, Math.cos(a) * 1.43, AY + Math.sin(a) * 1.43, -4.22, 'z'); }
  knurled(1.1, .42, 96, blackOx, scene, 0, AY, -3.43);
  turned([[0, 0], [1.0, 0], [1.0, .3], [.96, .34], [.96, .4], [1.0, .44], [1.0, .52], [0, .52]], blackOx, scene, 0, AY, -3.22, 'z');
  turned([[.8, 0], [1.02, 0], [1.02, .09], [.93, .17], [.84, .17], [.8, .12], [.76, -.18], [.72, -.18], [.72, 0]], gloss, scene, 0, AY, -2.72, 'z');
  turned([[.76, -.2], [.74, .1]], rubber, scene, 0, AY, -2.72, 'z');
  const glassFront = new T.Mesh(new T.SphereGeometry(1.5, 48, 12, 0, Math.PI * 2, 0, Math.asin(.74 / 1.5)), new T.MeshPhysicalMaterial({ color: 0x0b1330, metalness: .6, roughness: .06, clearcoat: 1, clearcoatRoughness: .05 })); glassFront.rotation.x = Math.PI / 2; glassFront.position.set(0, AY, -2.74 - 1.5 * Math.cos(Math.asin(.74 / 1.5))); scene.add(glassFront);
  // the screen head: a dark hood round the protractor screen, its side plates sloping forward at the top to shade the glass
  const SCR_R = 5.4, SCR_Y = 18.4, SCR_Z = -5.4;
  const hood = new T.Group(); hood.position.set(0, SCR_Y, SCR_Z); scene.add(hood);
  box(12.6, 12.4, 7.2, hoodMat, 0, -.2, -3.9, hood);
  const visor = (() => { const s = new T.Shape(); [[-.5, -6.4], [.7, -6.4], [.9, -4.6], [2.5, 4.9], [2.5, 6.45], [-.5, 6.45]].forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); const g = new T.ExtrudeGeometry(s, { depth: .36, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelOffset: -.05, bevelSegments: 2 }); g.translate(0, 0, -.18); g.rotateY(-Math.PI / 2); return g; })();
  [-1, 1].forEach(s => { const m = new T.Mesh(visor, hoodMat); m.position.x = s * 6.1; hood.add(m); box(.5, .3, 6.6, blue, s * 6.12, -5.2, -4.1, hood); });
  box(12.65, .42, 3.1, hoodMat, 0, 6.24, .98, hood);
  box(12.4, 12.2, .2, std(0x111317, .3, .6), 0, -.2, -.22, hood);
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#f1f3f6'; g.textBaseline = 'middle'; g.font = 'italic 800 104px Inter,sans-serif'; g.fillText('SHOP TOOL SIM', 12, 92, 1000); g.fillStyle = '#b9bfc9'; g.font = '600 52px Inter,sans-serif'; g.fillText('OPTICAL COMPARATOR  ·  14 in', 16, 190, 1000);
    const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; const m = new T.Mesh(new T.PlaneGeometry(6.8, 1.7), new T.MeshBasicMaterial({ map: tx, transparent: true, toneMapped: false })); m.position.set(6.315, 1.6, -3.9); m.rotation.y = Math.PI / 2; hood.add(m); }
  // the digital readout (DRO) on its arm: a modern benchtop touchscreen readout (slim black glass slab with rounded corners, a color LCD with one big colored row per
  // axis and soft keys along the bottom, a power button, a swivel hub on the back and a cable down to the arm). It shows the same numbers as the readout beside the screen.
  const droCv = document.createElement('canvas'); droCv.width = 1600; droCv.height = 960; const droTex = new T.CanvasTexture(droCv); droTex.encoding = T.sRGBEncoding; droTex.anisotropy = 8; let droKey = '', droFace = null, droFlash = -1;
  // the buttons drawn on the DRO glass (canvas pixels, 1600 x 960): a click on them in the 3D view presses them
  const DRO_BTNS = (() => { const sx = 48, sy = 44, sw = 1504, sh = 780, RY = sy + 92, RH = 142, kw = (sw - 60 - 4 * 18) / 5, a = [];
    a.push({ n: 'in', x: 1350, y: sy + 14, w: 76, h: 48 }, { n: 'mm', x: 1440, y: sy + 14, w: 76, h: 48 });
    ['x', 'z', 'y', 'a'].forEach((k, i) => a.push({ n: 'zero', k, x: sx + sw - 172, y: RY + i * RH + 36, w: 132, h: 70 }));
    ['units', 'datum', 'point', 'circle', 'clear'].forEach((n, i) => a.push({ n, x: sx + 30 + i * (kw + 18), y: sy + sh - 84, w: kw, h: 62 }));
    return a; })();
  { const armM = std(0x2a2d33, .5, .5); xcyl(.28, 6.9, armM, 9.1, 9.9, -6.4); cyl(.42, .42, .4, armM, 12.55, 9.9, -6.4);   // the arm reaches out to the side, then turns toward the user
    { const fw = new T.Mesh(new T.CylinderGeometry(.28, .28, 2.6, 24), armM); fw.rotation.x = Math.PI / 2; fw.position.set(12.55, 9.9, -5.1); scene.add(fw); }
    cyl(.28, .28, 2.3, armM, 12.55, 11, -3.8); cyl(.42, .42, .4, armM, 12.55, 9.9, -3.8);
    const mon = new T.Group(); mon.position.set(12.75, 14, -3.5); mon.rotation.y = 0; scene.add(mon);
    const W = 7.8, H = 4.7, R = .3, D = .5;
    const rr = new T.Shape(); { const x0 = -W / 2, x1 = W / 2, y0 = -H / 2, y1 = H / 2; rr.moveTo(x0 + R, y0); rr.lineTo(x1 - R, y0); rr.quadraticCurveTo(x1, y0, x1, y0 + R); rr.lineTo(x1, y1 - R); rr.quadraticCurveTo(x1, y1, x1 - R, y1); rr.lineTo(x0 + R, y1); rr.quadraticCurveTo(x0, y1, x0, y1 - R); rr.lineTo(x0, y0 + R); rr.quadraticCurveTo(x0, y0, x0 + R, y0); }
    const pn = new T.Group(); pn.rotation.x = -.17; mon.add(pn);                       // the slab leans back a little so the face looks up at you; its front is z = 0 on this group
    const slabG = new T.ExtrudeGeometry(rr, { depth: D - .06, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 3, curveSegments: 10 }); slabG.translate(0, 0, -D + .03);
    const slab = new T.Mesh(slabG, std(0x16181d, .45, .42)); pn.add(slab);
    const glassG = new T.ShapeGeometry(rr, 10); { const p = glassG.attributes.position, uv = glassG.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + W / 2) / W, (p.getY(i) + H / 2) / H); uv.needsUpdate = true; }
    const face = new T.Mesh(glassG, new T.MeshBasicMaterial({ map: droTex, toneMapped: false })); face.position.z = .035; pn.add(face); droFace = face;       // the whole front, bezel and screen, is one picture that droDraw repaints
    { const c = document.createElement('canvas'); c.width = 256; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(.42, 'rgba(255,255,255,.03)'); gr.addColorStop(.43, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      const sh = new T.Mesh(new T.PlaneGeometry(W - .5, H - .5), new T.MeshBasicMaterial({ map: (() => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })(), transparent: true, depthWrite: false, toneMapped: false })); sh.position.z = .05; pn.add(sh); }   // a soft diagonal reflection across the glass
    const steelM = std(0xa3aab5, .95, .3), dk = std(0x0b0c0f, .4, .5);
    box(2.2, .78, .5, std(0x23262d, .6, .4), 0, -H / 2 + .6, -D - .25, pn);                  // the swivel hub on the back
    xcyl(.22, 1.5, steelM, 0, -H / 2 + .6, -D - .6, pn);
    cyl(.3, .3, 1.5, steelM, 0, -H / 2 - .55, -D - .35, mon);                                  // the neck down to the arm
    { const pts = [new T.Vector3(.9, -1.5, -.95), new T.Vector3(1.5, -2.6, -1.3), new T.Vector3(.9, -3.7, -1.1), new T.Vector3(-.15, -3.2, -.3)]; mon.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, .07, 10, false), dk)); }
    const led = new T.Mesh(new T.CircleGeometry(.05, 16), new T.MeshBasicMaterial({ color: 0x59ff8a, toneMapped: false })); led.position.set(W / 2 - .52, -H / 2 + .3, .06); pn.add(led);
    mon.userData.dro = true; }



  let droT = 0, droWait = false;
  function droDraw(now){
    { const t = performance.now(); if (!now && t - droT < 15){ droWait = true; return; } droWait = false; }
    const rows = [['X', f1(S.x - S.o.x, S.mm), '#ff8a78', S.mm ? 'mm' : 'in'], ['Y', f1(S.z - S.o.z, S.mm), '#7de39e', S.mm ? 'mm' : 'in'], ['Z', f1(S.y - S.o.y, S.mm), '#6db6ff', S.mm ? 'mm' : 'in'], ['\u2220', dms(S.a - S.o.a), '#c9a4ff', '']], k = rows.map(r => r[1]).join('|') + S.mm + '|' + droFlash; if (k === droKey) return; droKey = k; droT = performance.now();
    const g = droCv.getContext('2d'), CW = 1600, CH = 960, rect = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#07080b'; g.fillRect(0, 0, CW, CH);                                   // the glass front
    const sx = 48, sy = 44, sw = CW - 96, sh = 780; rect(sx, sy, sw, sh, 22); g.fillStyle = '#0b0e14'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#1b2231'; g.stroke();   // the screen
    g.textBaseline = 'middle'; g.font = '800 30px Inter,sans-serif'; g.fillStyle = '#8f9bb5'; g.textAlign = 'left'; g.fillText('POSITION', sx + 36, sy + 38);
    [['IN', !S.mm, 1350], ['MM', S.mm, 1440]].forEach(([t, on, x]) => { rect(x, sy + 14, 76, 48, 24); g.fillStyle = on ? 'rgba(91,147,234,.22)' : 'rgba(0,0,0,0)'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = on ? '#5b93ea' : '#2a3347'; g.stroke(); g.fillStyle = on ? '#e6ecf8' : '#6b7690'; g.textAlign = 'center'; g.font = '800 26px Inter,sans-serif'; g.fillText(t, x + 38, sy + 39); });
    const RY = sy + 92, RH = 142;
    rows.forEach((r, i) => {
      const y = RY + i * RH, col = r[2];
      g.strokeStyle = '#161d2a'; g.lineWidth = 2; if (i) { g.beginPath(); g.moveTo(sx + 30, y); g.lineTo(sx + sw - 30, y); g.stroke(); }
      rect(sx + 40, y + 21, 100, 100, 20); g.fillStyle = col + '2e'; g.fill(); g.lineWidth = 3; g.strokeStyle = col; g.stroke();
      g.fillStyle = col; g.textAlign = 'center'; g.font = '800 62px Inter,sans-serif'; g.fillText(r[0], sx + 90, y + 74);
      g.textAlign = 'right'; g.font = '700 104px Inter,sans-serif'; g.fillText(r[1], sx + sw - 330, y + 76);
      if (r[3]){ g.textAlign = 'left'; g.font = '700 38px Inter,sans-serif'; g.fillStyle = '#6b7690'; g.fillText(r[3], sx + sw - 306, y + 88); }
      rect(sx + sw - 172, y + 36, 132, 70, 16); g.lineWidth = 2.5; g.strokeStyle = '#2f3a52'; g.stroke(); g.fillStyle = '#aeb9d1'; g.textAlign = 'center'; g.font = '800 34px Inter,sans-serif'; g.fillText('ZERO', sx + sw - 106, y + 73);
    });
    const ky = sy + sh - 84; ['UNITS', 'DATUM', 'POINT', 'CIRCLE', 'CLEAR'].forEach((t, i) => { const kw = (sw - 60 - 4 * 18) / 5, x = sx + 30 + i * (kw + 18); rect(x, ky, kw, 62, 14); g.fillStyle = '#121826'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#2f3a52'; g.stroke(); g.fillStyle = '#cfd6e6'; g.textAlign = 'center'; g.font = '800 28px Inter,sans-serif'; g.fillText(t, x + kw / 2, ky + 32); });
    if (droFlash >= 0){ const b = DRO_BTNS[droFlash]; rect(b.x, b.y, b.w, b.h, 14); g.fillStyle = 'rgba(91,147,234,.38)'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#5b93ea'; g.stroke(); }
    g.textAlign = 'left'; g.fillStyle = '#e9edf5'; g.font = 'italic 800 46px Inter,sans-serif'; g.fillText('SHOP TOOL SIM', 70, 893); g.fillStyle = '#8f9bb5'; g.font = '700 25px Inter,sans-serif'; g.fillText('QC-5000   DIGITAL READOUT', 72, 931);    // the brand under the screen
    g.beginPath(); g.arc(CW - 86, 887, 26, 0, 7); g.lineWidth = 5; g.strokeStyle = '#3a4258'; g.stroke(); g.beginPath(); g.moveTo(CW - 86, 868); g.lineTo(CW - 86, 884); g.lineWidth = 5; g.strokeStyle = '#8f9bb5'; g.stroke();   // the power button
    droTex.needsUpdate = true;
  }
  // a real click on a button drawn on the glass of the readout: raycast the glass, turn the hit into canvas pixels, find the button, press the matching real control
  { const el = renderer.domElement, ray = new T.Raycaster(), nd = new T.Vector2(), PAD = 8;
    const hit = e => { if (!droFace) return -1; const r = el.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, camera); const h = ray.intersectObject(droFace, false)[0]; if (!h || !h.uv) return -1;
      const px = h.uv.x * 1600, py = (1 - h.uv.y) * 960; return DRO_BTNS.findIndex(b => px >= b.x - PAD && px <= b.x + b.w + PAD && py >= b.y - PAD && py <= b.y + b.h + PAD); };
    const click = q => { const b = document.querySelector(q); if (b && !b.disabled) b.click(); };
    const press = b => { if (b.n === 'in'){ if (S.mm) toggleUnits(); } else if (b.n === 'mm'){ if (!S.mm) toggleUnits(); } else if (b.n === 'zero') click('#dro [data-z="' + b.k + '"]'); else if (b.n === 'units') toggleUnits();
      else if (b.n === 'datum') ['x', 'z', 'y', 'a'].forEach(k => click('#dro [data-z="' + k + '"]')); else if (b.n === 'point') click('#ptBtn'); else if (b.n === 'circle') click('#ctrBtn'); else if (b.n === 'clear') click('#ptClr'); };
    let flashT = 0;
    el.addEventListener('pointerdown', e => { if (e.button !== 0) return; const i = hit(e); if (i < 0) return; e.stopImmediatePropagation(); e.preventDefault();
      droFlash = i; droDraw(true); press(DRO_BTNS[i]); clearTimeout(flashT); flashT = setTimeout(() => { droFlash = -1; droDraw(true); }, 160); }, true);
    el.addEventListener('pointermove', e => { if (e.buttons) return; el.style.cursor = hit(e) >= 0 ? 'pointer' : kHit(e) ? 'grab' : ''; }); }
  /* the protractor knob: drag it round and the scale ring follows (and the other way round, the knob turns when the ring does) */
  const kRay = new T.Raycaster(), kNd = new T.Vector2(), kV = new T.Vector3(); let kDrag = null;
  function kHit(e){ const el = renderer.domElement, r = el.getBoundingClientRect(); kNd.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); kRay.setFromCamera(kNd, camera); if (kRay.intersectObject(pKnob, true).length > 0) return true;
    if (e.pointerType !== 'touch') return false;   /* a finger is wider than the little knob: within 26 px of its centre counts */
    pKnob.getWorldPosition(kV); kV.project(camera); return Math.hypot(e.clientX - (r.left + (kV.x + 1) / 2 * r.width), e.clientY - (r.top + (1 - kV.y) / 2 * r.height)) < 26; }
  function kAng(e){ const el = renderer.domElement, r = el.getBoundingClientRect(); pKnob.getWorldPosition(kV); kV.project(camera); const cx = r.left + (kV.x + 1) / 2 * r.width, cy = r.top + (1 - kV.y) / 2 * r.height; return Math.atan2(-(e.clientY - cy), e.clientX - cx) * 180 / Math.PI; }
  { const el = renderer.domElement;
    el.addEventListener('pointerdown', e => { if (e.button !== 0 || !kHit(e)) return; e.stopImmediatePropagation(); e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (er) {} kDrag = { a: kAng(e), id: e.pointerId, v: null }; el.style.cursor = 'grabbing'; }, true);
    el.addEventListener('pointermove', e => { if (!kDrag || e.pointerId !== kDrag.id) return; e.stopImmediatePropagation(); const a = kAng(e); let d = ((a - kDrag.a) % 360 + 540) % 360 - 180; kDrag.a = a; if (e.shiftKey) d *= .1;
      pKnob.getWorldDirection(kV); const side = kV.dot(camera.getWorldDirection(new T.Vector3())) > 0 ? -1 : 1;   /* (seen from behind, the turn reads the other way) */
      kDrag.v = (kDrag.v == null ? S.a : kDrag.v) - side * d / KNOB_RATIO; set('a', Math.round(kDrag.v * 60) / 60); if (d !== 0){ KH.seen = true; khHide(); } }, true);
    const kEnd = e => { if (kDrag && e.pointerId === kDrag.id){ kDrag = null; el.style.cursor = ''; } }; el.addEventListener('pointerup', kEnd, true); el.addEventListener('pointercancel', kEnd, true);
    for (const n of ['touchstart', 'touchmove', 'touchend']) el.addEventListener(n, e => { if (kDrag){ e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false }); }   /* (the orbit controls also listen for touches: while the knob is held they must not see them) */
  const bezel = new T.Mesh(new T.TorusGeometry(SCR_R + .22, .24, 20, 110), steel); bezel.position.z = -.02; hood.add(bezel);
  const CLAMP_DIR = 1;
  const clampG = new T.Group(); hood.add(clampG);   // the four clamps sit on the protractor ring, so they turn with the angle (see frame)
  for (let i = 0; i < 4; i++){ const a = (35 + i * 90 + (i % 2) * 20) * D2R, c = new T.Group(); c.position.set(Math.cos(a) * (SCR_R + .2), Math.sin(a) * (SCR_R + .2), .22); c.rotation.z = a; clampG.add(c); box(.75, .16, .1, chrome, -.2, 0, .06, c); zcyl(.16, .16, .2, black, .12, 0, .08, c, 20); }
  zcyl(.2, .2, .5, gloss, SCR_R - .5, -SCR_R + .7, -.05, hood, 20); const pKnob = new T.Group(); pKnob.position.set(SCR_R - .5, -SCR_R + .7, 0); hood.add(pKnob); knurled(.42, .5, 40, black, pKnob, 0, 0, .3); zcyl(.24, .24, .08, gloss, 0, 0, .58, pKnob, 24); const KNOB_RATIO = 6;          // the protractor knob (knurled, on a shaft that goes into the hood)
  const scrTex = new T.CanvasTexture(cv); scrTex.encoding = T.sRGBEncoding; scrTex.minFilter = T.LinearFilter; scrTex.generateMipmaps = false; scrTex.anisotropy = 8;
  const screen = new T.Mesh(new T.CircleGeometry(SCR_R, 96), new T.MeshBasicMaterial({ map: scrTex, toneMapped: false })); screen.position.z = .03; hood.add(screen);
  // the lamp house at the far end of the base: the contour light shines from here, along the base, into the lens
  box(4.6, 4, 3.4, blue, 0, BASE + 2, LAMP_Z + 1.9); box(4.8, .3, 3.6, plinth, 0, BASE + 4.1, LAMP_Z + 1.9); cyl(.55, .75, 1.6, plinth, 0, BASE + 4.9, LAMP_Z + 1.9);
  zcyl(1.22, 1.22, 3.1, hoodMat, 0, AY, LAMP_Z + 1.85); zcyl(.8, 1.0, .45, plinth, 0, AY, LAMP_Z + 3.6); for (let i = 0; i < 7; i++) zcyl(1.34, 1.34, .09, plinth, 0, AY, LAMP_Z + 1.2 + i * .3);
  zcyl(1.25, 1.25, .6, dark, 0, AY, LAMP_Z + .05);
  { const r = new T.Mesh(new T.TorusGeometry(.98, .11, 16, 64), std(0xdfe4ec, 1, .2)); r.position.set(0, AY, LAMP_Z - .27); scene.add(r); }
  const lampMat = new T.MeshBasicMaterial({ color: 0xc9f5a8, toneMapped: false }), lamp = zcyl(.9, .9, .08, lampMat, 0, AY, LAMP_Z - .28);
  { const KX = 2.3, KY = BASE + 3.4, KZ = LAMP_Z + 1.9;   // the lamp knob: a boss on the side of the box, a shaft through it, the knurled wheel and a nut
    xcyl(.5, .26, satin, KX + .12, KY, KZ); xcyl(.2, 1.2, gloss, KX + .6, KY, KZ);
    knurled(1.05, .5, 72, std(0x6a3b2c, .4, .45), scene, KX + .8, KY, KZ, 'x'); xcyl(.38, .1, satin, KX + 1.1, KY, KZ); xcyl(.28, .18, black, KX + 1.2, KY, KZ); }
  box(.12, .75, .5, std(0x1fbf63, .2, .4), 2.34, BASE + 1.3, LAMP_Z + 1.4);
  // surface light: two goosenecks (segmented flexible conduit) out of sockets on the cabinet, each ending in a small lamp head aimed at the part
  const ringMat = new T.MeshBasicMaterial({ color: 0xfff3cf, toneMapped: false }), tips = [];
  [-1, 1].forEach(s => {
    const root = new T.Vector3(s * 3.75, AY - 1.35, -4.4), head = new T.Vector3(s * 2.45, AY + .98, -2.2), aim = new T.Vector3(0, AY, -.1), dir = aim.clone().sub(head).normalize();
    turned([[0, 0], [.34, 0], [.34, .1], [.27, .14], [.2, .14], [.2, .36], [.16, .4], [0, .4]], satin, scene, root.x, root.y, root.z, 'z');
    const curve = new T.CatmullRomCurve3([new T.Vector3(root.x, root.y, root.z + .3), new T.Vector3(s * 3.95, AY - 1.2, -3.35), new T.Vector3(s * 3.85, AY + .1, -2.8), new T.Vector3(s * 3.35, AY + .98, -2.75), head.clone().addScaledVector(dir, -.45), head.clone()]);
    add(new T.TubeGeometry(curve, 90, .095, 14, false), rubber);
    const n = Math.floor(curve.getLength() / .082), ring = new T.TorusGeometry(.105, .036, 10, 24), inst = new T.InstancedMesh(ring, blackOx, n), o = new T.Object3D(), fwd = new T.Vector3(0, 0, 1);
    for (let i = 0; i < n; i++){ const u = (i + .5) / n; o.position.copy(curve.getPointAt(u)); o.quaternion.setFromUnitVectors(fwd, curve.getTangentAt(u).normalize()); o.updateMatrix(); inst.setMatrixAt(i, o.matrix); } scene.add(inst);
    const h = new T.Group(); h.position.copy(head); h.quaternion.setFromUnitVectors(fwd, dir); scene.add(h);   // the head sits on the end of the neck, pointing at the part
    turned([[0, -.08], [.14, -.08], [.16, .04], [.23, .1], [.23, .16], [0, .16]], satin, h, 0, 0, 0, 'z');
    knurled(.255, .3, 48, blackOx, h, 0, 0, .31);
    turned([[.17, .46], [.27, .46], [.27, .56], [.235, .6], [.19, .6], [.17, .55]], gloss, h, 0, 0, 0, 'z');
    const e = new T.Mesh(new T.SphereGeometry(.32, 28, 8, 0, Math.PI * 2, 0, .56), ringMat); e.rotation.x = Math.PI / 2; e.position.z = .56 - .32 * Math.cos(.56); h.add(e);
    tips.push(head.clone().addScaledVector(dir, .62));
  });
  // the focus plane on the light's path: a thin ring that goes green when what is under the crosshair is sharp
  const focMat = new T.MeshBasicMaterial({ color: 0xe0a050, transparent: true, opacity: .95, toneMapped: false }), focRing = new T.Mesh(new T.TorusGeometry(.3, .012, 8, 64), focMat); focRing.position.set(0, AY, 0); scene.add(focRing);
  const mark3 = new T.Group(), redMat = new T.MeshBasicMaterial({ color: 0xff3b30, toneMapped: false }); scene.add(mark3);
  box(.6, .018, .006, redMat, 0, 0, 0, mark3); box(.018, .6, .006, redMat, 0, 0, 0, mark3);
  focRing.visible = false; mark3.visible = false;   // (no ring or cross lying on the part: the crosshair is on the screen)
  // the platform: it moves the part left / right (X), up / down (Z, on the bellows column) and forward / back for focus (Y)
  const stage = new T.Group(), model = new T.Group(), table = new T.Group(), dots = new T.Group(), knee = new T.Group();
  model.rotation.y = Math.PI;                                    // the part stands up with its faces toward the lens
  scene.add(stage, knee); stage.add(table, model); model.add(dots);
  function gradTex(round){   // the engraved lines of a micrometer head
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#d7dbe2'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#14171d';
    if (round){ for (let i = 0; i < 50; i++){ const x = i / 50 * 512; g.fillRect(x, 150, 2.5, i % 5 ? 44 : 70); } }
    else { g.fillRect(128, 0, 3, 256); for (let i = 0; i < 24; i++) g.fillRect(128 - (i % 4 ? 22 : 40), 14 + i * 10, i % 4 ? 22 : 40, 2.5); }
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t;
  }
  let micThimble = null;
  // under the platform: a ground base with two round guide ways (focus travel), a carriage on them, the elevating column inside pleated bellows, and its handwheel
  block3(6.6, .22, 6.8, .06, blackOx, scene, 0, BASE + .11, .4);
  [-1, 1].forEach(s => { zcyl(.13, .13, 6.2, gloss, s * 2.15, BASE + .4, .4, scene, 28); [-2.75, 3.55].forEach(z => { block3(.56, .42, .3, .07, satin, scene, s * 2.15, BASE + .4, z); socketScrew(.07, scene, s * 2.15, BASE + .62, z, 'y'); }); });
  zcyl(.07, .07, 6.2, satin, 0, BASE + .32, .4, scene, 16); for (let i = 0; i < 56; i++) zcyl(.095, .095, .045, satin, 0, BASE + .32, -2.6 + i * .11, scene, 14);   // the focus lead screw
  const carriage = new T.Group(); knee.add(carriage);
  block3(5.2, .3, 2.9, .08, paint, carriage, 0, BASE + .66, 0); [-1, 1].forEach(s => { block3(.6, .34, 2.5, .1, satin, carriage, s * 2.15, BASE + .44, 0); [-.95, .95].forEach(z => socketScrew(.085, carriage, s * 2.15, BASE + .82, z, 'y')); });
  block3(3.3, .12, 2.7, .04, satin, carriage, 0, BASE + .87, 0);
  const BEL0 = BASE + .93;
  function pleats(w, d, folds){   // a four-sided accordion cover, 1 unit tall
    const pos = [], idx = [], ring = (y, k) => { const hw = w / 2 * k, hd = d / 2 * k, c = .16; return [[-hw + c, y, hd], [hw - c, y, hd], [hw, y, hd - c], [hw, y, -hd + c], [hw - c, y, -hd], [-hw + c, y, -hd], [-hw, y, -hd + c], [-hw, y, hd - c]]; };
    const N = folds * 2; for (let i = 0; i < N; i++){ const a = ring(i / N, i % 2 ? .8 : 1), b = ring((i + 1) / N, i % 2 ? 1 : .8); for (let j = 0; j < 8; j++){ const k = pos.length / 3, q = [a[j], a[(j + 1) % 8], b[(j + 1) % 8], b[j]]; q.forEach(v => pos.push(v[0], v[1], v[2])); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  const bellows = new T.Mesh(pleats(2.9, 2.35, 15), new T.MeshStandardMaterial({ color: 0x08090b, metalness: .1, roughness: .82, flatShading: true, side: T.DoubleSide, envMapIntensity: .3 })); carriage.add(bellows);
  const topPlate = new T.Group(); carriage.add(topPlate); block3(3.2, .14, 2.65, .05, satin, topPlate, 0, 0, 0); [[-1.35, -1.05], [1.35, -1.05], [-1.35, 1.05], [1.35, 1.05]].forEach(q => socketScrew(.065, topPlate, q[0], .08, q[1], 'y'));
  const column = cyl(.55, .55, 1, gloss, 0, 0, 0, topPlate, 40);
  // the elevating handwheel on the side of the carriage
  const hw = new T.Group(); hw.rotation.y = -Math.PI / 2; carriage.add(hw);   // the handwheel faces the front (toward the operator), not the end
  block3(.95, .66, .9, .09, paint, hw, 1.75, BASE + 1.14, 0); socketScrew(.05, hw, 2.03, BASE + 1.14, .46, 'z'); socketScrew(.05, hw, 2.03, BASE + 1.14, -.46, 'z'); block3(.8, .5, .85, .05, paint, hw, 1.85, BASE + .58, 0);   // (the housing hangs over the front edge of the carriage, on a small bracket)   // (the gear housing: bolted down on the carriage, the handwheel shaft goes into it)
  const wheel = new T.Group(); wheel.position.set(2.78, BASE + 1.25, 0); hw.add(wheel);
  xcyl(.12, .75, gloss, -.2, 0, 0, wheel); turned([[0, 0], [.3, 0], [.3, .16], [.2, .22], [0, .22]], satin, wheel, .1, 0, 0, 'x');
  const rimW = add(new T.TorusGeometry(.62, .095, 16, 64), blackOx, wheel, .22, 0, 0); rimW.rotation.y = Math.PI / 2;
  for (let i = 0; i < 3; i++){ const sp = new T.Group(); sp.rotation.x = i * Math.PI * 2 / 3; wheel.add(sp); cyl(.05, .06, .6, satin, .22, .31, 0, sp, 14); }
  xcyl(.09, .4, gloss, .45, .62, 0, wheel); knurled(.14, .3, 30, blackOx, wheel, .72, .62, 0, 'x');
  const partMat = new T.MeshStandardMaterial({ color: 0x9fb0cc, metalness: .8, roughness: .36 }), edgeMat = new T.LineBasicMaterial({ color: 0x1b2333 });
  const dotMat = new T.MeshBasicMaterial({ color: 0xffcf6b, toneMapped: false });
  function empty(g){ while (g.children.length){ const m = g.children[g.children.length - 1]; g.remove(m); m.traverse(o => o.geometry && o.geometry.dispose()); } }
  const path2 = (P, pts) => { pts.forEach((q, i) => i ? P.lineTo(q[0], q[1]) : P.moveTo(q[0], q[1])); P.closePath(); return P; };
  function slab(pts, holes, z0, z1, mat, parent){               // a face of the part: its outline in X / Y, standing from height z0 to z1
    const sh = path2(new T.Shape(), pts); holes.forEach(h => sh.holes.push(path2(new T.Path(), h)));
    const geo = new T.ExtrudeGeometry(sh, { depth: Math.max(.002, z1 - z0), bevelEnabled: false });
    const m = new T.Mesh(geo, mat); m.position.z = z0; parent.add(m); m.add(new T.LineSegments(new T.EdgesGeometry(geo, 25), edgeMat)); return m;
  }
  let tableTop = 0;
  function buildPart(){
    model.remove(dots); empty(model); model.add(dots); empty(table);
    const b = bbox(part), mx = (b.x0 + b.x1) / 2, ww = Math.max(12, b.x1 - b.x0 + 2.4), T0 = Math.max.apply(null, part.faces.map(f => f.z));
    tableTop = b.y0 - .22;
    // the work platform: a ground table with two T-slots, a dovetail slide under it, and the X micrometer head on its end
    const sec = new T.Shape(); [[-1.6, -.21], [1.6, -.21], [1.6, .17], [1.56, .21], [.99, .21], [.99, .08], [1.07, .08], [1.07, -.06], [.63, -.06], [.63, .08], [.71, .08], [.71, .21], [-.71, .21], [-.71, .08], [-.63, .08], [-.63, -.06], [-1.07, -.06], [-1.07, .08], [-.99, .08], [-.99, .21], [-1.56, .21], [-1.6, .17]].forEach((q, i) => i ? sec.lineTo(q[0], q[1]) : sec.moveTo(q[0], q[1]));
    const top = new T.ExtrudeGeometry(sec, { depth: ww - .04, bevelEnabled: true, bevelSize: .018, bevelOffset: -.018, bevelThickness: .02, bevelSegments: 1 }); top.translate(0, 0, -(ww - .04) / 2); top.rotateY(Math.PI / 2);
    add(top, ground2, table, -mx, tableTop - .21, -T0 / 2);
    [-1, 1].forEach(s => { block3(.1, .3, 3.0, .03, satin, table, -mx + s * (ww / 2 + .05), tableTop - .25, -T0 / 2); [-1.3, 1.3].forEach(z => socketScrew(.06, table, -mx + s * (ww / 2 + .11), tableTop - .25, -T0 / 2 + z, 'x')); });
    const dove = new T.Shape(); [[-1.15, -.14], [1.15, -.14], [.9, .14], [-.9, .14]].forEach((q, i) => i ? dove.lineTo(q[0], q[1]) : dove.moveTo(q[0], q[1]));
    const dg = new T.ExtrudeGeometry(dove, { depth: ww - .5, bevelEnabled: false }); dg.translate(0, 0, -(ww - .5) / 2); dg.rotateY(Math.PI / 2); add(dg, blackOx, table, -mx, tableTop - .56, -T0 / 2);
    block3(ww - 1.2, .36, 2.7, .07, paint, table, -mx, tableTop - .87, -T0 / 2);
    [-.75, 0, .75].forEach(x => socketScrew(.055, table, -mx + x, tableTop - .87, -T0 / 2 + 1.36, 'z'));
    const hx = -mx + ww / 2 + .1, hy = tableTop - .8, hz = -T0 / 2;
    block3(.5, .46, .7, .08, satin, table, hx + .05, hy, hz); xcyl(.09, .5, gloss, hx + .45, hy, hz, table);
    turned([[0, 0], [.2, 0], [.2, .12], [.17, .16], [.17, .85], [0, .85]], new T.MeshStandardMaterial({ map: gradTex(false), metalness: .75, roughness: .35 }), table, hx + .2, hy, hz, 'x');
    xcyl(.27, .14, satin, hx + .38, hy, hz, table); xcyl(.22, .06, blackOx, hx + .47, hy, hz, table);   // (a clamp collar where the barrel leaves the bracket)
    micThimble = new T.Group(); micThimble.position.set(hx + 1.15, hy, hz); table.add(micThimble);
    turned([[.18, 0], [.25, .13], [.285, .16], [.285, .5], [0, .5]], new T.MeshStandardMaterial({ map: gradTex(true), metalness: .75, roughness: .35 }), micThimble, 0, 0, 0, 'x');
    knurled(.3, .36, 56, satin, micThimble, .68, 0, 0, 'x'); xcyl(.13, .26, gloss, .98, 0, 0, micThimble);
    // two parallels the part stands on, and a clamp finger over each
    [-1, 1].forEach(s => { const bx = -mx + s * Math.min(ww / 2 - .5, (b.x1 - b.x0) / 2 * .6); block3(.42, .216, Math.max(.55, T0 + .46), .03, ground2, table, bx, tableTop + .108, -T0 / 2); const cz = Math.max(.4, T0 / 2 + .36); cyl(.07, .07, .62, gloss, bx, tableTop + .31, -T0 / 2 + cz, table, 18); block3(.2, .1, cz - T0 / 2 + .06, .03, blackOx, table, bx, tableTop + .55, (cz - T0 / 2 + .06) / 2); knurled(.12, .13, 26, satin, table, bx, tableTop + .68, -T0 / 2 + cz, 'y'); });
    part.faces.forEach(f => slab(f.pts, f.h, 0, f.z, partMat, model));
    dotKey = '';
  }
  let dotKey = '';
  /* ---------- the light itself ----------
     A true beam in slightly hazy air: for every pixel the view ray is walked through the light, and the haze only glows where the lamp can reach it.
     The part stops the light (its outline is a mask), so the shape of whatever stands in the beam is cut out of it, and solid things in front hide it. */
  const BEAM_R = .8, HALF = 2.4;
  const maskCv = document.createElement('canvas'); maskCv.width = maskCv.height = 512; const maskTex = new T.CanvasTexture(maskCv); maskTex.generateMipmaps = false; maskTex.minFilter = T.LinearFilter;
  const SRC_Z = LAMP_Z - .33, END_Z = LENS_Z - .2, boxes = [], boxMin = [], boxMax = [];
  for (let i = 0; i < 6; i++){ boxMin.push(new T.Vector3()); boxMax.push(new T.Vector3()); }
  const setBox = (i, x0, y0, z0, x1, y1, z1) => { boxMin[i].set(x0, y0, z0); boxMax[i].set(x1, y1, z1); };
  setBox(0, -1.3, AY - 1.3, LAMP_Z + .15, 1.3, AY + 1.3, LAMP_Z + 3.8); setBox(1, -5.7, 0, -14, 5.7, BASE + 9.4, -4.4); setBox(2, -6.4, 12, -13, 6.4, 24.8, -4.2); setBox(3, -6.5, -1, -15.5, 6.5, BASE, 11.5);
  const beamMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: T.BackSide, blending: T.AdditiveBlending,
    uniforms: { mask: { value: maskTex }, partZ: { value: 0 }, time: { value: 0 }, bmin: { value: boxMin }, bmax: { value: boxMax } },
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: [
      'uniform sampler2D mask; uniform float partZ; uniform float time; uniform vec3 bmin[6]; uniform vec3 bmax[6]; varying vec3 wp;',
      'const float AY = ' + AY.toFixed(4) + '; const float SRC = ' + SRC_Z.toFixed(4) + '; const float END = ' + END_Z.toFixed(4) + '; const float HALF = ' + HALF.toFixed(2) + ';',
      'vec2 slab(vec3 ro, vec3 inv, vec3 a, vec3 b){ vec3 t0 = (a - ro) * inv, t1 = (b - ro) * inv, n = min(t0, t1), f = max(t0, t1); return vec2(max(max(n.x, n.y), n.z), min(min(f.x, f.y), f.z)); }',
      // the lamp house is round: a ray is stopped by its cylinder, not by a square box round it (the square left a hard-edged dark "window" in the beam beside the barrel)
      'const float LZ0 = ' + (LAMP_Z - .3).toFixed(3) + '; const float LZM = ' + (LAMP_Z + 1.15).toFixed(3) + '; const float LZ1 = ' + (LAMP_Z + 3.85).toFixed(3) + ';',
      'vec2 lampCyl(vec3 ro, vec3 rd, float rad, float z0, float z1){ vec2 o = ro.xy - vec2(0.0, AY); float a = dot(rd.xy, rd.xy), b = dot(o, rd.xy), c = dot(o, o) - rad * rad; float rz = abs(rd.z) < 1e-5 ? 1e-5 : rd.z, za = (z0 - ro.z) / rz, zb = (z1 - ro.z) / rz; if (a < 1e-7) return c < 0.0 ? vec2(min(za, zb), max(za, zb)) : vec2(1.0, -1.0); float d = b * b - a * c; if (d < 0.0) return vec2(1.0, -1.0); float sq = sqrt(d), ta = (-b - sq) / a, tb = (-b + sq) / a; return vec2(max(ta, min(za, zb)), min(tb, max(za, zb))); }',
      'float hash(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }',
      'float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }',
      'float open_(vec2 rel){ if (abs(rel.x) > HALF || abs(rel.y) > HALF) return 1.0; return texture2D(mask, rel / HALF * 0.5 + 0.5).r; }',
      'void main(){',
      '  vec3 ro = cameraPosition, rd = normalize(wp - ro), inv = 1.0 / rd;',
      '  vec2 h = slab(ro, inv, vec3(-1.15, AY - 1.15, END), vec3(1.15, AY + 1.15, SRC)); float t0 = max(h.x, 0.0), t1 = h.y;',
      '  vec2 ring = lampCyl(ro, rd, 1.26, LZ0, LZM), fins = lampCyl(ro, rd, 1.35, LZM, LZ1); if (ring.y > ring.x && ring.x > 0.0) t1 = min(t1, ring.x); if (fins.y > fins.x && fins.x > 0.0) t1 = min(t1, fins.x);',
      '  for (int i = 1; i < 6; i++){ vec2 b = slab(ro, inv, bmin[i], bmax[i]); if (b.y > b.x && b.x > 0.0) t1 = min(t1, b.x); }',
      '  float tp = (partZ - ro.z) * inv.z; if (tp > 0.0 && open_((ro + rd * tp).xy - vec2(0.0, AY)) < 0.5) t1 = min(t1, tp);',
      '  if (t1 <= t0) discard;',
      '  float dt = (t1 - t0) / 56.0, t = t0 + dt * hash(vec3(gl_FragCoord.xy, 1.0)), acc = 0.0, core = 0.0;',
      '  for (int i = 0; i < 56; i++){',
      '    vec3 p = ro + rd * t; t += dt;',
      '    if (p.z > SRC || p.z < END) continue;',
      '    bool past = p.z < partZ;',
      '    float R = past ? mix(0.92, 0.66, (partZ - p.z) / max(0.01, partZ - END)) : mix(0.5, 0.92, clamp((SRC - p.z) / max(0.01, SRC - partZ), 0.0, 1.0));',
      '    vec2 q = (p.xy - vec2(0.0, AY)) / R; float r = length(q); if (r > 1.25) continue;',
      '    float fo = 1.0 - smoothstep(0.12, 1.2, r); float prof = fo * fo * (0.5 + 0.5 * exp(-r * r * 3.0));',
      '    if (past) prof *= open_(q * 0.92);',
      '    float haze = 0.78 + 0.44 * noise(p * vec3(2.6, 2.6, 1.1) + vec3(0.0, -time * 0.12, time * 0.5)) * (0.6 + 0.8 * noise(p * 6.0 + time * 0.2));',
      '    float fall = 0.7 + 0.3 * exp(-(SRC - p.z) * 0.22);',
      '    acc += prof * fall * haze * dt; core += prof * exp(-(SRC - p.z) * 1.7) * dt;',
      '  }',
      '  float a = (1.0 - exp(-acc * 1.1)) * 0.78 + core * 0.7;',
      '  gl_FragColor = vec4(mix(vec3(1.0, 0.9, 0.62), vec3(1.0, 0.98, 0.9), clamp(a * 1.1 - 0.1, 0.0, 1.0)), clamp(a, 0.0, 0.82));',
      '}'].join('\n') });
  const beamBox = new T.Mesh(new T.BoxGeometry(2.3, 2.3, SRC_Z - END_Z), beamMat); beamBox.position.set(0, AY, (SRC_Z + END_Z) / 2); beamBox.renderOrder = 5; beamBox.frustumCulled = false; scene.add(beamBox);
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.14, 'rgba(255,255,255,.62)'); r.addColorStop(.4, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const flare = (color, size, x, y, z, op) => { const s = new T.Sprite(new T.SpriteMaterial({ map: dotTex, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); s.scale.set(size, size, 1); s.position.set(x, y, z); s.renderOrder = 6; scene.add(s); return s; };
  const lampFlare = flare(0xfff2cc, 4.2, 0, AY, SRC_Z - .06, 1), lensFlare = flare(0xfff2cc, 1.0, 0, AY, LENS_Z - .12, .2);
  const lampLight = new T.SpotLight(0xfff0c8, 7, 11.5, .17, .5, 1); lampLight.position.set(0, AY, SRC_Z); lampLight.target.position.set(0, AY, 0); scene.add(lampLight, lampLight.target);   // (its reach ends just before the red housing, so no round hot spot appears around the objective lens)
  const spill = new T.PointLight(0xffecc0, 1.8, 6.5, 2); spill.position.set(0, AY, LAMP_Z - .8); scene.add(spill);
  // the patch of light on the face of the part that is turned to the lamp
  const hitCv = document.createElement('canvas'); hitCv.width = hitCv.height = 256; const hitTex = new T.CanvasTexture(hitCv);
  const hit = new T.Mesh(new T.PlaneGeometry(BEAM_R * 2.4, BEAM_R * 2.4), new T.MeshBasicMaterial({ map: hitTex, transparent: true, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false })); hit.renderOrder = 4; scene.add(hit);
  // dust in the beam, like the motes you see in car headlights on a dark night: hundreds of tiny bright specks, each a different size, drifting slowly
  // along the light with a gentle swirl and twinkling as it turns; they only glow where the lamp reaches (the cone, and the part's shadow cuts them off)
  const MOTES = 800, mSeed = new Float32Array(MOTES * 4), mPos = new Float32Array(MOTES * 3);
  for (let i = 0; i < MOTES; i++){ const q = (k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); }; mSeed[i * 4] = q(1); mSeed[i * 4 + 1] = q(2); mSeed[i * 4 + 2] = q(3); mSeed[i * 4 + 3] = q(4); }
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(mPos, 3)); dustGeo.setAttribute('seed', new T.BufferAttribute(mSeed, 4));
  const moteMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, blending: T.AdditiveBlending,
    uniforms: { mask: { value: maskTex }, partZ: { value: 0 }, time: { value: 0 }, scale: { value: 800 } },
    vertexShader: [
      'uniform sampler2D mask; uniform float partZ; uniform float time; uniform float scale; attribute vec4 seed; varying float va;',
      'const float AY = ' + AY.toFixed(4) + '; const float SRC = ' + SRC_Z.toFixed(4) + '; const float END = ' + END_Z.toFixed(4) + '; const float HALF = ' + HALF.toFixed(2) + ';',
      'void main(){',
      '  float u = fract(seed.x + time * (0.004 + seed.y * 0.016));',
      '  float z = mix(SRC, END, u); bool past = z < partZ;',
      '  float R = past ? mix(0.92, 0.66, (partZ - z) / max(0.01, partZ - END)) : mix(0.5, 0.92, clamp((SRC - z) / max(0.01, SRC - partZ), 0.0, 1.0));',
      '  float rr = sqrt(seed.z) * R * 0.97, an = seed.w * 6.2832 + time * (seed.y - 0.5) * 0.5;',
      '  vec2 q = vec2(cos(an), sin(an)) * rr + 0.035 * vec2(sin(time * 0.7 + seed.x * 31.0), cos(time * 0.55 + seed.y * 27.0));',
      '  vec3 p = vec3(q.x, AY + q.y, z);',
      '  float lit = 1.0 - smoothstep(0.62, 1.0, length(q) / R);',
      '  if (past){ vec2 rel = q * 0.92; lit *= (abs(rel.x) > HALF || abs(rel.y) > HALF) ? 1.0 : texture2D(mask, rel / HALF * 0.5 + 0.5).r; }',
      '  float tw = pow(0.5 + 0.5 * sin(time * (1.3 + seed.y * 3.6) + seed.x * 57.0), 2.0) * 0.85 + 0.15;',
      '  float ends = smoothstep(0.0, 0.05, u) * (1.0 - smoothstep(0.93, 1.0, u));',
      '  va = lit * tw * ends * (0.55 + 0.75 * exp(-(SRC - z) * 0.18)) * (0.55 + 0.45 * seed.y);',
      '  vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;',
      '  float wsz = 0.02 + 0.06 * seed.y * seed.y; gl_PointSize = clamp(wsz * scale / -mv.z, 2.5, 24.0);',
      '}'].join('\n'),
    fragmentShader: [
      'varying float va;',
      'void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float c = pow(1.0 - d, 1.7);',
      '  gl_FragColor = vec4(vec3(1.0, 0.97, 0.86) * c * va * 1.5, c * va); }'].join('\n') });
  const motes = new T.Points(dustGeo, moteMat); motes.frustumCulled = false; motes.renderOrder = 6; scene.add(motes);
  // the two surface lights: a soft warm throw from each head onto the face of the part turned to the lens
  const glowMat = (a, b) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { a: { value: a }, b: { value: b } },
    vertexShader: 'varying vec3 n; varying vec3 v; varying float h; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; h = uv.y; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float a; uniform float b; varying vec3 n; varying vec3 v; varying float h; void main(){ float f = pow(abs(dot(normalize(n), normalize(v))), 3.0); gl_FragColor = vec4(1.0, 0.92, 0.74, f * mix(b, a, h)); }' });
  function cone(from, to, r0, r1){
    const g = new T.Group(), d = from.clone().sub(to), len = d.length();
    [[1, .5], [.7, .7], [.4, 1]].forEach(q => { const m = new T.Mesh(new T.CylinderGeometry(r0 * q[0], r1 * q[0], len, 40, 1, true), glowMat(.34 * q[1], .02 * q[1])); m.renderOrder = 5; g.add(m); });
    g.position.copy(from).add(to).multiplyScalar(.5); g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); scene.add(g); return g;
  }
  const sideBeams = tips.map(at => ({ beam: cone(at, new T.Vector3(0, AY, -.35), .15, .72), glow: flare(0xfff0cc, .95, at.x, at.y, at.z, .85) }));
  const faceLight = new T.PointLight(0xffeabf, 1.5, 6, 2); faceLight.position.set(0, AY + .7, -1.4); scene.add(faceLight);
  let hitKey = '', partZ = 0, lensOpen = .2;
  function lights(back, top){
    partZ = S.z;
    [beamBox, lampFlare, lensFlare, hit, motes].forEach(o => o.visible = back);
    sideBeams.forEach(b => { b.beam.visible = b.glow.visible = top; });
    // (the lights themselves are never hidden, only turned to nothing: another number of lights makes three.js build every graphics program again, which froze the page for over a second)
    lampLight.intensity = back ? 7 : 0; spill.intensity = back ? 1.8 : 0; faceLight.intensity = top ? 1.5 : 0;
    beamMat.uniforms.partZ.value = partZ;
    // the solid things that can stand between the eye and the beam
    const b = bbox(part), mx = (b.x0 + b.x1) / 2, ww = Math.max(12, b.x1 - b.x0 + 2.4), T0 = Math.max.apply(null, part.faces.map(f => f.z)), yt = AY - S.y + tableTop, cx = S.x - mx, cz = S.z - T0 / 2;
    setBox(4, cx - ww / 2, yt - 1.05, cz - 1.6, cx + ww / 2, yt - .02, cz + 1.6); setBox(5, -1.45, BASE, S.z - 1.2, 1.45, Math.max(BASE + .1, yt - 1.05), S.z + 1.2);
    const k = [S.key, S.x.toFixed(3), S.y.toFixed(3), S.z.toFixed(3), part.faces.length].join('|'); if (k === hitKey) return; hitKey = k;
    // a point (x, height) across the beam at the part is the part point (S.x - x, S.y + height)
    const trace = (g, mid, s) => { part.faces.forEach(f => { g.beginPath(); [f.pts].concat(f.h).forEach(l => { l.forEach((v, i) => { const X = mid + (S.x - v[0]) * s, Y = mid - (v[1] - S.y) * s; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); }); g.fill('evenodd'); }); };
    const m = maskCv.getContext('2d'); m.filter = 'none'; m.fillStyle = '#fff'; m.fillRect(0, 0, 512, 512); m.fillStyle = '#000'; m.filter = 'blur(1.2px)'; trace(m, 256, 256 / HALF); m.filter = 'none'; maskTex.needsUpdate = true;
    const g = hitCv.getContext('2d'), s = 256 / (BEAM_R * 2.4); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; trace(g, 128, s);
    g.globalCompositeOperation = 'source-in'; const r = g.createRadialGradient(128, 128, 0, 128, 128, BEAM_R * s * 1.14); r.addColorStop(0, 'rgba(236,255,222,.9)'); r.addColorStop(.6, 'rgba(208,250,188,.66)'); r.addColorStop(.85, 'rgba(160,225,140,.28)'); r.addColorStop(1, 'rgba(120,200,100,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'source-over';
    hitTex.needsUpdate = true; hit.position.set(0, AY, partZ + .006);
    // how much of the lens the part leaves open, worked out from the outlines (reading the picture back from the graphics card made it wait on every frame of a move)
    let open = 0; const G = 14, half = 80 / 256 * HALF; for (let i = 0; i < G; i++) for (let j = 0; j < G; j++){ const X = S.x + ((i + .5) / G * 2 - 1) * half, Y = S.y + ((j + .5) / G * 2 - 1) * half; if (!part.faces.some(f => inside(f.pts, X, Y) && !f.h.some(h => inside(h, X, Y)))) open++; } lensOpen = .03 + .15 * open / (G * G);
  }
  // how squarely the eye looks into a lens that faces along Z (dir = -1 or 1): 0 from the side or from behind it, 1 straight into the glass
  const seen = new T.Vector3();
  function glare(s, dir){ seen.copy(camera.position).sub(s.position).normalize(); const q = lim((seen.z * dir - .12) / .78, 0, 1); return q * q * (3 - 2 * q); }
  function lightTick(){
    const t = performance.now() / 1000; beamMat.uniforms.time.value = t % 600;
    { const k = glare(lampFlare, -1), size = 1.5 + 2.7 * k; lampFlare.material.opacity = k; lampFlare.scale.set(size, size, 1); lensFlare.material.opacity = lensOpen * glare(lensFlare, 1); }
    if (!motes.visible) return;
    moteMat.uniforms.time.value = t % 600; moteMat.uniforms.partZ.value = partZ; moteMat.uniforms.scale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360));
  }
  function sync3d(){
    droDraw();
    stage.position.set(S.x, AY - S.y, S.z);                      // the part point under the crosshair, at the focused height, lands on the light's path at the focus plane
    const under = Math.max(BASE + .6, AY - S.y + tableTop - 1.05), h = under - (BASE + .25), mx = (bbox(part).x0 + bbox(part).x1) / 2;
    carriage.position.z = S.z; { const lift = Math.max(.08, under - .07 - BEL0); bellows.position.y = BEL0; bellows.scale.y = lift; topPlate.position.y = BEL0 + lift; column.scale.y = .2; column.position.y = .12; }
    clampG.rotation.z = CLAMP_DIR * S.a * D2R; pKnob.rotation.z = -S.a * KNOB_RATIO * D2R; wheel.rotation.x = S.y * 5; if (micThimble) micThimble.rotation.x = -S.x * 9;
    void mx;
    focMat.color.setHex(S.focus > .9 ? 0x5fcf8a : 0xe0a050);
    mark3.position.set(0, AY, S.z - (S.zUnder == null ? 0 : S.zUnder) - .012);
    const back = S.light !== 'surface', top = S.light !== 'contour';
    lampMat.color.setHex(back ? 0xfffbea : 0x2a2823); lights(back, top); ringMat.color.setHex(top ? 0xfff3cf : 0x2b2e35);
    const k = S.pts.map(p => p.x + ',' + p.y).join(';') + '|' + S.key;
    if (k !== dotKey){ dotKey = k; empty(dots); S.pts.forEach(p => { const m = new T.Mesh(new T.SphereGeometry(.035, 14, 10), dotMat); const t = Math.max.apply(null, part.faces.map(f => f.z)); m.position.set(p.x, p.y, (p.z == null ? t : p.z) + .02); dots.add(m); }); }
  }
  // a device that cannot hold 36 fps drops the picture's resolution a step (2 -> 1.25 -> 1) after about 40 slow frames
  let dpCap = 2, adT = 0, adSlow = 0;
  function adaptDpr(now, redo){ const d = now - adT; adT = now; if (d > 400 || d <= 0) return; if (d > 28){ if (++adSlow > 40 && dpCap > 1){ dpCap = dpCap > 1.25 ? 1.25 : 1; adSlow = 0; redo(); } } else adSlow = Math.max(0, adSlow - 2); }
  let sz3W = 0, sz3H = 0, sz3D = 0;
  function size3d(){
    const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return;
    const dp = Math.min(window.devicePixelRatio || 1, dpCap), ch = w !== sz3W || h !== sz3H || dp !== sz3D;   // (the canvas is only resized when it really changed: resizing throws its pixels away)
    if (ch){ if (dp !== sz3D) renderer.setPixelRatio(dp); sz3W = w; sz3H = h; sz3D = dp; renderer.setSize(w, h, false); } camera.aspect = w / h;
    camera.fov = w / h < .95 ? lim(30 * .95 / (w / h), 30, 52) : 30; camera.updateProjectionMatrix();
    if (ch){ try { renderer.render(scene, camera); } catch (e) {} }   // (and drawn again right here, before the browser paints, or the picture flashes while a bar is dragged)
  }
  let flatDirty = true;
  // THE KNOB REMINDER: the first time someone drags the scale ring round the screen to set an angle, the page dims, a spotlight lights the real protractor knob and a card points at it.
  // (On a real comparator you turn that knob and almost never touch the ring itself; dragging the ring is only for learning here.) It shows once, and Reset all brings it back.
  const KH = { el: null, on: false, t: 0, v: new T.Vector3(), seen: (() => { try { return localStorage.getItem('sts-cmp-knob-hint') === '1'; } catch (e) { return false; } })() };
  function khPlace(){
    const el = KH.el; if (!el) return; const gr = gl.getBoundingClientRect(), VW = innerWidth, VH = innerHeight;
    KH.v.set(SCR_R - .5, -SCR_R + .7, .3); hood.localToWorld(KH.v); KH.v.project(camera);
    const x = gr.left + (KH.v.x * .5 + .5) * gr.width, y = gr.top + (-KH.v.y * .5 + .5) * gr.height, vis = KH.v.z < 1 && x > gr.left + 16 && x < gr.right - 16 && y > gr.top + 16 && y < gr.bottom - 16;
    const card = el.querySelector('.kh-card'), ring = el.querySelector('.kh-ring'), ar = el.querySelector('.kh-ar'), dim = el.querySelector('.kh-dim');
    const sm = VW < 520 || VH < 460; card.classList.toggle('sm', sm); card.style.width = Math.min(sm ? 300 : 300, VW - 24) + 'px'; el.classList.toggle('far', !vis);
    const cw = card.offsetWidth, ch = card.offsetHeight; let cx, cy, up = false, side = false;
    if (vis){
      const fitB = y + 44 + ch <= VH - 10, fitA = y - 44 - ch >= 10; up = !fitB && fitA; side = !fitB && !fitA;
      if (side){ cx = x + 44 + cw <= VW - 10 ? x + 44 : Math.max(10, x - 44 - cw); cy = Math.max(10, Math.min(VH - ch - 10, y - ch / 2)); }
      else { cx = Math.max(10, Math.min(VW - cw - 10, x - cw / 2)); cy = up ? y - 44 - ch : y + 44; }
      ring.style.left = x + 'px'; ring.style.top = y + 'px'; dim.style.background = 'radial-gradient(circle at ' + x + 'px ' + y + 'px, rgba(0,0,0,0) 0, rgba(0,0,0,0) 30px, rgba(3,5,9,.78) 74px)';
    } else { cx = Math.max(10, (VW - cw) / 2); cy = Math.max(10, (VH - ch) / 2); dim.style.background = 'rgba(3,5,9,.78)'; }
    el.classList.toggle('up', up); el.classList.toggle('side', side); card.style.left = cx + 'px'; card.style.top = cy + 'px';
    if (ar) ar.style.left = vis && !side ? Math.max(16, Math.min(cw - 16, x - cx)) + 'px' : '-99px';
  }
  // the rest of the page (the top bar and the tool list around this frame) dims with it
  function khShell(on){ try { const pd = window.parent.document, fe = window.frameElement; if (!fe || pd === document) return; let e = pd.getElementById('knobDimTop');
    if (!on){ if (e){ e.style.opacity = '0'; setTimeout(() => { if (e.style.opacity === '0') e.remove(); }, 560); } return; }
    const r = fe.getBoundingClientRect(), L = r.left + 'px', T = r.top + 'px', Rr = r.right + 'px', B = r.bottom + 'px';
    if (!e){ e = pd.createElement('div'); e.id = 'knobDimTop'; e.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;background:rgba(3,5,9,.78);opacity:0;transition:opacity .5s ease;pointer-events:none;z-index:2147482000'; pd.body.appendChild(e); }
    e.style.clipPath = 'polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,' + L + ' ' + T + ',' + L + ' ' + B + ',' + Rr + ' ' + B + ',' + Rr + ' ' + T + ',' + L + ' ' + T + ')'; requestAnimationFrame(() => { e.style.opacity = '1'; }); } catch (er) {} }
  function khHide(){ if (!KH.on) return; KH.on = false; clearTimeout(KH.t); khShell(false); if (KH.el) KH.el.classList.remove('on'); setTimeout(() => { if (!KH.on && KH.el) KH.el.style.visibility = 'hidden'; }, 520); }
  function knobHint(){
    if (KH.seen) return; KH.seen = true; try { localStorage.setItem('sts-cmp-knob-hint', '1'); } catch (e) {}
    if (!KH.el){ const d = document.createElement('div'); d.id = 'knobHint'; d.setAttribute('role', 'status');
      d.innerHTML = '<div class="kh-dim"></div><span class="kh-ring"></span><div class="kh-card"><i class="fa-solid fa-arrow-up kh-ar" aria-hidden="true"></i><b>Turn this knob to set the angle</b><span class="kh-l">On a real comparator you turn this knob. You almost never touch the rotated ring itself; dragging it here is only for learning.</span><span class="kh-s">Turn this knob to set the angle. Dragging the ring is only for learning.</span><button type="button" class="kh-ok">Got it</button></div>';
      document.body.appendChild(d); KH.el = d; d.querySelector('.kh-ok').addEventListener('click', khHide); d.querySelector('.kh-dim').addEventListener('click', khHide); }
    KH.el.style.visibility = 'visible'; KH.on = true; khShell(true); khPlace(); requestAnimationFrame(() => KH.el.classList.add('on')); clearTimeout(KH.t); KH.t = setTimeout(khHide, 14000);
  }
  function frame(){ if (dirty3d){ dirty3d = false; sync3d(); } else if (droWait) droDraw(); if (flatDirty){ flatDirty = false; draw(); scrTex.needsUpdate = true; } controls.update(); if (sv) sv.step(); lightTick(); renderer.render(scene, camera); if (KH.on) khPlace(); }
  let glide = null, drag = null, turn = null;
  function loop(){
    adaptDpr(performance.now(), size3d);
    glide = glide || window.__glide(S, { x: 'lin', y: 'lin', z: 'lin', a: 'lin', mag: 'log' }, { skip: () => !!drag || !!turn });   // (a drag on the screen follows the hand exactly)
    glide(moving => { if (moving){ probe(); dirty3d = false; sync3d(); numbers(); flatDirty = true; } frame(); });   // (the readout counts through on the way, with the picture)
    probe();   // (the lamp and the focus go back to the true position)
    requestAnimationFrame(loop);
  }
  // the camera views glide to their place (a drag on the machine takes the camera back at once)
  const VIEWS = { iso: VIEW, side: { pos: [78, 11, -1], at: [0, 9, -1] }, stage: { pos: [8, 13, 12], at: [0, 8.5, 1] }, lamp: { pos: [9, 11, 24], at: [0, 8, 8] }, lens: { pos: [13, 20, 6], at: [0, 17, -8] } };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const v = VIEWS[k]; if (!v) return; vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / 700), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  $('viewBtn').addEventListener('click', () => goView('iso'));

  /* ---------- measuring what is under the crosshair ---------- */
  function probe(){
    let best = 1e9, bz = null;
    part.faces.forEach(f => [f.pts].concat(f.h).forEach(l => { const d = segDist(l, S.x, S.y); if (d < best - 1e-9 || (d < best + 1e-9 && f.z > bz)){ best = d; bz = f.z; } }));
    S.onEdge = best * ppi() < 1.8 * (W / 900);
    let zu = null;
    for (const f of part.faces.slice().sort((a, b) => b.z - a.z)){ if (inside(f.pts, S.x, S.y) && !f.h.some(h => inside(h, S.x, S.y))){ zu = f.z; break; } }
    S.zUnder = best * ppi() < 40 * (W / 900) ? bz : zu;
    S.focus = S.zUnder == null ? 0 : Math.exp(-Math.pow(Math.abs(S.zUnder - S.z) * S.mag * 6 / 3, 2));
  }
  /* ---------- auto edge detection: the nearest point on any outline of the part, and which way that edge runs ---------- */
  function edgeNear(x, y){
    let best = null;
    part.faces.forEach(f => [f.pts].concat(f.h).forEach(l => { for (let i = 0, j = l.length - 1; i < l.length; j = i++){ const a = l[j], b = l[i], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy; let t = q ? ((x - a[0]) * dx + (y - a[1]) * dy) / q : 0; t = lim(t, 0, 1);
      const px = a[0] + t * dx, py = a[1] + t * dy, d = Math.hypot(x - px, y - py); if (!best || d < best.d - 1e-9) best = { d, x: px, y: py, ang: Math.atan2(dy, dx) * 180 / Math.PI, z: f.z }; } }));
    return best;
  }
  const edgeFuzz = () => (Math.random() - .5) * .0004;   // (the eye of the edge detector never lands on quite the same tenth)
  function findEdge(){
    const e = edgeNear(S.x, S.y); if (!e){ S.autoMsg = 'There is no part on the platform.'; ui(); return null; }
    S.lastEdge = e; set('x', e.x + edgeFuzz()); set('y', e.y + edgeFuzz()); S.autoMsg = 'Found an edge ' + f1(e.d, S.mm) + (S.mm ? ' mm' : ' in') + ' away, on the face at height ' + f1(e.z, S.mm) + '. The crosshair is on it (the edge lamp is lit).'; ui(); return e;
  }
  // AUTO ANGLE: find the nearest edge and turn the protractor (and the crosshair with it) until the crosshair line lies along that edge; the angle then reads off the DRO
  function autoAngle(){
    const e = findEdge(); if (!e) return;
    let a = ((e.ang % 90) + 90) % 90; if (a > 45) a -= 90;   // (the crosshair is two lines at 90°: turn whichever is nearer, so an upright edge reads 0, not 90)
    const up = Math.abs((((e.ang - a) % 180) + 180) % 180 - 90) < 45;
    set('a', a); S.autoMsg = 'Found an edge ' + f1(e.d, S.mm) + (S.mm ? ' mm' : ' in') + ' away, moved onto it, and turned the protractor so the ' + (up ? 'upright' : 'level') + ' crosshair line lies along it. The edge is ' + dms(a) + ' off ' + (up ? 'square (upright).' : 'level.'); ui();
  }
  // AUTO CIRCLE FINDER: the round outline (a hole or a boss) nearest the crosshair; it takes three points on its edge, like you would with Pt, and moves to the center
  function roundLoops(){
    const out = [];
    part.faces.forEach(f => [f.pts].concat(f.h).forEach(l => { if (l.length < 12) return;
      const mx = l.reduce((s, p) => s + p[0], 0) / l.length, my = l.reduce((s, p) => s + p[1], 0) / l.length, rs = l.map(p => Math.hypot(p[0] - mx, p[1] - my)), r = rs.reduce((s, v) => s + v, 0) / rs.length;
      if (r > 1e-6 && Math.max.apply(null, rs.map(v => Math.abs(v - r))) / r < .02) out.push({ l, cx: mx, cy: my, r, z: f.z }); }));
    return out;
  }
  let circRun = 0;
  const pause = ms => new Promise(r => setTimeout(r, ms));
  // (drives to three points round the edge, takes each like pressing Pt, then drives to the center; touching the part, the points or the button again takes over)
  async function autoCircle(){
    const run = ++circRun;
    const c = roundLoops(); if (!c.length){ S.autoMsg = 'This part has no round outline to find. Try the 3-point circle on a curved edge.'; ui(); return null; }
    let best = null; c.forEach(q => { const d = segDist(q.l, S.x, S.y); if (!best || d < best.d - 1e-9) best = { d, q }; });
    const q = best.q, pick = deg => { let b = null, bd = 1e9; q.l.forEach(p => { const a = Math.atan2(p[1] - q.cy, p[0] - q.cx) * 180 / Math.PI, dd = Math.abs(((a - deg) % 360 + 540) % 360 - 180); if (dd < bd){ bd = dd; b = p; } }); return { x: b[0], y: b[1], z: q.z }; };
    const three = [pick(90), pick(210), pick(330)].map(p => Object.assign({}, p, { x: p.x + edgeFuzz(), y: p.y + edgeFuzz() }));
    if (!circleOf(three)){ S.autoMsg = 'Could not find the circle.'; ui(); return null; }
    S.pts = []; S.circle = null; S.msg = '';
    for (let i = 0; i < 3; i++){
      S.autoMsg = 'Driving to point ' + (i + 1) + ' of 3 on the round edge.'; set('x', three[i].x); set('y', three[i].y);
      await pause(900); if (run !== circRun) return null;
      takePoint(); await pause(350); if (run !== circRun) return null;
    }
    if (!S.circle) return null;
    set('x', S.circle.cx); set('y', S.circle.cy);
    S.autoMsg = 'Found a circle ' + f1(S.circle.d, S.mm) + (S.mm ? ' mm' : ' in') + ' across, took three points on its edge, and moved the crosshair to its center.'; ui(); return S.circle;
  }
  const f1 = (v, mm) => (mm ? (v * 25.4).toFixed(3) : v.toFixed(4)).replace('-0.0000', '0.0000').replace('-0.000', '0.000');
  const dms = a => { const s = a < 0 ? '−' : '', t = Math.round(Math.abs(a) * 60); return s + Math.floor(t / 60) + '° ' + String(t % 60).padStart(2, '0') + '′'; };
  const put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };   // (only what changed is written, so the page does not lay itself out again for nothing)
  function numbers(){
    put('dX', f1(S.x - S.o.x, S.mm)); put('dY', f1(S.y - S.o.y, S.mm)); put('dZ', f1(S.z - S.o.z, S.mm)); put('dA', dms(wrapA(S.a - S.o.a)));
    if (S.mark){ put('dDX', f1(S.x - S.mark.x, S.mm)); put('dDY', f1(S.y - S.mark.y, S.mm)); } else { put('dDX', '—'); put('dDY', '—'); }
  }
  function ui(){
    numbers();
    $('edgeLamp').classList.toggle('on', S.onEdge); $('fFill').style.width = (S.focus * 100).toFixed(0) + '%'; put('fPct', S.zUnder == null ? '—' : (S.focus * 100).toFixed(0) + '%');
    put('dCir', S.circle ? f1(S.circle.d, S.mm) : '—'); $('ctrBtn').disabled = !S.circle;
    put('cirInfo', S.msg || (S.circle ? 'Center X ' + f1(S.circle.cx - S.o.x, S.mm) + '  Z ' + f1(S.circle.cy - S.o.y, S.mm) : S.pts.length ? 'Point ' + S.pts.length + ' of 3 taken. Move to another spot on the edge.' : '3-point circle: put the crosshair on three points of a round edge (any spot works, the lamp lights on an edge) and press Pt each time.'));
    put('magTag', S.mag + '×'); put('uBtn', S.mm ? 'mm' : 'in');
    const fov = SCREEN_IN / S.mag; put('fovNote', 'The screen shows ' + (S.mm ? (fov * 25.4).toFixed(1) + ' mm' : fov.toFixed(3) + ' in') + ' of the part across. Smallest step on the DRO: ' + (S.mm ? '0.001 mm' : '0.0001 in') + '.');
    [...$('afSeg').children].forEach(b => b.classList.toggle('on', (b.dataset.af === '1') === !!S.af));
    put('afN', S.af ? (S.zUnder == null ? 'Auto focus is on, but there is nothing under the crosshair to focus on. Move the crosshair onto the part.' : 'Auto focus is on: it keeps whatever is under the crosshair sharp. Turn the focus by hand to take over.') : 'Turn the focus yourself, or switch on auto focus and let the machine do it.');
    if (S.autoMsg) put('autoN', S.autoMsg);
    $('xR').value = Math.round(S.x * 1000); $('yR').value = Math.round(S.y * 1000); $('zR').value = Math.round(S.z * 1000); $('aR').value = Math.round(S.a * 10);
  }
  // AUTO FOCUS: like the autofocus on a video comparator, the platform's focus travel follows whatever is under the crosshair (the face there, or the face whose edge the
  // crosshair is on) until you turn the focus by hand, which gives control back to you
  let afLast = performance.now();
  setInterval(() => { const n = performance.now(), dt = Math.min(.1, (n - afLast) / 1000); afLast = n; if (!S.af || S.zUnder == null) return;
    const d = S.zUnder - S.z; if (Math.abs(d) < 1e-4){ if (d !== 0){ S.z = S.zUnder; render(); } return; }
    S.z = lim(S.z + d * Math.min(1, dt * 7), -1, 3); render(); }, 16);
  $('aeBtn').addEventListener('click', findEdge); $('aaBtn').addEventListener('click', autoAngle); $('acBtn').addEventListener('click', autoCircle);
  $('afSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.af = b.dataset.af === '1'; ui(); });
  let dirty3d = false;
  function render(){ probe(); ui(); dirty3d = true; flatDirty = true; }   // (the readouts and the machine update at once; only the pictures wait for a frame)

  /* ---------- the 3-point circle: three points on an edge give the center and the diameter (some DROs do this) ---------- */
  function circleOf(p){ const [a, b, c] = p, d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)); if (Math.abs(d) < 1e-9) return null; const a2 = a.x * a.x + a.y * a.y, b2 = b.x * b.x + b.y * b.y, c2 = c.x * c.x + c.y * c.y, ux = (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d, uy = (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d; return { cx: ux, cy: uy, d: 2 * Math.hypot(a.x - ux, a.y - uy) }; }
  function takePoint(){ if (S.pts.length >= 3) S.pts = [];   // (a point is taken wherever the crosshair is, on the edge or not: the lamp only tells you whether it is on one)
     S.pts.push({ x: S.x, y: S.y, z: S.zUnder }); S.circle = S.pts.length === 3 ? circleOf(S.pts) : null; S.msg = S.circle || S.pts.length < 3 ? '' : 'Those three points are in a straight line, so there is no circle. Clear and try again.'; render(); return true; }
  function clearPoints(){ circRun++; S.pts = []; S.circle = null; S.msg = ''; render(); }
  // the protractor turns itself back to zero, and the angle counts from there again
  const wrapA = v => ((v + 180) % 360 + 360) % 360 - 180;       // an angle is never more than a half turn either way: -315 is the same slope as +45, so it reads 45
  function angleHome(){ S.o.a = 0; set('a', 0); S.autoMsg = 'The protractor turned back to 0° 00′.'; ui(); }
  /* ---------- the controls ---------- */
  function set(ax, v){
    if (ax === 'x') S.x = lim(v, -S.travel, S.travel); else if (ax === 'y') S.y = lim(v, -S.travel, S.travel); else if (ax === 'z'){ S.z = lim(v, -1, 3); S.af = false; } else if (ax === 'a') S.a = wrapA(v);
    probe(); render();   // (the edge lamp and the focus are worked out at once, so a tutorial step that moves things sees the new state)
  }
  ['x', 'y', 'z'].forEach(ax => $(ax + 'R').addEventListener('input', e => set(ax, +e.target.value / 1000)));
  $('aR').addEventListener('input', e => { set('a', +e.target.value / 10); khHide(); });
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const ax = n.dataset.ax, d = +b.dataset.d; set(ax, S[ax] + (ax === 'a' ? d / 10 : d / 1000)); }));
  document.querySelectorAll('.z[data-z]').forEach(b => b.addEventListener('click', () => { const ax = b.dataset.z; S.o[ax] = S[ax]; probe(); render(); }));
  $('ptBtn').addEventListener('click', () => { circRun++; takePoint(); }); $('aHome').addEventListener('click', angleHome);
  document.querySelector('#panel').addEventListener('input', () => { circRun++; }); $('ptClr').addEventListener('click', clearPoints); $('ctrBtn').addEventListener('click', () => { if (S.circle){ set('x', S.circle.cx); set('y', S.circle.cy); } });
  $('mark').addEventListener('click', () => { S.mark = S.mark ? null : { x: S.x, y: S.y }; $('mark').textContent = S.mark ? 'Clear' : 'Mark'; render(); });
  const setChart = on => { S.chart = !!on; [...$('chartSeg').children].forEach(x => x.classList.toggle('on', (x.dataset.c === 'rings') === S.chart)); const rb = $('ringBtn'); if (rb) rb.setAttribute('aria-pressed', String(S.chart)); render(); };   // the panel buttons and the on-glass Rings button share this
  $('chartSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; setChart(b.dataset.c === 'rings'); });
  if ($('ringBtn')) $('ringBtn').addEventListener('click', () => setChart(!S.chart));
  $('imgSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.inv = b.dataset.i === 'inv'; [...$('imgSeg').children].forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('lightSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.light = b.dataset.l; [...$('lightSeg').children].forEach(x => x.classList.toggle('on', x === b)); render(); });
  const toggleUnits = () => { S.mm = !S.mm; render(); };
  $('uBtn').addEventListener('click', toggleUnits); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); toggleUnits(); } });
  // drag the screen to move the platform (the image follows the hand), scroll to focus; Shift = fine
  // where the pointer is on the round screen: its distance from the middle (1 = the rim) and its direction, clockwise from the top
  const polar = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2; return { d: Math.hypot(x, y) / (r.width / 2), a: Math.atan2(x, -y) / D2R }; };
  // (taking hold of the scale ring turns the screen; anywhere inside it moves the platform)
  cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (er) {} const p = polar(e); if (p.d > .8){ turn = { a: p.a, fine: false }; return; } drag = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointermove', e => { const p = polar(e); cv.style.cursor = turn ? 'grabbing' : p.d > .8 ? 'grab' : ''; if (!turn) return; let d = ((p.a - turn.a) % 360 + 540) % 360 - 180; turn.a = p.a; if (e.shiftKey) d *= .1; turn.v = (turn.v == null ? S.a : turn.v) - d; set('a', Math.round(turn.v * 60) / 60); if (d !== 0) knobHint(); });
  const loose = () => { turn = null; }; cv.addEventListener('pointerup', loose); cv.addEventListener('pointercancel', loose);
  cv.addEventListener('pointermove', e => { if (!drag) return; const k = (W / cv.clientWidth) / ppi() * (e.shiftKey ? .1 : 1) * (S.inv ? -1 : 1); S.x = lim(S.x - (e.clientX - drag.x) * k, -S.travel, S.travel); S.y = lim(S.y + (e.clientY - drag.y) * k, -S.travel, S.travel); drag.x = e.clientX; drag.y = e.clientY; render(); });
  cv.addEventListener('pointerup', () => { drag = null; }); cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('wheel', e => { e.preventDefault(); set('z', S.z - Math.sign(e.deltaY) * (e.shiftKey ? .0002 : .002)); }, { passive: false });

  // the arrow keys move the machine: left / right = X, up / down = Z (height), Page Up / Page Down (or Ctrl + up / down) = Y (focus). One press is 0.001, Shift is 0.0001,
  // and holding a key speeds it up to 0.010 a step.
  let held = 0, walking = false;   // (walking: the Tab key was used to reach the tab row, so the arrows there stay with the tabs)
  function onKey(e){
    const k = e.key; let ax, dir;
    if (k === 'ArrowLeft' || k === 'ArrowRight'){ if (e.ctrlKey) return; ax = 'x'; dir = k === 'ArrowRight' ? 1 : -1; }
    else if (k === 'ArrowUp' || k === 'ArrowDown'){ ax = e.ctrlKey ? 'z' : 'y'; dir = k === 'ArrowUp' ? 1 : -1; }
    else if (k === 'PageUp' || k === 'PageDown'){ if (e.ctrlKey) return; ax = 'z'; dir = k === 'PageUp' ? 1 : -1; }
    else return;
    if (e.altKey || e.metaKey) return;
    const t = e.target;
    if (t && t.tagName === 'SELECT') return;                                          // (a list keeps its own arrow keys)
    if (walking && t && t.getAttribute && t.getAttribute('role') === 'tab') return;
    e.preventDefault(); e.stopPropagation();
    held = e.repeat ? held + 1 : 0;
    const step = e.shiftKey ? .0001 : held > 30 ? .01 : .001;
    set(ax, Math.round((S[ax] + dir * step) * 1e4) / 1e4);
  }
  window.addEventListener('keydown', onKey, true);
  // inside the sim, the focus often stays on the tab row after picking the comparator: the keys work from there too while this gauge is showing
  try {
    if (window.parent !== window){
      const up = window.parent, from = e => { if (up.__shell && up.__shell.current() === 'comparator') onKey(e); };
      const tabbed = e => { if (e.key === 'Tab') walking = true; }, clicked = () => { walking = false; };
      up.addEventListener('keydown', tabbed, true); up.addEventListener('pointerdown', clicked, true); up.addEventListener('keydown', from, true);
      window.addEventListener('pagehide', () => { up.removeEventListener('keydown', tabbed, true); up.removeEventListener('pointerdown', clicked, true); up.removeEventListener('keydown', from, true); });
    }
  } catch (e) {}

  /* ---------- parts ---------- */
  function home(){ const b = bbox(part); S.x = +((b.x0 + b.x1) / 2).toFixed(3); S.y = +((b.y0 + b.y1) / 2).toFixed(3); const top = Math.max.apply(null, part.faces.map(f => f.z)); S.z = +top.toFixed(3);
    if (S.key === 'bracket'){ S.x = 2.85; S.y = .5; S.z = .25; }   // (open near an edge with a hole beside it: the middle of this plate is its bore, which shows as a plain bright disc)
    if (S.key === 'cam'){   // a CAM part opens with the crosshair on its left edge, so there is something to see (the middle of a solid part is all shadow)
      let best = null; const y = S.y + .0001;
      part.faces.forEach(f => f.pts.forEach((p, i) => { const q = f.pts[(i + 1) % f.pts.length]; if ((p[1] > y) === (q[1] > y)) return; const x = p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0]); if (!best || x < best.x - 1e-4 || (x < best.x + 1e-4 && f.z > best.z)) best = { x, z: f.z }; }));
      if (best){ S.x = +best.x.toFixed(4); S.z = +best.z.toFixed(4); }
    }
    S.o = { x: 0, y: 0, z: 0, a: 0 }; S.a = 0; S.mark = null; $('mark').textContent = 'Mark'; }
  let booted = false;
  function usePart(key){
    const swap = booted && S.key !== key && window.__dissolveFx && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); booted = true;
    if (swap){
      const img = document.createElement('canvas'); img.width = cv.width; img.height = cv.height; img.getContext('2d').drawImage(cv, 0, 0); dis2 = { img, t0: performance.now(), ms: 560 };
      [model, table].forEach(g => { const kids = g.children.filter(c => c !== dots); if (!kids.length) return; const gh = new T.Group(); gh.position.copy(g.position); gh.quaternion.copy(g.quaternion); gh.scale.copy(g.scale); g.parent.add(gh); kids.forEach(k => gh.add(k));
        Dissolve.out(gh, { cells: 30, ms: 520, frame: () => {}, done: () => { gh.parent && gh.parent.remove(gh); gh.traverse(o => o.geometry && o.geometry.dispose()); } }); });
    }
    usePart0(key);
    if (swap) [model, table].forEach(g => Dissolve.in(g, { cells: 30, ms: 520, frame: () => {} }));
  }
  function usePart0(key){ circRun++; S.key = key; part = PARTS[key]; $('partNote').textContent = part.note || ''; S.pts = []; S.circle = null; S.msg = ''; part.faces.forEach(f => { if (!f.h) f.h = (part.holes || []).filter(h => h.z === f.z).map(h => h.pts); }); reach(); buildPart(); home(); probe(); render(); }
  // Part list preview (js/holo.js): a small hologram of the highlighted part turns beside the list; plates lie flat so the spin shows their thickness
  // Full screen for the screen + readout column: a cross-fade into a layout where the screen is as large as the view allows and the readout stands beside it.
  // Exit full screen button, the Esc key, and the browser's own exit all bring the normal layout back. The page also asks the browser to take the tool full screen when it is allowed to.
  { const fsB = $('fsBtn'), fsX = $('fsExit'), bd = document.body; let busy = 0, pend = null;   // pend: the change that is fading in right now
    if (fsB && fsX){
      const paint = on => { fsB.setAttribute('aria-pressed', String(on)); fsX.setAttribute('aria-hidden', String(!on)); fsX.tabIndex = on ? 0 : -1; };
      // a repeat click for the change already under way does nothing (it used to restart the 190 ms timer, so fast clicking never finished); the opposite click replaces it
      const setFs = on => { if (pend === on || (pend === null && bd.classList.contains('cmp-full') === on)) return; const my = ++busy; pend = on; bd.classList.add('fs-fade');
        setTimeout(() => { if (my !== busy) return; pend = null; bd.classList.toggle('cmp-full', on); paint(on); window.dispatchEvent(new Event('resize')); requestAnimationFrame(() => requestAnimationFrame(() => { bd.classList.remove('fs-fade'); window.dispatchEvent(new Event('resize')); })); }, 190); };
      const enter = () => { if (bd.classList.contains('practice')) return; setFs(true); try { const fe = window.frameElement; if (fe && fe.requestFullscreen && !parent.document.fullscreenElement) fe.requestFullscreen().catch(() => {}); } catch (e) {} };
      const leave = () => { setFs(false); try { if (parent.document.fullscreenElement) parent.document.exitFullscreen().catch(() => {}); } catch (e) {} };
      fsB.addEventListener('click', enter); fsX.addEventListener('click', leave);
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && bd.classList.contains('cmp-full')){ e.preventDefault(); leave(); } });
      try { parent.document.addEventListener('fullscreenchange', () => { if (!parent.document.fullscreenElement && bd.classList.contains('cmp-full')) setFs(false); }); } catch (e) {}
      document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#practiceBtn') && bd.classList.contains('cmp-full')) setFs(false); }, true);   // (the practice button is made later by practice3.js, so it is caught here)
      window.__cmpFs = { enter, leave, get on(){ return bd.classList.contains('cmp-full'); } };
    } }
  if (window.__holo) window.__holo.attach({ THREE: T, select: $('partSel'),
    caption: v => { const p = PARTS[v]; if (!p) return ['', '']; const n = String(p.note || '').split('. ')[0]; return [p.name, n.length > 72 ? n.slice(0, 70) + '...' : n]; },
    build: v => { const p = PARTS[v]; if (!p) return null; const g = new T.Group(), m = new T.MeshBasicMaterial();
      p.faces.forEach(f => { const s = slab(f.pts, f.h || (p.holes || []).filter(h => h.z === f.z).map(h => h.pts), 0, f.z, m, g); s.children.slice().forEach(c => { if (c.isLineSegments){ s.remove(c); c.geometry.dispose(); } }); });
      g.rotation.x = -Math.PI / 2; return g; } });
  // the platform travels at least 6 in each way, and farther if a big part needs it
  function reach(){ const b = bbox(part), t = Math.ceil(Math.max(6, Math.abs(b.x0) + .5, Math.abs(b.x1) + .5, Math.abs(b.y0) + .5, Math.abs(b.y1) + .5)); S.travel = t; ['xR', 'yR'].forEach(id => { $(id).min = -t * 1000; $(id).max = t * 1000; }); }
  $('partSel').addEventListener('change', e => usePart(e.target.value));
  // a CAM part: {name, units:'in'|'mm', thickness, outline:[[x,y]..], faces:[{z,pts,holes}], holes:[{x,y,d}]}
  window.__setCamPart = function(j){
    try {
      const k = j.units === 'mm' ? 1 / 25.4 : 1, T = (j.thickness || 0.5) * k, conv = pts => pts.map(p => [p[0] * k, p[1] * k]);
      let faces;
      if (j.faces && j.faces.length) faces = j.faces.map(f => ({ z: Math.max(.002, f.z * k), pts: conv(f.pts), h: (f.holes || []).map(conv) }));   // the part's flat levels, each with its own openings
      else {
        faces = [{ z: T, pts: conv(j.outline) }];
        faces[0].h = (j.holes || []).filter(h => inside(faces[0].pts, h.x * k, h.y * k)).map(h => circle(h.x * k, h.y * k, h.d * k / 2, 48));
      }
      const levels = [...new Set(faces.map(f => f.z.toFixed(4)))].sort((a, b) => a - b);
      PARTS.cam = { name: j.name || 'Current CAM part', note: (j.name || 'Your CAM part') + ' from the CAM tab: ' + levels.length + ' height' + (levels.length === 1 ? '' : 's') + ' (' + levels.join(', ') + ' in above the bottom), ' + (j.holes || []).length + ' hole' + ((j.holes || []).length === 1 ? '' : 's') + '.', faces, holes: [] };
      let o = $('partSel').querySelector('option[value=cam]'); if (!o){ o = document.createElement('option'); o.value = 'cam'; $('partSel').appendChild(o); }
      o.textContent = PARTS.cam.name === 'CAM part' ? 'Current CAM part' : 'Current CAM part: ' + PARTS.cam.name; $('partSel').value = 'cam'; usePart('cam'); return true;
    } catch (e) { return false; }
  };
  window.__partInfo = () => ({ type: S.key, mats: [] });
  /* ---------- Examine (js/examine.js): every part of the machine is named with a label card ---------- */
  window.__exam = { T, camera, controls, el: renderer.domElement, home: () => ({ pos: [42, 28, 51], at: [1.8, 11, -1.5] }), stop: () => {}, parts: [
    { n: 'Screen', s: 'The part, magnified 10x to 100x', t: 'A 14 in glass screen. The part sits between a lamp and the lens, so you see its shadow (its outline) magnified on the glass.', at: () => new T.Vector3(-3.2, 21.4, -5.2), d: 14 },
    { n: 'Crosshair', s: 'Put it on an edge to read', t: 'The two lines on the screen. Move the platform until the crosshair sits on the edge you want, then read the position.', at: () => new T.Vector3(0, 18.4, -5.1), d: 14 },
    { n: 'Protractor ring', s: 'Turns to measure angles', t: 'The ring round the screen turns the crosshair. Line it up with an edge and the angle shows on the readout.', at: () => new T.Vector3(-5.9, 18.4, -5.2), d: 14 },
    { n: 'Protractor knob', s: 'Turns the ring', t: 'The knurled knob that turns the protractor ring.', at: () => new T.Vector3(5.3, 13.3, -4.8), d: 12 },
    { n: 'Hood', s: 'Shades the screen from room light', t: 'The dark hood round the screen keeps room light off the glass so the shadow stays sharp.', at: () => new T.Vector3(0, 24.6, -4.4), d: 14 },
    { n: 'Projection lens', s: 'Throws the shadow on the screen', t: 'The lens throws the magnified shadow of the part onto the screen, 10 times larger than the part.', at: () => new T.Vector3(0, 8, -4), d: 12 },
    { n: 'Platform', s: 'Slides the part in X and Y', t: 'The table the part sits on. It slides to bring each edge under the crosshair, and the readout counts the travel.', at: () => new T.Vector3(1.3, 7.1, 0), d: 12 },
    { n: 'Part', s: 'Only its shadow shows', t: 'The part being measured. It is lit from behind, so the screen shows its outline, not its surface.', at: () => new T.Vector3(1.4, 8.5, 0.1), d: 10 },
    { n: 'Platform handwheel', s: 'Moves the platform', t: 'The handwheel that moves the platform.', at: () => new T.Vector3(3.2, 7.9, -3.1), d: 10 },
    { n: 'Lamp', s: 'Light from behind the part', t: 'The lamp behind the part sends a beam through the lens. Only the part blocks it, which makes the sharp shadow.', at: () => new T.Vector3(0, 8, 10.8), d: 14 },
    { n: 'Digital readout', s: 'X, Y, Z and angle', t: 'The readout counts the platform travel in X, Y and Z and the angle of the ring. Press ZERO to start counting from the edge you are on.', at: () => new T.Vector3(10.7, 14, -6.1), d: 14 },
    { n: 'Cabinet', s: 'Holds the lens and optics', t: 'The red cabinet that carries the lens and the mirrors.', at: () => new T.Vector3(0, 6.7, -9.2), d: 16 },
    { n: 'Base', s: 'Heavy cast base', t: 'A heavy base keeps the machine still so the picture does not shake.', at: () => new T.Vector3(0, 1, -2), d: 16 } ] };
  // the drag the tour shows (js/guide.js dragPath): across the big screen, the way the step says
  window.__guideDrag = s => { const el = document.getElementById('glass'); if (!el || !s || (s.dir !== 'left' && s.dir !== 'right')) return null;
    if (s.circ){ const hc = hintCirc(), r0 = cv.getBoundingClientRect(); if (hc && r0.width > 80){ const k = ppi(); let X = W / 2 + (hc.cx - S.x) * k, Y = W / 2 - (hc.cy - S.y) * k; if (S.inv){ X = W - X; Y = W - Y; } let dx = X - W / 2, dy = Y - W / 2; const dd = Math.hypot(dx, dy), lim2 = W / 2 * .78; if (dd > lim2){ dx *= lim2 / dd; dy *= lim2 / dd; } const sc = r0.width / W, ex = r0.left + r0.width / 2, ey = r0.top + r0.height / 2, sx = ex + dx * sc, sy = ey + dy * sc; if (Math.hypot(sx - ex, sy - ey) < 24) return null; return { pts: [{ x: sx, y: sy }, { x: ex, y: ey }] }; } } const r = el.getBoundingClientRect(); if (r.width < 80) return null; const cx = r.left + r.width / 2, cy = r.top + r.height * .6, a = s.dir === 'left' ? 1 : -1;
    /* the edge steps: the hand drags exactly as far as the edge is (one drag lands the crosshair on it), or a full stroke when it is further than that */
    if (s.title === 'Touch the edge' || s.title === 'Move to the angled edge' || s.title === 'Travel to the other edge'){
      const scr = document.getElementById('scr'), rr = scr && scr.getBoundingClientRect(); if (rr && rr.width > 80){
        const ipp = (14 / S.mag) / rr.width; let dx = null;
        if (s.title === 'Travel to the other edge') dx = (S.o.x - 3 * (a > 0 ? -1 : 1)) - S.x;
        else { const x0 = S.x; for (let d = -.4; d <= .4; d += .0025){ S.x = lim(x0 + d, -S.travel, S.travel); probe(); if (S.onEdge && (dx == null || Math.abs(d) < Math.abs(dx))) dx = d; } S.x = x0; probe(); render(); }
        if (dx != null && Math.abs(dx) > .0005){ const full = 170, len = Math.min(full, Math.abs(dx) / ipp), sg = dx > 0 ? 1 : -1; if (len >= 8) return { pts: [{ x: cx + sg * len / 2, y: cy }, { x: cx - sg * len / 2, y: cy }], min: len }; }
      } }
    return { pts: [{ x: cx + a * 60, y: cy }, { x: cx - a * 110, y: cy }] }; };
  window.__cmp = { S, PARTS, set, hintCirc, usePart, draw, probe, takePoint, clearPoints, autoCircle, angleHome, frame, three: { scene, camera, renderer, controls, stage, model, screen }, get part(){ return part; } };

  /* ---------- size and start ---------- */
  function size(){ const dpr = Math.min(2, window.devicePixelRatio || 1), w = lim(Math.round(cv.clientWidth * dpr), 900, 1400); if (w !== W || cv.width !== w){ W = w; cv.width = w; cv.height = w; scrTex.dispose(); } size3d(); flatDirty = true; }
  // the whole machine (everything but the lights) sits in one group, so the shell can dissolve it away when another tool's tab opens and build it back in
  if (Dissolve.tool){ const root = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => root.add(c)); scene.add(root); Dissolve.tool(root, { frame: () => {} }); }
  usePart('bracket'); size(); loop();
  new ResizeObserver(size).observe($('glass')); new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
