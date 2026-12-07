/* Microhite, in 3D: a column-type height gage on a granite plate. A carriage rides up and down the column; a horizontal arm carries a universal tip, a ruby ball.
   The ball touches the part (a signed-distance test: the carriage stops at contact and the lamp lights). Nothing is turned over: the bottom of the ball touches
   surfaces from above and the top of the same ball touches them from below.
   Math (1 scene unit = 1 inch, y up, the probe points toward -x):
     A = height of the ball center (the carriage rides LS above it), r = ball radius, dir = -1 after touching with the bottom, 1 after touching with the top.
     contact height = A + dir*r;  readout R = contact height - z0, where z0 is set by Zero / Preset.  dir changes only at a touch.
     Bore: touch the floor and the ceiling: high - low = D (the ball radius cancels), (high + low)/2 = the center height.
   window.__mh is the test handle. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), lim = (v, a, b) => Math.max(a, Math.min(b, v)), PI = Math.PI;
  const LS = .5, LA = 6.5, RS = .035, RA = .05, RIDE = .08, TOL = 5e-6;
  const RNG = { A: [.05, 11.5], ix: [1, 7.5], iz: [-3.2, 3.2] };
  const P = { steps: [1.7500, 1.2500, .6250], boreD: 1.5000, boreC: 1.4000, cylD: 1.7500 };      // the true sizes of the three parts
  P.cal = [2.0000, 1.0000, .5000];                                                                     // the calibration master: three certified blocks, 2.0000, 1.0000 and 0.5000 high
  // more stepped parts: each is three heights, left to right (the sim's tiers), true to the 0.0001
  const SETS = { tall: [3.2500, 2.5000, 1.7500], thin: [.3000, .2000, .1000], metric: [1.5748, 1.1811, .7874], gb: [1.0000, .5000, .2500] };   // metric = 40, 30, 20 mm
  const ST = () => S.part === 'steps' || S.part === 'cal' || !!SETS[S.part], HS = () => S.part === 'cal' ? P.cal : SETS[S.part] || P.steps, GR2 = () => S.part === 'cal' || S.part === 'gb';
  const TIER = [[-5.2, -3.7], [-3.7, -2.2], [-2.2, -.7]], PLATE = [-4.5, -1.5], PH = 3.0, CYX = -3, CYL = 1.8;
  const S = { part: 'steps', ix: 7.5, iz: 0, A: 3, dir: -1, tx: 7.5, tz: 0, T: 3, z0: .4317, r: .125, mm: false, follow: true, lo: null, hi: null, touch: false, hit: '', near: false, blocked: false, clr: 9, reveal: false, drag: false };

  /* ---------- the world, as signed distances (positive outside the solid) ---------- */
  const boxD = (x, y, z, x0, x1, y0, y1, z0, z1) => { const qx = Math.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2, qy = Math.abs(y - (y0 + y1) / 2) - (y1 - y0) / 2, qz = Math.abs(z - (z0 + z1) / 2) - (z1 - z0) / 2;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0); };
  // (S.spot: this auto measure's own spot on the part: the whole part is a hair bigger or smaller, like a different spot on a real one)
  S.px = 0; S.pz = 0;                                                                                    // where the part sits on the granite (the user slides it, like on the height gage)
  const partD = (x, y, z) => partD0(x - S.px, y, z - S.pz) - (S.spot || 0);
  function partD0(x, y, z){
    if (ST()){ let d = 1e9; for (let i = 0; i < 3; i++) d = Math.min(d, boxD(x, y, z, TIER[i][0], TIER[i][1], 0, HS()[i], -1.5, 1.5)); return d; }
    if (S.part === 'bore') return Math.max(boxD(x, y, z, PLATE[0], PLATE[1], 0, PH, -2, 2), -(Math.hypot(y - P.boreC, z) - P.boreD / 2));
    const R = P.cylD / 2, a = Math.hypot(x - CYX, y - R) - R, b = Math.abs(z) - CYL; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0));
  }
  const graniteD = (x, y, z) => boxD(x, y, z, -10, 12, -2.6, 0, -6, 6);
  const worldD = (x, y, z) => Math.min(graniteD(x, y, z), partD(x, y, z));
  // [ball clearance, clearance of the stem, collet and arm] for the instrument at (ix, iz) with the ball at height A
  function meas(ix, iz, A){
    const tx = ix - LA, dB = worldD(tx, A, iz) - S.r; let dR = 1e9;
    for (let x = tx + .08; x <= tx + .351; x += .09) dR = Math.min(dR, worldD(x, A, iz) - RS);
    for (let x = tx + .37; x <= tx + .55; x += .09) dR = Math.min(dR, worldD(x, A, iz) - .062);
    for (let x = tx + .55; x <= ix - .2 + 1e-9; x += .25) dR = Math.min(dR, worldD(x, A, iz) - RA);
    return [dB, dR];
  }
  const clr = (ix, iz, A) => { const m = meas(ix, iz, A); return Math.min(m[0], m[1]); };
  const cur = () => clr(S.ix, S.iz, S.A);
  const R = () => S.A - S.z0 + S.dir * S.r;                                                  // the readout, inches: the ball's bottom going down, its top going up
  // which way the touched surface lies from the ball: -1 below it, 1 above it, 0 only to the side
  function sideOf(){ const x = S.ix - LA, e = .0008, d = worldD(x, S.A, S.iz); return worldD(x, S.A - e, S.iz) < d - e / 4 ? -1 : worldD(x, S.A + e, S.iz) < d - e / 4 ? 1 : 0; }

  /* ---------- motion: everything eases toward its target, and a contact stops it (bisected to the surface) ---------- */
  function move(ax, want){
    const was = S[ax]; if (want === was) return; const c0 = S.clr, st = { ix: S.ix, iz: S.iz, A: S.A };
    const test = (a, v, dA) => { const q = Object.assign({}, st); q[a] = v; if (dA) q.A += dA; return clr(q.ix, q.iz, q.A); };
    let c1 = test(ax, want); if (c1 >= 0 || c1 >= c0 - 1e-9){ S[ax] = want; S.clr = c1; return; }
    if (S.follow && ax !== 'A'){                                                       // a light spring: the probe rides up (or down, under a ceiling) the slope
      const dir = -S.dir, mx = .03; let ok = test(ax, want, dir * mx) >= 0;
      if (ok){ let lo = 0, hi = mx; for (let i = 0; i < 26; i++){ const m = (lo + hi) / 2; if (test(ax, want, dir * m) >= 0) hi = m; else lo = m; } S.A = lim(S.A + dir * hi, RNG.A[0], RNG.A[1]); S[ax] = want; S.clr = cur(); S.T = dir > 0 ? Math.max(S.T, S.A - RIDE) : Math.min(S.T, S.A + RIDE); return; }
    }
    let lo = was, hi = want; for (let i = 0; i < 30; i++){ const m = (lo + hi) / 2; if (test(ax, m) >= 0) lo = m; else hi = m; }
    S[ax] = lo; S.clr = cur(); S.blocked = true;
    if (ax === 'A'){ const rd = S.follow ? RIDE : .0003; S.T = want < was ? Math.max(S.T, lo - rd) : Math.min(S.T, lo + rd); } else if (ax === 'ix') S.tx = lo; else S.tz = lo;
  }
  const ease = (c, t, h, k, vmax) => Math.abs(t - c) < 1e-6 ? t : c + lim((t - c) * (1 - Math.exp(-k * h)), -vmax * h, vmax * h);     // (comes fully to rest)
  function sub(h){
    S.A = lim(S.A, RNG.A[0], RNG.A[1]); S.T = lim(S.T, RNG.A[0] - .5, RNG.A[1] + .5);
    const tA = lim(S.T, RNG.A[0], RNG.A[1]), way = Math.sign(tA - S.A); let vA = 6;
    if (way && S.clr < .8 && clr(S.ix, S.iz, S.A + way * .002) < S.clr - 1e-5) vA = .1 + Math.max(0, S.clr - .08) * 1.8;     // creep onto a surface at a steady measuring speed
    move('A', ease(S.A, tA, h, 13, vA));
    move('ix', ease(S.ix, lim(S.tx, RNG.ix[0], RNG.ix[1]), h, 10, 8)); move('iz', ease(S.iz, lim(S.tz, RNG.iz[0], RNG.iz[1]), h, 10, 8));
  }
  function tick(dt){
    dt = Math.min(dt, .05); const n = Math.max(1, Math.ceil(dt / .008)); S.blocked = false; const a0 = S.A, x0 = S.ix, z0 = S.iz;
    for (let i = 0; i < n; i++) sub(dt / n);
    S.moving = Math.abs(S.A - a0) + Math.abs(S.ix - x0) + Math.abs(S.iz - z0) > 1e-7;
    const m = meas(S.ix, S.iz, S.A);
    S.touch = m[0] < TOL && m[0] > -1e-4; S.near = !S.touch && m[1] < .004;
    let side = 0;
    if (S.touch){ const x = S.ix - LA; S.hit = partD(x, S.A, S.iz) < graniteD(x, S.A, S.iz) ? 'part' : 'granite'; side = sideOf(); if (side) S.dir = side; }
    if (S.touch && side && S.hit === 'part'){ const v = R(); S.lo = S.lo == null ? v : Math.min(S.lo, v); S.hi = S.hi == null ? v : Math.max(S.hi, v); }
  }
  const still = () => !S.moving && (Math.abs(S.A - lim(S.T, RNG.A[0], RNG.A[1])) < 2e-4 || S.touch || S.near) && Math.abs(S.ix - S.tx) < 2e-4 && Math.abs(S.iz - S.tz) < 2e-4;
  function settle(sec){ for (let i = 0; i < (sec || 6) * 100 && !(i > 3 && still()); i++) tick(.01); }
  let last = performance.now();
  setInterval(() => { const n = performance.now(); tick(Math.min(.25, (n - last) / 1000)); last = n; }, 16);

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = window.__orthoCam ? window.__orthoCam(T, 32, 1, .1, 200) : new T.PerspectiveCamera(32, 1, .1, 200); camera.position.set(8, 10.5, 33);
  const controls = new T.OrbitControls(camera, renderer.domElement); if (camera.__orthoAttach) camera.__orthoAttach(controls);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;
  controls.target.set(2.2, 6.2, 0); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3; controls.maxDistance = 70; controls.maxPolarAngle = PI * .52;
  const VIEWS = {
    iso: () => ({ pos: [8, 10.5, 33], at: [2.2, 6.2, 0] }),
    dro: () => { const c = body.panelAt(); return { pos: [c.x - 1, c.y + .9, c.z + 8.6], at: [c.x, c.y, c.z] }; },
    tip: () => { const b = ball.getWorldPosition(new T.Vector3()); return { pos: [b.x + 2.4, b.y + 1.3, b.z + 5.2], at: [b.x, b.y, b.z] }; },
    work: () => ({ pos: [1.5, 5.5, 13.5], at: [-2.2, 1.3, 0] })
  };
  let vTw = null; const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const f = VIEWS[k]; if (!f) return; const v = f(); vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(...v.pos), a1 = new T.Vector3(...v.at), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / 800), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); }); window.__goView = goView;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(60, 60, 60), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); es.add(m); };
    panel(30, 12, new T.Color(6, 6, 6), [0, 26, 8]); panel(8, 20, new T.Color(3.5, 3.6, 3.8), [-26, 8, 14]); panel(8, 24, new T.Color(2.2, 2.4, 2.8), [26, 6, -8]); panel(20, 5, new T.Color(3, 3, 3), [0, 4, 26]); panel(60, 60, new T.Color(.05, .05, .06), [0, -27, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 200).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(8, 20, 18); scene.add(key); const rim = new T.DirectionalLight(0xbcd4ff, .45); rim.position.set(-14, 8, -12); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .35));
  const mat = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });
  const box = (w, h, d, m, x, y, z, parent) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); (parent || scene).add(o); return o; };
  const cyl = (r0, r1, h, m, seg, parent) => { const o = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 40), m); (parent || scene).add(o); return o; };

  // the instrument and the granite plate are built in js/microhite-body.js
  const body = window.__mhBody(T, { scene, LA, LS, RA, RS });
  const { inst, carr, probe, ball, ledMat, lcdCv, lcdTex } = body;
  let lcdKey = '', typed = null;                                                           // typed: digits being keyed in on the panel
  const unit = v => S.mm ? (v * 25.4).toFixed(3) : v.toFixed(4), sgn = v => (v < 0 && +unit(-v) !== 0 ? '−' : '') + unit(Math.abs(v));
  function drawLCD(){
    const txt = sgn(R()), up = S.dir > 0, k = txt + S.mm + up + S.touch + typed + S.lo + S.hi + document.fonts.status; if (k === lcdKey) return; lcdKey = k;
    const g = lcdCv.getContext('2d'); g.fillStyle = '#eef4fa'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#14a0d8'; g.fillRect(0, 0, 512, 44);
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = '700 24px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(up ? '▲ TOP OF BALL' : '▼ BOTTOM OF BALL', 16, 31); g.textAlign = 'right'; g.fillText(S.mm ? 'mm' : 'inch', 496, 31);
    g.fillStyle = S.touch ? '#2f8f4e' : '#c3ced9'; g.beginPath(); g.arc(268, 22, 11, 0, PI * 2); g.fill();
    g.fillStyle = '#0d1830'; g.font = '700 108px Inter,sans-serif'; g.textAlign = 'right'; g.fillText(txt, 496, 158);
    g.fillStyle = '#8795a6'; g.fillRect(0, 184, 512, 2); g.fillStyle = '#33465c'; g.font = '600 25px Inter,sans-serif'; g.textAlign = 'left';
    if (typed != null){ g.fillStyle = '#0a77a6'; g.fillText('PRESET  ' + (typed || '_') + '   then ENTER', 16, 228); }
    else { g.fillText('MIN ' + (S.lo == null ? '—' : sgn(S.lo)), 16, 228); g.textAlign = 'right'; g.fillText('MAX ' + (S.hi == null ? '—' : sgn(S.hi)), 496, 228); }
    lcdTex.needsUpdate = true;
  }

  // the parts
  const partRoot = new T.Group(); scene.add(partRoot); let partG = null; const dying = [];
  const ground = mat(0x8e97a4, .9, .34); let seeThru = 1, ground2 = mat(0xd0d6df, 1, .16);
  function buildPart(){
    const g = new T.Group();
    if (ST()) for (let i = 0; i < 3; i++){ const w = TIER[i][1] - TIER[i][0], h = HS()[i]; box(w, h, 3, GR2() ? ground2 : ground, (TIER[i][0] + TIER[i][1]) / 2, h / 2, 0, g); }
    else if (S.part === 'bore'){
      const sh = new T.Shape(); sh.moveTo(-2, 0); sh.lineTo(2, 0); sh.lineTo(2, PH); sh.lineTo(-2, PH); sh.closePath(); const hole = new T.Path(); hole.absarc(0, P.boreC, P.boreD / 2, 0, PI * 2, true); sh.holes.push(hole);
      const geo = new T.ExtrudeGeometry(sh, { depth: PLATE[1] - PLATE[0], bevelEnabled: false, curveSegments: 120 }); geo.rotateY(-PI / 2); geo.translate(PLATE[1], 0, 0); g.add(new T.Mesh(geo, ground));
    } else { const R0 = P.cylD / 2, c = cyl(R0, R0, CYL * 2, ground2, 120, g); c.rotation.x = PI / 2; c.position.set(CYX, R0, 0); }
    return g;
  }
  function showPart(){
    if (partG) dying.push({ g: partG, q: 1 }); partG = buildPart(); partG.scale.y = .001; partRoot.add(partG); partG.userData.q = 0;
  }
  function setPart(kind, prm){
    autoStop(); S.spot = 0; if (prm) Object.assign(P, prm); if (kind) S.part = kind; $('partSel').value = S.part; S.lo = S.hi = null;
    S.T = Math.max(S.T, 4.3); S.clr = Math.max(0, cur()); showPart(); ui();
  }

  /* ---------- keeping the picture in step with the state ---------- */
  let lampV = 0;
  function sync(){
    partRoot.position.set(S.px, 0, S.pz); inst.position.set(S.ix, 0, S.iz); carr.position.y = S.A + LS; ball.scale.setScalar(S.r);
    body.wheel.rotation.z = -S.A / body.wheelR;
    body.keys.forEach(k => { k.t = Math.max(0, k.t - .07); k.g.position.z = .215 - .05 * Math.sin(Math.min(1, k.t) * PI / 2); });
    lampV += ((S.touch ? 1 : 0) - lampV) * .25; ledMat.color.setRGB(.14 + (.16 - .14) * lampV, .19 + (.9 - .19) * lampV, .12 + (.45 - .12) * lampV);
    if (partG && partG.userData.q < 1){ partG.userData.q = Math.min(1, partG.userData.q + .06); const e = partG.userData.q; partG.scale.y = Math.max(.001, e * e * (3 - 2 * e)); }
    for (let i = dying.length - 1; i >= 0; i--){ const d = dying[i]; d.q = Math.max(0, d.q - .08); d.g.scale.y = Math.max(.001, d.q * d.q * (3 - 2 * d.q)); if (d.q <= 0){ partRoot.remove(d.g); d.g.traverse(o => { if (o.geometry) o.geometry.dispose(); }); dying.splice(i, 1); } }
    { const inside = S.part === 'bore' && S.ix - LA - S.px > PLATE[0] - .4 && S.ix - LA - S.px < PLATE[1] + .1 && S.A < PH + 1 ? .3 : 1; seeThru += (inside - seeThru) * .12; const tr = seeThru < .995; if (ground.transparent !== tr){ ground.transparent = tr; ground.needsUpdate = true; } ground.opacity = seeThru; ground.depthWrite = !tr; }
    drawLCD();
  }

  /* ---------- ui ---------- */
  const cardsOn = () => S.hi != null && S.lo != null;
  const NOTES = { tall: 'A tall block with three steps, 3.2500, 2.5000 and 1.7500 high. Zero on the granite, then raise the carriage a long way to clear the top step.', thin: 'Three thin steps, 0.3000, 0.2000 and 0.1000 high. The ball is big next to these: lower it slowly and watch the lamp, because the carriage lands on the plate beside a step as easily as on the step.', metric: 'A metric block, steps of 40, 30 and 20 mm (1.5748, 1.1811 and 0.7874 in). Press mm to read it in millimeters and the heights come out round.', gb: 'Three ground gage-block steps, 1.0000, 0.5000 and 0.2500 high. Their faces are ground flat and bright, so what you read is the block, not the finish. Touch each one and compare.', cal: 'The calibration master: three certified ground blocks, 2.0000, 1.0000 and 0.5000 high. Zero on the granite, touch each block, and the reading must match its certified height. If it does not, the gage is off: do not measure parts with it.', steps: 'A block with three steps, 1.7500, 1.2500 and 0.6250 high. Zero on the granite, then touch each step.', bore: 'A plate with a bore through it. Touch the floor of the bore, then touch the ceiling with the top of the same ball: high minus low is the diameter.', cyl: 'A ground cylinder lying on its side. Its top is the highest point: slide across it and watch the reading peak.' };
  function truthNote(){
    if (ST()) return 'True heights: ' + HS().map(unit).join(', ') + (S.mm ? ' mm.' : ' in.');
    if (S.part === 'bore') return 'True bore: diameter ' + unit(P.boreD) + ', center ' + unit(P.boreC) + (S.mm ? ' mm.' : ' in.');
    return 'True diameter ' + unit(P.cylD) + (S.mm ? ' mm.' : ' in.');
  }
  const nud = k => Math.sign(k) * (S.mm ? [0, .01, .1, 1][Math.abs(k)] / 25.4 : [0, .001, .01, .1][Math.abs(k)]);
  let uiUnit = null;
  function ui(){
    $('autoBtn').textContent = S.auto ? 'Stop the auto measure' : 'Auto measure'; $('autoBtn').classList.toggle('on', !!S.auto);
    const up = S.dir > 0, v = R(), sd = S.touch ? S.hit : '';
    $('dNow').textContent = sgn(v); $('dro').classList.toggle('on', S.touch);
    $('dTxt').textContent = (up ? 'top of ball' : 'bottom of ball') + ' · ' + (S.touch ? 'touching the ' + (sd === 'part' ? 'part' : 'granite') : S.near ? 'arm or stem touching' : 'free') + (S.mm ? ' · mm' : ' · in');
    const st = $('stat'); st.textContent = S.touch ? 'Touching the ' + sd + ': lamp on' : S.near ? 'The stem or arm is against something' : 'Probe is free'; st.className = 'chip ' + (S.touch ? 'ok' : S.near ? 'warn' : '');
    $('probeChip').textContent = up ? 'Reading the top of the ball (touching from below)' : 'Reading the bottom of the ball (touching from above)';
    $('cLo').textContent = S.lo == null ? '—' : sgn(S.lo); $('cHi').textContent = S.hi == null ? '—' : sgn(S.hi);
    $('cDif').textContent = cardsOn() ? unit(S.hi - S.lo) : '—'; $('cMid').textContent = cardsOn() ? sgn((S.hi + S.lo) / 2) : '—'; $('cDifN').textContent = S.mm ? 'millimeters' : 'inches';
    if (!S.drag){ $('hR').value = Math.round(S.A * 1000); } $('xR').value = Math.round((S.ix - LA) * 1000); $('zR').value = Math.round(S.iz * 1000); $('uBtn').textContent = S.mm ? 'mm' : 'in'; $('revBtn').classList.toggle('on', S.reveal);
    $('fwBtn').textContent = 'Follow the surface: ' + (S.follow ? 'on' : 'off'); $('fwBtn').classList.toggle('on', S.follow); $('fwBtn').setAttribute('aria-pressed', String(S.follow));
    [...$('mhSeg').children].forEach(b => b.classList.toggle('on', +b.dataset.r === S.r));
    $('ballNote').textContent = 'Ball Ø' + unit(S.r * 2) + (S.mm ? ' mm' : ' in') + '. The tip is universal: top or bottom of the ball, the readout adds or takes off its radius by itself.';
    $('partNote').textContent = NOTES[S.part] + (S.reveal ? ' ' + truthNote() : '');
    $('droNote').textContent = 'Zero while the ball sits on the granite. Preset sets any value you type at the current height, in ' + (S.mm ? 'millimeters.' : 'inches.');
    if (uiUnit !== S.mm){ uiUnit = S.mm; document.querySelectorAll('.nudge').forEach(n => [...n.children].forEach(b => { const k = +b.dataset.k, a = (S.mm ? ['', '.01', '.10', '1.00'] : ['', '.001', '.010', '.100'])[Math.abs(k)]; b.textContent = (k < 0 ? '−' : '+') + a; })); }
    $('hint').textContent = !S.touch ? 'Lower the carriage until the lamp lights, then press Zero here on the granite. Drag to orbit, scroll to zoom.' : S.hit === 'granite' ? 'Touching the granite plate. Press Zero here to set the readout to 0.' : 'Touching the part. Read the height, or slide across it to find the highest or lowest point.';
  }
  setInterval(ui, 90);

  /* ---------- controls ---------- */
  const lowest = (a, b) => Math.min(a, b);
  function setT(v){ S.moving = true; S.T = lim(v, RNG.A[0] - .5, RNG.A[1]); }
  $('hR').addEventListener('input', e => { fineBase = null; setT(+e.target.value / 1000); });
  $('xR').addEventListener('input', e => { S.moving = true; S.tx = +e.target.value / 1000 + LA; }); $('zR').addEventListener('input', e => { S.moving = true; S.tz = +e.target.value / 1000; });
  let fineBase = null, fineAnim = 0;
  $('fineR').addEventListener('input', e => { if (fineBase == null) fineBase = S.touch ? S.A : S.T; setT(fineBase + (+e.target.value) * 1e-4); });
  const fineEnd = () => { fineBase = null; const el = $('fineR'), v0 = +el.value, t0 = performance.now(), my = ++fineAnim; (function s(){ if (my !== fineAnim) return; const q = Math.min(1, (performance.now() - t0) / 260); el.value = Math.round(v0 * (1 - q * q * (3 - 2 * q))); el.dispatchEvent(new Event('mhfine')); if (q < 1) requestAnimationFrame(s); })(); };
  $('fineR').addEventListener('change', fineEnd); $('fineR').addEventListener('pointerdown', () => { fineAnim++; });
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = nud(+b.dataset.k), ax = n.dataset.ax;
    if (ax === 'h') setT((S.touch ? S.A : S.T) + d); else if (ax === 'x') { S.moving = true; S.tx = lim(S.tx + d, RNG.ix[0], RNG.ix[1]); } else { S.moving = true; S.tz = lim(S.tz + d, RNG.iz[0], RNG.iz[1]); } }));
  $('zeroBtn').addEventListener('click', () => { S.z0 = S.A + S.dir * S.r; S.lo = S.hi = null; ui(); });
  const parse = s => { const x = parseFloat(String(s).replace(/[^0-9.\-−]/g, '').replace('−', '-')); return isNaN(x) ? null : S.mm ? x / 25.4 : x; };
  function preset(){ const v = parse($('preIn').value); if (v == null) return; S.z0 = S.A + S.dir * S.r - v; S.lo = S.hi = null; ui(); }
  $('preBtn').addEventListener('click', preset); $('preIn').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter'){ e.preventDefault(); preset(); } });
  $('rstBtn').addEventListener('click', () => { S.lo = S.hi = null; ui(); });
  $('fwBtn').addEventListener('click', () => { S.follow = !S.follow; ui(); });
  $('mhSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.r = +b.dataset.r; S.lo = S.hi = null; ui(); });
  $('partSel').addEventListener('change', e => { if (e.target.value !== S.part) setPart(e.target.value); });
  // Part list preview (js/holo.js): a small hologram of the highlighted part turns beside the open list
  if (window.__holo) window.__holo.attach({ THREE: T, select: $('partSel'),
    caption: (v, t) => [t || v, v === 'bore' ? 'A plate with a bored hole: find its diameter and its center' : v === 'cyl' ? 'A round part on its side: find the top of the cylinder' : 'Three steps: measure each height with the ball'],
    build: v => { const g = new T.Group(), m = new T.MeshBasicMaterial();
      if (v === 'steps' || v === 'cal' || SETS[v]){ const hs = v === 'cal' ? P.cal : SETS[v] || P.steps; for (let i = 0; i < 3; i++) box(TIER[i][1] - TIER[i][0], hs[i], 3, m, (TIER[i][0] + TIER[i][1]) / 2, hs[i] / 2, 0, g); }
      else if (v === 'bore'){ const sh = new T.Shape(); sh.moveTo(-2, 0); sh.lineTo(2, 0); sh.lineTo(2, PH); sh.lineTo(-2, PH); sh.closePath(); const hole = new T.Path(); hole.absarc(0, P.boreC, P.boreD / 2, 0, PI * 2, true); sh.holes.push(hole);
        const geo = new T.ExtrudeGeometry(sh, { depth: PLATE[1] - PLATE[0], bevelEnabled: false, curveSegments: 60 }); geo.rotateY(-PI / 2); g.add(new T.Mesh(geo, m)); }
      else { const R0 = P.cylD / 2, c = cyl(R0, R0, CYL * 2, m, 60, g); c.rotation.x = PI / 2; c.position.set(0, R0, 0); }
      return g; } });
  $('revBtn').addEventListener('click', () => { S.reveal = !S.reveal; ui(); });
  const tu = () => { S.mm = !S.mm; $('preIn').value = S.mm ? '0.000' : '0.0000'; ui(); }; $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });
  renderer.domElement.addEventListener('keydown', e => { const d = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0; if (!d) return; e.preventDefault(); setT((S.touch ? S.A : S.T) + d * (e.shiftKey ? .001 : e.altKey ? .1 : .01)); });

  // the keys on the panel work: digits key in a preset, ENTER or PRESET takes it
  function pressKey(id){
    const k = body.keys.find(q => q.id === id); if (!k) return; k.t = 1;
    if (id[0] === 'd'){ const c = id.slice(1); typed = typed || ''; if (c === '+/-') typed = typed[0] === '-' ? typed.slice(1) : '-' + typed; else if (!(c === '.' && typed.includes('.')) && typed.length < 9) typed += c; $('preIn').value = typed; }
    else if (id === 'clear'){ typed = null; $('preIn').value = S.mm ? '0.000' : '0.0000'; }
    else if (id === 'preset' || id === 'enter'){ preset(); typed = null; }
    else if (id === 'zero'){ typed = null; $('zeroBtn').click(); }
    else if (id === 'unit'){ typed = null; tu(); } else if (id === 'reset') $('rstBtn').click();
  }
  window.__mhKey = pressKey;

  // dragging the carriage or turning the handwheel in the picture (Shift = a tenth of it, for a fine feel)
  const ray = new T.Raycaster();
  const aim = e => { const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); };
  // what is under the pointer: a panel key, the handwheel or the carriage
  function under(e){
    if (document.body.classList.contains('exam')) return null;
    aim(e); const h = ray.intersectObject(inst, true)[0]; if (!h) return null;
    if (h.object.userData.key) return { key: h.object.userData.key };
    for (let o = h.object; o; o = o.parent){ if (o === body.wheel) return { wheel: true }; if (o === carr) return { carr: true }; }
    return null;
  }
  const planeY = e => { aim(e); const n = camera.position.clone().sub(controls.target); n.y = 0; if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize(); const pl = new T.Plane(n, -n.dot(new T.Vector3(S.ix + .6, 0, S.iz))), q = new T.Vector3(); return ray.ray.intersectPlane(pl, q) ? q.y : null; };
  const wheelAng = e => { const r = renderer.domElement.getBoundingClientRect(), p = body.wheel.getWorldPosition(new T.Vector3()).project(camera); return Math.atan2(-(e.clientY - r.top - (1 - p.y) / 2 * r.height), e.clientX - r.left - (p.x + 1) / 2 * r.width); };
  let grab = null;
  gl.addEventListener('pointerdown', e => {
    if (e.button !== 0) return; const u = under(e); if (!u) return;
    if (u.key){ pressKey(u.key); e.preventDefault(); e.stopPropagation(); return; }
    const y = u.wheel ? 0 : planeY(e); if (y == null) return;
    grab = { wheel: !!u.wheel, last: u.wheel ? wheelAng(e) : y, v: S.touch ? S.A : S.T }; S.drag = true; controls.enabled = false;
    try { gl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); e.stopPropagation();
  }, true);
  gl.addEventListener('pointermove', e => {
    if (!grab){ if (!e.buttons){ const u = under(e); renderer.domElement.style.cursor = !u ? '' : u.key ? 'pointer' : u.wheel ? 'grab' : 'ns-resize'; } return; }
    const fine = e.shiftKey ? .1 : 1;
    if (grab.wheel){ const a = wheelAng(e); let d = a - grab.last; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; grab.last = a; grab.v -= d * body.wheelR * fine; }
    else { const y = planeY(e); if (y == null) return; grab.v += (y - grab.last) * fine; grab.last = y; }
    grab.v = lim(grab.v, RNG.A[0] - .5, RNG.A[1]); if (S.touch && Math.abs(grab.v - S.A) > .3) grab.v = S.A + Math.sign(grab.v - S.A) * .3;
    setT(grab.v);
  });
  const drop = () => { if (grab){ grab = null; S.drag = false; controls.enabled = true; } };
  gl.addEventListener('pointerup', drop); gl.addEventListener('pointercancel', drop); gl.addEventListener('lostpointercapture', drop);

  // the test handle and the helpers the walkthrough and Practice use
  const place = o => { S.ix = S.tx = (o.tipx == null ? 1 : o.tipx) + LA; S.iz = S.tz = o.iz || 0; S.A = S.T = o.A == null ? 3 : o.A; S.dir = o.up ? 1 : -1; S.lo = S.hi = null; S.clr = cur(); ui(); };
  const go = o => { S.moving = true; if (o.A != null) S.T = o.A; if (o.tipx != null) S.tx = lim(o.tipx + LA, RNG.ix[0], RNG.ix[1]); if (o.iz != null) S.tz = o.iz; };

  /* ---------- auto measure: raise, move over the granite, touch it and zero, then touch what this part needs, slowly like a real probe ---------- */
  let autoId = 0; S.auto = false;
  const nap = ms => new Promise(r => setTimeout(r, ms));
  function autoStop(){ if (!S.auto) return; S.auto = false; autoId++; ui(); }
  async function autoRun(){
    const my = ++autoId, alive = () => my === autoId, say = m => { $('autoN').textContent = m; }, f0 = S.follow;
    const to = async (o, ms) => { go(o); await nap(80); const t0 = performance.now(); while (alive() && !(still() && !S.moving) && performance.now() - t0 < (ms || 12000)) await nap(40); return alive(); };
    S.auto = true; S.spot = window.__spot ? __spot('microhite', .0001) : 0; S.follow = false; S.lo = S.hi = null; ui();
    try {
      say('Lifting the probe clear and moving over the granite…'); if (!await to({ A: 2.8 })) return; if (!await to({ tipx: .5, iz: 0 })) return;
      say('Lowering slowly onto the granite…'); if (!await to({ A: 0 })) return; if (!S.touch){ say('The ball never touched the granite.'); return; }
      await nap(300); if (!alive()) return; S.self = true; pressKey('zero'); S.self = false; say('Zeroed on the granite. Now the part…'); await nap(500); if (!alive()) return;
      if (ST()){
        const got = [];
        for (let i = 0; i < 3; i++){
          const cx = (TIER[i][0] + TIER[i][1]) / 2; say('Touching step ' + (i + 1) + ' of 3…');
          if (!await to({ A: Math.max(...HS()) + .7 })) return; if (!await to({ tipx: cx + S.px, iz: S.pz })) return; if (!await to({ A: 0 })) return;
          if (!S.touch || S.hit !== 'part'){ say('The ball did not land on step ' + (i + 1) + '.'); return; } await nap(250); if (!alive()) return; got.push(R());
        }
        if (S.part === 'cal'){ say('Calibration check: ' + got.map((v, i) => unit(v) + ' vs ' + unit(HS()[i]) + (Math.abs(v - HS()[i]) <= .0005 ? ' PASS' : ' FAIL')).join(', ') + (S.mm ? ' mm' : ' in') + '. A good gage reads each block within 0.0005. Run it again and the numbers move a hair.'); await to({ A: Math.max(...HS()) + .7 }); return; }
        const hi = Math.max.apply(null, got), lo = Math.min.apply(null, got);
        say('Done. Left to right the steps read ' + got.map(unit).join(', ') + (S.mm ? ' mm' : ' in') + '. Tallest minus lowest: ' + unit(hi - lo) + '. Run it again and the numbers move a hair, like a different spot on a real part.');
        await to({ A: Math.max(...HS()) + .7 });
      } else if (S.part === 'bore'){
        const cx = (PLATE[0] + PLATE[1]) / 2;
        say('Going into the bore…'); if (!await to({ A: P.boreC })) return; if (!await to({ tipx: 0.2, iz: S.pz })) return; if (!await to({ tipx: cx + S.px, iz: S.pz })) return;
        say('Touching the floor of the bore with the bottom of the ball…'); if (!await to({ A: 0 })) return; if (!S.touch){ say('The ball never reached the floor.'); return; } await nap(300); if (!alive()) return; const low = R();
        say('Touching the ceiling with the top of the same ball…'); if (!await to({ A: P.boreC + P.boreD })) return; if (!S.touch){ say('The ball never reached the ceiling.'); return; } await nap(300); if (!alive()) return; const high = R();
        say('Done. Floor ' + sgn(low) + ', ceiling ' + sgn(high) + (S.mm ? ' mm' : ' in') + '. Diameter ' + unit(high - low) + ', center height ' + sgn((high + low) / 2) + '. Run it again and the numbers move a hair.');
        await to({ A: P.boreC });
      } else {
        S.follow = true; say('Over the top of the cylinder…'); if (!await to({ A: P.cylD + .7 })) return; if (!await to({ tipx: CYX - .2 + S.px, iz: S.pz })) return; if (!await to({ A: 0 })) return;
        say('Sliding across the top to find the highest point…');
        for (let k = 0; k <= 20; k++){ if (!await to({ tipx: CYX - .2 + S.px + k * .02, iz: S.pz }, 4000)) return; await nap(60); if (!alive()) return; }
        await nap(250); if (!alive()) return; const top = S.hi == null ? R() : S.hi;
        say('Done. The highest point reads ' + unit(top) + (S.mm ? ' mm' : ' in') + ' above the granite: that is the diameter. Run it again and it moves a hair.');
        await to({ A: P.cylD + .7 });
      }
    } finally { if (alive()){ S.auto = false; S.follow = f0; ui(); } else S.follow = f0; }
  }
  $('autoBtn').addEventListener('click', () => { if (S.auto) autoStop(); else autoRun(); });
  { const pn = $('panel'); if (pn){ pn.addEventListener('input', autoStop, true); pn.addEventListener('click', e => { if (S.auto && !S.self && !e.target.closest('#autoBtn')) autoStop(); }, true); } }
  /* ---------- click face: like the height gage, point at a face of the part and the machine goes there, zeroes on the granite and measures it ---------- */
  let faceMode = false, fDown = null; const faceBtn = $('faceBtn'), noteDef = $('autoN').textContent;
  const faceHL = new T.Mesh(new T.SphereGeometry(.11, 18, 12), new T.MeshBasicMaterial({ color: 0x7dff6b, transparent: true, opacity: .9, depthTest: false })); faceHL.visible = false; faceHL.renderOrder = 20; scene.add(faceHL);
  function faceAt(e){
    if (!partG) return null; aim(e); const h = ray.intersectObject(partG, true)[0]; if (!h || !h.face) return null;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), pw = h.point, p = pw.clone(); p.x -= S.px; p.z -= S.pz;   // p: where it is on the part itself; pw: where it is in the room
    if (ST()){ const i = TIER.findIndex(t => p.x >= t[0] && p.x <= t[1]); return n.y > .7 && i >= 0 ? { kind: 'top', x: p.x + S.px, z: lim(p.z, -1.4, 1.4) + S.pz, h: HS()[i], p: pw } : null; }
    if (S.part === 'bore'){
      if (n.y > .7 && p.y > PH - .02) return { kind: 'top', x: p.x + S.px, z: lim(p.z, -1.4, 1.4) + S.pz, h: PH, p: pw };
      if (p.x > PLATE[0] + .02 && p.x < PLATE[1] - .02 && Math.abs(Math.hypot(p.y - P.boreC, p.z) - P.boreD / 2) < .06) return { kind: p.y < P.boreC ? 'floor' : 'ceiling', p: pw };
      return null;
    }
    return n.y > .5 && p.y > P.cylD * .55 ? { kind: 'cyl', p: pw } : null;
  }
  async function faceRun(tg){
    const my = ++autoId, alive = () => my === autoId, say = m => { $('autoN').textContent = m; }, f0 = S.follow;
    const to = async (o, ms) => { go(o); await nap(80); const t0 = performance.now(); while (alive() && !(still() && !S.moving) && performance.now() - t0 < (ms || 12000)) await nap(40); return alive(); };
    S.auto = true; S.spot = window.__spot ? __spot('microhite', .0001) : 0; S.follow = false; S.lo = S.hi = null; ui();
    try {
      say('Lifting the probe clear and moving over the granite…'); if (!await to({ A: 2.8 })) return; if (!await to({ tipx: .5, iz: 0 })) return;
      say('Lowering slowly onto the granite…'); if (!await to({ A: 0 })) return; if (!S.touch){ say('The ball never touched the granite.'); return; }
      await nap(300); if (!alive()) return; S.self = true; pressKey('zero'); S.self = false; say('Zeroed on the granite. Now the face you picked…'); await nap(500); if (!alive()) return;
      if (tg.kind === 'top'){
        say('Going over the face…'); if (!await to({ A: tg.h + .7 })) return; if (!await to({ tipx: tg.x, iz: tg.z })) return;
        say('Lowering slowly onto the face…'); if (!await to({ A: 0 })) return; if (!S.touch || S.hit !== 'part'){ say('The ball did not land on the part.'); return; } await nap(250); if (!alive()) return;
        say('Done. This face is ' + unit(R()) + (S.mm ? ' mm' : ' in') + ' above the granite. Run it again and the numbers move a hair.'); await to({ A: tg.h + .7 });
      } else if (tg.kind === 'floor' || tg.kind === 'ceiling'){
        const cx = (PLATE[0] + PLATE[1]) / 2; say('Going into the bore…'); if (!await to({ A: P.boreC })) return; if (!await to({ tipx: 0.2, iz: S.pz })) return; if (!await to({ tipx: cx + S.px, iz: S.pz })) return;
        const up = tg.kind === 'ceiling'; say(up ? 'Touching the ceiling with the top of the ball…' : 'Touching the floor with the bottom of the ball…');
        if (!await to({ A: up ? P.boreC + P.boreD : 0 })) return; if (!S.touch){ say('The ball never reached the ' + tg.kind + '.'); return; } await nap(300); if (!alive()) return;
        say('Done. The ' + tg.kind + ' reads ' + sgn(R()) + (S.mm ? ' mm' : ' in') + '. Run it again and the numbers move a hair.'); await to({ A: P.boreC });
      } else {
        S.follow = true; say('Over the top of the cylinder…'); if (!await to({ A: P.cylD + .7 })) return; if (!await to({ tipx: CYX - .2 + S.px, iz: S.pz })) return; if (!await to({ A: 0 })) return;
        say('Sliding across the top to find the highest point…');
        for (let k = 0; k <= 20; k++){ if (!await to({ tipx: CYX - .2 + S.px + k * .02, iz: S.pz }, 4000)) return; await nap(60); if (!alive()) return; }
        await nap(250); if (!alive()) return; const top = S.hi == null ? R() : S.hi;
        say('Done. The highest point reads ' + unit(top) + (S.mm ? ' mm' : ' in') + ' above the granite: that is the diameter. Run it again and it moves a hair.'); await to({ A: P.cylD + .7 });
      }
    } finally { if (alive()){ S.auto = false; S.follow = f0; ui(); } else S.follow = f0; }
  }
  function setFace(v){ faceMode = v; faceBtn.setAttribute('aria-pressed', String(v)); faceBtn.classList.toggle('on', v); faceHL.visible = false; gl.style.cursor = v ? 'crosshair' : ''; if (v){ if (S.auto) autoStop(); $('autoN').textContent = 'Click a flat face of the part, the floor or ceiling of the bore, or the top of the cylinder. The probe goes there, zeroes on the granite and measures it.'; } else if (!S.auto) $('autoN').textContent = noteDef; }
  faceBtn.addEventListener('click', e => { e.stopPropagation(); setFace(!faceMode); });
  gl.addEventListener('pointermove', e => { if (!faceMode || grab || e.buttons || S.auto){ faceHL.visible = false; return; } const t = faceAt(e); faceHL.visible = !!t; if (t) faceHL.position.copy(t.p); gl.style.cursor = t ? 'pointer' : 'crosshair'; });
  gl.addEventListener('pointerdown', e => { fDown = faceMode ? { x: e.clientX, y: e.clientY } : null; });
  gl.addEventListener('pointerup', e => { if (!faceMode || !fDown || Math.hypot(e.clientX - fDown.x, e.clientY - fDown.y) > 5) { fDown = null; return; } fDown = null; const t = faceAt(e); if (t) { faceHL.visible = false; faceRun(t); } else $('autoN').textContent = 'Pick a flat top face, the floor or ceiling of the bore, or the top of the cylinder.'; });
  /* ---------- move the part: grab it and slide it over the granite; the carriage lifts clear first, like the height gage ---------- */
  let pd = null; const dragPl = new T.Plane(new T.Vector3(0, 1, 0), 0), hp = new T.Vector3();
  gl.addEventListener('pointerdown', e => { if (e.button !== 0 || faceMode || !partG) return; aim(e); const h = ray.intersectObject(partG, true)[0]; if (!h) return; autoStop(); controls.enabled = false; try { gl.setPointerCapture(e.pointerId); } catch (er) {} dragPl.constant = -h.point.y; pd = { ox: h.point.x - S.px, oz: h.point.z - S.pz }; S.T = Math.max(S.T, 4.3); gl.style.cursor = 'grabbing'; e.stopPropagation(); }, true);
  gl.addEventListener('pointermove', e => { if (!pd) return; S.T = Math.max(S.T, 4.3); if (S.A < 3.4) return; aim(e); if (!ray.ray.intersectPlane(dragPl, hp)) return; S.px = lim(hp.x - pd.ox, -.9, 1.0); S.pz = lim(hp.z - pd.oz, -2.2, 2.2); }, true);
  const pdEnd = () => { if (!pd) return; pd = null; controls.enabled = true; gl.style.cursor = ''; }; gl.addEventListener('pointerup', pdEnd, true); gl.addEventListener('pointercancel', pdEnd, true);
  window.__mhFace = { faceAt, faceRun, setFace, get on() { return faceMode; } };
  gl.addEventListener('pointerdown', autoStop, true);
  window.__partInfo = () => ({ type: 'microhite', mats: [] });
  window.__mh = { autoRun, autoStop, place, S, P, TIER, PLATE, LS, LA, tick, settle, still, go, R, setPart, meas, cur, truth: () => ({ steps: HS().slice(), boreD: P.boreD, boreC: P.boreC, cylD: P.cylD }), ui, goView, three: { scene, camera, renderer, controls } };

  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  function loop(){ sync(); { const t = sgn(R()), e = $('dNow'); if (e.textContent !== t) e.textContent = t; }    // the readout counts along every frame
    controls.update(); if (sv) sv.step(); camera.updateMatrixWorld(); renderer.render(scene, camera); requestAnimationFrame(loop); }
  // the whole gage (everything but the lights) sits in one group, so the shell can dissolve it away when another tool's tab opens and build it back in
  { const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : null;
    if (Dissolve && Dissolve.tool){ const root = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => root.add(c)); scene.add(root); Dissolve.tool(root, { frame: () => {} }); } }
  showPart(); partG.userData.q = 1; partG.scale.y = 1; S.clr = cur(); size(); ui(); sync(); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__exam = { T, camera, controls, el: renderer.domElement, parts: body.parts.concat([{ n: 'Part being measured', at: () => new T.Vector3(S.part === 'cyl' ? CYX : -3, S.part === 'cyl' ? P.cylD : S.part === 'bore' ? PH : HS()[0], 1), d: 9, t: 'Three practice parts: a stepped block, a plate with a bore and a cylinder on its side. Pick one in the sidebar.' }]), home: () => ({ pos: [11, 11, 30], at: [3, 5.6, 0] }), stop: () => { vTw = null; } };
  window.__phase = 'ready';
})();
