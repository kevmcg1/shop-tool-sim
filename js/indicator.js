/* Dial indicator, in 3D: just the indicator (no arm, no stand), with two ways to use it. It drags across a flat surface (the work slides under the plunger), or it rides the
   top of a shaft that is spinning, to read runout. Graduation is 0.0001 in (0.010 in per turn) or 0.0005 in (0.050 in per turn); the bezel turns the face to set zero.
   Plunger travel p = (work height under the tip) + (how far the indicator is lowered), limited to 0..pmax. The needle shows p; the face is turned by the bezel, so the reading
   is p minus where zero was set. window.__ind is the test handle. 1 scene unit = 1 inch. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180, TAU = Math.PI * 2;
  const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : { out: (o, p) => { if (p && p.done) p.done(); }, in: () => {} };   // (a block swapped for a shaft dissolves out and builds in; js/dissolve.js)
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const LEN = { m: 'spot', a: -1, b: 1 };   // runout at one spot, over a stretch of the shaft (a to b), or over the whole length
  const RANGE = 2.2;   // the work can slide this far each way: the block and the shaft are 4.6 long (2.3 each way), so the tip runs from near one end to near the other

  /* ---------- the work: heights of the surface under the tip, in inches from the nominal top ---------- */
  const WORKS = [
    { key: 'ground', type: 'surface', name: 'Ground block, flat', note: 'A ground block. Slide it under the indicator and see how flat it is.', f: (x) => .00012 * x + .00018 * Math.sin(x * 3.1) },
    { key: 'milled', type: 'surface', name: 'Milled block, a little wavy', note: 'A milled block: not as flat. It tilts a little and has a shallow low spot.', f: (x) => .0004 * x + .0006 * Math.sin(x * 2.2) + .0003 * Math.sin(x * 7.1) - .0009 * Math.exp(-Math.pow((x - .9) / .22, 2)) },
    { key: 'true', type: 'cyl', name: 'Ground shaft on centers', note: 'A ground shaft held between two centers, the way it is checked in a shop. Put the tip on it, turn it once and read the circular runout: high minus low at that one spot (the TIR, total indicator reading). Slide the tip along it to see how the runout changes along the length.', e: .00025, lobe: .00008, bend: 0, shape: 'mid' },
  ];
  let blkUntil = 0, blkMsg = ''; const LKS = { bezel: false, post: false, fine: false, clamp: true, vise: false, base: true, slide: false }; const S = { dirt: { tip: false, top: false }, stuck: false, stickOff: 0, type: 'plunger', grad: .0001, num: 'thou', work: 0, x: 0, pre: -.01, bz: 0, spin: false, rpm: 30, sty: 15, ang: 0, dir: 1, hi: null, lo: null, mm: false, reveal: false, digUntil: 0, lastX: 0, sawDig: false, run: false, pLo: null, pHi: null, runDeg: 0, runLost: false, lastAng: 0 };
  const W = () => WORKS[S.work];
  // (a test indicator has a balanced dial: 0.0005 in reads 0-15-0, 0.030 in per turn; 0.0001 in reads 0-4-0, 0.008 in per turn)
  const perRev = () => S.type === 'lever' ? (S.grad === .0001 ? .008 : .03) : S.grad * 100, pmax = () => S.type === 'lever' ? (S.grad === .0001 ? .01 : .03) : S.grad === .0001 ? .025 : .125;
  // the numbers round the plunger dial: thousandths (0 1 2 ... 9, each number ten marks) or tenths (0 10 20 ... 90)
  const dialNum = i => String(Math.round((S.num === 'thou' ? i * S.grad * 1000 : i * S.grad * 10000) * 100) / 100);
  // The lever (test) indicator only works dragged one way, with its stylus trailing behind its pivot. Drag it the other way (or turn the shaft the wrong way) and the tip digs in.
  const digging = () => performance.now() < S.digUntil;
  let lvWarnEl = null, lvWarnT = 0, lvWarnAt = 0;
  window.__lvWarn = () => { lvWarnAt = 0; lvWarn(); };   // (test hook)
  function lvWarn(){   // a lever indicator is moved only opposite to where its stylus points; the other way pushes the stylus and can bend or snap it
    const now = performance.now(); if (now - lvWarnAt < 4500) { clearTimeout(lvWarnT); lvWarnT = setTimeout(() => lvWarnEl && lvWarnEl.classList.remove('on'), 3200); return; } lvWarnAt = now;
    const v = document.getElementById('view'); if (!v) return;
    if (!lvWarnEl){ lvWarnEl = document.createElement('div'); lvWarnEl.id = 'lvWarn'; lvWarnEl.setAttribute('role', 'alert'); lvWarnEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation" aria-hidden="true"></i><div class="lw-t"><b>Blocked: that would push the stylus</b><span>A lever indicator only works with the stylus <u>trailing</u>: move the work the <u>opposite</u> way to where the stylus points. Pushing against the way it points can bend or snap the stylus, so the simulator does not allow it. To go back, lift the tip off the work first.</span></div>'; v.appendChild(lvWarnEl); }
    lvWarnEl.classList.add('on'); clearTimeout(lvWarnT); lvWarnT = setTimeout(() => lvWarnEl && lvWarnEl.classList.remove('on'), 4200);
  }
  function dev(x, ang, w){ w = w || W(); if (w.type === 'surface') return w.f(x) + (S.nz ? S.nz.a * Math.sin(x * 5.3 + S.nz.p) : 0); if (w.zones){ const z = w.zones.find(q => x <= q.x1) || w.zones[w.zones.length - 1]; return z.e * Math.cos(ang * D2R) + (z.lobe || 0) * Math.cos(3 * ang * D2R + .7) + (z.rip || 0) * Math.cos((z.N || 1) * ang * D2R) + .00004 * x + (S.nz ? S.nz.a * Math.cos(2 * ang * D2R + S.nz.p) : 0); }
    const u = x / RANGE, e = w.e + w.bend * (w.shape === 'lin' ? (u + 1) / 2 : 1 - u * u); return e * Math.cos(ang * D2R) + w.lobe * Math.cos(3 * ang * D2R + .7) + .00004 * x + (S.nz ? S.nz.a * Math.cos(2 * ang * D2R + S.nz.p) : 0); }
  const dirtOff = () => (S.dirt.tip ? .0003 : 0) + (S.dirt.top ? .0004 : 0);   // (a speck of grit on the tip or the work is read as part of the work; only the tutorial puts grit there)
  const surf = () => dev(S.x, S.ang) + dirtOff();                          // the work's height under the tip right now
  const under = () => surf() + S.pre;                           // how far the work pushes past the plunger's free position
  const touching = () => under() > 0;
  // a tap: a finger flicks the tip up and lets it go; a good indicator drops straight back to the same mark
  let tapAt = -1e9, tapSeen = true; const TAP_MS = 900;
  const tapping = () => performance.now() - tapAt < TAP_MS;
  function tapOff(){ const u = (performance.now() - tapAt) / TAP_MS; if (u < 0 || u >= 1) return 0; const amp = perRev() * (S.type === 'lever' ? .22 : .45);
    return amp * (u < .3 ? Math.sin(u / .3 * Math.PI / 2) : u < .45 ? 1 : u < .6 ? Math.cos((u - .45) / .15 * Math.PI / 2) : .07 * Math.abs(Math.sin((u - .6) / .4 * Math.PI * 2)) * (1 - u) / .4); }
  // what you SEE on a tap (the plunger only, the needle keeps its own physics above): the spindle slides clearly up into the body, holds a beat, then the spring throws it back out past rest in one small damped bounce and it settles on the exact starting spot
  function tapVis(){ if (S.type === 'lever') return 0; const u = (performance.now() - tapAt) / TAP_MS; if (u <= 0 || u >= 1) return 0; const AMP = .75;
    if (u < .22) return AMP * Math.sin(u / .22 * Math.PI / 2); if (u < .36) return AMP; const t = (u - .36) / .64; return AMP * Math.exp(-4.2 * t) * Math.cos(t * Math.PI * 3.2) * (1 - t * t); }
  function tap(){ if (tapping()) return; tapAt = performance.now(); tapSeen = false; }
  // no real indicator reads perfectly steady on a turning shaft: the tip chatters a little (the plunger, the bearing, the surface finish). While the work spins the needle wobbles a
  // fraction of one mark, and now and then a short burst a little bigger, then settles back to the true runout. It is always small, so the reading stays as close as it can.
  /* in Practice the needle holds steady, so the exact reading is the same one every time and the answer can be judged exact */
  const JT = { v: 0, tgt: 0, t: 0, bEnd: 0, bAmp: 0 };
  function jitter(){ const n = performance.now(); if (!S.spin || W().type !== "cyl" || document.body.classList.contains("practice")){ JT.v += (0 - JT.v) * .3; return JT.v; }
    if (n - JT.t >= 33){ JT.t = n; if (n > JT.bEnd && Math.random() < .015){ JT.bEnd = n + 160 + Math.random() * 280; JT.bAmp = S.grad * (.45 + Math.random() * .4); }
      const amp = n < JT.bEnd ? JT.bAmp : S.grad * .2; JT.tgt = (Math.random() * 2 - 1) * amp; JT.v += (JT.tgt - JT.v) * .4; }
    return JT.v; }
  const p = () => lim(Math.max(under() + (digging() ? .004 : 0), 0) + tapOff() + (S.stickOff || 0) + (under() > 0 ? jitter() : 0), 0, pmax());   // (a tap lifts the tip from wherever it rests, so it works in open air too: the needle flicks and falls back to zero)   // plunger (or stylus) travel; a digging stylus jumps
  const zeroP = () => S.bz / 360 * perRev();
  const wrap = d => { const r = perRev(); return ((d + r / 2) % r + r) % r - r / 2; };
  const signed = () => wrap(p() - zeroP());                     // what the needle shows relative to zero, in inches
  function trueSwing(){ const w = W(); let mn = 1e9, mx = -1e9; if (w.type === 'surface'){ for (let x = -RANGE; x <= RANGE; x += .01){ const v = dev(x, 0); mn = Math.min(mn, v); mx = Math.max(mx, v); } } else for (let a = 0; a < 360; a += 1){ const v = dev(S.x, a); mn = Math.min(mn, v); mx = Math.max(mx, v); } return mx - mn; }

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = window.__orthoCam ? window.__orthoCam(T, 32, 1, .1, 100) : new T.PerspectiveCamera(32, 1, .1, 100); camera.position.set(0, 1.57, 15);
  const controls = new T.OrbitControls(camera, renderer.domElement); if (camera.__orthoAttach) camera.__orthoAttach(controls);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);   // turn round what is under the pointer, and the cog that picks the mouse buttons (js/pivot.js)
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;   // the wheel glides (js/smooth.js)
  // the camera views glide to their place (a drag takes the camera back at once)
  const VIEWS = { iso: { pos: [0, 1.57, 15], at: [0, 1.1, 0] }, dial: { pos: [0, 3.25, 6.4], at: [0, 2.95, 0] }, tip: { pos: [1.6, .5, 4.5], at: [1.2, .2, 0] }, work: { pos: [3, 1.8, 9], at: [0, .3, 0] } };
  const LVIEWS = { iso: { pos: [-.9, 5.5, 4.15], at: [-1.35, .2, 0] }, dial: { pos: [-2.58, 5.4, 2.4], at: [-2.58, .65, 0] }, tip: { pos: [.9, 1.1, 3.4], at: [-.2, .15, 0] }, work: { pos: [-1.1, 2.4, 9], at: [-1.1, .3, 0] } };   // the test indicator's own framings: its dial lies face up at the left
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const v = (S.type === 'lever' ? LVIEWS : VIEWS)[k]; if (!v) return; vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / 700), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  window.__goView = goView; controls.target.set(0, 1.1, 0); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3; controls.maxDistance = 26; controls.maxPolarAngle = Math.PI * .62;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x23262b, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(16, 6, new T.Color(6, 6, 6), [0, 11, 3]); panel(4, 10, new T.Color(3.5, 3.6, 3.8), [-11, 3, 6]); panel(4, 12, new T.Color(2.2, 2.4, 2.8), [11, 2, -4]); panel(10, 2, new T.Color(3, 3, 3), [0, 1, 11]); panel(1.2, 14, new T.Color(5, 5, 5.4), [-6, 5, -10]); panel(1.2, 14, new T.Color(4, 4.2, 4.6), [6, 5, 9]); panel(16, 1, new T.Color(.02, .02, .02), [0, 6, 8]); panel(1.5, 12, new T.Color(.02, .02, .03), [-9, 2, 0]); panel(24, 24, new T.Color(.05, .05, .06), [0, -11.5, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(4, 9, 8); scene.add(key); const rim = new T.DirectionalLight(0xbcd4ff, .5); rim.position.set(-6, 4, -6); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .35));
  const steel = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });

  // the indicator
  const ind = new T.Group(); scene.add(ind);
  let faceVer = 0, mapRev = null, mapVer = -1; const faceCv = document.createElement('canvas'); faceCv.width = faceCv.height = 1024; const faceTex = new T.CanvasTexture(faceCv); faceTex.anisotropy = 8; faceTex.encoding = T.sRGBEncoding;
  const faceG = new T.Group(); faceG.position.z = .365; ind.add(faceG);
  faceG.add(new T.Mesh(new T.CircleGeometry(1.0, 120), new T.MeshStandardMaterial({ map: faceTex, metalness: 0, roughness: .6 })));
  const PL = .6, plateCv = document.createElement('canvas'); plateCv.width = plateCv.height = 1024; const plateTex = new T.CanvasTexture(plateCv); plateTex.anisotropy = 8; plateTex.encoding = T.sRGBEncoding;
  const plate = new T.Mesh(new T.CircleGeometry(PL, 96), new T.MeshStandardMaterial({ map: plateTex, metalness: 0, roughness: .6 })); plate.position.z = .3668; ind.add(plate);
  const CY = .3;   // the turn counter sits above the center, the lettering below it
  const cntCv = document.createElement('canvas'); cntCv.width = cntCv.height = 256; const cntTex = new T.CanvasTexture(cntCv); cntTex.encoding = T.sRGBEncoding;
  const cnt = new T.Mesh(new T.CircleGeometry(.215, 64), new T.MeshStandardMaterial({ map: cntTex, metalness: 0, roughness: .6 })); cnt.position.set(0, CY, .372); ind.add(cnt);
  const nsh0 = new T.Shape(); [[-.03, -.14], [.03, -.14], [.03, -.08], [.017, -.02], [.007, .86], [-.007, .86], [-.017, -.02], [-.03, -.08]].forEach((q, i) => i ? nsh0.lineTo(q[0], q[1]) : nsh0.moveTo(q[0], q[1])); nsh0.closePath(); const nGeo = new T.ShapeGeometry(nsh0); const needle = new T.Mesh(nGeo, new T.MeshBasicMaterial({ color: 0xc8140c, toneMapped: false })); needle.position.z = .385; ind.add(needle);
  const hub = new T.Mesh(new T.CylinderGeometry(.06, .06, .03, 24), steel(0x222831, .6, .4)); hub.rotation.x = Math.PI / 2; hub.position.z = .39; ind.add(hub);
  const cGeo = new T.BoxGeometry(.018, .16, .008); cGeo.translate(0, .064, 0); const cNeedle = new T.Mesh(cGeo, new T.MeshStandardMaterial({ color: 0x111, metalness: .2, roughness: .5 })); cNeedle.position.set(0, CY, .38); ind.add(cNeedle);
  const glass = new T.Mesh(new T.CircleGeometry(1.0, 80), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .08, metalness: 0, roughness: .05 })); glass.position.z = .4; ind.add(glass);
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
      if (major){ const k = Math.min(i, marks - i), n = fine ? k / 10 : k / 2; g.font = '600 92px Inter,sans-serif'; g.fillText(String(n), c + Math.cos(a) * 308, c + Math.sin(a) * 308); }   // .0005: 0 5 10 15; .0001: 0 1 2 3 4 3 2 1 (thousandths)
    }
    g.font = '600 54px Inter,sans-serif'; g.fillText(fine ? '0.0001in' : '0.0005in', c, 668);
    g.lineWidth = 6; g.beginPath(); g.moveTo(c, 706); g.lineTo(c, 750); g.stroke();   // the graduation mark: two arrows closing on a line
    [-1, 1].forEach(d => { g.beginPath(); g.moveTo(c + d * 8, 728); g.lineTo(c + d * 40, 712); g.lineTo(c + d * 40, 744); g.closePath(); g.fill(); g.fillRect(Math.min(c + d * 40, c + d * 68), 725, 28, 6); });
    lTex.needsUpdate = true;
  }

  // the work: a block that slides, or a shaft that turns (it also slides, so the plunger can be put at different places along it)
  const blockTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 1024, 0); gr.addColorStop(0, '#a9aeb7'); gr.addColorStop(.5, '#c3c7cf'); gr.addColorStop(1, '#a0a5ae'); g.fillStyle = gr; g.fillRect(0, 0, 1024, 256); g.strokeStyle = 'rgba(40,46,58,.3)'; g.lineWidth = 2; for (let i = 0; i <= 9; i++){ g.beginPath(); g.moveTo(i * 113.7 + 3, 0); g.lineTo(i * 113.7 + 3, 256); g.stroke(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const shaftTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#a9b3c4'; g.fillRect(0, 0, 256, 1024); for (let i = 0; i < 90; i++){ g.fillStyle = 'rgba(' + (i % 2 ? '255,255,255' : '40,48,62') + ',' + (.025 + (i * 37 % 7) * .006) + ')'; g.fillRect((i * 53) % 256, 0, 1 + i % 3, 1024); }   /* fine lengthwise grinding streaks: a ground shaft is one smooth cylinder */ g.fillStyle = '#2d4a86'; g.fillRect(0, 0, 9, 1024);   /* one blue layout-dye stripe along the shaft, so you can see it turn */ const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const block = new T.Mesh(new T.BoxGeometry(4.6, .8, 1.4), new T.MeshStandardMaterial({ map: blockTex, metalness: .75, roughness: .35 })); block.position.y = -.4; scene.add(block);
  // the block is held in a precision ground-steel toolmaker's vise (chamfered ground bar, fixed jaw with its U-slot and logo, sliding jaw, side rails, lead screw through a rear block with a brass bushing, black collar and a knurled knob with cross holes), standing on two ground parallels that sit right on its bed; it travels with the block
  let viseKnob = null;
  { const grind = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 512, 512);   // fine surface-grinder marks and a few soft smears, so ground steel is not a flat color
      for (let i = 0; i < 90; i++){ const gr = g.createRadialGradient(Math.random() * 512, Math.random() * 512, 0, Math.random() * 512, Math.random() * 512, 60 + Math.random() * 140); gr.addColorStop(0, 'rgba(' + (Math.random() > .5 ? '255,255,255' : '0,0,0') + ',' + (.02 + Math.random() * .035) + ')'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); }
      for (let i = 0; i < 3200; i++){ const w = Math.random() > .5; g.fillStyle = w ? 'rgba(255,255,255,' + (.012 + Math.random() * .022) + ')' : 'rgba(0,0,0,' + (.012 + Math.random() * .025) + ')'; g.fillRect(Math.random() * 600 - 90, Math.random() * 512, 60 + Math.random() * 380, 1); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; })(),
      st = new T.MeshStandardMaterial({ color: 0xa4a9b1, metalness: 1, roughness: .55, roughnessMap: grind, envMapIntensity: 1.25 }), gm = new T.MeshStandardMaterial({ color: 0xb2b7bf, metalness: 1, roughness: .42, roughnessMap: grind, envMapIntensity: 1.3 }), dk = new T.MeshStandardMaterial({ color: 0x0c0e12, metalness: .3, roughness: .8 }),
      bk = new T.MeshStandardMaterial({ color: 0x1b1e23, metalness: .6, roughness: .5 }), brass = new T.MeshStandardMaterial({ color: 0xb98d3c, metalness: .85, roughness: .33 });
    const thrTex = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#aab0b8'; g.fillRect(0, 0, 64, 256); g.strokeStyle = '#2b2f35'; g.lineWidth = 5; for (let y = 0; y < 256; y += 16){ g.beginPath(); g.moveTo(0, y + 12); g.lineTo(64, y); g.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 9); return t; })();
    const knTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#b9bec6'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#2f343c'; g.lineWidth = 3; for (let i = -128; i < 256; i += 16){ g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i, 128); g.lineTo(i + 128, 0); g.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(10, 1); return t; })();
    const logoTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#3b4048'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 54px Inter,sans-serif'; g.fillText('TOOLMAKER', 256, 50); g.font = '600 24px Inter,sans-serif'; g.fillStyle = '#5b616b'; g.fillText('PRECISION GROUND VISE', 256, 100); const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; })();
    const thrM = new T.MeshStandardMaterial({ map: thrTex, metalness: .8, roughness: .4 }), knM = new T.MeshStandardMaterial({ map: knTex, metalness: .8, roughness: .45 });
    const B = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); block.add(o); return o; };   // (block coordinates: its bottom face is y -.4, the table is y -1.3)
    const BB = (w, h, d, m, x, y, z, bv) => { bv = bv || .025; const sh = new T.Shape(); sh.moveTo(-(w / 2 - bv), -(h / 2 - bv)); sh.lineTo(w / 2 - bv, -(h / 2 - bv)); sh.lineTo(w / 2 - bv, h / 2 - bv); sh.lineTo(-(w / 2 - bv), h / 2 - bv); sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: d - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 1, curveSegments: 1 }); g.translate(0, 0, -(d - 2 * bv) / 2); const o = new T.Mesh(g, m); o.position.set(x, y, z); block.add(o); return o; };   // a box with chamfered edges, like a ground block
    const Z = (r, len, m, x, y, z, rt = 24) => { const g = new T.CylinderGeometry(r, r, len, rt); g.rotateX(Math.PI / 2); const o = new T.Mesh(g, m); o.position.set(x, y, z); block.add(o); return o; };   // a cylinder along the screw (z)
    BB(2.6, .5, 4.2, st, 0, -1.05, .9, .03);                                           // the long ground body bar, standing on the table
    [-1, 1].forEach(d => { B(.04, .1, 3.4, dk, d * 1.29, -1.05, .9); B(.04, .06, .5, dk, d * 1.29, -1.05, -.9); });   // the long slot down each side
    [-1, 1].forEach(d => BB(.16, .16, 1.1, st, d * 1.2, -.72, 1.75, .02));            // the two side rails of the bed behind the sliding jaw
    BB(2.6, .9, .495, st, 0, -.35, -.9525, .03); BB(2.6, .9, .495, st, 0, -.35, .9525, .03);   // the fixed jaw (back) and the sliding jaw (front), faces ground flat
    BB(2.6, .9, .5, st, 0, -.35, 2.55, .03);                                            // the rear block the screw runs through
    B(.7, .38, .03, dk, 0, -1.09, -1.2); BB(.7, .05, .06, st, 0, -.895, -1.2, .01);     // the U-slot in the fixed jaw's outer face, with its lip
    [-1, 1].forEach(d => B(2.3, .004, .035, dk, 0, .102, d * .95));                      // the V-groove along the top of each jaw
    const logo = new T.Mesh(new T.PlaneGeometry(1.0, .25), new T.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false })); logo.rotation.y = Math.PI; logo.position.set(0, -.15, -1.206); block.add(logo);   // the maker's mark on the fixed jaw
    [[-.93, -.3], [.93, -.3], [2.55, -.3]].forEach(([zz, yy]) => [-1, 1].forEach(d => { const hl = new T.Mesh(new T.CylinderGeometry(.055, .055, .02, 20), dk); hl.rotation.z = Math.PI / 2; hl.position.set(d * 1.3, yy, zz); block.add(hl); }));   // the tapped holes in the side faces
    Z(.17, 2.4, thrM, 0, -.35, 2.1); Z(.25, .06, brass, 0, -.35, 2.27, 32);            // the lead screw and the brass bushing in the rear block
    Z(.24, .3, bk, 0, -.35, 2.95); Z(.3, .08, bk, 0, -.35, 3.06, 32); viseKnob = Z(.43, .4, knM, 0, -.35, 3.3, 48); Z(.1, .02, dk, 0, -.35, 3.51, 12);   // the black collar and the knurled knob
    [[0, .435, 0], [.435, 0, Math.PI / 2]].forEach(([hx, hy, rz]) => { const ch = new T.Mesh(new T.CylinderGeometry(.04, .04, .03, 14), dk); ch.rotation.z = rz; ch.position.set(hx, -.35 + hy, 3.3); block.add(ch); });   // the cross holes in the knob
    [-1, 1].forEach(d => BB(4.3, .398, .2, gm, 0, -.601, d * .6035, .012));   // each parallel is banked right against its jaw (jaw face at z .705, parallel 0.2 thick), always
    // ---- pass 303 detail: what a real toolmaker's vise has and the first build lacked ----
    const Y = (r, len, m, x, y, z, rt = 24) => { const g = new T.CylinderGeometry(r, r, len, rt); const o = new T.Mesh(g, m); o.position.set(x, y, z); block.add(o); return o; };   // a cylinder standing up (y)
    const blk = new T.MeshStandardMaterial({ color: 0x14161a, metalness: .55, roughness: .42 });                                    // black oxide screws
    const capScrew = (x, z, r) => { Y(r * 1.25, .012, st, x, .106, z, 32); Y(r, .075, blk, x, .15, z, 32); const hx = Y(r * .5, .03, dk, x, .182, z, 6); return hx; };   // washer, socket cap head, hex socket
    capScrew(0, .9525, .17);                                                         // the hold-down cap screw on the sliding jaw
    [-1, 1].forEach(d => capScrew(d * .8, -.9525, .1));                              // two screws that hold the fixed jaw plate
    [-.75, -.25, .25, .75].forEach(xx => { Y(.035, .02, dk, xx, .102, .9525 + .28, 12); });   // small tapped holes behind the cap screw
    [-1, 1].forEach(d => { for (let i = 0; i < 6; i++){ const hl = new T.Mesh(new T.CylinderGeometry(.065, .065, .03, 22), dk); hl.rotation.z = Math.PI / 2; hl.position.set(d * 1.305, -1.0, -.62 + i * .6); block.add(hl);   // a row of six round holes through each side wall of the body
      const rim = new T.Mesh(new T.TorusGeometry(.065, .008, 6, 22), gm); rim.rotation.y = Math.PI / 2; rim.position.set(d * 1.303, -1.0, -.62 + i * .6); block.add(rim); } });
    Z(.22, .1, brass, 0, -.35, 1.27, 32); Z(.2, .05, st, 0, -.35, 1.34, 32);       // the thrust collar and nut where the screw is held in the back of the sliding jaw
    Z(.2, .07, brass, 0, -.35, 2.83, 32);                                           // the brass thrust ring on the outside of the rear block
    [-1, 1].forEach(d => { for (let i = 0; i < 13; i++){ B(.016, .004, i % 4 === 0 ? .1 : .06, dk, d * 1.2, -.636, 1.27 + i * .075); } });   // graduation ticks along the top of each side rail
    for (let i = -1; i <= 1; i += 2) B(.02, .46, .02, dk, i * 1.3, -.35, 2.3);      // the seam between the rear block and the body
    Z(.045, .06, dk, 0, -.35, 3.56, 12);                                            // the small center hole in the knob end
    Object.assign(block.material, { metalness: 1, roughness: .5, roughnessMap: grind, envMapIntensity: 1.2 }); block.material.needsUpdate = true;   // the ground block gets the same real metal surface              // the two ground parallels the block rests on: they stand right on the vise bed (no gap) and run past the jaws
  }
  const sg = new T.CylinderGeometry(.8, .8, 4.6, 96); sg.rotateZ(Math.PI / 2);
  const shaft = new T.Mesh(sg, new T.MeshStandardMaterial({ map: shaftTex, metalness: .8, roughness: .3 })); const SHK = .625; shaft.scale.set(1, SHK, SHK); shaft.position.y = -.8 * SHK; scene.add(shaft);   // the round piece is 1.0 across (not 1.6): its top stays at 0 for the tip, and its bottom clears the base and rails of the centers fixture (it used to sink .22 into them)
  // two real parts that turn on an arbor between centers (look: 'washers' or 'gear'); they ride on the shaft object so they turn, slide and get measured the same way
  const looks = { washers: new T.Group(), gear: new T.Group() };
  { const wm = [steel0(0xb9bfc8), steel0(0xa6adb8)], lathe = (pts, mat) => { const g = new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), 96); g.rotateZ(Math.PI / 2); return new T.Mesh(g, mat); };
    function steel0(c){ return new T.MeshStandardMaterial({ color: c, metalness: .9, roughness: .3 }); }
    const ar = new T.Mesh(new T.CylinderGeometry(.45, .45, 4.6, 48), steel0(0x40454d)); ar.rotation.z = Math.PI / 2; looks.washers.add(ar);   // the arbor shows in the seams between washers
    for (let k = 0; k < 8; k++){ const x0 = -2.3 + k * .575 + .012, x1 = -2.3 + (k + 1) * .575 - .012, m = lathe([[.46, x0], [.775, x0], [.8, x0 + .025], [.8, x1 - .025], [.775, x1], [.46, x1]], wm[k % 2]); looks.washers.add(m); }
    looks.gear.add(lathe([[.0, -2.3], [.775, -2.3], [.8, -2.275], [.8, .28], [.775, .3], [.0, .3]], steel0(0xc2c8d1)));   // the ground hub
    const N = 40, sh = new T.Shape(), p = Math.PI * 2 / N, ro = .8, rr = .66;
    for (let k = 0; k < N; k++){ const a = k * p; [[-.27, rr], [-.13, ro], [.13, ro], [.27, rr]].forEach(([d, r], j) => { const an = a + d * p, x = Math.cos(an) * r, y = Math.sin(an) * r; if (!k && !j) sh.moveTo(x, y); else sh.lineTo(x, y); }); }
    sh.closePath(); const gg = new T.ExtrudeGeometry(sh, { depth: 1.96, bevelEnabled: false }); gg.rotateY(Math.PI / 2); gg.translate(.32, 0, 0); looks.gear.add(new T.Mesh(gg, steel0(0x8e97a5)));
    Object.keys(looks).forEach(k => { looks[k].visible = false; shaft.add(looks[k]); }); }
  // runout over a length: two amber rings and a faint band on the shaft show the stretch being checked (they ride on the shaft, so they slide with it)
  const lenG = new T.Group(); lenG.visible = false; shaft.add(lenG);
  const lenMat = new T.MeshBasicMaterial({ color: 0xffb02e, toneMapped: false }), lenRingA = new T.Mesh(new T.TorusGeometry(.815, .016, 10, 96), lenMat), lenRingB = new T.Mesh(new T.TorusGeometry(.815, .016, 10, 96), lenMat),
    lenBand = new T.Mesh(new T.CylinderGeometry(.82, .82, 1, 64, 1, true), new T.MeshBasicMaterial({ color: 0xffb02e, transparent: true, opacity: .16, side: T.DoubleSide, depthWrite: false, toneMapped: false }));
  lenRingA.rotation.y = lenRingB.rotation.y = Math.PI / 2; lenBand.rotation.z = Math.PI / 2; lenG.add(lenRingA, lenRingB, lenBand);
  const lenWin = () => { if (LEN.m === 'whole') return [-RANGE, RANGE]; let a = Math.min(LEN.a, LEN.b), b = Math.max(LEN.a, LEN.b); if (b - a < .1){ b = Math.min(RANGE, a + .1); a = b - .1; } return [a, b]; };
  function updLen(){ const w = lenWin(); lenG.visible = LEN.m !== 'spot' && W().type === 'cyl'; lenRingA.position.x = w[0]; lenRingB.position.x = w[1]; lenBand.scale.y = w[1] - w[0]; lenBand.position.x = (w[0] + w[1]) / 2; }
  function applyLook(){ const lk = W().look || 'shaft'; shaft.material.visible = lk === 'shaft'; Object.keys(looks).forEach(k => { looks[k].visible = k === lk; }); }
  // the round pieces are held between two bench centers (a post with a cone point at each end of the piece); they do not turn with it and they slide with it
  // the round pieces are held between the two centers of a bench-centers fixture (modeled on the bench-center instruments with a cast base, a painted headstock and
  // tailstock each with a center, ball-handle lock levers and a ground rail); the whole fixture slides with the piece under the stand, and the centers do not turn with it
  const centers = new T.Group(); scene.add(centers);
  { const cast = new T.MeshStandardMaterial({ color: 0x353b44, metalness: .55, roughness: .52, envMapIntensity: .7 }), paintG = new T.MeshStandardMaterial({ color: 0xcdd1d6, metalness: .35, roughness: .42, envMapIntensity: .9 }),
      steelC = new T.MeshStandardMaterial({ color: 0xc3c8d0, metalness: 1, roughness: .22 }), blackC = new T.MeshStandardMaterial({ color: 0x0d0e11, metalness: .3, roughness: .5 }), darkC = new T.MeshStandardMaterial({ color: 0x20242a, metalness: .6, roughness: .45 });
    const rbox = (w, h, d, mat, x, y, z, bv) => { bv = bv || .05; const sh = new T.Shape(), hw = w / 2 - bv, hh = h / 2 - bv; sh.moveTo(-hw, -hh); sh.lineTo(hw, -hh); sh.lineTo(hw, hh); sh.lineTo(-hw, hh); sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: Math.max(.001, d - 2 * bv), bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 1 }); g.translate(0, 0, -Math.max(.001, d - 2 * bv) / 2); const m = new T.Mesh(g, mat); m.position.set(x, y, z); centers.add(m); return m; };
    // the cast base: a long slab whose ends slope down, with a ground rail along the front and one behind
    { const sh = new T.Shape(); sh.moveTo(-3.95, -1.7); sh.lineTo(3.95, -1.7); sh.lineTo(3.95, -1.55); sh.lineTo(3.62, -1.38); sh.lineTo(-3.62, -1.38); sh.lineTo(-3.95, -1.55); sh.closePath();
      const g = new T.ExtrudeGeometry(sh, { depth: 1.4, bevelEnabled: true, bevelThickness: .05, bevelSize: .05, bevelSegments: 3, curveSegments: 1 }); g.translate(0, 0, -.7); centers.add(new T.Mesh(g, cast)); }
    [-1, 1].forEach(zz => { const rail = new T.Mesh(new T.CylinderGeometry(.055, .055, 7.2, 20), steelC); rail.rotation.z = Math.PI / 2; rail.position.set(0, -1.31, zz * .5); centers.add(rail); });
    // a name plate on the front of the base
    { const c = document.createElement('canvas'); c.width = 1024; c.height = 192; const g = c.getContext('2d'); const r = 90;
      g.fillStyle = '#e9ecf1'; g.beginPath(); g.moveTo(r, 10); g.lineTo(1024 - r, 10); g.arc(1024 - r, 96, 86, -Math.PI / 2, Math.PI / 2); g.lineTo(r, 182); g.arc(r, 96, 86, Math.PI / 2, Math.PI * 1.5); g.closePath(); g.fill();
      g.fillStyle = '#1c2230'; g.font = 'italic 800 104px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SHOP TOOL SIM', 512, 100, 820);
      const tx = new T.CanvasTexture(c); tx.encoding = T.sRGBEncoding; tx.anisotropy = 8; const pl = new T.Mesh(new T.PlaneGeometry(1.5, .28), new T.MeshStandardMaterial({ map: tx, transparent: true, metalness: .2, roughness: .45 })); pl.position.set(0, -1.54, .765); centers.add(pl); }
    [-1, 1].forEach(d => {
      // the stock: a painted block with a chamfered top, the center sticking out of its inner face
      rbox(.78, 1.4, 1.05, paintG, d * 3.2, -.68, -.02, .06);
      rbox(.9, .1, 1.12, darkC, d * 3.2, -1.34, -.02, .03);                      // the machined foot it clamps on
      const cg = new T.CylinderGeometry(0, .3, .5, 40); cg.rotateZ(-d * Math.PI / 2);   // the point faces the piece
      const cone = new T.Mesh(cg, steelC); cone.position.set(d * 2.38, -.5, 0); centers.add(cone);   // the tip sits .17 inside the center hole drilled in the shaft end (the shaft end face is at 2.30)
      const stem = new T.Mesh(new T.CylinderGeometry(.3, .3, .2, 36), steelC); stem.rotation.z = Math.PI / 2; stem.position.set(d * 2.73, -.5, 0); centers.add(stem);   // the body of the center, from the cone's base to the stock
      { const hole = new T.Mesh(new T.CircleGeometry(.16, 28), new T.MeshStandardMaterial({ color: 0x0d0f12, metalness: .3, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); hole.rotation.y = d * Math.PI / 2; hole.position.set(d * 2.3005, 0, 0); shaft.add(hole); }   // the dark center hole on the shaft end, around the center's tip
      const ring = new T.Mesh(new T.CylinderGeometry(.36, .36, .07, 36), steelC); ring.rotation.z = Math.PI / 2; ring.position.set(d * 2.83, -.5, 0); centers.add(ring);
      // two screw caps on the front face, and the outer end cap
      [[-1.05, .2], [-.56, .2]].forEach(([y, xo]) => { const sc = new T.Mesh(new T.CylinderGeometry(.075, .075, .05, 20), steelC); sc.rotation.x = Math.PI / 2; sc.position.set(d * 3.2 + (y < -.9 ? xo * d : -xo * d) * .8, y, .525); centers.add(sc); });
      const cap = new T.Mesh(new T.CylinderGeometry(.2, .2, .16, 28), blackC); cap.rotation.z = Math.PI / 2; cap.position.set(d * 3.64, -.5, 0); centers.add(cap);
      // the lock lever: a pivot on the front of the stock, a black arm sloping forward and outward, a ball on the end
      const lv = new T.Group(); lv.position.set(d * 3.2, -1.02, .52); centers.add(lv);
      const hub = new T.Mesh(new T.CylinderGeometry(.13, .13, .12, 24), steelC); hub.rotation.x = Math.PI / 2; lv.add(hub);
      const L = 1.0, ax = d * .46, az = .88, nrm = Math.hypot(ax, az), arm = new T.Mesh(new T.CylinderGeometry(.045, .05, L, 16), blackC);
      arm.position.set(ax / nrm * L / 2, 0, az / nrm * L / 2); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(ax / nrm, 0, az / nrm)); lv.add(arm);
      const ball = new T.Mesh(new T.SphereGeometry(.14, 24, 16), blackC); ball.position.set(ax / nrm * (L + .08), 0, az / nrm * (L + .08)); lv.add(ball);
    }); }

  let workShown = null;
  function showWork(anim){
    applyLook(); const want = W().type === 'surface' ? block : shaft;
    if (workShown === want && anim) return;                          // the same kind of piece: nothing to rebuild
    const old = workShown; workShown = want; fitTable();
    if (!anim || !old){ block.visible = want === block; shaft.visible = want === shaft; centers.visible = want === shaft; return; }
    want.visible = true;
    if (want === shaft){ centers.visible = true; Dissolve.in(centers, { cells: 30, ms: 520, frame: () => {} }); } else Dissolve.out(centers, { cells: 30, ms: 520, frame: () => {}, done: () => { if (workShown !== shaft) centers.visible = false; } });
    Dissolve.out(old, { cells: 30, ms: 520, frame: () => {}, done: () => { if (workShown !== old) old.visible = false; } });
    Dissolve.in(want, { cells: 30, ms: 520, frame: () => {} });
  }
  shaftTex.wrapS = shaftTex.wrapT = T.RepeatWrapping;
  // the plunger indicator's case and spindle, and the magnetic base stand that holds either indicator, are built in js/indicator-body.js
  const hw = window.__indBody(T, { scene, ind, faceG, steel }), { sleeve, stem, ball, cap } = hw;
  // the table: a precision-ground surface plate under everything (stand, block fixture or centers); it fits itself to the work that is shown
  const TABLE_Y = -1.7, TABLE_T = .35;
  const tableMat = window.__plate ? window.__plate(T).material(1) : new T.MeshStandardMaterial({ color: 0x2f3236, metalness: .15, roughness: .72 });
  const tSide = new T.MeshStandardMaterial({ color: 0x2c3036, metalness: .25, roughness: .6, envMapIntensity: .3 });
  const tableMesh = new T.Mesh(new T.BoxGeometry(1, 1, 1), [tSide, tSide, tableMat, tSide, tSide, tSide]); scene.add(tableMesh);
  function fitTable(){
    const sh = workShown === shaft, x0 = sh ? -6.1 : -5.8, x1 = sh ? 6.1 : 5.8, z0 = -2.7, z1 = sh ? 1.7 : 4.0;
    tableMesh.scale.set(x1 - x0, TABLE_T, z1 - z0); tableMesh.position.set((x0 + x1) / 2, TABLE_Y - TABLE_T / 2 - .004, (z0 + z1) / 2);   // (4 thousandths below the feet of everything standing on it: the fixtures' bottom faces sat exactly on the top plane and z-fought in a close-up)
  }


  // the dial close-up at the bottom right: the dial face with the needle, drawn from the same face picture and the same turn as the 3D needle
  function drawMap(rev){
    const cv = document.getElementById('dm'), lev = S.type === 'lever', bb = lev ? lBand : pBand, showBand = !!(S.run && bb.mesh.visible), key = rev + '|' + S.bz + '|' + lev + '|' + (showBand ? bb.key : '') + '|' + (cv && cv.width); if (!cv || (key === mapRev && faceVer === mapVer)) return; mapRev = key; mapVer = faceVer;
    const g = cv.getContext('2d'), w = cv.width, h = cv.height; g.clearRect(0, 0, w, h);
    if (lev){
    g.save(); g.translate(w / 2, h / 2); g.rotate((lev ? S.bz - 180 : S.bz) * D2R); g.drawImage(lev ? lCv : faceCv, -w / 2, -h / 2, w, h); if (showBand) g.drawImage(bb.cv, -w / 2, -h / 2, w, h); g.restore();   // the face turns with the bezel, like the 3D one
    g.save(); g.translate(w / 2, h / 2); g.rotate((lev ? rev - .5 : rev) * TAU); g.strokeStyle = lev ? '#0b0b0c' : '#d9281c'; g.lineCap = 'round'; g.lineWidth = w * .016;
    g.beginPath(); g.moveTo(0, w * .09); g.lineTo(0, -w * .43); g.stroke(); g.fillStyle = '#16181d'; g.beginPath(); g.arc(0, 0, w * .028, 0, TAU); g.fill(); g.restore();
    } else {
      /* the plunger dial, drawn from the same parts as the 3D one: the knurled bezel ring, the face (it turns with the bezel), the fixed center plate with its lettering, the turn counter with its own hand, then the needle in the same shape and the hub */
      const k = w * .43, cxp = w / 2, cyp = h / 2, bz = S.bz * D2R;
      g.save(); g.translate(cxp, cyp);
      g.fillStyle = '#08090b'; g.beginPath(); g.arc(0, 0, w * .495, 0, TAU); g.fill();
      g.save(); g.rotate(bz); g.strokeStyle = '#3a3e46'; g.lineWidth = Math.max(1, w * .004); for (let i = 0; i < 144; i++){ const a = i / 144 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * w * .455, Math.sin(a) * w * .455); g.lineTo(Math.cos(a) * w * .488, Math.sin(a) * w * .488); g.stroke(); } g.restore();   // the knurl turns with the bezel
      g.strokeStyle = '#cfd3da'; g.lineWidth = w * .012; g.beginPath(); g.arc(0, 0, k * 1.03, 0, TAU); g.stroke();                  // the bright lip between the bezel and the face
      g.save(); g.rotate(bz); g.drawImage(faceCv, -k, -k, 2 * k, 2 * k); if (showBand) g.drawImage(bb.cv, -k, -k, 2 * k, 2 * k); g.restore();
      g.drawImage(plateCv, -PL * k, -PL * k, 2 * PL * k, 2 * PL * k);
      g.drawImage(cntCv, -.215 * k, -CY * k - .215 * k, .43 * k, .43 * k);
      g.save(); g.translate(0, -CY * k); g.rotate(rev / 5 * TAU); g.fillStyle = '#111'; g.fillRect(-.009 * k, -.144 * k, .018 * k, .16 * k); g.restore();   // the counter's hand (one number per turn of the big needle)
      g.save(); g.rotate(rev * TAU); g.fillStyle = '#c8140c'; g.beginPath(); [[-.03, -.14], [.03, -.14], [.03, -.08], [.017, -.02], [.007, .86], [-.007, .86], [-.017, -.02], [-.03, -.08]].forEach((q, i) => { const px = q[0] * k, py = -q[1] * k; if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.closePath(); g.fill(); g.restore();
      g.fillStyle = '#222831'; g.beginPath(); g.arc(0, 0, .06 * k, 0, TAU); g.fill(); g.strokeStyle = '#5b6372'; g.lineWidth = w * .006; g.stroke();
      const sh = g.createLinearGradient(-k * .7, -k * .9, k * .5, k * .6); sh.addColorStop(0, 'rgba(255,255,255,.12)'); sh.addColorStop(.35, 'rgba(255,255,255,0)'); g.fillStyle = sh; g.beginPath(); g.arc(0, 0, k, 0, TAU); g.fill();   // a faint glint on the glass
      g.restore();
    }
  }
  function drawFace(){ const nr = document.getElementById("numRow"); if (nr) nr.hidden = S.type === "lever";
    drawLeverFace();
    const g = faceCv.getContext('2d'), c = 512; g.clearRect(0, 0, 1024, 1024); g.fillStyle = '#f4f3ee'; g.beginPath(); g.arc(c, c, 512, 0, TAU); g.fill();
    g.fillStyle = '#111'; g.strokeStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 100; i++){ const a = i / 100 * TAU - Math.PI / 2, l = i % 10 === 0 ? 62 : i % 5 === 0 ? 44 : 28; g.lineWidth = i % 10 === 0 ? 6 : 3; g.beginPath(); g.moveTo(c + Math.cos(a) * 470, c + Math.sin(a) * 470); g.lineTo(c + Math.cos(a) * (470 - l), c + Math.sin(a) * (470 - l)); g.stroke(); if (i % 10 === 0){ g.font = '700 54px Inter,sans-serif'; g.fillText(dialNum(i), c + Math.cos(a) * 370, c + Math.sin(a) * 370); } }
    faceTex.needsUpdate = true; faceVer++;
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
  let preMoving = false, preMovedAt = -1e9;
  function runTrack(dAng){
    if (!S.run || digging() || preMoving) return;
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
  /* ---------- the maximized graph: a full analysis (highest, lowest, median, spread, histogram) and clickable marks ---------- */
  let gBig = false, gHit = [], gSel = null, gStKey = '', gMoved = false, gGeo = null;
  const gz = { sx: 1, ox: 0, sy: 1, yc: 0 }, gt = { sx: 1, ox: 0, sy: 1, yc: 0, k: 11 }, gzOn = () => gz.sx !== 1 || gz.sy !== 1 || gz.yc !== 0;   // the analysis view: zoom and pan of the enlarged graph
  const gBox = $('graphBox');
  gBox.insertAdjacentHTML('beforeend', '<button type="button" id="gMax" class="gmax" title="Enlarge the graph and see the full analysis" aria-label="Enlarge the graph" aria-pressed="false">⛶</button><button type="button" id="gFit" class="gmax gfit" hidden title="Show the whole trace again">Fit</button><div id="gStats"></div>');
  const gStatsEl = $('gStats'), uu = () => S.mm ? ' mm' : ' in';
  const posText = k => W().type === 'cyl' ? Math.round(k * 360 / GB) + '° around the shaft' : (S.mm ? ((2 * RANGE * k / (GB - 1)) * 25.4).toFixed(1) + ' mm' : (2 * RANGE * k / (GB - 1)).toFixed(2) + ' in') + ' from the left end';
  function graphStats(z){
    const v = []; let a = -1, b = -1;
    for (let i = 0; i < GB; i++){ if (gbins[i] == null) continue; v.push([gbins[i] - z, i]); if (a < 0 || gbins[i] > gbins[a]) a = i; if (b < 0 || gbins[i] < gbins[b]) b = i; }
    if (v.length < 6) return null;
    const s = v.map(x => x[0]).sort((p, q) => p - q), n = s.length, med = n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
    let mk = v[0][1], bd = 1e9; v.forEach(([d, i]) => { const e = Math.abs(d - med); if (e < bd){ bd = e; mk = i; } });
    const mean = s.reduce((p, q) => p + q, 0) / n, sd = Math.sqrt(s.reduce((p, q) => p + (q - mean) * (q - mean), 0) / n), ra = s.reduce((p, q) => p + Math.abs(q - med), 0) / n;
    return { n, hi: gbins[a] - z, hk: a, lo: gbins[b] - z, lk: b, med, mk, mean, sd, ra, swing: s[n - 1] - s[0], s };
  }
  function drawHist(st){
    const c = $('gHist'); if (!c) return; const g = c.getContext('2d'), W2 = c.width, H2 = c.height, nb = 40, bins = new Array(nb).fill(0), lo = st.s[0], hi = st.s[st.n - 1], span = Math.max(hi - lo, 1e-9);
    st.s.forEach(d => { bins[Math.min(nb - 1, Math.floor((d - lo) / span * nb))]++; }); const mx = Math.max(...bins), bw = (W2 - 20) / nb, X = d => 10 + (d - lo) / span * (W2 - 20);
    g.clearRect(0, 0, W2, H2);
    { let sm = bins.slice(); for (let pass = 0; pass < 2; pass++) sm = sm.map((v, i) => (sm[i - 2] || 0) * 1 / 9 + (sm[i - 1] || 0) * 2 / 9 + v * 3 / 9 + (sm[i + 1] || 0) * 2 / 9 + (sm[i + 2] || 0) * 1 / 9);   // a smooth curve through the counts, not flat-topped bars
      const m2 = Math.max(...sm, 1e-9), base = H2 - 30, pts = [[10, base]].concat(sm.map((v, i) => [10 + (i + .5) * bw, base - v / m2 * (H2 - 70)]), [[W2 - 10, base]]);
      const curve = () => { g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); };
      const zx = Math.max(10, Math.min(W2 - 10, X(0)));
      [[10, zx, '106,155,255'], [zx, W2 - 10, '73,209,125']].forEach(([xa, xb, c3]) => { if (xb - xa < 1) return; g.save(); g.beginPath(); g.rect(xa, 0, xb - xa, H2); g.clip(); const gd = g.createLinearGradient(0, 30, 0, base); gd.addColorStop(0, 'rgba(' + c3 + ',.75)'); gd.addColorStop(1, 'rgba(' + c3 + ',.08)');
        g.beginPath(); curve(); g.closePath(); g.fillStyle = gd; g.fill(); g.beginPath(); curve(); g.strokeStyle = 'rgb(' + c3 + ')'; g.lineWidth = 3; g.lineJoin = 'round'; g.stroke(); g.restore(); }); }
    g.strokeStyle = '#f5b942'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(st.med), 30); g.lineTo(X(st.med), H2 - 30); g.stroke();
    g.font = '700 20px Inter,sans-serif'; g.textBaseline = 'alphabetic'; g.fillStyle = '#f5b942'; g.textAlign = 'center'; g.fillText('median', Math.min(W2 - 50, Math.max(50, X(st.med))), 22);
    g.fillStyle = '#8b94a8'; g.font = '600 19px Inter,sans-serif'; g.textAlign = 'left'; g.fillText(sgn(lo), 10, H2 - 5); g.textAlign = 'right'; g.fillText(sgn(hi), W2 - 10, H2 - 5);
  }
  function fillStats(st){
    if (!st){ gStatsEl.innerHTML = '<h4>Analysis</h4><p class="gsn">Slide the work (or turn the shaft) under the tip to draw the trace. The analysis appears once enough of it has been read.</p>'; return; }
    const row = (cls, name, v, k) => '<button type="button" class="gs ' + cls + '" data-k="' + k + '" title="Move the tip to this spot"><i></i><span>' + name + '</span><b>' + sgn(v) + uu() + '</b><em>' + posText(k) + '</em></button>';
    const plain = (name, v, note) => '<div class="gr"><span>' + name + '</span><b>' + v + '</b>' + (note ? '<em>' + note + '</em>' : '') + '</div>', dm = st.mean - st.med;
    const mini = (name, v, note) => '<div class="gc"><span>' + name + '</span><b>' + v + '</b><em>' + note + '</em></div>';
    gStatsEl.innerHTML = '<h4>Analysis</h4><div class="ghero"><span>Swing (high − low)</span><b>' + unit(st.swing) + '<small>' + uu().trim() + '</small></b><em>the total spread of the trace</em></div>'
      + '<h4 class="h2">Spots on the trace</h4>' + row('hi', 'Highest', st.hi, st.hk) + row('lo', 'Lowest', st.lo, st.lk) + row('md', 'Median', st.med, st.mk)
      + '<h4 class="h2">The numbers</h4><div class="ggrid">' + mini('Mean', sgn(st.mean) + uu(), Math.abs(dm) < S.grad * .5 ? 'an even trace' : dm > 0 ? 'high spots pull it up' : 'low spots pull it down') + mini('Spread', unit(st.sd) + uu(), 'std. deviation') + mini('Average deviation', unit(st.ra) + uu(), 'from the median') + mini('Points read', st.n + ' of ' + GB, W().type === 'cyl' ? 'around the part' : 'along the work') + '</div>'
      + '<h4 class="h2">How the readings are spread</h4><canvas id="gHist" width="560" height="200"></canvas><p class="gsn">Click Highest, Lowest or Median, or its mark on the graph, to move the tip there. Wheel to zoom, drag to pan.</p>';
    drawHist(st);
  }
  function goTo(k){
    if (S.sweep) stopSweep(''); S.spin = false;
    if (W().type === 'cyl'){ S.ang = k * 360 / GB; S.lastAng = S.ang; } else { S.x = lim(-RANGE + 2 * RANGE * k / (GB - 1), -RANGE, RANGE); S.lastX = S.x; }
    gSel = k; gDrawn = ''; ui();
  }
  function setBig(on){ const r0 = gBox.getBoundingClientRect(), pr = (gBox.offsetParent || document.body).getBoundingClientRect(); gBig = on; gBox.classList.toggle('big', on); const b = $('gMax'); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '✕' : '⛶'; b.title = on ? 'Shrink the graph' : 'Enlarge the graph and see the full analysis'; b.setAttribute('aria-label', b.title); if (!on){ gz.sx = gz.sy = gt.sx = gt.sy = 1; gz.ox = gz.yc = gt.ox = gt.yc = 0; } gDrawn = ''; gStKey = '';
    if (gBox.animate && r0.width && !matchMedia('(prefers-reduced-motion: reduce)').matches){   // glide between the small and the enlarged size, not a jump
      const r1 = gBox.getBoundingClientRect(), px = r => ({ left: (r.left - pr.left) + 'px', top: (r.top - pr.top) + 'px', width: r.width + 'px', height: r.height + 'px', boxSizing: 'border-box' });
      gBox.getAnimations().forEach(x => x.cancel()); gBox.animate([px(r0), px(r1)], { duration: 280, easing: 'cubic-bezier(.2,.8,.2,1)' }); } }
  $('gMax').addEventListener('click', () => setBig(!gBig));
  addEventListener('keydown', e => { if (e.key === 'Escape' && gBig) setBig(false); });
  gStatsEl.addEventListener('click', e => { const b = e.target.closest('.gs'); if (b) goTo(+b.dataset.k); });
  const gcv = $('gr'), gg = gcv.getContext('2d');
  const gAt = e => { const r = gcv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return gHit.find(m => Math.hypot(m.x - x, m.y - y) <= m.r + 4); };
  gcv.addEventListener('click', e => { if (!gBig) return; if (gMoved){ gMoved = false; return; } const h = gAt(e); if (h) goTo(h.k); });
  gcv.addEventListener('mousemove', e => { gcv.style.cursor = gBig && gAt(e) ? 'pointer' : ''; });
  // pan and zoom inside the analysis: wheel zooms along the work (Shift + wheel zooms the height), drag pans, double-click or Fit shows everything
  const gFitView = () => { gt.sx = gt.sy = 1; gt.ox = gt.yc = 0; gt.k = 9; gDrawn = ''; };
  // the view eases toward where the wheel or the hand sent it, every frame (the window's two edges glide in a straight line, so the point under the cursor stays under it while zooming)
  let gEaseT = 0;
  function gEase(){ const n = performance.now(), dt = Math.min(.05, Math.max(0, (n - (gEaseT || n)) / 1000)); gEaseT = n;
    if (gz.sx === gt.sx && gz.ox === gt.ox && gz.sy === gt.sy && gz.yc === gt.yc) return;
    const a = 1 - Math.exp(-dt * gt.k), l0 = gz.ox, r0 = gz.ox + 1 / gz.sx, l1 = gt.ox, r1 = gt.ox + 1 / gt.sx;
    let l = l0 + (l1 - l0) * a, r = r0 + (r1 - r0) * a; if (Math.abs(l1 - l) < 2e-6 && Math.abs(r1 - r) < 2e-6){ l = l1; r = r1; }
    gz.ox = l; gz.sx = l === l1 && r === r1 ? gt.sx : 1 / Math.max(1e-6, r - l);
    const h0 = 1 / gz.sy, h1 = 1 / gt.sy, tp = gGeo ? gGeo.top : 1e-3; let h = h0 + (h1 - h0) * a, c = gz.yc + (gt.yc - gz.yc) * a;
    if (Math.abs(h1 - h) < 1e-4 * h1) h = h1; if (Math.abs(gt.yc - c) < tp * 1e-3) c = gt.yc; gz.sy = h === h1 ? gt.sy : 1 / h; gz.yc = c; gDrawn = ''; }
  gcv.addEventListener('wheel', e => { if (!gBig || !gGeo) return; e.preventDefault(); const r = gcv.getBoundingClientRect(), G = gGeo, f = Math.exp(-e.deltaY * .0015);
    gt.k = 11; if (e.shiftKey || e.altKey){ gt.sy = lim(gt.sy * f, 1, 60); if (gt.sy === 1) gt.yc = 0; }
    else { const fx = lim((e.clientX - r.left - G.L) / (G.R - G.L), 0, 1), u = fx / gt.sx + gt.ox, ns = lim(gt.sx * f, 1, 60); gt.ox = lim(u - fx / ns, 0, 1 - 1 / ns); gt.sx = ns; }
    gDrawn = ''; }, { passive: false });
  let gPan = null;
  gcv.addEventListener('pointerdown', e => { if (!gBig || e.button !== 0) return; gPan = { x: e.clientX, y: e.clientY, ox: gt.ox, yc: gt.yc, moved: false }; });
  gcv.addEventListener('pointermove', e => { if (!gPan || !gGeo) return; const dx = e.clientX - gPan.x, dy = e.clientY - gPan.y; if (!gPan.moved && Math.hypot(dx, dy) < 5) return; if (!gPan.moved){ gPan.moved = true; try { gcv.setPointerCapture(e.pointerId); } catch (x) {} } gMoved = true; gcv.style.cursor = 'grabbing';
    const G = gGeo; gt.k = 26; if (gt.sx > 1) gt.ox = lim(gPan.ox - dx / (G.R - G.L) / gt.sx, 0, 1 - 1 / gt.sx); if (gt.sy > 1) gt.yc = gPan.yc + dy * (2 * G.top / (G.B - G.T0)); gDrawn = ''; });
  const gPanEnd = () => { if (gPan){ const mv = gPan.moved; gPan = null; gcv.style.cursor = ''; if (mv) setTimeout(() => { gMoved = false; }, 0); } };
  gcv.addEventListener('pointerup', gPanEnd); gcv.addEventListener('pointercancel', gPanEnd);
  gcv.addEventListener('dblclick', () => { if (gBig) gFitView(); }); $('gFit').addEventListener('click', gFitView);
  function drawGraph(){ gEase();
    const cw = gcv.clientWidth, ch = gcv.clientHeight; if (!cw || !ch) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2), cyl = W().type === 'cyl', on = touching() && !digging(), z = zeroAt(), now = on ? p() - z : null, here = gIndex(S.x, S.ang);
    let sum = 0, cnt = 0, big = 0; for (let i = 0; i < GB; i++){ if (gbins[i] == null) continue; const v = gbins[i] - z; sum += gbins[i]; cnt++; big = Math.max(big, Math.abs(v)); }
    findMarks(z, cnt);
    const st = gBig ? graphStats(z) : null; { const fb = $('gFit'); if (fb) fb.hidden = !(gBig && gzOn()); }
    const sig = [cw, ch, dpr, S.mm, cyl, here, gz.sx, gz.ox, gz.sy, gz.yc, cnt, marks ? marks.hi.k + ':' + marks.lo.k : '', gBig, gSel == null ? '' : gSel, st ? st.med.toFixed(7) + st.mk : '', sum.toFixed(7), z.toFixed(7), now == null ? '-' : now.toFixed(7)].join(); if (sig === gDrawn) return; gDrawn = sig;
    if (gBig){ const key = st ? [st.n, st.hi, st.lo, st.med, st.mean, S.mm, S.grad].join() : '-'; if (key !== gStKey){ gStKey = key; fillStats(st); } }
    if (gcv.width !== Math.round(cw * dpr) || gcv.height !== Math.round(ch * dpr)){ gcv.width = Math.round(cw * dpr); gcv.height = Math.round(ch * dpr); }
    const g = gg; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, cw, ch); g.textBaseline = 'middle';
    // the scale: zero across the middle, room for at least five marks each way
    const need = Math.max(big, now == null ? 0 : Math.abs(now), S.grad * 5) * 1.12, mag = Math.pow(10, Math.floor(Math.log10(need))), top0 = [1, 2, 3, 5, 10].map(m => m * mag).find(m => m >= need - 1e-12), top = top0 / gz.sy;
    const L = 54, R = cw - 10, T0 = 44, B = ch - 20, mid = (T0 + B) / 2, Y = v => mid - lim((v - gz.yc) / top, -1, 1) * (B - T0) / 2, X = i => L + (R - L) * (i / (cyl ? GB : GB - 1) - gz.ox) * gz.sx;
    gGeo = { L, R, T0, B, top };
    const HI = '#49d17d', LO = '#6a9bff', MU = '#8b94a8';
    g.font = '700 10px Inter,sans-serif'; g.fillStyle = MU; g.textAlign = 'left'; g.fillText('INDICATION GRAPH', 10, 13);
    // the headline: how high or low it is right now
    const word = now == null ? 'Not touching' : Math.abs(now) < S.grad * .5 ? 'On zero' : (now > 0 ? '▲ High ' : '▼ Low ') + unit(Math.abs(now)) + (S.mm ? ' mm' : ' in');
    g.font = '700 15px Inter,sans-serif'; g.fillStyle = now == null ? MU : Math.abs(now) < S.grad * .5 ? '#ffffff' : now > 0 ? HI : LO; g.fillText(word, 10, 30);
    g.fillStyle = '#121826'; g.fillRect(L, T0, R - L, B - T0);
    g.lineWidth = 1; g.font = '600 10px Inter,sans-serif'; g.textAlign = 'right';
    { const step = top / 2, k0 = Math.ceil((gz.yc - top) / step - 1e-9), k1 = Math.floor((gz.yc + top) / step + 1e-9);   // grid lines every half step, round the zero line (they follow the zoom and pan)
      for (let k = k0; k <= k1; k++){ const v = k * step, major = k === 0 || Math.abs(k) === 2; if (!major && !gBig && !gzOn()) continue; const yy = Math.round(Y(v)) + .5; g.strokeStyle = !k ? '#8b94a8' : major ? '#26304a' : '#1d2740'; g.beginPath(); g.moveTo(L, yy); g.lineTo(R, yy); g.stroke(); g.fillStyle = !k ? '#ffffff' : v > 0 ? HI : LO; g.fillText(!k ? '0' : (v > 0 ? '+' : '−') + unit(Math.abs(v)), L - 5, lim(yy, T0 + 5, B - 5)); } }
    // the trace: a smooth curve (green above zero, blue below) over a soft fill down to the zero line; everything below is cut at the plot's sides so a zoomed view stays inside it
    g.save(); g.beginPath(); g.rect(L, 0, R - L, ch); g.clip();
    { const runs = []; let cur = null; for (let i = 0; i < GB; i++){ if (gbins[i] == null){ cur = null; continue; } if (!cur){ cur = []; runs.push(cur); } cur.push([X(i), Y(gbins[i] - z)]); }
      const y0 = lim(Y(0), T0, B), curve = r => { g.moveTo(r[0][0], r[0][1]); for (let i = 1; i < r.length - 1; i++) g.quadraticCurveTo(r[i][0], r[i][1], (r[i][0] + r[i + 1][0]) / 2, (r[i][1] + r[i + 1][1]) / 2); g.lineTo(r[r.length - 1][0], r[r.length - 1][1]); };
      [[T0, y0, HI, '73,209,125', true], [y0, B, LO, '106,155,255', false]].forEach(([ya, yb, col, c3, up]) => { if (yb - ya < 1) return; g.save(); g.beginPath(); g.rect(L, ya, R - L, yb - ya); g.clip();
        const gd = g.createLinearGradient(0, ya, 0, yb); gd.addColorStop(up ? 0 : 1, 'rgba(' + c3 + ',.6)'); gd.addColorStop(up ? 1 : 0, 'rgba(' + c3 + ',.04)');
        runs.forEach(r => { if (r.length < 2){ g.fillStyle = col; g.beginPath(); g.arc(r[0][0], r[0][1], 2, 0, TAU); g.fill(); return; } g.beginPath(); curve(r); g.lineTo(r[r.length - 1][0], y0); g.lineTo(r[0][0], y0); g.closePath(); g.fillStyle = gd; g.fill();
          g.beginPath(); curve(r); g.strokeStyle = col; g.lineWidth = 2.4; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); });
        g.restore(); }); }
    // where the tip is now
    const px = X(here); g.strokeStyle = 'rgba(255,255,255,.5)'; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(px, T0); g.lineTo(px, B); g.stroke(); g.setLineDash([]);
    if (now != null){ g.fillStyle = '#ffffff'; g.beginPath(); g.arc(px, Y(now), 4, 0, TAU); g.fill(); g.fillStyle = Math.abs(now) < S.grad * .5 ? '#ffffff' : now > 0 ? HI : LO; g.beginPath(); g.arc(px, Y(now), 2.4, 0, TAU); g.fill(); }
    gHit = [];
    if (marks){
      [[marks.hi, HI, 'H'], [marks.lo, LO, 'L']].forEach(([m, col, ch1]) => { if (X(m.k) < L - 1 || X(m.k) > R + 1) return; const x = lim(X(m.k), L + 8, R - 8), y = Y(m.v), ly = ch1 === 'H' ? Math.max(T0 + 8, y - 14) : Math.min(B - 8, y + 14);
        gHit.push({ k: m.k, x: X(m.k), y, r: 9 }, { k: m.k, x, y: ly, r: 9 }); g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); g.arc(X(m.k), y, 4.5, 0, TAU); g.stroke();
        g.fillStyle = col; g.beginPath(); g.arc(x, ly, 7, 0, TAU); g.fill(); g.fillStyle = '#06101c'; g.font = '800 9px Inter,sans-serif'; g.textAlign = 'center'; g.fillText(ch1, x, ly + .5); });
      g.font = '700 10px Inter,sans-serif'; g.textAlign = 'right'; g.fillStyle = LO; const lt = 'L ' + sgn(marks.lo.v); g.fillText(lt, cw - 40, 13); g.fillStyle = HI; g.fillText('H ' + sgn(marks.hi.v), cw - 48 - g.measureText(lt).width, 13);
    }
    if (gBig){
      g.font = '600 10px Inter,sans-serif'; g.textAlign = 'right'; g.lineWidth = 1;
      
      if (st){
        const MD = '#f5b942', ym = Y(st.med); g.strokeStyle = MD; g.lineWidth = 1.5; g.setLineDash([7, 4]); g.beginPath(); g.moveTo(L, ym); g.lineTo(R, ym); g.stroke(); g.setLineDash([]);
        g.fillStyle = MD; g.font = '700 11px Inter,sans-serif'; g.textAlign = 'right'; g.fillText('MEDIAN ' + sgn(st.med), R - 6, ym + (ym - T0 < 18 ? 12 : -9));
        const mx = X(st.mk), my = Y(gbins[st.mk] - z), by = my - 16 < T0 + 8 ? my + 16 : my - 16; gHit.push({ k: st.mk, x: mx, y: my, r: 9 }, { k: st.mk, x: mx, y: by, r: 9 });
        g.strokeStyle = MD; g.lineWidth = 1.5; g.beginPath(); g.moveTo(mx, my - 5.5); g.lineTo(mx + 5.5, my); g.lineTo(mx, my + 5.5); g.lineTo(mx - 5.5, my); g.closePath(); g.stroke();
        g.fillStyle = MD; g.beginPath(); g.arc(mx, by, 7, 0, TAU); g.fill(); g.fillStyle = '#06101c'; g.font = '800 9px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('M', mx, by + .5);
      }
    }
    if (gSel != null && gbins[gSel] != null){ const sx = X(gSel), sy = Y(gbins[gSel] - z); g.strokeStyle = '#ffffff'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 8.5, 0, TAU); g.stroke(); }
    g.restore();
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
      if (cyl){ sp.round.rotation.x = -ang * D2R; sp.round.position.x = S.x; shaft.updateMatrixWorld(true); v3.set(0, .81, 0); sp.round.localToWorld(v3); behind = (v3.y + .5) * (camera.position.y - v3.y) + v3.z * (camera.position.z - v3.z) < 0; }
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

  /* grit: dark specks on the tip and on the work under it, for the tutorial's cleaning steps. Wiping fades them out; while they are there the readings are a little high. */
  const dirtMat = new T.MeshStandardMaterial({ color: 0x1b1812, roughness: 1, metalness: 0 });
  const mkDirt = (n, spread, r, flat) => { const g = new T.Group(); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++){ const m = new T.Mesh(new T.SphereGeometry(r * (.6 + rnd() * .9), 8, 6), dirtMat); const a = rnd() * 6.283, d = spread * (.25 + rnd() * .75); m.position.set(Math.cos(a) * d, flat ? r * .5 : -.05 - rnd() * .04, Math.sin(a) * d); if (flat) m.scale.y = .45; g.add(m); } g.visible = false; g.scale.setScalar(.001); scene.add(g); return g; };
  const dirtTipG = mkDirt(10, .075, .011, false), dirtTopG = mkDirt(16, .5, .02, true), bp = new T.Vector3();
  function dirtTick(){ [[dirtTipG, S.dirt.tip], [dirtTopG, S.dirt.top]].forEach(([g, on]) => { const k = g.scale.x, t = on ? 1 : 0; if (Math.abs(k - t) > .004 || g.visible !== (k > .01)){ const n = Math.abs(k - t) < .02 ? t : k + (t - k) * .22; g.scale.setScalar(Math.max(.001, n)); g.visible = n > .01; } });
    if (dirtTipG.visible || dirtTopG.visible){ (S.type === 'lever' ? lball : ball).getWorldPosition(bp); dirtTipG.position.copy(bp); dirtTopG.position.set(bp.x, 0, bp.z); } }

  /* ---------- keeping the picture in step with the state ---------- */
  let typeShown = null, typeT = 0;
  function sync(){
    const w = W(), pp = p(), tipFree = -S.pre;                                  // the plunger's free tip position, with the work's top at 0
    const lever = S.type === 'lever', tv = tapVis(), tipPoint = tipFree + pp + tv, tipY = tipPoint + .075;   // the ball rests on the work: its center a ball radius above
    if (typeShown !== S.type){   // plunger <-> lever: the old indicator dissolves out and the new one builds in (the same dissolve as the work piece)
      const first = typeShown === null, oldT = typeShown, oldG = oldT === 'lever' ? leverG : ind, newG = lever ? leverG : ind; typeShown = S.type;
      if (first){ ind.visible = !lever; leverG.visible = lever; }
      else { [ind, leverG].forEach(g => { if (g.userData.dz) g.userData.dz.cancel(); }); oldG.visible = true; newG.visible = true;   // (a quick toggle never leaves a half-built copy behind)
        clearTimeout(typeT); typeT = setTimeout(() => { if (typeShown === S.type){ ind.visible = S.type !== 'lever'; leverG.visible = S.type === 'lever'; } }, 1500);
        Dissolve.out(oldG, { cells: 30, ms: 520, frame: () => {}, done: () => { if (typeShown !== oldT) oldG.visible = false; } }); Dissolve.in(newG, { cells: 30, ms: 520, frame: () => {} }); }
    }
    if (!lever){
      ind.position.set(0, tipFree + .08 + 1.3 + 1.2, 0); const bodyY = ind.position.y;
      ball.position.set(0, tipY + .005 - bodyY, 0); const stemLen = Math.max(.2, -1.2 - (ball.position.y + .24)); stem.scale.set(1, stemLen, 1); stem.position.y = ball.position.y + .24 + stemLen / 2;
      sleeve.position.y = -1.2 - .25 + .02; cap.position.y = 1.46 + pp + tv;     // the cap on top rises with the spindle
    } else {
      // the stylus swings about the pivot in the nose; the body stays put while the ball follows the work
      const sa = S.sty * D2R, px = -STY * Math.cos(sa), py = tipFree + .075 + STY * Math.sin(sa);
      leverG.position.set(px, py, 0); stylus.rotation.z = Math.atan2(tipY - py, -px);
    }
    hw.placeStand(lever ? leverG.position.y + .02 : ind.position.y - 1.43, lever ? leverG.position.x - 2.72 : 0, lever);
    if (sync.t !== S.type){ sync.t = S.type; if (lever){ controls.target.set(-1.35, .2, 0); camera.position.set(-.9, 5.5, 4.15); } else { controls.target.set(0, 1.1, 0); camera.position.set(0, 1.57, 15); } }   // the camera follows when the type changes
    lFaceG.rotation.z = -(S.bz - 180) * D2R; lNeedle.rotation.z = -(pp / perRev() - .5) * TAU;   // (the lever's needle rests at the bottom: zeroed at half a turn of preload, the numbers stand upright)
    faceG.rotation.z = -S.bz * D2R;
    drawMap(pp / perRev()); needle.rotation.z = -(pp / perRev()) * TAU; cNeedle.rotation.z = -(pp / perRev() / 5) * TAU;
    if (workShown === null) showWork(false);
    block.position.x = -S.x; shaft.position.x = -S.x; centers.position.x = -S.x; shaft.rotation.x = S.ang * D2R;
    drawBand();
  }
  let last = performance.now(), uiT = 0;
  // the motion and the peak tracking run on a timer, the drawing on animation frames (a hidden page still turns the shaft)
  /* ---------- auto sweep: the machine runs the whole pass at a steady speed (a surface check along the block, or a runout check of one full turn of the shaft) ----------
     It lifts the tip, puts the work where the pass begins (a lever indicator only drags one way, so it starts at the far end), lowers the tip to a good preload so the
     needle stays on the dial, then moves or turns the work and reports the high, low and swing. Touching any control of the work, or the button again, stops it. */
  const SWEEP_SPEED = .8, SWEEP_RPM = 20, LEN_SPEED = .45, LEN_RPM = 90;
  function sweepRange(){ const w = W(); let mn = 1e9, mx = -1e9; if (w.type === 'surface'){ for (let x = -RANGE; x <= RANGE; x += .01){ const v = dev(x, 0); mn = Math.min(mn, v); mx = Math.max(mx, v); } } else for (let a = 0; a < 360; a += 2){ const v = dev(S.x, a); mn = Math.min(mn, v); mx = Math.max(mx, v); } return [mn, mx]; }
  function rangeOver(w){ let mn = 1e9, mx = -1e9; for (let x = w[0]; x <= w[1] + 1e-9; x += .1) for (let a = 0; a < 360; a += 3){ const v = dev(x, a); mn = Math.min(mn, v); mx = Math.max(mx, v); } return [mn, mx]; }
  function startSweep(){
    S.nz = { a: (Math.random() < .5 ? -1 : 1) * S.grad * (.5 + 1.5 * Math.random()), p: Math.random() * 6.28 };   // (no two sweeps read the same: a fraction of one dial mark, whatever the dial's size)
    const w = W(), cyl = w.type === 'cyl', len = cyl && LEN.m !== 'spot', win = lenWin(), r = len ? rangeOver(win) : sweepRange(), lever = S.type === 'lever';
    S.spin = false; if (lever) S.dir = 1;
    S.sweepMsg = '';
    S.sweep = { type: S.type, work: S.work, stage: 'lift', cyl, len, win, bins: {}, lift: -.02, pre: pmax() * .45 - (r[0] + r[1]) / 2, x0: lever ? RANGE : -RANGE, xDir: lever ? -1 : 1, acc: 0, a0: S.ang, rpm0: S.rpm };
  }
  function stopSweep(msg){ const s = S.sweep; if (!s) return; S.sweep = null; S.spin = false; S.rpm = s.rpm0; S.sweepMsg = msg || ''; }
  function sweepStep(dt){
    const s = S.sweep; if (s.type !== S.type || s.work !== S.work){ stopSweep(''); return; }
    const ease = (c, to, k) => c + (to - c) * Math.min(1, dt * k);
    if (s.stage === 'lift'){ S.pre = ease(S.pre, s.lift, 9); if (Math.abs(S.pre - s.lift) < .0004){ S.pre = s.lift; if (!s.cyl){ S.x = S.lastX = s.x0; } else if (s.len){ S.x = S.lastX = s.win[0]; } s.stage = 'lower'; } }
    else if (s.stage === 'lower'){ S.pre = ease(S.pre, s.pre, 7); if (Math.abs(S.pre - s.pre) < .00005){ S.pre = s.pre; S.hi = S.lo = null; clearRun(); S.run = true; s.stage = 'run'; s.a0 = S.ang; s.acc = 0; if (s.cyl){ S.rpm = s.len ? LEN_RPM : SWEEP_RPM; S.spin = true; } } }
    else if (s.stage === 'run' && s.len){ S.x = Math.min(s.win[1], S.x + LEN_SPEED * dt); if (touching() && !digging() && !tapping()){ const v = signed(), k = Math.floor((S.x - s.win[0]) / .25), q = s.bins[k] || (s.bins[k] = { hi: v, lo: v }); q.hi = Math.max(q.hi, v); q.lo = Math.min(q.lo, v); } if (S.x >= s.win[1]) finishSweep(); }
    else if (s.stage === 'run' && !s.cyl){ S.x += s.xDir * SWEEP_SPEED * dt; if (S.x * s.xDir >= RANGE){ S.x = s.xDir * RANGE; finishSweep(); } }
  }
  function finishSweep(){
    const s = S.sweep; if (!s) return; const cyl = s.cyl, hi = S.hi, lo = S.lo; stopSweep('');
    if (cyl){ for (let k = 0; k < GB; k++){ const h = dev(S.x, k * 360 / GB) + S.pre; gbins[k] = h > 0 ? lim(h, 0, pmax()) : null; } gDrawn = ''; }   // (a finished pass has the whole graph: the first tick of a turn can skip a degree or two, which would leave a hole and the practice waiting for it)
    if (s.len){ let worst = null; Object.keys(s.bins).forEach(k => { const q = s.bins[k], t = q.hi - q.lo; if (!worst || t > worst.t) worst = { t, k: +k }; }); const at = x => (x + RANGE + .1).toFixed(2);
      S.sweepMsg = hi == null ? 'The tip never touched the work.' : 'Done, ' + at(s.win[0]) + ' to ' + at(s.win[1]) + ' in from the left end: high ' + sgn(hi) + ', low ' + sgn(lo) + ', total runout over that length ' + unit(hi - lo) + (S.mm ? ' mm.' : ' in.') + (worst && Object.keys(s.bins).length > 1 ? ' The most in any quarter inch is ' + unit(worst.t) + ' near ' + at(s.win[0] + worst.k * .25 + .125) + ' in.' : ''); return; }
    S.sweepMsg = hi == null ? 'The tip never touched the work.' : 'Done. High ' + sgn(hi) + ', low ' + sgn(lo) + ', ' + (cyl ? 'circular runout at this spot (TIR) ' : 'surface runout (TIR, high minus low) ') + unit(hi - lo) + (S.mm ? ' mm.' : ' in.') + (cyl ? ' That is one spot on the shaft: slide along it and sweep again to check other places.' : ' Along a flat surface this is how far the surface rises and falls under the tip: the high end minus the low end.');
  }
  function tick(dt){
    const now = performance.now();
    if (S.sweep) sweepStep(dt);
    let dAng = S.ang - S.lastAng;
    if (S.type === 'lever' && S.dir !== 1) S.dir = 1;
    if (S.spin && W().type === 'cyl'){ dAng = S.dir * S.rpm * 6 * dt; S.ang = ((S.ang + dAng) % 360 + 360) % 360; if (S.type === 'lever' && S.dir !== 1){ S.digUntil = now + 300; lvWarn(); }
      if (S.sweep && S.sweep.stage === 'run' && !S.sweep.len){ S.sweep.acc += Math.abs(dAng); if (S.sweep.acc >= 360){ S.ang = S.sweep.a0; dAng = 0; track(); finishSweep(); } } }
    if (S.type === 'lever' && W().type === 'surface' && S.x - S.lastX > 1e-4){ S.digUntil = now + 500; lvWarn(); }   // dragged the wrong way
    { const now = performance.now(); if (S.lastPre != null && Math.abs(S.pre - S.lastPre) > 1e-7){ preMovedAt = now; if (S.run){ S.pLo = S.pHi = null; S.hi = S.lo = null; gbins.fill(null); gDrawn = ''; } } S.lastPre = S.pre; preMoving = now - preMovedAt < 250; }   // (moving the indicator down or up changes the preload: that is not runout, so no high/low or orange band is collected while it moves)
    graphTrack(dAng); if (!tapping()) runTrack(dAng); S.lastX = S.x; S.lastAng = S.ang; if (digging()) S.sawDig = true; track();
    if (!tapSeen && !tapping()){ tapSeen = true; S.taps = (S.taps || 0) + 1; if (S.stuck) S.stickOff = (S.stickOff || 0) + 3 * S.grad; }   // (a worn or sticking indicator does not return to the same mark: here it stays 3 marks off, for the tutorial)
  }
  setInterval(() => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; tick(dt); }, 16);
  const glide = window.__glide(S, { x: 'lin', pre: 'lin', bz: 'deg' });
  let tapDrawn = false;
  function numbers(){ const v = signed(); $('cNow').textContent = touching() ? sgn(v) : '—'; $('cNowN').textContent = touching() ? (v / S.grad).toFixed(1).replace(/^-(0\.0)$/, '$1') + ' div' : 'not touching'; }
  function loop(now){ adaptDpr(now); dirtTick(); glide(moving => { sync(); if (moving) numbers(); }); if (tapping() || tapDrawn){ tapDrawn = tapping(); sync(); } drawGraph(); if (now - uiT > 90){ uiT = now; ui(); } controls.update(); if (sv) sv.step(); camera.updateMatrixWorld(); placeMarks(); renderer.render(scene, camera); requestAnimationFrame(loop); }
  // the high and low the needle has reached since the last reset (the swing is the runout when the work spins)
  function track(){ if (!touching() || digging() || tapping() || preMoving) return; const v = signed(); S.hi = S.hi == null ? v : Math.max(S.hi, v); S.lo = S.lo == null ? v : Math.min(S.lo, v); }

  /* ---------- ui ---------- */
  const unit = v => S.mm ? (v * 25.4).toFixed(4) : v.toFixed(4), sgn = v => (v >= 0 || +unit(Math.abs(v)) === 0 ? '+' : '−') + unit(Math.abs(v));
  function ui(){
    { const wr = $('wipeRow'); if (wr){ const any = S.dirt.tip || S.dirt.top; if (wr.hidden === any) wr.hidden = !any; $('wipeTip').disabled = !S.dirt.tip; $('wipeTop').disabled = !S.dirt.top; } }
    { const label = S.type === 'lever' ? 'Tap the stylus' : 'Tap the plunger', b = $('tapBtn'); if (b.textContent !== label) b.textContent = label; }
    const w = W(), pp = p(), v = signed();
    numbers();
    const R = S.run ? runInfo() : null, units = S.mm ? 'millimeters' : 'inches';
    if (S.run){ $('cHi').textContent = R ? sgn(S.pHi - zeroAt()) : '—'; $('cLo').textContent = R ? sgn(S.pLo - zeroAt()) : '—'; $('cTir').textContent = R ? unit(R.tir) : '—'; $('cTirN').textContent = !R ? units : units + ' · ' + (R.turns >= 1 ? R.turns.toFixed(2) + ' turns' : (R.tir / S.grad).toFixed(1) + ' marks'); }
    else { $('cHi').textContent = S.hi == null ? '—' : sgn(S.hi); $('cLo').textContent = S.lo == null ? '—' : sgn(S.lo); $('cTir').textContent = S.hi == null ? '—' : unit(S.hi - S.lo); $('cTirN').textContent = units; }
    $('cHi').previousElementSibling.textContent = S.run ? 'High end' : 'High'; $('cHi').nextElementSibling.textContent = S.run ? 'green line' : 'since reset';
    $('cLo').previousElementSibling.textContent = S.run ? 'Low end' : 'Low'; $('cLo').nextElementSibling.textContent = S.run ? 'blue line' : 'since reset';
    $('cTir').previousElementSibling.textContent = S.run ? (w.type === 'surface' ? 'Surface runout (TIR)' : LEN.m !== 'spot' ? 'Total runout (TIR)' : 'Circular runout (TIR)') : 'Swing (high − low)';
    $('runBtn').textContent = S.run ? 'Runout mode: on' : 'Runout mode: off'; $('runBtn').classList.toggle('on', S.run); $('runBtn').setAttribute('aria-pressed', S.run); $('runRst').disabled = !S.run;
    $('runN').textContent = !S.run ? 'Turn it on and every dial mark the needle reaches is colored, with the runout added up for you.'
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
    $('dirBtn').hidden = S.type !== 'lever'; $('dirBtn').textContent = S.type === 'lever' ? 'Turn: forward only' : 'Turn: ' + (S.dir === 1 ? 'forward' : 'reverse');
    $('workNote').textContent = w.note + (S.reveal ? ' True swing ' + (w.type === 'surface' ? 'along the whole block: ' : 'here: ') + unit(trueSwing()) + (S.mm ? ' mm.' : ' in.') : '');
    $('spinRow').hidden = $('rpmLbl').hidden = $('angLbl').hidden = w.type !== 'cyl'; $('lenRow').hidden = w.type !== 'cyl'; { const wn = lenWin(), f = v => (v + RANGE + .1).toFixed(2) + ' in'; $('lenSl').hidden = LEN.m !== 'range'; $('lenAv').textContent = f(LEN.a); $('lenBv').textContent = f(LEN.b);
      document.querySelectorAll('#lenSeg button').forEach(b => b.classList.toggle('on', b.dataset.l === LEN.m)); $('lenN').textContent = LEN.m === 'spot' ? 'Runout at the one spot under the tip. Slide along the shaft to check another place.' : LEN.m === 'range' ? 'The amber rings mark the stretch (measured from the left end of the shaft). The auto sweep turns the shaft while the tip travels the whole stretch.' : 'The auto sweep turns the shaft while the tip travels from one end to the other.'; updLen(); } $('spinBtn').textContent = S.spin ? 'Stop it' : 'Spin it'; $('angR').disabled = S.spin; $('rpmR').disabled = false;
    document.body.classList.toggle('auto-run', !!S.sweep);   // (the side panel keeps still while the machine sweeps: js/stillpanel.js)
    { const sb = $('sweepBtn'), t = S.sweep ? 'Stop the sweep' : w.type === 'cyl' ? (LEN.m === 'spot' ? 'Auto sweep: one full turn' : 'Auto sweep: along the length') : 'Auto sweep the block'; if (sb.textContent !== t) sb.textContent = t; sb.setAttribute('aria-pressed', String(!!S.sweep)); { const ha = $('hudAuto'); if (ha){ ha.setAttribute('aria-pressed', String(!!S.sweep)); ha.classList.toggle('on', !!S.sweep); const tp = S.sweep ? 'Stop the auto measure\nThe machine is sweeping the part. Press to stop it.' : 'Auto measure\nRuns the whole pass for you at a steady speed. Touch the part or press it again to stop.'; if (ha.getAttribute('data-tip') !== tp) ha.setAttribute('data-tip', tp); } }
      $('sweepN').textContent = S.sweep ? (S.sweep.stage === 'run' ? (S.sweep.len ? 'Turning the shaft while the tip travels along it…' : S.sweep.cyl ? 'Turning the shaft once…' : 'Sliding the block along under the tip…') : 'Lifting the tip, then lowering it to a good preload…') : S.sweepMsg || (w.type === 'cyl' ? 'The machine puts the tip down, turns the shaft one full turn at a steady speed and reports high, low and the circular runout (TIR) at that spot.' : 'The machine puts the tip down and runs the whole block under it at a steady speed, then reports high, low and swing.'); }
    $('xR').value = Math.round(S.x * 1000); $('hR').value = Math.round(S.pre * 10000); $('bR').value = Math.round(((S.bz + (S.type === 'lever' ? 0 : 180)) % 360 + 360) % 360 * 10 - 1800); $('angR').value = Math.round(S.ang); $('rpmR').value = S.rpm;
    $('uBtn').textContent = S.mm ? 'mm' : 'in'; $('revBtn').classList.toggle('on', S.reveal);
    $('hint').textContent = performance.now() < blkUntil ? blkMsg : !LKS.base ? 'The magnetic base is OFF, so the stand is loose. Turn it ON before you read.' : touching() && !LKS.clamp && S.type !== 'lever' ? 'The indicator clamp is loose: the indicator can slip. Lock it before you read.' : touching() && digging() ? 'The stylus is digging in. A lever indicator only drags one way: reverse the direction.' : !touching() ? 'Bring the indicator down until the needle moves, then zero the bezel. Drag to orbit, scroll to zoom.' : w.type === 'cyl' ? 'Turn the shaft by hand, slowly and steadily, and watch the needle swing: high minus low is the runout.' : 'You move the part, never the indicator: slide it by hand, slowly and very steadily, side to side under the ' + (S.type === 'lever' ? 'stylus' : 'plunger') + '. High minus low is how flat it is.';
  }

  /* ---------- controls ---------- */
  const reset = () => { S.hi = S.lo = null; };
  const slideLocked = () => LKS.slide && W().type === 'cyl';
  /* (a lever indicator can only be dragged with its stylus trailing: while it touches, the other way is refused) */
  function set(k, v){ if (k === 'x'){ if (slideLocked()){ blocked('slide'); return; } const nx = lim(v, -RANGE, RANGE); if (S.type === 'lever' && W().type === 'surface' && nx > S.x + 1e-9 && touching()){ lvWarn(); ui(); return; } S.x = nx; } else if (k === 'pre') S.pre = lim(v, -.05, .15); else if (k === 'bz') S.bz = ((v % 360) + 360) % 360; ui(); }
  $('xR').addEventListener('input', e => set('x', +e.target.value / 1000)); $('hR').addEventListener('input', e => { if (LKS.post){ blocked('post'); ui(); return; } set('pre', +e.target.value / 10000); });
  $('bR').addEventListener('input', e => { if (LKS.bezel){ blocked('bezel'); ui(); return; } S.bz = (((+e.target.value) / 10 + (S.type === 'lever' ? 180 : 0)) % 360 + 360) % 360; reset(); ui(); });
  $('angR').addEventListener('input', e => { S.ang = +e.target.value; ui(); }); $('rpmR').addEventListener('input', e => { S.rpm = +e.target.value; });
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const ax = n.dataset.ax, d = +b.dataset.d; if (ax === 'x') set('x', S.x + d / 1000); else if (LKS.fine) blocked('fine'); else set('pre', S.pre + d / 10000); }));
  $('spinBtn').addEventListener('click', () => { stopSweep(''); S.spin = !S.spin; ui(); });
  document.querySelectorAll('#lenSeg button').forEach(b => b.addEventListener('click', () => { stopSweep(''); LEN.m = b.dataset.l; ui(); }));
  [['lenA', 'a'], ['lenB', 'b']].forEach(([id, k]) => $(id).addEventListener('input', () => { stopSweep(''); LEN[k] = +$(id).value / 1000; ui(); }));
  $('lenA').value = LEN.a * 1000; $('lenB').value = LEN.b * 1000;
  $('sweepBtn').addEventListener('click', () => { if (S.sweep) stopSweep('Stopped.'); else startSweep(); ui(); });
  // the HUD's own Auto measure button (js/hudstd.js moves it to the top left beside the panel buttons): the same auto sweep as the panel button
  { const bar = document.querySelector('.cvs'), ab = document.createElement('button'); ab.type = 'button'; ab.className = 'ib'; ab.id = 'hudAuto'; ab.setAttribute('aria-label', 'Auto measure'); ab.setAttribute('aria-pressed', 'false');
    ab.setAttribute('data-tip', 'Auto measure\nRuns the whole pass for you at a steady speed. Touch the part or press it again to stop.'); ab.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i>'; if (bar) bar.insertBefore(ab, bar.firstChild);
    ab.addEventListener('click', () => $('sweepBtn').click()); }
  ['xR', 'hR', 'angR', 'rpmR'].forEach(id => $(id).addEventListener('input', () => stopSweep('')));
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', () => stopSweep('')));
  $('dirBtn').addEventListener('click', () => stopSweep(''));
  $('typeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.type = b.dataset.t; [...$('typeSeg').children].forEach(x => x.classList.toggle('on', x === b)); S.spin = false; S.digUntil = 0; S.bz = S.type === 'lever' ? 179.99 : 0; reset(); clearRun(); drawFace(); ui(); });
  $('dirBtn').addEventListener('click', () => { if (S.type === 'lever'){ S.dir = 1; lvWarn(); ui(); return; } S.dir = -S.dir; reset(); ui(); });   // (a lever indicator only turns the one safe way)
  $('tapBtn').addEventListener('click', () => { tap(); tapDrawn = true; });
  $('wipeTip').addEventListener('click', () => { S.dirt.tip = false; ui(); });
  $('wipeTop').addEventListener('click', () => { S.dirt.top = false; ui(); });
  $('zeroBtn').addEventListener('click', () => { if (window.__noZeroBtn){ blkMsg = 'In the lesson, turn the bezel by hand: click the black ring round the dial and drag it.'; blkUntil = performance.now() + 3200; setTimeout(ui, 3250); ui(); return; } if (LKS.bezel){ blocked('bezel'); return; } S.bz = (p() / perRev() * 360) % 360; if (touching()){ gRef = p(); gBz = S.bz; } reset(); ui(); });
  $('rstBtn').addEventListener('click', () => { reset(); clearRun(); ui(); });
  $('runBtn').addEventListener('click', () => { S.run = !S.run; clearRun(); ui(); });
  $('runRst').addEventListener('click', () => { clearRun(); ui(); });
  $('revBtn').addEventListener('click', () => { S.reveal = !S.reveal; ui(); });
  $('numSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.num = b.dataset.n; [...$('numSeg').children].forEach(x => x.classList.toggle('on', x === b)); drawFace(); ui(); });
  $('gradSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.grad = +b.dataset.g; [...$('gradSeg').children].forEach(x => x.classList.toggle('on', x === b)); S.bz = S.type === 'lever' ? 179.99 : 0; reset(); clearRun(); drawFace(); ui(); });
  $('workSel').innerHTML = WORKS.map((w, i) => '<option value="' + i + '">' + w.name + '</option>').join('');
  /* the hologram beside the open Work list (js/holo.js): the highlighted sample turns slowly so you can see what will be loaded */
  if (window.__holo) window.__holo.attach({ THREE: T, select: $('workSel'),
    caption: v => { const w = WORKS[+v]; return w ? [w.name, w.type === 'cyl' ? 'A round part held between two centers' : 'A block to slide under the tip'] : ['', '']; },
    build: v => { const w = WORKS[+v]; if (!w) return null; const g = new T.Group();
      if (w.type !== 'cyl'){ g.add(new T.Mesh(new T.BoxGeometry(4.6, .9, 1.6))); return g; }
      const sh = new T.Mesh(new T.CylinderGeometry(.5, .5, 4.6, 48)); sh.rotation.z = Math.PI / 2; g.add(sh);
      [-1, 1].forEach(d => { const c = new T.Mesh(new T.ConeGeometry(.3, .5, 24)); c.rotation.z = d * Math.PI / 2; c.position.x = d * 2.55; g.add(c); const b = new T.Mesh(new T.BoxGeometry(.78, 1.12, 1.05)); b.position.set(d * 3.2, -.4, 0); g.add(b); });
      const base = new T.Mesh(new T.BoxGeometry(8.2, .16, 1.4)); base.position.set(0, -1.1, 0); g.add(base); return g; } });
  $('workSel').addEventListener('change', e => { if (LKS.vise){ e.target.value = S.work; blocked('vise'); return; } S.work = +e.target.value; showWork(true); lockUi(); S.spin = false; S.x = 0; reset(); clearRun(); ui(); });
  const tu = () => { S.mm = !S.mm; ui(); }; $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });
  // the stylus angle: up and down only, by the slider or by dragging the stylus itself
  const STMIN = 6, STMAX = 40, setSty = v => { S.sty = lim(v, STMIN, STMAX); ui(); };
  $('sAng').addEventListener('input', e => { if (LKS.clamp){ blocked('clamp'); ui(); return; } setSty(+e.target.value); });
  const ray = new T.Raycaster(), onStylus = e => { if (S.type !== 'lever') return false; const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); return ray.intersectObject(stylus, true).length > 0; };
  let grab = null;
  gl.addEventListener('pointerdown', e => { if (e.button !== 0 || !onStylus(e)) return; if (LKS.clamp){ blocked('clamp'); return; } grab = { y: e.clientY, a: S.sty, id: e.pointerId }; controls.enabled = false; try { gl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }, true);
  gl.addEventListener('pointermove', e => { if (grab) setSty(grab.a + (grab.y - e.clientY) * .25); else if (!e.buttons) renderer.domElement.style.cursor = onStylus(e) ? 'ns-resize' : ''; });
  const drop = () => { if (grab){ grab = null; controls.enabled = true; } };
  gl.addEventListener('pointerup', drop); gl.addEventListener('pointercancel', drop); gl.addEventListener('lostpointercapture', drop);
  // dragging the work itself moves it: the block (and the vise) slides under the tip; the shaft slides sideways and turns when dragged up or down
  let wgrab = null;
  const rayAt = e => { const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); };
  const objShown = o => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const workOf = o => { for (let p = o; p; p = p.parent) if (p === block || p === shaft || p === centers) return p; return null; };
  const pickWork = e => { rayAt(e); const hits = ray.intersectObjects(scene.children, true); for (const h of hits){ const o = h.object; if (!objShown(o) || o.isSprite || o.isLine || o.isPoints) continue; return workOf(o) ? h : null; } return null; };
  const planeX = (e, y) => { rayAt(e); const v = new T.Vector3(); return ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), -y), v) ? v.x : null; };
  gl.addEventListener('pointerdown', e => { if (e.button !== 0 || grab || wgrab || onStylus(e)) return; const h = pickWork(e); if (!h) return; const x0 = planeX(e, h.point.y); if (x0 === null) return;
    wgrab = { x0, y: h.point.y, sx: S.x, cy: e.clientY, a0: S.ang, cyl: W().type === 'cyl' }; controls.enabled = false; if (S.sweep) stopSweep(''); S.spin = false; try { gl.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); }, true);
  let hoverT = 0;
  gl.addEventListener('pointermove', e => { if (wgrab){ const x1 = planeX(e, wgrab.y); if (x1 !== null && !slideLocked()) set('x', wgrab.sx - (x1 - wgrab.x0)); if (wgrab.cyl){ const na = ((wgrab.a0 + (e.clientY - wgrab.cy) * .5) % 360 + 360) % 360; if (S.type === 'lever' && touching() && ((na - S.ang + 540) % 360) - 180 < 0){ lvWarn(); } else { S.ang = na; S.lastAng = S.ang; } ui(); } gl.style.cursor = 'grabbing'; return; }
    if (e.buttons || grab) return; const t = performance.now(); if (t - hoverT < 80) return; hoverT = t; if (!onStylus(e)) gl.style.cursor = pickWork(e) ? 'grab' : ''; });
  const dropWork = () => { if (wgrab){ wgrab = null; controls.enabled = true; gl.style.cursor = ''; } };
  gl.addEventListener('pointerup', dropWork); gl.addEventListener('pointercancel', dropWork); gl.addEventListener('lostpointercapture', dropWork);
  /* ---------- clamps: every screw on the stand, the dial and the vise can be locked and unlocked ----------
     Click a knob in the 3D view (or use the Clamps list). A locked screw is tight: the adjustment it holds will not move. The bezel also turns by hand: drag the black ring round the dial. */
  const LKR = { bezel: [hw.locks.bezel], post: [hw.locks.post], fine: [hw.locks.fine], clamp: [hw.locks.clamp], base: [hw.locks.base], slide: [] };
  { // the test indicator's own bezel clamp: a small knurled screw on the rim of the case, at two o'clock
    const lcG = new T.Group(); head.add(lcG); lcG.rotation.z = -52 * D2R;
    const bx = new T.Mesh(new T.BoxGeometry(.2, .16, .22), chrome2); bx.position.set(0, DR * .93, .04); lcG.add(bx);
    const sh = new T.Mesh(new T.CylinderGeometry(.034, .034, .2, 16), bright); sh.position.set(0, DR * .93 + .13, .04); lcG.add(sh);
    const kb = new T.Mesh(hw.knurl(.1, .1, 22, .014), bright); kb.rotation.x = -Math.PI / 2; kb.position.set(0, DR * .93 + .27, .04); lcG.add(kb);
    LKR.bezel.push({ g: lcG, k: kb });
  }
  { // the vise's knob
    LKR.vise = [{ g: block, k: viseKnob, only: [viseKnob] }];
  }
  const lkMesh = []; Object.keys(LKR).forEach(key => LKR[key].forEach(it => { (it.only || [it.g]).forEach(root => root.traverse(o => { if (o.isMesh){ o.userData.lk = key; lkMesh.push(o); } })); }));
  const visibleUp = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const LKN = { bezel: 'the bezel clamp', post: 'the post clamp', fine: 'the fine adjuster', clamp: 'the indicator clamp', base: 'the magnetic base', vise: 'the vise', slide: 'the slide position' };
  const LKW = { bezel: 'The bezel is locked: unlock the bezel clamp to turn it.', post: 'The post clamp is locked: unlock it to move the arm up or down.', fine: 'The fine adjuster is locked: unlock it to use the fine steps.', clamp: 'The indicator clamp is locked: unlock it to tilt the stylus.', vise: 'The vise is tight on the part: unlock it to change the part.', slide: 'The position is locked: unlock the slide position to move the tip along the shaft. You can still turn the shaft.' };
  function blocked(key){ blkMsg = LKW[key]; blkUntil = performance.now() + 2600; setTimeout(ui, 2650); ui(); LKR[key].forEach(it => spinKnob(it, 0, true)); }
  function spinKnob(it, tight, wiggle){   // turn the knob a little more than a quarter turn when it is tightened or loosened; a locked one just shivers
    const o = it.k, abs = o.isGroup, from = o.rotation.z, to = abs ? (tight ? -1.05 : 1.05) : (wiggle ? .35 : (tight ? 1.6 : -1.6)), t0 = performance.now(); let last = 0;
    if (o.userData.sp) o.userData.sp.cancel = true; const me = o.userData.sp = {};
    (function f(){ if (me.cancel) return; const q = Math.min(1, (performance.now() - t0) / (wiggle ? 200 : 280)), e = wiggle ? Math.sin(q * Math.PI * 2) * (1 - q) : q * q * (3 - 2 * q);
      if (abs) o.rotation.z = from + (to - from) * e; else { o.rotateZ((e - last) * to); last = e; } if (q < 1) requestAnimationFrame(f); else if (wiggle && !abs) o.rotateZ(-last * to); })();
  }
  // a locked screw glows red in the 3D view: a soft red halo sprite sits on each knob and shows while that clamp is locked (the magnetic base is a switch, not a clamp, so it has none)
  const lkHalo = {}, haloTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, "rgba(255,70,55,.9)"); r.addColorStop(.45, "rgba(255,60,50,.45)"); r.addColorStop(1, "rgba(255,50,40,0)"); g.fillStyle = r; g.fillRect(0, 0, 128, 128); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  function haloFor(key){ if (lkHalo[key]) return lkHalo[key]; const list = (LKR[key] || []).map(it => it.k).filter(Boolean); if (!list.length) return (lkHalo[key] = []);
    lkHalo[key] = list.map(k => { k.updateMatrixWorld(true); const bx = new T.Box3().setFromObject(k), sz = bx.getSize(new T.Vector3()), d = Math.max(sz.x, sz.y, sz.z) * 1.7, ws = new T.Vector3().setFromMatrixScale(k.matrixWorld), c = bx.getCenter(new T.Vector3());
      const sp = new T.Sprite(new T.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, toneMapped: false, blending: T.AdditiveBlending })); sp.visible = false; sp.renderOrder = 8; k.add(sp); k.worldToLocal(c); sp.position.copy(c); sp.scale.set(d / ws.x, d / ws.y, 1); return sp; });
    return lkHalo[key]; }
  function lockHalos(){ Object.keys(LKR).forEach(key => { if (key === "base") return; haloFor(key).forEach(sp => { sp.visible = !!LKS[key]; }); }); }
  function lockUi(){
    document.querySelectorAll('#lkg .lk').forEach(b => { b.setAttribute('aria-pressed', String(!!LKS[b.dataset.lk])); });
    lockHalos();
    const sb = document.querySelector('#lkg [data-lk="slide"]'); if (sb) sb.hidden = W().type !== 'cyl'; $('xR').disabled = slideLocked(); document.querySelectorAll('.nudge[data-ax="x"] button').forEach(b => b.disabled = slideLocked());
    $('bR').disabled = LKS.bezel; $('hR').disabled = LKS.post; $('sAng').disabled = LKS.clamp; const ws = $('workSel'); ws.disabled = LKS.vise; const db = ws.parentNode && ws.parentNode.querySelector('.dd-btn'); if (db) db.disabled = LKS.vise;
    document.querySelectorAll('.nudge[data-ax="h"] button').forEach(b => b.disabled = LKS.fine); $('zeroBtn').disabled = LKS.bezel || !!window.__noZeroBtn;
  }
  function setLock(key, on, quiet){ if (key === 'fine') on = false;   // the fine knob is never locked: it is only dragged, to lower the indicator in tiny steps
    if (LKS[key] === on) return; LKS[key] = on; if (!quiet) LKR[key].forEach(it => spinKnob(it, on)); lockUi(); ui(); }
  window.__setLock = setLock;
  window.__lk = { LKS, pos: key => { const o = (LKR[key].find(it => visibleUp(it.k)) || LKR[key][0]).k, v = new T.Vector3().setFromMatrixPosition(o.matrixWorld).project(camera), r = renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, bez: () => { const o = bezRoot(), v = o.localToWorld(new T.Vector3(S.type === 'lever' ? .72 : 1.14, 0, 0)).project(camera), c = new T.Vector3().setFromMatrixPosition(o.matrixWorld).project(camera), r = renderer.domElement.getBoundingClientRect(); const f = q => [r.left + (q.x + 1) / 2 * r.width, r.top + (1 - q.y) / 2 * r.height]; return { p: f(v), c: f(c) }; } };
  { const bk = hw.locks.base.k; bk.rotation.z = -1.05; }   // the base starts ON
  lockUi();
  document.querySelectorAll('#lkg .lk').forEach(b => b.addEventListener('click', () => setLock(b.dataset.lk, !LKS[b.dataset.lk])));
  const lkHit = e => { const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); const h = ray.intersectObjects(lkMesh, false).find(x => visibleUp(x.object)); return h ? h.object.userData.lk : null; };
  let lkDown = null;
  gl.addEventListener('pointerdown', e => { if (e.button === 0 && !bgrab) lkDown = { x: e.clientX, y: e.clientY, k: lkHit(e), t: performance.now() }; else lkDown = null; }, true);
  gl.addEventListener('pointerup', e => { const d = lkDown; lkDown = null; if (!d || !d.k || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 5 || performance.now() - d.t > 600) return; if (lkHit(e) === d.k) setLock(d.k, !LKS[d.k]); });
  gl.addEventListener('pointermove', e => { if (!e.buttons && !grab && !wgrab && !bgrab){ const k = lkHit(e); if (k){ renderer.domElement.style.cursor = k === 'fine' ? 'ns-resize' : 'pointer'; } else if (bezOn(e)){ renderer.domElement.style.cursor = LKS.bezel ? 'not-allowed' : 'grab'; } else if (S.type === 'lever' && leverBody(e)){ renderer.domElement.style.cursor = 'ns-resize'; } } });
  // turning the bezel by hand: drag the black ring; the face goes round with the finger
  const bezTargets = () => S.type === 'lever' ? [ring, lip] : [hw.bezelMesh], bezRoot = () => S.type === 'lever' ? lFaceG : faceG;
  const bezOn = e => { const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); const h = ray.intersectObjects(bezTargets(), false).find(x => visibleUp(x.object)); if (!h) return false; const k = ray.intersectObjects(lkMesh, false).find(x => visibleUp(x.object)); return !k || k.distance > h.distance; };
  const bezAng = (e, c) => Math.atan2(e.clientY - c.y, e.clientX - c.x);
  let bgrab = null;
  gl.addEventListener('pointerdown', e => { if (e.button !== 0 || grab || !bezOn(e)) return; if (LKS.bezel){ blocked('bezel'); return; }
    const o = bezRoot(), wp = new T.Vector3().setFromMatrixPosition(o.matrixWorld), n = new T.Vector3(0, 0, 1).transformDirection(o.matrixWorld), sgn = n.dot(camera.position.clone().sub(wp)) > 0 ? 1 : -1, r = renderer.domElement.getBoundingClientRect(), p2 = wp.clone().project(camera);
    const c = { x: r.left + (p2.x + 1) / 2 * r.width, y: r.top + (1 - p2.y) / 2 * r.height }; bgrab = { c, a: bezAng(e, c), s: sgn }; controls.enabled = false; try { gl.setPointerCapture(e.pointerId); } catch (x) {} e.stopPropagation(); e.preventDefault(); renderer.domElement.style.cursor = 'grabbing'; }, true);
  gl.addEventListener('pointermove', e => { if (!bgrab) return; const a = bezAng(e, bgrab.c); let d = a - bgrab.a; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; bgrab.a = a; S.bz = (((S.bz + bgrab.s * d / D2R) % 360) + 360) % 360; reset(); ui(); });
  const dropBez = () => { if (bgrab){ bgrab = null; controls.enabled = true; renderer.domElement.style.cursor = ''; } };
  gl.addEventListener('pointerup', dropBez); gl.addEventListener('pointercancel', dropBez); gl.addEventListener('lostpointercapture', dropBez);
  window.__partInfo = () => ({ type: 'indicator', mats: [] });
  /* ---------- the lesson pointer: a glowing ring on one dial mark of the real 3D dial, with an arrow coming in from outside the bezel ----------
     window.__dialLook(marks) first straightens everything (the camera goes to the face-on dial view, the bezel turns back so 0 is under the needle), then points at each mark in turn;
     window.__dialPoint(null) takes the pointer away. Marks are counted from the 0 line, clockwise (plunger dial, 100 marks round). */
  const outlineOf = (parent, m) => { const o = new T.Mesh(m.geometry, new T.MeshBasicMaterial({ color: 0x05060a, side: T.BackSide, transparent: true, opacity: .95, depthTest: false, toneMapped: false })); o.position.copy(m.position); o.rotation.copy(m.rotation); o.scale.setScalar(1.28); o.renderOrder = 997; parent.add(o); return o; };
  const glowOf = () => { const m = new T.Mesh(new T.CircleGeometry(.3, 48), new T.MeshBasicMaterial({ color: 0xffc21a, transparent: true, opacity: .26, depthTest: false, toneMapped: false })); m.renderOrder = 996; return m; };
  let ptr = null, ptrMarks = [], ptrT0 = 0, ptrRaf = 0;
  function ptrBuild(){
    const g = new T.Group(), amber = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthTest: false, toneMapped: false });
    const ring = new T.Mesh(new T.RingGeometry(.09, .105, 48), amber), cone = new T.Mesh(new T.ConeGeometry(.08, .2, 24), amber), stem = new T.Mesh(new T.CylinderGeometry(.016, .016, .6, 12), amber), arrow = new T.Group(), glow = glowOf();
    cone.rotation.z = Math.PI; cone.position.y = .1; stem.position.y = .5;   // the tip points down (toward the mark) at the arrow's origin, the stem goes up and out
    arrow.add(cone, stem); arrow.position.y = .13; [ring, cone, stem].forEach(m => { m.renderOrder = 999; }); g.add(ring, arrow); g.userData = { ring, arrow, glow }; return g;
  }
  function ptrAt(i){ const th = i / 100 * TAU, R0 = .89; ptr.position.set(Math.sin(th) * R0, Math.cos(th) * R0, .16); ptr.rotation.z = -th; }
  function ptrTick(){
    if (!ptr || !ptrMarks.length){ ptrRaf = 0; return; }
    const t = (performance.now() - ptrT0) / 1000, idx = ptrMarks.length > 1 ? Math.floor(t / 2.6) % ptrMarks.length : 0; ptrAt(ptrMarks[idx]); ptr.visible = !(window.__ptrsOff && window.__ptrsOff());
    ptr.userData.arrow.position.y = .13 + .025 * Math.abs(Math.sin(t * 3));
    ptrRaf = requestAnimationFrame(ptrTick);
  }
  window.__dialPoint = marks => {
    marks = null;
    if (!marks || !marks.length || S.type === 'lever'){ ptrMarks = []; if (ptr) ptr.visible = false; return; }
    if (!ptr){ ptr = ptrBuild(); faceG.add(ptr); }
    ptr.visible = true; ptrMarks = marks.slice(); ptrT0 = performance.now(); if (!ptrRaf) ptrRaf = requestAnimationFrame(ptrTick);
  };
  window.__dialLook = marks => {
    if (S.type !== 'lever') set('bz', p() / perRev() * 360);   // 0 back under the needle
    if (window.__goView) window.__goView('dial');                              // the camera straight on to the dial, nothing tilted
    window.__dialPoint(marks);
  };
  /* ---------- lesson pointers on any part of the real 3D indicator (so the lesson always shows what it is talking about) ----------
     window.__indShow([{ p: 'knob', t: 'Fine knob: turn it' }, ...], 'iso'|'dial') straightens the view (camera face-on, bezel back so 0 is under the needle), then points an amber ring + arrow + name tag at each part in turn.
     window.__indShow(null) clears it. window.__fineTurn(d) turns the fine knob as a hand would (d inches of height). */
  const V3 = T.Vector3, partPos = {
    face: () => S.type === 'lever' ? lFaceG.localToWorld(new V3(0, 0, .12)) : faceG.localToWorld(new V3(0, 0, .1)), zero: () => S.type === 'lever' ? lFaceG.localToWorld(new V3(0, DR * .89, .14)) : faceG.localToWorld(new V3(0, .89, .16)), bezel: () => S.type === 'lever' ? lFaceG.localToWorld(new V3(-DR * .74, DR * .74, .2)) : faceG.localToWorld(new V3(-.74, .74, .25)),
    needle: () => S.type === 'lever' ? lNeedle.localToWorld(new V3(0, DR * .8, .2)) : needle.localToWorld(new V3(0, .8, .2)),
    stylus: () => lball.getWorldPosition(new V3()), work: () => { const v = (S.type === 'lever' ? lball : ball).getWorldPosition(new V3()); v.y -= .35; v.x += S.type === 'lever' ? .9 : .9; return v; }, counter: () => cNeedle.getWorldPosition(new V3()), plunger: () => ball.getWorldPosition(new V3()),
    knob: () => hw.locks.fine.k.getWorldPosition(new V3()), post: () => hw.locks.post.k.getWorldPosition(new V3()), base: () => hw.locks.base.k.getWorldPosition(new V3()), clamp: () => hw.locks.clamp.k.getWorldPosition(new V3()), stem: () => stem.getWorldPosition(new V3()) };
  let ip = null, ipList = [], ipT0 = 0, ipRaf = 0;
  function ipBuild(){
    const g = new T.Group(), amber = () => new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthTest: false, toneMapped: false });
    const ring = new T.Mesh(new T.RingGeometry(.075, .09, 48), amber()), cone = new T.Mesh(new T.ConeGeometry(.06, .17, 24), amber()), stem0 = new T.Mesh(new T.CylinderGeometry(.012, .012, .5, 12), amber()), arrow = new T.Group(), glow = glowOf();
    cone.rotation.z = Math.PI; cone.position.y = .085; stem0.position.y = .42; arrow.add(cone, stem0); arrow.position.y = .1;
    const cv = document.createElement('canvas'); cv.width = 640; cv.height = 130; const tex = new T.CanvasTexture(cv), tag = new T.Mesh(new T.PlaneGeometry(1.8, .366), new T.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, toneMapped: false }));
    [ring, cone, stem0, tag].forEach(m => { m.renderOrder = 999; }); g.add(ring, arrow, tag); g.userData = { ring, arrow, tag, cv, tex, glow, text: '' }; return g;
  }
  function ipText(t){
    const u = ip.userData; if (u.text === t) return; u.text = t; const g = u.cv.getContext('2d'); g.clearRect(0, 0, 640, 130); g.fillStyle = 'rgba(9,10,12,.9)'; g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 4; g.beginPath(); g.roundRect(6, 6, 628, 118, 22); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = '600 52px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 320, 68, 590); u.tex.needsUpdate = true;
  }
  function ipTick(){
    if (!ip || !ipList.length){ ipRaf = 0; if (ip) ip.visible = false; return; }
    if (window.__ptrsOff && window.__ptrsOff()){ ip.visible = false; ipRaf = requestAnimationFrame(ipTick); return; }
    const t = (performance.now() - ipT0) / 1000, it = ipList[ipList.length > 1 ? Math.floor(t / 3) % ipList.length : 0], fn = partPos[it.p]; if (!fn){ ipRaf = requestAnimationFrame(ipTick); return; }
    const w = fn(), d = camera.position.distanceTo(w), s = d * .11; ip.visible = true; ip.position.copy(w); ip.quaternion.copy(camera.quaternion); ip.scale.setScalar(s);
    const n = w.clone().project(camera); let dx = n.x, dy = n.y, L = Math.hypot(dx, dy); if (L < .25){ dx = .7; dy = .7; L = 1; } dx /= L; dy /= L; if (Math.abs(n.x) > .62 || Math.abs(n.y) > .62){ dx = -dx; dy = -dy; }   if (n.y < -.3){ dy = 1; dx = Math.max(-.5, Math.min(.5, n.x)); L = Math.hypot(dx, dy); dx /= L; dy /= L; }   // a point in the lower part of the view: the tag goes above it, never down onto the readout cards
    const u = ip.userData; const bob = .03 * Math.abs(Math.sin(t * 3)); u.arrow.rotation.z = Math.atan2(-dx, dy); u.arrow.position.set(dx * (.1 + bob), dy * (.1 + bob), 0); { const hw0 = Math.tan(camera.fov * Math.PI / 360) / .11, hh = hw0, wx = hw0 * camera.aspect; let tx = dx * 1.3 + (Math.abs(dx) > .3 ? Math.sign(dx) * .75 : 0), ty = dy * 1.0 + dy * .45; ty = Math.max((-.9 - n.y) * hh + .2, Math.min((.9 - n.y) * hh - .2, ty)); const xr = (n.y + ty / hh) < .46 ? .54 : .84; tx = Math.max((-.84 - n.x) * wx + .9, Math.min((xr - n.x) * wx - .9, tx)); u.tag.position.set(tx, ty, 0); }   // the tag always stays inside the picture; the right side below the top holds the dial close-up and the graph
    ipText(it.t || ''); u.ring.scale.setScalar(1);
    ipRaf = requestAnimationFrame(ipTick);
  }
  window.__indShow = (list, view, keep) => {
    if (!list || !list.length){ ipList = []; if (ip) ip.visible = false; return; }
    if (S.type !== 'lever' && !keep){ set('bz', p() / perRev() * 360); }
    if (window.__goView) window.__goView(view || 'iso');
    return;   // the tour lights the part with the flat window instead (window.__guideSpot), like the other tools: no 3D arrows or tags
    if (!ip){ ip = ipBuild(); scene.add(ip); }
    ipList = list.slice(); ipT0 = performance.now(); if (!ipRaf) ipRaf = requestAnimationFrame(ipTick);
  };
  // the fine knob really turns the indicator down: drag it (down = lower = the needle goes plus). It cannot be locked: it is only used to fine-drag the indicator down or up.
  const SPOT_BOX = { face: [340, 340], bezel: [220, 220], needle: [190, 150], zero: [130, 130], counter: [140, 140], work: [210, 150] };
  const spotHold = {};   // (the plunger and the needle move when tapped: the lit window keeps the size it has at rest until the tap is over)
  window.__guideSpot = name => {
    const r = renderer.domElement.getBoundingClientRect(), pts = [];
    if (name.indexOf('marks:') === 0){ name.slice(6).split(',').forEach(n => { const th = +n / 100 * TAU, v = faceG.localToWorld(new V3(Math.sin(th) * .89, Math.cos(th) * .89, .16)); pts.push([v, [120, 120]]); }); }
    else name.split(',').forEach(k => { const fn = partPos[k]; if (fn) pts.push([fn(), SPOT_BOX[k] || [150, 150]]); });
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [w, b] of pts){ const v = w.clone().project(camera); if (v.z > 1) continue; const x = r.left + (v.x + 1) / 2 * r.width, y = r.top + (1 - v.y) / 2 * r.height; x0 = Math.min(x0, x - b[0] / 2); x1 = Math.max(x1, x + b[0] / 2); y0 = Math.min(y0, y - b[1] / 2); y1 = Math.max(y1, y + b[1] / 2); }
    const out = x1 < x0 ? null : { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: x1 - x0, h: y1 - y0 };
    if (tapping()){ if (spotHold[name]) return spotHold[name]; } else spotHold[name] = out;
    return out;
  };
  let tapHold = null;   // where the lit tip is on screen (held still while the tap throws it)
  window.__guideTap = () => { if (tapping() && tapHold) return tapHold; const r = renderer.domElement.getBoundingClientRect(), v = (S.type === 'lever' ? partPos.stylus() : partPos.plunger()).clone().project(camera); return v.z > 1 ? null : (tapHold = { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }); };
  // wiping by hand: while there is grit on the tip or on the work, a click on that spot in the 3D view wipes it (the tutorial's hand does exactly this)
  gl.addEventListener('pointerdown', e => {   // (in the lesson, a click on the plunger or stylus tip taps it)
    if (e.button === 0 && document.body.classList.contains('guiding') && !S.dirt.tip && !S.dirt.top){ const r0 = renderer.domElement.getBoundingClientRect(), v = (S.type === 'lever' ? partPos.stylus() : partPos.plunger()).clone().project(camera); if (Math.hypot(e.clientX - (r0.left + (v.x + 1) / 2 * r0.width), e.clientY - (r0.top + (1 - v.y) / 2 * r0.height)) < 32){ tap(); e.stopPropagation(); e.preventDefault(); return; } }
    if (e.button !== 0 || (!S.dirt.tip && !S.dirt.top)) return;
    const r = renderer.domElement.getBoundingClientRect(), near = (w, rad) => { const v = w.clone().project(camera); return Math.hypot(e.clientX - (r.left + (v.x + 1) / 2 * r.width), e.clientY - (r.top + (1 - v.y) / 2 * r.height)) < rad; };
    let hit = false;
    if (S.dirt.tip && near(S.type === 'lever' ? partPos.stylus() : partPos.plunger(), 30)){ S.dirt.tip = false; hit = true; }
    if (S.dirt.top && near(partPos.work(), 60)){ S.dirt.top = false; hit = true; }
    if (hit){ ui(); e.stopPropagation(); e.preventDefault(); }
  }, true);
  // the lesson's drag hint for the bezel: an arc round the dial rim, in the direction the bezel has to turn to bring the 0 under the needle (the face turns clockwise on screen when its angle grows)
  window.__guideDrag = s => {
    if (s && s.stock){ const r0 = renderer.domElement.getBoundingClientRect(), v = partPos.work().clone().project(camera), dx = s.stock === 'left' ? -1 : 1, c0 = { x: r0.left + (v.x + 1) / 2 * r0.width - (S.type === 'lever' ? dx * 120 : 0), y: r0.top + (1 - v.y) / 2 * r0.height }; /* the lever stylus ball sits on the block: the hand takes the block 120 px behind it */ return { pts: [c0, { x: c0.x + dx * 170, y: c0.y }] }; }
    if (s && s.spot === 'face' && S.type === 'lever'){ const r1 = renderer.domElement.getBoundingClientRect(), v1 = partPos.face().clone().project(camera), c1 = { x: r1.left + (v1.x + 1) / 2 * r1.width, y: r1.top + (1 - v1.y) / 2 * r1.height }; return { pts: [c1, { x: c1.x, y: Math.min(c1.y + 130, r1.bottom - 8) }], min: 130 }; }   /* (the hand starts right on the dial face and drags it down) */
    if (!s || s.spot !== 'bezel') return null;
    const r = renderer.domElement.getBoundingClientRect(), sc = w => { const v = w.clone().project(camera); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height }; };
    const c = sc(partPos.face()), b = sc(partPos.bezel()), R0 = Math.hypot(b.x - c.x, b.y - c.y); if (!(R0 > 20)) return null;
    let dlt = (p() / perRev() * 360 - S.bz) % 360; if (dlt > 180) dlt -= 360; if (dlt < -180) dlt += 360; const cw = dlt >= 0, a0 = Math.atan2(b.y - c.y, b.x - c.x), sw = (cw ? 1 : -1) * Math.min(Math.PI * .55, Math.max(Math.min(Math.PI * .55, 44 / R0), Math.abs(dlt) * Math.PI / 180)), pts = [];   /* (the hand turns exactly as far as the 0 is from the needle, so one drag lands it instead of overshooting back and forth) */
    if (S.type === 'lever'){   /* the lever dial is seen at a slant: walk the real bezel ring in 3D and project it, so the hand stays on the ring */
      const RL = DR * .92, A0 = Math.atan2(DR * .74, -DR * .74), mk = dl => { const out = []; for (let i = 0; i <= 18; i++){ const a = A0 + dl * Math.abs(sw) * i / 18; out.push(sc(lFaceG.localToWorld(new V3(Math.cos(a) * RL, Math.sin(a) * RL, .18)))); } return out; };
      let q = mk(1); const cr = (q[1].x - c.x) * (q[2].y - c.y) - (q[1].y - c.y) * (q[2].x - c.x); if ((cr > 0) !== cw) q = mk(-1); return { pts: q, turn: true, cw }; }
    for (let i = 0; i <= 18; i++){ const a = a0 + sw * i / 18; pts.push({ x: c.x + Math.cos(a) * R0, y: c.y + Math.sin(a) * R0 }); }
    return { pts, turn: true, cw };
  };
  let fgrab = null;
  const fineKnob = () => hw.locks.fine.k, spinFine = d => { const k = fineKnob(); k.rotateZ(d); };   // (the knurl is built along its own Z axis: turn about that, or it tumbles)
  window.__fineTurn = dp => { if (LKS.fine || LKS.post){ blocked(LKS.fine ? 'fine' : 'post'); return false; } set('pre', S.pre + dp); spinFine(dp * 120); return true; };
  const leverBody = e => { if (S.type !== 'lever' || onStylus(e) || bezOn(e)) return false; const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); return ray.intersectObject(lFaceG, true).some(h => visibleUp(h.object)); };   /* (the lever's own mount has no fine knob: press the dial face and drag down to lower it, up to lift it; the rest of the case still orbits) */
  gl.addEventListener('pointerdown', e => { if (e.button !== 0 || grab || wgrab || bgrab) return; if (lkHit(e) !== 'fine' && !leverBody(e)) return; fgrab = { y: e.clientY, x: e.clientX, moved: false, id: e.pointerId }; controls.enabled = false; gl.style.cursor = 'ns-resize'; }, true);
  gl.addEventListener('pointermove', e => { if (!fgrab) return; const dy = e.clientY - fgrab.y; if (!fgrab.moved && Math.abs(dy) < 4) return; if (!fgrab.moved){ fgrab.moved = true; controls.enabled = false; try { gl.setPointerCapture(fgrab.id); } catch (x) {} } fgrab.y = e.clientY; window.__fineTurn(dy * .0001); gl.style.cursor = 'ns-resize'; e.stopPropagation(); }, true);
  const dropFine = () => { if (fgrab){ const m = fgrab.moved; fgrab = null; controls.enabled = true; gl.style.cursor = ''; if (m) fineDragged = performance.now(); } };
  let fineDragged = 0; gl.addEventListener('pointerup', dropFine, true); gl.addEventListener('pointercancel', dropFine, true);
  /* ---------- Examine (js/examine.js): every part of the indicator and its stand is named, with a card that explains it ---------- */
  const xp = (n, key, d, t, dir) => ({ n, t, at: () => partPos[key](), d, dir });
  window.__exam = { T, camera, controls, el: renderer.domElement, home: () => ({ pos: [0, 1.57, 15], at: [0, 1.1, 0] }), stop: () => { vTw = null; if (window.__indShow) window.__indShow(null); }, parts: [
    xp('Dial face', 'face', 6, 'The white face with 100 marks round it. On this indicator each small mark is 0.0001 in (one ten-thousandth), so one full turn of the needle is 0.010 in. The numbers count thousandths.', [0, .05, 1]),
    xp('Needle', 'needle', 5, 'The long needle shows how far the plunger has moved. It turns clockwise (right) when the plunger is pushed in (more contact, plus) and counterclockwise (left) when it comes out (less contact, minus).', [0, .05, 1]),
    xp('Revolution counter', 'counter', 4, 'The small dial in the middle counts full turns of the big needle. One turn is 0.010 in, so a 1 on the counter means one whole turn plus wherever the big needle is.', [0, .05, 1]),
    xp('Zero mark', 'zero', 5, 'The 0 at the top of the face. You turn the bezel until this mark sits under the needle, so every reading afterward is measured from there.', [0, .05, 1]),
    xp('Bezel', 'bezel', 5, 'The black knurled ring around the dial. Turn it by hand and the whole face turns with it, which moves the 0 to wherever the needle rests. This is how you zero an indicator.', [0, .05, 1]),
    { n: 'Bezel clamp screw', t: 'The small knurled screw on the rim of the case. Loosen it to turn the bezel, snug it when you are done so the zero cannot drift.', at: () => LKR.bezel[1].k.getWorldPosition(new V3()), d: 4, dir: [.3, .1, 1] },
    xp('Plunger and tip', 'plunger', 5, 'The plunger slides in and out of the case along its own line. The ball tip at the bottom touches the work. Hold the plunger square to the surface: leaning it makes the indicator read wrong.', [.5, .1, 1]),
    xp('Fine knob', 'knob', 4.5, 'The small knurled wheel under the arm. Turning it creeps the indicator down (or up) in tiny steps, so you can bring the tip onto the work gently. In this simulator, click it and drag it up or down.', [0, .1, 1]),
    xp('Indicator clamp knob', 'clamp', 4.5, 'The clamp at the end of the arm that grips the indicator. Keep it snug so the indicator cannot slip or swing.', [0, .1, 1]),
    xp('Post clamp knob', 'post', 5, 'The clamp on the post. Loosen it to slide the arm up or down or swing it round, then tighten it. Keep the arm short and the knobs tight: a long arm sags and shakes.', [.2, .1, 1]),
    xp('Magnetic base knob', 'base', 6, 'The ON/OFF knob on the magnetic base. The magnet only holds when it is turned to ON. At OFF the stand is loose and slides or tips, so turn it ON before you measure and keep it there.', [0, .15, 1]),
    { n: 'Work being measured', t: 'The part under the tip, held in a vise on the table. You slide the part under the tip (never the indicator) and watch the needle to see how the surface rises and falls.', at: () => block.getWorldPosition(new V3()), d: 9, dir: [.3, .3, 1] } ] };
  window.__ind = { dirtSet: (tip, top) => { S.dirt.tip = !!tip; S.dirt.top = !!top; ui(); }, stickSet: on => { S.stuck = !!on; S.stickOff = 0; }, fineKnob, tap, tapping, S, WORKS, gbins, drawGraph, tick, digging, p, signed, under, touching, trueSwing, set, reset, perRev, pmax, runInfo, clearRun, bands: [pBand, lBand], marks: () => marks, three: { scene, camera, renderer, controls, ind, leverG, shaft, block, centers } };

  let szW = 0, szH = 0, szD = 0, dpCap = 2, adT = 0, adSlow = 0;
  // a device that cannot hold 36 fps drops the picture's resolution a step (2 -> 1.25 -> 1) after about 40 slow frames, so a weak phone or laptop stays smooth instead of stuttering at full sharpness
  function adaptDpr(now){ const d = now - adT; adT = now; if (d > 400 || d <= 0) return; if (d > 28){ if (++adSlow > 40 && dpCap > 1){ dpCap = dpCap > 1.25 ? 1.25 : 1; adSlow = 0; size(); } } else adSlow = Math.max(0, adSlow - 2); }
  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; const dp = Math.min(window.devicePixelRatio || 1, dpCap);
    // (setting the canvas size, even to what it already is, throws its pixels away: only when it really changed, and the picture is drawn again right here, before the browser paints, or the 3D view flashes while the readings strip is dragged)
    const ch = w !== szW || h !== szH || dp !== szD; if (ch){ if (dp !== szD) renderer.setPixelRatio(dp); szW = w; szH = h; szD = dp; renderer.setSize(w, h, false); } camera.aspect = w / h;
    const gb = document.getElementById('graphBox'), shift = 0;   // (set to Math.round(gb.offsetWidth * .55) to slide the picture left if the graph ever covers the work; with the camera pulled back it does not)
    if (shift > 0) camera.setViewOffset(w, h, shift, 0, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); if (ch){ try { renderer.render(scene, camera); } catch (e) {} } }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  // the whole indicator (everything but the lights) sits in one group, so the shell can dissolve it away when another tool's tab opens and build it back in
  if (Dissolve.tool){ const root = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => root.add(c)); scene.add(root); Dissolve.tool(root, { frame: () => {} }); }
  drawFace(); size(); ui(); sync(); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();

