/* The Microhite's body, modeled after a real column height gage: cast base on three air pads with an air button and a push grip, a column with
   aluminum rails and a printed front, a handwheel, the carriage with its probe holder and clamp knob, the control panel with a working keypad on a
   swivel arm, and the granite plate on its steel stand. js/microhite.js owns the motion and the math; this file only builds things to look at.
   Instrument coordinates: inches, y up, the probe points toward -x, +z is the front. */
window.__mhBody = function (T, o) {
  'use strict';
  const { scene, LA, LS, RA, RS } = o, PI = Math.PI;
  const mat = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });
  const add = (mesh, x, y, z, p) => { mesh.position.set(x, y, z); (p || scene).add(mesh); return mesh; };
  const box = (w, h, d, m, x, y, z, p) => add(new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z, p);
  const cyl = (r0, r1, h, m, x, y, z, p, ax, seg) => { const c = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 40), m); if (ax === 'x') c.rotation.z = PI / 2; if (ax === 'z') c.rotation.x = PI / 2; return add(c, x, y, z, p); };
  const rr = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const soft = (shape, depth, bev) => { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.001, depth - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 20 }); g.translate(0, 0, -(depth - 2 * bev) / 2); return g; };
  // a box with rounded corners seen from the front (r) and beveled edges (b)
  const rbox = (w, h, d, r, m, x, y, z, p, b) => add(new T.Mesh(soft(rr(w, h, r), d, b == null ? .04 : b), m), x, y, z, p);
  // a slab with a rounded outline seen from above
  const slab = (w, d, h, r, m, x, y, z, p, b) => { const g = soft(rr(w, d, r), h, b == null ? .06 : b); g.rotateX(-PI / 2); return add(new T.Mesh(g, m), x, y, z, p); };
  // a texture drawn on a canvas, drawn again once the Inter font has arrived
  const paintTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; const go = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; go(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); return t; };
  const decal = (w, h, tex, x, y, z, p, extra) => add(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial(Object.assign({ map: tex, metalness: .05, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 }, extra))), x, y, z, p);
  const knurl = (r, h, n, m, deep) => { const g = new T.CylinderGeometry(r, r, h, n * 2, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), q = Math.hypot(x, z); if (q > r * .5) { const k = Math.round(Math.atan2(x, z) / (PI / n)); const s = (k & 1) ? 1 - (deep || .05) : 1; p.setX(i, x * s); p.setZ(i, z * s); } } g.computeVertexNormals(); const mm = m.clone(); mm.flatShading = true; return new T.Mesh(g, mm); };

  const cast = mat(0x15171b, .55, .48), gloss = mat(0x0c0d10, .45, .26), alu = mat(0xc6ccd4, .96, .3), steel = mat(0xd3d9e2, .96, .2), dull = mat(0x8c939e, .9, .42);
  const rubber = mat(0x08090a, .05, .8), green = mat(0x2fae45, .3, .4), orange = new T.MeshStandardMaterial({ color: 0xff6a1f, emissive: 0x8a2c00, metalness: .1, roughness: .5 });
  for (const m of [cast, gloss, rubber, green]) m.envMapIntensity = .38;                       // black paint stays black under the studio lights
  const ledMat = new T.MeshBasicMaterial({ color: 0x24301f, toneMapped: false });

  /* ---------- granite surface plate on its stand ---------- */
  const grTex = paintTex(512, 512, g => { g.fillStyle = '#191b1f'; g.fillRect(0, 0, 512, 512); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 11000; i++) { const a = rnd(), v = a < .6 ? 36 + rnd() * 22 : a < .9 ? 60 + rnd() * 32 : 120 + rnd() * 95; g.fillStyle = 'rgb(' + (v | 0) + ',' + (v | 0) + ',' + ((v + 5) | 0) + ')'; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 1.7, 1 + rnd() * 1.7); } });
  grTex.wrapS = grTex.wrapT = T.RepeatWrapping; grTex.repeat.set(.22, .22);
  const granite = new T.MeshStandardMaterial({ map: grTex, metalness: .15, roughness: .38 });
  granite.envMapIntensity = .5;
  const plate = slab(24, 12, 2.6, .12, granite, 2, -1.3, 0, null, .05); plate.name = 'granite';
  const tagTex = paintTex(512, 128, g => { g.fillStyle = '#c9ced6'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#12161d'; g.textAlign = 'center'; g.font = '800 34px Inter,sans-serif'; g.fillText('GRANITE SURFACE PLATE', 256, 55); g.font = '600 26px Inter,sans-serif'; g.fillText('GRADE AA  ·  24 × 12 IN', 256, 100); });
  decal(3.4, .85, tagTex, -6.5, -1.3, 6.012, null, { metalness: .5 });
  const stand = new T.Group(); scene.add(stand); const iron = mat(0x2b303a, .7, .5);
  for (const x of [-8.6, 12.6]) for (const z of [-4.6, 4.6]) { box(.8, 5.4, .8, iron, x, -5.55, z, stand); cyl(.22, .22, .5, steel, x, -8.5, z, stand); cyl(.65, .75, .26, rubber, x, -8.87, z, stand); }
  for (const z of [-4.6, 4.6]) { box(22, .55, .55, iron, 2, -2.9, z, stand); box(22, .45, .45, iron, 2, -7.2, z, stand); }
  for (const x of [-8.6, 12.6]) { box(.55, .55, 9.2, iron, x, -2.9, 0, stand); box(.45, .45, 9.2, iron, x, -7.2, 0, stand); }
  for (const [x, z] of [[-6.5, 3.6], [10.5, 3.6], [2, -3.9]]) cyl(.55, .55, .12, rubber, x, -2.66, z, stand);

  /* ---------- the instrument ---------- */
  const inst = new T.Group(); scene.add(inst);
  // base: air pads, cast body, the plinth under the column, push grip and air button
  const pads = [[1.55, 1.75], [1.55, -1.6], [4.05, .15]];
  for (const [x, z] of pads) { cyl(.46, .5, .07, steel, x, .035, z, inst); cyl(.2, .2, .075, rubber, x, .034, z, inst); }
  slab(3.75, 4.9, .56, 1.15, cast, 2.84, .35, .1, inst, .12);
  slab(3.45, 4.5, .1, 1.05, gloss, 2.86, .66, .1, inst, .03);
  slab(1.85, 2.5, .4, .45, cast, 1.86, .9, .02, inst, .1);
  const nameTex = paintTex(512, 96, g => { g.fillStyle = '#e8ebf0'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 54px Inter,sans-serif'; g.fillText('MICRO-HITE  350', 256, 50); });
  decal(1.75, .33, nameTex, 2.45, .36, 2.565, inst);
  const grip = new T.Group(); grip.position.set(4.28, .72, -1.05); inst.add(grip);
  for (const z of [-.55, .55]) cyl(.13, .16, .46, cast, 0, .18, z, grip);
  cyl(.17, .17, 1.42, rubber, 0, .45, 0, grip, 'z');
  const airBtn = new T.Group(); airBtn.position.set(3.95, .72, 1.6); inst.add(airBtn);
  cyl(.34, .36, .1, steel, 0, .03, 0, airBtn); cyl(.24, .26, .14, mat(0x2f7ed8, .3, .35), 0, .1, 0, airBtn);
  const airTex = paintTex(160, 64, g => { g.fillStyle = '#cfd5de'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 40px Inter,sans-serif'; g.fillText('AIR', 80, 34); });
  const airTag = decal(.56, .22, airTex, 3.95, .716, 2.12, inst); airTag.rotation.x = -PI / 2;

  // column: dark core, two aluminum rails, the guide slot on the probe side, printed front, rounded cap
  const COL0 = 1.05, COL1 = 13.55, CH = COL1 - COL0, CY = (COL0 + COL1) / 2;
  rbox(1.3, CH, 1.5, .08, gloss, 1.7, CY, 0, inst);
  for (const x of [1.02, 2.38]) { rbox(.24, CH, 1.72, .1, alu, x, CY, 0, inst, .04); box(.03, CH - .1, .06, dull, x, CY, .875, inst); }
  box(.03, CH - .35, .52, rubber, .887, CY, 0, inst);                                            // the slot the carriage runs in
  for (const z of [-.2, .2]) box(.035, CH - .4, .045, steel, .883, CY, z, inst);
  const face = paintTex(240, 2500, (g, w, h) => {
    const yy = v => h - (v - COL0) * (h / CH);                                                    // canvas y of a height in inches
    g.fillStyle = '#0d1830'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#14a0d8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, yy(8.4)); g.lineTo(0, yy(5.2)); g.closePath(); g.fill();
    g.fillStyle = '#0a77a6'; g.beginPath(); g.moveTo(0, yy(5.2)); g.lineTo(w, yy(8.4)); g.lineTo(w, yy(7.9)); g.lineTo(0, yy(4.7)); g.closePath(); g.fill();
    g.fillStyle = '#f4f7fb'; g.fillRect(70, yy(13.15), 100, 100); g.strokeStyle = '#14a0d8'; g.lineWidth = 14; g.beginPath(); g.arc(120, yy(13.15) + 50, 28, .5, PI * 1.85); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.92)'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '700 30px Inter,sans-serif';
    for (let k = 3; k <= 25; k++) { const v = k / 2; if (v < COL0 + .2 || v > 12.4) continue; g.fillRect(0, yy(v) - 2, k % 2 ? 22 : 40, 4); if (!(k % 2)) g.fillText(String(v), 48, yy(v)); }
    g.textAlign = 'center'; g.font = '800 92px Inter,sans-serif'; g.fillStyle = 'rgba(255,255,255,.96)'; g.fillText('350', 136, yy(6.2));
    g.save(); g.translate(156, yy(3.9)); g.rotate(-PI / 2); g.font = '700 82px Inter,sans-serif'; g.textAlign = 'center'; g.fillText('Micro-Hite', 0, 0); g.restore();
  });
  decal(1.12, CH, face, 1.7, CY, .758, inst, { roughness: .32 });
  rbox(1.78, .62, 1.96, .26, cast, 1.7, COL1 + .27, 0, inst, .1); slab(1.4, 1.5, .08, .3, rubber, 1.7, COL1 + .6, 0, inst, .02);
  box(1.66, .07, 1.84, alu, 1.7, COL1 - .05, 0, inst);
  const idTex = paintTex(256, 160, g => { g.fillStyle = '#d5dae1'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#11151c'; g.font = '700 24px Inter,sans-serif'; g.fillText('MICRO-HITE 350', 16, 38); g.font = '500 20px Inter,sans-serif'; g.fillText('Range 14 in / 365 mm', 16, 76); g.fillText('Resolution .0001 in', 16, 106); g.fillText('S/N 5C0417', 16, 136); });
  const idp = decal(.95, .6, idTex, 1.7, 6, -.76, inst); idp.rotation.y = PI;

  // handwheel on the front of the column (turning it drives the carriage), with its crank knob
  const WY = 1.9, WR = .62;
  cyl(.5, .54, .2, cast, 1.7, WY, .85, inst, 'z');
  const wheel = new T.Group(); wheel.position.set(1.7, WY, 1.12); inst.add(wheel);
  const rim = knurl(WR, .32, 36, mat(0x14161a, .4, .5), .045); rim.rotation.x = PI / 2; wheel.add(rim);
  cyl(.47, .47, .05, gloss, 0, 0, .17, wheel, 'z'); cyl(.19, .22, .14, cast, 0, 0, .24, wheel, 'z'); cyl(.1, .1, .04, steel, 0, 0, .32, wheel, 'z');
  cyl(.1, .1, .22, rubber, 0, .34, .29, wheel, 'z'); cyl(.075, .075, .02, steel, 0, .34, .41, wheel, 'z');

  // carriage with the index mark, contact lamp, probe holder and the probe arm
  const carr = new T.Group(); inst.add(carr);
  rbox(.56, 1.56, 1.22, .14, cast, .59, .67, 0, carr, .06); rbox(.4, 1.2, .1, .1, gloss, .59, .72, .65, carr, .02);
  box(.34, .028, .03, orange, .98, 0, .885, carr); box(.1, .028, .27, orange, .81, 0, .765, carr);
  cyl(.1, .1, .05, steel, .59, 1.08, .72, carr, 'z');
  const led = add(new T.Mesh(new T.SphereGeometry(.065, 20, 14), ledMat), .59, 1.08, .75, carr);
  // the probe holder drops from the carriage to a thin clamp level with the ball
  const low = new T.Group(); low.position.y = -LS; carr.add(low);
  rbox(.12, LS - .02, .46, .04, dull, .37, LS / 2, 0, low, .02);                                // the drop bracket
  rbox(.34, .13, .3, .04, dull, .17, 0, 0, low, .02); box(.35, .012, .31, rubber, .17, .01, 0, low);   // the clamp and its split
  for (const x of [.08, .26]) { cyl(.028, .028, .03, steel, x, -.02, .16, low, 'z'); cyl(.013, .013, .035, rubber, x, -.02, .16, low, 'z', 6); }
  const clamp = knurl(.12, .13, 18, green, .07); clamp.position.set(.17, .2, 0); low.add(clamp); cyl(.045, .045, .08, steel, .17, .1, 0, low); cyl(.055, .055, .018, steel, .17, .272, 0, low);
  cyl(RA, RA, LA - .49, steel, (-LA + .55 + .06) / 2, 0, 0, low, 'x', 24);
  cyl(.085, .085, .32, dull, -.16, 0, 0, low, 'x', 24); const ring = knurl(.1, .12, 16, steel, .065); ring.rotation.z = PI / 2; ring.position.set(-.36, 0, 0); low.add(ring);
  const probe = new T.Group(); probe.position.set(-LA, 0, 0); low.add(probe);                    // the universal tip: origin = center of the ball
  cyl(.06, .06, .2, steel, .45, 0, 0, probe, 'x', 24); cyl(.062, .062, .03, rubber, .52, 0, 0, probe, 'x', 24);   // the insert's collet
  cyl(RS, RS, .35, dull, .175, 0, 0, probe, 'x', 18);                                            // the slim stem out to the ball
  const ball = add(new T.Mesh(new T.SphereGeometry(1, 40, 28), new T.MeshStandardMaterial({ color: 0x8a0a22, emissive: 0x2a0008, metalness: .35, roughness: .1, envMapIntensity: .7 })), 0, 0, 0, probe);

  // control panel on its swivel arm: screen above, working keypad below
  const PX = 4.1, PY = 5.0;
  cyl(.2, .2, .34, cast, 2.58, PY - .5, .2, inst, 'x'); box(.8, .26, .2, cast, 2.95, PY - .5, .22, inst); cyl(.24, .24, .3, dull, 3.35, PY - .5, .26, inst, 'z');
  const panel = new T.Group(); panel.position.set(PX, PY, .62); panel.rotation.set(-.1, -.1, 0); inst.add(panel);
  rbox(3.02, 3.46, .4, .26, cast, 0, 0, 0, panel, .07); rbox(2.86, 1.5, .06, .1, rubber, 0, .8, .2, panel, .015);
  const brandTex = paintTex(512, 56, g => { g.fillStyle = '#14a0d8'; g.fillRect(0, 12, 70, 32); g.fillStyle = '#e8ebf0'; g.font = '800 30px Inter,sans-serif'; g.textBaseline = 'middle'; g.fillText('MICRO-HITE', 88, 29); });
  decal(2.5, .27, brandTex, -.12, 1.62, .206, panel);
  const lcdCv = document.createElement('canvas'); lcdCv.width = 512; lcdCv.height = 256; const lcdTex = new T.CanvasTexture(lcdCv); lcdTex.encoding = T.sRGBEncoding; lcdTex.anisotropy = 4;
  add(new T.Mesh(new T.PlaneGeometry(2.6, 1.3), new T.MeshBasicMaterial({ map: lcdTex, toneMapped: false })), 0, .8, .236, panel);
  const keys = [];
  const key = (id, label, x, y, w, color, ink) => {
    const g = new T.Group(); g.position.set(x, y, .215); panel.add(g);
    const km = mat(color, .15, .65); km.envMapIntensity = .35; rbox(w, .29, .1, .075, km, 0, 0, 0, g, .02);
    const t = paintTex(Math.round(w * 240), 70, (c, W, H) => { c.fillStyle = ink || '#e9edf3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + (label.length > 6 ? 27 : 36) + 'px Inter,sans-serif'; c.fillText(label, W / 2, H / 2 + 2); });
    decal(w, .29, t, 0, 0, .053, g);
    g.traverse(q => { q.userData.key = id; }); keys.push({ id, g, t: 0 });
  };
  [['7', '8', '9'], ['4', '5', '6'], ['1', '2', '3'], ['0', '.', '+/-']].forEach((row, j) => row.forEach((c, i) => key('d' + c, c, -1.07 + i * .47, -.2 - j * .36, .4, 0x2b2f37)));
  key('zero', 'ZERO', .45, -.2, .58, 0x14a0d8, '#06121c'); key('preset', 'PRESET', 1.09, -.2, .6, 0x3a404b);
  key('unit', 'in / mm', .77, -.56, 1.22, 0x3a404b);
  key('reset', 'MIN MAX', .45, -.92, .58, 0x3a404b); key('clear', 'CLEAR', 1.09, -.92, .6, 0x8a2f35);
  key('enter', 'ENTER', .77, -1.28, 1.22, 0x2f8f4e);
  const curve = new T.CatmullRomCurve3([new T.Vector3(PX - .3, PY - 1.7, .55), new T.Vector3(PX - .45, 2.4, .2), new T.Vector3(3.5, 1.35, -.55), new T.Vector3(2.75, .86, -.75)]);
  add(new T.Mesh(new T.TubeGeometry(curve, 48, .055, 10), rubber), 0, 0, 0, inst);

  /* ---------- the names Examine shows, each with the point it is pinned to ---------- */
  const at = (p, x, y, z) => () => p.localToWorld(new T.Vector3(x, y, z));
  const parts = [
    { n: 'Cast base', at: at(inst, 2.6, .4, 2.55), d: 9, t: 'A heavy cast base keeps the column square to the plate and stops it tipping. It must sit on a clean, stoned surface plate.' },
    { n: 'Air cushion pads', at: at(inst, 4.55, .06, .15), d: 7, t: 'Three pads under the base blow a thin film of air, so the gage floats and slides without scrubbing the granite. With the air off it sits down and stays put.' },
    { n: 'Air button', at: at(airBtn, 0, .18, 0), d: 6, t: 'Hold it to float the gage while you move it. Let go before you take a reading.' },
    { n: 'Push grip', at: at(grip, 0, .6, 0), d: 7, t: 'Move the gage by pushing here, low on the base. Pushing on the column or the panel rocks it.' },
    { n: 'Column and guide', at: at(inst, 2.5, 10.6, .4), d: 15, t: 'The column holds the guideway the carriage rides on and a sealed linear scale inside. Its squareness to the base is why heights are true.' },
    { n: 'Handwheel', at: at(wheel, 0, 0, .35), d: 6, t: 'Turns to drive the carriage up and down. Approach a surface smoothly; the gage takes the reading at its own measuring force.' },
    { n: 'Carriage and contact lamp', at: at(carr, .59, 1.08, .75), d: 6, t: 'Rides the column and carries the probe. The lamp lights while the ball is touching.' },
    { n: 'Probe holder and clamp', at: at(clamp, 0, .08, 0), d: 4.5, t: 'The green knob clamps the probe arm. Check it is snug: a loose probe is the most common cause of readings that wander.' },
    { n: 'Probe arm', at: at(low, -LA / 2, 0, 0), d: 9, t: 'Reaches out to the part. A longer arm reaches farther and also sags more, so use the shortest one that reaches, and zero with it fitted.' },
    { n: 'Universal tip and ruby ball', at: at(probe, 0, 0, 0), d: 3.2, t: 'One hard, round ball on a slim stem. Its bottom measures surfaces from above and its top measures them from below, so the tip never has to be turned or swapped. The gage adds or takes off the ball radius by itself.' },
    { n: 'Display', at: at(panel, 0, 1.2, .24), d: 7.5, t: 'Shows the height from your zero to .0001 in, which side of the ball is touching, and a dot while it is touching.' },
    { n: 'Keypad', at: at(panel, -.2, -.74, .27), d: 7.5, t: 'ZERO makes this height 0. Type a value and press PRESET (or ENTER) to make this height that value. These keys work here: click them.' },
    { n: 'Panel arm and cable', at: at(inst, 3.5, 1.5, -.5), d: 9, t: 'The panel swivels so you can read it from where you stand. The cable carries the scale and probe signals from the column.' },
    { n: 'Granite surface plate', at: at(scene, -8.6, 0, 4.4), d: 16, t: 'The reference every height is measured from. Wipe it before you start, and never drag a rough part across it.' }
  ];

  return { inst, carr, probe, ball, ledMat, wheel, wheelR: WR * .75, panel, lcdCv, lcdTex, keys, parts, mat, box, cyl, panelAt: () => panel.localToWorld(new T.Vector3(0, 0, .2)) };
};
