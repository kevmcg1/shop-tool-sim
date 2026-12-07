/* Dial indicator hardware, modelled on the common AGD group 2 plunger indicator and a switchable magnetic base stand:
   satin chrome case, black knurled bezel that turns with the face, bezel clamp screw, top bushing with the lifting cap that rises with the spindle, lug back,
   3/8 in stem, spindle, threaded contact point with wrench flats; V-bottom magnetic base with its ON/OFF knob, post, clamp blocks with knurled knobs and a fine adjuster.
   window.__indBody(T, { scene, ind, faceG, steel }) returns the moving pieces. 1 unit = 1 inch. */
window.__indBody = function(T, o){
  'use strict';
  const { scene, ind, faceG, steel } = o, TAU = Math.PI * 2;
  const satin = steel(0xc3c9d4, .95, .34), bright = steel(0xeef1f6, 1, .16), soft = steel(0x9aa3b2, .9, .3), black = steel(0x050607, .35, .5), dark = steel(0x1b1e24, .6, .45); black.envMapIntensity = .45;
  const add = (parent, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); parent.add(m); return m; };
  const cyl = (parent, r0, r1, h, mat, x, y, z, axis, seg) => { const g = new T.CylinderGeometry(r0, r1, h, seg || 40); if (axis === 'z') g.rotateX(Math.PI / 2); if (axis === 'x') g.rotateZ(-Math.PI / 2); return add(parent, g, mat, x, y, z); };
  const box = (parent, w, h, d, mat, x, y, z) => add(parent, new T.BoxGeometry(w, h, d), mat, x, y, z);
  // a knurled disc along +z: straight teeth round the rim, optionally with a hole through the middle
  function knurl(r, depth, teeth, bite, hole){
    const s = new T.Shape(), n = teeth * 4; for (let i = 0; i <= n; i++){ const a = i / n * TAU, rr = (i % 4 < 2) ? r : r - bite; if (!i) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    if (hole){ const h = new T.Path(); h.absarc(0, 0, hole, 0, TAU, true); s.holes.push(h); }
    const b = Math.min(.014, depth * .15), g = new T.ExtrudeGeometry(s, { depth: depth - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b * .6, bevelOffset: -b * .6, bevelSegments: 2, curveSegments: 96 });
    g.translate(0, 0, -(depth - 2 * b) / 2); return g;
  }
  // a turned profile (radius, height pairs) round the z axis
  const turned = (pts, seg) => { const g = new T.LatheGeometry(pts.map(q => new T.Vector2(q[0], q[1])), seg || 96); g.rotateX(Math.PI / 2); return g; };

  /* ---------- the case ---------- */
  add(ind, turned([[0, -.36], [1.1, -.36], [1.17, -.33], [1.2, -.26], [1.2, .3], [1.16, .35], [1.0, .36], [0, .36]]), satin);
  add(ind, turned([[0, -.47], [.96, -.47], [1.02, -.44], [1.03, -.36], [0, -.36]]), soft);                      // back cap
  [45, 135, 225, 315].forEach(d => { const a = d / 360 * TAU, x = Math.cos(a) * .82, y = Math.sin(a) * .82; cyl(ind, .07, .07, .03, bright, x, y, -.475, 'z'); box(ind, .11, .018, .012, black, x, y, -.495); });
  const lug = box(ind, .34, .66, .24, satin, 0, .42, -.58); lug.userData.name = 'lug';
  cyl(ind, .1, .1, .352, black, 0, .55, -.58, 'x');                                                           // the lug's cross hole
  // the bezel: knurled black ring round the crystal, turning with the face
  const bezelMesh = add(faceG, knurl(1.27, .22, 150, .028, 1.005), black, 0, 0, -.05);
  add(faceG, new T.TorusGeometry(1.025, .026, 14, 140), bright, 0, 0, .062);
  // bezel clamp screw at two o'clock
  const clamp = new T.Group(); clamp.rotation.z = -52 * Math.PI / 180; ind.add(clamp);
  box(clamp, .26, .16, .22, satin, 0, 1.24, -.1);
  cyl(clamp, .055, .055, .2, bright, 0, 1.4, -.1);
  const knBezel = add(clamp, knurl(.15, .17, 34, .018), bright, 0, 1.55, -.1); knBezel.rotation.x = Math.PI / 2;
  cyl(clamp, .07, .09, .04, soft, 0, 1.66, -.1);

  /* ---------- top bushing and the lifting cap on the upper end of the spindle ---------- */
  cyl(ind, .2, .22, .1, soft, 0, 1.22, -.08);
  cyl(ind, .15, .15, .16, satin, 0, 1.34, -.08);
  const cap = new T.Group(); ind.add(cap);
  cyl(cap, .062, .062, .34, bright, 0, -.12, -.08);
  add(cap, knurl(.15, .17, 36, .016), bright, 0, .12, -.08).rotation.x = Math.PI / 2;
  const dome = add(cap, new T.SphereGeometry(.12, 32, 12, 0, TAU, 0, Math.PI / 2), satin, 0, .2, -.08); dome.scale.y = .45;

  /* ---------- the stem, spindle and contact point ---------- */
  const sleeve = new T.Group(); ind.add(sleeve);                                                              // 3/8 in stem: the part a clamp grips
  cyl(sleeve, .24, .27, .09, soft, 0, .25, 0);
  cyl(sleeve, .1875, .1875, .46, satin, 0, -.02, 0);
  cyl(sleeve, .15, .13, .05, dark, 0, -.26, 0);
  const stem = cyl(ind, .095, .095, 1, bright, 0, -1.8, 0);                                                    // the spindle (scaled to length by the sketch)
  const ball = new T.Group(); ind.add(ball);                                                                  // contact point: origin = center of the ball
  add(ball, new T.SphereGeometry(.075, 32, 24), steel(0xf6f8fc, .75, .12));
  cyl(ball, .092, .062, .09, satin, 0, .085, 0);
  cyl(ball, .098, .098, .075, soft, 0, .165, 0, null, 6);                                                     // wrench flats
  for (let i = 0; i < 3; i++) cyl(ball, .062, .062, .014, i % 2 ? dark : bright, 0, .21 + i * .014, 0);        // thread run-out under the spindle

  /* ---------- the stand: switchable magnetic base, post, arm, clamps ---------- */
  const stand = new T.Group(); scene.add(stand);
  const SX = -4.42, SZ = -1.5, FLOOR = -1.7, BH = 1.35, paint = steel(0x14233f, .3, .55), pole = steel(0xaeb5c1, .9, .38), chrome = steel(0xd6dbe4, 1, .2), clampMat = steel(0x090a0c, .4, .5); paint.envMapIntensity = .55; clampMat.envMapIntensity = .5;
  const base = new T.Group(); base.position.set(SX, FLOOR, SZ); stand.add(base);
  const vee = (w, h, mat, depth, y, flat) => {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); if (!flat){ s.lineTo(-.3, 0); s.lineTo(0, .27); s.lineTo(.3, 0); } s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    const g = new T.ExtrudeGeometry(s, { depth: depth - .05, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelOffset: -.025, bevelSegments: 2 }); g.translate(0, y || 0, -(depth - .05) / 2); return add(base, g, mat);
  };
  vee(1.66, BH - .44, paint, 1.18, .44, true);                                                                  // the painted body sits on the pole plates (no faces shared with them: they z-fought)
  vee(1.62, .44, pole, 1.3);                                                                                    // the two steel pole plates along the bottom
  box(base, 1.68, .05, 1.2, pole, 0, BH, 0);
  // the ON / OFF knob on the front face
  cyl(base, .4, .4, .07, pole, 0, .83, .62, 'z');
  const knBase = new T.Group(); knBase.position.set(0, .83, 0); base.add(knBase);                                   // the ON / OFF knob turns as one piece (knob, handle bar and pointer line)
  add(knBase, knurl(.32, .22, 30, .035), clampMat, 0, 0, .75);
  box(knBase, .13, .56, .1, clampMat, 0, 0, .89);
  box(knBase, .03, .17, .012, steel(0xf2f2f2, .1, .5), 0, .17, .946);
  const label = (text, w, h, x, y, z) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#eef0f4'; g.font = '800 76px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 50); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; add(base, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, color: 0xd8dae0 }), x, y, z); };
  label('OFF', .36, .135, -.6, .83, .616); label('ON', .36, .135, .6, .83, .616);
  // the post, screwed into the top of the base
  const PT = 3.6, p0 = FLOOR + BH;
  cyl(stand, .3, .3, .16, pole, SX, p0 + .1, SZ, null, 6);
  const post = cyl(stand, .17, .17, 1, chrome, SX, 0, SZ), postEnd = cyl(stand, .13, .17, .08, soft, SX, 0, SZ);
  // the clamp on the post: block, swivel disc and a big knurled knob
  const cp = new T.Group(); stand.add(cp);
  cyl(cp, .3, .3, .5, clampMat, 0, 0, 0);
  box(cp, .5, .4, .42, clampMat, .24, 0, 0);
  cyl(cp, .075, .075, .34, chrome, 0, 0, .42, 'z');
  const knPost = add(cp, knurl(.33, .2, 28, .04), clampMat, 0, 0, .66);
  cyl(cp, .1, .1, .06, pole, 0, 0, .79, 'z');
  // the arm
  const arm = new T.Group(); stand.add(arm);
  const rod = cyl(arm, .12, .12, 1, chrome, 0, 0, 0, 'x');
  const fine = new T.Group(); arm.add(fine);                                                                   // fine adjuster: a split clamp with a small knurled screw under it
  box(fine, .26, .34, .34, clampMat, 0, 0, 0);
  cyl(fine, .045, .045, .24, chrome, 0, -.26, 0);
  const knFine = add(fine, knurl(.15, .12, 28, .018), chrome, 0, -.38, 0); knFine.rotation.x = Math.PI / 2;
  // the clamp on the indicator
  const ci = new T.Group(); stand.add(ci);
  box(ci, .52, .42, .54, clampMat, 0, 0, 0);
  box(ci, .54, .025, .56, black, 0, .06, 0);                                                                   // the split
  cyl(ci, .055, .055, .2, chrome, 0, -.04, .36, 'z');
  const knClamp = add(ci, knurl(.18, .13, 24, .024), clampMat, 0, -.04, .5);
  cyl(ci, .06, .06, .04, pole, 0, -.04, .585, 'z');

  // yA: height of the arm; xi: where the clamp grips the indicator (the stem, or the tail of the lever body)
  function placeStand(yA, xi, lever){
    const top = lever ? yA + .62 : PT, k = lever ? .7 : 1;                                                    // a short post for the test indicator, so it stays out of the view
    post.scale.y = top - p0; post.position.y = (top + p0) / 2; postEnd.position.y = top + .04; cp.scale.setScalar(k); ci.scale.setScalar(k); fine.scale.setScalar(k);
    const dx = xi - SX, dz = -SZ, len = Math.hypot(dx, dz), ang = Math.atan2(-dz, dx), ux = dx / len, uz = dz / len;
    cp.position.set(SX, yA, SZ); cp.rotation.y = ang;   // (the socket points along the arm and the knob sticks out sideways: with it fixed at 0 the slanted arm of the lever indicator ran through the knob)
    const a = .3, b = Math.max(a + .15, len - .22), mid = (a + b) / 2, L = b - a + .1;
    arm.position.set(SX + ux * mid, yA, SZ + uz * mid); arm.rotation.y = ang;
    rod.scale.x = L;
    fine.visible = len > 2.2; fine.position.x = L / 2 - .62;
    ci.position.set(xi, yA, 0); ci.rotation.y = ang * .35;
  }
  return { sleeve, stem, ball, cap, placeStand, knurl, bezelMesh, locks: { bezel: { g: clamp, k: knBezel }, base: { g: base, k: knBase, only: [knBase] }, post: { g: cp, k: knPost }, fine: { g: fine, k: knFine }, clamp: { g: ci, k: knClamp } } };
};
