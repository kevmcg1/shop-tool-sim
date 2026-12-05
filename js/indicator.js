/* Dial indicator, in 3D: just the indicator (no arm, no stand), with two ways to use it. It drags across a flat surface (the work slides under the plunger), or it rides the
   top of a shaft that is spinning, to read runout. Graduation is 0.0001 in (0.010 in per turn) or 0.0005 in (0.050 in per turn); the bezel turns the face to set zero.
   Plunger travel p = (work height under the tip) + (how far the indicator is lowered), limited to 0..pmax. The needle shows p; the face is turned by the bezel, so the reading
   is p minus where zero was set. window.__ind is the test handle. 1 scene unit = 1 inch. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180, TAU = Math.PI * 2;
  const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : { out: (o, p) => { if (p && p.done) p.done(); }, in: () => {} };   // (a block swapped for a shaft dissolves out and builds in; js/dissolve.js)
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const RANGE = 1.6;   // the work can slide this far each way

  /* ---------- the work: heights of the surface under the tip, in inches from the nominal top ---------- */
  const WORKS = [
    { key: 'ground', type: 'surface', name: 'Ground block, flat', note: 'A ground block. Slide it under the indicator and see how flat it is.', f: (x) => .00012 * x + .00018 * Math.sin(x * 3.1) },
    { key: 'milled', type: 'surface', name: 'Milled block, a little wavy', note: 'A milled block: not as flat. It tilts a little and has a shallow low spot.', f: (x) => .0004 * x + .0006 * Math.sin(x * 2.2) + .0003 * Math.sin(x * 7.1) - .0009 * Math.exp(-Math.pow((x - .9) / .22, 2)) },
    { key: 'true', type: 'cyl', name: 'Shaft, runs true', note: 'A good shaft held on its centers. Spin it and read the runout (total indicator reading).', e: .00012, lobe: .00005, bend: 0, shape: 'mid' },
    { key: 'out', type: 'cyl', name: 'Shaft, runs out a little', note: 'A shaft that is cocked a little in the chuck: it runs out more the farther you are from the chuck.', e: .00035, lobe: .0001, bend: .0006, shape: 'lin' },
    { key: 'bent', type: 'cyl', name: 'Shaft, bent', note: 'A bent shaft: the runout is biggest in the middle. Check it in a few places along its length.', e: .0003, lobe: .0001, bend: .0012, shape: 'mid' },
    { key: 'step', type: 'surface', name: 'Block with a 0.002 step', note: 'A block with a step: the right side is 0.002 higher, joined by a short ramp. Slide across it and read how tall the step is.', f: (x) => .002 * Math.min(1, Math.max(0, (x - .2) / .06)) + .00005 * x },
    { key: 'pocket', type: 'surface', name: 'Plate with a 0.003 pocket', note: 'A plate with a shallow pocket 1.000 wide and 0.003 deep. Find the floor and the rim.', f: (x) => -.003 * Math.min(1, Math.max(0, (.5 - Math.abs(x)) / .05)) + .0001 * Math.sin(x * 4) },
    { key: 'tilt', type: 'surface', name: 'Vise jaw, tilted', note: 'A jaw that is not square to the base: it climbs 0.0015 every inch. The reading is a straight ramp.', f: (x) => .0015 * x },
    { key: 'dish', type: 'surface', name: 'Warped plate, dished', note: 'A plate warped like a shallow dish: lowest in the middle, rising toward both ends.', f: (x) => .0006 * x * x - .0006 },
    { key: 'off', type: 'cyl', name: 'Shaft, turned off center', note: 'A shaft turned off center: the same runout all along its length, and the reading is twice the offset.', e: .0008, lobe: 0, bend: 0, shape: 'mid' },
    { key: 'lobe', type: 'cyl', name: 'Shaft, three-lobed', note: 'A ground shaft that is slightly three-lobed: the needle makes three bumps in every turn.', e: .0001, lobe: .0004, bend: .0003, shape: 'mid' }
  ];
  const S = { type: 'plunger', grad: .0001, work: 0, x: 0, pre: -.01, bz: 0, spin: false, rpm: 30, sty: 15, ang: 0, dir: 1, hi: null, lo: null, mm: false, reveal: false, digUntil: 0, lastX: 0, sawDig: false, run: false, pLo: null, pHi: null, runDeg: 0, runLost: false, lastAng: 0 };
  const W = () => WORKS[S.work];
  // (a test indicator has a balanced dial: 0.0005 in reads 0-15-0, 0.030 in per turn; 0.0001 in reads 0-4-0, 0.008 in per turn)
  const perRev = () => S.type === 'lever' ? (S.grad === .0001 ? .008 : .03) : S.grad * 100, pmax = () => S.type === 'lever' ? (S.grad === .0001 ? .01 : .03) : S.grad === .0001 ? .025 : .125;
  // The lever (test) indicator only works dragged one way, with its stylus trailing behind its pivot. Drag it the other way (or turn the shaft the wrong way) and the tip digs in.
  const digging = () => performance.now() < S.digUntil;
  function dev(x, ang, w){ w = w || W(); if (w.type === 'surface') return w.f(x); const u = x / RANGE, e = w.e + w.bend * (w.shape === 'lin' ? (u + 1) / 2 : 1 - u * u); return e * Math.cos(ang * D2R) + w.lobe * Math.cos(3 * ang * D2R + .7) + .00004 * x; }
  const surf = () => dev(S.x, S.ang);                          // the work's height under the tip right now
  const under = () => surf() + S.pre;                           // how far the work pushes past the plunger's free position
  const touching = () => under() > 0;
  // a tap: a finger flicks the tip up and lets it go; a good indicator drops straight back to the same mark
  let tapAt = -1e9, tapSeen = true; const TAP_MS = 900;
  const tapping = () => performance.now() - tapAt < TAP_MS;
  function tapOff(){ const u = (performance.now() - tapAt) / TAP_MS; if (u < 0 || u >= 1) return 0; const amp = perRev() * (S.type === 'lever' ? .22 : .45);
    return amp * (u < .3 ? Math.sin(u / .3 * Math.PI / 2) : u < .45 ? 1 : u < .6 ? Math.cos((u - .45) / .15 * Math.PI / 2) : .07 * Math.abs(Math.sin((u - .6) / .4 * Math.PI * 2)) * (1 - u) / .4); }
  function tap(){ if (tapping()) return; tapAt = performance.now(); tapSeen = false; }
  const p = () => lim(Math.max(under() + (digging() ? .004 : 0), 0) + tapOff(), 0, pmax());   // (a tap lifts the tip from wherever it rests, so it works in open air too: the needle flicks and falls back to zero)   // plunger (or stylus) travel; a digging stylus jumps
  const zeroP = () => S.bz / 360 * perRev();
  const wrap = d => { const r = perRev(); return ((d + r / 2) % r + r) % r - r / 2; };
  const signed = () => wrap(p() - zeroP());                     // what the needle shows relative to zero, in inches
  function trueSwing(){ const w = W(); let mn = 1e9, mx = -1e9; if (w.type === 'surface'){ for (let x = -RANGE; x <= RANGE; x += .01){ const v = dev(x, 0); mn = Math.min(mn, v); mx = Math.max(mx, v); } } else for (let a = 0; a < 360; a += 1){ const v = dev(S.x, a); mn = Math.min(mn, v); mx = Math.max(mx, v); } return mx - mn; }

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100); camera.position.set(0, 1.5, 11.5);
  const controls = new T.OrbitControls(camera, renderer.domElement);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);   // turn round what is under the pointer, and the cog that picks the mouse buttons (js/pivot.js)
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;   // the wheel glides (js/smooth.js)
  // the camera views glide to their place (a drag takes the camera back at once)
  const VIEWS = { iso: { pos: [0, 1.5, 11.5], at: [0, 1.1, 0] }, dial: { pos: [0, 3.4, 5.5], at: [0, 3.1, 0] }, tip: { pos: [1.6, .5, 4.5], at: [1.2, .2, 0] }, work: { pos: [3, 1.8, 9], at: [0, .3, 0] } };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const v = VIEWS[k]; if (!v) return; vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (performance.now() - t0) / 700), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  window.__goView = goView; controls.target.set(0, 1.1, 0); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3; controls.maxDistance = 26; controls.maxPolarAngle = Math.PI * .62;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(16, 6, new T.Color(6, 6, 6), [0, 11, 3]); panel(4, 10, new T.Color(3.5, 3.6, 3.8), [-11, 3, 6]); panel(4, 12, new T.Color(2.2, 2.4, 2.8), [11, 2, -4]); panel(10, 2, new T.Color(3, 3, 3), [0, 1, 11]); panel(24, 24, new T.Color(.05, .05, .06), [0, -11.5, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(4, 9, 8); scene.add(key); const rim = new T.DirectionalLight(0xbcd4ff, .5); rim.position.set(-6, 4, -6); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .35));
  const steel = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });

  // the indicator
  const ind = new T.Group(); scene.add(ind);
  const body = new T.Mesh(new T.CylinderGeometry(1.2, 1.2, .72, 80), steel(0x2c3340, .6, .4)); body.rotation.x = Math.PI / 2; ind.add(body);
  const bezel = new T.Mesh(new T.TorusGeometry(1.1, .11, 18, 120), steel(0xb7bfcd, .95, .25)); bezel.position.z = .37; ind.add(bezel);
  const faceCv = document.createElement('canvas'); faceCv.width = faceCv.height = 1024; const faceTex = new T.CanvasTexture(faceCv); faceTex.anisotropy = 8; faceTex.encoding = T.sRGBEncoding;
  const faceG = new T.Group(); faceG.position.z = .365; ind.add(faceG);
  faceG.add(new T.Mesh(new T.CircleGeometry(1.0, 120), new T.MeshStandardMaterial({ map: faceTex, metalness: 0, roughness: .6 })));
  const PL = .6, plateCv = document.createElement('canvas'); plateCv.width = plateCv.height = 1024; const plateTex = new T.CanvasTexture(plateCv); plateTex.anisotropy = 8; plateTex.encoding = T.sRGBEncoding;
  const plate = new T.Mesh(new T.CircleGeometry(PL, 96), new T.MeshStandardMaterial({ map: plateTex, metalness: 0, roughness: .6 })); plate.position.z = .3668; ind.add(plate);
  const CY = .3;   // the turn counter sits above the center, the lettering below it
  const cntCv = document.createElement('canvas'); cntCv.width = cntCv.height = 256; const cntTex = new T.CanvasTexture(cntCv); cntTex.encoding = T.sRGBEncoding;
  const cnt = new T.Mesh(new T.CircleGeometry(.215, 64), new T.MeshStandardMaterial({ map: cntTex, metalness: 0, roughness: .6 })); cnt.position.set(0, CY, .372); ind.add(cnt);
  const nGeo = new T.BoxGeometry(.034, .9, .01); nGeo.translate(0, .36, 0); const needle = new T.Mesh(nGeo, new T.MeshBasicMaterial({ color: 0xc8140c, toneMapped: false })); needle.position.z = .385; ind.add(needle);
  const hub = new T.Mesh(new T.CylinderGeometry(.06, .06, .03, 24), steel(0x222831, .6, .4)); hub.rotation.x = Math.PI / 2; hub.position.z = .39; ind.add(hub);
  const cGeo = new T.BoxGeometry(.018, .16, .008); cGeo.translate(0, .064, 0); const cNeedle = new T.Mesh(cGeo, new T.MeshStandardMaterial({ color: 0x111, metalness: .2, roughness: .5 })); cNeedle.position.set(0, CY, .38); ind.add(cNeedle);
  const glass = new T.Mesh(new T.CircleGeometry(1.0, 80), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .08, metalness: 0, roughness: .05 })); glass.position.z = .4; ind.add(glass);
  const lug = new T.Mesh(new T.BoxGeometry(.5, .35, .3), steel(0x2c3340, .6, .4)); lug.position.set(0, 1.28, -.1); ind.add(lug);
  const sleeve = new T.Mesh(new T.CylinderGeometry(.19, .19, .5, 32), steel(0x9aa3b2, .9, .3)); ind.add(sleeve);
  const stem = new T.Mesh(new T.CylinderGeometry(.1, .1, 1, 24), steel(0xdfe5ef, .95, .2)); ind.add(stem);
  const ball = new T.Mesh(new T.SphereGeometry(.08, 24, 18), steel(0xf3f6fb, .6, .2)); ind.add(ball);

  /* ---------- the lever (test) indicator, horizontal style: a level chrome body with the dial on top facing UP, the stylus out of the nose ----------
     Built about the stylus pivot (the group's origin): +x is forward to the ball, the body runs back along -x. The stylus swings in the upright plane, so as
     seen from the dial it moves forward and back. STY = pivot to ball center; S.sty = the stylus's slope below level, in degrees, set by the user. */
  const STY = 1.2;
  const leverG = new T.Group(); scene.add(leverG);
  const chrome = steel(0xd9dee6, 1, .24), chrome2 = steel(0xc3c9d3, 1, .34), bright = steel(0xf4f6fa, 1, .12), black = steel(0x050506, .3, .5), dark = steel(0x17191d, .7, .5);
  const lbody = new T.Group(); leverG.add(lbody);
  const slab =(pts, depth, mat, z, bev) => {
    const s = new T.Shape(); pts.forEach((q, i) => { if (!i) s.moveTo(q[0], q[1]); else if (q.length === 4) s.quadraticCurveTo(q[0], q[1], q[2], q[3]); else s.lineTo(q[0], q[1]); });
    bev = bev == null ? .025 : bev;
    const g = new T.ExtrudeGeometry(s, { depth: depth - 2 * bev, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 20 });
    g.translate(0, 0, -(depth - 2 * bev) / 2);
    const m = new T.Mesh(g, mat); m.position.z = z || 0; lbody.add(m); return m;
  };
  // main body (a flat chrome bar, kept shallow so it clears the work) and the slimmer nose in front of it
  slab([[-.40, -.17], [-2.38, -.17], [-2.56, -.17, -2.56, -.02], [-2.56, .06], [-2.56, .21, -2.38, .21], [-.40, .21]], .56, chrome);
  slab([[.08, -.15], [-.14, -.16], [-.40, -.17], [-.415, -.17], [-.415, .21], [-.40, .21], [-.14, .17], [.08, .15], [.19, .13, .19, 0], [.19, -.13, .08, -.15]], .42, chrome);
  slab([[-.402, -.165], [-.418, -.165], [-.418, .205], [-.402, .205]], .57, dark, 0, 0);   // the joint between nose and body
  // dovetail rails: along both sides, and across the tail
  [.305, -.305].forEach(z => slab([[-.56, .03], [-2.30, .03], [-2.27, .135], [-.59, .135]], .05, chrome2, z, .008));
  slab([[-2.55, -.06], [-2.68, -.085], [-2.68, .125], [-2.55, .10]], .30, chrome2, 0, .012);
  // the fork: a dark slot in the nose, down its side and its front, with the pivot hub showing in it
  const face = .212;
  slab([[.12, -.095], [-.25, -.095], [-.30, -.095, -.30, 0], [-.30, .095, -.25, .095], [.12, .095], [.165, .08, .165, 0], [.165, -.08, .12, -.095]], .012, black, face, 0);
  const mouth = new T.Mesh(new T.BoxGeometry(.014, .24, .17), black); mouth.position.set(.188, -.015, 0); lbody.add(mouth);
  const disc = (r, h, mat, x, y, z, parent) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 40), mat); m.rotation.x = Math.PI / 2; m.position.set(x, y, z); (parent || lbody).add(m); return m; };
  const screw = (x, y, r, cross, ang) => {
    const face = x < -.4 ? .282 : .212;
    disc(r * 1.28, .012, dark, x, y, face + .006); disc(r, .028, chrome2, x, y, face + .014);
    for (let i = 0; i < (cross ? 2 : 1); i++){ const s = new T.Mesh(new T.BoxGeometry(r * 1.55, r * .27, .012), black); s.position.set(x, y, face + .032); s.rotation.z = ang + i * Math.PI / 2; lbody.add(s); }
  };
  screw(-.66, -.075, .062, true, .5); screw(-1.45, -.075, .05, false, 1.1); screw(-2.3, -.075, .055, true, .2);

  // the stylus: pivot hub with its slotted screw, a collar, the tapered shank and the ball
  const stylus = new T.Group(); leverG.add(stylus);                    // local +x points from the pivot to the ball
  const along = (r0, r1, x0, x1, mat) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r0, x1 - x0, 28), mat); m.rotation.z = -Math.PI / 2; m.position.x = (x0 + x1) / 2; stylus.add(m); return m; };
  disc(.135, .09, chrome2, 0, 0, .215, stylus); disc(.092, .05, bright, 0, 0, .275, stylus);
  const slot = new T.Mesh(new T.BoxGeometry(.15, .028, .012), black); slot.position.set(0, 0, .303); slot.rotation.z = .9; stylus.add(slot);
  along(.075, .075, .08, .30, chrome2); for (let i = 0; i < 4; i++) along(.083, .083, .30 + i * .034, .318 + i * .034, bright); along(.06, .06, .29, .44, chrome);
  along(.058, .03, .44, STY - .03, bright);
  const lball = new T.Mesh(new T.SphereGeometry(.075, 32, 24), steel(0xe9edf3, 1, .08)); lball.position.x = STY; stylus.add(lball);

  // the dial head on top of the body, facing up (local +z is world up; 12 o'clock on the face points away from the default camera)
  const DR = .78, head = new T.Group(); head.position.set(-1.38, .49, 0); head.rotation.x = -Math.PI / 2; leverG.add(head);
  disc(DR * .86, .30, chrome, 0, 0, -.12, head);                                    // case behind the bezel
  disc(.30, .10, chrome2, 0, 0, -.30, head);
  const lFaceG = new T.Group(); head.add(lFaceG);                                    // the bezel carries the face round
  const knurl = (() => {
    const s = new T.Shape(), n = 110; for (let i = 0; i <= n * 4; i++){ const a = i / (n * 4) * TAU, r = (i % 4 < 2) ? DR : DR - .028; if (!i) s.moveTo(Math.cos(a) * r, Math.sin(a) * r); else s.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    const h = new T.Path(); h.absarc(0, 0, DR * .835, 0, TAU, true); s.holes.push(h);
    return new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelThickness: .014, bevelSize: .008, bevelOffset: -.008, bevelSegments: 2, curveSegments: 90 });
  })();
  const ring = new T.Mesh(knurl, black); ring.position.z = -.05; lFaceG.add(ring);
  const lip = new T.Mesh(new T.TorusGeometry(DR * .85, .034, 16, 140), steel(0x15171a, .6, .25)); lip.position.z = .175; lFaceG.add(lip);
  const lCv = document.createElement('canvas'); lCv.width = lCv.height = 1024; const lTex = new T.CanvasTexture(lCv); lTex.anisotropy = 8; lTex.encoding = T.sRGBEncoding;
  const lDial = new T.Mesh(new T.CircleGeometry(DR * .84, 120), new T.MeshBasicMaterial({ map: lTex, color: 0xe9e9e6, toneMapped: false })); lDial.position.z = .09; lFaceG.add(lDial);
  const lNeedle = new T.Group(); lNeedle.position.z = .125; head.add(lNeedle);
  const nsh = new T.Shape(); nsh.moveTo(-.028, -.15); nsh.lineTo(.028, -.15); nsh.lineTo(.02, 0); nsh.lineTo(.005, DR * .76); nsh.lineTo(-.005, DR * .76); nsh.lineTo(-.02, 0); nsh.closePath();
  lNeedle.add(new T.Mesh(new T.ShapeGeometry(nsh), new T.MeshBasicMaterial({ color: 0x0b0b0c, toneMapped: false })));
  disc(.082, .035, chrome2, 0, 0, .135, head); disc(.034, .03, bright, 0, 0, .165, head);
  const lGlass = new T.Mesh(new T.CircleGeometry(DR * .835, 90), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .05, metalness: 0, roughness: .04, depthWrite: false })); lGlass.position.z = .18; head.add(lGlass);

  function drawLeverFace(){
    const g = lCv.getContext('2d'), c = 512, fine = S.grad === .0001, marks = fine ? 80 : 60, perMajor = 10; g.clearRect(0, 0, 1024, 1024);
    g.fillStyle = '#fbfbf8'; g.beginPath(); g.arc(c, c, 512, 0, TAU); g.fill(); g.fillStyle = g.strokeStyle = '#0c0c0e'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < marks; i++){
      const a = i / marks * TAU - Math.PI / 2, major = i % perMajor === 0, mid = i % 5 === 0, l = major ? 92 : mid ? 78 : 54; g.lineWidth = major ? 10 : mid ? 7 : 4.5;
      g.beginPath(); g.moveTo(c + Math.cos(a) * 480, c + Math.sin(a) * 480); g.lineTo(c + Math.cos(a) * (480 - l), c + Math.sin(a) * (480 - l)); g.stroke();
      if (major){ const k = Math.min(i, marks - i), n = fine ? k : k / 2; g.font = '600 92px Inter,sans-serif'; g.fillText(String(n), c + Math.cos(a) * 308, c + Math.sin(a) * 308); }   // .0005: 0 5 10 15; .0001: 0 10 20 30 40
    }
    g.font = '600 54px Inter,sans-serif'; g.fillText(fine ? '0.0001in' : '0.0005in', c, 668);
    g.lineWidth = 6; g.beginPath(); g.moveTo(c, 706); g.lineTo(c, 750); g.stroke();   // the graduation mark: two arrows closing on a line
    [-1, 1].forEach(d => { g.beginPath(); g.moveTo(c + d * 8, 728); g.lineTo(c + d * 40, 712); g.lineTo(c + d * 40, 744); g.closePath(); g.fill(); g.fillRect(Math.min(c + d * 40, c + d * 68), 725, 28, 6); });
    lTex.needsUpdate = true;
  }

  // the work: a block that slides, or a shaft that turns (it also slides, so the plunger can be put at different places along it)
  const blockTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8f9bb0'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = 'rgba(20,25,35,.55)'; g.lineWidth = 3; for (let i = 0; i <= 9; i++){ g.beginPath(); g.moveTo(i * 113.7 + 3, 0); g.lineTo(i * 113.7 + 3, 256); g.stroke(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const shaftTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#9aa6bb'; g.fillRect(0, 0, 256, 1024); g.fillStyle = '#e8edf6'; g.fillRect(0, 0, 18, 1024); g.strokeStyle = 'rgba(20,25,35,.5)'; g.lineWidth = 3; for (let i = 0; i < 12; i++){ g.beginPath(); g.moveTo(0, i * 85 + 4); g.lineTo(256, i * 85 + 4); g.stroke(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const block = new T.Mesh(new T.BoxGeometry(4.6, .8, 1.4), new T.MeshStandardMaterial({ map: blockTex, metalness: .75, roughness: .35 })); block.position.y = -.4; scene.add(block);
  const sg = new T.CylinderGeometry(.8, .8, 4.6, 96); sg.rotateZ(Math.PI / 2);
  const shaft = new T.Mesh(sg, new T.MeshStandardMaterial({ map: shaftTex, metalness: .8, roughness: .3 })); shaft.position.y = -.8; scene.add(shaft);
  let workShown = null;
  function showWork(anim){
    const want = W().type === 'surface' ? block : shaft;
    if (workShown === want && anim) return;                          // the same kind of piece: nothing to rebuild
    const old = workShown; workShown = want;
    if (!anim || !old){ block.visible = want === block; shaft.visible = want === shaft; return; }
    want.visible = true;
    Dissolve.out(old, { cells: 30, ms: 520, frame: () => {}, done: () => { if (workShown !== old) old.visible = false; } });
    Dissolve.in(want, { cells: 30, ms: 520, frame: () => {} });
  }
  shaftTex.wrapS = shaftTex.wrapT = T.RepeatWrapping;
  /* ---------- the stand: a magnetic base on the floor, a post, and an arm with a clamp that holds the indicator (so it is not held by hand) ---------- */
  const stand = new T.Group(); scene.add(stand);
  const SX = -4.7, FLOOR = -1.7, stMat = steel(0x20252e, .65, .4), stChrome = steel(0xc9ced8, .95, .25);
  const sBase = new T.Mesh(new T.BoxGeometry(2.1, .5, 1.5), stMat); sBase.position.set(SX, FLOOR + .25, 0); stand.add(sBase);
  const sMag = new T.Mesh(new T.BoxGeometry(.55, .16, .28), stChrome); sMag.position.set(SX + .6, FLOOR + .58, .5); stand.add(sMag);
  const sPost = new T.Mesh(new T.CylinderGeometry(.14, .14, 4.7, 32), stChrome); sPost.position.set(SX, FLOOR + .5 + 2.35, 0); stand.add(sPost);
  const sClampP = new T.Mesh(new T.BoxGeometry(.52, .46, .52), stMat); stand.add(sClampP);
  const sKnobP = new T.Mesh(new T.CylinderGeometry(.11, .11, .22, 24), stChrome); sKnobP.rotation.x = Math.PI / 2; stand.add(sKnobP);
  const armG = new T.CylinderGeometry(.085, .085, 1, 24); armG.rotateZ(Math.PI / 2);
  const sArm = new T.Mesh(armG, stChrome); stand.add(sArm);
  const sClampI = new T.Mesh(new T.BoxGeometry(.52, .46, .6), stMat); stand.add(sClampI);
  const sKnobI = new T.Mesh(new T.CylinderGeometry(.11, .11, .22, 24), stChrome); sKnobI.rotation.x = Math.PI / 2; stand.add(sKnobI);
  function placeStand(lever, yA, xi){   // yA: height of the arm; xi: where the clamp grips the indicator (the stem, or the end of the lever body)
    sClampP.position.set(SX, yA, 0); sKnobP.position.set(SX, yA, .37);
    const x0 = SX + .26, x1 = xi - .26; sArm.scale.x = Math.max(.1, x1 - x0); sArm.position.set((x0 + x1) / 2, yA, 0);
    sClampI.position.set(xi, yA, 0); sKnobI.position.set(xi, yA, .41);
  }
  const ground = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshBasicMaterial({ color: 0x04060a, toneMapped: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1.7; scene.add(ground);

  function drawFace(){
    drawLeverFace();
    const g = faceCv.getContext('2d'), c = 512; g.clearRect(0, 0, 1024, 1024); g.fillStyle = '#f4f3ee'; g.beginPath(); g.arc(c, c, 512, 0, TAU); g.fill();
    g.fillStyle = '#111'; g.strokeStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 100; i++){ const a = i / 100 * TAU - Math.PI / 2, l = i % 10 === 0 ? 62 : i % 5 === 0 ? 44 : 28; g.lineWidth = i % 10 === 0 ? 6 : 3; g.beginPath(); g.moveTo(c + Math.cos(a) * 470, c + Math.sin(a) * 470); g.lineTo(c + Math.cos(a) * (470 - l), c + Math.sin(a) * (470 - l)); g.stroke(); if (i % 10 === 0){ g.font = '700 54px Inter,sans-serif'; g.fillText(String(i), c + Math.cos(a) * 370, c + Math.sin(a) * 370); } }
    faceTex.needsUpdate = true;
    // the fixed center plate: lettering in its lower half, nothing else there
    const q = plateCv.getContext('2d'), at = y => c - y / PL * c; q.clearRect(0, 0, 1024, 1024); q.fillStyle = '#f4f3ee'; q.beginPath(); q.arc(c, c, c, 0, TAU); q.fill();
    q.strokeStyle = '#b9b8b0'; q.lineWidth = 5; q.beginPath(); q.arc(c, c, c - 4, 0, TAU); q.stroke();
    q.fillStyle = '#111'; q.textAlign = 'center'; q.textBaseline = 'middle';
    q.font = '700 82px Inter,sans-serif'; q.fillText('DIAL INDICATOR', c, at(-.19)); q.font = '700 96px Inter,sans-serif'; q.fillText(S.grad === .0001 ? '.0001″' : '.0005″', c, at(-.32)); q.font = '500 56px Inter,sans-serif'; q.fillText('one turn = ' + perRev().toFixed(3) + '″', c, at(-.45));
    plateTex.needsUpdate = true;
    const k = cntCv.getContext('2d'); k.clearRect(0, 0, 256, 256); k.fillStyle = '#f4f3ee'; k.beginPath(); k.arc(128, 128, 128, 0, TAU); k.fill(); k.fillStyle = '#111'; k.strokeStyle = '#111'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 34px Inter,sans-serif';
    for (let i = 0; i < 5; i++){ const a = i / 5 * TAU - Math.PI / 2; k.lineWidth = 4; k.beginPath(); k.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); k.lineTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); k.stroke(); k.fillText(String(i), 128 + Math.cos(a) * 68, 128 + Math.sin(a) * 68); }
    k.strokeStyle = '#6d6c66'; k.lineWidth = 4; k.beginPath(); k.arc(128, 128, 124, 0, TAU); k.stroke();
    cntTex.needsUpdate = true;
  }

  /* ---------- runout mode: the marks the needle has reached are colored on the dial ----------
     The lowest and highest travel are kept as plunger travel (not as a dial reading), so turning the bezel moves the numbers under the band and a swing past half a
     turn still adds up. On the face a travel p sits (p - zeroP) / perRev turns clockwise from the 0 mark, for both dial types. */
  const mkBand = (r, parent, z) => { const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const tex = new T.CanvasTexture(cv); tex.anisotropy = 8; tex.encoding = T.sRGBEncoding; const mesh = new T.Mesh(new T.CircleGeometry(r, 120), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })); mesh.position.z = z; mesh.visible = false; parent.add(mesh); return { cv, tex, mesh, key: '' }; };
  const pBand = mkBand(1.0, faceG, .004), lBand = mkBand(DR * .84, lFaceG, .095);
  function runInfo(){
    if (S.pLo == null) return null;
    const per = perRev(), N = Math.round(per / S.grad), a0 = (S.pLo - zeroP()) / per, a1 = (S.pHi - zeroP()) / per;
    const crossed = Math.max(0, Math.floor(a1 * N + 1e-6) - Math.ceil(a0 * N - 1e-6) + 1);   // graduation lines the needle reached
    return { a0, a1, N, tir: S.pHi - S.pLo, turns: a1 - a0, crossed, lit: Math.min(crossed, N) };
  }
  const clearRun = () => { gbins.fill(null); gDrawn = ''; S.pLo = S.pHi = null; S.runDeg = 0; S.runLost = false; S.lastX = S.x; S.lastAng = S.ang; };
  // called every tick: walks the way from the last position to this one in small steps, so no peak is missed between two frames
  function runTrack(dAng){
    if (!S.run || digging()) return;
    const dx = S.x - S.lastX, n = Math.min(4000, Math.max(1, Math.ceil(Math.max(Math.abs(dx) / .004, Math.abs(dAng) / .5))));
    let any = false;
    for (let i = 1; i <= n; i++){
      const u = i / n, h = dev(S.lastX + dx * u, S.ang - dAng * (1 - u)) + S.pre; if (h <= 0){ if (S.pLo != null) S.runLost = true; continue; }
      const v = lim(h, 0, pmax()); if (S.pLo == null || v < S.pLo) S.pLo = v; if (S.pHi == null || v > S.pHi) S.pHi = v; any = true;
    }
    if (any && W().type === 'cyl') S.runDeg += Math.abs(dAng);
  }
  function drawBand(){
    const lever = S.type === 'lever', b = lever ? lBand : pBand, R = runInfo();
    pBand.mesh.visible = lBand.mesh.visible = false; if (!S.run || !R) return; b.mesh.visible = true;
    const key = [S.type, S.grad, R.a0.toFixed(5), R.a1.toFixed(5)].join(); if (b.key === key) return; b.key = key;
    const g = b.cv.getContext('2d'), c = 512, rOut = lever ? 490 : 505, rIn = lever ? 380 : 400, tOut = lever ? 480 : 470, ang = a => a * TAU - Math.PI / 2;
    g.clearRect(0, 0, 1024, 1024); g.fillStyle = 'rgba(255,148,0,.45)';
    const full = Math.floor(R.turns + 1e-9);
    for (let k = 0; k < Math.min(full, 3); k++){ g.beginPath(); g.arc(c, c, rOut, 0, TAU); g.arc(c, c, rIn, 0, TAU); g.fill('evenodd'); }   // every whole turn lays on more color
    if (R.turns - full > 1e-6){ const s = R.a0 + full; g.beginPath(); g.arc(c, c, rOut, ang(s), ang(R.a1)); g.arc(c, c, rIn, ang(R.a1), ang(s), true); g.closePath(); g.fill(); }
    const line = (a, from, to, w, col) => { const q = ang(a); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(c + Math.cos(q) * from, c + Math.sin(q) * from); g.lineTo(c + Math.cos(q) * to, c + Math.sin(q) * to); g.stroke(); };
    for (let i = 0; i < R.N; i++){
      const f = i / R.N; if (f + Math.ceil(R.a0 - f - 1e-6) > R.a1 + 1e-6) continue;
      const major = i % 10 === 0, mid = i % 5 === 0, len = lever ? (major ? 92 : mid ? 78 : 54) : (major ? 62 : mid ? 44 : 28), w = lever ? (major ? 10 : mid ? 7 : 4.5) : (major ? 6 : 3);
      line(f, tOut, tOut - len, w + 4, '#c01f05');
    }
    line(R.a0, rIn - 22, rOut + 6, 11, '#1546d6'); line(R.a1, rIn - 22, rOut + 6, 11, '#0b7a35');
    b.tex.needsUpdate = true;
  }

  /* ---------- the indication graph: how high or low the surface reads, along the work or round the shaft ----------
     Every place the tip has been is kept as plunger travel, so zeroing the bezel slides the whole trace without losing it. A new height (or, on a shaft, a new
     place along it) starts a fresh trace, because the old one no longer compares. */
  const GB = 240, gbins = new Array(GB).fill(null); let gKey = '', gDrawn = '', gRef = null, gBz = null;
  // The 0 mark comes round once a turn. The 0 that counts is the one on the turn where it was set (or where this trace began), so a long travel still adds up.
  const zeroAt = () => { const z = zeroP(), per = perRev(); return gRef == null ? z : z + per * Math.round((gRef - z) / per); };
  const gIndex = (x, ang) => W().type === 'cyl' ? Math.round((((ang % 360) + 360) % 360) / 360 * GB) % GB : Math.round(lim((x + RANGE) / (2 * RANGE), 0, 1) * (GB - 1));
  function graphTrack(dAng){
    const cyl = W().type === 'cyl', key = [S.type, S.grad, S.work, S.pre.toFixed(6), cyl ? S.x.toFixed(4) : ''].join();
    if (key !== gKey){ gKey = key; gbins.fill(null); gDrawn = ''; gRef = null; S.lastX = S.x; S.lastAng = S.ang; dAng = 0; }
    if (digging() || tapping()) return;
    if (touching() && (gRef == null || S.bz !== gBz)){ gRef = p(); gBz = S.bz; }
    const dx = cyl ? 0 : S.x - S.lastX, da = cyl ? dAng : 0, n = Math.min(2000, Math.max(1, Math.ceil(Math.max(Math.abs(dx) / (RANGE / GB), Math.abs(da) / (180 / GB)))));
    for (let i = 1; i <= n; i++){
      const u = i / n, k = gIndex(cyl ? S.x : S.x - dx * (1 - u), S.ang - da * (1 - u));
      const h = dev(cyl ? S.x : -RANGE + 2 * RANGE * k / (GB - 1), cyl ? k * 360 / GB : S.ang) + S.pre;   // the height at the middle of this slot of the graph
      gbins[k] = h > 0 ? lim(h, 0, pmax()) : null;
      if (gbins[k] != null && n > 1){ const v = wrap(gbins[k] - zeroP()); S.hi = S.hi == null ? v : Math.max(S.hi, v); S.lo = S.lo == null ? v : Math.min(S.lo, v); }   // (a quick drag passes over these too)
    }
  }
  const gcv = $('gr'), gg = gcv.getContext('2d');
  function drawGraph(){
    const cw = gcv.clientWidth, ch = gcv.clientHeight; if (!cw || !ch) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cyl = W().type === 'cyl', on = touching() && !digging(), z = zeroAt(), now = on ? p() - z : null, here = gIndex(S.x, S.ang);
    let sum = 0, cnt = 0, big = 0; for (let i = 0; i < GB; i++){ if (gbins[i] == null) continue; const v = gbins[i] - z; sum += gbins[i]; cnt++; big = Math.max(big, Math.abs(v)); }
    findMarks(z, cnt);
    const sig = [cw, ch, dpr, S.mm, cyl, here, cnt, marks ? marks.hi.k + ':' + marks.lo.k : '', sum.toFixed(7), z.toFixed(7), now == null ? '-' : now.toFixed(7)].join(); if (sig === gDrawn) return; gDrawn = sig;
    if (gcv.width !== Math.round(cw * dpr) || gcv.height !== Math.round(ch * dpr)){ gcv.width = Math.round(cw * dpr); gcv.height = Math.round(ch * dpr); }
    const g = gg; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.textBaseline = 'middle';
    // the scale: zero across the middle, room for at least five marks each way
    const need = Math.max(big, now == null ? 0 : Math.abs(now), S.grad * 5) * 1.12, mag = Math.pow(10, Math.floor(Math.log10(need))), top = [1, 2, 3, 5, 10].map(m => m * mag).find(m => m >= need - 1e-12);
    const L = 54, R = cw - 10, T0 = 44, B = ch - 20, mid = (T0 + B) / 2, Y = v => mid - lim(v / top, -1, 1) * (B - T0) / 2, X = i => L + (R - L) * i / (cyl ? GB : GB - 1);
    const HI = '#49d17d', LO = '#6a9bff', MU = '#8b94a8';
    g.font = '700 10px Inter,sans-serif'; g.fillStyle = MU; g.textAlign = 'left'; g.fillText('INDICATION GRAPH', 10, 13);
    // the headline: how high or low it is right now
    const word = now == null ? 'Not touching' : Math.abs(now) < S.grad * .5 ? 'On zero' : (now > 0 ? '▲ High ' : '▼ Low ') + unit(Math.abs(now)) + (S.mm ? ' mm' : ' in');
    g.font = '700 15px Inter,sans-serif'; g.fillStyle = now == null ? MU : Math.abs(now) < S.grad * .5 ? '#ffffff' : now > 0 ? HI : LO; g.fillText(word, 10, 30);
    g.fillStyle = '#121826'; g.fillRect(L, T0, R - L, B - T0);
    g.lineWidth = 1; g.font = '600 10px Inter,sans-serif'; g.textAlign = 'right';
    [[top, HI, '+'], [0, '#ffffff', ''], [-top, LO, '−']].forEach(([v, col, s]) => { g.strokeStyle = v ? '#26304a' : '#8b94a8'; g.beginPath(); g.moveTo(L, Math.round(Y(v)) + .5); g.lineTo(R, Math.round(Y(v)) + .5); g.stroke(); g.fillStyle = col; g.fillText(v ? s + unit(Math.abs(v)) : '0', L - 5, lim(Y(v), T0 + 5, B - 5)); });
    // the trace: green above zero, blue below
    for (let i = 0; i < GB; i++){ if (gbins[i] == null) continue; const v = gbins[i] - z, w = Math.max(1, (R - L) / GB + .6), y = Y(v); g.fillStyle = v >= 0 ? 'rgba(73,209,125,.38)' : 'rgba(106,155,255,.38)'; g.fillRect(X(i) - w / 2, Math.min(y, mid), w, Math.abs(y - mid)); g.fillStyle = v >= 0 ? HI : LO; g.fillRect(X(i) - w / 2, y - 1.5, w, 3); }
    // where the tip is now
    const px = X(here); g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(px, T0); g.lineTo(px, B); g.stroke(); g.setLineDash([]);
    if (now != null){ g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px, Y(now), 4, 0, TAU); g.fill(); g.fillStyle = Math.abs(now) < S.grad * .5 ? '#ffffff' : now > 0 ? HI : LO; g.beginPath(); g.arc(px, Y(now), 2.4, 0, TAU); g.fill(); }
    if (marks){
      [[marks.hi, HI, 'H'], [marks.lo, LO, 'L']].forEach(([m, col, ch1]) => { const x = lim(X(m.k), L + 8, R - 8), y = Y(m.v), ly = ch1 === 'H' ? Math.max(T0 + 8, y - 14) : Math.min(B - 8, y + 14);
        g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(X(m.k), y, 4.5, 0, TAU); g.stroke();
        g.fillStyle = col; g.beginPath(); g.arc(x, ly, 7, 0, TAU); g.fill(); g.fillStyle = '#06101c'; g.font = '800 9px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(ch1, x, ly + .5); });
      g.font = '700 10px Inter,sans-serif'; g.textAlign = 'right'; g.fillStyle = LO; const lt = 'L ' + sgn(marks.lo.v); g.fillText(lt, cw - 10, 13); g.fillStyle = HI; g.fillText('H ' + sgn(marks.hi.v), cw - 18 - g.measureText(lt).width, 13);
    }
    g.fillStyle = MU; g.font = '500 10px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(cyl ? '0°' : 'left end', L, ch - 9); g.textAlign = 'center'; g.fillText(cyl ? 'around the shaft' : 'along the work', (L + R) / 2, ch - 9); g.textAlign = 'right'; g.fillText(cyl ? '360°' : 'right end', R, ch - 9);
  }

  /* ---------- where the high and low spots are on the part: a colored line on the work and a tag pointing at it ---------- */
  let marks = null;
  function findMarks(z, cnt){
    let a = -1, b = -1; for (let i = 0; i < GB; i++){ const v = gbins[i]; if (v == null) continue; if (a < 0 || v > gbins[a]) a = i; if (b < 0 || v < gbins[b]) b = i; }
    marks = cnt >= 6 && gbins[a] - gbins[b] >= S.grad * .5 ? { hi: { k: a, v: gbins[a] - z }, lo: { k: b, v: gbins[b] - z } } : null;   // (flatter than half a mark: no spot worth naming)
  }
  const markMat = c => new T.MeshBasicMaterial({ color: c, toneMapped: false });
  const stage = $('stage'), svgNS = 'http://www.w3.org/2000/svg';
  const lines = document.createElementNS(svgNS, 'svg'); lines.id = 'mkLines'; stage.appendChild(lines);
  const spots = [['hi', 0x49d17d, '▲ High spot'], ['lo', 0x6a9bff, '▼ Low spot']].map(([key, color, title]) => {
    const flat = new T.Group();                                    // on a block: a line across the top and down the front
    const top = new T.Mesh(new T.BoxGeometry(.04, .006, 1.404), markMat(color)); top.position.y = .403; const front = new T.Mesh(new T.BoxGeometry(.04, .806, .006), markMat(color)); front.position.z = .703; flat.add(top, front); block.add(flat);
    const round = new T.Group();                                   // on a shaft: a short line along it, at the angle that comes under the tip
    const bar = new T.Mesh(new T.BoxGeometry(.5, .014, .05), markMat(color)); bar.position.y = .803; round.add(bar); shaft.add(round);
    const tag = document.createElement('div'); tag.className = 'mk ' + key; tag.innerHTML = '<b></b><span></span>'; stage.appendChild(tag);
    const line = document.createElementNS(svgNS, 'line'); line.setAttribute('class', key); lines.appendChild(line);
    return { key, title, flat, round, tag, line, b: tag.firstChild, s: tag.lastChild };
  });
  const v3 = new T.Vector3();
  function placeMarks(){
    const cyl = W().type === 'cyl', w = stage.clientWidth, h = stage.clientHeight, on = !!marks && w > 0;
    lines.style.display = on ? '' : 'none';
    const at = spots.map(sp => {
      sp.flat.visible = on && !cyl; sp.round.visible = on && cyl; sp.tag.hidden = !on; if (!on) return null;
      const m = marks[sp.key], ang = m.k / GB * 360, x = -RANGE + 2 * RANGE * m.k / (GB - 1);
      let behind = false;
      if (cyl){ sp.round.rotation.x = -ang * D2R; sp.round.position.x = S.x; shaft.updateMatrixWorld(true); v3.set(0, .81, 0); sp.round.localToWorld(v3); behind = (v3.y + .8) * (camera.position.y - v3.y) + v3.z * (camera.position.z - v3.z) < 0; }
      else { sp.flat.position.x = x; block.updateMatrixWorld(true); v3.set(0, -.4, .71); sp.flat.localToWorld(v3); }
      v3.project(camera);
      sp.line.setAttribute('stroke-dasharray', behind ? '4 4' : 'none');
      const title = sp.title + ' ' + sgn(m.v) + (S.mm ? ' mm' : ' in'), where = cyl ? 'at ' + Math.round(ang) + '° round' + (behind ? ', out of sight' : '') : (x + 2.3).toFixed(2) + ' in from the left end';
      if (sp.b.textContent !== title) sp.b.textContent = title; if (sp.s.textContent !== where) sp.s.textContent = where;
      sp.tag.classList.toggle('behind', behind);
      return { sp, x: (v3.x + 1) / 2 * w, y: (1 - v3.y) / 2 * h, tw: sp.tag.offsetWidth, th: sp.tag.offsetHeight };
    });
    if (!on) return;
    lines.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    // the tags sit under a block, or either side of a shaft, and are pushed apart so they never cover each other
    let a = at[0], b = at[1];
    if (cyl){
      // either side of the tip, clear of the shaft: above it for the plunger, below it for the lever indicator (which sits above)
      const low = S.type === 'lever'; v3.set(shaft.position.x + S.x, low ? -1.6 : 0, low ? .4 : 0).project(camera); const edge = (1 - v3.y) / 2 * h;
      v3.set(shaft.position.x + S.x, 0, 0).project(camera); const cx = (v3.x + 1) / 2 * w;
      a.tx = cx - 80 - a.tw / 2; b.tx = cx + 80 + b.tw / 2; a.ty = b.ty = low ? edge + 22 : edge - a.th - 22; }
    else { a.tx = a.x; b.tx = b.x; const gap = (a.tw + b.tw) / 2 + 10; if (Math.abs(a.tx - b.tx) < gap){ const mid = (a.tx + b.tx) / 2, s = a.x <= b.x ? -1 : 1; a.tx = mid + s * gap / 2; b.tx = mid - s * gap / 2; } a.ty = b.ty = Math.max(a.y, b.y) + 26; }
    // (kept inside the picture, still apart)
    const lf = a.tx <= b.tx ? a : b, rt = lf === a ? b : a;
    lf.tx = Math.max(lf.tx, lf.tw / 2 + 6); rt.tx = Math.max(rt.tx, lf.tx + (lf.tw + rt.tw) / 2 + 10); rt.tx = Math.min(rt.tx, w - rt.tw / 2 - 6); lf.tx = Math.min(lf.tx, rt.tx - (lf.tw + rt.tw) / 2 - 10);
    at.forEach(q => {
      const ty = lim(q.ty, 44, h - q.th - 4), left = Math.round(q.tx - q.tw / 2);
      q.sp.tag.style.transform = 'translate(' + left + 'px,' + Math.round(ty) + 'px)';
      const below = ty > q.y, ex = lim(q.x, left + 8, left + q.tw - 8), ey = below ? ty : ty + q.th;
      q.sp.line.setAttribute('x1', q.x.toFixed(1)); q.sp.line.setAttribute('y1', q.y.toFixed(1)); q.sp.line.setAttribute('x2', ex.toFixed(1)); q.sp.line.setAttribute('y2', ey.toFixed(1));
    });
  }

  /* ---------- keeping the picture in step with the state ---------- */
  function sync(){
    const w = W(), pp = p(), tipFree = -S.pre;                                  // the plunger's free tip position, with the work's top at 0
    const lever = S.type === 'lever', tipPoint = tipFree + pp, tipY = tipPoint + .075;   // the ball rests on the work: its center a ball radius above
    ind.visible = !lever; leverG.visible = lever;
    if (!lever){
      ind.position.set(0, tipFree + .08 + 1.3 + 1.2, 0); const bodyY = ind.position.y;
      ball.position.set(0, tipY + .005 - bodyY, 0); const stemLen = Math.max(.3, -1.2 - (ball.position.y + .05)); stem.scale.set(1, stemLen, 1); stem.position.y = ball.position.y + .05 + stemLen / 2;
      sleeve.position.y = -1.2 - .25 + .02;
    } else {
      // the stylus swings about the pivot in the nose; the body stays put while the ball follows the work
      const sa = S.sty * D2R, px = -STY * Math.cos(sa), py = tipFree + .075 + STY * Math.sin(sa);
      leverG.position.set(px, py, 0); stylus.rotation.z = Math.atan2(tipY - py, -px);
    }
    placeStand(lever, lever ? leverG.position.y + .02 : ind.position.y - 1.43, lever ? leverG.position.x - 2.56 + .1 : 0);
    if (sync.t !== S.type){ sync.t = S.type; if (lever){ controls.target.set(-1.35, .2, 0); camera.position.set(-.9, 5.5, 4.15); } else { controls.target.set(0, 1.1, 0); camera.position.set(0, 1.5, 11.5); } }   // the camera follows when the type changes
    lFaceG.rotation.z = -(S.bz - 180) * D2R; lNeedle.rotation.z = -(pp / perRev() - .5) * TAU;   // (the lever's needle rests at the bottom: zeroed at half a turn of preload, the numbers stand upright)
    faceG.rotation.z = -S.bz * D2R;
    needle.rotation.z = -(pp / perRev()) * TAU; cNeedle.rotation.z = -(pp / perRev() / 5) * TAU;
    if (workShown === null) showWork(false);
    block.position.x = -S.x; shaft.position.x = -S.x; shaft.rotation.x = S.ang * D2R;
    drawBand();
  }
  let last = performance.now(), uiT = 0;
  // the motion and the peak tracking run on a timer, the drawing on animation frames (a hidden page still turns the shaft)
  /* ---------- auto sweep: the machine runs the whole pass at a steady speed (a surface check along the block, or a runout check of one full turn of the shaft) ----------
     It lifts the tip, puts the work where the pass begins (a lever indicator only drags one way, so it starts at the far end), lowers the tip to a good preload so the
     needle stays on the dial, then moves or turns the work and reports the high, low and swing. Touching any control of the work, or the button again, stops it. */
  const SWEEP_SPEED = .8, SWEEP_RPM = 20;
  function sweepRange(){ const w = W(); let mn = 1e9, mx = -1e9; if (w.type === 'surface'){ for (let x = -RANGE; x <= RANGE; x += .01){ const v = dev(x, 0); mn = Math.min(mn, v); mx = Math.max(mx, v); } } else for (let a = 0; a < 360; a += 2){ const v = dev(S.x, a); mn = Math.min(mn, v); mx = Math.max(mx, v); } return [mn, mx]; }
  function startSweep(){
    const w = W(), cyl = w.type === 'cyl', r = sweepRange(), lever = S.type === 'lever';
    S.spin = false; if (lever) S.dir = 1;
    S.sweepMsg = '';
    S.sweep = { type: S.type, work: S.work, stage: 'lift', cyl, lift: -.02, pre: pmax() * .45 - (r[0] + r[1]) / 2, x0: lever ? RANGE : -RANGE, xDir: lever ? -1 : 1, acc: 0, a0: S.ang, rpm0: S.rpm };
  }
  function stopSweep(msg){ const s = S.sweep; if (!s) return; S.sweep = null; S.spin = false; S.rpm = s.rpm0; S.sweepMsg = msg || ''; }
  function sweepStep(dt){
    const s = S.sweep; if (s.type !== S.type || s.work !== S.work){ stopSweep(''); return; }
    const ease = (c, to, k) => c + (to - c) * Math.min(1, dt * k);
    if (s.stage === 'lift'){ S.pre = ease(S.pre, s.lift, 9); if (Math.abs(S.pre - s.lift) < .0004){ S.pre = s.lift; if (!s.cyl){ S.x = S.lastX = s.x0; } s.stage = 'lower'; } }
    else if (s.stage === 'lower'){ S.pre = ease(S.pre, s.pre, 7); if (Math.abs(S.pre - s.pre) < .00005){ S.pre = s.pre; S.hi = S.lo = null; clearRun(); S.run = true; s.stage = 'run'; s.a0 = S.ang; s.acc = 0; if (s.cyl){ S.rpm = SWEEP_RPM; S.spin = true; } } }
    else if (s.stage === 'run' && !s.cyl){ S.x += s.xDir * SWEEP_SPEED * dt; if (S.x * s.xDir >= RANGE){ S.x = s.xDir * RANGE; finishSweep(); } }
  }
  function finishSweep(){
    const s = S.sweep; if (!s) return; const cyl = s.cyl, hi = S.hi, lo = S.lo; stopSweep('');
    S.sweepMsg = hi == null ? 'The tip never touched the work.' : 'Done. High ' + sgn(hi) + ', low ' + sgn(lo) + ', ' + (cyl ? 'total runout (TIR) ' : 'swing ') + unit(hi - lo) + (S.mm ? ' mm.' : ' in.') + (cyl ? ' That is one spot on the shaft: slide along it and sweep again to check other places.' : '');
  }
  function tick(dt){
    const now = performance.now();
    if (S.sweep) sweepStep(dt);
    let dAng = S.ang - S.lastAng;
    if (S.spin && W().type === 'cyl'){ dAng = S.dir * S.rpm * 6 * dt; S.ang = ((S.ang + dAng) % 360 + 360) % 360; if (S.type === 'lever' && S.dir !== 1) S.digUntil = now + 300;
      if (S.sweep && S.sweep.stage === 'run'){ S.sweep.acc += Math.abs(dAng); if (S.sweep.acc >= 360){ S.ang = S.sweep.a0; dAng = 0; track(); finishSweep(); } } }
    if (S.type === 'lever' && W().type === 'surface' && S.x - S.lastX > 1e-4) S.digUntil = now + 500;   // dragged the wrong way
    graphTrack(dAng); if (!tapping()) runTrack(dAng); S.lastX = S.x; S.lastAng = S.ang; if (digging()) S.sawDig = true; track();
    if (!tapSeen && !tapping()){ tapSeen = true; S.taps = (S.taps || 0) + 1; }
  }
  setInterval(() => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; tick(dt); }, 16);
  const glide = window.__glide(S, { x: 'lin', pre: 'lin', bz: 'deg' });
  let tapDrawn = false;
  function loop(now){ glide(() => sync()); if (tapping() || tapDrawn){ tapDrawn = tapping(); sync(); } drawGraph(); if (now - uiT > 90){ uiT = now; ui(); } controls.update(); if (sv) sv.step(); camera.updateMatrixWorld(); placeMarks(); renderer.render(scene, camera); requestAnimationFrame(loop); }
  // the high and low the needle has reached since the last reset (the swing is the runout when the work spins)
  function track(){ if (!touching() || digging() || tapping()) return; const v = signed(); S.hi = S.hi == null ? v : Math.max(S.hi, v); S.lo = S.lo == null ? v : Math.min(S.lo, v); }

  /* ---------- ui ---------- */
  const unit = v => S.mm ? (v * 25.4).toFixed(4) : v.toFixed(4), sgn = v => (v >= 0 || +unit(Math.abs(v)) === 0 ? '+' : '−') + unit(Math.abs(v));
  function ui(){
    { const label = S.type === 'lever' ? 'Tap the stylus' : 'Tap the plunger', b = $('tapBtn'); if (b.textContent !== label) b.textContent = label; }
    const w = W(), pp = p(), v = signed();
    $('cNow').textContent = touching() ? sgn(v) : '—'; $('cNowN').textContent = touching() ? (v / S.grad).toFixed(1).replace(/^-(0\.0)$/, '$1') + ' div' : 'not touching';
    const R = S.run ? runInfo() : null, units = S.mm ? 'millimeters' : 'inches';
    if (S.run){ $('cHi').textContent = R ? sgn(S.pHi - zeroAt()) : '—'; $('cLo').textContent = R ? sgn(S.pLo - zeroAt()) : '—'; $('cTir').textContent = R ? unit(R.tir) : '—'; $('cTirN').textContent = !R ? units : units + ' · ' + (R.turns >= 1 ? R.turns.toFixed(2) + ' turns' : (R.tir / S.grad).toFixed(1) + ' marks'); }
    else { $('cHi').textContent = S.hi == null ? '—' : sgn(S.hi); $('cLo').textContent = S.lo == null ? '—' : sgn(S.lo); $('cTir').textContent = S.hi == null ? '—' : unit(S.hi - S.lo); $('cTirN').textContent = units; }
    $('cHi').previousElementSibling.textContent = S.run ? 'High end' : 'High'; $('cHi').nextElementSibling.textContent = S.run ? 'green line' : 'since reset';
    $('cLo').previousElementSibling.textContent = S.run ? 'Low end' : 'Low'; $('cLo').nextElementSibling.textContent = S.run ? 'blue line' : 'since reset';
    $('cTir').previousElementSibling.textContent = S.run ? 'Total runout (TIR)' : 'Swing (high − low)';
    $('runBtn').textContent = S.run ? 'Runout mode: on' : 'Runout mode: off'; $('runBtn').classList.toggle('on', S.run); $('runBtn').setAttribute('aria-pressed', S.run); $('runRst').disabled = !S.run;
    $('runN').textContent = !S.run ? 'Turn it on and every dial mark the needle reaches is colored, with the total runout added up for you.'
      : !R ? 'On. Lower the tip onto the work, then spin the shaft or slide the work.'
      : 'Colored from the blue line to the green line: ' + unit(R.tir) + (S.mm ? ' mm' : ' in') + ' of total needle travel, ' + (R.tir / S.grad).toFixed(1) + ' marks wide.'
        + (R.turns >= 1 ? ' The needle went all the way around: darker color was passed more than once.' : '')
        + (w.type === 'cyl' && S.runDeg < 359.5 ? ' Not a full turn of the shaft yet.' : '')
        + (S.pHi >= pmax() - 1e-9 ? ' The tip hit the end of its travel, so this reads small: raise the indicator and reset.' : '')
        + (S.runLost ? ' The tip left the work on the way, so this reads small: lower it more and reset.' : '');
    const st = $('stat'); let t = 'Not touching: lower the indicator', cl = 'warn'; if (touching() && digging()){ t = 'Digging in: the stylus is being pushed. Drag the other way'; } else if (touching()){ if (under() > pmax() + 1e-9){ t = S.type === 'lever' ? 'Stylus at the end of its travel: raise the indicator' : 'Plunger bottomed out: raise the indicator'; cl = 'warn'; } else { const rv = pp / perRev(); t = 'Touching: pushed in ' + rv.toFixed(2) + ' turn' + (Math.abs(rv - 1) < .005 ? '' : 's'); cl = rv < .15 ? 'warn' : 'ok'; } }
    st.textContent = t; st.className = 'chip ' + cl;
    $('gradNote').textContent = 'Each mark is ' + S.grad.toFixed(4) + ' in. One turn of the needle is ' + perRev().toFixed(3) + ' in (' + Math.round(perRev() / S.grad) + ' marks). ' + (S.type === 'lever' ? 'The dial is balanced: it counts both ways from 0.' : 'The small dial counts the turns.');
    $('typeNote').textContent = S.type === 'plunger' ? 'The plunger moves straight in and out along its own line, and reads along that line. You can drag it either way over the work.' : 'The dial faces up and the stylus swings on a pivot below it: small travel, and it fits tight places. It only works dragged one way, with the tip trailing behind the pivot. Drag it the other way and the tip digs in.' + (w.type === 'surface' ? ' Here, slide the work toward the left (−).' : ' Here, the shaft must turn forward.');
    $('styRow').hidden = S.type !== 'lever'; $('sAng').value = Math.round(S.sty); $('sAngN').textContent = Math.round(S.sty) + '° below level. Drag the stylus up or down, or use the slider. It moves up and down only. On a real one, keep it near level: a steep stylus reads wrong (this sim leaves that error out).';
    $('dirBtn').hidden = S.type !== 'lever'; $('dirBtn').textContent = 'Turn: ' + (S.dir === 1 ? 'forward' : 'reverse');
    $('workNote').textContent = w.note + (S.reveal ? ' True swing ' + (w.type === 'surface' ? 'along the whole block: ' : 'here: ') + unit(trueSwing()) + (S.mm ? ' mm.' : ' in.') : '');
    $('spinRow').hidden = $('rpmLbl').hidden = $('angLbl').hidden = w.type !== 'cyl'; $('spinBtn').textContent = S.spin ? 'Stop it' : 'Spin it'; $('angR').disabled = S.spin; $('rpmR').disabled = false;
    { const sb = $('sweepBtn'), t = S.sweep ? 'Stop the sweep' : w.type === 'cyl' ? 'Auto sweep: one full turn' : 'Auto sweep the block'; if (sb.textContent !== t) sb.textContent = t; sb.setAttribute('aria-pressed', String(!!S.sweep));
      $('sweepN').textContent = S.sweep ? (S.sweep.stage === 'run' ? (S.sweep.cyl ? 'Turning the shaft once&' : 'Sliding the block along under the tip&') : 'Lifting the tip, then lowering it to a good preload&') : S.sweepMsg || (w.type === 'cyl' ? 'The machine puts the tip down, turns the shaft one full turn at a steady speed and reports high, low and total runout (TIR).' : 'The machine puts the tip down and runs the whole block under it at a steady speed, then reports high, low and swing.'); }
    $('xR').value = Math.round(S.x * 1000); $('hR').value = Math.round(S.pre * 10000); $('bR').value = Math.round(((S.bz + (S.type === 'lever' ? 0 : 180)) % 360 + 360) % 360 * 10 - 1800); $('angR').value = Math.round(S.ang); $('rpmR').value = S.rpm;
    $('uBtn').textContent = S.mm ? 'mm' : 'in'; $('revBtn').classList.toggle('on', S.reveal);
    $('hint').textContent = touching() && digging() ? 'The stylus is digging in. A lever indicator only drags one way: reverse the direction.' : !touching() ? 'Bring the indicator down until the needle moves, then zero the bezel. Drag to orbit, scroll to zoom.' : w.type === 'cyl' ? 'Spin the shaft and watch the needle swing: high minus low is the runout.' : 'Slide the work under the ' + (S.type === 'lever' ? 'stylus' : 'plunger') + ' and watch the needle: high minus low is how flat it is.';
  }

  /* ---------- controls ---------- */
  const reset = () => { S.hi = S.lo = null; };
  function set(k, v){ if (k === 'x') S.x = lim(v, -RANGE, RANGE); else if (k === 'pre') S.pre = lim(v, -.05, .15); else if (k === 'bz') S.bz = ((v % 360) + 360) % 360; ui(); }
  $('xR').addEventListener('input', e => set('x', +e.target.value / 1000)); $('hR').addEventListener('input', e => set('pre', +e.target.value / 10000));
  $('bR').addEventListener('input', e => { S.bz = (((+e.target.value) / 10 + (S.type === 'lever' ? 180 : 0)) % 360 + 360) % 360; reset(); ui(); });
  $('angR').addEventListener('input', e => { S.ang = +e.target.value; ui(); }); $('rpmR').addEventListener('input', e => { S.rpm = +e.target.value; });
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const ax = n.dataset.ax, d = +b.dataset.d; if (ax === 'x') set('x', S.x + d / 1000); else set('pre', S.pre + d / 10000); }));
  $('spinBtn').addEventListener('click', () => { stopSweep(''); S.spin = !S.spin; ui(); });
  $('sweepBtn').addEventListener('click', () => { if (S.sweep) stopSweep('Stopped.'); else startSweep(); ui(); });
  ['xR', 'hR', 'angR', 'rpmR'].forEach(id => $(id).addEventListener('input', () => stopSweep('')));
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', () => stopSweep('')));
  $('dirBtn').addEventListener('click', () => stopSweep(''));
  $('typeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.type = b.dataset.t; [...$('typeSeg').children].forEach(x => x.classList.toggle('on', x === b)); S.spin = false; S.digUntil = 0; S.bz = S.type === 'lever' ? 179.99 : 0; reset(); clearRun(); drawFace(); ui(); });
  $('dirBtn').addEventListener('click', () => { S.dir = -S.dir; reset(); ui(); });
  $('tapBtn').addEventListener('click', () => { tap(); tapDrawn = true; });
  $('zeroBtn').addEventListener('click', () => { S.bz = (p() / perRev() * 360) % 360; if (touching()){ gRef = p(); gBz = S.bz; } reset(); ui(); });
  $('rstBtn').addEventListener('click', () => { reset(); clearRun(); ui(); });
  $('runBtn').addEventListener('click', () => { S.run = !S.run; clearRun(); ui(); });
  $('runRst').addEventListener('click', () => { clearRun(); ui(); });
  $('revBtn').addEventListener('click', () => { S.reveal = !S.reveal; ui(); });
  $('gradSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.grad = +b.dataset.g; [...$('gradSeg').children].forEach(x => x.classList.toggle('on', x === b)); S.bz = S.type === 'lever' ? 179.99 : 0; reset(); clearRun(); drawFace(); ui(); });
  $('workSel').innerHTML = WORKS.map((w, i) => '<option value="' + i + '">' + w.name + '</option>').join('');
  $('workSel').addEventListener('change', e => { S.work = +e.target.value; showWork(true); S.spin = false; S.x = 0; reset(); clearRun(); ui(); });
  const tu = () => { S.mm = !S.mm; ui(); }; $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });
  // the stylus angle: up and down only, by the slider or by dragging the stylus itself
  const STMIN = 6, STMAX = 40, setSty = v => { S.sty = lim(v, STMIN, STMAX); ui(); };
  $('sAng').addEventListener('input', e => setSty(+e.target.value));
  const ray = new T.Raycaster(), onStylus = e => { if (S.type !== 'lever') return false; const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); return ray.intersectObject(stylus, true).length > 0; };
  let grab = null;
  gl.addEventListener('pointerdown', e => { if (e.button !== 0 || !onStylus(e)) return; grab = { y: e.clientY, a: S.sty, id: e.pointerId }; controls.enabled = false; try { gl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }, true);
  gl.addEventListener('pointermove', e => { if (grab) setSty(grab.a + (grab.y - e.clientY) * .25); else if (!e.buttons) renderer.domElement.style.cursor = onStylus(e) ? 'ns-resize' : ''; });
  const drop = () => { if (grab){ grab = null; controls.enabled = true; } };
  gl.addEventListener('pointerup', drop); gl.addEventListener('pointercancel', drop); gl.addEventListener('lostpointercapture', drop);
  window.__partInfo = () => ({ type: 'indicator', mats: [] });
  window.__ind = { tap, tapping, S, WORKS, gbins, drawGraph, tick, digging, p, signed, under, touching, trueSwing, set, reset, perRev, pmax, runInfo, clearRun, bands: [pBand, lBand], marks: () => marks, three: { scene, camera, renderer, controls } };

  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  drawFace(); size(); ui(); sync(); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
