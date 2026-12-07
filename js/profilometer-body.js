/* The profilometer's body, modeled after a bench surface roughness tester: a granite plate, a column stand with its height wheel and clamp, the
   drive unit, the sliding pickup with its skid and diamond stylus, the control unit with a live screen and a working START key, the cable between
   them and a roughness calibration specimen. js/profilometer.js owns the motion and the math. */
window.__profBody = function (T, o) {
  'use strict';
  const { scene, TOPY, NY } = o, PI = Math.PI;
  const mat = (c, m, r, env) => { const x = new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r }); if (env != null) x.envMapIntensity = env; return x; };
  const add = (mesh, x, y, z, p) => { mesh.position.set(x, y, z); (p || scene).add(mesh); return mesh; };
  const box = (w, h, d, m, x, y, z, p) => add(new T.Mesh(new T.BoxGeometry(w, h, d), m), x, y, z, p);
  const cyl = (r0, r1, h, m, x, y, z, p, ax, seg) => { const c = new T.Mesh(new T.CylinderGeometry(r0, r1, h, seg || 40), m); if (ax === 'x') c.rotation.z = PI / 2; if (ax === 'z') c.rotation.x = PI / 2; return add(c, x, y, z, p); };
  const rr = (w, h, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; r = Math.min(r, a, b); s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return s; };
  const soft = (shape, depth, bev) => { const g = new T.ExtrudeGeometry(shape, { depth: Math.max(.001, depth - 2 * bev), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: 3, curveSegments: 16 }); g.translate(0, 0, -(depth - 2 * bev) / 2); return g; };
  const rbox = (w, h, d, r, m, x, y, z, p, b) => add(new T.Mesh(soft(rr(w, h, r), d, b == null ? .03 : b), m), x, y, z, p);
  const slab = (w, d, h, r, m, x, y, z, p, b) => { const g = soft(rr(w, d, r), h, b == null ? .03 : b); g.rotateX(-PI / 2); return add(new T.Mesh(g, m), x, y, z, p); };
  const knurl = (r, h, n, m, x, y, z, p) => { const g = new T.CylinderGeometry(r, r, h, n * 2, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i), c = q.getZ(i); if (Math.hypot(a, c) > r * .5 && (Math.round(Math.atan2(a, c) / (PI / n)) & 1)) { q.setX(i, a * .93); q.setZ(i, c * .93); } } g.computeVertexNormals(); const mm = m.clone(); mm.flatShading = true; return add(new T.Mesh(g, mm), x, y, z, p); };
  const paintTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; const go = () => { draw(g, w, h); t.needsUpdate = true; }; go(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(go); t.redraw = go; return t; };
  const decal = (w, h, tex, x, y, z, p, basic) => add(new T.Mesh(new T.PlaneGeometry(w, h), basic ? new T.MeshBasicMaterial({ map: tex, toneMapped: false }) : new T.MeshStandardMaterial({ map: tex, metalness: .05, roughness: .45, transparent: true, polygonOffset: true, polygonOffsetFactor: -2 })), x, y, z, p);

  const body = mat(0x2b313c, .45, .45, .55), dark = mat(0x161a20, .45, .45, .45), black = mat(0x0b0d10, .3, .5, .35), rubber = mat(0x07080a, .05, .85, .3);
  const alu = mat(0xc9ced8, .92, .3), chrome = mat(0xe6eaf1, 1, .14), face = mat(0x8f98a8, .85, .38), orange = mat(0xff7a2f, .2, .45), blue = mat(0x1f6fd6, .3, .4);
  // real surface texture: brushed streaks on the aluminum and steel, a fine cast grain on the housings, a pebbled skin on the rubber (bump + roughness maps, made here)
  (function(){
    const mk = draw => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); draw(g); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; };
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    const brushed = mk(g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++){ const v = 90 + rnd() * 80 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(rnd() * 256, rnd() * 256, 20 + rnd() * 120, .6 + rnd() * 1.2); } });
    const grain = mk(g => { g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++){ const v = 100 + rnd() * 60 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(rnd() * 256, rnd() * 256, 1 + rnd(), 1 + rnd()); } });
    const peb = mk(g => { g.fillStyle = '#707070'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 1800; i++){ const v = 80 + rnd() * 120 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.beginPath(); g.arc(rnd() * 256, rnd() * 256, 1.5 + rnd() * 2.5, 0, 6.3); g.fill(); } });
    [[alu, brushed, .1, 2], [chrome, brushed, .05, 2], [face, brushed, .09, 2]].forEach(a => { a[0].bumpMap = a[1]; a[0].bumpScale = a[2]; a[0].roughnessMap = a[1]; a[1].repeat.set(a[3], a[3]); });
    [[body, grain, .12], [dark, grain, .12], [black, grain, .09]].forEach(a => { a[0].bumpMap = a[1]; a[0].bumpScale = a[2]; a[1].repeat.set(3, 3); });
    rubber.bumpMap = peb; rubber.bumpScale = .3; peb.repeat.set(3, 3);
  })();

  /* ---------- granite plate ---------- */
  const gr = paintTex(512, 512, g => { g.fillStyle = '#15171b'; g.fillRect(0, 0, 512, 512); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 9000; i++) { const a = rnd(), v = (a < .65 ? 30 + rnd() * 22 : a < .92 ? 58 + rnd() * 28 : 110 + rnd() * 90) | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 5) + ')'; g.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 1.6, 1 + rnd() * 1.6); } });
  gr.wrapS = gr.wrapT = T.RepeatWrapping; gr.repeat.set(.34, .34);
  const granite = new T.MeshStandardMaterial({ map: gr, metalness: .12, roughness: .42 }); granite.envMapIntensity = .45; granite.color.setScalar(2.3);   // a lighter polished gray so the shadows on it can be seen
  slab(11.6, 6.4, .7, .12, granite, -.05, -.35, -.2, null, .05);
  for (const x of [-5.2, 5.1]) for (const z of [-2.9, 2.5]) cyl(.28, .32, .22, rubber, x, -.8, z);

  /* ---------- the column stand: base, column, height wheel, the clamp block that carries the drive unit ---------- */
  slab(1.75, 1.75, .38, .3, body, -5.0, .19, -2.1, null, .07);
  cyl(.31, .34, .14, alu, -5.0, .45, -2.1);
  cyl(.2, .2, 3.3, chrome, -5.0, 2.0, -2.1);
  box(.035, 3.2, .035, face, -5.0, 2.0, -1.895);
  cyl(.27, .27, .1, dark, -5.0, 3.68, -2.1); knurl(.34, .3, 26, dark, -5.0, 3.88, -2.1); cyl(.12, .12, .05, chrome, -5.0, 4.06, -2.1);
  rbox(.74, .62, .74, .14, body, -5.0, NY, -2.1, null, .05);
  cyl(.07, .07, .34, chrome, -5.5, NY, -2.1, null, 'x'); const lever = rbox(.11, .56, .11, .05, orange, -5.68, NY + .17, -2.1); lever.rotation.z = .5;
  cyl(.11, .11, 1.55, alu, -5.0, NY, -1.12, null, 'z'); rbox(.5, .4, .42, .1, body, -4.95, NY, -.32);
  cyl(.15, .15, .62, chrome, -4.7, NY, -.02, null, 'x'); knurl(.19, .1, 18, dark, -4.98, NY, -.32 + .3).rotation.x = PI / 2;

  /* ---------- the drive unit ---------- */
  const unit = new T.Group(); unit.position.set(-3.15, NY, 0); scene.add(unit);
  rbox(2.75, .98, 1.02, .2, body, 0, 0, 0, unit, .07);
  rbox(2.6, .1, .92, .04, face, 0, .53, 0, unit, .02);
  rbox(.14, .8, .86, .06, dark, 1.4, -.01, 0, unit, .02); rbox(.14, .8, .86, .06, dark, -1.4, -.01, 0, unit, .02);
  box(2.4, .035, .02, blue, 0, -.31, .52, unit);
  const nameTex = paintTex(640, 150, g => { g.clearRect(0, 0, 640, 150); g.fillStyle = '#f1f4f8'; g.font = '800 58px Inter,sans-serif'; g.fillText('DRIVE UNIT', 6, 66); g.fillStyle = '#9fb0c8'; g.font = '600 32px Inter,sans-serif'; g.fillText('0.5 mm/s  ·  travel 0.5 in', 8, 120); });
  decal(1.55, .363, nameTex, -.4, .08, .522, unit);
  const led = add(new T.Mesh(new T.SphereGeometry(.058, 16, 12), new T.MeshBasicMaterial({ color: 0x405040 })), .98, .12, .52, unit); cyl(.085, .085, .03, black, .98, .12, .512, unit, 'z');
  knurl(.2, .14, 20, dark, -1.56, .02, 0, unit).rotation.z = PI / 2; cyl(.06, .06, .06, chrome, -1.65, .02, 0, unit, 'x');
  cyl(.11, .11, .18, chrome, -.95, -.04, -.58, unit, 'z');
  cyl(.17, .17, .12, chrome, 1.52, 0, 0, unit, 'x'); cyl(.14, .14, .06, black, 1.6, 0, 0, unit, 'x');

  /* ---------- the pickup: slide rod, detector body, skid, stylus lever and diamond ---------- */
  const pickup = new T.Group(); scene.add(pickup);
  const rod = cyl(.085, .085, 1, chrome, 0, 0, 0, pickup, 'x');
  const nose = new T.Group(); pickup.add(nose);
  cyl(.135, .135, .62, alu, -.24, 0, 0, nose, 'x'); cyl(.15, .15, .07, dark, -.52, 0, 0, nose, 'x'); cyl(.145, .145, .035, orange, -.4, 0, 0, nose, 'x');
  rbox(.36, .34, .27, .09, dark, .06, -.03, 0, nose, .03);
  const drop = NY - TOPY;                                                                      // from the rod's height down to the surface
  const skid = new T.Group(); nose.add(skid);
  rbox(.085, drop - .22, .15, .03, alu, -.13, -(drop - .22) / 2 - .13, 0, skid, .012);
  const shoe = add(new T.Mesh(new T.SphereGeometry(.065, 24, 18), chrome), -.13, -drop + .045, 0, skid); shoe.scale.set(1.5, .7, 1.25);
  const arm = cyl(.034, .017, .55, chrome, 0, 0, 0, pickup, null, 18);
  const tipG = new T.Mesh(new T.ConeGeometry(.03, .16, 18), new T.MeshPhysicalMaterial({ color: 0xcfe9ff, metalness: .2, roughness: .04, clearcoat: 1, emissive: 0x14283a })); tipG.rotation.x = PI; pickup.add(tipG);

  /* ---------- the control unit: a tilted screen with keys, on its own foot ---------- */
  const ctl = new T.Group(); ctl.position.set(2.75, 1.78, -2.35); ctl.rotation.set(-.2, -.13, 0); scene.add(ctl);
  slab(2.2, 1.15, .16, .25, dark, 2.75, .08, -2.55); rbox(.7, 1.0, .18, .08, dark, 2.75, .6, -2.72);
  rbox(3.3, 2.2, .3, .22, body, 0, 0, 0, ctl, .07); rbox(3.06, 1.55, .05, .08, black, 0, .22, .16, ctl, .012);
  const view = { lines: null };
  const scr = paintTex(900, 440, (g, w, h) => {
    const v = view.lines; g.fillStyle = '#eef3f9'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f6fd6'; g.fillRect(0, 0, w, 58); g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = '700 30px Inter,sans-serif'; g.fillText('SURFACE ROUGHNESS', 18, 40); g.textAlign = 'right'; if (!v) return;
    g.fillText(v.cond, w - 18, 40); g.textAlign = 'left';
    [['Ra', v.ra], ['Rz', v.rz]].forEach((p, i) => { const y = 142 + i * 96; g.fillStyle = '#0d1830'; g.font = '800 50px Inter,sans-serif'; g.fillText(p[0], 24, y); g.textAlign = 'right'; g.font = '800 76px Inter,sans-serif'; g.fillText(p[1], 400, y + 6); g.textAlign = 'left'; g.font = '600 26px Inter,sans-serif'; g.fillStyle = '#56677f'; g.fillText(v.un, 416, y); });
    g.fillStyle = '#0d1830'; g.fillRect(520, 78, 362, 234); g.strokeStyle = '#33476a'; g.beginPath(); g.moveTo(520, 195); g.lineTo(882, 195); g.stroke();
    if (v.pts && v.pts.length > 1) { g.strokeStyle = '#c8ff3d'; g.lineWidth = 2; g.beginPath(); v.pts.forEach((q, i) => { const x = 524 + q[0] * 354, y = 195 - q[1] * 105; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
    g.fillStyle = '#d5deea'; g.fillRect(0, 338, w, 102); g.fillStyle = '#16233a'; g.font = '700 30px Inter,sans-serif'; g.fillText(v.status, 24, 399);
    g.fillStyle = '#9fb0c8'; g.fillRect(520, 378, 362, 22); g.fillStyle = '#1f6fd6'; g.fillRect(520, 378, 362 * v.pos, 22);
  });
  decal(2.94, 1.437, scr, 0, .22, .19, ctl, true);
  let sk = '';
  function screen(v) { const k = [v.ra, v.rz, v.un, v.cond, v.status, v.pos.toFixed(3), v.pts.length].join(); if (k === sk) return; sk = k; view.lines = v; scr.redraw(); }
  const keys = [];
  const key = (id, label, x, w, color) => { const g = new T.Group(); g.position.set(x, -.81, .17); ctl.add(g); const m = mat(color, .15, .6, .4); rbox(w, .31, .09, .1, m, 0, 0, 0, g, .02); decal(w, .31, paintTex(Math.round(w * 220), 68, (c, W, H) => { c.clearRect(0, 0, W, H); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 32px Inter,sans-serif'; c.fillText(label, W / 2, H / 2 + 2); }), 0, 0, .047, g); g.traverse(q => { q.userData.key = id; }); keys.push({ id, g, t: 0 }); };
  key('start', 'START / STOP', -.82, 1.2, 0x2f9e57); key('reset', 'RETURN', .35, .82, 0x39414f); key('unit', 'µin / µm', 1.17, .66, 0x39414f);
  const cable = new T.CatmullRomCurve3([new T.Vector3(-4.1, NY - .04, -.7), new T.Vector3(-3.8, .9, -1.8), new T.Vector3(-2.2, .08, -2.9), new T.Vector3(.4, .08, -3.1), new T.Vector3(1.5, .5, -3.0), new T.Vector3(1.9, 1.35, -2.65)]);
  { const tg = new T.TubeGeometry(cable, 80, .055, 10), pa = tg.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) < .004) pa.setY(i, .004); add(new T.Mesh(tg, rubber), 0, 0, 0); }   // (the spline overshoots between its low points and used to dip .08 into the granite: nothing goes below the plate top)

  /* ---------- the calibration specimen in its holder ---------- */
  const spec = new T.Group(); spec.position.set(4.45, 0, 1.2); spec.rotation.y = -.25; scene.add(spec);
  slab(1.55, 1.15, .28, .14, body, 0, .14, 0, spec, .05);
  const st = paintTex(256, 160, g => { g.fillStyle = '#c3c9d4'; g.fillRect(0, 0, 256, 160); for (let x = 4; x < 256; x += 7) { g.fillStyle = '#7f8899'; g.fillRect(x, 0, 3, 160); } });
  const top = add(new T.Mesh(new T.PlaneGeometry(.86, .44), new T.MeshStandardMaterial({ map: st, metalness: .85, roughness: .3 })), 0, .283, -.2, spec); top.rotation.x = -PI / 2;
  const lt = paintTex(512, 150, g => { g.fillStyle = '#e7ebf1'; g.fillRect(0, 0, 512, 150); g.fillStyle = '#101620'; g.textAlign = 'center'; g.font = '800 37px Inter,sans-serif'; g.fillText('ROUGHNESS SPECIMEN', 256, 58); g.font = '700 42px Inter,sans-serif'; g.fillText('Ra 117 µin  (2.97 µm)', 256, 120); });
  const lab = decal(1.3, .38, lt, 0, .284, .28, spec); lab.rotation.x = -PI / 2;

  const at = (p, x, y, z) => () => p.localToWorld(new T.Vector3(x, y, z));
  const parts = [
    { n: 'Granite plate', at: at(scene, 1.4, 0, 2.6), d: 9, t: 'A solid, flat footing. The tester measures marks a few millionths high, so it must not rock or pick up vibration. Do not lean on the bench during a trace.' },
    { n: 'Column stand', at: at(scene, -5.0, 3.0, -1.9), d: 7, t: 'Holds the drive unit over the part. The column is square to the plate.' },
    { n: 'Height wheel', at: at(scene, -5.0, 3.9, -1.76), d: 5, t: 'Raises and lowers the drive unit. Bring the pickup down gently until the stylus is in range; never drop it onto the part.' },
    { n: 'Height clamp', at: at(scene, -5.68, NY + .17, -2.0), d: 5, t: 'Locks the height once the stylus is in range, so nothing settles during the trace.' },
    { n: 'Drive unit', at: at(unit, .3, .55, .45), d: 7, t: 'A motor pulls the pickup along a very straight guide at a steady speed, usually 0.020 in/s (0.5 mm/s) while measuring. The drive must be parallel to the surface.' },
    { n: 'Pickup (detector)', at: at(nose, -.3, .14, .05), d: 3.6, t: 'Senses how far the stylus moves up and down, to millionths of an inch, and turns it into a signal.' },
    { n: 'Skid', at: at(skid, -.13, -drop + .06, .1), d: 2.8, t: 'A smooth rounded shoe riding beside the stylus. It follows the general shape so the part need not be perfectly level. Skidless pickups are used when waviness or form matter, or beside an edge.' },
    { n: 'Diamond stylus', at: at(tipG, 0, 0, 0), d: 2.6, t: 'A cone of diamond with a tip radius of 2, 5 or 10 micrometers. It cannot reach into valleys narrower than itself, so a blunt tip reads rough surfaces smoother. It is delicate: never slide it sideways.' },
    { n: 'Part and trace', at: at(scene, 1.2, TOPY, .9), d: 6, t: 'Trace across the lay (across the feed or grinding marks) unless the drawing says otherwise. The orange marks show the length that is evaluated.' },
    { n: 'Control unit', at: at(ctl, 0, 1.0, .2), d: 7, t: 'Sets the cutoff, evaluation length and parameters, runs the trace and shows the results and profile. Its keys here work.' },
    { n: 'Pickup cable', at: at(scene, -1.0, .1, -3.0), d: 8, t: 'Carries the signal and the drive power. Keep it slack and out of the way: a tugged cable shows up in the trace.' },
    { n: 'Calibration specimen', at: at(spec, 0, .3, -.2), d: 4, t: 'A surface with a certified Ra. Trace it before measuring: if the reading is off by more than the tolerance on its certificate, the tester is adjusted to it, and a damaged stylus shows up here.' }
  ];
  return { unit, led, pickup, rod, nose, arm, tipG, ctl, screen, keys, parts };
};
