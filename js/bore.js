/* Tri-mic (a mechanical 3-point bore micrometer), in 3D: a 3-point head (three contacts 120 degrees apart that spread as the thimble turns) hangs above a setting ring or a bore
   and goes down into it. Seven heads of 0.250 in each from 0.250 to 2.000 in. Reading = head start size + sleeve (0.025 per turn) + thimble (0.001 per mark) +
   vernier (0.0001); the flat view (close-up) shows the scales flat. The scale reads a little high until it is SET in the setting ring (the setting nut). In a bore
   the contacts stop when they touch (the ratchet clicks); a cocked head reads long.
   window.__setCamPart({holes:[{x,y,d,depth}]}) puts the CAM part's holes in the Part bore list; window.__bore is the test handle. 1 scene unit = 1 inch. */
(function(){
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180, MIN_STEP = 0.0001, SPAN = 0.25, TAU = Math.PI * 2;
  const HEADS = [.25, .5, .75, 1, 1.25, 1.5, 1.75];
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const f4 = v => v.toFixed(4), f3 = v => v.toFixed(3);

  const S = { head: 3, t: .125, nut: 0, E0: .0007, mode: 'ring', hole: 0, inBore: false, depth: 0, tilt: 0, mm: false, reveal: false, click: false, msg: '', holes: [] };
  const BUILT = [{ name: 'Reamed hole, Ø0.5000 nominal', d: .5, depth: .75, err: .0002, taper: 0 }, { name: 'Bored hole, Ø1.0000 nominal', d: 1, depth: 1, err: -.0003, taper: .0004 }, { name: 'Bearing bore, Ø1.5000 nominal', d: 1.5, depth: .6, err: .0004, taper: .0002 }];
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
    if (gap > .00005) return ['Loose: the head rattles. Turn the thimble up', 'warn'];
    return ['Snug: the ratchet clicks. Read it now', 'ok'];
  }

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(0, 3.4, 17.5);
  const controls = new T.OrbitControls(camera, renderer.domElement);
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
  const Y0 = 1.35, SLEEVE_LEN = 2.6, THIM_LEN = 1.5, PER_IN = 10;   // the scale is drawn ten times the real travel so the marks can be read
  // the micrometer: a pivot at the bore mouth, the mic hanging from it
  const pivot = new T.Group(), mic = new T.Group(); pivot.add(mic); scene.add(pivot);
  const head = new T.Group(); mic.add(head);
  const headBody = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 48), steel(0x9aa3b2, .9, .3)); head.add(headBody);
  const stem = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 32), steel(0xaab3c2, .9, .3)); mic.add(stem);
  const contacts = [0, 1, 2].map(i => { const g = new T.Group(), b = new T.Mesh(new T.BoxGeometry(.11, .3, .09), steel(0xe8edf6, .5, .25)), s = new T.Mesh(new T.SphereGeometry(.055, 18, 14), steel(0xf4f7fc, .4, .2)); s.position.x = .045; g.add(b, s); g.rotation.y = -(i * 120) * D2R; head.add(g); return g; });
  // the sleeve and the thimble carry their scales as pictures wrapped round them
  function sleeveTex(){
    const c = document.createElement('canvas'); c.width = 2048; c.height = 2048; const g = c.getContext('2d'), px = c.height / SLEEVE_LEN, ax = c.width * .25;
    g.fillStyle = '#c9ced8'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = '#1a1f2b'; g.fillStyle = '#1a1f2b'; g.lineWidth = 5; g.textAlign = 'left';
    g.beginPath(); g.moveTo(ax, 0); g.lineTo(ax, c.height); g.stroke();                                   // the axial line, straight up the front
    const base = c.height - .1 * px;                                                                     // the zero line (0.1 above the sleeve's bottom end)
    for (let i = 0; i <= 10; i++){ const y = base - i * .25 * px, l = i % 4 === 0 ? 120 : 70; g.beginPath(); g.moveTo(ax - l / 2, y); g.lineTo(ax + l / 2, y); g.lineWidth = i % 4 === 0 ? 7 : 5; g.stroke(); if (i % 4 === 0){ g.font = '700 84px Inter,Arial,sans-serif'; g.fillText(i === 0 ? '0' : String(i / 4 * .1).replace('0.', '.'), ax + 90, y + 28); } }
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t;
  }
  function thimbleTex(){
    const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#7b879f'); gr.addColorStop(.5, '#d3d9e6'); gr.addColorStop(1, '#8793ab'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = '#141925'; g.fillStyle = '#141925'; g.textAlign = 'center';
    for (let k = 0; k < 25; k++){ const x = (.25 + k / 25) * c.width % c.width, l = k % 5 === 0 ? 150 : 95; g.lineWidth = k % 5 === 0 ? 7 : 5; g.beginPath(); g.moveTo(x, c.height - 8); g.lineTo(x, c.height - 8 - l); g.stroke(); if (k % 5 === 0){ g.font = '700 74px Inter,Arial,sans-serif'; g.fillText(String(k), x, c.height - 8 - l - 22); } }
    const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; t.wrapS = T.RepeatWrapping; return t;
  }
  const sleeve = new T.Mesh(new T.CylinderGeometry(.38, .38, SLEEVE_LEN, 96, 1, false, -Math.PI / 2), new T.MeshStandardMaterial({ map: sleeveTex(), metalness: .55, roughness: .45 })); mic.add(sleeve);
  const thimble = new T.Mesh(new T.CylinderGeometry(.55, .55, THIM_LEN, 128, 1, false, -Math.PI / 2), [new T.MeshStandardMaterial({ map: thimbleTex(), metalness: .5, roughness: .4 }), steel(0x9aa3b2), steel(0x9aa3b2)]); mic.add(thimble);
  const knob = new T.Mesh(new T.CylinderGeometry(.5, .5, .6, 64), steel(0x2b3347, .5, .5)); mic.add(knob);
  const collar = new T.Mesh(new T.CylinderGeometry(.43, .43, .18, 48), steel(0x7d879b, .9, .3)); mic.add(collar);   // the setting nut
  // the target: the setting ring or the part with the bore, rebuilt when the size changes
  const target = new T.Group(); scene.add(target); let targetKey = '';
  const ground = new T.Mesh(new T.CircleGeometry(9, 64), new T.MeshStandardMaterial({ color: 0x14181f, metalness: .1, roughness: .9 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -2.4; scene.add(ground);
  function buildTarget(){
    const k = S.mode + '|' + S.hole + '|' + dTrue().toFixed(4) + '|' + (S.holes[S.hole] || {}).depth;
    if (k === targetKey) return; targetKey = k; while (target.children.length){ const m = target.children.pop(); m.geometry && m.geometry.dispose(); }
    const r = dTrue() / 2, isRing = S.mode === 'ring', outer = isRing ? r + .5 : Math.max(1.3, r + .6), d = isRing ? .8 : lim((S.holes[S.hole] || BUILT[0]).depth, .5, 2.2);
    const sh = new T.Shape(); if (isRing) sh.absarc(0, 0, outer, 0, TAU, false); else sh.moveTo(-outer, -outer), sh.lineTo(outer, -outer), sh.lineTo(outer, outer), sh.lineTo(-outer, outer), sh.closePath();
    const hole = new T.Path(); hole.absarc(0, 0, r, 0, TAU, true); sh.holes.push(hole);
    const geo = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 96 });
    const mat = new T.MeshStandardMaterial({ color: isRing ? 0xd9b24a : 0x8f9bb0, metalness: .85, roughness: .38, transparent: true, opacity: isRing ? .55 : .42, side: T.DoubleSide, depthWrite: false });
    const m = new T.Mesh(geo, mat); m.rotation.x = Math.PI / 2; target.add(m);   // the part hangs below y = 0, its mouth at the top
    target.userData.depth = d;
  }
  /* ---------- keeping the picture in step with the state ---------- */
  let micY = 4.5, micGoal = 4.5;
  function sync3d(){
    buildTarget();
    const hs = HEADS[S.head], cr = contactD() / 2, stemR = Math.max(.05, Math.min(.2, hs / 2 - .05)), bodyR = Math.max(.05, hs / 2 - .03);
    headBody.scale.set(bodyR, .5, bodyR);
    contacts.forEach(c => { c.children[0].position.x = cr - .03; c.children[1].position.x = cr; c.children[0].scale.set(1, 1, 1); });
    stem.scale.set(stemR, 1.4, stemR); stem.position.y = .25 + .7;
    sleeve.position.y = Y0 - Eeff() * PER_IN + (SLEEVE_LEN / 2 - .1);
    const edge = Y0 + S.t * PER_IN, rotMark = (split().T % 250) / 10;   // the thimble's lower edge rides up the sleeve; its marks turn round
    thimble.position.y = edge + THIM_LEN / 2; thimble.rotation.y = -TAU * rotMark / 25;
    knob.position.y = edge + THIM_LEN + .3; collar.position.y = edge - .09;
    const depthIn = S.inBore ? -(.3 + S.depth * Math.max(0, (target.userData.depth || .8) - .7)) : 1.6;
    micGoal = depthIn; pivot.rotation.z = -S.tilt * D2R;
  }
  let flatDirty = true;
  function loop(){
    micY += (micGoal - micY) * .18; if (Math.abs(micGoal - micY) < .002) micY = micGoal; mic.position.y = micY;
    controls.update(); renderer.render(scene, camera);
    if (flatDirty){ flatDirty = false; drawFlat(); }
    requestAnimationFrame(loop);
  }

  /* ================= the flat view: the scales flat, with the vernier ================= */
  const cv = $('bc'), cx = cv.getContext('2d'); let W = 520, H = 300;
  function rr(x, y, w, h, r){ cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); }
  function drawFlat(){
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
    const k = W / 900, sp = split(), yA = H * .46, sx0 = 40 * k, sL = W - 250 * k, tx = sx0 + sL * (S.t / SPAN);
    cx.fillStyle = '#242c40'; rr(sx0, yA - 44 * k, sL + 120 * k, 88 * k, 6 * k); cx.fill();
    cx.strokeStyle = '#3a4560'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(sx0, yA); cx.lineTo(sx0 + sL + 120 * k, yA); cx.stroke();
    cx.fillStyle = '#c9d2e6'; cx.strokeStyle = '#c9d2e6'; cx.font = (11 * k) + 'px Inter,sans-serif'; cx.textAlign = 'center';
    for (let i = 0; i <= 10; i++){ const x = sx0 + sL * (i * .025 / SPAN), l = i % 4 === 0 ? 20 : 12; cx.beginPath(); cx.moveTo(x, yA); cx.lineTo(x, yA - l * k); cx.stroke(); if (i % 4 === 0) cx.fillText(i === 0 ? '0' : String(i / 4 * .1).replace('0.', '.'), x, yA - 26 * k); }
    const spd = 18 * k, v = (sp.T % 250) / 10, fl = Math.floor(v), f = v - fl;
    cx.strokeStyle = '#8fd1a9'; cx.fillStyle = '#8fd1a9';
    for (let j = 0; j <= 10; j++){ const y = yA + j * .9 * spd * .8 + 6 * k; cx.beginPath(); cx.moveTo(sx0 + 4 * k, y); cx.lineTo(sx0 + 22 * k, y); cx.stroke(); if (j % 5 === 0) cx.fillText(String(j), sx0 + 36 * k, y + 3 * k); }
    cx.save(); cx.beginPath(); cx.rect(tx, yA - 70 * k, 220 * k, 140 * k); cx.clip();
    const g = cx.createLinearGradient(0, yA - 70 * k, 0, yA + 70 * k); g.addColorStop(0, '#5a6785'); g.addColorStop(.5, '#aab4cc'); g.addColorStop(1, '#4b5772'); cx.fillStyle = g; rr(tx, yA - 70 * k, 220 * k, 140 * k, 12 * k); cx.fill();
    cx.strokeStyle = '#161b27'; cx.fillStyle = '#161b27'; cx.textAlign = 'left';
    for (let m = -4; m <= 5; m++){ const mark = (((fl + m) % 25) + 25) % 25, y = yA + (m - f) * spd; if (y < yA - 62 * k || y > yA + 62 * k) continue; cx.lineWidth = m === 0 && f < .02 ? 2 : 1; cx.beginPath(); cx.moveTo(tx, y); cx.lineTo(tx + (mark % 5 === 0 ? 34 : 22) * k, y); cx.stroke(); if (mark % 5 === 0) cx.fillText(String(mark), tx + 40 * k, y + 4 * k); }
    cx.restore(); cx.strokeStyle = '#e6c200'; cx.lineWidth = 2 * k; cx.beginPath(); cx.moveTo(tx - 10 * k, yA); cx.lineTo(tx + 6 * k, yA); cx.stroke();
    // the end view of the head: the three contacts and the bore
    const cx0 = W * .5, cy0 = H * .86, pxIn = 34 * k * 1.6 / Math.max(.6, HEADS[S.head] + SPAN) * .9;
    cx.lineWidth = 2 * k; cx.strokeStyle = S.mode === 'ring' ? '#e6c200' : '#c9d2e6'; cx.beginPath(); cx.arc(cx0, cy0 - 18 * k, dTrue() / 2 * pxIn, 0, 7); if (S.inBore || S.mode === 'ring') cx.stroke();
    for (let i = 0; i < 3; i++){ const a = (90 + i * 120) * D2R, r = contactD() / 2 * pxIn; cx.fillStyle = '#e6edf8'; cx.beginPath(); cx.arc(cx0 + Math.cos(a) * r, cy0 - 18 * k - Math.sin(a) * r, 3.4 * k, 0, 7); cx.fill(); }
  }

  /* ---------- ui ---------- */
  const unit = v => S.mm ? (v * 25.4).toFixed(3) + ' mm' : f4(v) + ' in';
  function ui(){
    const sp = split(), s = status(), hs = HEADS[S.head];
    $('cH').textContent = f3(hs); $('cS').textContent = f3(sp.n * .025); $('cSn').textContent = sp.n + ' × .025'; $('cT').textContent = f3(sp.k * .001); $('cTn').textContent = sp.k + ' × .001'; $('cV').textContent = f4(sp.j * .0001); $('cVn').textContent = sp.j + ' × .0001';
    $('cR').textContent = S.mm ? (R() * 25.4).toFixed(3) : f4(R()); $('cRu').textContent = S.mm ? 'millimeters' : 'inches';
    const st = $('stat'); st.textContent = s[0]; st.className = 'chip ' + s[1];
    $('insBtn').textContent = S.inBore ? 'Take it out' : 'Put it in'; $('ratBtn').disabled = !S.inBore;
    $('tR').value = Math.round(S.t / MIN_STEP); $('nR').value = Math.round(S.nut / MIN_STEP);
    $('headNote').textContent = 'This head measures ' + unit(hs) + ' to ' + unit(hs + SPAN) + '. The size is stamped on the head: add it to what the scales show.';
    $('holeSel').disabled = S.mode !== 'hole';
    $('holeNote').textContent = S.mode === 'ring' ? 'The ring is marked ' + unit(ringD()) + '. Set the micrometer to it first.' : (S.holes[S.hole] && S.holes[S.hole].d < HEADS[0] ? 'This hole is smaller than the smallest head (' + unit(HEADS[0]) + '). A bore micrometer cannot reach it: check it with pin gauges.' : S.holes[S.hole] ? 'Depth of this bore: ' + unit(S.holes[S.hole].depth) + '. Measure near the mouth and deeper in, and across two directions.' : '');
    const cal = Math.abs(Eeff()) < .00005; $('setNote').textContent = cal ? 'Set: it reads the ring size exactly.' : 'Put it in the setting ring and turn until snug. The reading must match the size marked on the ring. If not, turn the setting nut.';
    $('hint').textContent = s[1] === 'ok' ? 'Snug. Read the sleeve, thimble and vernier, and add the head size.' : 'Spread the contacts until they touch the bore, then read the scales. Drag to orbit, scroll to zoom.';
    $('revBtn').classList.toggle('on', S.reveal); $('actual').textContent = S.reveal ? 'Actual size: ' + unit(S.mode === 'ring' ? ringD() : holeAt()) : '';
  }
  const render = () => { ui(); sync3d(); flatDirty = true; };

  /* ---------- the controls ---------- */
  function setT(v){ let t = lim(v, 0, SPAN); if (S.inBore){ t = Math.min(t, Math.max(0, tMax())); S.click = t >= tMax() - 1e-9; } S.t = Math.round(t / MIN_STEP) * MIN_STEP; render(); }
  $('tR').addEventListener('input', e => setT(+e.target.value * MIN_STEP));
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
  window.__bore = { S, HEADS, tMax, dEff, Eeff, split, R, setT, status, three: { scene, camera, renderer, mic, head, contacts, controls } };

  function size(){
    const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const fw = $('flatBox').clientWidth, fh = $('flatBox').clientHeight, d2 = Math.min(2, window.devicePixelRatio || 1); if (fw && fh){ W = Math.round(fw * d2); H = Math.round(fh * d2); cv.width = W; cv.height = H; }
    flatDirty = true;
  }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  fillLists(); size(); render(); micY = micGoal; loop();
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
