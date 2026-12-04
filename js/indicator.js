/* Dial indicator, in 3D: just the indicator (no arm, no stand), with two ways to use it. It drags across a flat surface (the work slides under the plunger), or it rides the
   top of a shaft that is spinning, to read runout. Graduation is 0.0001 in (0.010 in per turn) or 0.0005 in (0.050 in per turn); the bezel turns the face to set zero.
   Plunger travel p = (work height under the tip) + (how far the indicator is lowered), limited to 0..pmax. The needle shows p; the face is turned by the bezel, so the reading
   is p minus where zero was set. window.__ind is the test handle. 1 scene unit = 1 inch. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180, TAU = Math.PI * 2;
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const RANGE = 1.6;   // the work can slide this far each way

  /* ---------- the work: heights of the surface under the tip, in inches from the nominal top ---------- */
  const WORKS = [
    { key: 'ground', type: 'surface', name: 'Ground block, flat', note: 'A ground block. Slide it under the plunger and see how flat it is.', f: (x) => .00012 * x + .00018 * Math.sin(x * 3.1) },
    { key: 'milled', type: 'surface', name: 'Milled block, a little wavy', note: 'A milled block: not as flat. It tilts a little and has a shallow low spot.', f: (x) => .0004 * x + .0006 * Math.sin(x * 2.2) + .0003 * Math.sin(x * 7.1) - .0009 * Math.exp(-Math.pow((x - .9) / .22, 2)) },
    { key: 'true', type: 'cyl', name: 'Shaft, runs true', note: 'A good shaft held on its centers. Spin it and read the runout (total indicator reading).', e: .00012, lobe: .00005, bend: 0, shape: 'mid' },
    { key: 'out', type: 'cyl', name: 'Shaft, runs out a little', note: 'A shaft that is cocked a little in the chuck: it runs out more the farther you are from the chuck.', e: .00035, lobe: .0001, bend: .0006, shape: 'lin' },
    { key: 'bent', type: 'cyl', name: 'Shaft, bent', note: 'A bent shaft: the runout is biggest in the middle. Check it in a few places along its length.', e: .0003, lobe: .0001, bend: .0012, shape: 'mid' }
  ];
  const S = { type: 'plunger', grad: .0001, work: 0, x: 0, pre: -.01, bz: 0, spin: false, rpm: 30, ang: 0, dir: 1, hi: null, lo: null, mm: false, reveal: false, digUntil: 0, lastX: 0, sawDig: false };
  const W = () => WORKS[S.work];
  const perRev = () => S.grad * 100, pmax = () => S.type === 'lever' ? .03 : S.grad === .0001 ? .025 : .125;
  // The lever (test) indicator only works dragged one way, with its stylus trailing behind its pivot. Drag it the other way (or turn the shaft the wrong way) and the tip digs in.
  const digging = () => performance.now() < S.digUntil;
  function dev(x, ang, w){ w = w || W(); if (w.type === 'surface') return w.f(x); const u = x / RANGE, e = w.e + w.bend * (w.shape === 'lin' ? (u + 1) / 2 : 1 - u * u); return e * Math.cos(ang * D2R) + w.lobe * Math.cos(3 * ang * D2R + .7) + .00004 * x; }
  const surf = () => dev(S.x, S.ang);                          // the work's height under the tip right now
  const under = () => surf() + S.pre;                           // how far the work pushes past the plunger's free position
  const touching = () => under() > 0;
  const p = () => lim(under() + (digging() ? .004 : 0), 0, pmax());   // plunger (or stylus) travel; a digging stylus jumps
  const zeroP = () => S.bz / 360 * perRev();
  const wrap = d => { const r = perRev(); return ((d + r / 2) % r + r) % r - r / 2; };
  const signed = () => wrap(p() - zeroP());                     // what the needle shows relative to zero, in inches
  function trueSwing(){ const w = W(); let mn = 1e9, mx = -1e9; if (w.type === 'surface'){ for (let x = -RANGE; x <= RANGE; x += .01){ const v = dev(x, 0); mn = Math.min(mn, v); mx = Math.max(mx, v); } } else for (let a = 0; a < 360; a += 1){ const v = dev(S.x, a); mn = Math.min(mn, v); mx = Math.max(mx, v); } return mx - mn; }

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100); camera.position.set(0, 1.9, 11.5);
  const controls = new T.OrbitControls(camera, renderer.domElement); controls.target.set(0, 1.5, 0); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 3; controls.maxDistance = 26; controls.maxPolarAngle = Math.PI * .62;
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
  const cntCv = document.createElement('canvas'); cntCv.width = cntCv.height = 256; const cntTex = new T.CanvasTexture(cntCv); cntTex.encoding = T.sRGBEncoding;
  const cnt = new T.Mesh(new T.CircleGeometry(.27, 64), new T.MeshStandardMaterial({ map: cntTex, metalness: 0, roughness: .6 })); cnt.position.set(0, -.44, .372); ind.add(cnt);
  const nGeo = new T.BoxGeometry(.034, .9, .01); nGeo.translate(0, .36, 0); const needle = new T.Mesh(nGeo, new T.MeshStandardMaterial({ color: 0xd9201a, metalness: .2, roughness: .4 })); needle.position.z = .385; ind.add(needle);
  const hub = new T.Mesh(new T.CylinderGeometry(.06, .06, .03, 24), steel(0x222831, .6, .4)); hub.rotation.x = Math.PI / 2; hub.position.z = .39; ind.add(hub);
  const cGeo = new T.BoxGeometry(.022, .2, .008); cGeo.translate(0, .08, 0); const cNeedle = new T.Mesh(cGeo, new T.MeshStandardMaterial({ color: 0x111, metalness: .2, roughness: .5 })); cNeedle.position.set(0, -.44, .38); ind.add(cNeedle);
  const glass = new T.Mesh(new T.CircleGeometry(1.0, 80), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .08, metalness: 0, roughness: .05 })); glass.position.z = .4; ind.add(glass);
  const lug = new T.Mesh(new T.BoxGeometry(.5, .35, .3), steel(0x2c3340, .6, .4)); lug.position.set(0, 1.28, -.1); ind.add(lug);
  const sleeve = new T.Mesh(new T.CylinderGeometry(.19, .19, .5, 32), steel(0x9aa3b2, .9, .3)); ind.add(sleeve);
  const stem = new T.Mesh(new T.CylinderGeometry(.1, .1, 1, 24), steel(0xdfe5ef, .95, .2)); ind.add(stem);
  const ball = new T.Mesh(new T.SphereGeometry(.08, 24, 18), steel(0xf3f6fb, .6, .2)); ind.add(ball);
  const rod = new T.Mesh(new T.CylinderGeometry(.035, .035, 1, 16), steel(0xdfe5ef, .95, .2)); ind.add(rod);   // the lever's stylus
  const pivotCap = new T.Mesh(new T.SphereGeometry(.12, 20, 14), steel(0x2c3340, .6, .4)); ind.add(pivotCap);

  // the work: a block that slides, or a shaft that turns (it also slides, so the plunger can be put at different places along it)
  const blockTex = (() => { const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8f9bb0'; g.fillRect(0, 0, 1024, 256); g.strokeStyle = 'rgba(20,25,35,.55)'; g.lineWidth = 3; for (let i = 0; i <= 9; i++){ g.beginPath(); g.moveTo(i * 113.7 + 3, 0); g.lineTo(i * 113.7 + 3, 256); g.stroke(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const shaftTex = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d'); g.fillStyle = '#9aa6bb'; g.fillRect(0, 0, 256, 1024); g.fillStyle = '#e8edf6'; g.fillRect(0, 0, 18, 1024); g.strokeStyle = 'rgba(20,25,35,.5)'; g.lineWidth = 3; for (let i = 0; i < 12; i++){ g.beginPath(); g.moveTo(0, i * 85 + 4); g.lineTo(256, i * 85 + 4); g.stroke(); } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; })();
  const block = new T.Mesh(new T.BoxGeometry(4.6, .8, 1.4), new T.MeshStandardMaterial({ map: blockTex, metalness: .75, roughness: .35 })); block.position.y = -.4; scene.add(block);
  const sg = new T.CylinderGeometry(.8, .8, 4.6, 96); sg.rotateZ(Math.PI / 2);
  const shaft = new T.Mesh(sg, new T.MeshStandardMaterial({ map: shaftTex, metalness: .8, roughness: .3 })); shaft.position.y = -.8; scene.add(shaft);
  shaftTex.wrapS = shaftTex.wrapT = T.RepeatWrapping;
  const ground = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshStandardMaterial({ color: 0x14181f, metalness: .1, roughness: .9 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -1.7; scene.add(ground);

  function drawFace(){
    const g = faceCv.getContext('2d'), c = 512; g.clearRect(0, 0, 1024, 1024); g.fillStyle = '#f4f3ee'; g.beginPath(); g.arc(c, c, 512, 0, TAU); g.fill();
    g.fillStyle = '#111'; g.strokeStyle = '#111'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 100; i++){ const a = i / 100 * TAU - Math.PI / 2, l = i % 10 === 0 ? 62 : i % 5 === 0 ? 44 : 28; g.lineWidth = i % 10 === 0 ? 6 : 3; g.beginPath(); g.moveTo(c + Math.cos(a) * 470, c + Math.sin(a) * 470); g.lineTo(c + Math.cos(a) * (470 - l), c + Math.sin(a) * (470 - l)); g.stroke(); if (i % 10 === 0){ g.font = '700 54px Inter,Arial,sans-serif'; g.fillText(String(i), c + Math.cos(a) * 370, c + Math.sin(a) * 370); } }
    g.font = '700 46px Inter,Arial,sans-serif'; g.fillText('DIAL INDICATOR', c, 640); g.font = '600 40px Inter,Arial,sans-serif'; g.fillText(S.grad === .0001 ? '.0001″' : '.0005″', c, 700); g.font = '500 30px Inter,Arial,sans-serif'; g.fillText('one turn = ' + perRev().toFixed(3) + '″', c, 750);
    faceTex.needsUpdate = true;
    const k = cntCv.getContext('2d'); k.clearRect(0, 0, 256, 256); k.fillStyle = '#f4f3ee'; k.beginPath(); k.arc(128, 128, 128, 0, TAU); k.fill(); k.fillStyle = '#111'; k.strokeStyle = '#111'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '700 26px Inter,Arial,sans-serif';
    for (let i = 0; i < 5; i++){ const a = i / 5 * TAU - Math.PI / 2; k.lineWidth = 4; k.beginPath(); k.moveTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); k.lineTo(128 + Math.cos(a) * 96, 128 + Math.sin(a) * 96); k.stroke(); k.fillText(String(i), 128 + Math.cos(a) * 72, 128 + Math.sin(a) * 72); }
    cntTex.needsUpdate = true;
  }

  /* ---------- keeping the picture in step with the state ---------- */
  function sync(){
    const w = W(), pp = p(), tipFree = -S.pre;                                  // the plunger's free tip position, with the work's top at 0
    const lever = S.type === 'lever', tipPoint = tipFree + pp, tipY = tipPoint + .08;   // the ball rests on the work: its center a ball radius above
    [stem, sleeve, lug].forEach(m => m.visible = !lever); rod.visible = pivotCap.visible = lever;
    if (!lever){
      ind.position.set(0, tipFree + .08 + 1.3 + 1.2, 0); const bodyY = ind.position.y;
      ball.scale.set(1, 1, 1); ball.position.set(0, tipY - bodyY, 0); const stemLen = Math.max(.3, -1.2 - (ball.position.y + .05)); stem.scale.set(1, stemLen, 1); stem.position.y = ball.position.y + .05 + stemLen / 2;
      sleeve.position.y = -1.2 - .25 + .02;
    } else {
      ind.position.set(-1.9, tipFree + .08 + 1.0, 0); const bx = ind.position.x, by = ind.position.y, px = -1.0, py = by - .95, tx = 0, ty = tipY;   // the stylus swings from a pivot on the body to the tip
      ball.scale.set(.8, .8, .8); ball.position.set(tx - bx, ty - by, 0); pivotCap.position.set(px - bx, py - by, 0);
      const L = Math.hypot(tx - px, ty - py); rod.scale.set(1, L, 1); rod.position.set((tx + px) / 2 - bx, (ty + py) / 2 - by, 0); rod.rotation.z = Math.atan2(ty - py, tx - px) - Math.PI / 2;
    }
    if (sync.t !== S.type){ const dx = (lever ? -.9 : 0) - controls.target.x; sync.t = S.type; controls.target.x += dx; camera.position.x += dx; }   // the camera follows when the type changes
    faceG.rotation.z = -S.bz * D2R;
    needle.rotation.z = -(pp / perRev()) * TAU; cNeedle.rotation.z = -(pp / perRev() / 5) * TAU;
    block.visible = w.type === 'surface'; shaft.visible = w.type === 'cyl';
    block.position.x = -S.x; shaft.position.x = -S.x; shaft.rotation.x = S.ang * D2R;
  }
  let last = performance.now(), uiT = 0;
  // the motion and the peak tracking run on a timer, the drawing on animation frames (a hidden page still turns the shaft)
  function tick(dt){
    const now = performance.now();
    if (S.spin && W().type === 'cyl'){ S.ang = ((S.ang + S.dir * S.rpm * 6 * dt) % 360 + 360) % 360; if (S.type === 'lever' && S.dir !== 1) S.digUntil = now + 300; }
    if (S.type === 'lever' && W().type === 'surface' && S.x - S.lastX > 1e-4) S.digUntil = now + 500;   // dragged the wrong way
    S.lastX = S.x; if (digging()) S.sawDig = true; track();
  }
  setInterval(() => { const n = performance.now(), dt = Math.min(.25, (n - last) / 1000); last = n; tick(dt); }, 16);
  function loop(now){ sync(); if (now - uiT > 90){ uiT = now; ui(); } controls.update(); renderer.render(scene, camera); requestAnimationFrame(loop); }
  // the high and low the needle has reached since the last reset (the swing is the runout when the work spins)
  function track(){ if (!touching() || digging()) return; const v = signed(); S.hi = S.hi == null ? v : Math.max(S.hi, v); S.lo = S.lo == null ? v : Math.min(S.lo, v); }

  /* ---------- ui ---------- */
  const unit = v => S.mm ? (v * 25.4).toFixed(4) : v.toFixed(4), sgn = v => (v >= 0 ? '+' : '−') + unit(Math.abs(v));
  function ui(){
    const w = W(), pp = p(), v = signed();
    $('cNow').textContent = touching() ? sgn(v) : '—'; $('cNowN').textContent = touching() ? (v / S.grad).toFixed(1) + ' div' : 'not touching';
    $('cHi').textContent = S.hi == null ? '—' : sgn(S.hi); $('cLo').textContent = S.lo == null ? '—' : sgn(S.lo); $('cTir').textContent = S.hi == null ? '—' : unit(S.hi - S.lo); $('cTirN').textContent = S.mm ? 'millimeters' : 'inches';
    const st = $('stat'); let t = 'Not touching: lower the indicator', cl = 'warn'; if (touching() && digging()){ t = 'Digging in: the stylus is being pushed. Drag the other way'; } else if (touching()){ if (under() > pmax() + 1e-9){ t = 'Plunger bottomed out: raise the indicator'; cl = 'warn'; } else { const rv = pp / perRev(); t = 'Touching: pushed in ' + rv.toFixed(2) + ' turn' + (Math.abs(rv - 1) < .005 ? '' : 's'); cl = rv < .15 ? 'warn' : 'ok'; } }
    st.textContent = t; st.className = 'chip ' + cl;
    $('gradNote').textContent = 'Each mark is ' + S.grad.toFixed(4) + ' in. One turn of the needle is ' + perRev().toFixed(3) + ' in (100 marks). The small dial counts the turns.';
    $('typeNote').textContent = S.type === 'plunger' ? 'The plunger moves straight in and out along its own line, and reads along that line. You can drag it either way over the work.' : 'The stylus swings on a pivot: small travel, and it fits tight places. It only works dragged one way, with the tip trailing behind the pivot. Drag it the other way and the tip digs in.' + (w.type === 'surface' ? ' Here, slide the work toward the left (−).' : ' Here, the shaft must turn forward.');
    $('dirBtn').hidden = S.type !== 'lever'; $('dirBtn').textContent = 'Turn: ' + (S.dir === 1 ? 'forward' : 'reverse');
    $('workNote').textContent = w.note + (S.reveal ? ' True swing ' + (w.type === 'surface' ? 'along the whole block: ' : 'here: ') + unit(trueSwing()) + (S.mm ? ' mm.' : ' in.') : '');
    $('spinRow').hidden = $('rpmLbl').hidden = $('angLbl').hidden = w.type !== 'cyl'; $('spinBtn').textContent = S.spin ? 'Stop it' : 'Spin it'; $('angR').disabled = S.spin; $('rpmR').disabled = false;
    $('xR').value = Math.round(S.x * 1000); $('hR').value = Math.round(S.pre * 10000); $('bR').value = Math.round(((S.bz + 180) % 360 + 360) % 360 * 10 - 1800); $('angR').value = Math.round(S.ang); $('rpmR').value = S.rpm;
    $('uBtn').textContent = S.mm ? 'mm' : 'in'; $('revBtn').classList.toggle('on', S.reveal);
    $('hint').textContent = touching() && digging() ? 'The stylus is digging in. A lever indicator only drags one way: reverse the direction.' : !touching() ? 'Bring the indicator down until the needle moves, then zero the bezel. Drag to orbit, scroll to zoom.' : w.type === 'cyl' ? 'Spin the shaft and watch the needle swing: high minus low is the runout.' : 'Slide the work under the plunger and watch the needle: high minus low is how flat it is.';
  }

  /* ---------- controls ---------- */
  const reset = () => { S.hi = S.lo = null; };
  function set(k, v){ if (k === 'x') S.x = lim(v, -RANGE, RANGE); else if (k === 'pre') S.pre = lim(v, -.05, .15); else if (k === 'bz') S.bz = ((v % 360) + 360) % 360; ui(); }
  $('xR').addEventListener('input', e => set('x', +e.target.value / 1000)); $('hR').addEventListener('input', e => set('pre', +e.target.value / 10000));
  $('bR').addEventListener('input', e => { S.bz = ((+e.target.value) / 10 % 360 + 360) % 360; reset(); ui(); });
  $('angR').addEventListener('input', e => { S.ang = +e.target.value; ui(); }); $('rpmR').addEventListener('input', e => { S.rpm = +e.target.value; });
  document.querySelectorAll('.nudge').forEach(n => n.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const ax = n.dataset.ax, d = +b.dataset.d; if (ax === 'x') set('x', S.x + d / 1000); else set('pre', S.pre + d / 10000); }));
  $('spinBtn').addEventListener('click', () => { S.spin = !S.spin; ui(); });
  $('typeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.type = b.dataset.t; [...$('typeSeg').children].forEach(x => x.classList.toggle('on', x === b)); S.spin = false; S.digUntil = 0; S.bz = 0; reset(); ui(); });
  $('dirBtn').addEventListener('click', () => { S.dir = -S.dir; reset(); ui(); });
  $('zeroBtn').addEventListener('click', () => { S.bz = (p() / perRev() * 360) % 360; reset(); ui(); });
  $('rstBtn').addEventListener('click', () => { reset(); ui(); });
  $('revBtn').addEventListener('click', () => { S.reveal = !S.reveal; ui(); });
  $('gradSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.grad = +b.dataset.g; [...$('gradSeg').children].forEach(x => x.classList.toggle('on', x === b)); S.bz = 0; reset(); drawFace(); ui(); });
  $('workSel').innerHTML = WORKS.map((w, i) => '<option value="' + i + '">' + w.name + '</option>').join('');
  $('workSel').addEventListener('change', e => { S.work = +e.target.value; S.spin = false; S.x = 0; reset(); ui(); });
  const tu = () => { S.mm = !S.mm; ui(); }; $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });
  window.__partInfo = () => ({ type: 'indicator', mats: [] });
  window.__ind = { S, WORKS, tick, digging, p, signed, under, touching, trueSwing, set, reset, perRev, pmax, three: { scene, camera, renderer, controls } };

  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  drawFace(); size(); ui(); sync(); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
