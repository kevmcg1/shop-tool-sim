/* Surface profilometer, in 3D: a drive unit pulls a diamond stylus across a machined surface; the stylus rides the peaks and valleys and the instrument
   works out Ra, Rq, Rz and Rt. The profile is built from the surface finish (ground, turned, milled, lapped, blasted) and the lay direction. The measurement
   follows ISO 4287/16610: the stylus tip (a ball) cannot reach into valleys narrower than itself; a Gaussian filter (cutoff lambda-c, alpha 0.4697) takes out the form
   and the waviness to leave the roughness; the evaluation length is 5 cutoffs. Ra is the mean of |z| about the mean line, Rq its RMS, Rz the mean of the five peak-to-valley
   heights of the sampling lengths, Rt the biggest peak-to-valley over the whole evaluation length. Profile samples are 1 micrometer apart, so index = micrometers.
   window.__prof is the test handle. The 3D scene stretches the evaluation length to 2.4 scene units (display only). */
(function () {
  'use strict';
  const T = THREE, $ = id => document.getElementById(id), D2R = Math.PI / 180;
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const UIN = 39.3700787;   // microinches in a micrometer
  const ALPHA = Math.sqrt(Math.log(2) / Math.PI);   // 0.4697: the Gaussian filter transmits 50 % at the cutoff
  const SURFS = [
    { key: 'ground', name: 'Ground, fine finish', note: 'A surface-ground steel plate: fine, straight grinding marks. About 16 µin (0.4 µm) Ra across the lay.' },
    { key: 'turned', name: 'Turned, 0.004 in feed', note: 'A lathe finish: the tool leaves a feed mark every 0.004 in (0.1 mm). About 32 µin (0.8 µm) Ra across the lay.' },
    { key: 'milled', name: 'Milled, face cut', note: 'An end mill leaves scallops 0.016 in (0.4 mm) apart. About 125 µin (3.2 µm) Ra across the lay.' },
    { key: 'lapped', name: 'Lapped, mirror', note: 'A lapped plate, almost mirror smooth. About 2 µin (0.05 µm) Ra.' },
    { key: 'blasted', name: 'Bead blasted', note: 'Blasted with glass beads: rough, dull, with no direction. About 200 µin (5 µm) Ra.' },
    { key: 'standard', name: 'Calibration specimen', note: 'The reference specimen: even sine waves with a certified Ra of 117 µin (2.97 µm). Trace it across the lay at the 0.031 in (0.8 mm) cutoff to check the tester.' },
    { key: 'turnedF', name: 'Turned, 0.002 in feed (finish pass)', note: 'A finishing pass on the lathe: a feed mark every 0.002 in (0.05 mm). The marks are a quarter as tall as at 0.004 in feed. About 9 µin (0.22 µm) Ra across the lay.' },
    { key: 'turnedR', name: 'Turned, 0.010 in feed (roughing)', note: 'A roughing pass: a feed mark every 0.010 in (0.25 mm). Tall, wide scallops: this is the roughest of the turned finishes. About 196 µin (5.0 µm) Ra across the lay.' },
    { key: 'honed', name: 'Honed, cross-hatch', note: 'A honed bore: fine cross-hatch with a few deep valleys that hold oil. Measure across the lay: about 18 µin (0.45 µm) Ra.' },
    { key: 'edm', name: 'EDM (spark eroded)', note: 'A wire or sinker EDM surface: a field of tiny craters, dull and with no direction. About 97 µin (2.5 µm) Ra.' },
    { key: 'sawcut', name: 'Band saw cut', note: 'A cut off a band saw: coarse, wavy and uneven. The long wave is form, the fine tooth marks are roughness. About 170 µin (4.3 µm) Ra at the 0.031 in (0.8 mm) cutoff.' },
    { key: 'polished', name: 'Polished, buffed', note: 'A buffed surface: very smooth with a few fine scratches left by the polishing. About 3 µin (0.08 µm) Ra.' }
  ];
  const CUTS = [250, 800, 2500], TIPS = [2, 5, 10];   // cutoff lambda-c and tip radius, micrometers
  const S = { surf: 0, lay: 'across', cut: 800, nc: 5, tip: 2, pos: 0, mm: false, auto: false, done: false, reveal: false, seed: 1 };

  /* ---------- the surface: a raw profile in micrometers (one sample per micrometer), longer than the evaluation length by one cutoff at each end, for the filter ---------- */
  const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const gauss = r => { let u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  function noise(n, corr, rms, r){   // smoothed white noise (an exponential memory of "corr" micrometers), scaled to an exact RMS about its mean
    const a = new Float64Array(n), k = Math.exp(-1 / corr); let y = 0, m = 0, q = 0;
    for (let i = 0; i < n; i++){ y = k * y + gauss(r); a[i] = y; m += y; } m /= n; for (let i = 0; i < n; i++){ a[i] -= m; q += a[i] * a[i]; } const s = rms / Math.sqrt(q / n); for (let i = 0; i < n; i++) a[i] *= s; return a;
  }
  function rawProfile(key, lay, P){
    const r = rng(S.seed * 7919 + SURFS.findIndex(s => s.key === key) * 104729 + (lay === 'across' ? 1 : 2)), z = new Float64Array(P), acr = lay === 'across';
    const add = (a, f) => { for (let i = 0; i < P; i++) z[i] += a[i] * (f || 1); };
    if (key === 'ground'){ add(noise(P, 12, acr ? .55 : .15, r)); if (acr) for (let s = 0; s < P / 2500; s++){ const c = r() * P, w = 5 + r() * 8, d = .9 + r() * 1.2; for (let i = Math.max(0, c - 40 | 0); i < Math.min(P, c + 40); i++) z[i] -= d * Math.exp(-(((i - c) / w) ** 2)); } }
    else if (key === 'turned' || key === 'turnedF' || key === 'turnedR'){ const f = acr ? (key === 'turned' ? 100 : key === 'turnedF' ? 50 : 250) : 1e9, amp = key === 'turned' ? 3.1 : key === 'turnedF' ? .78 : 19.4; for (let i = 0; i < P; i++){ const ph = (i % f) / f; z[i] += amp * 4 * (ph - .5) ** 2 - amp / 3; } add(noise(P, 8, acr ? .12 : .12, r)); if (!acr) add(noise(P, 40, .22, r)); }
    else if (key === 'milled'){ const f = acr ? 400 : 1e9, amp = 12; for (let i = 0; i < P; i++){ const ph = (i % f) / f; z[i] += amp * 4 * (ph - .5) ** 2 - amp / 3; } add(noise(P, 20, acr ? .45 : .45, r)); if (!acr) add(noise(P, 120, 1.0, r)); }
    else if (key === 'lapped'){ add(noise(P, 4, acr ? .06 : .035, r)); }
    else if (key === 'honed'){ add(noise(P, 14, acr ? .55 : .3, r)); for (let q = 0; q < P / 700; q++){ const c = r() * P, w = 4 + r() * 6, d = 1.2 + r() * 2.2; for (let i = Math.max(0, c - 40 | 0); i < Math.min(P, c + 40); i++) z[i] -= d * Math.exp(-(((i - c) / w) ** 2)); } }
    else if (key === 'edm'){ add(noise(P, 10, 3.1, r)); add(noise(P, 3, 1.2, r)); }
    else if (key === 'sawcut'){ add(noise(P, 60, 6, r)); for (let i = 0; i < P; i++) z[i] += 8 * Math.sin(i / 800 * 2 * Math.PI + (acr ? 0 : 1)); }
    else if (key === 'polished'){ add(noise(P, 5, .09, r)); for (let q = 0; q < P / 1500; q++){ const c = r() * P, w = 2 + r() * 3, d = .15 + r() * .25; for (let i = Math.max(0, c - 20 | 0); i < Math.min(P, c + 20); i++) z[i] -= d * Math.exp(-(((i - c) / w) ** 2)); } }
    else if (key === 'standard'){ if (acr) for (let i = 0; i < P; i++) z[i] += 4.665 * Math.sin(i / 135 * 2 * Math.PI); add(noise(P, 6, .02, r)); return z; }   // Ra = 2A/pi = 2.97 µm, no form
    else { add(noise(P, 25, acr ? 6.6 : 6.2, r)); add(noise(P, 6, 2.2, r)); }   // blasted: no lay, so across or along reads about the same
    // the form of the part is not roughness: a tilt and a soft wave, which the filter must take out
    for (let i = 0; i < P; i++) z[i] += 1.2 * (i / 1000) + .8 * Math.sin(i / 3000 * 2 * Math.PI);
    return z;
  }
  /* ---------- the measurement ---------- */
  let M = null, mKey = '';
  function measure(){
    const key = S.surf + '|' + S.lay + '|' + S.cut + '|' + S.nc + '|' + S.tip + '|' + S.seed + '|' + (S.run || 1); if (key === mKey && M) return M; mKey = key;
    const lc = S.cut, L = S.nc * lc, P = L + 2 * lc, raw = rawProfile(SURFS[S.surf].key, S.lay, P).map(v => SURFS[S.surf].key === 'standard' ? v : v * (S.run || 1)), z = new Float64Array(P), r = S.tip;
    for (let i = 0; i < P; i++){ let m = -1e9; for (let u = -r; u <= r; u++){ const j = i + u; if (j < 0 || j >= P) continue; const v = raw[j] - (r - Math.sqrt(r * r - u * u)); if (v > m) m = v; } z[i] = m; }   // the ball tip bridges valleys narrower than itself
    const half = lc, taps = lc, w = new Float64Array(2 * taps + 1); let ws = 0; for (let k = -taps; k <= taps; k++){ const v = Math.exp(-Math.PI * (k / (ALPHA * lc)) ** 2); w[k + taps] = v; ws += v; }
    const prof = new Float64Array(L); let sa = 0, sq = 0, mx = -1e9, mn = 1e9;
    for (let x = 0; x < L; x++){ const i = x + half; let m = 0; for (let k = -taps; k <= taps; k++) m += z[i + k] * w[k + taps]; const v = z[i] - m / ws; prof[x] = v; sa += Math.abs(v); sq += v * v; if (v > mx) mx = v; if (v < mn) mn = v; }
    const rz = []; for (let s = 0; s < S.nc; s++){ let a = -1e9, b = 1e9; for (let x = s * lc; x < (s + 1) * lc; x++){ if (prof[x] > a) a = prof[x]; if (prof[x] < b) b = prof[x]; } rz.push(a - b); }
    M = { L, prof, Ra: sa / L, Rq: Math.sqrt(sq / L), Rz: rz.reduce((a, b) => a + b) / S.nc, Rt: mx - mn, Rp: mx, Rv: -mn };
    return M;
  }
  const conv = um => S.mm ? um : um * UIN, unitName = () => S.mm ? 'µm' : 'µin';
  const fmt = um => { const v = conv(um); return S.mm ? (um < .1 ? v.toFixed(3) : v.toFixed(2)) : (v < 10 ? v.toFixed(1) : v.toFixed(0)); };

  /* ================= 3D scene ================= */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), camera = window.__orthoCam ? window.__orthoCam(T, 32, 1, .1, 100) : new T.PerspectiveCamera(32, 1, .1, 100); camera.position.set(2.6, 5.8, 14.2);
  const controls = new T.OrbitControls(camera, renderer.domElement); if (camera.__orthoAttach) camera.__orthoAttach(controls);
  if (window.__orbitPivot) window.__orbitPivot(T, controls, camera, scene, renderer.domElement);
  const sv = window.__smoothView ? window.__smoothView({ camera, controls, el: renderer.domElement, wake: () => {} }) : null;
  const VIEWS = { iso: { pos: [2.6, 5.8, 14.2], at: [-.3, 1.3, -.4] }, side: { pos: [0, 1.7, 9], at: [0, 1.2, 0] }, nose: { pos: [1.6, 1.6, 3.6], at: [0, 1.0, 0] }, top: { pos: [0, 8.5, 5.5], at: [0, 0, 0] } };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k){
    const v = VIEWS[k]; if (!v) return; vMark(k);
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]), t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / 700), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  window.__goView = goView; controls.target.set(-.3, 1.3, -.4); controls.enableDamping = true; controls.dampingFactor = .08; controls.minDistance = 2; controls.maxDistance = 26; controls.maxPolarAngle = Math.PI * .62;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(16, 6, new T.Color(6, 6, 6), [0, 11, 3]); panel(4, 10, new T.Color(3.5, 3.6, 3.8), [-11, 3, 6]); panel(4, 12, new T.Color(2.2, 2.4, 2.8), [11, 2, -4]); panel(10, 2, new T.Color(3, 3, 3), [0, 1, 11]); panel(24, 24, new T.Color(.05, .05, .06), [0, -11.5, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 2.3); key.position.set(4, 9, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); { const sc = key.shadow.camera; sc.left = -8; sc.right = 8; sc.top = 6.5; sc.bottom = -6.5; sc.near = 1; sc.far = 32; sc.updateProjectionMatrix(); } key.shadow.bias = -.0004; key.shadow.normalBias = .025; scene.add(key); const rim = new T.DirectionalLight(0xbcd4ff, .5); rim.position.set(-6, 4, -6); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .18));
  const steel = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .85 : m, roughness: r == null ? .32 : r });
  const box = (w, h, d, mat, x, y, z, par) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); (par || scene).add(m); return m; };
  const cyl = (r1, r2, h, mat, x, y, z, par, rot) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 40), mat); m.position.set(x, y, z); if (rot === 'x') m.rotation.z = Math.PI / 2; (par || scene).add(m); return m; };

  // the granite base and the part with its machined top face
  const SX = 6.4, TOPY = .9;
  const topMat = new T.MeshStandardMaterial({ color: 0xaeb4bf, metalness: .9, roughness: .4 });
  const sideMat = steel(0x8e95a1, .9, .4);
  const part = new T.Mesh(new T.BoxGeometry(SX, TOPY, 2.8), [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]); part.position.set(0, TOPY / 2, 0); scene.add(part);
  function paintTop(){   // the lay lines: they run along the part's depth (z) when the stylus crosses them, along x when it runs with them
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), k = SURFS[S.surf].key, across = S.lay === 'across', r = rng(S.surf * 31 + 5);
    g.fillStyle = '#b9bec8'; g.fillRect(0, 0, 1024, 512);
    const lines = (n, a, w, col) => { g.lineWidth = w; for (let i = 0; i < n; i++){ g.strokeStyle = col.replace('A', (a * (.4 + r() * .6)).toFixed(3)); const p = r() * (across ? 1024 : 512); g.beginPath(); if (across){ g.moveTo(p, 0); g.lineTo(p, 512); } else { g.moveTo(0, p); g.lineTo(1024, p); } g.stroke(); } };
    if (k === 'standard'){ g.fillStyle = 'rgba(60,66,80,.45)'; for (let p = 4; p < (across ? 1024 : 512); p += 14){ if (across) g.fillRect(p, 0, 5, 512); else g.fillRect(0, p, 1024, 5); } }
    else if (k === 'ground') lines(260, .35, 1, 'rgba(60,66,80,A)');
    else if (k === 'turned') lines(150, .5, 2, 'rgba(70,76,90,A)');
    else if (k === 'turnedF') lines(260, .4, 1, 'rgba(70,76,90,A)');
    else if (k === 'turnedR') lines(60, .6, 4, 'rgba(70,76,90,A)');
    else if (k === 'sawcut') lines(90, .5, 3, 'rgba(70,76,90,A)');
    else if (k === 'honed'){ for (let i = 0; i < 240; i++){ g.strokeStyle = 'rgba(60,66,80,' + (.15 + r() * .25).toFixed(2) + ')'; g.lineWidth = 1; const x0 = r() * 1100 - 40, y0 = r() * 560 - 20, sgn = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + sgn * 260, y0 + 150); g.stroke(); } }
    else if (k === 'edm') for (let i = 0; i < 12000; i++){ g.fillStyle = 'rgba(' + (r() < .5 ? '210,214,222,.12' : '36,40,50,.16') + ')'; g.beginPath(); g.arc(r() * 1024, r() * 512, 1 + r() * 2.5, 0, 7); g.fill(); }
    else if (k === 'polished'){ g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 0, 1024, 512); lines(14, .12, 1, 'rgba(90,96,110,A)'); }
    else if (k === 'milled'){ for (let i = 0; i < 420; i++){ g.strokeStyle = 'rgba(70,76,90,' + (.2 + r() * .3).toFixed(2) + ')'; g.lineWidth = 2; g.beginPath(); const cx = r() * 1024, cy = r() * 512, rad = 120 + r() * 160; g.arc(cx, cy, rad, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); } }
    else if (k === 'lapped'){ g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, 1024, 512); lines(30, .1, 1, 'rgba(90,96,110,A)'); }
    else for (let i = 0; i < 9000; i++){ g.fillStyle = 'rgba(' + (r() < .5 ? '255,255,255,.1' : '40,44,54,.14') + ')'; g.fillRect(r() * 1024, r() * 512, 2 + r() * 3, 2 + r() * 3); }
    const tex = new T.CanvasTexture(c); tex.anisotropy = 8; tex.encoding = T.sRGBEncoding; if (topMat.map) topMat.map.dispose(); topMat.map = tex; topMat.needsUpdate = true;
    topMat.roughness = k === 'lapped' || k === 'polished' ? .12 : k === 'edm' || k === 'sawcut' ? .75 : k === 'blasted' ? .85 : k === 'ground' ? .32 : .42; topMat.metalness = k === 'blasted' ? .6 : .9;
  }
  // the granite, the stand, the drive unit, the pickup and the control unit are built in js/profilometer-body.js
  const NY = TOPY + .05 + .72;   // the height of the rod and the nose
  const body = window.__profBody(T, { scene, TOPY, NY }), { led, pickup, rod, nose, arm, tipG } = body;
  // shadows: every solid piece of the machine casts one and every surface receives it (flat decals and glowing screens do not cast)
  scene.traverse(o => { if (!o.isMesh) return; const m = o.material, flat = o.geometry && o.geometry.type === 'PlaneGeometry', unlit = m && (m.isMeshBasicMaterial || m.transparent); o.receiveShadow = !!m && !m.isMeshBasicMaterial; o.castShadow = !flat && !unlit; });
  // steel barely answers a lamp, so every piece that stands on the granite also gets a soft contact shadow (dark, blurred, pushed away from the lamp)
  (function(){
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#000'; try { g.filter = 'blur(9px)'; } catch (e) {} g.fillRect(30, 30, 68, 68);
    const tex = new T.CanvasTexture(c), pm = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
    const grp = new T.Group(); grp.name = 'contactShadows'; scene.add(grp); scene.updateMatrixWorld(true); const bb = new T.Box3(), sz = new T.Vector3(), ct = new T.Vector3();
    scene.traverse(o => { if (!o.isMesh || !o.castShadow) return; bb.setFromObject(o); bb.getSize(sz); bb.getCenter(ct); if (bb.min.y < -.05 || bb.min.y > .08 || sz.x < .3 || sz.z < .3 || sz.x > 9) return;
      const m = new T.Mesh(new T.PlaneGeometry(sz.x + 1.1, sz.z + 1.1), pm); m.rotation.x = -Math.PI / 2; m.position.set(ct.x - .1, .006, ct.z - .14); m.renderOrder = 1; m.raycast = () => {}; grp.add(m); });
  })();
  const XMIN = -1.2, XSPAN = 2.4, TIPY = TOPY + .003;
  const trace = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xc8ff3d })); trace.position.y = TOPY + .004; scene.add(trace);
  const marks = [0, 1].map(() => { const m = box(.02, .012, 1.3, new T.MeshBasicMaterial({ color: 0xffb84d }), 0, TOPY + .008, 0); return m; });
  function place(){   // the pickup at S.pos, the tip riding the profile (exaggerated bob)
    const x = XMIN + S.pos * XSPAN, m = M || measure(), idx = lim(Math.round(S.pos * (m.L - 1)), 0, m.L - 1), bob = lim(m.prof[idx] * .007, -.05, .05), ty = TIPY + bob, rl = x + 1.7;
    pickup.position.set(x, 0, 0); rod.scale.y = Math.max(.01, rl); rod.position.set(-rl / 2, NY, 0); nose.position.set(0, NY, 0); arm.position.set(0, ty + .38, 0); tipG.position.set(0, ty + .08, 0);
    marks[0].position.x = XMIN; marks[1].position.x = XMIN + XSPAN;
    const n = Math.max(2, Math.round(S.pos * 160)), pts = new Float32Array(n * 3); for (let k = 0; k < n; k++){ pts[k * 3] = XMIN + (k / (n - 1)) * (x - XMIN); } trace.geometry.setAttribute('position', new T.BufferAttribute(pts, 3)); trace.geometry.setDrawRange(0, S.pos > 0 ? n : 0);
  }

  /* ---------- the trace graph ---------- */
  const gr = $('gr'), gx = gr.getContext('2d');
  function niceStep(span){ const c = [.05, .1, .2, .5, 1, 2, 5, 10, 20, 50, 100, 200, 500]; for (const s of c) if (span / s <= 6) return s; return 1000; }
  function drawGraph(){
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = gr.clientWidth, h = gr.clientHeight; if (!w || !h) return; if (gr.width !== Math.round(w * dpr)) { gr.width = Math.round(w * dpr); gr.height = Math.round(h * dpr); }
    gx.setTransform(dpr, 0, 0, dpr, 0, 0); gx.clearRect(0, 0, w, h); const m = M || measure(), ml = 34, mt = 12, mb = 18, pw = w - ml - 8, ph = h - mt - mb;
    const ext = Math.max(Math.abs(m.Rp), Math.abs(m.Rv), .02) * 1.25, e = conv(ext), step = niceStep(e * 2), yv = v => mt + ph / 2 - (v / e) * ph / 2;
    gx.font = '600 9px Inter,sans-serif'; gx.textAlign = 'right'; gx.textBaseline = 'middle'; gx.lineWidth = 1;
    for (let v = -Math.floor(e / step) * step; v <= e + 1e-9; v += step){ const y = yv(v); gx.strokeStyle = Math.abs(v) < 1e-9 ? '#3c4a66' : '#1b2233'; gx.beginPath(); gx.moveTo(ml, y); gx.lineTo(ml + pw, y); gx.stroke(); gx.fillStyle = '#7d889d'; gx.fillText((step < 1 ? v.toFixed(2) : v.toFixed(0)), ml - 4, y); }
    gx.textAlign = 'left'; gx.fillStyle = '#7d889d'; gx.fillText(unitName(), 4, 7);
    gx.textAlign = 'center'; gx.textBaseline = 'top'; for (let i = 0; i <= 5; i++){ const x = ml + pw * i / 5; gx.textAlign = i === 5 ? 'right' : 'center'; gx.strokeStyle = '#161c2a'; gx.beginPath(); gx.moveTo(x, mt); gx.lineTo(x, mt + ph); gx.stroke(); gx.fillStyle = '#6d788d'; gx.fillText((m.L * i / 5 / 25400).toFixed(3), x, h - mb + 4); }
    gx.textAlign = 'right'; gx.fillText('in (' + (m.L / 1000).toFixed(1) + ' mm total) along the surface', ml + pw, 2); gx.textAlign = 'center';
    const upto = Math.floor(S.pos * (m.L - 1)); gx.strokeStyle = '#c8ff3d'; gx.lineWidth = 1.2; gx.beginPath(); const stepi = Math.max(1, Math.floor(m.L / (pw * 2)));
    for (let i = 0; i <= upto; i += stepi){ const x = ml + pw * i / (m.L - 1), y = yv(conv(m.prof[i])); if (i === 0) gx.moveTo(x, y); else gx.lineTo(x, y); } gx.stroke();
    if (S.done && !document.body.classList.contains('practice')){ gx.setLineDash([4, 3]); gx.strokeStyle = '#ffb84d'; for (const s of [1, -1]){ const y = yv(conv(m.Ra) * s); gx.beginPath(); gx.moveTo(ml, y); gx.lineTo(ml + pw, y); gx.stroke(); } gx.setLineDash([]); gx.fillStyle = '#ffb84d'; gx.textAlign = 'right'; gx.textBaseline = 'bottom'; gx.fillText('Ra ' + fmt(m.Ra), ml + pw - 3, yv(conv(m.Ra)) - 1); }
  }
  /* ---------- the readout ---------- */
  const set = (id, t) => { const e = $(id); if (e && e.textContent !== t) e.textContent = t; };
  function ui(){
    const m = M || measure(); S.done = S.pos >= .999;
    const sk = SURFS[S.surf]; set('workNote', sk.note); $('uBtn').textContent = S.mm ? 'µm' : 'µin';
    $('surfSel').value = String(S.surf); $('cutSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.c === S.cut)); $('tipSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.r === S.tip)); $('laySeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.l === S.lay));
    $('lenSeg').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.n === S.nc));
    set('evalN', 'Cutoff ' + (S.cut / 25400).toFixed(3) + ' in (' + (S.cut / 1000).toFixed(2) + ' mm), so the stylus travels ' + (m.L / 25400).toFixed(3) + ' in (' + (m.L / 1000).toFixed(1) + ' mm), ' + S.nc + (S.nc === 1 ? ' cutoff' : ' cutoffs') + ' long. Tip radius ' + (S.tip * 39.37).toFixed(0) + ' µin (' + S.tip + ' µm).');
    set('cRa', S.done ? fmt(m.Ra) : '—'); set('cRz', S.done ? fmt(m.Rz) : '—'); set('cRq', S.done ? fmt(m.Rq) : '—'); set('cRt', S.done ? fmt(m.Rt) : '—');
    ['cRaU', 'cRzU', 'cRqU', 'cRtU'].forEach(id => set(id, unitName())); set('cRaN', S.done ? 'mean height' : (S.auto ? 'tracing…' : 'not traced yet'));
    const st = $('stat'); if (st){ const t = S.auto ? 'Tracing at 0.020 in/s (0.5 mm/s)' : S.done ? 'Trace complete' : S.pos > 0 ? 'Stopped part way' : 'Ready: stylus on the surface'; set('stat', t); st.classList.toggle('ok', S.done); }
    set('hint', S.done ? 'Done. Ra is the average height of the marks; Rz is peak to valley.' : 'Press Trace or drag the slider. Drag to orbit, scroll to zoom.');
    $('posR').value = Math.round(S.pos * 1000); set('posN', 'Stylus at ' + (S.pos * m.L / 25400).toFixed(4) + ' in (' + (S.pos * m.L / 1000).toFixed(3) + ' mm) of ' + (m.L / 25400).toFixed(3) + ' in (' + (m.L / 1000).toFixed(1) + ' mm).'); $('trBtn').textContent = S.auto ? 'Stop the trace' : (S.pos > 0 && !S.done ? 'Continue the trace' : 'Trace');
    $('revBtn') && ($('revBtn').setAttribute('aria-pressed', String(S.reveal)));
    led.material.color.setHex(S.auto ? 0x66ff66 : S.done ? 0x4aa0ff : 0x405040); place(); drawGraph(); drawUnit();
  }
  // the screen on the control unit shows what the sidebar shows (and keeps the numbers to itself during Practice)
  function drawUnit(){
    const m = M || measure(), hide = document.body.classList.contains('practice'), ext = Math.max(Math.abs(m.Rp), Math.abs(m.Rv), .02) * 1.1, pts = [], n = Math.floor(S.pos * 220);
    for (let i = 0; i <= n; i++){ const q = i / 220; pts.push([q, lim(m.prof[Math.min(m.L - 1, Math.floor(q * (m.L - 1)))] / ext, -1, 1)]); }
    body.screen({ ra: S.done && !hide ? fmt(m.Ra) : '—', rz: S.done && !hide ? fmt(m.Rz) : '—', un: unitName(), cond: 'λc ' + (S.cut / 25400).toFixed(3) + ' in  ·  tip ' + (S.tip * 39.37).toFixed(0) + ' µin', status: S.auto ? 'MEASURING…' : S.done ? 'COMPLETE' : 'READY', pos: S.pos, pts: n ? pts : [] });
  }
  /* ---------- running a trace ---------- */
  let tAnim = null; const traceMs = () => S.nc * S.cut / .5;   // the real speed, 0.020 in/s (0.5 mm/s): 5 cutoffs of S.cut micrometers
  function stopTrace(){ S.auto = false; tAnim = null; }
  function startTrace(){ if (S.done || S.pos === 0){ const k = 1 + (Math.random() < .5 ? -1 : 1) * (.008 + Math.random() * .03); if (SURFS[S.surf].key !== 'standard'){ S.run = k; M = null; } } if (S.done) S.pos = 0;   // (each pass reads a few percent different; the calibration specimen does not)
    S.auto = true; tAnim = { t0: performance.now(), p0: S.pos }; }
  function setPos(p){ S.pos = lim(p, 0, 1); ui(); }
  function setSurf(i){ S.surf = lim(i | 0, 0, SURFS.length - 1); S.pos = 0; stopTrace(); M = null; paintTop(); ui(); }
  function setCut(c){ S.cut = c; S.pos = 0; stopTrace(); M = null; ui(); }
  function setLen(n){ S.nc = lim(n | 0, 1, 9); S.pos = 0; stopTrace(); M = null; ui(); }   // how far the stylus travels: a number of cutoff lengths
  function setTip(r){ S.tip = r; S.pos = 0; stopTrace(); M = null; ui(); }
  function setLay(l){ S.lay = l; S.pos = 0; stopTrace(); M = null; paintTop(); ui(); }
  function tick(){
    if (S.auto && tAnim){ const q = (performance.now() - tAnim.t0) / traceMs(); S.pos = Math.min(1, tAnim.p0 + q * (1 - tAnim.p0)); if (S.pos >= 1){ S.auto = false; tAnim = null; } ui(); }
  }
  $('surfSel').innerHTML = SURFS.map((s, i) => '<option value="' + i + '">' + s.name + '</option>').join('');
  $('surfSel').addEventListener('change', e => setSurf(+e.target.value));
  // Surface list preview (js/holo.js): a block whose top edge is the real roughness profile of the highlighted finish (1.6 mm of it, stretched sideways and heightened so it can be seen)
  if (window.__holo) window.__holo.attach({ THREE: T, select: $('surfSel'),
    caption: v => { const w = SURFS[+v]; if (!w) return ['', '']; const n = w.note.split('. ')[0]; return [w.name, n.length > 78 ? n.slice(0, 76) + '...' : n]; },
    build: v => { const w = SURFS[+v]; if (!w) return null; const N = 400, raw = rawProfile(w.key, 'across', N * 4), W = 4.2, B = .7, K = .03, D = 1.6, sh = new T.Shape();
      sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); for (let i = N - 1; i >= 0; i--) sh.lineTo(-W / 2 + W * i / (N - 1), B + lim(raw[i * 4] * K, -.5, .5)); sh.closePath();
      const geo = new T.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false }); geo.translate(0, 0, -D / 2); const g = new T.Group(); g.add(new T.Mesh(geo, new T.MeshBasicMaterial())); return g; } });
  $('laySeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLay(b.dataset.l); });
  $('cutSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setCut(+b.dataset.c); });
  $('lenSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLen(+b.dataset.n); });
  $('tipSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTip(+b.dataset.r); });
  $('posR').addEventListener('input', e => { stopTrace(); setPos(+e.target.value / 1000); });
  // fine adjust: a spring knob that nudges the stylus up to 2% of the trace length either way from where it was picked up, and centers when let go
  let fBase = 0; const posF = $('posF');
  posF.addEventListener('pointerdown', () => { stopTrace(); fBase = S.pos; });
  posF.addEventListener('input', e => { if (S.auto) stopTrace(); setPos(fBase + (+e.target.value / 100) * .02); });
  const fRel = () => { posF.value = 0; fBase = S.pos; }; posF.addEventListener('change', fRel); posF.addEventListener('pointerup', fRel); posF.addEventListener('keyup', fRel);
  $('trBtn').addEventListener('click', () => { if (S.auto){ stopTrace(); ui(); } else { startTrace(); ui(); } });
  $('rstBtn').addEventListener('click', () => { stopTrace(); S.pos = 0; ui(); });
  $('newBtn').addEventListener('click', () => { S.seed = (S.seed % 9) + 1; stopTrace(); S.pos = 0; M = null; ui(); });
  const tu = () => { S.mm = !S.mm; ui(); }; $('uBtn').addEventListener('click', tu); $('uBtn').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); tu(); } });
  // the keys on the control unit work
  function pressKey(id){ const k = body.keys.find(q => q.id === id); if (!k) return; k.t = 1; if (id === 'start') $('trBtn').click(); else if (id === 'reset') $('rstBtn').click(); else tu(); }
  const ray = new T.Raycaster(), keyAt = e => { if (document.body.classList.contains('exam')) return null; const r = renderer.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, camera); const h = ray.intersectObject(body.ctl, true)[0]; return h && h.object.userData.key || null; };
  gl.addEventListener('pointerdown', e => { if (e.button !== 0) return; const id = keyAt(e); if (id){ pressKey(id); e.preventDefault(); e.stopPropagation(); } }, true);
  gl.addEventListener('pointermove', e => { if (!e.buttons) renderer.domElement.style.cursor = keyAt(e) ? 'pointer' : ''; });
  window.__profKey = pressKey;
  window.__partInfo = () => ({ type: 'profilometer', mats: [] });
  window.__prof = { S, SURFS, CUTS, TIPS, measure, setSurf, setCut, setLen, setTip, setLay, setPos, startTrace, stopTrace, ui, conv, fmt, unitName, three: { scene, camera, renderer, controls } };

  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); camera.aspect = w / h; shiftSet = -1; makeRoom(); drawGraph(); }   // a narrow picture pulls back, clear of the view buttons
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  // the minimap covers the bottom right corner: the picture pulls back a little and slides up and left to clear it, and returns when it is put away
  let shift = null, shiftSet = -1, miniW = 300, miniH = 200; const view = $('view'), mini = $('graphBox');
  function makeRoom(){
    const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return;
    if (!view.classList.contains('mapbig') && mini.offsetWidth){ miniW = mini.offsetWidth; miniH = mini.offsetHeight; }   // enlarging the minimap must NOT move the 3D picture: only the normal size counts
    const want = w > 620 && !view.classList.contains('mapoff') ? 1 : 0;
    shift = shift == null ? want : Math.abs(want - shift) < .004 ? want : shift + (want - shift) * .12;
    if (shift === shiftSet) return; shiftSet = shift;
    camera.zoom = lim(camera.aspect / 1.45, .72, 1) * (1 - .17 * shift);
    if (shift > 0) camera.setViewOffset(w, h, Math.min(w * .06, miniW * .14) * shift, Math.min(h * .17, miniH * .5) * shift, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  const mapSet = (cls, on) => { view.classList.toggle(cls, on); shiftSet = -1; setTimeout(drawGraph, 320); };
  $('mapBig').addEventListener('click', () => { const on = !view.classList.contains('mapbig'); $('mapBig').setAttribute('aria-pressed', on); mapSet('mapbig', on); });
  $('mapHide').addEventListener('click', () => mapSet('mapoff', true)); $('mapShow').addEventListener('click', () => mapSet('mapoff', false));
  new ResizeObserver(drawGraph).observe($('gr'));
  function loop(){ requestAnimationFrame(loop); tick(); body.keys.forEach(k => { k.t = Math.max(0, k.t - .07); k.g.position.z = .17 - .045 * Math.sin(Math.min(1, k.t) * Math.PI / 2); }); controls.update(); if (sv) sv.step(); makeRoom(); camera.updateMatrixWorld(); renderer.render(scene, camera); }
  // the whole tester (everything but the lights) sits in one group, so the shell can dissolve it away when another tool's tab opens and build it back in
  { const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : null;
    if (Dissolve && Dissolve.tool){ const root = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => root.add(c)); scene.add(root); Dissolve.tool(root, { frame: () => {} }); } }
  paintTop(); size(); ui(); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__exam = { T, camera, controls, el: renderer.domElement, parts: body.parts, home: () => ({ pos: [3.2, 7, 16.5], at: [-.2, 1.2, -.5] }), stop: () => { vTw = null; } };
  window.__phase = 'ready';
})();