/* the dial close-up folds away and opens again (the choice is remembered) */
(function(){ const m = document.getElementById('dialMap'), h = m && m.querySelector('.dmt'); if (!m || !h) return; h.setAttribute('role', 'button'); h.setAttribute('tabindex', '0'); h.insertAdjacentHTML('beforeend', '<span class="dmr"><button type="button" class="dmx" id="dmMax" aria-pressed="false" data-tip="Enlarge the dial close-up">⛶</button><span class="dmc" aria-hidden="true"></span></span>');
  const cvm = document.getElementById('dm'), mx = document.getElementById('dmMax'); let big = false;
  const setMax = on => { const r0 = m.getBoundingClientRect(); big = on; m.classList.toggle('big', on); cvm.width = cvm.height = on ? 768 : 260; mx.setAttribute('aria-pressed', String(on)); mx.textContent = on ? '✕' : '⛶'; mx.setAttribute('data-tip', on ? 'Shrink the dial close-up' : 'Enlarge the dial close-up'); mx.setAttribute('aria-label', mx.getAttribute('data-tip'));
    const r1 = m.getBoundingClientRect(); if (m.animate && r0.width && r1.width && !matchMedia('(prefers-reduced-motion: reduce)').matches){ m.getAnimations().forEach(x => x.cancel()); m.style.transformOrigin = '0 0'; const a = m.animate([{ transform: 'translate(' + (r0.left - r1.left) + 'px,' + (r0.top - r1.top) + 'px) scale(' + (r0.width / r1.width) + ',' + (r0.height / r1.height) + ')' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' }); a.onfinish = a.oncancel = () => { m.style.transformOrigin = ''; }; } };
  mx.addEventListener('click', e => { e.stopPropagation(); if (m.classList.contains('off')) return; setMax(!big); }); mx.addEventListener('keydown', e => e.stopPropagation());
  window.__dialMax = setMax;
  const paint = off => { m.classList.toggle('off', off); h.setAttribute('aria-expanded', String(!off)); h.title = off ? 'Show the dial close-up' : 'Hide the dial close-up'; };
  let was = false; try { was = localStorage.getItem('ind-dialmap-off') === '1'; } catch (e) {} paint(was);
  const flip = () => { if (big) setMax(false); const off = !m.classList.contains('off'), h0 = m.getBoundingClientRect().height; paint(off); if (m.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){ const h1 = m.getBoundingClientRect().height; m.getAnimations().forEach(x => x.cancel()); m.animate([{ height: h0 + 'px', boxSizing: 'border-box' }, { height: h1 + 'px', boxSizing: 'border-box' }], { duration: 220, easing: 'ease' }); } try { localStorage.setItem('ind-dialmap-off', off ? '1' : '0'); } catch (e) {} };
  h.addEventListener('click', flip); h.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); flip(); } }); })();
