/* Tri-mic (a mechanical 3-point bore micrometer), in 3D: a 3-point head (three contacts 120 degrees apart that spread as the thimble turns) hangs above a setting ring or a bore
   and goes down into it. Seven heads of 0.250 in each from 0.250 to 2.000 in. Reading = head start size + sleeve (0.025 per turn) + thimble (0.001 per mark) +
   vernier (0.0001); the flat view (close-up) shows the scales flat. The scale reads a little high until it is SET in the setting ring (the setting nut). In a bore
   the contacts stop when they touch (the ratchet clicks); a cocked head reads long.
   window.__setCamPart({holes:[{x,y,d,depth}]}) puts the CAM part's holes in the Part bore list; window.__bore is the test handle. 1 scene unit = 1 inch. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180, MIN_STEP = 0.0001, SPAN = 0.25, TAU = Math.PI * 2;
  const HEADS = [.25, .5, .75, 1, 1.25, 1.5, 1.75];
  const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : { out: (o, p) => { if (p && p.done) p.done(); }, in: () => {} };   // (a new head or a new target dissolves the old one out and builds in; js/dissolve.js)
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const f4 = v => v.toFixed(4), f3 = v => v.toFixed(3);

  const S = { head: 3, t: .125, nut: 0, E0: .0007, mode: 'ring', hole: 0, inBore: false, depth: 0, tilt: 0, mm: false, digital: false, reveal: false, cut: false, click: false, msg: '', holes: [] };
  const BUILT = [{ name: 'Reamed hole, Ø0.5000 nominal', d: .5, depth: .75, err: .0002, taper: 0 }, { name: 'Bored hole, Ø1.0000 nominal', d: 1, depth: 1, err: -.0003, taper: .0004 }, { name: 'Bearing bore, Ø1.5000 nominal', d: 1.5, depth: .6, err: .0004, taper: .0002 }, { name: 'Dowel hole, Ø0.7500 nominal', d: 0.75, depth: 0.5, err: -0.0001, taper: 0 }, { name: 'Valve body bore, Ø1.7500 nominal (tapers)', d: 1.75, depth: 2, err: 0.0005, taper: 0.0012 }, { name: 'Worn bushing, Ø1.2500 nominal', d: 1.25, depth: 1.25, err: 0.0012, taper: 0.0009 }, { name: 'Honed cylinder, Ø1.0000 nominal', d: 1, depth: 1.8, err: 0.0001, taper: 0.0001 }, { name: 'Press-fit bore, Ø0.6250 nominal (bell mouth)', d: 0.625, depth: 0.5, err: -0.0004, taper: -0.0003 }, { name: 'Pilot bore, Ø1.3750 nominal', d: 1.375, depth: 0.4, err: 0.0002, taper: 0 }, { name: 'Tapered bore, Ø0.8750 nominal', d: 0.875, depth: 1.5, err: 0, taper: 0.002 }];
  S.holes = BUILT.slice();
  const ringD = () => HEADS[S.head] + .125;
  const Eeff = () => S.E0 - S.nut;
  const holeAt = () => { const h = S.holes[S.hole] || BUILT[0]; return h.d + h.err + h.taper * (S.depth * h.depth); };
  const dTrue = () => S.mode === 'ring' ? ringD() : holeAt();
  const dEff = () => dTrue() / Math.cos(S.tilt * D2R);
  const R = () => HEADS[S.head] + S.t + Eeff();
  const contactD = () => HEADS[S.head] + S.t;
  const tMax = () => dEff() - HEADS[S.head];
  function split(){ const Tt = Math.max(0, Math.round((S.t + Eeff()) / MIN_STEP)), n = Math.floor(Tt / 250), rem = Tt - n * 250; return { n, k: Math.floor(rem / 10), j: rem % 10, T: Tt }; }
  function status(){
    if (!S.inBore) return ['Free in the air', ''];
    const gap = dEff() - contactD();
    if (dEff() < HEADS[S.head] - 1e-9) return ['Bore is too small for this head', 'warn'];
    if (dEff() > HEADS[S.head] + SPAN + 1e-9) return ['Bore is too big for this head', 'warn'];
    if (gap > .00005) return ['Loose: the head rattles. Open it more', 'warn'];
    return ['Snug: the ratchet clicks. Read it now', 'ok'];
  }

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .9;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(6.6, 5.9, 15);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);   // turn round what is under the pointer, and the cog that picks the mouse buttons (js/pivot.js)
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;   // the wheel glides (js/smooth.js)
  // the camera views glide to their place (a drag takes the camera back at once)
  const VIEWS = { iso: { pos: [6.6, 5.9, 15], at: [0, 1.9, 0] }, front: { pos: [0, 2.6, 15], at: [0, 2.2, 0] }, head: { pos: [2.6, 4.4, 6.5], at: [0, 3.6, 0] }, parts: { pos: [0, 5.2, 9], at: [0, .3, 0] } };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const v = VIEWS[k]; if (!v) return; vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (performance.now() - t0) / 700), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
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
  /* Sizes of the picture. The thimble's lower edge rides at Y0 + travel * PER_IN, so the travel is drawn seven times life size to make the marks readable.
     The sleeve's 0 line is at Y0 and the sleeve runs SKIRT below it, so the vernier and its numbers show even at 0. */
  const Y0 = 2.05, PER_IN = 7, SKIRT = .8, SLEEVE_LEN = SKIRT + SPAN * PER_IN + .2, SR = .36, TR = .43, VSTEP = 12.96;   // VSTEP: degrees between vernier lines (ten of them span nine thimble marks)
  const chrome = steel(0xbfc4cb, 1, .3), satin = steel(0x959ba4, .92, .46), bright = steel(0xdde1e7, 1, .2), dark = steel(0x1b1e24, .6, .55), carbide = steel(0xc9bd9c, .95, .3);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; };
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
  const turned = (pts, mat, seg) => { const v = []; pts.forEach((q, i) => { v.push(new T.Vector2(q[0], q[1])); if (i && i < pts.length - 1) v.push(new T.Vector2(q[0], q[1])); }); return new T.Mesh(new T.LatheGeometry(v, seg || 72), mat); };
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
    const label = f3(hs) + '-' + f3(hs + SPAN) + '"';
    const band = canvasTex(1024, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#0b0e14'; g.font = '700 ' + Math.round(h * .72) + 'px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h / 2, w - 20); });
    const arc = 140 * D2R, bh = Math.min(.19, low * arc / 8 * 1.5);
    const lbl = new T.Mesh(new T.CylinderGeometry(low * 1.008, low * 1.008, bh, 72, 1, true, 28 * D2R - arc / 2, arc), new T.MeshBasicMaterial({ map: band, transparent: true, toneMapped: false, depthWrite: false })); lbl.position.y = (y1 + y2) / 2; neck.add(lbl);
  }
  /* ---- the sleeve with its scales, the setting nut, the thimble, the ratchet drum and the end cap ---- */
  const SPX = 593;   // sleeve picture: pixels per scene inch, the same both ways
  // a graduation's number as it is printed on this kind of sleeve: the real size at every .100, whole on the even tenths (1.2), short on the odd ones (.1)
  const gradName = v => { const th = Math.round(v * 1000); if (th % 100) return ''; const d = th / 100; return d % 2 ? '.' + (d % 10) : (d / 10).toFixed(1); };
  function sleeveTex(start){
    return canvasTex(Math.round(TAU * SR * SPX), Math.round(SLEEVE_LEN * SPX), (g, w, h) => {
      const ax = w * .25, base = h - SKIRT * SPX, top = base - SPAN * PER_IN * SPX, deg = w / 360;
      g.fillStyle = '#d3d7dd'; g.fillRect(0, 0, w, h); g.strokeStyle = g.fillStyle = '#0b0e14'; g.textBaseline = 'middle';
      const line = (x0, y0, x1, y1, lw) => { g.lineWidth = lw; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      // main graduations, left of the datum: the smallest size at the top, growing toward the head
      g.textAlign = 'right'; g.font = '700 60px Inter,sans-serif';
      for (let i = 0; i <= 10; i++){ const v = start + i * .025, y = top + i * .025 * PER_IN * SPX, name = gradName(v); line(ax - (name ? 17 : 11) * deg, y, ax, y, name ? 13 : 10); if (name) g.fillText(name, ax - 20 * deg, y); }
      // the vernier: the datum is its 0 line; 1 to 10 follow round to the right, numbered in the skirt below the last graduation
      g.textAlign = 'center'; g.font = '700 40px Inter,sans-serif';
      for (let n = 0; n <= 10; n++){ const x = ax + n * VSTEP * deg; line(x, 0, x, base + .36 * SPX, n % 5 === 0 ? 7 : 5); g.fillText(String(n), x, base + (n % 2 ? .52 : .44) * SPX); }
      g.font = '700 46px Inter,sans-serif'; g.fillText('1 DIV. .0001"', ax + 3.1 * VSTEP * deg, base + .68 * SPX);
    });
  }
  const sleeveG = new T.Group(); mic.add(sleeveG);
  const sleeve = new T.Mesh(new T.CylinderGeometry(SR, SR, SLEEVE_LEN, 128, 1, true, -Math.PI / 2), new T.MeshStandardMaterial({ map: sleeveTex(HEADS[S.head]), metalness: .5, roughness: .46 })); let sleeveHead = S.head; sleeve.position.y = SLEEVE_LEN / 2 - SKIRT; sleeveG.add(sleeve);
  cyl(SR, SR * .93, .06, chrome, -SKIRT - .03, sleeveG);
  const collar = knurl(SR + .028, .13, 72, steel(0x878d96, .92, .42)); collar.position.y = -SKIRT - .125; sleeveG.add(collar);       // the setting nut
  const pin0 = new T.Mesh(new T.CylinderGeometry(.03, .03, .02, 20), dark); pin0.rotation.x = Math.PI / 2; pin0.position.z = SR + .03; collar.add(pin0);   // its wrench hole
  cyl(SR * .93, SR * .88, .07, chrome, -SKIRT - .225, sleeveG);
  const thimble = new T.Group(); mic.add(thimble);                                                    // its origin is the graduated lower edge
  const BH = .4, BR = .375;
  const thimbleTex = canvasTex(2048, 300, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#b7bcc4'); gr.addColorStop(1, '#cfd3da'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = '#0b0e14'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 54px Inter,sans-serif';
    for (let k = 0; k < 25; k++){ const x = (.25 + k / 25) * w % w, l = k % 5 === 0 ? 128 : 96; g.lineWidth = k % 5 === 0 ? 11 : 8; g.beginPath(); g.moveTo(x, h); g.lineTo(x, h - l); g.stroke(); g.fillText(String(k), x, h - 172); }
  });
  const thMat = new T.MeshStandardMaterial({ map: thimbleTex, metalness: .55, roughness: .45 });
  const bevel = new T.Mesh(new T.CylinderGeometry(TR, BR, BH, 128, 1, true, -Math.PI / 2), thMat); bevel.position.y = BH / 2; thimble.add(bevel);
  const lipT = new T.Mesh(new T.TorusGeometry(BR, .006, 8, 128), chrome); lipT.rotation.x = Math.PI / 2; thimble.add(lipT);
  // the plain grip above the graduations, lettered like a maker's name
  const nameTex = canvasTex(2048, 360, (g, w, h) => { g.fillStyle = '#aeb3bb'; g.fillRect(0, 0, w, h); g.fillStyle = '#0b0e14'; g.font = '800 118px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TRI-MIC', w * .25, h * .46); g.font = '600 56px Inter,sans-serif'; g.fillText('.0001"', w * .25, h * .76); });
  const barrel = new T.Mesh(new T.CylinderGeometry(TR, TR, .46, 128, 1, true, -Math.PI / 2), new T.MeshStandardMaterial({ map: nameTex, metalness: .6, roughness: .44 })); barrel.position.y = BH + .23; thimble.add(barrel);
  cyl(TR * .9, TR, .045, chrome, BH + .4825, thimble, 96);
  cyl(TR * 1.012, TR * 1.012, .075, steel(0xe8b61e, .9, .28), BH + .475, thimble, 96);                // the gold ring
  const grip = knurl(TR * .93, .56, 120, steel(0xc6cbd3, .95, .34)); grip.position.y = BH + .785; thimble.add(grip);   // the ratchet drum
  cyl(TR * .8, TR * .9, .05, chrome, BH + 1.09, thimble, 96);
  cyl(.15, .16, .12, chrome, BH + 1.17, thimble);                                                     // the end of the ratchet
  cyl(.11, .15, .03, chrome, BH + 1.245, thimble);
  /* ---- the target: the setting ring or the part with the bore, with a quarter cut out of the front so the anvils can be seen ---- */
  const TX = 1.85, ringG = new T.Group(), holeG = new T.Group(); ringG.position.x = -TX; holeG.position.x = TX; scene.add(ringG); scene.add(holeG); const tkeys = { ring: '', hole: '' }, tbase = {};   // the setting ring and the part sit side by side; the mic hops between them
  const ground = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshBasicMaterial({ color: 0x04060a, toneMapped: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2.4; scene.add(ground);
  const CUT_MID = 52, CUT_HALF = 48;   // degrees round the bore, measured in the plan view toward the default camera
  const hatch = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#7d8696'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3e4553'; g.lineWidth = 6; for (let x = -w; x < w * 2; x += 26){ g.beginPath(); g.moveTo(x, h); g.lineTo(x + w, 0); g.stroke(); } });
  function buildTarget(){ buildOne(ringG, true); buildOne(holeG, false); }
  function buildOne(tg, isRing){
    const dT = isRing ? ringD() : holeAt(), kk = isRing ? 'ring' : 'hole', k = (isRing ? 'r' : 'h' + S.hole) + '|' + dT.toFixed(4) + '|' + (isRing ? '' : (S.holes[S.hole] || {}).depth);
    if (k === tkeys[kk]) return; tkeys[kk] = k;
    const base = isRing ? 'r' + S.head : 'h' + S.hole + '|' + (S.holes[S.hole] || {}).depth, swap = tbase[kk] !== undefined && tbase[kk] !== base; tbase[kk] = base;   // (a taper change as the head goes deeper rebuilds quietly; a new ring or part dissolves)
    const oldT = tg.children.filter(c => c.userData.holder), sprites = tg.children.filter(c => !c.userData.holder);
    sprites.forEach(c => { tg.remove(c); c.material && c.material.dispose(); });
    if (swap && oldT.length){ const ghost = new T.Group(); ghost.position.copy(tg.position); tg.parent.add(ghost); oldT.forEach(o => ghost.add(o));
      Dissolve.out(ghost, { cells: 34, ms: 520, frame: () => {}, done: () => { tg.parent.remove(ghost); ghost.traverse(o => o.geometry && o.geometry.dispose()); } }); }
    else oldT.forEach(o => { tg.remove(o); o.traverse(m => m.geometry && m.geometry.dispose()); });
    const target = new T.Group(); target.userData.holder = 1; tg.add(target);
    const r = dT / 2, outer = isRing ? r + .55 : Math.max(1.35, r + .65), d = isRing ? .75 : lim((S.holes[S.hole] || BUILT[0]).depth, .5, 2.2);
    const a0 = (CUT_MID + CUT_HALF) * D2R, a1 = (CUT_MID - CUT_HALF + 360) * D2R;
    const sh = new T.Shape(); sh.absarc(0, 0, outer, a0, a1, false); sh.absarc(0, 0, r, a1, a0, true); sh.closePath();
    const geo = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 120 });
    const body = new T.Mesh(geo, new T.MeshStandardMaterial({ color: isRing ? 0xaeb5c1 : 0x77839a, metalness: .85, roughness: isRing ? .34 : .5, side: T.DoubleSide })); body.rotation.x = Math.PI / 2; target.add(body);
    [a0, a1].forEach(a => { const f = new T.Mesh(new T.PlaneGeometry(outer - r, d), new T.MeshBasicMaterial({ map: hatch, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); const m = (outer + r) / 2, out = a === a0 ? .004 : -.004; f.position.set(Math.cos(a) * m + Math.sin(a) * out, -d / 2, Math.sin(a) * m - Math.cos(a) * out);   // (a hair into the cut, so it never fights the solid's own face)
      f.rotation.y = -a; target.add(f); });
    // a tag beside it that always faces the camera: what this is and, for the ring, the size marked on it
    const top = isRing ? 'SETTING RING' : 'PART BORE', big = isRing ? 'Ø' + f4(ringD()) : '';
    const tex = canvasTex(512, 200, (g, w, h) => { g.fillStyle = '#0f1420'; g.strokeStyle = isRing ? '#e6c200' : '#6f7b94'; g.lineWidth = 6; g.beginPath(); g.rect(4, 4, w - 8, h - 8); g.fill(); g.stroke(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#aab4cc'; g.font = '700 52px Inter,sans-serif'; g.fillText(top, w / 2, big ? 56 : h / 2); if (big){ g.fillStyle = '#ffffff'; g.font = '700 84px Inter,sans-serif'; g.fillText(big, w / 2, 136); } });
    const tag = new T.Sprite(new T.SpriteMaterial({ map: tex, toneMapped: false, depthWrite: false })); const tw = 1.3, off = outer + .85; tag.scale.set(tw, tw * 200 / 512, 1); tag.position.set((isRing ? -.883 : .883) * off, -d / 2, .47 * off); tg.add(tag);
    tg.userData.depth = d;
    if (swap && oldT.length) Dissolve.in(target, { cells: 34, ms: 520, frame: () => {} });
  }
  /* ---------- keeping the picture in step with the state ---------- */
  let micY = 4.5, micGoal = 4.5, pivGoal = -TX;
  function sync3d(){
    buildTarget(); buildHead();
    const cr = contactD() / 2;
    contacts.forEach(c => { c.userData.pin.position.x = cr; });
    cone.position.y = S.t;                                                                            // half the spread, over the cone's slope of 0.5
    headMat.transparent = S.cut; headMat.opacity = S.cut ? .22 : 1; headMat.depthWrite = !S.cut; headMat.needsUpdate = true; cone.visible = S.cut;
    if (sleeveHead !== S.head){ sleeveHead = S.head; sleeve.material.map.dispose(); sleeve.material.map = sleeveTex(HEADS[S.head]); sleeve.material.needsUpdate = true; }
    const sleeveY = Y0 + Eeff() * PER_IN;
    sleeveG.position.y = sleeveY; collar.rotation.y = S.nut * 900;
    buildNeck(sleeveY - SKIRT - .24);
    const edge = Y0 + (SPAN - S.t) * PER_IN, rotMark = (split().T % 250) / 10;   // the thimble's lower edge rides down the sleeve; its marks turn round
    thimble.position.y = edge; thimble.rotation.y = -TAU * rotMark / 25;
    const tg = S.mode === 'ring' ? ringG : holeG, depthIn = S.inBore ? -(.34 + S.depth * Math.max(0, (tg.userData.depth || .75) - .7)) : .72;
    pivGoal = S.mode === 'ring' ? -TX : TX;
    micGoal = depthIn; pivot.rotation.z = -S.tilt * D2R;
  }
  let flatDirty = true, glide = null;
  function loop(){
    glide = glide || window.__glide(S, { t: 'lin', tilt: 'lin', depth: 'lin' });
    glide(moving => { if (moving){ sync3d(); flatDirty = true; } paint(); });
    requestAnimationFrame(loop);
  }
  function paint(){
    const hop = Math.abs(pivGoal - pivot.position.x) > .004, gy = hop ? Math.max(micGoal, 1.7) : micGoal;   // to change over, lift clear of both rims first, slide, then come down
    micY += (gy - micY) * .18; if (Math.abs(gy - micY) < .002) micY = gy; mic.position.y = micY;
    if (hop && micY > 1.5){ pivot.position.x += (pivGoal - pivot.position.x) * .14; if (Math.abs(pivGoal - pivot.position.x) < .004) pivot.position.x = pivGoal; }
    controls.update(); if (sv) sv.step(); renderer.render(scene, camera);
    if (flatDirty){ flatDirty = false; drawFlat(); }
  }

  /* ================= the flat view: sleeve and thimble unrolled, with the vernier ================= */
  const cv = $('bc'), cx = cv.getContext('2d'); let W = 520, H = 300;
  /* Down the picture is round the micrometer. A thimble mark is spd tall; vernier line n lies n * 0.9 of that below the datum, exactly as on the sleeve,
     so line j meets a thimble mark when the reading ends in j ten-thousandths. */
  function drawFlat(){
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
    const k = W / 900, sp = split(), top = 6 * k, yA = top + (H - top) * .31, spd = (H - yA - 20 * k) / 9.7, sx0 = 190 * k, sL = 430 * k, tx = sx0 + sL * (1 - lim(S.t + Eeff(), 0, SPAN) / SPAN), edge = W - 126 * k, tw = edge - tx;   // the strip right of the thimble belongs to the end view
    const v = (sp.T % 250) / 10, fl = Math.floor(v + 1e-9), f = v - fl;
    const line = (x0, y0, x1, y1, lw, col) => { cx.strokeStyle = col; cx.lineWidth = lw; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); };
    const grad = (y0, y1, stops) => { const g = cx.createLinearGradient(0, y0, 0, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g; };
    cx.textBaseline = 'middle';
    // the sleeve
    cx.fillStyle = grad(top, H, [[0, '#aab1bd'], [.28, '#eef0f4'], [.7, '#d4d8df'], [1, '#9ca3b0']]); cx.fillRect(8 * k, top, tx - 8 * k, H - top);
    const ink = '#0d1118';
    cx.fillStyle = ink; cx.textAlign = 'center'; cx.font = '700 ' + (26 * k) + 'px Inter,sans-serif';
    for (let i = 0; i <= 10; i++){ const x = sx0 + sL * (1 - i * .025 / SPAN), name = gradName(HEADS[S.head] + i * .025); if (x > tx + .5) continue; line(x, yA, x, yA - (name ? 44 : 27) * k, (name ? 3.4 : 2.2) * k, ink); if (name) cx.fillText(name, Math.min(x, tx - 20 * k), yA - 62 * k); }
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
    const ex = W - 62 * k, ey = top + 60 * k, pxIn = 84 * k / (HEADS[S.head] + SPAN);
    cx.fillStyle = '#10151f'; cx.beginPath(); cx.arc(ex, ey, 52 * k, 0, TAU); cx.fill();
    cx.lineWidth = 2.4 * k; cx.strokeStyle = S.mode === 'ring' ? '#e6c200' : '#c9d2e6'; cx.beginPath(); cx.arc(ex, ey, dTrue() / 2 * pxIn, 0, TAU); if (S.inBore || S.mode === 'ring') cx.stroke();
    for (let i = 0; i < 3; i++){ const a = (90 + i * 120) * D2R, r = contactD() / 2 * pxIn; line(ex, ey, ex + Math.cos(a) * r, ey - Math.sin(a) * r, 3 * k, '#6f7b94'); cx.fillStyle = '#f0c761'; cx.beginPath(); cx.arc(ex + Math.cos(a) * r, ey - Math.sin(a) * r, 4.6 * k, 0, TAU); cx.fill(); }
  }

  /* ---------- ui ---------- */
  const unit = v => S.mm ? (v * 25.4).toFixed(3) + ' mm' : f4(v) + ' in';
  function ui(){
    const sp = split(), s = status(), hs = HEADS[S.head];
    $('cS').textContent = f3(hs + sp.n * .025); $('cSn').textContent = 'last line covered'; $('cT').textContent = f3(sp.k * .001); $('cTn').textContent = sp.k + ' × .001'; $('cV').textContent = f4(sp.j * .0001); $('cVn').textContent = sp.j + ' × .0001';
    $('cR').textContent = S.mm ? (R() * 25.4).toFixed(3) : f4(R()); $('cRu').textContent = S.mm ? 'millimeters' : 'inches';
    const st = $('stat'); st.textContent = s[0]; st.className = 'chip ' + s[1];
    $('insBtn').textContent = S.inBore ? 'Take it out' : 'Put it in'; $('ratBtn').disabled = !S.inBore;
    $('tR').value = Math.round(S.t / MIN_STEP); $('nR').value = Math.round(S.nut / MIN_STEP);
    $('headNote').textContent = 'This head measures ' + unit(hs) + ' to ' + unit(hs + SPAN) + '. The sleeve is numbered with the real size, growing toward the head: read the last line the thimble has covered.';
    $('holeSel').disabled = S.mode !== 'hole';
    $('holeNote').textContent = S.mode === 'ring' ? 'The ring is marked ' + unit(ringD()) + '. Set the micrometer to it first.' : (S.holes[S.hole] && S.holes[S.hole].d < HEADS[0] ? 'This hole is smaller than the smallest head (' + unit(HEADS[0]) + '). A bore micrometer cannot reach it: check it with pin gauges.' : S.holes[S.hole] ? 'Depth of this bore: ' + unit(S.holes[S.hole].depth) + '. Measure near the mouth and deeper in, and across two directions.' : '');
    const cal = Math.abs(Eeff()) < .00005; $('setNote').textContent = cal ? 'Set: it reads the ring size exactly.' : 'Put it in the setting ring and turn until snug. The reading must match the size marked on the ring. If not, turn the setting nut.';
    $('hint').textContent = s[1] === 'ok' ? (S.digital ? 'Snug. Read the number on the display.' : 'Snug. Read the last sleeve line the thimble covered, then add the thimble and the vernier.') : 'Spread the contacts until they touch the bore, then read the scales. Drag the thimble up or down to spread the contacts; drag anywhere else to orbit, scroll to zoom.';
    document.getElementById('view').classList.toggle('digi', S.digital); [...$('rdSeg').children].forEach(x => x.classList.toggle('on', (x.dataset.r === 'd') === S.digital));
    $('autoBtn').textContent = S.auto ? 'Stop the auto measure' : (S.mode === 'ring' ? 'Auto measure and set' : 'Auto measure the bore'); $('autoBtn').classList.toggle('on', !!S.auto);
    $('cutBtn').textContent = S.cut ? 'Close the head' : 'Cut the head open'; $('cutBtn').classList.toggle('on', S.cut); { const ch = document.getElementById('cutHud'); if (ch) ch.setAttribute('aria-pressed', String(S.cut)); } $('cutBtn').setAttribute('aria-pressed', S.cut);
    $('revBtn').classList.toggle('on', S.reveal); $('actual').textContent = S.reveal ? 'Actual size: ' + unit(S.mode === 'ring' ? ringD() : holeAt()) : '';
  }
  const render = () => { ui(); sync3d(); flatDirty = true; };

  /* ---------- auto measure: picks the head, goes in, ratchets snug at each depth and reads; in the ring it also turns the setting nut ---------- */
  let autoId = 0;
  const sleepMs = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => requestAnimationFrame(r));
  function autoStop(){ if (!S.auto) return; S.auto = false; autoId++; ui(); }
  async function autoRun(){
    const my = ++autoId, alive = () => my === autoId, say = m => { $('autoN').textContent = m; $('autoN').scrollIntoView({ block: 'nearest' }); };
    const glide = async (get, put, to, ms) => { const a = get(), t0 = performance.now(); for (;;){ await frame(); if (!alive()) return false; const k = Math.min(1, (performance.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; put(a + (to - a) * e); if (k >= 1) return true; } };
    S.auto = true; render();
    const ring = S.mode === 'ring';
    if (!ring){
      const hh = S.holes[S.hole] || BUILT[0], ds = [.1, .5, .9].map(p => hh.d + hh.err + hh.taper * p * hh.depth); let best = -1, bc = -1, bd = 9;
      HEADS.forEach((h, i) => { const c = ds.filter(d => d >= h - 1e-9 && d <= h + SPAN + 1e-9).length, dm = Math.abs(ds[1] - (h + .125)); if (c > bc || (c === bc && dm < bd)){ bc = c; bd = dm; best = i; } });
      if (bc < 1){ say('No head covers this bore (' + unit(ds[1]) + '). Heads run ' + unit(HEADS[0]) + ' to ' + unit(HEADS[HEADS.length - 1] + SPAN) + '.'); S.auto = false; render(); return; }
      if (best !== S.head){ say('Choosing the ' + unit(HEADS[best]) + ' head…'); S.inBore = false; S.head = best; S.t = .125; $('headSel').value = best; render(); await sleepMs(600); if (!alive()) return; }
    }
    S.tilt = 0; $('kR').value = 0; S.inBore = false; render();
    say('Backing the contacts off…'); if (!await glide(() => S.t, v => setT(v), 0, 500)) return;
    S.inBore = true; S.click = false; render(); await sleepMs(300); if (!alive()) return;
    const stops = ring ? [null] : [.1, .5, .9], names = ['near the mouth', 'in the middle', 'deep'], rd = [], rv0 = [];
    for (let i = 0; i < stops.length; i++){
      if (stops[i] !== null){ say('Moving ' + names[i] + '…'); if (!await glide(() => S.depth, v => { S.depth = v; $('dR').value = Math.round(v * 1000); setT(S.t); }, stops[i], 500)) return; }
      say('Spreading to snug' + (stops[i] !== null ? ' ' + names[i] : '') + '…');
      if (!await glide(() => S.t, v => setT(v), Math.max(0, tMax()), 800)) return;
      await sleepMs(450); if (!alive()) return;
      rv0.push(dEff() < HEADS[S.head] - 1e-9 || dEff() > HEADS[S.head] + SPAN + 1e-9 ? null : R());
      rd.push(dEff() < HEADS[S.head] - 1e-9 ? 'too small for this head' : dEff() > HEADS[S.head] + SPAN + 1e-9 ? 'too big for this head' : unit(R()));
    }
    if (ring){
      const err = R() - ringD(); say('It reads ' + rd[0] + ' but the ring is ' + unit(ringD()) + '. Turning the setting nut…');
      if (Math.abs(err) > 5e-6 && !await glide(() => S.nut, v => { S.nut = v; render(); }, S.nut + err, 900)) return;
      S.nut = Math.round(S.nut / MIN_STEP) * MIN_STEP; render();
      say('Set. It now reads ' + unit(R()) + ', the same as the ring. The nut moved ' + unit(Math.abs(err)) + '.');
    } else {
      const rv = rv0; const off = Math.abs(Eeff()) >= .00005 ? ' It is not set yet, so every reading is high by ' + unit(Eeff()) + ': set it in the ring first.' : '';
      say('Done. ' + rd.map((r, i) => names[i][0].toUpperCase() + names[i].slice(1) + ': ' + r).join('. ') + '.' + (rv[0] != null && rv[2] != null ? ' Change from mouth to deep: ' + (rv[2] - rv[0] >= 0 ? '+' : '-') + unit(Math.abs(rv[2] - rv[0])) + '.' : '') + off);
    }
    S.auto = false; render();
  }
  $('autoBtn').addEventListener('click', () => { if (S.auto) autoStop(); else autoRun(); });
  $('panel').addEventListener('input', autoStop, true); $('panel').addEventListener('change', autoStop, true);
  $('panel').addEventListener('click', e => { if (S.auto && !e.target.closest('#autoBtn')) autoStop(); }, true);


  /* ---------- the controls ---------- */
  function setT(v){ let t = lim(v, 0, SPAN); if (S.inBore){ t = Math.min(t, Math.max(0, tMax())); S.click = t >= tMax() - 1e-9; } S.t = Math.round(t / MIN_STEP) * MIN_STEP; render(); }
  $('tR').addEventListener('input', e => setT(+e.target.value * MIN_STEP));
  // take hold of the thimble and drag it along its own length: down opens the head (the three contacts spread), up closes it, just as turning it by hand
  {
    const el = renderer.domElement, ray = new T.Raycaster(), nd = new T.Vector2(), up = new T.Vector3(), a0 = new T.Vector3(), a1 = new T.Vector3();
    let grab = null;
    const onThimble = e => { const r = el.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(nd, camera); const h = ray.intersectObject(thimble, true)[0]; return !!h && h.object.visible !== false; };
    const pxPerIn = () => { thimble.getWorldPosition(a0); a1.copy(a0).add(up.set(0, 1, 0)); const r = el.getBoundingClientRect(); a0.project(camera); a1.project(camera); return Math.abs(a1.y - a0.y) / 2 * r.height * PER_IN; };
    el.addEventListener('pointerdown', e => { if (e.button !== 0 || !onThimble(e)) return; grab = { y: e.clientY, t: S.t, id: e.pointerId, k: pxPerIn() }; controls.enabled = false; el.style.cursor = 'ns-resize'; try { el.setPointerCapture(e.pointerId); } catch (x) {} e.stopPropagation(); }, true);
    el.addEventListener('pointermove', e => {
      if (grab && e.pointerId === grab.id){ if (grab.k > 1) setT(grab.t + (e.clientY - grab.y) / grab.k); return; }
      if (!e.buttons) el.style.cursor = onThimble(e) ? 'ns-resize' : '';
    });
    const drop = e => { if (!grab || (e && e.pointerId !== grab.id)) return; grab = null; controls.enabled = true; el.style.cursor = ''; };
    el.addEventListener('pointerup', drop); el.addEventListener('pointercancel', drop);
  }
  document.querySelector('.nudge').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setT(S.t + (+b.dataset.d) * MIN_STEP); });
  $('nR').addEventListener('input', e => { S.nut = +e.target.value * MIN_STEP; render(); });
  $('dR').addEventListener('input', e => { S.depth = +e.target.value / 1000; if (S.inBore) setT(S.t); else render(); });
  $('kR').addEventListener('input', e => { S.tilt = +e.target.value / 10; if (S.inBore) setT(S.t); else render(); });
  $('insBtn').addEventListener('click', () => {
    if (S.inBore){ S.inBore = false; render(); return; }
    if (contactD() > dEff() + 1e-9){ S.msg = 'Too wide to go in: back the thimble off first.'; $('hint').textContent = S.msg; $('stat').textContent = S.msg; $('stat').className = 'chip warn'; return; }
    S.inBore = true; render();
  });
  $('ratBtn').addEventListener('click', () => { if (!S.inBore) return; const goal = Math.max(0, tMax()), step = () => { if (!S.inBore) return; if (S.t < goal - 1e-9){ setT(Math.min(goal, S.t + .006)); setTimeout(step, 16); } }; step(); });
  $('modeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.mode = b.dataset.m; S.inBore = false; [...$('modeSeg').children].forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('holeSel').addEventListener('change', e => { S.hole = +e.target.value; S.inBore = false; render(); });
  $('headSel').addEventListener('change', e => { S.head = +e.target.value; S.inBore = false; S.t = .125; render(); });
  $('rdSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.digital = b.dataset.r === 'd'; render(); });
  $('cutBtn').addEventListener('click', () => { S.cut = !S.cut; render(); });
  { const ch = document.getElementById('cutHud'); if (ch) ch.addEventListener('click', () => $('cutBtn').click()); }   // (the same section view, from the HUD)
  $('revBtn').addEventListener('click', () => { S.reveal = !S.reveal; render(); });
  const tu = () => { S.mm = !S.mm; $('uBtn').textContent = S.mm ? 'mm' : 'in'; render(); };
  $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });

  function fillLists(){
    $('headSel').innerHTML = HEADS.map((h, i) => '<option value="' + i + '">' + f3(h) + ' – ' + f3(h + SPAN) + ' in</option>').join(''); $('headSel').value = S.head;
    $('holeSel').innerHTML = S.holes.map((h, i) => '<option value="' + i + '">' + h.name + '</option>').join(''); $('holeSel').value = S.hole;
  }
  window.__setCamPart = function(j){
    try {
      const k = j.units === 'mm' ? 1 / 25.4 : 1, hs = (j.holes || []).filter(h => h.d * k >= .05 && h.d * k <= 2.5).map((h, i) => ({ name: 'Hole ' + (i + 1) + ': Ø' + f4(h.d * k) + ' at X' + (h.x * k).toFixed(3) + ' Y' + (h.y * k).toFixed(3), d: h.d * k, depth: (h.depth || .5) * k, err: (((i * 37) % 9) - 4) * .0001, taper: .0002 * (i % 3) }));
      if (!hs.length) return false;
      S.holes = hs.concat(BUILT); S.hole = 0; S.mode = 'hole'; S.inBore = false; [...$('modeSeg').children].forEach(x => x.classList.toggle('on', x.dataset.m === 'hole'));
      const d = hs[0].d, hi = lim(Math.floor((d - .0001) / SPAN) - 1, 0, HEADS.length - 1); S.head = hi; S.t = .125;
      fillLists(); render(); return true;
    } catch (e) { return false; }
  };
  window.__partInfo = () => ({ type: 'bore', mats: [] });
  window.__bore = { autoRun, S, HEADS, tMax, dEff, Eeff, split, R, setT, status, three: { scene, camera, renderer, mic, head, thimble, sleeve, controls } };

  function size(){
    const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h;
    const fw = $('flatBox').clientWidth, fh = cv.clientHeight;
    camera.updateProjectionMatrix();
    const d2 = Math.min(2, window.devicePixelRatio || 1); if (fw && fh){ W = Math.round(fw * d2); H = Math.round(fh * d2); cv.width = W; cv.height = H; }
    flatDirty = true;
  }
  const view = $('flatBox').parentElement, map = (cls, on) => { view.classList.toggle(cls, on); size(); };
  $('mapBig').addEventListener('click', () => { const on = !view.classList.contains('mapbig'); $('mapBig').setAttribute('aria-pressed', on); map('mapbig', on); });
  $('mapHide').addEventListener('click', () => map('mapoff', true)); $('mapShow').addEventListener('click', () => map('mapoff', false));
  new ResizeObserver(size).observe(cv); new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  fillLists(); size(); render(); micY = micGoal; pivot.position.x = pivGoal; loop();
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
