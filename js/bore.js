/* Tri Mic (a mechanical 3-point bore micrometer), in 3D: a 3-point head (three contacts 120 degrees apart that spread as the thimble turns) hangs above a setting ring or a bore
   and goes down into it. Nine heads of different spans (the real Holtest steps) from 0.275 to 2.000 in. Reading = head start size + sleeve (0.025 per turn) + thimble (0.001 per mark) +
   vernier (0.0001); the flat view (close-up) shows the scales flat. The scale reads a little high until it is SET in the setting ring (the setting nut). In a bore
   the contacts stop when they touch (the ratchet clicks); a cocked head reads long.
   window.__setCamPart({holes:[{x,y,d,depth}]}) puts the CAM part's holes in the Part bore list; window.__bore is the test handle. 1 scene unit = 1 inch. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180, MIN_STEP = 0.0001, TAU = Math.PI * 2;
  /* the real Mitutoyo Holtest 368 (inch) head ranges: each head measures its own span, so the sleeve shows 3 to 16 lines */
  const HR = [[.275, .35], [.35, .425], [.425, .5], [.5, .65], [.65, .8], [.8, 1], [1, 1.2], [1.2, 1.6], [1.6, 2]], HEADS = HR.map(r => r[0]);
  const HEND = i => HR[i][1], spanOf = i => HR[i][1] - HR[i][0], mid0 = i => Math.round((HR[i][0] + spanOf(i) / 2) * 1e4) / 1e4, TRAVEL = 1.75, PERIN = i => TRAVEL / spanOf(i), SPN = () => spanOf(S.head);
  const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : { out: (o, p) => { if (p && p.done) p.done(); }, in: () => {} };   // (a new head or a new target dissolves the old one out and builds in; js/dissolve.js)
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const f4 = v => v.toFixed(4), f3 = v => v.toFixed(3);

  const S = { dragMode: 'slide', spin: 0, head: 6, t: spanOf(6) / 2, nut: 0, E0: .0007, mode: 'ring', hole: 0, inBore: false, depth: 0, tilt: 0, mm: false, digital: true, reveal: false, cut: false, secRing: true, secHole: true, click: false, msg: '', holes: [], picked: false, both: false };
  const pname = h => String((h && h.name) || '').replace(/,\s*Ø.*$/, '').replace(/\s*\(.*\)$/, '');   // a part's name without its size or its hint: the size is what you are here to find out
  const BUILT = [{ name: 'Reamed hole, Ø0.5000 nominal', d: .5, depth: .75, err: .0002, taper: 0 }, { name: 'Bored hole, Ø1.0000 nominal', d: 1, depth: 1, err: -.0003, taper: .0004 }, { name: 'Bearing bore, Ø1.5000 nominal', d: 1.5, depth: .6, err: .0004, taper: .0002 }, { name: 'Dowel hole, Ø0.7500 nominal', d: 0.75, depth: 0.5, err: -0.0001, taper: 0 }, { name: 'Valve body bore, Ø1.7500 nominal (tapers)', d: 1.75, depth: 2, err: 0.0005, taper: 0.0012 }, { name: 'Worn bushing, Ø1.2500 nominal', d: 1.25, depth: 1.25, err: 0.0012, taper: 0.0009 }, { name: 'Honed cylinder, Ø1.0000 nominal', d: 1, depth: 1.8, err: 0.0001, taper: 0.0001 }, { name: 'Press-fit bore, Ø0.6250 nominal (bell mouth)', d: 0.625, depth: 0.5, err: -0.0004, taper: -0.0003 }, { name: 'Pilot bore, Ø1.3750 nominal', d: 1.375, depth: 0.4, err: 0.0002, taper: 0 }, { name: 'Tapered bore, Ø0.8750 nominal', d: 0.875, depth: 1.5, err: 0, taper: 0.002 }, { name: 'Small reamed hole, Ø0.3750 nominal', d: 0.375, depth: 0.5, err: 0.0001, taper: 0 }, { name: 'Drilled hole, Ø0.5000 nominal (oversize)', d: 0.5, depth: 1, err: 0.0035, taper: 0.0008 }, { name: 'Lathe-bored hole, Ø1.1250 nominal', d: 1.125, depth: 1.25, err: -0.0006, taper: 0.0003 }, { name: 'Cylinder sleeve, Ø1.6250 nominal', d: 1.625, depth: 1.8, err: 0.0008, taper: 0.0006 }, { name: 'Hydraulic bore, Ø1.5000 nominal (very true)', d: 1.5, depth: 1.5, err: 0, taper: 0.00005 }, { name: 'Bell-mouthed bore, Ø1.0000 nominal', d: 1, depth: 1, err: 0.0002, taper: -0.001 }, { name: 'Deep hole, Ø0.7500 nominal, 2 in deep', d: 0.75, depth: 2, err: 0.0003, taper: 0.0006 }, { name: 'Gage bore, Ø0.5000 nominal (tight)', d: 0.5, depth: 0.6, err: 0.0001, taper: 0 }];
  S.holes = BUILT.slice();
  const ringD = () => mid0(S.head);
  const Eeff = () => S.E0 - S.nut;
  const holeAt = () => { const h = S.holes[S.hole] || BUILT[0]; return h.d + h.err + h.taper * (S.depth * h.depth) + (S.spot || 0); };
  const dTrue = () => S.mode === 'ring' ? ringD() : holeAt();
  const dEff = () => dTrue() / Math.cos(S.tilt * D2R);
  const R = () => Math.round((HEADS[S.head] + S.t + Eeff()) * 1e6) / 1e6;   // (on the 0.000001 grid, so a micrometer set on a ring reads the very same number the ring is marked with, in inches and in mm)
  const contactD = () => HEADS[S.head] + S.t;
  const tMax = () => dEff() - HEADS[S.head];
  function split(){ const Tt = Math.max(0, Math.round((S.t + Eeff()) / MIN_STEP)), n = Math.floor(Tt / 250), rem = Tt - n * 250; return { n, k: Math.floor(rem / 10), j: rem % 10, T: Tt }; }
  function status(){
    if (!S.inBore) return ['Free in the air', ''];
    const gap = dEff() - contactD();
    if (dEff() < HEADS[S.head] - 1e-9) return ['Bore is too small for this head', 'warn'];
    if (dEff() > HEND(S.head) + 1e-9) return ['Bore is too big for this head', 'warn'];
    if (gap > .00005) return ['Loose: the head rattles. Open it more', 'warn'];
    return ['Snug: the ratchet clicks. Read it now', 'ok'];
  }

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = window.__orthoCam ? window.__orthoCam(T, 32, 1, .1, 100) : new T.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(6.6, 5.9, 15);
  const controls = new T.OrbitControls(camera, renderer.domElement); if (camera.__orthoAttach) camera.__orthoAttach(controls);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);   // turn round what is under the pointer, and the cog that picks the mouse buttons (js/pivot.js)
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;   // the wheel glides (js/smooth.js)
  // the camera views glide to their place (a drag takes the camera back at once)
  const VIEWS = { iso: { pos: [6.6, 5.9, 15], at: [0, 1.9, 0] }, front: { pos: [0, 2.6, 15], at: [0, 2.2, 0], px: 1 }, top: { pos: [0, 11, .001], at: [0, 0, 0], px: 1 }, right: { pos: [15, 2.2, 0], at: [0, 2.2, 0], px: 1 }, head: { pos: [2.6, 4.4, 6.5], at: [0, 3.6, 0] }, parts: { pos: [0, 5.2, 9], at: [0, .3, 0] }, float: { pos: [6.2, 6.4, 16.8], at: [0, 3.5, 0] } };
  const TRI = { on: false, cam: null };   // the three split views (Front, Right, Top) that show the head is square
  const FL = { k: 0, goal: 0, last: -1 }, SP = { which: '', t0: 0 };   // FL: how far the tri mic and the two pieces float above the table (0 = on it); SP: which label card is spotlit
  const stage = m => { FL.goal = m === 'float' ? 1 : 0; goView(m === 'float' ? 'float' : 'iso'); };   // the tour: show the tri mic and both pieces floating in thin air, then set them down on the table
  const spot = w => { SP.which = w || ''; SP.t0 = performance.now(); };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => { const v = String(b.dataset.view === k); if (b.getAttribute('aria-pressed') !== v) b.setAttribute('aria-pressed', v); });
  function goView(k){
    const v = VIEWS[k]; if (!v) return; vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), sx = v.px ? pivGoal : 0, p1 = new T.Vector3(v.pos[0] + sx, v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0] + sx, v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my; let acc = 0, last = t0;   // (progress is counted in frames of at most 34 ms, so one long frame cannot make the glide jump to its end)
    const o0 = p0.clone().sub(a0), o1 = p1.clone().sub(a1), l0 = Math.max(o0.length(), 1e-3), l1 = Math.max(o1.length(), 1e-3), d0 = o0.clone().normalize(), qd = new T.Quaternion().setFromUnitVectors(d0, o1.clone().normalize()), qi = new T.Quaternion(), tg = new T.Vector3(), dr = new T.Vector3();   // (the camera swings round the part on an arc instead of cutting straight across it)
    (function step(){ if (vTw !== my) return; const nw = performance.now(); acc += Math.min(nw - last, 34); last = nw; const q = Math.min(1, acc / 900), e = q < .5 ? 4 * q * q * q : 1 - Math.pow(-2 * q + 2, 3) / 2; qi.identity().slerp(qd, e); dr.copy(d0).applyQuaternion(qi); tg.lerpVectors(a0, a1, e); camera.position.copy(tg).addScaledVector(dr, l0 * Math.pow(l1 / l0, e)); controls.target.copy(tg); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => { goView(b.dataset.view); if (window.__splitView) window.__splitView(['front', 'right', 'top'].indexOf(b.dataset.view) >= 0); }));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  window.__goView = goView;
  controls.target.set(0, 1.9, 0); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3; controls.maxDistance = 30; controls.maxPolarAngle = Math.PI * .62;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(16, 6, new T.Color(6, 6, 6), [0, 11, 3]); panel(4, 10, new T.Color(3.5, 3.6, 3.8), [-11, 3, 6]); panel(4, 12, new T.Color(2.2, 2.4, 2.8), [11, 2, -4]); panel(10, 2, new T.Color(3, 3, 3), [0, 1, 11]); panel(24, 24, new T.Color(.05, .05, .06), [0, -11.5, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(4, 9, 8); scene.add(key);
  const rim = new T.DirectionalLight(0xbcd4ff, .5); rim.position.set(-6, 4, -6); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .35));

  const steel = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });
  /* Sizes of the picture. The thimble's lower edge rides at Y0 + travel * PERIN(head), so the travel is drawn several times life size (the sleeve is the same height for every head) to make the marks readable.
     The sleeve's 0 line is at Y0 and the sleeve runs SKIRT below it, so the vernier and its numbers show even at 0. */
  const Y0 = 2.05, SKIRT = .8, SLEEVE_LEN = SKIRT + TRAVEL + .2, VSTEP = 12.96;   // VSTEP: degrees between vernier lines (ten of them span nine thimble marks)
  const DIGK = .28, PVIS = i => PERIN(i) * (S.digital ? 0 : 1);   // how far the thimble is DRAWN to move per inch of spread: the digital tri mic has no scale to read, so it only travels a little (the analog one stretches it to make the marks readable)
  let SR = .36, TR = .43;   // body radii: they follow the size class (BODY, below)
  const chrome = steel(0xbfc4cb, 1, .3), satin = steel(0x959ba4, .92, .46), bright = steel(0xdde1e7, 1, .2), dark = steel(0x1b1e24, .6, .55), carbide = steel(0xc9bd9c, .95, .3);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; };
  let ratGrip = null;   // the knurled ratchet drum (its screen position is the center of the turning gesture)
  const cyl = (rt, rb, h, mat, y, parent, seg, open) => { const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 64, 1, !!open), mat); m.position.y = y || 0; parent.add(m); return m; };
  // a knurled band: real teeth cut round the outside
  function knurl(r, h, teeth, mat){
    const s = new T.Shape(), n = teeth * 4; for (let i = 0; i <= n; i++){ const a = i / n * TAU, q = (i % 4 < 2) ? r : r - Math.min(.022, r * .06); if (!i) s.moveTo(Math.cos(a) * q, Math.sin(a) * q); else s.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    const g = new T.ExtrudeGeometry(s, { depth: h - .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .012, bevelOffset: -.012, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -(h - .04) / 2); g.rotateX(Math.PI / 2);
    return new T.Mesh(g, mat);
  }
  // the micrometer: a pivot at the bore mouth, the mic hanging from it
  const pivot = new T.Group(), mic = new T.Group(); pivot.add(mic); scene.add(pivot);
  // a turned shape from [radius, height] corners; every corner is kept sharp, as a lathe leaves it
  const turned = (pts, mat, seg) => { const v = []; pts.forEach((q, i) => { v.push(new T.Vector2(q[0], q[1])); if (i && i < pts.length - 1) v.push(new T.Vector2(q[0], q[1])); }); const sg = seg || 72, g = new T.LatheGeometry(v, sg), p = g.attributes.position; for (let j = 0; j < v.length; j++) p.setXYZ(sg * v.length + j, p.getX(j), p.getY(j), p.getZ(j)); p.needsUpdate = true; return new T.Mesh(g, mat); };
  /* ---- the measuring head: three flats with an anvil coming out of each, the corners left round, and the cone on the spindle that pushes the anvils out ---- */
  const head = new T.Group(); mic.add(head);
  const headMat = steel(0x969ca5, .9, .42), FLAT = 38 * D2R;   // each flat takes 76 degrees of the round
  let headKey = -1, contacts = [], cone = null, bodyR = .47, pinW = .13, pinL = .35;
  function headShape(r){
    const s = new T.Shape();
    for (let i = 0; i < 3; i++){
      const m = (i * 120 + 8) * D2R, x0 = Math.cos(m - FLAT) * r, y0 = Math.sin(m - FLAT) * r;
      if (!i) s.moveTo(x0, y0); else s.lineTo(x0, y0);
      s.lineTo(Math.cos(m + FLAT) * r, Math.sin(m + FLAT) * r); s.absarc(0, 0, r, m + FLAT, m + 120 * D2R - FLAT, false);
    }
    return s;
  }
  function buildHead(){
    if (headKey === S.head) return; headKey = S.head;
    const oldH = head.children.slice();
    if (oldH.length){ const ghost = new T.Group(); ghost.position.copy(head.position); ghost.quaternion.copy(head.quaternion); ghost.scale.copy(head.scale); head.parent.add(ghost); oldH.forEach(o => ghost.add(o));
      Dissolve.out(ghost, { cells: 28, ms: 520, frame: () => {}, done: () => { head.parent.remove(ghost); ghost.traverse(o => o.geometry && o.geometry.dispose()); } }); }
    const hd = new T.Group(); head.add(hd);
    const hs = HEADS[S.head]; bodyR = Math.max(.07, hs / 2 - .035); pinW = lim(hs * .17, .045, .15); pinL = Math.max(.05, bodyR * .72);
    const ch = Math.min(.05, bodyR * .14), flat = bodyR * Math.cos(FLAT);
    const hg = new T.ExtrudeGeometry(headShape(bodyR - ch), { depth: .6 - 2 * ch, bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelSegments: 1, curveSegments: 20 });
    hg.rotateX(Math.PI / 2); hg.translate(0, .3 - ch, 0); hd.add(new T.Mesh(hg, headMat));
    cyl(bodyR * .34, bodyR * .34, .02, dark, -.31, hd);                                             // the end cap under the cone
    contacts = [0, 1, 2].map(i => {
      const g = new T.Group(); g.rotation.y = -(i * 120 + 8) * D2R; hd.add(g);
      const win = new T.Mesh(new T.BoxGeometry(.016, .25, pinW + .03), dark); win.position.x = flat - .004; g.add(win);   // the slot in the flat
      const pin = new T.Group(); g.add(pin);                                                          // its local x = 0 is the touching tip
      const sh = new T.Mesh(new T.BoxGeometry(pinL, .2, pinW), bright); sh.position.x = -pinW / 2 - pinL / 2; pin.add(sh);
      const tip = new T.Mesh(new T.CylinderGeometry(pinW / 2, pinW / 2, .2, 32, 1, false, 0, Math.PI), carbide); tip.position.x = -pinW / 2; pin.add(tip);
      g.userData.pin = pin; return g;
    });
    // the cone: wider toward the bottom, so drawing it along the head drives the three anvils out together
    const ri = hs / 2 - pinL - pinW / 2, rAt = y => lim(ri - .5 * y, .012, bodyR * .75);
    const cp = [[0, -.29], [rAt(-.29), -.29], [rAt(-.2), -.2], [rAt(-.1), -.1], [rAt(0), 0], [rAt(.07), .07], [0, .07]].map(q => new T.Vector2(q[0], q[1]));
    cone = new T.Mesh(new T.LatheGeometry(cp, 48), steel(0xe0a33c, .8, .35)); hd.add(cone);
    cone.userData.rod = cyl(Math.max(.012, rAt(.07) * .6), Math.max(.012, rAt(.07) * .6), .5, satin, .3, cone, 24);
  }
  /* ---- the body between head and barrel: a shoulder, the thicker lower body with the range stamped on it, a groove, and a step down to the extension ---- */
  const neck = new T.Group(); mic.add(neck); let neckKey = '';
  function buildNeck(top){
    const k = S.head + '|' + top.toFixed(3); if (k === neckKey) return; neckKey = k;
    while (neck.children.length){ const m = neck.children.pop(); m.geometry && m.geometry.dispose(); }
    const hs = HEADS[S.head], ext = lim(bodyR * .7, .07, .31), low = ext * 1.24, y0 = .3, len = Math.max(.5, top - y0), y1 = y0 + .13, y2 = y0 + len * .56;
    neck.add(turned([[0, y0], [Math.max(low, bodyR * .74), y0], [low, y1], [low, y2 - .035], [low * .9, y2 - .035], [low * .9, y2], [low, y2], [low, y2 + .045], [ext, y2 + .15], [ext, top], [0, top]], satin));
    const groove = new T.Mesh(new T.BoxGeometry(low * .5, .014, .02), dark); groove.position.set(0, y2 + .022, low); neck.add(groove);
    // the head's own range, stamped on the lower body (this is what gets added to the scales)
    const label = f3(hs) + '-' + f3(HEND(S.head)) + '"';
    const band = canvasTex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#0b0e14'; g.font = '700 ' + Math.round(h * .72) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h / 2, w - 20); });
    const arc = 140 * D2R, bh = Math.min(.19, low * arc / 8 * 1.5);
    const lbl = new T.Mesh(new T.CylinderGeometry(low * 1.008, low * 1.008, bh, 72, 1, true, 28 * D2R - arc / 2, arc), new T.MeshBasicMaterial({ map: band, transparent: true, toneMapped: false, depthWrite: false })); lbl.position.y = (y1 + y2) / 2; neck.add(lbl);
  }
  /* ---- the sleeve with its scales, the setting nut, the thimble, the ratchet drum and the end cap ---- */
  const SPX = 593;   // sleeve picture: pixels per scene inch, the same both ways
  // a graduation's number as it is printed on this kind of sleeve: the real size at every .100, whole on the even tenths (1.2), short on the odd ones (.1)
  const gradName = v => { const th = Math.round(v * 1000); if (th % 100) return ''; const d = th / 100; return d % 2 ? '.' + (d % 10) : (d / 10).toFixed(1); };
  function sleeveTex(hi){ const start = HEADS[hi], PER_IN = PERIN(hi), nL = Math.round(spanOf(hi) / .025);
    return canvasTex(Math.round(TAU * SR * SPX), Math.round(SLEEVE_LEN * SPX), (g, w, h) => {
      const ax = w * .25, base = h - SKIRT * SPX, top = base - TRAVEL * SPX, deg = w / 360;
      g.fillStyle = '#d3d7dd'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#0b0e14'; g.textBaseline = 'middle';
      const line = (x0, y0, x1, y1, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      // main graduations, left of the datum: the smallest size at the top, growing toward the head
      g.textAlign = 'right'; g.font = '700 60px Inter,sans-serif';
      for (let i = 0; i <= nL; i++){ const v = start + i * .025, y = top + i * .025 * PER_IN * SPX, name = gradName(v); line(ax - (name ? 17 : 11) * deg, y, ax, y, name ? 13 : 10); if (name) g.fillText(name, ax - 20 * deg, y); }
      // the vernier: the datum is its 0 line; 1 to 10 follow round to the right, numbered in the skirt below the last graduation
      g.textAlign = 'center'; g.font = '700 40px Inter,sans-serif';
      for (let n = 0; n <= 10; n++){ const x = ax + n * VSTEP * deg; line(x, 0, x, base + .36 * SPX, n % 5 === 0 ? 7 : 5); g.fillText(String(n), x, base + (n % 2 ? .52 : .44) * SPX); }
      g.font = '700 46px Inter,sans-serif'; g.fillText('1 DIV. .0001"', ax + 3.1 * VSTEP * deg, base + .68 * SPX);
    });
  }
  const sleeveG = new T.Group(); mic.add(sleeveG);
  const thimble = new T.Group(); mic.add(thimble);                                                    // its origin is the graduated lower edge
  // ---- the body (sleeve, setting nut, thimble, ratchet) is a different instrument for each size class: a slim handle for the small heads, a fat knurled one for the big ----
  const BODY = [{ SR: .27, TR: .33 }, { SR: .36, TR: .43 }, { SR: .45, TR: .54 }], bodyOf = i => i < 3 ? 0 : i < 6 ? 1 : 2;
  let sleeve, collar, sleeveHead = S.head, bodyCls = -1;
  function buildBody(){
    const cls = bodyOf(S.head); if (cls === bodyCls) return;
    const first = bodyCls < 0; bodyCls = cls; SR = BODY[cls].SR; TR = BODY[cls].TR;
    if (!first){ [sleeveG, thimble].forEach(gp => { const kids = gp.children.slice(); if (!kids.length) return; const ghost = new T.Group(); ghost.position.copy(gp.position); ghost.quaternion.copy(gp.quaternion); gp.parent.add(ghost); kids.forEach(o => ghost.add(o));
      Dissolve.out(ghost, { cells: 28, ms: 520, frame: () => {}, done: () => { ghost.parent && ghost.parent.remove(ghost); ghost.traverse(o => o.geometry && o.geometry.dispose()); } }); }); }
    sleeve = new T.Mesh(new T.CylinderGeometry(SR, SR, SLEEVE_LEN, 128, 1, true, -Math.PI / 2), new T.MeshStandardMaterial({ map: sleeveTex(S.head), metalness: .5, roughness: .46, side: T.DoubleSide })); sleeveHead = S.head; sleeve.position.y = SLEEVE_LEN / 2 - SKIRT; sleeveG.add(sleeve);
    cyl(SR * .9, SR, .07, chrome, SLEEVE_LEN - SKIRT + .035, sleeveG);   // the closed top end of the sleeve (open, it looked like a curled sheet from above)
    cyl(SR, SR * .93, .06, chrome, -SKIRT - .03, sleeveG);
    collar = knurl(SR + .028, .13, 72, steel(0x878d96, .92, .42)); collar.position.y = -SKIRT - .125; sleeveG.add(collar);       // the setting nut
    const pin0 = new T.Mesh(new T.CylinderGeometry(.03, .03, .02, 20), dark); pin0.rotation.x = Math.PI / 2; pin0.position.z = SR + .03; collar.add(pin0);   // its wrench hole
    cyl(SR * .93, SR * .88, .07, chrome, -SKIRT - .225, sleeveG);
    const BH = .4, BR = TR * .872, f = TR / .43;
    const thimbleTex = canvasTex(2048, 300, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b7bcc4'); gr.addColorStop(1, '#cfd3da'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = g.fillStyle = '#0b0e14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Inter,sans-serif';
      
    });
    const thMat = new T.MeshStandardMaterial({ map: thimbleTex, metalness: .55, roughness: .45, side: T.DoubleSide });
    const bevel = new T.Mesh(new T.CylinderGeometry(TR, BR, BH, 128, 1, true, -Math.PI / 2), thMat); bevel.position.y = BH / 2; thimble.add(bevel);
    const lipT = new T.Mesh(new T.TorusGeometry(BR, .006, 8, 128), chrome); lipT.rotation.x = Math.PI / 2; thimble.add(lipT);
    // the plain grip above the graduations, lettered like a maker's name
    const nameTex = canvasTex(2048, 360, (g, w, h) => { g.fillStyle = '#aeb3bb'; g.fillRect(0, 0, w, h); g.fillStyle = '#0b0e14'; g.font = '800 118px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TRI MIC', w * .25, h * .46); g.font = '600 56px Inter,sans-serif'; g.fillText('.0001"', w * .25, h * .76); });
    const barrel = new T.Mesh(new T.CylinderGeometry(TR, TR, .46 * f, 128, 1, true, -Math.PI / 2), new T.MeshStandardMaterial({ map: nameTex, metalness: .6, roughness: .44, side: T.DoubleSide })); barrel.position.y = BH + .23 * f; thimble.add(barrel);
    cyl(TR * .9, TR, .045, chrome, BH + .4825 * f, thimble, 96);
    cyl(TR * 1.012, TR * 1.012, .075, steel(0xe8b61e, .9, .28), BH + .475 * f, thimble, 96);                // the gold ring
    const grip = knurl(TR * .93, .56 * f, 120, steel(0xc6cbd3, .95, .34)); grip.position.y = BH + .785 * f; thimble.add(grip); ratGrip = grip; grip.traverse(o => { o.userData.rat = true; });   // the ratchet drum
    cyl(TR * .8, TR * .9, .05, chrome, BH + 1.09 * f, thimble, 96).userData.rat = true;
    cyl(.15 * f, .16 * f, .12 * f, chrome, BH + 1.17 * f, thimble).userData.rat = true;                                                     // the end of the ratchet
    cyl(.11 * f, .15 * f, .03 * f, chrome, BH + 1.245 * f, thimble).userData.rat = true;
    if (!first){ [sleeveG, thimble].forEach(gp => Dissolve.in(gp, { cells: 28, ms: 520, frame: () => {} })); }
  }
  buildBody();
  /* ---- the electronic head (Digital display mode): a black housing on the sleeve with an LCD that shows the live reading, an in/mm slide switch on top and three blue buttons ---- */
  const digMod = new T.Group(); digMod.visible = false; mic.add(digMod);
  const dm = new T.Group(); dm.rotation.z = Math.PI / 2; digMod.add(dm);   // the housing is turned so the display text runs along the body (like the Starrett), not across it
  const lcdCv = document.createElement('canvas'); lcdCv.width = 512; lcdCv.height = 200; const lcdTex = new T.CanvasTexture(lcdCv); lcdTex.anisotropy = 8; let lcdKey = '';
  // the electronic display head: a black module riding on the sleeve under the thimble. A raised grip rail down each side, a recessed LCD behind glass, three rubber keys with their names printed beneath, an in/mm slide and a battery lid on the top end, a rubber data-port cap on the bottom end. Its text runs along the body.
  const HW = 1.2, HH = 1.0, HD = .34, HB = .045, PW = HW - 2 * HB - .02, PH = HH - 2 * HB - .02, HK = 512 / PW, LY = .1, KY = -.31;
  const rr = (w, h, r) => { const p = new T.Shape(); p.moveTo(-w / 2 + r, -h / 2); p.lineTo(w / 2 - r, -h / 2); p.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); p.lineTo(w / 2, h / 2 - r); p.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); p.lineTo(-w / 2 + r, h / 2); p.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); p.lineTo(-w / 2, -h / 2 + r); p.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return p; };
  const fy = y => (PH / 2 - y) * HK;   // a height on the face (inches above the middle) to a canvas row
  const housTex = canvasTex(512, Math.round(PH * HK), (g, w, h) => { const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#c3c8d0'); bg.addColorStop(1, '#a9aeb7'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#2b303a'; g.font = '800 23px Inter,sans-serif'; g.fillText('TRI MIC', w * .1, fy(.402));   // the row sits well inside the face: at .425 in the letters ran into the top edge and were cut
    g.strokeStyle = '#4a515e'; g.lineWidth = 2.5; g.strokeRect(w * .76, fy(.402) - 12, w * .14, 24); g.textAlign = 'center'; g.font = '800 15px Inter,sans-serif'; g.fillText('IP65', w * .83, fy(.402));
    g.strokeStyle = '#868c97'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * .08, fy(.365)); g.lineTo(w * .92, fy(.365)); g.stroke(); g.beginPath(); g.moveTo(w * .08, fy(-.2)); g.lineTo(w * .92, fy(-.2)); g.stroke(); });
  const bodyM = new T.MeshStandardMaterial({ color: 0xb4b9c1, metalness: .6, roughness: .44 }), sleeveM = new T.MeshStandardMaterial({ color: 0xd3d7dd, metalness: .5, roughness: .46 });   // (the display housing, its swell and the plain sleeve are one material, the same silver as the thimble barrel and the sleeve: one instrument body)
  const blackM = steel(0x121418, .25, .55), rubber = new T.MeshStandardMaterial({ color: 0x3b3f47, metalness: .05, roughness: .85 }), rubberHi = new T.MeshStandardMaterial({ color: 0x565c68, metalness: .05, roughness: .8 });
  const hg = new T.ExtrudeGeometry(rr(HW - 2 * HB, HH - 2 * HB, .16), { depth: HD - 2 * HB, bevelEnabled: true, bevelThickness: HB, bevelSize: HB, bevelSegments: 4, curveSegments: 14 }); hg.translate(0, 0, -(HD - 2 * HB) / 2);
  const housing = new T.Mesh(hg, bodyM); dm.add(housing);
  const faceG = new T.ShapeGeometry(rr(PW, PH, .14), 12); { const fp = faceG.attributes.position, fu = faceG.attributes.uv; for (let i = 0; i < fp.count; i++) fu.setXY(i, fp.getX(i) / PW + .5, fp.getY(i) / PH + .5); }   // rounded like the shell, so its corners no longer poke out past it
  const face = new T.Mesh(faceG, new T.MeshStandardMaterial({ map: housTex, metalness: .3, roughness: .5 })); face.position.set(0, 0, HD / 2 + .002); dm.add(face);
  // the LCD: a recessed black bezel with a thin steel lip, the glass over the screen
  const LW = .9, LH = LW * 200 / 512;
  const lcdLip = new T.Mesh(new T.ExtrudeGeometry(rr(LW + .12, LH + .12, .05), { depth: .012, bevelEnabled: false }), steel(0x8b919c, .8, .35)); lcdLip.position.set(0, LY, HD / 2 + .0035); dm.add(lcdLip);
  const lcdRim = new T.Mesh(new T.BoxGeometry(LW + .07, LH + .07, .02), steel(0x050609, .3, .7)); lcdRim.position.set(0, LY, HD / 2 + .012); dm.add(lcdRim);
  const lcdMesh = new T.Mesh(new T.PlaneGeometry(LW, LH), new T.MeshBasicMaterial({ map: lcdTex, toneMapped: false })); lcdMesh.position.set(0, LY, HD / 2 + .0225); dm.add(lcdMesh);
  const glass = new T.Mesh(new T.PlaneGeometry(LW, LH), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .1, metalness: 0, roughness: .03, depthWrite: false })); glass.position.set(0, LY, HD / 2 + .0245); dm.add(glass);
  // three rubber keys: rounded soft pads with their names printed on top (the middle one, ZERO/ABS, a shade lighter)
  const keyMeshes = [];
  [['PRESET', -.36], ['ZERO/ABS', 0], ['HOLD', .36]].forEach(([nm, x], i) => { const kg = new T.ExtrudeGeometry(rr(.32, .17, .07), { depth: .016, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 3, curveSegments: 10 }); const k = new T.Mesh(kg, i === 1 ? rubberHi : rubber); k.position.set(x, KY, HD / 2 + .002); dm.add(k); k.userData.key = ['preset', 'zero', 'hold'][i]; keyMeshes.push(k);
    const lt = canvasTex(256, 112, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#e4e9f2'; g.font = '800 ' + (nm.length > 5 ? 34 : 40) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nm, w / 2, h / 2 + 2); });
    const lb = new T.Mesh(new T.PlaneGeometry(.29, .136), new T.MeshBasicMaterial({ map: lt, transparent: true, depthWrite: false, toneMapped: false })); lb.position.set(x, KY, HD / 2 + .0325); dm.add(lb); lb.userData.key = k.userData.key; });
  // the ends: data-port cap + battery lid on the bottom end, the in/mm slide on the top end
  const port = new T.Mesh(new T.CylinderGeometry(.065, .065, .06, 24), steel(0x23262c, .2, .75)); port.rotation.z = Math.PI / 2; port.position.set(-HW / 2 - .015, -.22, 0); dm.add(port);
  const lid = new T.Mesh(new T.CylinderGeometry(.11, .11, .04, 36), steel(0x70767f, .85, .4)); lid.rotation.z = Math.PI / 2; lid.position.set(-HW / 2 - .02, .2, 0); dm.add(lid);
  const lidSlot = new T.Mesh(new T.BoxGeometry(.012, .15, .02), dark); lidSlot.position.set(-HW / 2 - .043, .2, 0); dm.add(lidSlot);
  const slide = new T.Mesh(new T.BoxGeometry(.05, .2, .1), steel(0x0b0c10, .3, .6)); slide.position.set(HW / 2 + .02, .1, 0); dm.add(slide);
  const thumb = new T.Mesh(new T.BoxGeometry(.06, .08, .07), steel(0x7a8394, .5, .5)); thumb.position.set(HW / 2 + .05, .14, 0); dm.add(thumb); slide.userData.key = 'units'; thumb.userData.key = 'units';
  // two rubber collars where the module grips the sleeve (placed in lcdUpdate: they follow the sleeve's width)
  const collTop = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 64), bodyM), collBot = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 64), bodyM); collBot.visible = false; digMod.add(collTop); digMod.add(collBot);   // (collTop is now the swell of the sleeve itself that the housing grows out of; the black rubber bands are gone)
  const plainSl = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 96), sleeveM); digMod.add(plainSl);   // the sleeve has no scale on the digital one: a plain cover over it
  const SEG7 = { '0': 'abcdef', '1': 'bc', '2': 'abdeg', '3': 'abcdg', '4': 'bcfg', '5': 'acdfg', '6': 'acdefg', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g' };
  function draw7(g, txt, right, y0, h){
    const dw = h * .5, t = h * .12, gap = h * .2, ink = '#18200f', ghost = 'rgba(24,32,15,.075)';
    const one = (x, set, col) => { g.fillStyle = col; const r = { a: [x + t * .7, y0, dw - 1.4 * t, t], d: [x + t * .7, y0 + h - t, dw - 1.4 * t, t], g: [x + t * .7, y0 + h / 2 - t / 2, dw - 1.4 * t, t], f: [x, y0 + t * .7, t, h / 2 - t * 1.1], e: [x, y0 + h / 2 + t * .4, t, h / 2 - t * 1.1], b: [x + dw - t, y0 + t * .7, t, h / 2 - t * 1.1], c: [x + dw - t, y0 + h / 2 + t * .4, t, h / 2 - t * 1.1] }; for (const k of set) g.fillRect(r[k][0], r[k][1], r[k][2], r[k][3]); };
    g.save(); g.translate(0, y0 + h / 2); g.transform(1, 0, -.1, 1, 0, 0); g.translate(0, -(y0 + h / 2));
    let x = right; const cells = []; for (let i = txt.length - 1; i >= 0; i--){ const ch = txt[i]; if (ch === '.'){ cells.push(['.', x - t]); x -= t + gap * .6; } else { x -= dw; cells.push([ch, x]); x -= gap; } }
    for (let n = 0; n < 6; n++){ const gx = right - (n + 1) * dw - n * gap - (txt.indexOf('.') >= 0 ? t + gap * .6 : 0) * 0; if (n >= cells.filter(c => c[0] !== '.').length) one(gx, 'abcdefg', ghost); }
    cells.forEach(([ch, cx]) => { if (ch === '.'){ g.fillStyle = ink; g.fillRect(cx, y0 + h - t, t, t); } else { one(cx, 'abcdefg', ghost); one(cx, SEG7[ch] || '', ink); } });
    g.restore();
  }
  const dispVal = () => S.hold != null ? S.hold : Math.round((S.zr != null ? R() - S.zr : S.pre != null ? R() + S.pre : R()) * 1e6) / 1e6;   // what the display shows: absolute, zeroed (INC), preset to a known size (PRE) or frozen (HOLD)
  function lcdUpdate(){
    digMod.visible = S.digital; if (!S.digital) return;
    const sc = lim((2 * SR + .3) / HH, .8, 1.1); digMod.scale.setScalar(sc);   // a slim body gets a slimmer module
    digMod.position.set(sleeveG.position.x, Y0 - .07 - HW * sc / 2, sleeveG.position.z + SR + .15);   // the display hangs on the body just under the lowest the thimble ever comes, so the thimble never slides over it
    const zc = -(SR + .15) / sc;
    plainSl.scale.set((SR + .008) / sc, SLEEVE_LEN / sc, (SR + .008) / sc); plainSl.position.set(0, ((sleeveG.position.y + SLEEVE_LEN * .5 - SKIRT) - digMod.position.y) / sc, zc);
    collTop.scale.set((SR + .03) / sc, (HW - .12) / sc, (SR + .03) / sc); collTop.position.set(0, 0, zc);
    const fine = HEADS[S.head] >= .5 && HEADS[S.head] < 2, dv = dispVal(), lab = S.zr != null ? 'INC' : S.pre != null ? 'PRE' : 'ABS', txt = S.mm ? (dv * 25.4).toFixed(3) : f4(dv) + (fine ? '0' : ''), key = txt + S.mm + lab + (S.hold != null); if (key === lcdKey) return; lcdKey = key;
    const g = lcdCv.getContext('2d'); g.fillStyle = '#b4c4aa'; g.fillRect(0, 0, 512, 200);
    const grd = g.createLinearGradient(0, 0, 0, 200); grd.addColorStop(0, 'rgba(255,255,255,.18)'); grd.addColorStop(.5, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,.08)'); g.fillStyle = grd; g.fillRect(0, 0, 512, 200);
    g.fillStyle = '#18200f'; g.textAlign = 'right'; g.textBaseline = 'middle'; draw7(g, txt, 466, 58, 92);   // (real seven-segment digits, with the unlit segments faintly showing)
    g.font = '800 24px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(lab, 16, 28); if (S.hold != null) g.fillText('HOLD', 16, 176); g.font = '800 34px Inter,sans-serif'; g.fillText(S.mm ? 'mm' : 'in', 452, 176);
    g.strokeStyle = '#18200f'; g.lineWidth = 3; g.strokeRect(430, 14, 44, 20); g.fillRect(474, 19, 5, 10); g.fillRect(434, 18, 26, 12);   // the battery symbol
    lcdTex.needsUpdate = true;
  }
  /* ---- the target: the setting ring or the part with the bore, with a quarter cut out of the front so the anvils can be seen ---- */
  const TX = 1.85, ringG = new T.Group(), holeG = new T.Group(); ringG.position.x = -TX; holeG.position.x = TX; scene.add(ringG); scene.add(holeG); const tkeys = { ring: '', hole: '' }, tbase = {};   // the setting ring and the part sit side by side; the mic hops between them
  /* the table: a precision-ground surface plate under the setting ring and the part, sized to fit them (it grows and shrinks with the head and the part) */
  const TABLE_Y = -2.4, TABLE_T = .35;
  const tableMat = window.__plate ? window.__plate(T).material(1) : new T.MeshStandardMaterial({ color: 0x2f3236, metalness: .15, roughness: .72 });
  const sideMat = new T.MeshStandardMaterial({ color: 0x2c3036, metalness: .25, roughness: .6, envMapIntensity: .3 });
  const tableMesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), [sideMat, sideMat, tableMat, sideMat, sideMat, sideMat]); tableMesh.position.y = TABLE_Y - TABLE_T / 2; scene.add(tableMesh);
  function fitTable(){
    const rr = ringG.userData.outer || 1.2, hr = holeG.userData.outer || 1.4, m = .9;
    const x0 = -TX - rr - m, x1 = TX + hr + m, zr = Math.max(rr, hr) + m;
    tableMesh.scale.set(x1 - x0, TABLE_T, zr * 2); tableMesh.position.set((x0 + x1) / 2, TABLE_Y - TABLE_T / 2, 0);
  }
  const SEC = { r: 1, h: 1, t: 0 };   // how far the section view is open on the ring and on the part (0 = whole, 1 = quarter cut out): eased every frame toward the switches
  const CUT_MID = 52, CUT_HALF = 48;   // degrees round the bore, measured in the plan view toward the default camera
  const hatch = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7d8696'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3e4553'; g.lineWidth = 6; for (let x = -w; x < w * 2; x += 26){ g.beginPath(); g.moveTo(x, h); g.lineTo(x + w, 0); g.stroke(); } });

  /* ---------- finished parts (request 89): each test bore sits in a turned, chamfered, stepped part, not a plain ring ---------- */
  // kinds: the outside shape of the part, as points (radius, y) from the top of the bore going out and down to the bottom; y = 0 is the top face, y = -d the bottom face
  const PART_KINDS = [
    { name: 'flanged bushing', color: 0xc9a24a, rough: .38, f: (r, d) => { const Rb = r + .42, Rf = r + .72, fl = Math.min(.16, d * .3); return { bolts: Rf - .16, bh: fl, pts: [[Rf - .05, 0], [Rf, -.05], [Rf, -fl], [Rb + .05, -fl], [Rb, -fl - .05], [Rb, -d + .06], [Rb - .06, -d]] }; } },
    { name: 'steel collar', color: 0x8d97a8, rough: .42, f: (r, d) => { const Ro = r + .55; return { pts: [[Ro - .06, 0], [Ro, -.06], [Ro, -d * .3], [Ro - .035, -d * .3], [Ro - .035, -d * .38], [Ro, -d * .38], [Ro, -d + .06], [Ro - .06, -d]] }; } },
    { name: 'stepped sleeve', color: 0xaab2c0, rough: .4, f: (r, d) => { const Ru = r + .66, Rl = r + .42, sh = d * .42; return { pts: [[Ru - .06, 0], [Ru, -.06], [Ru, -sh + .04], [Ru - .04, -sh], [Rl + .04, -sh], [Rl, -sh - .04], [Rl, -d + .05], [Rl - .05, -d]] }; } },
    { name: 'bearing housing', color: 0x6d7888, rough: .5, f: (r, d) => { const Ro = r + .62, Rf = r + .9, fl = Math.min(.2, d * .3); return { bolts: Rf - .15, bh: fl, pts: [[Rf - .06, 0], [Rf, -.06], [Rf, -fl], [Ro + .08, -fl], [Ro, -fl - .08], [Ro, -d + .05], [Ro - .05, -d]] }; } },
    { name: 'valve body', color: 0x56606e, rough: .55, f: (r, d) => { const Ro = r + .5, Rr = r + .68, a = d * .18, b = d * .82; return { pts: [[Ro - .05, 0], [Ro, -.05], [Ro, -a], [Rr, -a - .05], [Rr, -a - .16], [Ro, -a - .21], [Ro, -b + .21], [Rr, -b + .16], [Rr, -b + .05], [Ro, -b], [Ro, -d + .05], [Ro - .05, -d]] }; } },
    { name: 'wear sleeve', color: 0xb98a52, rough: .36, f: (r, d) => { const Ro = r + .36, Rf = r + .6, fl = Math.min(.12, d * .25); return { bolts: 0, pts: [[Rf - .04, 0], [Rf, -.04], [Rf, -fl], [Ro + .04, -fl], [Ro, -fl - .04], [Ro, -d + .04], [Ro - .04, -d]] }; } },
    { name: 'pilot hub', color: 0x9aa3b2, rough: .45, f: (r, d) => { const Rb = r + .4, Rf = r + .78, fl = Math.min(.22, d * .35); return { bolts: Rf - .17, by: -d + fl, bh: fl, pts: [[Rb - .05, 0], [Rb, -.05], [Rb, -d + fl + .05], [Rb + .05, -d + fl], [Rf - .05, -d + fl], [Rf, -d + fl - .05]].concat([[Rf, -d + .05], [Rf - .05, -d]]) }; } }
  ];
  const partKind = i => PART_KINDS[((i % PART_KINDS.length) + PART_KINDS.length) % PART_KINDS.length];
  const hatchR = (() => { const t = hatch.clone(); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); t.needsUpdate = true; return t; })();
  // builds a finished piece into group tg: the turned body (a revolved profile; the quarter cut out when sec is on, with the hatched cut faces), the chamfered bore, real bolt holes on a flange.
  // The setting ring (opts.ring) follows Mitutoyo's Type A steel ring: big 45 degree chamfers on the outside, a ground land in the middle of the bore with a hair of relief at each end, the size marked on the side face.
  const RING_KIND = { name: 'setting ring', color: 0xaeb5c1, rough: .3, f: (r, d) => { const Ro = r + .55, c = .09; return { pts: [[Ro - c, 0], [Ro, -c], [Ro, -d + c], [Ro - c, -d]] }; } };
  const faceTexCache = {};
  function ringFaceTex(label, rIn, rOut){
    const key = label + '|' + rIn.toFixed(3) + '|' + rOut.toFixed(3); if (faceTexCache[key]) return faceTexCache[key];
    const t = canvasTex(1024, 1024, (g, w, h) => {
      g.fillStyle = '#b4bbc7'; g.fillRect(0, 0, w, h);
      const sc = w / 2 / rOut; g.translate(w / 2, h / 2);
      for (let rr = rIn * sc; rr < rOut * sc; rr += 3.2){ g.strokeStyle = (Math.round(rr / 3.2) % 2) ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.06)'; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, rr, 0, 7); g.stroke(); }   // (the faint circles a surface grinder leaves)
      const mid = (rIn + rOut) / 2 * sc, bandPx = (rOut - rIn) * sc;
      g.scale(1, -1); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#3a4150';
      let fs = Math.min(120, bandPx * .42); g.font = '800 ' + fs + 'px Inter,sans-serif'; while (g.measureText(label).width > bandPx * 2.2 && fs > 24){ fs -= 4; g.font = '800 ' + fs + 'px Inter,sans-serif'; }
      g.fillText(label, 0, -mid); g.font = '700 ' + Math.max(22, fs * .5) + 'px Inter,sans-serif'; g.fillText('SETTING RING', 0, mid);
    });
    faceTexCache[key] = t; return t;
  }
  /* a full turn of lathe: the last ring of vertices is the first one again but sin(2 pi) is not exactly 0, so the two edges differ in the last bits and the rasterizer leaves hairline cracks along the seam (the back faces show through as a dotted dark line). Copy the first ring onto the last so they are the same numbers. */
  const closeSeam = (g, np, segs) => { const p = g.attributes.position; for (let j = 0; j < np; j++) p.setXYZ(segs * np + j, p.getX(j), p.getY(j), p.getZ(j)); p.needsUpdate = true; return g; };
  function buildPart(tg, r, d, sec, a0, a1, idx, opts){
    const ring = !!(opts && opts.ring), K = ring ? RING_KIND : partKind(idx), P = K.f(r, d), hd = 180 - (a1 - a0) * 90 / Math.PI;   // (hd: half of the cut-out, in degrees)
    const bore = ring ? [[r + .04, -d], [r + .012, -d + .03], [r + .012, -d + .13], [r, -d + .15], [r, -.15], [r + .012, -.13], [r + .012, -.03]] : [[r + .03, -d], [r, -d + .03], [r, -.045]];
    const poly = [[r + (ring ? .04 : .045), 0]].concat(P.pts, bore);
    const mat = new T.MeshStandardMaterial({ color: K.color, metalness: .85, roughness: K.rough, side: T.DoubleSide });
    const phi0 = sec ? Math.PI / 2 - a1 : 0, phiL = sec ? a1 - a0 : Math.PI * 2, segs = 96, keptDeg = phiL * 180 / Math.PI, a0d = a0 * 180 / Math.PI;
    let outerR = 0;
    // bolt holes: positions that fall wholly in the part that is kept
    const holes = []; if (P.bolts){ const hr = .075; for (let k = 0; k < 6; k++){ const deg = 15 + 60 * k, hw = Math.asin(Math.min(1, (hr + .04) / P.bolts)) * 180 / Math.PI, rel = (((deg - a0d) % 360) + 360) % 360; if (!sec || (rel - hw >= 0 && rel + hw <= keptDeg)) holes.push(deg * D2R); } }
    const faceY = P.by || 0;
    for (let i = 0; i < poly.length; i++){
      const p = poly[i], q = poly[(i + 1) % poly.length]; outerR = Math.max(outerR, p[0]);
      if (Math.abs(p[0] - q[0]) < 1e-6 && Math.abs(p[1] - q[1]) < 1e-6) continue;
      const flat = Math.abs(p[1] - q[1]) < 1e-6, x0 = Math.min(p[0], q[0]), x1 = Math.max(p[0], q[0]);
      if (flat && Math.abs(p[1] - faceY) < 1e-6 && P.bolts && x0 < P.bolts && x1 > P.bolts && i < poly.length - 1 && p[1] >= q[1] - 1e-9){   // the bolt face: a flat ring with real holes cut through it
        const shp = new T.Shape(); if (sec){ shp.absarc(0, 0, x1, a0, a1, false); shp.absarc(0, 0, x0, a1, a0, true); shp.closePath(); } else { shp.absarc(0, 0, x1, 0, Math.PI * 2, false); const ip = new T.Path(); ip.absarc(0, 0, x0, 0, Math.PI * 2, true); shp.holes.push(ip); }
        holes.forEach(a => { const hp = new T.Path(); hp.absarc(Math.cos(a) * P.bolts, Math.sin(a) * P.bolts, .075, 0, Math.PI * 2, true); shp.holes.push(hp); });
        const fm = new T.Mesh(new T.ShapeGeometry(shp, 48), mat); fm.rotation.x = Math.PI / 2; fm.position.y = faceY; tg.add(fm); continue;
      }
      if (ring && i === 0){   // the marked side face: size and name engraved on it
        const fm = new T.Mesh(new T.RingGeometry(x0, x1, 120, 1, sec ? (Math.PI * 2 - a1 + 0) * 0 + a0 : 0, sec ? a1 - a0 : Math.PI * 2), new T.MeshStandardMaterial({ map: ringFaceTex('Ø' + f4(ringD()) + ' in', x0, P.pts[0][0] + 0), metalness: .6, roughness: .35, side: T.DoubleSide }));
        fm.rotation.x = Math.PI / 2; fm.position.y = .001; tg.add(fm); continue;
      }
      const g = new T.LatheGeometry([new T.Vector2(p[0], p[1]), new T.Vector2(q[0], q[1])], segs, phi0, phiL); if (!sec) closeSeam(g, 2, segs); tg.add(new T.Mesh(g, mat));
    }
    if (sec){
      const shp = new T.Shape(); poly.forEach((p, i) => i ? shp.lineTo(p[0], p[1]) : shp.moveTo(p[0], p[1])); shp.closePath();
      const sg = new T.ShapeGeometry(shp);
      [a0, a1].forEach((a, ai) => { const f = new T.Mesh(sg, new T.MeshBasicMaterial({ map: hatchR, side: T.DoubleSide })); const out = ai ? .0025 : -.0025;   /* the cut face sits a hair INSIDE the kept metal (no depth offset): the offset used to pull its edge through the outer wall as a dotted slit when the opening faced away */ f.position.set(Math.sin(a) * out, 0, -Math.cos(a) * out); f.rotation.y = -a; tg.add(f); });
    }
    if (holes.length){   // the walls of each hole, a chamfer round its mouth and its floor
      const bh = P.bh || .16, wall = new T.MeshStandardMaterial({ color: 0x3a404c, metalness: .5, roughness: .55, side: T.DoubleSide }), floor = new T.MeshBasicMaterial({ color: 0x1b1f27 });
      const wg = new T.CylinderGeometry(.075, .075, bh, 28, 1, true), cg = new T.CylinderGeometry(.105, .075, .03, 28, 1, true), fg = new T.CircleGeometry(.075, 28);
      holes.forEach(a => { const x = Math.cos(a) * P.bolts, z = Math.sin(a) * P.bolts;
        const w = new T.Mesh(wg, wall); w.position.set(x, faceY - bh / 2, z); tg.add(w);
        const c = new T.Mesh(cg, mat); c.position.set(x, faceY - .014, z); tg.add(c);
        const f = new T.Mesh(fg, floor); f.rotation.x = -Math.PI / 2; f.position.set(x, faceY - bh + .002, z); tg.add(f); });
    }
    return { outer: ring ? outerR : Math.max(1.35, outerR), name: K.name };
  }
  function buildTarget(){ buildOne(ringG, true); buildOne(holeG, false); }
  function buildOne(tg, isRing){
    const dT = isRing ? ringD() : holeAt(), kk = isRing ? 'ring' : 'hole', kS = (() => { const v = isRing ? SEC.r : SEC.h; return v * v * (3 - 2 * v); })(), sec = kS > .004, half = CUT_HALF * kS, k = (isRing ? 'r' : 'h' + S.hole) + '|' + dT.toFixed(4) + '|' + (isRing ? '' : (S.holes[S.hole] || {}).depth) + '|' + Math.round(kS * 90) + (sec ? 's' : 'f');
    if (k === tkeys[kk]) return; tkeys[kk] = k;
    const base = isRing ? 'r' + S.head : 'h' + S.hole + '|' + (S.holes[S.hole] || {}).depth, swap = tbase[kk] !== undefined && tbase[kk] !== base; tbase[kk] = base;   // (a taper change as the head goes deeper rebuilds quietly; a new ring or part dissolves)
    const oldT = tg.children.filter(c => c.userData.holder), sprites = tg.children.filter(c => !c.userData.holder);
    const tkey = isRing ? 'R' + dT.toFixed(4) : 'H', keepTag = !!tg.userData.tag && tg.userData.tagKey === tkey && tg.userData.tag.parent === tg;   // (the label card is kept while the section opens or closes: only the solid is rebuilt each frame)
    if (!keepTag) sprites.forEach(c => { tg.remove(c); c.material && c.material.dispose(); c.material && c.material.map && c.material.map.dispose(); });
    if (swap && oldT.length){ const ghost = new T.Group(); ghost.position.copy(tg.position); tg.parent.add(ghost); oldT.forEach(o => ghost.add(o));
      Dissolve.out(ghost, { cells: 34, ms: 520, frame: () => {}, done: () => { tg.parent.remove(ghost); ghost.traverse(o => o.geometry && o.geometry.dispose()); } }); }
    else oldT.forEach(o => { tg.remove(o); o.traverse(m => { m.geometry && m.geometry.dispose(); if (m.material && m.material.dispose && !m.material.map) m.material.dispose(); }); });
    const target = new T.Group(); target.userData.holder = 1; tg.add(target);
    const r = dT / 2; let outer = isRing ? r + .55 : Math.max(1.35, r + .65), d = isRing ? .75 : lim((S.holes[S.hole] || BUILT[0]).depth, .5, 2.2);
    const a0 = (CUT_MID + half) * D2R, a1 = (CUT_MID - half + 360) * D2R;
    let partDone = false; { const PR = buildPart(target, r, d, sec, a0, a1, isRing ? -1 : S.hole, isRing ? { ring: true } : null); outer = PR.outer; partDone = true; target.userData.kind = PR.name; }
    if (!partDone){
    const sh = new T.Shape(); if (sec){ sh.absarc(0, 0, outer, a0, a1, false); sh.absarc(0, 0, r, a1, a0, true); sh.closePath(); } else { sh.absarc(0, 0, outer, 0, Math.PI * 2, false); const hp = new T.Path(); hp.absarc(0, 0, r, 0, Math.PI * 2, true); sh.holes.push(hp); }   // (section off: the whole ring, no quarter cut out)
    const geo = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 120 });
    const body = new T.Mesh(geo, new T.MeshStandardMaterial({ color: isRing ? 0xaeb5c1 : 0x77839a, metalness: .85, roughness: isRing ? .34 : .5, side: T.DoubleSide })); body.rotation.x = Math.PI / 2; target.add(body);
    (sec ? [a0, a1] : []).forEach(a => { const f = new T.Mesh(new T.PlaneGeometry(outer - r, d), new T.MeshBasicMaterial({ map: hatch, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); const m = (outer + r) / 2, out = 0; f.position.set(Math.cos(a) * m + Math.sin(a) * out, -d / 2, Math.sin(a) * m - Math.cos(a) * out);   // (exactly on the cut plane: an offset left a thin slit between the face and the solid)
      f.rotation.y = -a; target.add(f); });
    }
    // a tag beside it that always faces the camera: what this is and, for the ring, the size marked on it
    const top = isRing ? 'SETTING RING' : 'PART BORE', big = isRing ? 'Ø' + f4(ringD()) : '';
    const tex = keepTag ? null : canvasTex(1024, 400, (g, w, h) => {   // (a flat, quiet card: one thin accent bar (gold = setting ring, blue = part bore), the name in small caps, the size big, and one muted line saying what it is)
      const ac = isRing ? '#f0c23a' : '#4f9bff', rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
      rr(16, 12, w - 32, h - 40, 40); g.fillStyle = '#0c111b'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#2a3550'; g.stroke();
      g.save(); rr(16, 12, w - 32, h - 40, 40); g.clip(); g.fillStyle = ac; g.fillRect(16, 12, 14, h - 40); g.restore();
      g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = ac; g.font = '700 50px Inter,sans-serif'; try { g.letterSpacing = '7px'; } catch (e) {} g.fillText(top, 76, 76); try { g.letterSpacing = '0px'; } catch (e) {}
      const val = isRing ? big : 'Ø –.––––'; let fs = 150; g.font = '800 ' + fs + 'px Inter,sans-serif'; while (g.measureText(val).width > w - 300 && fs > 60){ fs -= 6; g.font = '800 ' + fs + 'px Inter,sans-serif'; }
      g.fillStyle = isRing ? '#ffffff' : '#8d9ab8'; g.fillText(val, 76, 208); if (isRing){ const vw = g.measureText(val).width; g.font = '700 50px Inter,sans-serif'; g.fillStyle = '#7d89a6'; g.fillText('in', 76 + vw + 16, 226); }
      g.fillStyle = '#7d89a6'; g.font = '600 38px Inter,sans-serif'; g.fillText(isRing ? 'Known size' : 'Size to find', 76, 324);
    });
    if (!keepTag){ const tag0 = new T.Sprite(new T.SpriteMaterial({ map: tex, toneMapped: false, depthWrite: false })); tag0.scale.set(1.3, 1.3 * 200 / 512, 1); tg.add(tag0); tg.userData.tag = tag0; tg.userData.tagKey = tkey; }
    { const tw = 1.3, tag = tg.userData.tag; tag.position.set(-(outer + tw / 2 + .09), -d / 2 + .3, .45 * outer); }   // (each card stands just left of its own piece, so the part card sits in the gap between the two and neither runs off the table)
    tg.userData.depth = d; tg.userData.outer = outer; tg.userData.baseY = TABLE_Y + d; tg.position.y = TABLE_Y + d + FL.k * 2.4; fitTable();   // (the part stands on the table)
    if (swap && oldT.length) Dissolve.in(target, { cells: 34, ms: 520, frame: () => {} });
  }
  /* ---------- keeping the picture in step with the state ---------- */
  let micY = 4.5, micGoal = 4.5, pivGoal = -TX;
  let micHeadSeen = null;
  function sync3d(){
    // a new head size: the whole instrument dissolves out (a copy of how it looked) and the rebuilt one dissolves back in
    let wholeSwap = false;
    if (micHeadSeen !== null && micHeadSeen !== S.head && mic.children.length){
      const ghost = mic.clone(true); ghost.position.copy(mic.position); ghost.quaternion.copy(mic.quaternion); ghost.scale.copy(mic.scale); ghost.traverse(o => { if (o.userData){ delete o.userData.dz; delete o.userData.paintJob; } }); mic.parent.add(ghost);
      Dissolve.out(ghost, { cells: 36, ms: 1050, frame: () => {}, done: () => { ghost.parent && ghost.parent.remove(ghost); } }); wholeSwap = true;
    }
    micHeadSeen = S.head;
    buildTarget(); buildHead(); buildBody();
    try { lcdUpdate(); } catch (e) {}
    if (wholeSwap){ buildNeck(Y0 + Eeff() * PVIS(S.head) - SKIRT - .24); Dissolve.in(mic, { cells: 36, ms: 1050, frame: () => {} }); }   // the neck (the little part between the sleeve and the head) is built BEFORE the dissolve-in starts, or it is made afterwards and pops in solid
    const cr = contactD() / 2;
    contacts.forEach(c => { c.userData.pin.position.x = cr; });
    cone.position.y = S.t;                                                                            // half the spread, over the cone's slope of 0.5
    headMat.transparent = S.cut; headMat.opacity = S.cut ? .22 : 1; headMat.depthWrite = !S.cut; headMat.needsUpdate = true; cone.visible = S.cut;
    if (sleeveHead !== S.head){ sleeveHead = S.head; sleeve.material.map.dispose(); sleeve.material.map = sleeveTex(S.head); sleeve.material.needsUpdate = true; }
    const sleeveY = Y0 + Eeff() * PVIS(S.head);
    sleeveG.position.y = sleeveY; collar.rotation.y = -S.nut * 900;
    buildNeck(sleeveY - SKIRT - .24);
    const edge = Y0 + (SPN() - S.t) * PVIS(S.head), rotMark = (split().T % 250) / 10;   // the thimble's lower edge rides down the sleeve; its marks turn round
    thimble.position.y = edge; thimble.rotation.y = -TAU * rotMark / 25;
    const tg = S.mode === 'ring' ? ringG : holeG, depthIn = tg.position.y + (S.inBore ? -Math.min(.34 + S.depth * Math.max(0, (tg.userData.depth || .75) - .7), S.digital ? Math.max(.34, Y0 - .07 - HW * digMod.scale.x - .12) : 1e9) : .72);   // (the display module hangs a fixed way up the body: the head stops going down before the module would reach the top face of the part, so no piece of the tool ever passes into the metal)
    pivGoal = S.mode === 'ring' ? -TX : TX;
    micGoal = depthIn; pivot.rotation.z = -S.tilt * D2R; mic.rotation.y = S.spin * D2R;
  }
  let flatDirty = true, glide = null;
  function stepSec(){
    const now = performance.now(), dt = Math.min(60, SEC.t ? now - SEC.t : 16); SEC.t = now; let ch = false;
    [['r', S.secRing], ['h', S.secHole]].forEach(([k, on]) => { const g = on ? 1 : 0, v = SEC[k]; if (v !== g){ SEC[k] = v < g ? Math.min(g, v + dt / 420) : Math.max(g, v - dt / 420); ch = true; } });
    if (ch){ buildTarget(); flatDirty = true; }
  }
  function loop(){
    adaptDpr(performance.now(), size);
    stepSec();
    glide = glide || window.__glide(S, { t: 'lin', tilt: 'lin', depth: 'lin' });
    glide(moving => { if (moving){ sync3d(); numbers(); flatDirty = true; } paint(); });   // (the scale cards count through on the way, with the picture)
    if (RP || ARW.visible) arwUpdate();
    requestAnimationFrame(loop);
  }
  // the two label cards keep one size on the screen however far the camera is: each frame the card is scaled by its distance from the camera, worked out from the field of view and the window height
  const CARD_PX = 165;
  function fitTags(){ const H = Math.max(1, renderer.domElement.clientHeight), f = 1 / Math.tan(camera.fov * Math.PI / 360), k = 2 * Math.max(105, Math.min(CARD_PX, H * .22)) / (f * H), v = new T.Vector3(); camera.updateMatrixWorld(); [ringG, holeG].forEach(g => { const t = g.userData.tag; if (!t) return; t.visible = !!S.exam || (!!SP.which && performance.now() - SP.t0 < 14000); t.getWorldPosition(v).applyMatrix4(camera.matrixWorldInverse); const d = Math.max(.05, -v.z); let f = 1; const el = performance.now() - SP.t0; if (SP.which && el < 14000){ const mine = SP.which === 'alt' ? ((Math.floor(el / 2400) % 2 === 0) === (g === ringG)) : ((SP.which === 'ring') === (g === ringG)); f = mine ? 1.1 + .07 * Math.sin(el / 230) : .82; t.material.opacity = mine ? 1 : .5; } else t.material.opacity = 1; t.scale.set(k * d * f, k * d * f * 200 / 512, 1); }); }
  /* the three split views: the same scene seen from the Front, the Right and the Top at once, each in its own frame over the picture (HTML frames; the canvas is scissored to them) */
  const triEl = $('triView'), triFrames = triEl ? [...triEl.querySelectorAll('.tv-c')] : [];
  const triSquare = () => Math.abs(S.tilt) < .2;
  function triSet(on){ TRI.on = on === undefined ? !TRI.on : !!on; if (triEl) triEl.hidden = !TRI.on;
    { const fb = $('flatBox'), hideB = $('mapHide'), showB = $('mapShow'); if (TRI.on && fb && fb.offsetParent !== null && hideB){ TRI.hid = true; hideB.click(); } else if (!TRI.on && TRI.hid && showB){ TRI.hid = false; showB.click(); } } /* (the flat view steps aside while the three views are open, and comes back after) */ const b = $('hudTri'); if (b){ b.classList.toggle('on', TRI.on); b.setAttribute('aria-pressed', String(TRI.on)); } if (!TRI.on){ renderer.setScissorTest(false); } triUi(); }
  function triUi(){ const sq = triSquare(); triFrames.forEach(f => { f.classList.toggle('ok', sq); f.classList.toggle('bad', !sq); const c = f.querySelector('b'); if (c) c.textContent = sq ? '✓ Square' : 'Tilted ' + Math.abs(S.tilt).toFixed(1) + '°'; }); }
  function renderTri(){
    if (!triEl || triEl.hidden) return;
    if (!TRI.cam) TRI.cam = new T.PerspectiveCamera(24, 1, .1, 100);
    const cr = renderer.domElement.getBoundingClientRect(), v = new T.Vector3(); head.getWorldPosition(v); v.y += .2;
    if (TRI.big && !TRI.exit){ const pr = (triEl.offsetParent || document.body).getBoundingClientRect(); Object.assign(triEl.style, { left: (cr.left - pr.left + 56) + 'px', top: (cr.top - pr.top) + 'px', width: (cr.width - 56) + 'px', height: (cr.height - 70) + 'px', right: 'auto', bottom: 'auto' }); }   // (the panes sit exactly on the 3D picture: never over the readout or the hint below it)
    const dist = TRI.exit ? 13 + (10.5 - 13) * TRI.exit.e : TRI.big ? 13 : 10.5, dirs = { front: [0, 0, 1], right: [1, 0, 0], top: [0, 1, 0] };
    const other = S.mode === 'ring' ? holeG : ringG, tags = [ringG, holeG].map(g => g.userData.tag).filter(Boolean), ov = other.visible; other.visible = false; const tvis = tags.map(t => t.visible); tags.forEach(t => t.visible = false);   // (only the piece the head is in, no label cards: nothing gets in the way of the view)
    if (TRI.big && !TRI.exit){ const cc = new T.Color(), ca = renderer.getClearAlpha(); renderer.getClearColor(cc); renderer.setScissorTest(false); renderer.setClearColor(0x070a10, 1); renderer.clear(); renderer.setClearColor(cc, ca); }   // (the split view paints the whole picture dark first, then each pane)
    renderer.setScissorTest(true);
    triFrames.forEach(f => {
      const r = f.getBoundingClientRect(); if (r.width < 4) return; const d = dirs[f.dataset.v], x = r.left - cr.left, y = cr.bottom - r.bottom;
      TRI.cam.position.set(v.x + d[0] * dist, v.y + d[1] * dist, v.z + d[2] * dist); TRI.cam.up.set(0, d[1] ? 0 : 1, d[1] ? -1 : 0); TRI.cam.lookAt(v); TRI.cam.aspect = r.width / r.height; TRI.cam.updateProjectionMatrix();
      renderer.setViewport(x, y, r.width, r.height); renderer.setScissor(x, y, r.width, r.height); renderer.render(scene, TRI.cam);
    });
    renderer.setScissorTest(false); renderer.setViewport(0, 0, cr.width, cr.height); other.visible = ov; tags.forEach((t, i) => t.visible = tvis[i]);
  }
  function paint(){ fitTags();
    FL.k += (FL.goal - FL.k) * .08; if (Math.abs(FL.goal - FL.k) < .002) FL.k = FL.goal;
    if (FL.k !== FL.last){ FL.last = FL.k; [ringG, holeG].forEach(g => { if (g.userData.baseY != null) g.position.y = g.userData.baseY + FL.k * 2.4; }); const op = Math.max(0, 1 - FL.k * 2); tableMesh.material.forEach(m => { if (!m.transparent){ m.transparent = true; m.needsUpdate = true; } m.opacity = op; }); tableMesh.visible = op > .01; sync3d(); }
    const hop = Math.abs(pivGoal - pivot.position.x) > .004, gy = hop ? Math.max(micGoal, 1.7 + Math.max(ringG.position.y, holeG.position.y)) : micGoal;   // to change over, lift clear of both rims first, slide, then come down
    micY += (gy - micY) * .18; if (Math.abs(gy - micY) < .002) micY = gy; pivot.position.y = micY; mic.position.y = 0;   // (the head tilts about its three contacts, the way a real one rocks in a bore: the contacts stay on the wall, the head swings round them. It used to tilt about a point high above the part, which swung the head sideways into the metal)
    if (hop && micY > 1.5 + Math.max(ringG.position.y, holeG.position.y)){ pivot.position.x += (pivGoal - pivot.position.x) * .14; if (Math.abs(pivGoal - pivot.position.x) < .004) pivot.position.x = pivGoal; }
    controls.update(); if (sv) sv.step(); makeRoom(); if (!TRI.big || TRI.exit) renderer.render(scene, camera); if (TRI.on) renderTri();
    if (flatDirty){ flatDirty = false; drawFlat(); }
  }

  /* ================= the flat view: sleeve and thimble unrolled, with the vernier ================= */
  const cv = $('bc'), cx = cv.getContext('2d'); let W = 520, H = 300;
  /* Down the picture is round the micrometer. A thimble mark is spd tall; vernier line n lies n * 0.9 of that below the datum, exactly as on the sleeve,
     so line j meets a thimble mark when the reading ends in j ten-thousandths. */
  function drawFlat(){
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
    const k = W / 900, sp = split(), top = 6 * k, yA = top + (H - top) * .31, spd = (H - yA - 20 * k) / 9.7, sx0 = 190 * k, sL = 430 * k, tx = sx0 + sL * (1 - lim(S.t + Eeff(), 0, SPN()) / SPN()), edge = W - 126 * k, tw = edge - tx;   // the strip right of the thimble belongs to the end view
    const v = (sp.T % 250) / 10, fl = Math.floor(v + 1e-9), f = v - fl;
    const line = (x0, y0, x1, y1, lw, col) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); };
    const grad = (y0, y1, stops) => { const g = cx.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
    cx.textBaseline = 'middle';
    // the sleeve
    cx.fillStyle = grad(top, H, [[0, '#aab1bd'], [.28, '#eef0f4'], [.7, '#d4d8df'], [1, '#9ca3b0']]); cx.fillRect(8 * k, top, tx - 8 * k, H - top);
    const ink = '#0d1118';
    cx.fillStyle = ink; cx.textAlign = 'center'; cx.font = '700 ' + (26 * k) + 'px Inter,sans-serif';
    for (let i = 0, nL = Math.round(SPN() / .025); i <= nL; i++){ const x = sx0 + sL * (1 - i * .025 / SPN()), name = gradName(HEADS[S.head] + i * .025); if (x > tx + .5) continue; line(x, yA, x, yA - (name ? 44 : 27) * k, (name ? 3.4 : 2.2) * k, ink); if (name) cx.fillText(name, Math.min(x, tx - 20 * k), yA - 62 * k); }
    cx.textAlign = 'left'; cx.font = '600 ' + (19 * k) + 'px Inter,sans-serif'; cx.fillText('1 DIV. .0001"', 18 * k, top + 15 * k); cx.textAlign = 'center';
    cx.font = '700 ' + (21 * k) + 'px Inter,sans-serif';
    for (let n = 0; n <= 10; n++){ const y = yA + n * .9 * spd, lit = S.reveal && n === sp.j; line(54 * k, y, tx, y, (lit ? 4 : n === 0 ? 3 : 1.8) * k, lit ? '#0a8f3c' : ink); cx.fillStyle = lit ? '#0a8f3c' : ink; cx.fillText(String(n), 32 * k, y); }
    // the thimble, over the sleeve from its edge on
    cx.save(); cx.beginPath(); cx.rect(tx, top, tw, H - top); cx.clip();
    cx.fillStyle = grad(top, H, [[0, '#7f899d'], [.3, '#f6f8fb'], [.72, '#c3cad6'], [1, '#6b7589']]); cx.fillRect(tx, top, tw, H - top);
    cx.fillStyle = ink; cx.textAlign = 'left'; cx.font = '700 ' + Math.min(27 * k, spd * .92) + 'px Inter,sans-serif';
    for (let m = -6; m <= 11; m++){
      const mark = (((fl + m) % 25) + 25) % 25, y = yA + (m - f) * spd; if (y < top + 4 * k || y > H - 3 * k) continue;
      const n = (m - f) / .9, lit = S.reveal && Math.abs(n - sp.j) < .02, major = mark % 5 === 0;
      line(tx, y, tx + (major ? 86 : 58) * k, y, (lit ? 4.4 : major ? 3.2 : 2) * k, lit ? '#0a8f3c' : ink); cx.fillText(String(mark), tx + 96 * k, y);
    }
    cx.restore(); line(tx, top, tx, H, 3 * k, '#2a3140');
    // the end view of the head: the three anvils and the bore (its own strip on the right)
    cx.fillStyle = '#8b95a8'; cx.textAlign = 'center'; cx.font = '600 ' + (19 * k) + 'px Inter,sans-serif'; cx.fillText('END VIEW', W - 62 * k, top + 134 * k);
    const ex = W - 62 * k, ey = top + 60 * k, pxIn = 84 * k / HEND(S.head);
    cx.fillStyle = '#10151f'; cx.beginPath(); cx.arc(ex, ey, 52 * k, 0, TAU); cx.fill();
    cx.lineWidth = 2.4 * k; cx.strokeStyle = S.mode === 'ring' ? '#e6c200' : '#c9d2e6'; cx.beginPath(); cx.arc(ex, ey, dTrue() / 2 * pxIn, 0, TAU); if (S.inBore || S.mode === 'ring') cx.stroke();
    for (let i = 0; i < 3; i++){ const a = (90 + i * 120) * D2R, r = contactD() / 2 * pxIn; line(ex, ey, ex + Math.cos(a) * r, ey - Math.sin(a) * r, 3 * k, '#6f7b94'); cx.fillStyle = '#f0c761'; cx.beginPath(); cx.arc(ex + Math.cos(a) * r, ey - Math.sin(a) * r, 4.6 * k, 0, TAU); cx.fill(); }
  }

  /* ---------- ui ---------- */
  const unit = v => S.mm ? (v * 25.4).toFixed(3) + ' mm' : f4(v) + ' in';
  const put = (e, v) => { if (e && e.textContent !== v) e.textContent = v; };
  function numbers(){
    const sp = split(), hs = HEADS[S.head];
    put($('cS'), f3(hs + sp.n * .025)); put($('cSn'), 'last line covered'); put($('cT'), f3(sp.k * .001)); put($('cTn'), sp.k + ' × .001'); put($('cV'), f4(sp.j * .0001)); put($('cVn'), sp.j + ' × .0001');
    { const dv = S.digital ? dispVal() : R(), fn = S.digital && HEADS[S.head] >= .5 && HEADS[S.head] < 2; put($('cR'), S.mm ? (dv * 25.4).toFixed(3) : f4(dv) + (fn ? '0' : '')); } { const ml = S.hold != null ? 'HOLD: frozen' : S.zr != null ? 'ZERO: change only' : S.pre != null ? 'PRESET' : ''; $('cRu').textContent = (S.mm ? 'millimeters' : 'inches') + (ml ? ' · ' + ml : ''); const cd = $('cR').closest('.card'); if (cd) cd.classList.toggle('keyed', !!ml); }   // (the big reading is always exactly what the LCD shows)
  }
  // the panel is written many times a second while something moves: only what really changed goes to the page (writing the same words again made the browser lay the whole page out again)
  const txt = (e, v) => { if (e && e.__t !== v || e && e.textContent !== v && !e.firstElementChild){ e.textContent = v; e.__t = v; } }, htm = (e, v) => { if (e && e.__h !== v){ e.innerHTML = v; e.__h = v; } }, cla = (e, v) => { if (e && e.className !== v) e.className = v; }, dis = (e, v) => { if (e && e.disabled !== !!v) e.disabled = !!v; }, att = (e, k, v) => { if (e && e.getAttribute(k) !== v) e.setAttribute(k, v); };
  // two notes that take turns share one place, as tall as the taller one: the panel under them never moves
  const turns = (e, list, on) => { if (!e) return; const k = list.join('\u0001'); if (e.__k !== k){ e.__k = k; e.innerHTML = list.map(x => '<span>' + x + '</span>').join(''); e.classList.add('turns'); } [...e.children].forEach((c, i) => c.classList.toggle('on', i === on)); };
  function ui(){
    const s = status(), hs = HEADS[S.head]; numbers(); document.body.classList.toggle('auto-run', !!(S.auto || S.both));
    const st = $('stat'); txt(st, s[0]); cla(st, 'chip ' + s[1]);
    txt($('insBtn'), S.inBore ? 'Take it out' : 'Put it in'); dis($('ratBtn'), !S.inBore);
    $('tR').value = Math.round(S.t / MIN_STEP); $('nR').value = Math.round(S.nut / MIN_STEP);
    txt($('headNote'), 'This head measures ' + unit(hs) + ' to ' + unit(HEND(S.head)) + '. The display shows the size directly, so pick the head whose range holds the bore you want to measure.');
    { const hs = $('holeSel'), v = S.picked ? String(S.hole) : ''; if (hs.value !== v) hs.value = v; }
    { const rd = $('ringDia'); if (rd) htm(rd, '<span>Setting ring</span><b>Ø' + (S.mm ? (ringD() * 25.4).toFixed(3) + ' mm' : f4(ringD()) + ' in') + '</b>'); const eb = $('examHud'); if (eb) att(eb, 'aria-pressed', String(!!S.exam)); }
    turns($('holeNote'), ['The ring is marked ' + unit(ringD()) + '. Set the micrometer to it first.', S.holes[S.hole] && S.holes[S.hole].d < HEADS[0] ? 'This hole is smaller than the smallest head (' + unit(HEADS[0]) + '). A bore micrometer cannot reach it: check it with pin gauges.' : S.holes[S.hole] ? 'Depth of this bore: ' + unit(S.holes[S.hole].depth) + '. Measure near the mouth and deeper in, and across two directions.' : ''], S.mode === 'ring' ? 0 : 1);
    const cal = Math.abs(Eeff()) < .00005; const sn = $('setNote'); if (sn && !sn.__made){ sn.__made = true; sn.innerHTML = '<span id="setSay"></span><span class="rf-p"><b class="rf">Red flag:</b> if you cannot make it read the ring to the thou (.001 in), or better to the tenth (.0001 in), do not use it until it is fixed or recalibrated. A wrong reading on the ring is a wrong reading on every part.</span>'; } turns($('setSay'), ['Put it in the setting ring and turn until snug. The reading must match the size marked on the ring. If not, turn the setting nut.', 'Set: it reads the ring size exactly.'], cal ? 1 : 0);
    txt($('hint'), s[1] === 'ok' ? (S.digital ? 'Snug. Read the number on the display.' : 'Snug. Read the last sleeve line the thimble covered, then add the thimble and the vernier.') : 'Spread the contacts until they touch the bore, then read the scales. Drag the thimble up or down to spread the contacts; drag anywhere else to orbit, scroll to zoom.');
    document.getElementById('view').classList.toggle('digi', S.digital); [...$('rdSeg').children].forEach(x => x.classList.toggle('on', (x.dataset.r === 'd') === S.digital));
    txt($('autoBtn'), S.auto ? 'Stop the auto measure' : (S.mode === 'ring' ? 'Auto measure and set' : 'Auto measure the part: ring first')); $('autoBtn').classList.toggle('on', !!S.auto);
    S.cut = false; { const ch = document.getElementById('cutHud'); if (ch) att(ch, 'aria-pressed', String(!!(S.secRing || S.secHole))); }   // (the section view never cuts the tri mic itself: it cuts the setting ring and the part bore)
    [['secRingBtn', 'secRing', 'Ring section'], ['secHoleBtn', 'secHole', 'Bore section']].forEach(([id, key, nm]) => { const b = $(id); if (!b) return; txt(b, nm + ': ' + (S[key] ? 'on' : 'off')); b.classList.toggle('on', !!S[key]); att(b, 'aria-pressed', String(S[key])); });
    triUi();
    if ($('boreHud')){
      const ICN = {"ring":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"8.5\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/></svg>","in":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 3v11M7.5 10l4.5 4.5 4.5-4.5\"/><path d=\"M5 17v3h14v-3\"/></svg>","out":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 15V4M7.5 8L12 3.5 16.5 8\"/><path d=\"M5 17v3h14v-3\"/></svg>","sq":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 4v16h16L5 4z\"/><path d=\"M5 15h5v5\"/></svg>","auto":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M10 8.5v7l6-3.5z\"/></svg>","stop":"<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><rect x=\"8.5\" y=\"8.5\" width=\"7\" height=\"7\" rx=\"1.5\"/></svg>"}, setIc = (b, k, tip) => { if (b.dataset.ic !== k){ b.dataset.ic = k; b.innerHTML = ICN[k]; } att(b, 'aria-label', tip.split('\n')[0]); att(b, 'data-tip', tip); };
      dis($('hudIn'), S.inBore); dis($('hudOut'), !S.inBore); dis($('hudRat'), !S.inBore);
      { const m = $('hudMode'), tb = S.mode === 'ring', tip = tb ? 'To the part bore\nStop measuring the setting ring and measure the bore of your part.' : 'To the setting ring\nStop measuring the part and go back to the setting ring.'; att(m, 'data-s', tb ? 'To bore' : 'To ring'); att(m, 'data-tip', tip); att(m, 'aria-label', tip.split('\n')[0]); }
      { const rs = !!S.auto && S.mode === 'ring' && !S.both; setIc($('hudRing'), rs ? 'stop' : 'ring', rs ? 'Stop\nStop the auto measure.' : 'Setting ring\nMeasure the setting ring and set the micrometer on it.'); $('hudRing').classList.toggle('on', rs); }
      setIc($('hudPart'), S.both ? 'stop' : 'auto', S.both ? 'Stop auto measure\nStop the machine where it is.' : 'Auto measure the part\nFirst measures and sets on the setting ring, then measures the part you chose.'); att($('hudPart'), 'data-s', S.both ? 'Stop' : 'Auto'); att($('hudRing'), 'data-s', S.auto && S.mode === 'ring' && !S.both ? 'Stop' : 'Ring'); $('hudPart').classList.toggle('on', !!S.both);
      txt($('hudTarget'), S.mode === 'ring' ? 'Target: setting ring, ' + unit(ringD()) : S.picked && S.holes[S.hole] ? 'Part: ' + pname(S.holes[S.hole]) : 'Part: none yet, choose one on the left');
    }
    $('revBtn').classList.toggle('on', S.reveal); txt($('actual'), S.reveal ? 'Actual size: ' + unit(S.mode === 'ring' ? ringD() : holeAt()) : '');
  }
  const render = () => { ui(); sync3d(); flatDirty = true; };

  /* ---------- auto measure: picks the head, goes in, ratchets snug at each depth and reads; in the ring it also turns the setting nut ---------- */
  let autoId = 0;
  const sleepMs = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  function autoStop(){ if (!S.auto) return; S.auto = false; S.both = false; autoId++; ui(); }
  { const x = document.getElementById('adX'); if (x) x.addEventListener('click', () => { autoStop(); dockOpen(false); }); }
  const SLOWK = () => document.body.classList.contains('guiding') ? 4.2 : 2.6;   // Auto measure works at a watchable pace (about 2.6x the old speed: every move, pause and spread is longer); inside the How do I use it? tour it is slower still
  /* sliding the tri mic out with the prongs spread against the bore drags them over the surface and scratches it: say so and do not let it out until they are backed off */
  let retractT = 0;
  const touchWarn = () => {
    if (!S.inBore || !(contactD() >= dEff() - 2e-4 || S.t >= tMax() - 1e-6 || S.t >= SPN() - 1e-6)) return false;
    const m = 'Retract the prongs first: sliding the tri mic out with the contacts spread against the bore will scratch the part. Back the ratchet off, then take it out.';
    S.msg = m; $('hint').textContent = m; $('stat').textContent = 'Retract the prongs first'; $('stat').className = 'chip warn'; hudSay(m); clearTimeout(retractT); retractT = setTimeout(() => hudSay(''), 5200); return true;
  };
  /* moving the tool along the bore while the contacts are fully extended drags them over the wall: warn and do not let it move until the ratchet is backed off */
  let extT = 0;
  const extWarn = () => {
    if (!S.inBore || !(S.click || contactD() >= dEff() - 2e-4 || S.t >= tMax() - 1e-6)) return false;
    const m = 'Do not move the tool while the contacts are fully extended. Dragging it drags the three contacts across the wall and scratches the ' + (S.mode === 'ring' ? 'setting ring' : 'part') + '. Back the ratchet off first, then move the tool.';
    S.msg = m; $('hint').textContent = m; $('stat').textContent = 'Back the ratchet off before moving the tool'; $('stat').className = 'chip warn'; hudSay(m); clearTimeout(extT); extT = setTimeout(() => hudSay(''), 5200); return true;
  };
  const hudSay = m => { const e = $('hudSay'); if (e){ e.textContent = m || ''; e.classList.toggle('on', !!m); } };
  // the ANALYSIS panel (was the Auto measure panel) under the 3D view: what the machine is doing (adSay) and the result card (adRes). It opens with the first line and stays until it is closed.
  /* the panel is as tall as what is in it (never clipped, never more than 45% of the window): the 3D view above gives up exactly that much */
  if ($('absBtn')) $('absBtn').addEventListener('click', () => { if (S.auto) return; absReset(); render(); hudSay('Back to absolute (ABS): the display shows the true size.'); });
  const keyed = () => S.hold != null || S.zr != null || S.pre != null;
  const absReset = () => { if (!keyed()) return false; S.hold = null; S.zr = null; S.pre = null; return true; };   // HOLD, ZERO and PRESET off: the display shows the true size again
  function fitDock(){ const d = $('autoDock'), v = $('view'); if (!d || !v || d.hidden) return; const pd = Math.round(Math.max(170, Math.min(300, (v.clientHeight || innerHeight) * .4))); if (v.style.getPropertyValue('--pd') !== pd + 'px') v.style.setProperty('--pd', pd + 'px'); }   /* fixed height: depends only on the view, never on how many steps are listed, so nothing moves while a run adds steps */
  window.addEventListener('resize', fitDock);
  const dockOpen = on => { const d = $('autoDock'); if (!d) return; if (d.hidden === !on && document.body.classList.contains('autodock') === !!on) return; d.hidden = !on; document.body.classList.toggle('autodock', !!on); if (on) fitDock(); setTimeout(() => window.dispatchEvent(new Event('resize')), 60); };
  /* the ANALYSIS panel: every line the machine says becomes a numbered step (the newest one lit), the header says what the machine is doing, the results and a short how-to-read-it sit on the right */
  let adSteps = [];
  const adHead = () => { const e = $('adWhat'); if (!e) return; e.textContent = S.both ? 'Auto measure: the setting ring first (the master), then your bore. Each step appears below as it happens, the numbers land on the right.' : S.mode === 'ring' ? 'Setting ring: a master of known size. The machine compares the micrometer to it and trims the setting nut until they agree.' : 'Part bore: the machine picks the right head, reads the bore at three depths and reports the size and any taper.'; };
  const adState = done => { const e = $('adState'); if (!e) return; e.textContent = done ? 'Complete' : 'Working'; e.classList.toggle('done', !!done); };
  let adIdx = [], adSel = -1;   // adIdx[i] = how many replay frames existed when step i was said: the frame that follows it is where a click on the step goes back to
  const adDraw = () => { const e = $('adSay'); if (!e) return; const col = e.closest('.ad-col'), atEnd = !col || col.scrollTop + col.clientHeight >= col.scrollHeight - 40, doneNow = $('adState').classList.contains('done'), n = adSteps.length, had = e.children.length;
    while (e.children.length > n) e.lastElementChild.remove();
    for (let i = 0; i < n; i++){
      let b = e.children[i]; if (b && b.__s !== adSteps[i]){ b.lastElementChild.textContent = b.__s = adSteps[i]; }
      if (!b){ b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.setAttribute('aria-label', 'Go back to step ' + (i + 1)); b.innerHTML = '<span class="n">' + (i + 1) + '</span><span class="t"></span>'; b.lastElementChild.textContent = b.__s = adSteps[i]; if (had) b.classList.add('in'); e.appendChild(b); }
      b.classList.add('st'); b.classList.toggle('now', i === n - 1 && !doneNow); b.classList.toggle('sel', i === adSel);
    }
    if (col && atEnd && adSel < 0 && n !== had) requestAnimationFrame(() => col.scrollTo({ top: col.scrollHeight, behavior: 'smooth' })); };
  const dockReset = () => { adSteps = []; adIdx = []; adSel = -1; adState(false); adHead(); adDraw(); adHelp(''); };
  const dockSay = m => { if (!$('adSay')) return; if (m){ if (adSteps[adSteps.length - 1] !== m){ adSteps.push(m); adIdx.push(AUTOLOG.length); } adHead(); adDraw(); dockOpen(true); requestAnimationFrame(fitDock); } };
  const adHelp = kind => { const h = $('adHelp'); if (!h) return; if (!kind){ h.innerHTML = ''; h.classList.remove('on'); $('autoDock').classList.remove('has-help'); return; }
    const L = kind === 'ring' ? ['<b>The ring is the master.</b> Its size is marked on it and known exactly, so the micrometer is checked against it before it touches your part.', '<b>The setting nut</b> turns a hair until the display agrees with the ring. Clockwise lowers the reading, counterclockwise raises it.', '<b>Why it matters:</b> from now on every reading starts from a trusted zero. Next, pick your part bore and run Auto measure again.']
      : ['<b>Three depths.</b> The bore is read near the mouth, in the middle and deep inside, because a bore is rarely the same size all the way down.', '<b>Mouth to deep</b> is the deep reading minus the mouth reading. A plus means the bore opens up toward the bottom, a minus means it closes in. Under a quarter of a thou (.00025 in, 0.006 mm) counts as straight.', '<b>Trust the numbers</b> only if the micrometer was set on the ring first. If it was not, all three readings are high by the same amount.'];
    h.innerHTML = '<h4>How to read this</h4><ul>' + L.map(x => '<li>' + x + '</li>').join('') + '</ul>'; h.classList.add('on'); $('autoDock').classList.add('has-help'); };
  const resCard = html => { const r = $('adRes'); if (r){ r.innerHTML = html || ''; r.classList.toggle('on', !!html); if (html){ const fin = html.indexOf('class="ar-v') >= 0; adState(fin); adHelp(fin ? (html.indexOf('Setting ring: set') >= 0 ? 'ring' : 'part') : ''); adDraw(); dockOpen(true); requestAnimationFrame(fitDock); } } const o = $('autoRes'); if (o){ o.innerHTML = ''; o.classList.remove('on'); } };
  const arChip = (lab, val, sub, cls) => '<div class="ar-c ' + (cls || '') + '"><span>' + lab + '</span><b>' + val + '</b><i>' + sub + '</i></div>';
  const arCard = (title, sub, chips, verdict, vcls) => '<div class="ar-h">' + title + '</div>' + (sub ? '<div class="ar-sub">' + sub + '</div>' : '') + '<div class="ar-grid">' + chips.join('') + '</div>' + (verdict ? '<div class="ar-v ' + (vcls || 'ok') + '">' + verdict + '</div>' : '');
  /* the replay: every auto measure keeps a list of what it did (a picture of the state at each step); the Step through button walks that list, putting the tool back into each state with blue 3D arrows on the part */
  const AUTOLOG = []; let RP = null, rpId = 0, rpHtml = '';
  const rec = (kind, title, text) => AUTOLOG.push({ kind, title, text, mode: S.mode, hole: S.hole, head: S.head, inBore: S.inBore, depth: S.depth, t: S.t, nut: S.nut, tilt: S.tilt });
  const replayBtn = () => '<button class="ar-step" id="arReplay" type="button"><i class="fa-solid fa-list-ol"></i> Step through what it did</button>';
  const ARW = new T.Group(); ARW.visible = false; ARW.renderOrder = 999; scene.add(ARW);
  const arwMat = new T.MeshBasicMaterial({ color: 0x4d9bff, depthTest: false, transparent: true, opacity: .95 });
  const mkArrow = () => { const g = new T.Group(), sh = new T.Mesh(new T.CylinderGeometry(.03, .03, 1, 12), arwMat), tip = new T.Mesh(new T.ConeGeometry(.1, .26, 16), arwMat); sh.renderOrder = tip.renderOrder = 999; g.add(sh, tip); g.userData = { sh, tip }; g.visible = false; ARW.add(g); return g; };
  const ARROWS = [mkArrow(), mkArrow(), mkArrow()];
  const arcG = new T.Group(), arcM = new T.Mesh(new T.TorusGeometry(1, .026, 10, 64, Math.PI * 1.5), arwMat), arcTip = new T.Mesh(new T.ConeGeometry(.1, .24, 16), arwMat); arcM.renderOrder = arcTip.renderOrder = 999; arcG.add(arcM, arcTip); arcG.visible = false; ARW.add(arcG);
  const aV = new T.Vector3(), bV = new T.Vector3(), cV = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  function putArrow(g, from, to){ const L = from.distanceTo(to); if (L < .1){ g.visible = false; return; } g.visible = true; aV.copy(to).sub(from).normalize(); g.position.copy(from); g.quaternion.setFromUnitVectors(UP, aV); const sl = Math.max(.02, L - .26); g.userData.sh.scale.y = sl; g.userData.sh.position.y = sl / 2; g.userData.tip.position.y = sl + .13; }
  function arwUpdate(){
    if (!RP){ ARW.visible = false; return; } const k = AUTOLOG[RP.i].kind, tg = S.mode === 'ring' ? ringG : holeG; ARW.visible = true; ARW.updateMatrixWorld(true);
    const pulse = .72 + .28 * Math.sin(performance.now() / 260); arwMat.opacity = .6 + (pulse - .72) * .5 + .12; ARROWS.forEach(a => { a.visible = false; }); arcG.visible = false;
    head.getWorldPosition(cV); const hy = cV.y;
    if (k === 'head' || k === 'out' || k === 'read'){ contacts.forEach((c, i) => { c.userData.pin.getWorldPosition(aV); bV.set(aV.x - cV.x, 0, aV.z - cV.z); if (bV.lengthSq() < 1e-6) bV.set(1, 0, 0); bV.normalize(); const inward = k !== 'read';   // (reading: the contacts spread out to the wall; head / out: they are pulled IN, never spread, while the tool goes in or comes out)
      const from = aV.clone().addScaledVector(bV, inward ? .8 : .05), to = aV.clone().addScaledVector(bV, inward ? .1 : .95); putArrow(ARROWS[i], from, to); }); }
    else if (k === 'in'){ const top = cV.clone(); top.x += 1.25; top.y = hy + 2.1; const low = top.clone(); low.y = hy + .75; putArrow(ARROWS[0], top, low); }
    else if (k === 'taper'){ tg.getWorldPosition(aV); const hr = (S.holes[S.hole] ? S.holes[S.hole].d : .5) / 2 * 1.2 + .55, dp = (tg.userData.depth || .75); const top = new T.Vector3(aV.x + hr, aV.y + .6, aV.z), low = new T.Vector3(aV.x + hr, aV.y + .6 - Math.min(2.4, dp * 1.15 + .3), aV.z); putArrow(ARROWS[0], top, low); }
    else if (k === 'nut'){ (ratGrip || thimble).getWorldPosition(aV); arcG.visible = true; arcG.position.copy(aV); arcG.rotation.set(Math.PI / 2, 0, 0); arcG.scale.setScalar(TR * 1.5); const cw = !(RP.i > 0 && AUTOLOG[RP.i].nut < AUTOLOG[RP.i - 1].nut), a = cw ? Math.PI * 1.5 : 0; arcTip.position.set(Math.cos(a), Math.sin(a), 0); arcTip.rotation.set(0, 0, cw ? a : a + Math.PI); }   // seen from the thimble end: clockwise (righty tighty) when the nut goes in and the reading drops, counterclockwise (lefty loosey) when it backs out
  }
  function rpShow(){
    const L = AUTOLOG[RP.i], n = AUTOLOG.length, r = $('adRes'); if (!r) return;
    r.innerHTML = '<div class="ar-st"><div class="ar-stn">Step ' + (RP.i + 1) + ' of ' + n + '</div><div class="ar-h">' + L.title + '</div><div class="ar-stt">' + L.text + '</div><div class="ar-stb"><button type="button" id="rpPrev"' + (RP.i ? '' : ' disabled') + '>Back</button><button type="button" id="rpNext"' + (RP.i < n - 1 ? '' : ' disabled') + '>Next</button><button type="button" id="rpEnd">Close</button></div></div>';
    adSel = -1; for (let s = 0; s < adIdx.length; s++) if (adIdx[s] <= RP.i) adSel = s; adDraw(); const se = $('adSay') && $('adSay').querySelector('.st.sel'); if (se) se.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    rpApply(L);
  }
  function rpEnd(quiet){ if (!RP) return; RP = null; rpId++; adSel = -1; adDraw(); ARW.visible = false; const r = $('adRes'); if (r && !quiet && rpHtml) r.innerHTML = rpHtml; }
  async function rpApply(L){
    const my = ++rpId, ok = () => my === rpId;
    if (S.mode !== L.mode) modeBtn(L.mode);
    S.hole = L.hole;
    if (S.head !== L.head){ S.inBore = false; S.head = L.head; $('headSel').value = L.head; S.t = spanOf(L.head) / 2; render(); }
    if (!L.inBore) S.inBore = false; else if (!S.inBore){ setT(0); S.inBore = true; }
    const a = { t: S.t, d: S.depth, n: S.nut, k: S.tilt }, t0 = performance.now(), ms = 650;
    for (;;){
      await frame(); if (!ok()) return; const k = Math.min(1, (performance.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      S.depth = a.d + (L.depth - a.d) * e; $('dR').value = Math.round(S.depth * 1000); S.nut = a.n + (L.nut - a.n) * e; S.tilt = a.k + (L.tilt - a.k) * e; $('kR').value = Math.round(S.tilt * 10);
      setT(a.t + (L.t - a.t) * e); if (k >= 1) break;
    }
  }
  function rpClick(e){
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'arReplay' && AUTOLOG.length){ rpHtml = $('adRes').innerHTML; RP = { i: 0 }; rpShow(); }
    else if (RP && b.id === 'rpPrev' && RP.i > 0){ RP.i--; rpShow(); }
    else if (RP && b.id === 'rpNext' && RP.i < AUTOLOG.length - 1){ RP.i++; rpShow(); }
    else if (RP && b.id === 'rpEnd') rpEnd();
  }
  if ($('adRes')) $('adRes').addEventListener('click', rpClick);
  // a click on any step goes back to that point of the process (a run that is still going is stopped first)
  if ($('adSay')) $('adSay').addEventListener('click', e => { const b = e.target.closest('.st'); if (!b || !AUTOLOG.length) return; const i = Math.max(0, Math.min(AUTOLOG.length - 1, adIdx[+b.dataset.i] || 0));
    if (S.auto){ autoStop(); const st = $('adState'); if (st){ st.textContent = 'Stopped'; st.classList.remove('done'); } }
    if (!RP) rpHtml = $('adRes').innerHTML; RP = { i }; rpShow(); });
  function bestHeadFor(hh){
    const ds = [.1, .5, .9].map(p => hh.d + hh.err + hh.taper * p * hh.depth); let best = -1, bc = -1, bd = 9;
    HEADS.forEach((h, i) => { const c = ds.filter(d => d >= h - 1e-9 && d <= HEND(i) + 1e-9).length, dm = Math.abs(ds[1] - mid0(i)); if (c > bc || (c === bc && dm < bd)){ bc = c; bd = dm; best = i; } });
    return { best: bc < 1 ? -1 : best, ds };
  }
  async function autoRun(){
    const my = ++autoId, alive = () => my === autoId, K = SLOWK(), nap = ms => sleepMs(ms * K);
    const say = m => { $('autoN').textContent = m; dockSay(m); };
    const glide = async (get, put, to, ms) => { ms *= K; const a = get(), t0 = performance.now(); for (;;){ await frame(); if (!alive()) return false; const k = Math.min(1, (performance.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; put(a + (to - a) * e); if (k >= 1) return true; } };
    const flash = () => { const c = document.querySelector('#cards .card.big'); if (c){ c.classList.add('flash'); setTimeout(() => c.classList.remove('flash'), 1000 * K); } };
    hudSay(''); $('autoN').classList.remove('ar-hide'); resCard(''); rpEnd(true); if (!S.both){ AUTOLOG.length = 0; dockReset(); } else { adState(false); adHelp(''); adDraw(); }
    S.auto = true; const wasKeyed = absReset(); render(); if (wasKeyed) say('The display had HOLD, ZERO or PRESET on, so it is back to plain absolute readings (ABS) first. The reading has to be the true size.');
    const ring = S.mode === 'ring', hh = S.holes[S.hole] || BUILT[0];
    if (!ring){ S.spot = window.__spot ? __spot('trimic', .0001) : 0;   // (the part reads a hair different every time; the setting ring is a master and never does)
      const pk = bestHeadFor(hh), best = pk.best, ds = pk.ds;
      if (best < 0){ say('No head in this set covers this bore (' + unit(ds[1]) + '). The heads run ' + unit(HEADS[0]) + ' to ' + unit(HEND(HEADS.length - 1)) + '. A bore this size is best checked with pin gauges.'); S.auto = false; render(); return; }
      if (ds.some(d => d + S.spot < HEADS[best] - 1e-9)) S.spot = Math.abs(S.spot); if (ds.some(d => d + S.spot > HEND(best) + 1e-9)) S.spot = -Math.abs(S.spot);   // (a bore right at the end of a head's range stays inside it)
      if (best !== S.head){ say('The ' + unit(HEADS[best]) + ' head is the right one for this bore: it covers the size with room to spare.'); S.inBore = false; S.head = best; S.t = spanOf(best) / 2; $('headSel').value = best; render(); await nap(900); if (!alive()) return; }
      else { say('The ' + unit(HEADS[S.head]) + ' head already fits this bore well. A good choice.'); await nap(600); if (!alive()) return; }
    } else { say('We begin with the setting ring: the master that every honest reading is measured against.'); await nap(900); if (!alive()) return; }
    if (S.inBore && S.t > 1e-6){ say('Backing the contacts off with the ratchet before the tool comes out, so they never drag across the ' + (S.mode === 'ring' ? 'ring' : 'wall') + ' and scratch it.'); if (!await glide(() => S.t, v => setT(v), 0, 600)) return; rec('out', 'Contacts backed off before it comes out', 'Before the tool comes out of a ring or a bore, the three contacts are always backed off with the ratchet. Dragging them across the wall would scratch it. The blue arrows show them pulling in.'); await nap(300); if (!alive()) return; }
    S.tilt = 0; $('kR').value = 0; S.inBore = false; render();
    rec('head', ring ? 'The setting ring comes first' : 'Pick the right head', ring ? 'The ring is the master every honest reading is measured against, so it is measured first, with the ' + unit(HEADS[S.head]) + ' head. The blue arrows point inward: the three contacts must be pulled fully in (retracted) before the tool goes into the ring. They are never spread first.' : 'The ' + unit(HEADS[S.head]) + ' head covers the size of this bore with room to spare. The blue arrows point inward: the three contacts must be pulled fully in (retracted) before the tool goes into the bore, and never spread first.');
    say('Backing the contacts off first, so the head enters cleanly, without a scratch.'); if (!await glide(() => S.t, v => setT(v), 0, 500)) return;
    S.inBore = true; S.click = false; render(); say(ring ? 'In it goes, centered and square in the ring.' : 'In it goes, square to the bore.'); rec('in', ring ? 'Into the ring' : 'Into the bore', 'The contacts were backed off first, so the head slips in without a scratch. It goes in centered and square. The arrow shows the way in.'); await nap(500); if (!alive()) return;
    const stops = ring ? [null] : [.1, .5, .9], names = ['near the mouth', 'in the middle', 'deep'], intro = ['Near the mouth first, where the bore meets the face.', 'Now the middle, halfway down the bore.', 'And now deep, as far down as this part allows.'], rd = [], rv0 = [], got = [];
    for (let i = 0; i < stops.length; i++){
      if (stops[i] !== null){ if (i > 0){ say('Backing the contacts off before it moves, so they never drag on the bore wall.'); if (!await glide(() => S.t, v => setT(v), 0, 600)) return; if (Math.abs(S.tilt) > 1e-6 && !await glide(() => S.tilt, v => { S.tilt = v; $('kR').value = Math.round(v * 10); setT(S.t); }, 0, 350)) return; await nap(250); if (!alive()) return; } say(intro[i]); if (!await glide(() => S.depth, v => { S.depth = v; $('dR').value = Math.round(v * 1000); setT(S.t); }, stops[i], 500)) return; await nap(300); if (!alive()) return; }
      let lean = 0; if (!ring){ const sg = Math.random() < .5 ? -1 : 1; lean = sg * Math.round((2 + Math.random() * 3)) / 10; say('No hand holds it perfectly square: the head leans about ' + Math.abs(lean).toFixed(1) + ' degrees.'); if (!await glide(() => S.tilt, v => { S.tilt = v; $('kR').value = Math.round(v * 10); setT(S.t); }, lean, 450)) return; await nap(250); if (!alive()) return; }
      say('The three contacts spread until they just touch the wall: snug, with the steady feel of a good ratchet.');
      if (!await glide(() => S.t, v => setT(v), Math.max(0, tMax()), 800)) return;
      await nap(450); if (!alive()) return;
      const low = dEff() < HEADS[S.head] - 1e-9, high = dEff() > HEND(S.head) + 1e-9;
      rv0.push(low || high ? null : R());
      rd.push(low ? 'too small for this head' : high ? 'too big for this head' : unit(R()));
      rec('read', ring ? 'Reading the ring' : 'Reading ' + names[i], (stops[i] !== null ? 'Depth ' + Math.round(stops[i] * 100) + ' percent down the bore. ' : '') + 'The three contacts spread until they just touched the wall: snug, with the steady feel of the ratchet.' + (lean ? ' The head leaned about ' + Math.abs(lean).toFixed(1) + ' degrees, as a real hand always does.' : '') + ' Reading: ' + rd[i] + '.');
      flash(); say('Reading taken' + (stops[i] !== null ? ' ' + names[i] : '') + ': ' + rd[i] + '.' + (ring ? '' : ' A clean, repeatable touch.'));
      if (!ring){ got.push(arChip(names[i][0].toUpperCase() + names[i].slice(1), rv0[i] != null ? f4(S.mm ? rv0[i] * 25.4 : rv0[i]) : '—', S.mm ? 'millimeters' : 'inches')); resCard(arCard('Measuring…', hh.name, got)); }
      await sleepMs(K > 1 ? 1200 * K : 250); if (!alive()) return;
    }
    if (ring){
      const err = R() - ringD(), before = R(); say('It reads ' + rd[0] + ' while the ring is marked ' + unit(ringD()) + '. A small turn of the setting nut will bring the two into agreement.'); await nap(700); if (!alive()) return;
      if (Math.abs(err) > 5e-6 && !await glide(() => S.nut, v => { S.nut = v; render(); }, S.nut + err, 900)) return;
      S.nut = Math.round(S.nut / MIN_STEP) * MIN_STEP; render(); flash(); rec('nut', 'Set the micrometer', 'It read ' + unit(before) + ' while the ring is marked ' + unit(ringD()) + '. The setting nut turned a hair (the arrow: clockwise tightens and lowers the reading, counterclockwise loosens and raises it) until the two agree. Now it reads ' + unit(R()) + '. Every later reading starts from here.');
      say('Set. The micrometer now reads ' + unit(R()) + ', exactly the size marked on the ring. The nut moved only ' + unit(Math.abs(err)) + '. From here on, every reading you take can be trusted.');
      if (!S.both) say('Before you take the tool out of the ring, back the contacts off with the ratchet first. Pulling it out with them spread drags them across the ring wall and scratches the master.');
      resCard(arCard('Setting ring: set', 'The master is ready', [arChip('Ring marked', fm(ringD()), S.mm ? 'millimeters' : 'inches'), arChip('It read', fm(before), 'before setting'), arChip('Now reads', fm(R()), 'on the ring', 'good')], 'The micrometer agrees with the ring. Your measurements start from solid ground.', 'ok') + replayBtn());
    } else {
      const qt = S.mm ? 'six thousandths of a millimeter' : 'a quarter of a thou', rv = rv0, tp = rv[0] != null && rv[2] != null ? rv[2] - rv[0] : null, unset = Math.abs(Eeff()) >= .00005;
      const off = unset ? ' It is not set yet, so every reading is high by ' + unit(Eeff()) + ': set it in the ring first, and the answer will be one you can stand behind.' : '';
      const verdict = tp == null ? '' : Math.abs(tp) < .00025 ? ' The bore is straight to within ' + qt + '. That is fine work.' : ' The bore is ' + (tp > 0 ? 'larger' : 'smaller') + ' deep inside by ' + unit(Math.abs(tp)) + ': a taper worth knowing about before this part goes any further.';
      rec('taper', 'The result', rd.map((r, i) => names[i][0].toUpperCase() + names[i].slice(1) + ': ' + r).join('. ') + '.' + (tp != null ? ' Mouth to deep: ' + (tp >= 0 ? '+' : '-') + unit(Math.abs(tp)) + '.' : '') + verdict + off + ' The arrow runs down the bore, the way the readings were taken.');
      say('Done. ' + rd.map((r, i) => names[i][0].toUpperCase() + names[i].slice(1) + ': ' + r).join('. ') + '.' + (tp != null ? ' Change from mouth to deep: ' + (tp >= 0 ? '+' : '-') + unit(Math.abs(tp)) + '.' : '') + verdict + off);
      resCard(arCard('Bore measurement complete', hh.name, got.concat([arChip('Mouth to deep', tp == null ? '—' : (tp >= 0 ? '+' : '−') + fm(Math.abs(tp)), S.mm ? 'millimeters' : 'inches', Math.abs(tp || 0) < .00025 ? 'good' : 'warn')]),
        (tp == null ? '' : Math.abs(tp) < .00025 ? 'Straight to within ' + qt + '. That is fine work.' : 'The bore is ' + (tp > 0 ? 'larger' : 'smaller') + ' deep inside by ' + unit(Math.abs(tp)) + '. Worth knowing before this part goes any further.') + (unset ? ' Set the micrometer on the ring first so these numbers can be trusted.' : ''), unset || (tp != null && Math.abs(tp) >= .00025) ? 'warn' : 'ok') + replayBtn());
      $('autoN').classList.add('ar-hide');
    }
    if (!ring && !await glide(() => S.t, v => setT(v), 0, 600)) return;   // (contacts off the wall before the head is squared up again)
    if (!ring && !await glide(() => S.tilt, v => { S.tilt = v; $('kR').value = Math.round(v * 10); setT(S.t); }, 0, 450)) return;
    S.auto = false; render(); return true;
  }
  const fm = x => S.mm ? (x * 25.4).toFixed(3) : f4(x);
  /* the HUD: choose a bore, measure the setting ring, go in, take it out, or let the machine do ring first and then the chosen bore */
  /* the whole screen dims and a glowing frame with an arrow points at the Part list in the left menu until a part is chosen, the pointer is pressed, or 9 seconds pass */
  let spotT = 0;
  function spotPart(){
    const sel = $('holeSel'); if (!sel) return; const old = $('partSpot'); if (old) old.remove(); clearInterval(spotT);
    const tgt = (sel.parentNode && sel.parentNode.querySelector('.dd-btn')) || sel; try { tgt.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    const o = document.createElement('div'); o.id = 'partSpot'; o.setAttribute('aria-hidden', 'true'); o.innerHTML = '<i class="ps-ring"></i><b class="ps-tip">Choose the part you want to measure here</b>'; document.body.appendChild(o);
    const place = () => { const r = tgt.getBoundingClientRect(), ring = o.firstChild, tip = o.lastChild, pad = 6; ring.style.left = (r.left - pad) + 'px'; ring.style.top = (r.top - pad) + 'px'; ring.style.width = (r.width + pad * 2) + 'px'; ring.style.height = (r.height + pad * 2) + 'px'; tip.style.left = (r.right + pad + 16) + 'px'; tip.style.top = Math.max(8, r.top + r.height / 2 - tip.offsetHeight / 2) + 'px'; };
    setTimeout(() => { place(); o.classList.add('on'); }, 380);
    const end = () => { clearInterval(spotT); document.removeEventListener('pointerdown', end, true); document.removeEventListener('keydown', end, true); o.classList.remove('on'); setTimeout(() => o.remove(), 300); };
    spotT = setInterval(() => { place(); if (S.picked) end(); }, 250); setTimeout(end, 9000); setTimeout(() => { document.addEventListener('pointerdown', end, true); document.addEventListener('keydown', end, true); }, 700);
  }
  const needBore = () => { const h = $('boreHud'); if (!h) return; h.classList.add('need'); setTimeout(() => h.classList.remove('need'), 1800); spotPart(); hudSay(S.autoAfterPick && performance.now() - S.autoAfterPick < 60000 ? 'Choose which part you would like to measure, in the Part list on the left. The auto measure starts by itself the moment you choose.' : 'Choose which part you would like to measure, in the Part list on the left. Everything else follows from that one choice.'); };
  const modeBtn = m => { const b = document.querySelector('#modeSeg [data-m="' + m + '"]'); if (b){ S.sys = true; b.click(); S.sys = false; } };   // (a click the machine makes itself must not count as the user touching the panel)
  async function autoBoth(){
    if (S.auto){ autoStop(); return; }
    if (!S.picked){ S.autoAfterPick = performance.now(); needBore(); return; }   // (Auto measure was pressed before a part was chosen: choosing one starts it, no second press)
    const hh = S.holes[S.hole] || BUILT[0], pk = bestHeadFor(hh), K = SLOWK();
    if (pk.best < 0){ S.mode = 'hole'; await autoRun(); return; }   // (it explains that no head covers this bore)
    hudSay(''); S.both = true; S.auto = true; resCard(''); AUTOLOG.length = 0; dockReset(); rpEnd(true); $('autoN').classList.remove('ar-hide'); modeBtn('ring');
    if (pk.best !== S.head){ S.inBore = false; S.head = pk.best; S.t = spanOf(pk.best) / 2; $('headSel').value = pk.best; }
    render(); dockSay('First the setting ring, then your bore. We always check the master before we trust the part.'); await sleepMs(900 * K); if (!S.both) return;
    if (!await autoRun() || !S.both){ S.both = false; render(); return; }
    S.auto = true; render(); await sleepMs(1400 * K); if (!S.both) return;
    if (S.inBore && S.t > 1e-6){ dockSay('Before the tool comes out of the setting ring, the contacts are backed off with the ratchet, so they never drag across the ring and scratch it.'); const a = S.t, t0 = performance.now(), ms = 700 * K; for (;;){ await frame(); if (!S.both) return; const k = Math.min(1, (performance.now() - t0) / ms); setT(a * (1 - k * k * (3 - 2 * k))); if (k >= 1) break; } rec('out', 'Contacts backed off before it comes out', 'Before the tool comes out of the setting ring, the three contacts are backed off with the ratchet. Dragging them across the ring wall would scratch the master. The blue arrows show them pulling in.'); await sleepMs(350 * K); if (!S.both) return; }
    modeBtn('hole'); S.auto = true; render();
    await autoRun(); S.both = false; render();
  }
  $('autoBtn').addEventListener('click', () => { if (S.auto) autoStop(); else if (S.mode === 'ring') autoRun(); else autoBoth(); });   // (measuring the part always starts with the setting ring, then goes to the part)
  $('panel').addEventListener('input', autoStop, true); $('panel').addEventListener('change', autoStop, true);
  $('panel').addEventListener('click', e => { if (S.auto && !S.sys && !e.target.closest('#autoBtn')) autoStop(); }, true);
  if ($('boreHud')){
    $('holeSel').addEventListener('change', e => { if (!e.target.value) return; absReset(); if (S.auto) autoStop(); S.picked = true; S.hole = +e.target.value; modeBtn('hole'); S.inBore = false; render(); const h = S.holes[S.hole]; const go = S.autoAfterPick && performance.now() - S.autoAfterPick < 60000; S.autoAfterPick = 0; if (go){ hudSay('Part chosen: ' + pname(h) + '. Starting the auto measure.'); setTimeout(() => { if (S.picked && !S.auto) autoBoth(); }, 500); } else if (!(window.__inPractice && window.__inPractice())) hudSay('Part chosen: ' + pname(h) + '. Measure the setting ring first, or press Auto measure part and the machine will do both, in the right order.'); });
    $('hudRing').addEventListener('click', () => { if (S.auto){ autoStop(); return; } modeBtn('ring'); autoRun(); });
    $('hudIn').addEventListener('click', () => { if (S.auto) autoStop(); if (S.mode === 'hole' && !S.picked){ needBore(); return; } if (!S.inBore) $('insBtn').click(); });
    $('hudOut').addEventListener('click', () => { if (S.auto) autoStop(); if (S.inBore) $('insBtn').click(); });
    $('hudRat').addEventListener('click', () => { if (S.auto) autoStop(); $('ratBtn').click(); });
    $('hudMode').addEventListener('click', () => { if (S.auto) autoStop(); const bt = document.querySelector('#modeSeg [data-m="' + (S.mode === 'ring' ? 'hole' : 'ring') + '"]'); if (bt) bt.click(); });
    $('hudPart').addEventListener('click', () => { autoBoth(); });
    const setDragMode = m => { S.dragMode = m; $('hudSlide').setAttribute('aria-pressed', String(m === 'slide')); $('hudRot').setAttribute('aria-pressed', String(m === 'rotate')); $('hudSlide').classList.toggle('on', m === 'slide'); $('hudRot').classList.toggle('on', m === 'rotate'); hudSay(m === 'rotate' ? 'Rotate mode: drag the tool sideways to spin it about its axis, up and down to rock it. It does not slide.' : 'Slide mode: drag the tool down to go into the bore and up to come out.'); clearTimeout(retractT); retractT = setTimeout(() => hudSay(''), 3200); };
    $('hudSlide').addEventListener('click', () => setDragMode('slide')); $('hudRot').addEventListener('click', () => setDragMode('rotate'));
    $('hudTri').addEventListener('click', () => { if (TRI.big){ window.__splitView(false); return; } triSet(); });
    { const x = $('triX'); if (x) x.addEventListener('click', () => window.__splitView(false)); document.addEventListener('keydown', e => { if (e.key === 'Escape' && TRI.big) window.__splitView(false); }); }
  }


  /* ---------- the controls ---------- */
  function setT(v){ let t = lim(v, 0, SPN()); if (S.inBore){ t = Math.min(t, Math.max(0, tMax())); S.click = t >= tMax() - 1e-9; } S.t = Math.round(t / MIN_STEP) * MIN_STEP; render(); }
  $('tR').addEventListener('input', e => setT(+e.target.value * MIN_STEP));
  // take hold of the thimble and drag it along its own length: down opens the head (the three contacts spread), up closes it, just as turning it by hand
  {
    const el = renderer.domElement, ray = new T.Raycaster(), nd = new T.Vector2(), up = new T.Vector3(), a0 = new T.Vector3(), a1 = new T.Vector3();
    let grab = null;
    /* what is under the pointer: the ratchet (turn it in circles: clockwise closes the contacts onto the work, counter-clockwise backs them off), the thimble (drag it along its length) or the rest of the tool (drag it up and down: down goes into the bore, up comes out) */
    const hitKind = e => { const r = el.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, camera); const h = ray.intersectObject(mic, true).find(x => x.object.visible !== false && x.object.material && x.object.material.colorWrite !== false); if (!h) return null;
      let o = h.object, inTh = false; for (; o; o = o.parent){ if (o.userData && o.userData.key) return 'key:' + o.userData.key; if (o.userData && o.userData.rat) return 'rat'; if (o === thimble) inTh = true; if (o === mic) break; } return inTh ? 'thimble' : 'body'; };
    const onThimble = e => hitKind(e) === 'thimble';
    const pxPerIn = () => { if (S.digital) return 1100; thimble.getWorldPosition(a0); a1.copy(a0).add(up.set(0, 1, 0)); const r = el.getBoundingClientRect(); a0.project(camera); a1.project(camera); return Math.abs(a1.y - a0.y) / 2 * r.height * PVIS(S.head); };
    const ratC = () => { const r = el.getBoundingClientRect(); thimble.updateMatrixWorld(true); (ratGrip || thimble).getWorldPosition(a0); a0.project(camera); return { x: r.left + (a0.x + 1) / 2 * r.width, y: r.top + (1 - a0.y) / 2 * r.height }; };
    // the drag the walkthrough's hand shows (guide.js asks for it): the whole tool dragged down into the bore, the ratchet turned in circles, or the thimble dragged along its length; the hand is drawn from where that part really is on the screen
    const scr = o => { const r = el.getBoundingClientRect(); o.updateMatrixWorld(true); o.getWorldPosition(a0); a0.project(camera); return { x: r.left + (a0.x + 1) / 2 * r.width, y: r.top + (1 - a0.y) / 2 * r.height }; };
    window.__guideDrag = s => {
      if (!s || !s.dragKind) return null; const k = typeof s.dragKind === 'function' ? s.dragKind() : s.dragKind;
      if (k === 'turn'){ const c = ratC(); let R0 = 6; for (let rd = 22; rd >= 6; rd--){ let ok = true; for (let a = 0; a < 8 && ok; a++) ok = hitKind({ clientX: c.x + rd * Math.cos(a * Math.PI / 4), clientY: c.y + rd * Math.sin(a * Math.PI / 4) }) === 'rat'; if (ok){ R0 = Math.max(6, Math.min(22, rd * .85)); break; } } const pts = [], loops = Math.max(1, Math.ceil(138 / (2 * Math.PI * R0))); for (let i = 0; i <= 28 * loops; i++){ const u = i / 28 * Math.PI * 2; pts.push({ x: c.x + Math.cos(u) * R0, y: c.y + Math.sin(u) * R0 }); } return { pts, turn: true, keep: true }; }
      if (k === 'thimble'){ const a = scr(thimble); return { pts: [{ x: a.x, y: a.y - 18 }, { x: a.x, y: a.y + 190 }] }; }
      const a = scr(S.digital ? digMod : sleeveG); return { pts: [{ x: a.x, y: a.y }, { x: a.x, y: a.y + 190 }] };
    };
    const keyPress = nm => {
      if (nm === 'units'){ tu(); return; }
      const km = keyMeshes[['preset', 'zero', 'hold'].indexOf(nm)]; if (km){ const z0 = km.userData.z0 == null ? (km.userData.z0 = km.position.z) : km.userData.z0, t0 = performance.now(); (function dn(){ const u = Math.min(1, (performance.now() - t0) / 260), d = u < .4 ? u / .4 : 1 - (u - .4) / .6; km.position.z = z0 - .014 * d; if (u < 1) requestAnimationFrame(dn); else km.position.z = z0; })(); }
      if (S.auto){ hudSay('Auto measure is running, so HOLD, ZERO and PRESET are locked until it finishes.'); return; }
      let say = '';
      if (nm === 'hold'){ S.hold = S.hold != null ? null : dispVal(); say = S.hold != null ? 'HOLD is on: the display is frozen at ' + unit(S.hold) + ' until you press HOLD again.' : 'HOLD is off: the display follows the micrometer again.'; }
      else if (nm === 'zero'){ S.hold = null; S.pre = null; S.zr = S.zr != null ? null : R(); say = S.zr != null ? 'ZERO is on (INC): the display shows only the change from here, not the size. Press ZERO again to get the true size (ABS) back.' : 'ZERO is off: back to absolute (ABS), the display shows the true size.'; }
      else { S.hold = null; S.zr = null; S.pre = S.pre != null ? null : ringD() - R(); say = S.pre != null ? 'PRESET is on: the display now reads the setting ring size at this spot. Press PRESET again to return to absolute (ABS).' : 'PRESET is off: back to absolute (ABS), the display shows the true size.'; }
      render(); hudSay(say); clearTimeout(keyed.t); keyed.t = setTimeout(() => { if ($('hudSay') && $('hudSay').textContent === say) hudSay(''); }, 9000);
    };
    const TURN = .025;   // one full turn of the ratchet moves the thimble one sleeve line: 0.025 in of spread
    el.addEventListener('pointerdown', e => { if (e.button !== 0) return; const k = hitKind(e); S.grabKind = k; if (!k) return;
      if (k.indexOf('key:') === 0){ grab = { kind: 'key', id: e.pointerId }; controls.enabled = false; try { el.setPointerCapture(e.pointerId); } catch (x) {} e.stopPropagation(); keyPress(k.slice(4)); return; }
      if (k === 'thimble') grab = { kind: k, y: e.clientY, t: S.t, id: e.pointerId, k: pxPerIn() };
      else if (k === 'rat'){ const c = ratC(); grab = { kind: k, id: e.pointerId, c, a: Math.atan2(e.clientY - c.y, e.clientX - c.x), t: S.t, turned: 0, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, L: 0, lin: null, s: [{ x: e.clientX, y: e.clientY }], k: pxPerIn() }; }
      else grab = { kind: k, id: e.pointerId, y: e.clientY, x: e.clientX, d0: S.depth, moved: false, mode: S.dragMode, sp0: S.spin, tl0: S.tilt };
      controls.enabled = false; el.style.cursor = k === 'rat' ? 'grabbing' : (k === 'body' && S.dragMode === 'rotate') ? 'ew-resize' : 'ns-resize'; try { el.setPointerCapture(e.pointerId); } catch (x) {} e.stopPropagation(); }, true);
    el.addEventListener('pointermove', e => {
      if (grab && e.pointerId === grab.id){
        if (grab.kind === 'key') return;
        if (grab.kind === 'thimble'){ if (grab.k > 1) setT(grab.t + (e.clientY - grab.y) / grab.k); return; }
        if (grab.kind === 'rat'){   // drag the drum straight up or down (down opens the contacts, up closes them) or turn it in circles (clockwise closes): a short stretch of the drag tells which
          grab.L += Math.hypot(e.clientX - grab.px, e.clientY - grab.py); grab.px = e.clientX; grab.py = e.clientY; if (grab.lin === null) grab.s.push({ x: e.clientX, y: e.clientY });
          if (grab.lin === null && grab.L >= 36){ const cl = Math.hypot(e.clientX - grab.x, e.clientY - grab.y) || 1; let dev = 0; grab.s.forEach(q => { dev = Math.max(dev, Math.abs((e.clientX - grab.x) * (grab.y - q.y) - (grab.x - q.x) * (e.clientY - grab.y)) / cl); }); grab.lin = dev < 3.2; grab.s = null; }
          if (grab.lin){ if (grab.k > 1) setT(grab.t + (e.clientY - grab.y) / grab.k); S.msg = ''; return; }
          const a = Math.atan2(e.clientY - grab.c.y, e.clientX - grab.c.x); let d = a - grab.a; if (grab.lin === null){ grab.a = a; return; } if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; grab.a = a; grab.turned += d; S.turned = grab.turned; setT(S.t + d / (2 * Math.PI) * TURN); S.msg = ''; return; }
        if (grab.mode === 'rotate'){   // ROTATE mode: sideways spins the tool about its own axis, up and down tilts it, a short drag reaches the full 6 degrees; it never moves in or out
          S.spin = (grab.sp0 + (e.clientX - grab.x) * .6) % 360; S.tilt = lim(grab.tl0 - (e.clientY - grab.y) / 9, -6, 6); $('kR').value = Math.round(S.tilt * 10);
          if (S.inBore) setT(S.t); else render(); return; }
        const dy = e.clientY - grab.y;   // SLIDE mode, the whole tool: down = deeper into the bore, up = out of it
        if (!S.inBore){ if (dy > 36){ grab.y = e.clientY; $('insBtn').click(); grab.d0 = S.depth; } }
        else { const nd0 = lim(grab.d0 + dy / 260, 0, 1); if (Math.abs(nd0 - S.depth) > 1e-4 && extWarn()){ grab.y = e.clientY; grab.d0 = S.depth; return; } if (dy < -36 && grab.d0 <= .001){ if (touchWarn()){ grab.y = e.clientY; return; } S.inBore = false; render(); grab.y = e.clientY; grab.d0 = S.depth; } else { S.depth = nd0; $('dR').value = Math.round(nd0 * 1000); setT(S.t); } }
        return; }
      if (!e.buttons){ const k = hitKind(e); el.style.cursor = k === 'rat' ? 'grab' : (k && k.indexOf('key:') === 0) ? 'pointer' : k ? (k === 'body' && S.dragMode === 'rotate' ? 'ew-resize' : 'ns-resize') : ''; }
    });
    const drop = e => { if (!grab || (e && e.pointerId !== grab.id)) return; grab = null; controls.enabled = true; el.style.cursor = ''; };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  }
  document.querySelector('.nudge').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setT(S.t + (+b.dataset.d) * MIN_STEP); });
  $('nR').addEventListener('input', e => { S.nut = +e.target.value * MIN_STEP; render(); });
  $('dR').addEventListener('input', e => { if (S.inBore && Math.abs(+e.target.value / 1000 - S.depth) > 1e-4 && extWarn()){ e.target.value = Math.round(S.depth * 1000); return; } S.depth = +e.target.value / 1000; if (S.inBore) setT(S.t); else render(); });
  $('kR').addEventListener('input', e => { S.tilt = +e.target.value / 10; if (S.inBore) setT(S.t); else render(); });
  $('insBtn').addEventListener('click', () => {
    if (S.inBore){ if (touchWarn()) return; hudSay(''); S.inBore = false; render(); return; }
    if (contactD() > dEff() + 1e-9){ S.msg = 'Too wide to go in: back the thimble off first.'; $('hint').textContent = S.msg; $('stat').textContent = S.msg; $('stat').className = 'chip warn'; return; }
    S.inBore = true; render();
  });
  $('ratBtn').addEventListener('click', () => { if (!S.inBore) return; const goal = Math.max(0, tMax()), step = () => { if (!S.inBore) return; if (S.t < goal - 1e-9){ setT(Math.min(goal, S.t + .006)); setTimeout(step, 16); } }; step(); });
  $('modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; absReset(); S.mode = b.dataset.m; S.inBore = false; [...$('modeSeg').children].forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('headSel').addEventListener('change', e => { absReset(); S.head = +e.target.value; S.inBore = false; S.t = spanOf(S.head) / 2; render(); });
  let rdT = 0;
  $('rdSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.r !== 'd'){ hudSay('Analog tri mics are currently in active development. For now the tri mic is digital only: read the number on the display.'); clearTimeout(rdT); rdT = setTimeout(() => hudSay(''), 6000); const n = $('rdNote'); if (n) n.hidden = false; return; } S.digital = true; render(); });
  { const eb = document.getElementById('examHud'); if (eb) eb.addEventListener('click', () => { const b = document.getElementById('examBtn'); if (b) b.click(); else { S.exam = !S.exam; render(); } }); }   // (Examine: the two label cards, Setting ring and Part bore, show only while it is on)
  { const ch = document.getElementById('cutHud'); if (ch) ch.addEventListener('click', () => { const on = !(S.secRing || S.secHole); S.secRing = S.secHole = on; render(); }); }   // (the section view from the HUD: it opens the setting ring and the part bore, never the tool)
  $('revBtn').addEventListener('click', () => { S.reveal = !S.reveal; render(); });
  $('secRingBtn').addEventListener('click', () => { S.secRing = !S.secRing; render(); });
  $('secHoleBtn').addEventListener('click', () => { S.secHole = !S.secHole; render(); });
  const tu = () => { S.mm = !S.mm; $('uBtn').textContent = S.mm ? 'mm' : 'in'; render(); };
  $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });

  function fillLists(){
    $('headSel').innerHTML = HEADS.map((h, i) => '<option value="' + i + '">' + f3(h) + ' – ' + f3(HEND(i)) + ' in</option>').join(''); $('headSel').value = S.head;
    $('holeSel').innerHTML = '<option value="" disabled>Choose a part…</option>' + S.holes.map((h, i) => '<option value="' + i + '">' + pname(h) + '</option>').join(''); $('holeSel').value = S.picked ? String(S.hole) : '';
  }
  window.__setCamPart = function(j){
    try {
      const k = j.units === 'mm' ? 1 / 25.4 : 1, hs = (j.holes || []).filter(h => h.d * k >= .05 && h.d * k <= 2.5).map((h, i) => ({ name: 'Hole ' + (i + 1) + ': Ø' + f4(h.d * k) + ' at X' + (h.x * k).toFixed(3) + ' Y' + (h.y * k).toFixed(3), d: h.d * k, depth: (h.depth || .5) * k, err: (((i * 37) % 9) - 4) * .0001, taper: .0002 * (i % 3) }));
      if (!hs.length) return false;
      S.holes = hs.concat(BUILT); S.hole = 0; S.picked = false; S.mode = 'hole'; S.inBore = false; [...$('modeSeg').children].forEach(x => x.classList.toggle('on', x.dataset.m === 'hole'));
      const d = hs[0].d, hi = Math.max(0, bestHeadFor({ d, err: 0, taper: 0, depth: 0 }).best); S.head = hi; S.t = spanOf(hi) / 2;
      fillLists(); render(); return true;
    } catch (e) { return false; }
  };
  window.__partInfo = () => ({ type: 'bore', mats: [] });
  if (window.__holo) window.__holo.attach({ THREE: T, select: $('holeSel'),
    caption: v => { const h = S.holes[+v]; return h ? [pname(h), partKind(+v).name.replace(/^./, c => c.toUpperCase()) + ' · a finished part'] : ['No part', '']; },
    build: v => { const h = v === '' ? null : S.holes[+v]; if (!h) return null; const g = new T.Group(); buildPart(g, h.d / 2, lim(h.depth, .5, 2.2), false, 0, 0, +v, null); return g; } });
  /* Examine (request 154): every component of the Tri Mic is named with a leader line and explained, the camera flies to each (js/examine.js) */
  window.__exam = (() => {
    const V = (x, y, z) => new T.Vector3(x, y, z), W = o => { o.updateWorldMatrix(true, false); return o.getWorldPosition(V()); };
    const part = (n, d, t, at, dir) => ({ n, d, t, at, dir }), HW_ = 1.2;
    return { T, camera, controls, el: renderer.domElement, home: () => ({ pos: camera.position.toArray(), at: controls.target.toArray() }), stop: () => {}, parts: [
      part('Digital display', 2.4, 'The LCD shows the reading as a number, in inches or millimeters, to 0.0001 in. It is the same size you would work out from the thimble, so you read it straight off instead of adding up lines. The tool is turned so the digits run along the body.', () => W(digMod), [0, .1, 1]),
      part('Three keys', 2.2, 'HOLD freezes the number so you can pull the tool out of the bore and still read it. ZERO/ABS sets the display to zero here (or switches back to the true absolute reading). PRESET types in a known size, like the size marked on the setting ring.', () => digMod.localToWorld(V(.31, 0, 0)), [0, .1, 1]),
      part('Battery lid and port', 2.2, 'At the bottom end of the display housing: a round lid for the small coin battery, and a rubber cap over the data port for sending readings to a computer. The housing is sealed (IP65) against coolant and chips.', () => digMod.localToWorld(V(-.2, -HW_ / 2 * 1, 0)), [.7, .2, .8]),
      part('Sleeve', 3.2, 'The fixed barrel the thimble turns on. On a digital tri mic it is a plain cover: the display does the reading. It holds the display housing on two rubber collars.', () => W(sleeve), [.4, .1, 1]),
      part('Thimble', 2.6, 'The graduated drum you turn (or drag) to spread the three contacts. Its 25 marks are 0.001 in each, and the display adds the last 0.0001. One turn of the thimble moves the reading 0.025 in.', () => thimble.localToWorld(V(0, .35, 0)), [.2, .25, 1]),
      part('Ratchet', 2.6, 'The knurled drum at the very end. Turn it, never the thimble, when you are measuring: it slips with a click at a set force, so every reading is taken with the same light pressure. Drag round it in circles: clockwise closes the contacts onto the wall, counter-clockwise backs them off.', () => (ratGrip || thimble).getWorldPosition(V()), [.2, .25, 1]),
      part('Head: three contacts and cone', 3, 'The measuring end. Three hardened contacts sit 120 degrees apart. A tapered cone on the end of the spindle pushes all three out by the same amount, so the head centers itself in the bore. Every head covers its own size range, so pick the head that fits the bore.', () => W(head), [.5, .3, 1]),
      part('Setting ring', 5, 'A hardened ring ground to a known diameter, marked on its face. Put the head in it, set the tool to that size, and every later reading is measured against this master.', () => W(ringG), [0, .7, 1]),
      part('Part bore', 5, 'The finished part with the hole you are measuring. Read it near the mouth, in the middle and deep inside: a bore can taper, bell-mouth or be out of round, and three-point contact shows the true size of each.', () => W(holeG), [0, .7, 1])
    ] };
  })();
  /* the three views full height, side by side (Front | Right | Top), with an Exit button: opened by the Front, Right and Top view buttons, closed by Exit, Esc or any other view button */
  // leaving the big split view is a smooth move: each big pane glides and shrinks to its small place on the right (the small Front / Right / Top views), while the main 3D picture comes back behind them
  const splitFinish = () => { const x = TRI.exit; if (!x) return; TRI.exit = null; triFrames.forEach(f => { ['position', 'left', 'top', 'width', 'height', 'flex', 'margin', 'zIndex', 'opacity'].forEach(k => { f.style[k] = ''; }); }); TRI.big = false; document.body.classList.remove('splitview'); const want = !!TRI.was; if (want !== TRI.on) triSet(want); else triUi(); };
  function splitExit(){
    if (!triEl || triEl.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches){ TRI.big = false; if (triEl){ triEl.classList.remove('big'); ['left', 'top', 'width', 'height', 'right', 'bottom'].forEach(k => { triEl.style[k] = ''; }); } document.body.classList.remove('splitview'); const w0 = !!TRI.was; if (w0 !== TRI.on) triSet(w0); else triUi(); return; }
    const B = triFrames.map(f => { const r = f.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    triEl.classList.remove('big'); ['left', 'top', 'width', 'height', 'right', 'bottom'].forEach(k => { triEl.style[k] = ''; });   // (back to the small layout, only to measure where each pane will sit)
    const S = triFrames.map(f => { const r = f.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
    if (!TRI.was) S.forEach((r, i) => { S[i] = [r[0] + r[2] / 2 - 6, r[1] + r[3] / 2 - 6, 12, 12]; });   // (the small views were off before: the panes shrink away to a point instead of stopping at their small size)
    const put = (f, r) => { Object.assign(f.style, { position: 'fixed', left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px', flex: 'none', margin: '0', zIndex: '5' }); };
    triFrames.forEach((f, i) => put(f, B[i]));
    const t0 = performance.now(), ms = 520; TRI.exit = { e: 0 };
    (function step(){ const x = TRI.exit; if (!x) return; const u = Math.min(1, (performance.now() - t0) / ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; x.e = e; triFrames.forEach((f, i) => { put(f, B[i].map((v, k) => v + (S[i][k] - v) * e)); f.style.opacity = TRI.was ? '1' : String(1 - e); }); if (u < 1) requestAnimationFrame(step); else splitFinish(); })();
  }
  const splitClear = () => { triFrames.forEach(f => { ['position', 'left', 'top', 'width', 'height', 'flex', 'margin', 'zIndex', 'opacity'].forEach(k => { f.style[k] = ''; }); }); };
  function splitEnter(){   // the big panes glide out from where the small views sit (or grow from a point when they were off), eased, instead of appearing at once
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, rc = f => { const r = f.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; };
    let S0 = null; if (triEl && !triEl.hidden && TRI.on && !reduce) S0 = triFrames.map(rc);
    TRI.was = TRI.on; TRI.big = true; if (triEl) triEl.classList.add('big'); document.body.classList.add('splitview'); if (!TRI.on) triSet(true); else triUi();
    if (!triEl || reduce || !triFrames.length) return;
    const B = triFrames.map(rc); if (!S0) S0 = B.map(r => [r[0] + r[2] / 2 - 6, r[1] + r[3] / 2 - 6, 12, 12]);
    const put = (f, r) => { Object.assign(f.style, { position: 'fixed', left: r[0] + 'px', top: r[1] + 'px', width: r[2] + 'px', height: r[3] + 'px', flex: 'none', margin: '0', zIndex: '5' }); };
    const my = TRI.enter = {}, t0 = performance.now(), ms = 560, wasOn = !!TRI.was;
    triFrames.forEach((f, i) => { put(f, S0[i]); f.style.opacity = wasOn ? '1' : '0'; });
    (function step(){ if (TRI.enter !== my) return; const u = Math.min(1, (performance.now() - t0) / ms), e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; triFrames.forEach((f, i) => { put(f, S0[i].map((v, k) => v + (B[i][k] - v) * e)); f.style.opacity = wasOn ? '1' : String(e); }); if (u < 1) requestAnimationFrame(step); else { TRI.enter = null; splitClear(); } })();
  }
  window.__splitView = on => { on = !!on; if (TRI.enter){ TRI.enter = null; splitClear(); } if (TRI.exit) splitFinish(); if (on === !!TRI.big) return; if (on){ splitEnter(); return; } splitExit(); };
  window.__bore = { autoRun, stage, spot, tri: triSet, S, HEADS, HR, tMax, dEff, Eeff, split, R, setT, status, three: { scene, camera, renderer, mic, head, thimble, sleeve, controls, digMod } };

  // a device that cannot hold 36 fps drops the picture's resolution a step (2 -> 1.25 -> 1) after about 40 slow frames
  let dpCap = 2, adT = 0, adSlow = 0;
  function adaptDpr(now, redo){ const d = now - adT; adT = now; if (d > 400 || d <= 0) return; if (d > 28){ if (++adSlow > 40 && dpCap > 1){ dpCap = dpCap > 1.25 ? 1.25 : 1; adSlow = 0; redo(); } } else adSlow = Math.max(0, adSlow - 2); }
  function size(){
    const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, dpCap); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h;
    const fw = $('flatBox').clientWidth, fh = cv.clientHeight;
    camera.updateProjectionMatrix(); shiftSet = -1;
    const d2 = Math.min(2, window.devicePixelRatio || 1); if (fw && fh){ W = Math.round(fw * d2); H = Math.round(fh * d2); cv.width = W; cv.height = H; }
    flatDirty = true;
    // resizing clears both canvases: draw them again right here, before the browser paints, or the picture and the close-up flash black while the box grows or shrinks
    try { renderer.render(scene, camera); if (fw && fh){ drawFlat(); flatDirty = false; } } catch (e) {}
  }
  const view = $('flatBox').parentElement, map = (cls, on) => { view.classList.toggle(cls, on); size(); };
  // the close-up covers the top right corner: the picture is centered in the width that is left, and glides back when the close-up is put away
  let shift = null, shiftSet = -1;
  function makeRoom(){
    const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return;
    const open = w > 620 && !view.classList.contains('mapoff') && !view.classList.contains('digi'), want = open ? Math.max(0, Math.min(w * .24, w / 2 + h * .09 - (w - 12 - $('flatBox').offsetWidth))) : 0;   // (only as far as the tool needs to clear the close-up)
    shift = shift == null ? want : Math.abs(want - shift) < .5 ? want : shift + (want - shift) * .16;
    if (shift === shiftSet) return; shiftSet = shift;
    if (shift > 0) camera.setViewOffset(w, h, shift, 0, w, h); else camera.clearViewOffset();
  }
  // warm-up: the first enlarge of the close-up used to stall for a moment (its picture was being sized for the first time), so do it once, unseen, soon after the page loads
  setTimeout(() => { const fb = $('flatBox'); if (!fb || view.classList.contains('mapbig') || view.classList.contains('mapoff')) return; fb.classList.add('warm'); view.classList.add('mapbig'); requestAnimationFrame(() => requestAnimationFrame(() => { view.classList.remove('mapbig'); requestAnimationFrame(() => requestAnimationFrame(() => fb.classList.remove('warm'))); })); }, 2500);
  $('mapBig').addEventListener('click', () => { const on = !view.classList.contains('mapbig'); $('mapBig').setAttribute('aria-pressed', on); map('mapbig', on); });
  $('mapHide').addEventListener('click', () => map('mapoff', true)); $('mapShow').addEventListener('click', () => map('mapoff', false));
  new ResizeObserver(size).observe(cv); new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  // the whole instrument (everything but the lights) sits in one group, so the shell can dissolve it away when another tool's tab opens and build it back in
  if (Dissolve.tool){ const root = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => root.add(c)); scene.add(root); Dissolve.tool(root, { frame: () => {} }); }
  fillLists(); size(); render(); micY = micGoal; pivot.position.x = pivGoal; loop();
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
