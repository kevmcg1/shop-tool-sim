/* The CMM's body, modeled after a real bridge machine: granite table on a welded stand with vibration feet, Y scales along the table, the bridge on
   air bearings with its covers and cable carrier, the X carriage and Z housing, the square ram, an indexing probe head with a touch-trigger module
   and stylus, a reference sphere for qualifying the stylus, a stylus rack, the jog box and the computer. js/cmm.js owns the motion and the math.
   Scene units are inches; machine (X, Y, Z) sits at scene (X - 6, Z, 4 - Y). */
window.__cmmBody = function (T, o) {
  'use strict';
  const { scene, partRoot, G, graniteTex, scaleTex, blobTex } = o, PI = Math.PI, TAU = PI * 2;
  const mat = (c, m, r, env) => { const x = new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r }); if (env != null) x.envMapIntensity = env; return x; };
  const add = (mesh, x, y, z, p) => { mesh.position.set(x, y, z); p.add(mesh); return mesh; };
  const box = (w, h, d, m, x, y, z, p) => add(new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z, p);
  const cyl = (r0, r1, h, m, x, y, z, p, ax, seg) => { const c = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 40), m); if (ax === 'x') c.rotation.z = PI / 2; if (ax === 'z') c.rotation.x = PI / 2; return add(c, x, y, z, p); };
  const rr = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const soft = (shape, depth, bev) => { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.001, depth - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -(depth - 2 * bev) / 2); return g; };
  const rbox = (w, h, d, r, m, x, y, z, p, b) => add(new T.Mesh(soft(rr(w, h, r), d, b == null ? .05 : b), m), x, y, z, p);
  const paintTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; const go = () => { draw(g, w, h); t.needsUpdate = true; }; go(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); t.redraw = go; return t; };
  const decal = (w, h, tex, x, y, z, p, basic) => add(new T.Mesh(new T.PlaneGeometry(w, h), basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false }) : new T.MeshStandardMaterial({ map: tex, metalness: .05, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })), x, y, z, p);

  const white = mat(0xd9dde3, .25, .42, .6), shade = mat(0xaab1bc, .35, .45, .6), dark = mat(0x1d2127, .5, .5, .45), black = mat(0x0d0f12, .4, .45, .4), rubber = mat(0x08090a, .05, .85, .3);
  const alu = mat(0xc6ccd5, .92, .36), chrome = mat(0xe3e7ee, 1, .15), iron = mat(0x2a2f39, .7, .55, .6), blue = mat(0x1f6fd6, .35, .35), red = mat(0xc2262f, .2, .35), yellow = mat(0xe4b21e, .2, .45);

  /* ---------- table and stand ---------- */
  const machine = new T.Group(); scene.add(machine);
  const blob = add(new T.Mesh(new T.PlaneGeometry(28, 22), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })), 0, -8.45, 0, machine); blob.rotation.x = -PI / 2;
  const gm = new T.MeshPhysicalMaterial({ map: graniteTex, color: 0xffffff, metalness: .12, roughness: .34, clearcoat: .35, clearcoatRoughness: .3 }); gm.envMapIntensity = .6;
  box(13.8, 2.5, 9.8, gm, 0, -1.25, 0, machine);
  const ins = paintTex(1380, 980, (g, w, h) => { g.clearRect(0, 0, w, h); for (let x = 90; x < w - 40; x += 200) for (let y = 90; y < h - 40; y += 200) { g.fillStyle = '#aeb6c2'; g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); g.fillStyle = '#0b0d10'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); } });
  const insP = decal(13.8, 9.8, ins, 0, .0015, 0, machine); insP.rotation.x = -PI / 2;
  for (const x of [-6.1, 6.1]) for (const z of [-4, 4]) { box(.85, 4.6, .85, iron, x, -5.35, z, machine); cyl(.62, .62, .34, dark, x, -2.68, z, machine); cyl(.6, .66, .22, rubber, x, -2.92, z, machine); cyl(.17, .17, .5, chrome, x, -7.85, z, machine); cyl(.55, .68, .3, rubber, x, -8.22, z, machine); }
  for (const z of [-4, 4]) { box(13, .55, .55, iron, 0, -3.35, z, machine); box(13, .45, .45, iron, 0, -6.6, z, machine); }
  for (const x of [-6.1, 6.1]) { box(.55, .55, 8.6, iron, x, -3.35, 0, machine); box(.45, .45, 8.6, iron, x, -6.6, 0, machine); }
  const plateTex = paintTex(640, 128, g => { g.fillStyle = '#12161d'; g.fillRect(0, 0, 640, 128); g.fillStyle = '#1f6fd6'; g.fillRect(0, 0, 16, 128); g.fillStyle = '#eef1f6'; g.font = '800 46px Inter,sans-serif'; g.fillText('BRIDGE CMM 12·8·7', 40, 60); g.font = '500 28px Inter,sans-serif'; g.fillStyle = '#9fadc2'; g.fillText('Table Z0  ·  calibrate yearly  ·  68 °F', 40, 104); });
  decal(4.2, .84, plateTex, -3.4, -3.35, 4.29, machine);
  // the Y guide rails and their scales run along both sides of the table
  for (const s of [-1, 1]) { box(.55, 1.1, 10.6, mat(0x656d7a, .85, .32), s * 7.22, -1.9, -1.25, machine); const t = scaleTex.clone(); t.needsUpdate = true; const sc = box(.3, .02, 10.2, new T.MeshBasicMaterial({ map: t }), s * 7.22, -1.34, -1.25, machine); sc.rotation.y = 0; box(.62, .22, .3, black, s * 7.22, -1.9, 4.18, machine); box(.62, .22, .3, black, s * 7.22, -1.9, -6.68, machine); }

  /* ---------- the bridge (moves in Y) ---------- */
  const bridge = new T.Group(); machine.add(bridge);
  // left leg: the guided one, a wide tapered cover; right leg: the slim outrigger
  const leg = (x, wb, wt, m) => { const s = new T.Shape(); s.moveTo(-wb / 2, -.9); s.lineTo(wb / 2, -.9); s.lineTo(wt / 2, 9.0); s.lineTo(-wt / 2, 9.0); s.closePath(); return add(new T.Mesh(soft(s, 1.35, .09), m), x, 0, 0, bridge); };
  leg(-7.3, 1.75, 1.05, white); leg(7.3, .72, .62, shade);
  box(.06, 8.6, .05, blue, -7.3, 4.1, .7, bridge);
  for (const s of [-1, 1]) { const w = s < 0 ? 1.95 : 1.15; rbox(w, .78, 2.05, .16, dark, s * 7.27, -1.02, 0, bridge, .08); for (const z of [-.72, .72]) { cyl(.24, .24, .1, chrome, s * 7.27, -1.43, z, bridge); } cyl(.055, .055, .9, mat(0x2b86ff, .2, .5), s * (7.27 + w / 2 - .1), -.55, -.7, bridge); }
  rbox(15.7, 1.55, 1.3, .22, white, 0, 9.62, 0, bridge, .09);
  box(15.2, .16, .95, dark, 0, 8.78, 0, bridge); box(15.0, .1, .04, blue, 0, 9.12, .67, bridge);
  const xs = paintTex(2048, 48, (g, w, h) => { g.fillStyle = '#10151d'; g.fillRect(0, 0, w, h); g.fillStyle = '#b6c6df'; for (let i = 0; i < w; i += 10) { const big = !((i / 10) % 10); g.fillRect(i, h - (big ? 30 : 16), 3, big ? 30 : 16); } });
  decal(14.4, .22, xs, 0, 9.88, .672, bridge);
  for (const s of [-1, 1]) rbox(.34, 1.72, 1.46, .14, dark, s * 7.98, 9.62, 0, bridge, .07);
  for (let i = 0; i < 56; i++) box(.2, .12, .44, i % 2 ? black : rubber, -6.9 + i * .25, 10.48, -.35, bridge);   // cable carrier

  /* ---------- X carriage with the Z housing, and the ram ---------- */
  const car = new T.Group(); bridge.add(car);
  rbox(2.0, 2.75, 2.75, .28, white, 0, 9.65, .62, car, .1);
  box(1.7, .1, .03, blue, 0, 10.62, 2.01, car); box(1.45, .9, .03, dark, 0, 9.15, 2.01, car);
  const zTag = paintTex(256, 150, g => { g.fillStyle = '#171b21'; g.fillRect(0, 0, 256, 150); g.fillStyle = '#eef1f6'; g.textAlign = 'center'; g.font = '800 52px Inter,sans-serif'; g.fillText('CMM', 128, 70); g.font = '600 24px Inter,sans-serif'; g.fillStyle = '#8fa4c6'; g.fillText('DCC · TOUCH PROBE', 128, 116); });
  decal(1.35, .79, zTag, 0, 9.15, 2.03, car);
  rbox(1.45, .5, 1.45, .18, dark, 0, 11.25, 1.3, car, .06); cyl(.2, .2, 1.1, alu, .45, 11.9, .65, car); cyl(.24, .24, .14, black, .45, 12.48, .65, car);
  const ram = new T.Group(); ram.position.z = 1.3; car.add(ram);                              // moves with Z; its origin is the center of the ball
  rbox(.88, 7.1, .88, .09, mat(0xd7dbe2, .88, .34), 0, 5.88, 0, ram, .03);
  for (const x of [-.27, .27]) box(.025, 7.0, .01, dark, x, 5.9, .446, ram);
  const zs = paintTex(64, 1024, (g, w, h) => { g.fillStyle = '#10151d'; g.fillRect(0, 0, w, h); g.fillStyle = '#b6c6df'; for (let i = 0; i < h; i += 12) { const big = !((i / 12) % 10); g.fillRect(0, i, big ? 44 : 24, 3); } });
  decal(.2, 6.8, zs, 0, 5.9, .452, ram);
  rbox(1.0, .22, 1.0, .12, dark, 0, 9.55, 0, ram, .05); rbox(.94, .14, .94, .1, black, 0, 2.37, 0, ram, .03);
  // the indexing probe head: mount, tilting knuckle, barrel
  cyl(.3, .3, .22, black, 0, 2.2, 0, ram); cyl(.315, .315, .04, chrome, 0, 2.09, 0, ram);
  for (const x of [-.29, .29]) rbox(.12, .5, .5, .14, black, x, 1.88, 0, ram, .03);
  cyl(.245, .245, .46, dark, 0, 1.82, 0, ram, 'x'); for (const x of [-.37, .37]) { cyl(.17, .17, .035, chrome, x, 1.86, 0, ram, 'x'); cyl(.06, .06, .045, black, x * 1.02, 1.86, 0, ram, 'x', 6); }
  cyl(.25, .25, .34, black, 0, 1.46, 0, ram); cyl(.262, .262, .05, chrome, 0, 1.33, 0, ram);
  const dial = paintTex(256, 64, g => { g.fillStyle = '#0d0f12'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#d6dbe4'; g.textAlign = 'center'; g.font = '700 30px Inter,sans-serif'; g.fillText('A 0°   B 0°', 128, 43); });
  decal(.34, .085, dial, 0, 1.49, .252, ram);
  // the touch-trigger module on its magnetic joint, then the stylus
  cyl(.19, .19, .08, chrome, 0, 1.265, 0, ram); cyl(.17, .17, .27, dark, 0, 1.09, 0, ram); cyl(.178, .178, .03, red, 0, 1.15, 0, ram);
  cyl(.1, .15, .07, black, 0, .93, 0, ram); cyl(.075, .075, .07, chrome, 0, .875, 0, ram, null, 6);
  const stem = cyl(1, 1, 1, mat(0xb9c0cb, .92, .22), 0, .4, 0, ram, null, 20);
  const ruby = add(new T.Mesh(new T.SphereGeometry(1, 48, 32), new T.MeshPhysicalMaterial({ color: 0xc00c24, metalness: .05, roughness: .06, clearcoat: 1, emissive: 0x3a0008, emissiveIntensity: .35 })), 0, 0, 0, ram);
  function setBall(r) { const sr = Math.max(.012, Math.min(.055, r * .42)), len = .86 - r * .6; ruby.scale.setScalar(r); stem.scale.set(sr, len, sr); stem.position.y = len / 2 + r * .6 + .005; }

  /* ---------- on the table (machine coordinates): the reference sphere and the stylus rack ---------- */
  const fixed = new T.Group(); partRoot.add(fixed); const Q = G.sphere;
  cyl(.42, .46, .16, alu, Q.cx, Q.cy, .08, fixed, 'z'); cyl(Q.post, Q.post, Q.z - .16, chrome, Q.cx, Q.cy, (Q.z - .16) / 2 + .16, fixed, 'z');
  add(new T.Mesh(new T.SphereGeometry(Q.d / 2, 64, 48), new T.MeshPhysicalMaterial({ color: 0xe9e6df, metalness: .12, roughness: .08, clearcoat: 1, clearcoatRoughness: .05 })), Q.cx, Q.cy, Q.z, fixed);
  for (const x of [1.4, 5.4]) { box(.3, .3, .06, alu, x, 8.62, .03, fixed); cyl(.07, .07, .9, chrome, x, 8.62, .45, fixed, 'z'); }
  box(4.35, .24, .2, dark, 3.4, 8.62, .95, fixed);
  for (let i = 0; i < 5; i++) { const x = 1.85 + i * .78; cyl(.16, .16, .24, black, x, 8.62, .93, fixed, 'z'); cyl(.17, .17, .03, i === 1 ? red : chrome, x, 8.62, 1.07, fixed, 'z'); cyl(.022, .022, .34 + i * .05, chrome, x, 8.62, .62 - i * .025, fixed, 'z', 12); add(new T.Mesh(new T.SphereGeometry(.05 + (i % 3) * .018, 20, 14), ruby.material), x, 8.62, .45 - i * .05, fixed); }

  /* ---------- the jog box on its stand, and the computer ---------- */
  const jog = new T.Group(); jog.position.set(8.7, -.15, 6.3); jog.rotation.set(-.42, -.28, 0); machine.add(jog);
  cyl(.16, .16, 7.6, iron, 8.7, -4.3, 5.95, machine); cyl(1.0, 1.1, .22, iron, 8.7, -8.2, 5.95, machine);
  rbox(2.7, 1.85, .5, .34, dark, 0, 0, 0, jog, .1); rbox(2.45, 1.6, .06, .26, black, 0, 0, .27, jog, .02);
  for (const x of [-.72, .05]) { cyl(.27, .3, .1, rubber, x, -.3, .34, jog, 'z'); cyl(.075, .075, .34, chrome, x, -.3, .52, jog, 'z'); cyl(.14, .11, .24, black, x, -.3, .74, jog, 'z'); }
  cyl(.32, .32, .06, yellow, .8, .3, .33, jog, 'z'); cyl(.2, .22, .16, red, .8, .3, .43, jog, 'z'); cyl(.25, .25, .09, red, .8, .3, .54, jog, 'z');
  const jt = paintTex(512, 128, g => { g.fillStyle = '#10151c'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#7ee0a0'; g.font = '700 38px Inter,sans-serif'; g.fillText('JOG  ·  SLOW', 24, 52); g.fillStyle = '#9fb0ca'; g.font = '500 30px Inter,sans-serif'; g.fillText('X Y      Z          STOP', 24, 104); });
  decal(1.45, .36, jt, -.34, .45, .31, jog, true);
  for (let i = 0; i < 4; i++) cyl(.09, .09, .08, [blue, alu, alu, mat(0x2f9e57, .2, .4)][i], .52 + (i % 2) * .5, -.28 - Math.floor(i / 2) * .3, .33, jog, 'z');
  const pc = new T.Group(); pc.position.set(11.4, 2.3, -.6); pc.rotation.y = -.42; machine.add(pc);
  cyl(.2, .2, 9.6, iron, 11.4, -3.4, -.95, machine); cyl(1.35, 1.45, .24, iron, 11.4, -8.2, -.95, machine);
  box(.5, .4, .4, black, 0, 0, -.2, pc); rbox(5.1, 3.25, .22, .12, black, 0, .5, 0, pc, .04);
  rbox(3.9, .12, 1.45, .05, dark, 0, -1.9, .55, pc, .03); rbox(2.7, .08, .9, .04, black, -.35, -1.8, .55, pc, .02); rbox(.36, .13, .55, .16, black, 1.45, -1.78, .55, pc, .04);
  const view = { lines: [], xyz: ['0.0000', '0.0000', '0.0000'], un: 'in' };
  const scr = paintTex(768, 480, (g, w, h) => {
    g.fillStyle = '#0e1622'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fd6'; g.fillRect(0, 0, w, 54); g.fillStyle = '#fff'; g.font = '700 28px Inter,sans-serif'; g.textAlign = 'left'; g.fillText('MEASUREMENT PROGRAM', 20, 37);
    view.xyz.forEach((v, i) => { const x = 20 + i * 250; g.fillStyle = '#18263a'; g.fillRect(x, 72, 228, 96); g.fillStyle = ['#ff8c8c', '#7ee0a0', '#86b4ff'][i]; g.font = '700 26px Inter,sans-serif'; g.fillText('XYZ'[i], x + 14, 106); g.fillStyle = '#eef3fb'; g.font = '700 42px Inter,sans-serif'; g.textAlign = 'right'; g.fillText(v, x + 216, 150); g.textAlign = 'left'; });
    g.fillStyle = '#8ea2c0'; g.font = '600 22px Inter,sans-serif'; g.fillText('RESULTS (' + view.un + ')', 20, 208);
    view.lines.slice(-6).forEach((l, i) => { g.fillStyle = i % 2 ? '#122033' : '#16253a'; g.fillRect(20, 222 + i * 40, 728, 38); g.fillStyle = '#e6eefb'; g.font = '600 22px Inter,sans-serif'; g.fillText(l, 34, 249 + i * 40); });
    if (!view.lines.length) { g.fillStyle = '#5f7494'; g.font = '500 24px Inter,sans-serif'; g.fillText('No features measured yet.', 34, 262); }
  });
  decal(4.82, 3.0, scr, 0, .5, .125, pc, true);
  let scrKey = '';
  function screen(xyz, lines, un) { const k = xyz.join() + lines.join() + un; if (k === scrKey) return; scrKey = k; view.xyz = xyz; view.lines = lines; view.un = un; scr.redraw(); }
  const cord = new T.CatmullRomCurve3([new T.Vector3(8.2, -1.0, 6.2), new T.Vector3(7.4, -4.6, 5.4), new T.Vector3(6.2, -5.6, 4.1), new T.Vector3(5.0, -3.4, 4.0)]);
  add(new T.Mesh(new T.TubeGeometry(cord, 48, .07, 10), rubber), 0, 0, 0, machine);

  /* ---------- the names Examine shows ---------- */
  const at = (p, x, y, z) => () => p.localToWorld(new T.Vector3(x, y, z));
  const parts = [
    { n: 'Granite table', at: at(machine, -5.6, 0, 4.2), d: 14, t: 'Flat, stable and stone: it does not rust or burr, and it moves very little with temperature. Parts are clamped to the threaded inserts.' },
    { n: 'Stand and vibration feet', at: at(machine, -6.1, -7.6, 4.4), d: 18, t: 'The table rests on pads on a heavy stand so floor shock from presses and forklifts does not reach the measurement.' },
    { n: 'Y guide and scale', at: at(machine, 7.5, -1.35, 3), d: 11, t: 'The bridge runs front to back on these guides. A fine scale on them tells the machine exactly where Y is.' },
    { n: 'Bridge', at: at(bridge, -3.2, 9.6, .7), d: 22, t: 'Carries the probe across the part. Its two legs move together in Y; a light, stiff beam lets it speed up and stop without ringing.' },
    { n: 'Air bearings', at: at(bridge, -7.3, -1.2, 1.1), d: 9, t: 'The machine rides on a film of clean, dry air a few ten-thousandths thick. Never push the bridge with the air off, and keep the guides wiped.' },
    { n: 'X carriage and Z housing', at: at(car, -.7, 10.4, 2.05), d: 13, t: 'Slides left to right along the beam and holds the ram. The cylinder on top counterbalances the ram so it cannot drop.' },
    { n: 'Z ram', at: at(ram, .45, 4.2, .45), d: 12, t: 'The square spindle that moves up and down. Its scale gives Z.' },
    { n: 'Indexing probe head', at: at(ram, .42, 1.86, 0), d: 5, t: 'Tilts (A) and rotates (B) the probe to reach faces at an angle. Each head position must be qualified before its points can be trusted.' },
    { n: 'Touch-trigger module', at: at(ram, .18, 1.1, .05), d: 4.2, t: 'The moment the stylus is deflected by a hair it sends a signal, and the machine latches all three scales. A magnetic joint lets it break away in a bump.' },
    { n: 'Stylus and ruby ball', at: at(ram, 0, 0, 0), d: 3.4, t: 'The ball does the touching. The software adds its radius back along the surface direction, using the size found when it was qualified.' },
    { n: 'Reference sphere', at: at(fixed, Q.cx, Q.cy, Q.z + Q.d / 2), d: 6, t: 'A ball of certified size and roundness. Touching it qualifies the stylus: the machine learns the ball’s true working diameter and where it sits.' },
    { n: 'Stylus rack', at: at(fixed, 4.6, 8.62, 1.15), d: 8, t: 'Holds spare stylus modules. A machine with a rack can change styli on its own and keep each one’s qualification.' },
    { n: 'Jog box', at: at(jog, -.36, -.3, .85), d: 7, t: 'Drive the axes by hand with the joysticks, slow the speed near the part, and hit the red stop if anything looks wrong.' },
    { n: 'Computer', at: at(pc, 0, 1.4, .15), d: 11, t: 'Runs the program, fits circles and planes to the points, builds the part’s coordinate system and reports results against the drawing.' },
    { n: 'Parts on the table', at: at(partRoot, 2.3, 2.55, 2.3), d: 13, t: 'A block with a bore and a boss, a plate with two holes and a ramp. Parts must be clean, still, and held without being squeezed out of shape.' }
  ];
  return { machine, bridge, car, ram, setBall, screen, parts, fixed };
};
