/* CMM, in 3D: a bridge-type coordinate measuring machine with a touch-trigger probe and a ruby ball. Everything is in inches (1 scene unit = 1 inch); the
   readouts can show millimeters (S.mm).  Machine axes: X runs left to right along the bridge, Y runs front to back (the bridge travels), Z runs up. Z = 0 is the
   granite table; the machine reports where the CENTER of the ball is. Machine (X, Y, Z) maps to the scene as (X - 6, Z, 4 - Y).
   The parts are analytic: a signed-distance function says how far a point is from the metal. The ball touches when sdf(center) <= r. The move is bisected back
   to the exact moment sdf = r, the machine stops there, and the point recorded is the surface point  center - r * (unit normal): the ball radius is compensated.
   window.__cmm is the test handle. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), MM = 25.4, TAU = Math.PI * 2;
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  /* ================= the parts (machine inches) ================= */
  const G = {
    table: { x0: -.9, x1: 12.9, y0: -.9, y1: 8.9 },
    block: { x0: .8, x1: 5.8, y0: .8, y1: 4.3, h: 1.5 },
    bore: { cx: 2.3, cy: 2.55, d: 1.25 },
    boss: { cx: 4.5, cy: 2.55, d: 1.0, z1: 2.25 },
    plate: { x0: 6.6, x1: 11.1, y0: 4.8, y1: 7.8, h: .5 },
    holes: [{ cx: 7.9, cy: 5.9, d: .75 }, { cx: 9.5, cy: 7.1, d: .5 }],
    wedge: { x0: 7.0, x1: 9.6, y0: .9, y1: 3.0, z0: .3, ang: 10 },
    sphere: { cx: 11.0, cy: 2.0, z: 1.5, d: .98425, post: .16 }          // the reference sphere (25 mm) the stylus is qualified on
  };
  const G0 = JSON.parse(JSON.stringify(G));
  const boxD = (x, y, z, b) => { const qx = Math.abs(x - (b.x0 + b.x1) / 2) - (b.x1 - b.x0) / 2, qy = Math.abs(y - (b.y0 + b.y1) / 2) - (b.y1 - b.y0) / 2, qz = Math.abs(z - b.h / 2) - b.h / 2;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0); };
  const cylD = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) - r;
  /* signed distance from (x, y, z) to the nearest metal (the table, the block with its bore, the boss, the plate with its holes, the wedge): negative inside */
  function sdf(x, y, z){
    let d = z;                                                         // the granite table top
    const B = G.block; d = Math.min(d, Math.max(boxD(x, y, z, B), -cylD(x, y, G.bore.cx, G.bore.cy, G.bore.d / 2)));
    const bo = G.boss, qr = cylD(x, y, bo.cx, bo.cy, bo.d / 2), hz = (bo.z1 - B.h) / 2, qz = Math.abs(z - (B.h + bo.z1) / 2) - hz;
    d = Math.min(d, Math.hypot(Math.max(qr, 0), Math.max(qz, 0)) + Math.min(Math.max(qr, qz), 0));
    const P = G.plate; let pd = boxD(x, y, z, P); for (const h of G.holes) pd = Math.max(pd, -cylD(x, y, h.cx, h.cy, h.d / 2)); d = Math.min(d, pd);
    const W = G.wedge, a = W.ang * Math.PI / 180;
    d = Math.min(d, Math.max(W.x0 - x, x - W.x1, W.y0 - y, y - W.y1, -z, -(x - W.x0) * Math.sin(a) + (z - W.z0) * Math.cos(a)));
    const Q = G.sphere, qr2 = Math.hypot(x - Q.cx, y - Q.cy);
    d = Math.min(d, Math.hypot(x - Q.cx, y - Q.cy, z - Q.z) - Q.d / 2);                   // the sphere, its post and its foot
    d = Math.min(d, Math.max(qr2 - Q.post, -z, z - Q.z), Math.max(qr2 - .45, -z, z - .16));
    return d;
  }
  const H = 1e-6;
  function grad(x, y, z){ let gx = sdf(x + H, y, z) - sdf(x - H, y, z), gy = sdf(x, y + H, z) - sdf(x, y - H, z), gz = sdf(x, y, z + H) - sdf(x, y, z - H); const l = Math.hypot(gx, gy, gz) || 1; return [gx / l, gy / l, gz / l]; }

  const FEATS = [
    { id: 'bore', name: 'Block bore', type: 'hole', get cx(){ return G.bore.cx; }, get cy(){ return G.bore.cy; }, get d(){ return G.bore.d; }, get top(){ return G.block.h; }, get h(){ return G.block.h; } },
    { id: 'boss', name: 'Block boss', type: 'boss', get cx(){ return G.boss.cx; }, get cy(){ return G.boss.cy; }, get d(){ return G.boss.d; }, get top(){ return G.boss.z1; }, get h(){ return G.boss.z1 - G.block.h; } },
    { id: 'h1', name: 'Plate hole A', type: 'hole', get cx(){ return G.holes[0].cx; }, get cy(){ return G.holes[0].cy; }, get d(){ return G.holes[0].d; }, get top(){ return G.plate.h; }, get h(){ return G.plate.h; } },
    { id: 'h2', name: 'Plate hole B', type: 'hole', get cx(){ return G.holes[1].cx; }, get cy(){ return G.holes[1].cy; }, get d(){ return G.holes[1].d; }, get top(){ return G.plate.h; }, get h(){ return G.plate.h; } }
  ];

  /* ================= state ================= */
  const S = { mm: false, rmm: 2, r: 2 / MM, x: 6, y: 4, z: 6, tx: 6, ty: 4, tz: 6, vx: 0, vy: 0, vz: 0, vcap: 3, vjog: 3, acc: 12, touching: false, touchN: 0, lampAt: -1e9,
    pts: [], nid: 1, res: null, msg: '', auto: false, autoMsg: '', ptsVer: 0, qual: {}, log: [] };
  const RANGE = { x: [0, 12], y: [0, 8], z: [0, 7] };
  const PROBE_V = .12, PREHIT = .1, BACK_V = .25;          // inches per second: the last .1 in to the metal at about 3 mm/s, and the back-off after a touch
  const fl = v => S.mm ? (v * MM).toFixed(3) : v.toFixed(4), un = () => S.mm ? 'mm' : 'in', fu = v => fl(v) + ' ' + un(), sg = v => (v >= 0 ? '+' : '−') + fl(Math.abs(v));

  /* ================= 3D scene ================= */
  const T3 = T, gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = window.__orthoCam ? window.__orthoCam(T, 32, 1, .05, 200) : new T.PerspectiveCamera(32, 1, .05, 200); camera.position.set(18, 16, 46);
  const controls = new T.OrbitControls(camera, renderer.domElement); if (camera.__orthoAttach) camera.__orthoAttach(controls);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;
  const ballWorld = () => [S.x - 6, S.z, 4 - S.y];
  const VIEWS = {
    iso: () => ({ pos: [18, 16, 46], at: [1.4, 3.5, 0] }),
    tip: () => { const b = ballWorld(); return { pos: [b[0] + 1.3, b[1] + .75, b[2] + 1.9], at: [b[0], b[1] + .15, b[2]] }; },
    part: () => ({ pos: [0, 10.5, 13.5], at: [0, .3, .2] }),
    top: () => ({ pos: [0, 24, 2.2], at: [0, 0, .2] })
  };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const f = VIEWS[k]; if (!f) return; const v = f(); vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / 800), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  window.__goView = goView; controls.target.set(1.4, 3.5, 0); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = .35; controls.maxDistance = 80; controls.maxPolarAngle = Math.PI * .62;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(40, 40, 40), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(24, 8, new T.Color(6, 6, 6), [0, 18, 4]); panel(6, 14, new T.Color(3.5, 3.6, 3.8), [-18, 5, 8]); panel(6, 16, new T.Color(2.2, 2.4, 2.8), [18, 4, -6]); panel(14, 3, new T.Color(3, 3, 3), [0, 2, 18]); panel(40, 40, new T.Color(.05, .05, .06), [0, -19, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(6, 16, 12); scene.add(key); const rim = new T.DirectionalLight(0xbcd4ff, .5); rim.position.set(-9, 8, -9); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .35));
  const steel = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });
  const add = (g, w, h, d, mat, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };

  // textures: speckled granite, and a glass scale with ticks
  const graniteTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#2b2f36'; x.fillRect(0, 0, 512, 512);
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++){ const v = 20 + rnd() * 90 | 0, r = .5 + rnd() * 1.5; x.fillStyle = 'rgba(' + v + ',' + (v + 3) + ',' + (v + 8) + ',' + (.25 + rnd() * .5) + ')'; x.beginPath(); x.arc(rnd() * 512, rnd() * 512, r, 0, TAU); x.fill(); }
    for (let i = 0; i < 1400; i++){ x.fillStyle = 'rgba(200,205,215,' + (.1 + rnd() * .25) + ')'; x.fillRect(rnd() * 512, rnd() * 512, 1.2, 1.2); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; })();
  const scaleTex = (() => { const c = document.createElement('canvas'); c.width = 2048; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#10151d'; x.fillRect(0, 0, 2048, 32); x.fillStyle = '#9fb2cf';
    for (let i = 0; i < 2048; i += 8){ const big = (i / 8) % 10 === 0; x.fillRect(i, 32 - (big ? 20 : 11), 2, big ? 20 : 11); }
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; })();
  const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); })();

  /* ---------- the machine is built in js/cmm-body.js ---------- */
  /* ---------- the parts on the table (built in machine coordinates, then turned upright) ---------- */
  const partRoot = new T.Group(); partRoot.rotation.x = -Math.PI / 2; partRoot.position.set(-6, 0, 4); scene.add(partRoot);
  const pMat = { block: steel(0xb5bcc8, .88, .36), boss: steel(0xc3c9d3, .9, .3), plate: steel(0x8d95a2, .85, .4), wedge: steel(0xa4abb7, .9, .28) };
  let partMeshes = [];
  const extrude = (shape, depth, mat) => { const bev = .012, g = new T.ExtrudeGeometry(shape, { depth: depth - 2 * bev, bevelEnabled: true, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 2, curveSegments: 96 }); g.translate(0, 0, bev); return new T.Mesh(g, mat); };
  const rectShape = (b, holes) => { const s = new T.Shape(); s.moveTo(b.x0, b.y0); s.lineTo(b.x1, b.y0); s.lineTo(b.x1, b.y1); s.lineTo(b.x0, b.y1); s.closePath(); holes.forEach(h => { const p = new T.Path(); p.absarc(h.cx, h.cy, h.d / 2, 0, TAU, true); s.holes.push(p); }); return s; };
  function buildParts(){
    partMeshes.forEach(m => { partRoot.remove(m); m.geometry.dispose(); }); partMeshes = [];
    const B = G.block, bm = extrude(rectShape(B, [G.bore]), B.h, pMat.block); partRoot.add(bm); partMeshes.push(bm);
    const bo = G.boss, cg = new T.CylinderGeometry(bo.d / 2, bo.d / 2, bo.z1 - B.h, 96), cm = new T.Mesh(cg, pMat.boss); cm.rotation.x = Math.PI / 2; cm.position.set(bo.cx, bo.cy, (B.h + bo.z1) / 2); partRoot.add(cm); partMeshes.push(cm);
    const P = G.plate, pm = extrude(rectShape(P, G.holes), P.h, pMat.plate); partRoot.add(pm); partMeshes.push(pm);
    const W = G.wedge, tn = Math.tan(W.ang * Math.PI / 180), ws = new T.Shape(); ws.moveTo(W.x0, 0); ws.lineTo(W.x1, 0); ws.lineTo(W.x1, W.z0 + (W.x1 - W.x0) * tn); ws.lineTo(W.x0, W.z0); ws.closePath();
    const wg = new T.ExtrudeGeometry(ws, { depth: W.y1 - W.y0, bevelEnabled: false }); wg.rotateX(Math.PI / 2); wg.translate(0, W.y1, 0); const wm = new T.Mesh(wg, pMat.wedge); partRoot.add(wm); partMeshes.push(wm);
  }
  buildParts();
  const body = window.__cmmBody(T, { scene, partRoot, G, graniteTex, scaleTex, blobTex }), { machine, bridge, car, ram } = body;
  const setBallMesh = () => body.setBall(S.r);
  setBallMesh();
  // little engraved-looking labels are left out on purpose: the user has to measure, not read

  /* ---------- contact dots, the fitted circle ---------- */
  const dotMat = new T.MeshBasicMaterial({ color: 0xffb020 }), dotMat2 = new T.MeshBasicMaterial({ color: 0x4bd1ff }), dotOff = new T.MeshBasicMaterial({ color: 0x6b7385 });
  const dotG = new T.SphereGeometry(1, 14, 10); let dots = {}, ring = null, link = null;
  function syncMarks(){
    const live = new Set(S.pts.map(p => p.id)); Object.keys(dots).forEach(k => { if (!live.has(+k)){ partRoot.remove(dots[k]); delete dots[k]; } });
    S.pts.forEach(p => { let m = dots[p.id]; if (!m){ m = dots[p.id] = new T.Mesh(dotG, dotMat); partRoot.add(m); } m.position.set(p.x, p.y, p.z); m.scale.setScalar(p.k === 'c' ? .045 : .03); m.material = !p.on ? dotOff : p.k === 'c' ? dotMat2 : dotMat; });
  }
  function drawRing(res){
    if (ring){ partRoot.remove(ring); ring.geometry.dispose(); ring = null; } if (link){ partRoot.remove(link); link.geometry.dispose(); link = null; }
    if (res && res.kind === 'circle'){ const a = []; for (let i = 0; i <= 96; i++){ const t = i / 96 * TAU; a.push(new T.Vector3(res.cx + Math.cos(t) * res.d / 2, res.cy + Math.sin(t) * res.d / 2, res.z + .004)); }
      ring = new T.Line(new T.BufferGeometry().setFromPoints(a), new T.LineBasicMaterial({ color: 0x4bd1ff })); partRoot.add(ring); }
    if (res && res.kind === 'dist'){ link = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(res.a.x, res.a.y, res.a.z), new T.Vector3(res.b.x, res.b.y, res.b.z)]), new T.LineBasicMaterial({ color: 0x4bd1ff })); partRoot.add(link); }
  }

  /* ================= the machine moving ================= */
  const pos = () => [S.x, S.y, S.z];
  function stopAxes(){ S.vx = S.vy = S.vz = 0; S.tx = S.x; S.ty = S.y; S.tz = S.z; }
  function recordTouch(){
    const d = sdf(S.x, S.y, S.z), n = grad(S.x, S.y, S.z);
    // the contact point on the metal: the ball center minus the way back to the surface (the ball radius, compensated)
    const p = { id: S.nid++, k: 't', x: S.x - n[0] * d, y: S.y - n[1] * d, z: S.z - n[2] * d, bx: S.x, by: S.y, bz: S.z, r: S.r, nx: n[0], ny: n[1], nz: n[2], on: true };
    S.pts.push(p); S.touchN++; S.touching = true; S.lampAt = performance.now(); S.ptsVer++; S.msg = ''; return p;
  }
  function tick(dt){
    dt = Math.min(dt, .05);
    const ex = S.tx - S.x, ey = S.ty - S.y, ez = S.tz - S.z, L = Math.hypot(ex, ey, ez), sp = Math.hypot(S.vx, S.vy, S.vz);
    let ux = 0, uy = 0, uz = 0, vd = 0; S.slow = false;
    if (L > 1e-6){
      ux = ex / L; uy = ey / L; uz = ez / L; vd = Math.min(S.vcap, Math.sqrt(2 * S.acc * L));
      const dd = sdf(S.x, S.y, S.z) - S.r;                                             // slow right down as the ball nears the metal, as a probing head does
      if (dd < 1.5){ const n = grad(S.x, S.y, S.z); if (ux * n[0] + uy * n[1] + uz * n[2] < -.05){ vd = Math.min(vd, PROBE_V + Math.max(0, dd - PREHIT) * 1.4); S.slow = dd < .3; } }
    }
    if (S.slow && sp > vd){ const k = vd / sp; S.vx *= k; S.vy *= k; S.vz *= k; }            // the probing speed is a hard limit, not something to coast down to
    let dvx = ux * vd - S.vx, dvy = uy * vd - S.vy, dvz = uz * vd - S.vz; const dl = Math.hypot(dvx, dvy, dvz), mx = S.acc * dt;
    if (dl > mx){ const k = mx / dl; dvx *= k; dvy *= k; dvz *= k; } S.vx += dvx; S.vy += dvy; S.vz += dvz;
    let mxv = S.vx * dt, myv = S.vy * dt, mzv = S.vz * dt; const ml = Math.hypot(mxv, myv, mzv);
    if (L < 2e-5 && sp < .02){ S.x = S.tx; S.y = S.ty; S.z = S.tz; S.vx = S.vy = S.vz = 0; }
    else if (ml >= L - 1e-9 && ux * S.vx + uy * S.vy + uz * S.vz > 0){ mxv = ex; myv = ey; mzv = ez; S.vx = S.vy = S.vz = 0; moveBy(mxv, myv, mzv, true); }
    else if (ml > 0) moveBy(mxv, myv, mzv, false);
    // free of the metal again once the ball is clear of it by a hair
    if (S.touching && sdf(S.x, S.y, S.z) > S.r + .0006) S.touching = false;
    S.x = lim(S.x, RANGE.x[0], RANGE.x[1]); S.y = lim(S.y, RANGE.y[0], RANGE.y[1]); S.z = lim(S.z, RANGE.z[0], RANGE.z[1]);
    autoTick();
  }
  function moveBy(dx, dy, dz, arrive){
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz) / .003));
    for (let i = 0; i < n; i++){
      const x0 = S.x, y0 = S.y, z0 = S.z, x1 = x0 + dx / n, y1 = y0 + dy / n, z1 = z0 + dz / n, d0 = sdf(x0, y0, z0), d1 = sdf(x1, y1, z1);
      if (d1 < S.r - 1e-9){
        if (S.touching || d0 < S.r - 1e-9){                                             // already touching: sliding away is fine, pushing in is not
          if (d1 < d0 - 1e-9){ S.touching = true; stopAxes(); return; }
        } else {                                                                        // free -> touching: find the exact moment (bisect), stop there, record the point
          let lo = 0, hi = 1; for (let k = 0; k < 44; k++){ const m = (lo + hi) / 2; if (sdf(x0 + (x1 - x0) * m, y0 + (y1 - y0) * m, z0 + (z1 - z0) * m) >= S.r) lo = m; else hi = m; }
          S.x = x0 + (x1 - x0) * lo; S.y = y0 + (y1 - y0) * lo; S.z = z0 + (z1 - z0) * lo; stopAxes(); recordTouch(); return;
        }
      }
      S.x = x1; S.y = y1; S.z = z1;
    }
    if (arrive){ /* landed on the target */ }
  }
  // a target set from outside (sliders, nudges, the tour): the machine goes there at its own pace
  function set(ax, v, cap){ v = lim(v, RANGE[ax][0], RANGE[ax][1]); S['t' + ax] = v; S.vcap = cap || S.vjog; }
  function goto(x, y, z, cap){ if (x != null) set('x', x, cap); if (y != null) set('y', y, cap); if (z != null) set('z', z, cap); }
  function manual(){ if (S.auto) stopAuto('Stopped.'); }
  function pushOut(){ const d = sdf(S.x, S.y, S.z); if (d < S.r){ const n = grad(S.x, S.y, S.z), k = S.r - d + .002; S.x += n[0] * k; S.y += n[1] * k; S.z += n[2] * k; stopAxes(); S.touching = true; } }
  const note = t => { S.log.push(t); if (S.log.length > 30) S.log.shift(); };
  function setBall(mm){ S.rmm = mm; S.r = mm / MM; setBallMesh(); pushOut(); ui(); }

  /* ================= the measurements ================= */
  const touchPts = () => S.pts.filter(p => p.k === 't' && p.on);
  function fitCircle(P){                                                              // algebraic least-squares circle (Kasa): exact for points that lie on a circle
    const n = P.length; if (n < 3) return null; let mx = 0, my = 0; P.forEach(p => { mx += p.x; my += p.y; }); mx /= n; my /= n;
    let Suu = 0, Suv = 0, Svv = 0, Suuu = 0, Svvv = 0, Suvv = 0, Svuu = 0;
    P.forEach(p => { const u = p.x - mx, v = p.y - my; Suu += u * u; Suv += u * v; Svv += v * v; Suuu += u * u * u; Svvv += v * v * v; Suvv += u * v * v; Svuu += v * u * u; });
    const det = Suu * Svv - Suv * Suv; if (Math.abs(det) < 1e-12 * Math.max(1, Suu * Suu)) return null;
    const b1 = .5 * (Suuu + Suvv), b2 = .5 * (Svvv + Svuu), uc = (b1 * Svv - b2 * Suv) / det, vc = (Suu * b2 - Suv * b1) / det, r = Math.sqrt(uc * uc + vc * vc + (Suu + Svv) / n);
    const cx = mx + uc, cy = my + vc; let lo = 1e9, hi = -1e9; P.forEach(p => { const e = Math.hypot(p.x - cx, p.y - cy) - r; lo = Math.min(lo, e); hi = Math.max(hi, e); });
    return { cx, cy, r, d: 2 * r, form: hi - lo };
  }
  function fitPlane(P){                                                               // exact plane through three points: Z at their middle, and the tilt
    if (P.length < 3) return null; const a = P[P.length - 3], b = P[P.length - 2], c = P[P.length - 1];
    let nx = (b.y - a.y) * (c.z - a.z) - (b.z - a.z) * (c.y - a.y), ny = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z), nz = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
    const l = Math.hypot(nx, ny, nz); if (l < 1e-9 || Math.abs(nz) < 1e-9) return null; if (nz < 0){ nx = -nx; ny = -ny; nz = -nz; }
    return { z: (a.z + b.z + c.z) / 3, cxm: (a.x + b.x + c.x) / 3, cym: (a.y + b.y + c.y) / 3, tilt: Math.acos(nz / l) * 180 / Math.PI, sx: -nx / nz, sy: -ny / nz, pts: [a, b, c] };
  }
  const say = (t, kind) => { S.msg = t; S.msgKind = kind || ''; ui(); };
  function clearPts(){ S.pts = []; S.res = null; S.touching = S.touching; S.ptsVer++; drawRing(null); S.msg = ''; ui(); }
  function doCircle(ids){
    const P = ids ? S.pts.filter(p => ids.includes(p.id)) : touchPts(); const f = fitCircle(P);
    if (!f){ say(P.length < 3 ? 'A circle needs 3 or more touch points that are switched on. You have ' + P.length + '.' : 'Those points lie in a straight line, so there is no circle.', 'warn'); return null; }
    const z = P.reduce((s, p) => s + p.z, 0) / P.length; P.forEach(p => { p.on = false; });
    const c = { id: S.nid++, k: 'c', x: f.cx, y: f.cy, z, d: f.d, on: true }; S.pts.push(c); S.ptsVer++;
    S.res = { kind: 'circle', n: P.length, cx: f.cx, cy: f.cy, d: f.d, r: f.r, z, form: f.form }; S.msg = ''; note('CIRCLE  Ø ' + fl(f.d) + '   X ' + fl(f.cx) + '   Y ' + fl(f.cy)); drawRing(S.res); ui(); return S.res;
  }
  function doPlane(){
    const P = touchPts(); if (P.length < 3){ say('A plane needs 3 touch points that are switched on. You have ' + P.length + '.', 'warn'); return null; }
    const f = fitPlane(P); if (!f){ say('Those 3 points lie in a straight line (or stand on a wall), so there is no plane to level.', 'warn'); return null; }
    f.pts.forEach(p => { p.on = false; }); S.ptsVer++; S.res = { kind: 'plane', z: f.z, tilt: f.tilt, sx: f.sx, sy: f.sy, cxm: f.cxm, cym: f.cym }; S.msg = ''; note('PLANE   Z ' + fl(f.z) + '   tilt ' + f.tilt.toFixed(3) + '°'); drawRing(null); ui(); return S.res;
  }
  function doDist(){
    const P = S.pts.filter(p => p.on); if (P.length < 2){ say('Distance needs 2 points that are switched on. You have ' + P.length + '.', 'warn'); return null; }
    const a = P[P.length - 2], b = P[P.length - 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    S.res = { kind: 'dist', dx, dy, dz, d3: Math.hypot(dx, dy, dz), dxy: Math.hypot(dx, dy), a, b }; S.msg = ''; note('DIST    ' + fl(S.res.d3) + '   ΔX ' + sg(dx) + '   ΔY ' + sg(dy)); drawRing(S.res); ui(); return S.res;
  }

  /* ---------- qualifying the stylus: a sphere fitted to the ball-center positions is the reference sphere plus the ball's own radius ---------- */
  function fitSphere(P){                                                              // least squares: x² + y² + z² = a x + b y + c z + k, about the mean
    const n = P.length; if (n < 4) return null; const m = [0, 0, 0]; P.forEach(p => { m[0] += p[0] / n; m[1] += p[1] / n; m[2] += p[2] / n; });
    const A = [0, 1, 2, 3].map(() => [0, 0, 0, 0, 0]);
    P.forEach(p => { const u = p[0] - m[0], v = p[1] - m[1], w = p[2] - m[2], row = [u, v, w, 1], rhs = u * u + v * v + w * w; for (let i = 0; i < 4; i++){ for (let j = 0; j < 4; j++) A[i][j] += row[i] * row[j]; A[i][4] += row[i] * rhs; } });
    for (let c = 0; c < 4; c++){ let b = c; for (let r = c + 1; r < 4; r++) if (Math.abs(A[r][c]) > Math.abs(A[b][c])) b = r; if (Math.abs(A[b][c]) < 1e-12) return null; const t = A[c]; A[c] = A[b]; A[b] = t;
      for (let r = 0; r < 4; r++){ if (r === c) continue; const f = A[r][c] / A[c][c]; for (let j = c; j < 5; j++) A[r][j] -= f * A[c][j]; } }
    const s = [0, 1, 2, 3].map(i => A[i][4] / A[i][i]), c = [s[0] / 2, s[1] / 2, s[2] / 2], R = Math.sqrt(s[3] + c[0] * c[0] + c[1] * c[1] + c[2] * c[2]);
    const cc = [c[0] + m[0], c[1] + m[1], c[2] + m[2]]; let lo = 1e9, hi = -1e9; P.forEach(p => { const e = Math.hypot(p[0] - cc[0], p[1] - cc[1], p[2] - cc[2]) - R; lo = Math.min(lo, e); hi = Math.max(hi, e); });
    return { cx: cc[0], cy: cc[1], cz: cc[2], R, form: hi - lo };
  }
  function doSphere(ids){
    const P = S.pts.filter(p => ids.includes(p.id)), f = fitSphere(P.map(p => [p.bx, p.by, p.bz])); if (!f){ say('The sphere needs 5 touches spread over it.', 'warn'); return null; }
    const ball = 2 * (f.R - G.sphere.d / 2); P.forEach(p => { p.on = false; }); S.ptsVer++;
    S.res = { kind: 'sphere', ball, cx: f.cx, cy: f.cy, cz: f.cz, form: f.form, n: P.length }; S.qual[S.rmm] = ball; S.msg = '';
    note('STYLUS  ball Ø ' + fl(ball) + '   form ' + fl(f.form)); drawRing(null); ui(); return S.res;
  }

  /* ---------- Auto measure bore (and boss): the machine drives it, four touches ---------- */
  let auto = null;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function qualify(){
    S.msgProg = false; stopAuto(); manual(); S.pts.forEach(p => { if (p.k === 't') p.on = false; }); S.ptsVer++;
    const Q = G.sphere, R = Q.d / 2, zS = 3.4, q = [{ z: zS, v: 6 }, { x: Q.cx, y: Q.cy, z: zS, v: 6 }, { x: Q.cx, y: Q.cy, z: Q.z + R - .1, probe: true }, { z: zS, v: 6 }];
    DIRS.forEach(d => { const sx = Q.cx + d[0] * (R + .4), sy = Q.cy + d[1] * (R + .4); q.push({ x: sx, y: sy, z: zS, v: 6 }, { x: sx, y: sy, z: Q.z, v: 3 }, { x: Q.cx + d[0] * (R - .1), y: Q.cy + d[1] * (R - .1), probe: true }, { x: sx, y: sy, v: 2 }, { z: zS, v: 6 }); });
    auto = { q, i: -1, f: { name: 'Reference sphere' }, id0: S.nid, sphere: true, n: 5, touches: 0 }; S.auto = true; S.autoMsg = 'Qualifying the stylus on the reference sphere…'; ui();
  }
  function startAuto(opts){
    S.msgProg = false; opts = opts || {}; const f = FEATS.find(x => x.id === (opts.id || $('featSel').value)); if (!f) return; stopAuto(); manual();
    S.pts.forEach(p => { if (p.k === 't') p.on = false; }); S.ptsVer++;
    const R = f.d / 2, zS = 3.4, zP = f.top - Math.min(.3, f.h / 2), q = []; q.push({ z: zS, v: 6 });
    if (f.type === 'hole'){
      q.push({ x: f.cx, y: f.cy, z: zS, v: 6 }); q.push({ x: f.cx, y: f.cy, z: zP, v: 2 });
      DIRS.forEach(d => { q.push({ x: f.cx + d[0] * (R + .1), y: f.cy + d[1] * (R + .1), probe: true }); q.push({ x: f.cx, y: f.cy, v: 2 }); });
      q.push({ z: zS, v: 6 });
    } else {
      DIRS.forEach(d => { const sx = f.cx + d[0] * (R + .5), sy = f.cy + d[1] * (R + .5); q.push({ x: sx, y: sy, z: zS, v: 6 }); q.push({ x: sx, y: sy, z: zP, v: 2 }); q.push({ x: f.cx + d[0] * (R - .1), y: f.cy + d[1] * (R - .1), probe: true }); q.push({ x: sx, y: sy, v: 2 }); q.push({ z: zS, v: 6 }); });
    }
    auto = { q, i: -1, f, id0: S.nid, fit: opts.fit !== false, n: 4, touches: 0 }; S.auto = true; S.autoMsg = 'Measuring ' + f.name.toLowerCase() + '…'; ui();
  }
  function stopAuto(msg){ if (!auto && !S.auto) return; auto = null; S.auto = false; stopAxes(); S.autoMsg = msg || ''; ui(); }
  const arrived = () => Math.hypot(S.tx - S.x, S.ty - S.y, S.tz - S.z) < 1e-4 && Math.hypot(S.vx, S.vy, S.vz) < 1e-3;
  function autoTick(){
    if (!auto) return; let st = auto.q[auto.i];
    const begin = () => { st = auto.q[auto.i]; if (!st){ finishAuto(); return; } if (st.run){ if (st.run() === false) return; auto.i++; begin(); return; } if (auto.prog && st.line){ S.autoMsg = 'Line ' + st.line + ': ' + st.src; ui(); } const v = st.probe ? .6 : st.back ? BACK_V : Math.min(st.v || 4, 4); S.vcap = v; auto.t0 = S.touchN; goto(st.x, st.y, st.z, v); if (st.probe && !auto.prog){ S.autoMsg = 'Touch ' + (auto.touches + 1) + ' of ' + auto.n + '…'; ui(); } };
    if (auto.i < 0){ auto.i = 0; begin(); return; }
    if (st.probe){
      if (S.touchN > auto.t0){ const p = S.pts[S.pts.length - 1];                          // back off slowly along the surface normal before travelling
        auto.touches++; auto.q.splice(auto.i + 1, 0, { x: S.x + p.nx * PREHIT, y: S.y + p.ny * PREHIT, z: S.z + p.nz * PREHIT, back: true }); auto.i++; begin(); }
      else if (arrived()){ const f = auto.f; if (auto.prog){ stopAuto('Line ' + st.line + ': the ball touched nothing, so there is no point. Check where the program moves it.'); return; } stopAuto('No contact: the ' + f.name.toLowerCase() + ' is not where the program expects it.'); }
    } else if (auto.prog && S.touchN > auto.t0 && !st.back){ stopAuto('Line ' + st.line + ': the ball ran into the part while moving, so the machine stopped. Raise Z first.'); }
    else if (arrived()){ auto.i++; begin(); }
  }
  function finishAuto(){
    if (auto.prog){ S.autoMsg = 'Program finished.' + (auto.checks && auto.checks.length ? ' ' + auto.checks.join(' ') : ''); auto = null; S.auto = false; ui(); return; }
    const a = auto; auto = null; S.auto = false; const ids = S.pts.filter(p => p.k === 't' && p.id >= a.id0).map(p => p.id);
    if (a.sphere){ const q = doSphere(ids); S.autoMsg = q ? 'Done: stylus qualified, ball Ø ' + fu(q.ball) + '.' : 'The fit failed.'; ui(); return; }
    // no two probings agree to the last tenth: this run's own size, and a whisker of scatter on every touch
    { const off = window.__spot ? __spot('cmm', .0001) : 0; S.pts.forEach(p => { if (p.k !== 't' || ids.indexOf(p.id) < 0) return; const dx = p.x - a.f.cx, dy = p.y - a.f.cy, r = Math.hypot(dx, dy) || 1, d = off / 2 + (Math.random() - .5) * .00004; p.x += dx / r * d; p.y += dy / r * d; }); S.ptsVer++; }
    if (!a.fit){ S.autoMsg = 'Done: ' + ids.length + ' touch points taken.'; ui(); return; }
    const r = doCircle(ids); S.autoMsg = r ? 'Done: Ø ' + fu(r.d) + ' at X ' + fl(r.cx) + ', Y ' + fl(r.cy) + '.' : 'The fit failed.'; ui();
  }


  /* ================= programs: a short text the machine reads and runs ================= */
  const PROGS = {
    bore: { name: 'Block bore: four touches and a circle', text: ['; Block bore: go over it, down inside, touch four walls, fit a circle', 'MOVE Z 3.4', 'MOVE X 2.3 Y 2.55', 'MOVE Z 1.2', 'TOUCH X+ 0.8', 'TOUCH X- 0.8', 'TOUCH Y+ 0.8', 'TOUCH Y- 0.8', 'CIRCLE 4', 'CHECK 1.25 0.002', 'MOVE Z 3.4'].join('\n') },
    holes: { name: 'Plate holes A and B: distance between centers', text: ['; Plate hole A, then hole B, then the distance between their centers', 'MOVE Z 3.4', 'MOVE X 7.9 Y 5.9', 'MOVE Z 0.25', 'TOUCH X+ 0.6', 'TOUCH X- 0.6', 'TOUCH Y+ 0.6', 'TOUCH Y- 0.6', 'CIRCLE 4', 'MOVE Z 3.4', 'MOVE X 9.5 Y 7.1', 'MOVE Z 0.25', 'TOUCH X+ 0.5', 'TOUCH X- 0.5', 'TOUCH Y+ 0.5', 'TOUCH Y- 0.5', 'CIRCLE 4', 'MOVE Z 3.4', 'DIST', 'CHECK 2 0.003'].join('\n') },
    plane: { name: 'Plate top: three touches and a plane', text: ['; Three touches down on the plate top, then the plane through them', 'MOVE Z 3.4', 'MOVE X 7.0 Y 5.2', 'TOUCH Z- 3.5', 'MOVE X 10.5 Y 5.2', 'TOUCH Z- 3.5', 'MOVE X 10.5 Y 7.5', 'TOUCH Z- 3.5', 'PLANE', 'CHECK 0.5 0.002'].join('\n') },
    boss: { name: 'Block boss: four touches from outside', text: ['; The boss is outside-in: touch each side from outside, then fit a circle. Its true diameter is 1.000','MOVE Z 3.4','MOVE X 3.3 Y 2.55','MOVE Z 1.9','TOUCH X+ 0.9','MOVE Z 3.4','MOVE X 5.7','MOVE Z 1.9','TOUCH X- 0.9','MOVE Z 3.4','MOVE X 4.5 Y 1.5','MOVE Z 1.9','TOUCH Y+ 0.9','MOVE Z 3.4','MOVE Y 3.6','MOVE Z 1.9','TOUCH Y- 0.9','CIRCLE 4','CHECK 1 0.002','MOVE Z 3.4'].join('\n') },
    bore8: { name: 'Block bore: eight touches, two on each wall', text: ['; Two touches on each wall of the bore, then one circle through all eight','MOVE Z 3.4','MOVE X 2.3 Y 2.25','MOVE Z 1.2','TOUCH X+ 0.8','TOUCH X- 0.8','MOVE Y 2.85','TOUCH X+ 0.8','TOUCH X- 0.8','MOVE X 2.0 Y 2.55','TOUCH Y+ 0.8','TOUCH Y- 0.8','MOVE X 2.6','TOUCH Y+ 0.8','TOUCH Y- 0.8','CIRCLE 8','CHECK 1.25 0.002','MOVE Z 3.4'].join('\n') },
    holeA: { name: 'Plate hole A: four touches and a circle', text: ['; Plate hole A, true diameter 0.750','MOVE Z 3.4','MOVE X 7.9 Y 5.9','MOVE Z 0.25','TOUCH X+ 0.6','TOUCH X- 0.6','TOUCH Y+ 0.6','TOUCH Y- 0.6','CIRCLE 4','CHECK 0.75 0.002','MOVE Z 3.4'].join('\n') },
    holeB: { name: 'Plate hole B: four touches and a circle', text: ['; Plate hole B, true diameter 0.500: the small one','MOVE Z 3.4','MOVE X 9.5 Y 7.1','MOVE Z 0.25','TOUCH X+ 0.5','TOUCH X- 0.5','TOUCH Y+ 0.5','TOUCH Y- 0.5','CIRCLE 4','CHECK 0.5 0.002','MOVE Z 3.4'].join('\n') },
    blocktop: { name: 'Block top: three touches and a plane', text: ['; Three touches down on the top of the block, clear of the bore and the boss, then the plane. The top is 1.500 above the table','MOVE Z 3.4','MOVE X 1.2 Y 1.3','TOUCH Z- 3.5','MOVE X 5.4 Y 1.3','TOUCH Z- 3.5','MOVE X 5.4 Y 3.9','TOUCH Z- 3.5','PLANE','CHECK 1.5 0.002','MOVE Z 3.4'].join('\n') },
    bosstop: { name: 'Boss top: three touches and a plane', text: ['; Three touches down on the top of the boss. It stands 0.750 above the block, 2.250 above the table','MOVE Z 3.4','MOVE X 4.3 Y 2.4','TOUCH Z- 1.5','MOVE X 4.7 Y 2.4','TOUCH Z- 1.5','MOVE X 4.5 Y 2.8','TOUCH Z- 1.5','PLANE','CHECK 2.25 0.002','MOVE Z 3.4'].join('\n') }
  };
  // text -> list of steps the auto-measure engine can drive (or an error that names the line)
  function parseProg(text){
    const q = [], lines = text.split('\n'); let vx = S.x, vy = S.y, vz = S.z;
    const num = t => { const v = parseFloat(t); return isFinite(v) && /^[-+]?[0-9.]+$/.test(t) ? v : null; };
    for (let i = 0; i < lines.length; i++){
      const src = lines[i].split(';')[0].trim(); if (!src) continue;
      const w = src.toUpperCase().split(' ').filter(Boolean), cmd = w[0], line = i + 1, bad = m => ({ err: 'Line ' + line + ': ' + m });
      if (cmd === 'MOVE'){
        const t = { x: null, y: null, z: null }; if (w.length < 3 || w.length % 2 === 0) return bad('MOVE wants axes and numbers, like MOVE X 2.3 Y 2.55 Z 3.4.');
        for (let k = 1; k < w.length; k += 2){ const ax = w[k].toLowerCase(), v = num(w[k + 1]); if (!(ax in t)) return bad('"' + w[k] + '" is not an axis. Use X, Y or Z.'); if (v == null) return bad('"' + w[k + 1] + '" is not a number.'); if (v < RANGE[ax][0] || v > RANGE[ax][1]) return bad(ax.toUpperCase() + ' ' + v + ' is outside the machine (' + RANGE[ax][0] + ' to ' + RANGE[ax][1] + ' in).'); t[ax] = v; }
        q.push({ x: t.x, y: t.y, z: t.z, v: 4, line, src }); if (t.x != null) vx = t.x; if (t.y != null) vy = t.y; if (t.z != null) vz = t.z;
      } else if (cmd === 'TOUCH'){
        const m = /^([XYZ])([+-])$/.exec(w[1] || ''); if (!m) return bad('TOUCH wants a direction, like TOUCH X+ 0.8 (X+, X-, Y+, Y-, Z+ or Z-) and how far to go.');
        const d = w[2] == null ? .8 : num(w[2]); if (d == null || d <= 0) return bad('the distance after the direction must be a positive number.');
        const ax = m[1].toLowerCase(), sg = m[2] === '+' ? 1 : -1, cur = { x: vx, y: vy, z: vz }, tg = Math.max(RANGE[ax][0], Math.min(RANGE[ax][1], cur[ax] + sg * d)), st = { x: null, y: null, z: null, probe: true, line, src }; st[ax] = tg; q.push(st);
        q.push({ x: vx, y: vy, z: vz, v: 2, line, src });                                // after the touch the machine comes back to where it started the move
      } else if (cmd === 'CIRCLE' || cmd === 'PLANE' || cmd === 'DIST'){
        const n = w[1] == null ? (cmd === 'CIRCLE' ? 4 : 3) : num(w[1]); if (n == null || n < 1) return bad(cmd + ' takes a whole number of touches, like ' + cmd + ' ' + (cmd === 'CIRCLE' ? 4 : 3) + '.');
        q.push({ line, src, run: () => {
          let r = null;
          if (cmd === 'CIRCLE'){ const ids = S.pts.filter(p => p.k === 't' && p.on).slice(-Math.round(n)).map(p => p.id); r = doCircle(ids); }
          else if (cmd === 'PLANE') r = doPlane(); else r = doDist();
          if (!r){ stopAuto('Line ' + line + ': ' + (S.msg || 'the fit failed.')); return false; }
        } });
      } else if (cmd === 'CHECK'){
        const nom = num(w[1] || ''), tol = num(w[2] || ''); if (nom == null || tol == null || tol <= 0) return bad('CHECK wants the nominal size and the plus-minus tolerance in inches, like CHECK 1.25 0.002.');
        q.push({ line, src, run: () => {
          const r = S.res; if (!r || !(r.kind === 'circle' || r.kind === 'dist' || r.kind === 'plane')){ stopAuto('Line ' + line + ': there is nothing to check yet. Put CIRCLE, DIST or PLANE before CHECK.'); return false; }
          const v = r.kind === 'circle' ? r.d : r.kind === 'dist' ? r.d3 : r.z, dev = v - nom, ok = Math.abs(dev) <= tol + 1e-9, what = r.kind === 'circle' ? 'Ø' : r.kind === 'dist' ? 'distance' : 'plane Z';
          const msg = 'CHECK ' + what + ' ' + fl(v) + ' vs ' + fl(nom) + ' ±' + fl(tol) + ': ' + (ok ? 'PASS' : 'FAIL') + ' (' + sg(dev) + ')';
          note(msg); (auto.checks = auto.checks || []).push((ok ? 'PASS' : 'FAIL') + ' ' + what + ' ' + fl(v) + ' (nominal ' + fl(nom) + ' ±' + fl(tol) + ').');
        } });
      } else return bad('I do not know "' + w[0] + '". The commands are MOVE, TOUCH, CIRCLE, PLANE, DIST and CHECK.');
    }
    return { q };
  }
  function runProg(text){
    stopAuto(); manual(); const r = parseProg(text);
    if (r.err){ S.msgProg = true; S.autoMsg = r.err; ui(); return; }
    if (!r.q.length){ S.msgProg = true; S.autoMsg = 'The program is empty. Pick a sample or type one.'; ui(); return; }
    S.msgProg = true; auto = { q: r.q, i: -1, f: { name: 'Program' }, id0: S.nid, prog: true, n: 0, touches: 0 }; S.auto = true; S.autoMsg = 'Running the program…'; ui();
  }

  /* ================= vary: Practice picks new sizes ================= */
  const round4 = v => Math.round(v * 10000) / 10000;
  function vary(){
    const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    G.bore.d = round4(pick([1.0, 1.125, 1.1875, 1.25, 1.3125, 1.375, 1.5]) + rnd(-.0012, .0012)); G.boss.d = round4(pick([.75, .875, 1.0, 1.125]) + rnd(-.0012, .0012));
    G.holes[0].d = round4(pick([.625, .75, .875]) + rnd(-.0012, .0012)); G.holes[1].d = round4(pick([.4375, .5, .5625]) + rnd(-.0012, .0012));
    G.holes[0].cx = round4(rnd(7.6, 8.2)); G.holes[0].cy = round4(rnd(5.7, 6.1)); G.holes[1].cx = round4(G.holes[0].cx + pick([1.25, 1.5, 1.75, 2.0])); G.holes[1].cy = round4(G.holes[0].cy + pick([.5, .75, 1.0, 1.25]));
    buildParts(); clearPts(); stopAuto();
  }
  function resetParts(){ Object.keys(G0).forEach(k => { G[k] = JSON.parse(JSON.stringify(G0[k])); }); buildParts(); clearPts(); }

  /* ================= ui ================= */
  const fmtTxt = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const NUD = [[-100, '−.100', '−1'], [-10, '−.010', '−.1'], [-1, '−.001', '−.01'], [1, '+.001', '+.01'], [10, '+.010', '+.1'], [100, '+.100', '+1']];
  function ui(){
    fmtTxt($('uBtn'), un()); fmtTxt($('cX'), fl(S.x)); fmtTxt($('cY'), fl(S.y)); fmtTxt($('cZ'), fl(S.z)); ['cXN', 'cYN', 'cZN'].forEach(id => fmtTxt($(id), un()));
    ['x', 'y', 'z'].forEach(a => fmtTxt($(a + 'V'), fl(S['t' + a]) + ' ' + un()));
    document.querySelectorAll('.nudge').forEach(n => [...n.children].forEach((b, i) => { b.textContent = S.mm ? NUD[i][2] : NUD[i][1]; b.dataset.in = S.mm ? (NUD[i][0] > 0 ? 1 : -1) * Math.pow(10, Math.abs(NUD[i][0]) === 100 ? 0 : Math.abs(NUD[i][0]) === 10 ? -1 : -2) / MM : NUD[i][0] / 1000; }));
    [...$('ballSeg').children].forEach(b => b.classList.toggle('on', +b.dataset.r === S.rmm));
    $('ballNote').innerHTML = 'Ball radius <b>' + (S.mm ? S.rmm + ' mm (' + (S.rmm / 25.4).toFixed(4) + ' in)' : (S.rmm / 25.4).toFixed(4) + ' in (' + S.rmm + ' mm)') + '</b> (' + (S.mm ? (S.rmm * 2) + ' mm' : (S.rmm * 2 / 25.4).toFixed(4) + ' in (' + (S.rmm * 2) + ' mm)') + ' across). The machine adds it back for you: each point is on the metal, not at the ball’s center.';
    const last = [...S.pts].reverse().find(p => p.k === 't') || S.pts[S.pts.length - 1];
    fmtTxt($('cLast'), last ? 'X ' + fl(last.x) + '  Y ' + fl(last.y) + '  Z ' + fl(last.z) : '—'); fmtTxt($('cLastN'), last ? 'point ' + (S.pts.indexOf(last) + 1) + ' of ' + S.pts.length + ', ' + un() : 'no point yet');
    const R = S.res; let t = '—', n = 'Touch points, then fit one', tt = 'Result';
    if (R && R.kind === 'circle'){ tt = 'Circle (' + R.n + ' points)'; t = 'Ø ' + fl(R.d) + ' ' + un(); n = 'center X ' + fl(R.cx) + '  Y ' + fl(R.cy) + ' · form ' + fl(R.form); }
    else if (R && R.kind === 'plane'){ tt = 'Plane (3 points)'; t = 'Z ' + fl(R.z) + ' ' + un(); n = 'tilt ' + R.tilt.toFixed(3) + '° · slope X ' + R.sx.toFixed(4) + ' Y ' + R.sy.toFixed(4); }
    else if (R && R.kind === 'sphere'){ tt = 'Stylus qualified (' + R.n + ' points)'; t = 'Ball Ø ' + fl(R.ball) + ' ' + un(); n = 'sphere center X ' + fl(R.cx) + '  Y ' + fl(R.cy) + '  Z ' + fl(R.cz) + ' · form ' + fl(R.form); }
    else if (R && R.kind === 'dist'){ tt = 'Distance'; t = fl(R.d3) + ' ' + un(); n = 'ΔX ' + sg(R.dx) + '  ΔY ' + sg(R.dy) + '  ΔZ ' + sg(R.dz); }
    fmtTxt($('cResT'), tt); fmtTxt($('cRes'), t); fmtTxt($('cResN'), n);
    const mg = $('msg'); fmtTxt(mg, S.msg || (R && R.kind === 'dist' ? 'In the XY plane the two points are ' + fu(R.dxy) + ' apart.' : '')); mg.className = 'note msg ' + (S.msgKind || '') + (mg.textContent ? ' show' : '');
    const q = S.qual[S.rmm], qc = $('qualStat'); fmtTxt(qc, q ? 'Qualified: working ball Ø ' + fu(q) : 'This stylus is not qualified yet'); qc.className = 'chip' + (q ? ' ok' : ' warn');
    fmtTxt($('autoN'), S.msgProg ? '' : S.autoMsg); $('autoBtn').textContent = S.auto && !S.msgProg ? 'Stop' : 'Auto measure bore'; $('autoBtn').classList.toggle('on', S.auto && !S.msgProg);
    fmtTxt($('progN'), S.msgProg ? S.autoMsg : ''); $('progRun').textContent = S.auto && S.msgProg ? 'Stop' : 'Run program'; $('progRun').classList.toggle('on', S.auto && S.msgProg);
    renderPts(); syncMarks();
  }
  let ptsShown = -1, ptsMm = null;
  function renderPts(){
    if (ptsShown === S.ptsVer && ptsMm === S.mm) return; ptsShown = S.ptsVer; ptsMm = S.mm;
    $('ptsN').textContent = S.pts.length + (S.pts.length === 1 ? ' point' : ' points');
    $('ptsList').innerHTML = S.pts.length ? S.pts.map((p, i) => '<button type="button" class="pt' + (p.on ? ' on' : ' off') + (p.k === 'c' ? ' ctr' : '') + '" data-id="' + p.id + '" aria-pressed="' + p.on + '" title="' + (p.k === 'c' ? 'Circle center' + (p.d ? ', diameter ' + fu(p.d) : '') : 'Touch point') + '. Click to switch it ' + (p.on ? 'off' : 'on') + '."><i>' + (i + 1) + '</i><em>' + (p.k === 'c' ? 'ctr' : 'pt') + '</em><span>' + fl(p.x) + '</span><span>' + fl(p.y) + '</span><span>' + fl(p.z) + '</span></button>').join('') : '<div class="empty">No points yet. Move the ball to a surface and let it touch.</div>';
    $('ptsHd').innerHTML = '<i>#</i><em></em><span>X ' + un() + '</span><span>Y</span><span>Z</span>';
    const l = $('ptsList'); l.scrollTop = l.scrollHeight;
  }
  $('ptsList').addEventListener('click', e => { const b = e.target.closest('.pt'); if (!b) return; const p = S.pts.find(x => x.id === +b.dataset.id); if (p){ p.on = !p.on; S.ptsVer++; ui(); } });
  // sliders show where the machine is going; they glide, they never jump
  const sh = { x: S.tx, y: S.ty, z: S.tz }; let dragging = null;
  ['x', 'y', 'z'].forEach(a => { const el = $(a + 'R'); el.min = RANGE[a][0]; el.max = RANGE[a][1]; el.step = '.001';
    el.addEventListener('input', e => { if (!e.isTrusted && dragging !== a && !el.dataset.hand) { /* page-set */ } manual(); set(a, +el.value); sh[a] = +el.value; ui(); });
    el.addEventListener('pointerdown', () => { dragging = a; }); el.addEventListener('pointerup', () => { dragging = null; }); el.addEventListener('pointercancel', () => { dragging = null; }); el.addEventListener('blur', () => { if (dragging === a) dragging = null; }); });
  function glideSliders(dt){ const k = 1 - Math.exp(-dt * 16); ['x', 'y', 'z'].forEach(a => { if (dragging === a) return; const el = $(a + 'R'), to = S['t' + a]; sh[a] += (to - sh[a]) * k; if (Math.abs(to - sh[a]) < 2e-4) sh[a] = to; const v = String(Math.round(sh[a] * 1000) / 1000); if (el.value !== v) el.value = v; }); }
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; manual(); const a = n.dataset.ax; set(a, S['t' + a] + (+b.dataset.in)); ui(); }));
  const tu = () => { S.mm = !S.mm; ui(); }; $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });
  $('ballSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; stopAuto(''); setBall(+b.dataset.r); });
  $('clrBtn').addEventListener('click', () => { clearPts(); }); $('circBtn').addEventListener('click', () => doCircle()); $('planeBtn').addEventListener('click', () => doPlane()); $('distBtn').addEventListener('click', () => doDist());
  $('featSel').innerHTML = FEATS.map(f => '<option value="' + f.id + '">' + f.name + '</option>').join('');
  $('autoBtn').addEventListener('click', () => { if (S.auto) stopAuto('Stopped.'); else startAuto(); });
  { const sel = $('progSel'), txt = $('progTxt'); let saved = ''; try { saved = localStorage.getItem('cmm-prog') || ''; } catch (e) {}
    sel.innerHTML = Object.keys(PROGS).map(k => '<option value="' + k + '">' + PROGS[k].name + '</option>').join('') + '<option value="mine">My program</option>';
    if (saved){ sel.value = 'mine'; txt.value = saved; } else { sel.value = 'bore'; txt.value = PROGS.bore.text; }
    sel.addEventListener('change', () => { if (sel.value === 'mine'){ let m = ''; try { m = localStorage.getItem('cmm-prog') || ''; } catch (e) {} txt.value = m; } else txt.value = PROGS[sel.value].text; });
    txt.addEventListener('input', () => { sel.value = 'mine'; try { localStorage.setItem('cmm-prog', txt.value); } catch (e) {} });
    $('progRun').addEventListener('click', () => { if (S.auto && S.msgProg) stopAuto('Stopped.'); else runProg(txt.value); }); }
  // Feature and program list previews (js/holo.js): the part the feature or program is on, standing up as a hologram, with a ring round each feature that is measured
  { const holoPart = (which, ids) => { const g = new T.Group(), m = new T.MeshBasicMaterial();
      if (which === 'block'){ const B = G.block, bo = G.boss; g.add(new T.Mesh(extrude(rectShape(B, [G.bore]), B.h, m).geometry, m)); const cm = new T.Mesh(new T.CylinderGeometry(bo.d / 2, bo.d / 2, bo.z1 - B.h, 64), m); cm.rotation.x = Math.PI / 2; cm.position.set(bo.cx, bo.cy, (B.h + bo.z1) / 2); g.add(cm); }
      else { const P = G.plate; g.add(new T.Mesh(extrude(rectShape(P, G.holes), P.h, m).geometry, m)); }
      ids.forEach(id => { const f = FEATS.find(x => x.id === id); if (!f) return; const r = new T.Mesh(new T.TorusGeometry(f.d / 2 + .03, .022, 8, 64), m); r.position.set(f.cx, f.cy, f.top + .02); g.add(r); });
      g.rotation.x = -Math.PI / 2; return g; };
    const FP = { bore: ['block', ['bore']], boss: ['block', ['boss']], h1: ['plate', ['h1']], h2: ['plate', ['h2']] };
    const PP = { bore: ['block', ['bore']], bore8: ['block', ['bore']], boss: ['block', ['boss']], bosstop: ['block', ['boss']], blocktop: ['block', []], holes: ['plate', ['h1', 'h2']], holeA: ['plate', ['h1']], holeB: ['plate', ['h2']], plane: ['plate', []] };
    if (window.__holo){
      window.__holo.attach({ THREE: T, select: $('featSel'), caption: v => { const f = FEATS.find(x => x.id === v); return f ? [f.name, f.type === 'hole' ? 'A bored hole: find its diameter and its center' : 'A round boss: touch it from the outside'] : ['', '']; }, build: v => FP[v] ? holoPart(FP[v][0], FP[v][1]) : null });
      window.__holo.attach({ THREE: T, select: $('progSel'), caption: v => { const p = PROGS[v]; if (!p) return ['', '']; const n = p.text.split(String.fromCharCode(10))[0].replace(/^; */, ''); return [p.name, n.length > 78 ? n.slice(0, 76) + '...' : n]; }, build: v => PP[v] ? holoPart(PP[v][0], PP[v][1]) : null });
    } }
  $('qualBtn').addEventListener('click', () => { if (S.auto) stopAuto('Stopped.'); else qualify(); });

  /* ================= the loop ================= */
  let last = performance.now(), uiT = 0, lampOn = false;
  setInterval(() => { const n = performance.now(), dt = Math.min(.1, (n - last) / 1000); last = n; step(dt); }, 16);
  function step(dt){ let left = dt; while (left > 1e-9){ const h = Math.min(left, .02); tick(h); left -= h; } glideSliders(dt); }
  function sync(){
    bridge.position.z = 4 - S.y - 1.3; car.position.x = S.x - 6; ram.position.y = S.z;
  }
  function loop(now){
    sync(); const on = S.touching || performance.now() - S.lampAt < 900; if (on !== lampOn){ lampOn = on; $('lamp').classList.toggle('on', on); $('lampT').textContent = on ? 'TOUCH' : 'free'; }
    { const t = S.touching ? 'Touching: the machine stopped on the metal' : S.slow ? 'Probing slowly, about 3 mm/s' : on ? 'Touched a moment ago' : 'Free: nothing touching', e = $('touchStat'); if (e.textContent !== t) e.textContent = t; const c = 'chip' + (on ? ' ok' : S.slow ? ' warn' : ''); if (e.className !== c) e.className = c; }
    fmtTxt($('cX'), fl(S.x)); fmtTxt($('cY'), fl(S.y)); fmtTxt($('cZ'), fl(S.z));                    // the position counts along every frame
    if (now - uiT > 70){ uiT = now; ['x', 'y', 'z'].forEach(a => fmtTxt($(a + 'V'), fl(S['t' + a]) + ' ' + un())); if (S.ptsVer !== ptsShown) ui(); body.screen([fl(S.x), fl(S.y), fl(S.z)], S.log, un()); }
    controls.update(); if (sv) sv.step(); camera.updateMatrixWorld(); renderer.render(scene, camera); requestAnimationFrame(loop);
  }
  window.__partInfo = () => ({ type: 'cmm', mats: [] });
  window.__cmm = { S, G, G0, sdf, grad, FEATS, set, goto, setBall, tick, step, doCircle, doPlane, doDist, clearPts, fitCircle, fitPlane, fitSphere, doSphere, qualify, startAuto, stopAuto, vary, resetParts, ui, arrived, RANGE,
    three: { scene, camera, renderer, controls, partRoot, machine }, ballWorld };

  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  // the whole machine (everything but the lights) sits in one group, so the shell can dissolve it away when another tool's tab opens and build it back in
  { const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : null;
    if (Dissolve && Dissolve.tool){ const root = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => root.add(c)); scene.add(root); Dissolve.tool(root, { frame: () => {} }); } }
  size(); ui(); sync(); vMark('iso'); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__exam = { T, camera, controls, el: renderer.domElement, parts: body.parts, home: () => ({ pos: [18, 16, 46], at: [1.4, 2.4, 0] }), stop: () => { vTw = null; } };
  window.__phase = 'ready';
})();
