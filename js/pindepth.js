// Pin depth: drop a pin of known length into a hole, lower a digital caliper's depth rod onto the part, read the display,
// and subtract the reading from the pin length. Inches first, millimetres in parentheses. A plain script (it also runs from disk);
// three.js comes through the page's import map, the way the other 3D tools get it.
(async function(){
'use strict';
const [THREE, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
  import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/environments/RoomEnvironment.js')
]);
if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
const T = THREE;
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- geometry (scene units are inches; the part's top face is y = 0, the hole is on the y axis) ----
const PIN_R = 0.3125, HOLE_R = 0.335, HOVER = 1.8;          // pin 0.625 in across
const BL = 8.6, BEAM_W = 0.95, BEAM_X = 0.62, ROD_X = BEAM_X + 0.3;
const PINS = [1, 1.5, 2, 3, 4, 5];
const R_MAX = 6;

const st = {
  depth: 0, pin: 0, phase: 'pick',     // pick | ready | dropping | in | rec | short
  r: 0,                                // rod extension, inches
  zero: 0,                             // where the display was zeroed
  unit: 'in',
  rec: null, revealed: false, busy: false
};
const thou = v => Math.round(v * 1000);
const fin = v => (thou(v) / 1000).toFixed(3);
const fmm = v => (thou(v) * 25.4 / 1000).toFixed(2);
const both = v => fin(v) + ' in (' + fmm(v) + ' mm)';
const stick = () => st.pin ? (thou(st.pin) - thou(st.depth)) / 1000 : 0;
const rMax = () => Math.max(0, Math.min(stick(), R_MAX));
const shown = () => st.r - st.zero;                                        // what the display says, in inches

// ---- tweens ----
const ease = { out: t => 1 - Math.pow(1 - t, 3), inout: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, fall: t => Math.pow(t, 2.1) };
const tweens = new Set();
function tween(ms, fn, easing, done){
  const t0 = performance.now(), tw = { stop(){ tweens.delete(tw); } };
  tweens.add(tw);
  (function step(now){
    if (!tweens.has(tw)) return;
    const t = clamp((now - t0) / ms, 0, 1);
    fn((easing || ease.out)(t));
    if (t < 1) requestAnimationFrame(step); else { tweens.delete(tw); done && done(); }
  })(t0);
  return tw;
}

// ---- renderer, scene, camera ----
const view = $('view');
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setClearColor(0x000000, 0);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 0.95;
const canvas = renderer.domElement; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '3D view: a block with a hole, a pin and a digital caliper');
view.appendChild(canvas);
const scene = new T.Scene();
const pm = new T.PMREMGenerator(renderer);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.75;
const sun = new T.DirectionalLight(0xffffff, 1.5); sun.position.set(5, 11, 7); scene.add(sun);
scene.add(new T.HemisphereLight(0xbfd0ff, 0x1a1c20, 0.5));
const camera = new T.PerspectiveCamera(30, 1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true; controls.dampingFactor = 0.09; controls.minDistance = 2.5; controls.maxDistance = 45; controls.maxPolarAngle = Math.PI * 0.62;
const MAX_ANISO = renderer.capabilities.getMaxAnisotropy();

function resize(){
  const w = Math.max(1, view.clientWidth), h = Math.max(1, view.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(w, h, false); canvas.style.width = '100%'; canvas.style.height = '100%';
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(view); resize();

// ---- materials ----
const M = {
  block: new T.MeshStandardMaterial({ color: 0x2c3036, metalness: 0.55, roughness: 0.55 }),
  steel: new T.MeshStandardMaterial({ color: 0xb9bec6, metalness: 0.9, roughness: 0.3 }),
  pin: new T.MeshStandardMaterial({ color: 0xc4c8cf, metalness: 0.95, roughness: 0.22 }),
  body: new T.MeshStandardMaterial({ color: 0x8b9199, metalness: 0.8, roughness: 0.4 }),
  dark: new T.MeshStandardMaterial({ color: 0x15171a, metalness: 0.3, roughness: 0.6 }),
  btn: new T.MeshStandardMaterial({ color: 0x2a2d32, metalness: 0.2, roughness: 0.7 }),
  rod: new T.MeshStandardMaterial({ color: 0xd2d6dc, metalness: 0.95, roughness: 0.2 }),
  edge: new T.LineBasicMaterial({ color: 0x555b64, transparent: true, opacity: 0.7 })
};
function canvasTex(w, h, draw){
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = MAX_ANISO; return { tex: t, cv: c, g };
}

// ---- the part with the hole (rebuilt for each new hole; the hole's bottom is where the pin rests) ----
const blockG = new T.Group(); scene.add(blockG);
function buildBlock(){
  blockG.children.slice().forEach(o => { blockG.remove(o); o.geometry && o.geometry.dispose(); });
  const D = st.depth, sh = new T.Shape();
  sh.moveTo(-4, -2.2); sh.lineTo(4, -2.2); sh.lineTo(4, 2.2); sh.lineTo(-4, 2.2); sh.closePath();
  const hole = new T.Path(); hole.absarc(0, 0, HOLE_R, 0, Math.PI * 2, true); sh.holes.push(hole);
  const up = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: D, bevelEnabled: false, curveSegments: 56 }), M.block);
  up.rotation.x = Math.PI / 2;
  const lo = new T.Mesh(new T.BoxGeometry(8, 4.6, 4.4), M.block); lo.position.y = -D - 2.3;
  blockG.add(up, lo);
  [up, lo].forEach(m => { const e = new T.LineSegments(new T.EdgesGeometry(m.geometry, 35), M.edge); e.position.copy(m.position); e.rotation.copy(m.rotation); blockG.add(e); });
  // dimension line, shown when the answer is revealed
  const dim = new T.Group(); dim.name = 'dim';
  const lm = new T.MeshBasicMaterial({ color: 0x5fcf8a });
  const bar = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, D, 8), lm); bar.position.set(-0.95, -D / 2, 1.1);
  const t1 = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 0.5, 8), lm); t1.rotation.z = Math.PI / 2; t1.position.set(-0.8, 0, 1.1);
  const t2 = t1.clone(); t2.position.y = -D;
  dim.add(bar, t1, t2); dim.visible = false; blockG.add(dim);
}
const ring = new T.Mesh(new T.RingGeometry(HOLE_R + 0.05, HOLE_R + 0.11, 48), new T.MeshBasicMaterial({ color: 0x5b93ea, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.004; scene.add(ring);

// ---- the pin ----
const pinMesh = new T.Mesh(new T.CylinderGeometry(PIN_R, PIN_R, 1, 48), M.pin);
pinMesh.visible = false; scene.add(pinMesh);
function pinCenterY(){ return st.pin ? -st.depth + st.pin / 2 : 0; }           // where it rests
function hoverCenterY(){ return HOVER + st.pin / 2; }
function buildPin(L){
  pinMesh.geometry.dispose();
  const pts = [[0, -L / 2], [PIN_R - 0.025, -L / 2], [PIN_R, -L / 2 + 0.025], [PIN_R, L / 2 - 0.025], [PIN_R - 0.025, L / 2], [0, L / 2]].map(p => new T.Vector2(p[0], p[1]));
  pinMesh.geometry = new T.LatheGeometry(pts, 48);
}

// ---- the digital caliper (a depth-rod reading only: beam end on the pin, rod down to the part) ----
const calG = new T.Group(); calG.visible = false; scene.add(calG);
const slider = new T.Group(); calG.add(slider);
const sliderHit = [];                   // meshes that pick up the slider drag
const buttons = {};                     // 3D buttons
let lcdCv, roller, rodMesh, contactRing;
(function buildCaliper(){
  // beam with a printed scale, 0 at the jaw end (top), 200 px per inch
  const sc = canvasTex(192, Math.round(BL * 200), (g, w, h) => {
    g.fillStyle = '#b4b9c1'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b1d20'; g.strokeStyle = '#1b1d20'; g.font = '600 30px Inter, sans-serif'; g.textBaseline = 'middle';
    for (let i = 0; i <= BL * 10; i++){
      const y = i * 20, one = i % 10 === 0, half = i % 5 === 0;
      g.lineWidth = one ? 3 : 2; g.beginPath(); g.moveTo(8, y); g.lineTo(8 + (one ? 54 : half ? 36 : 20), y); g.stroke();
      if (one && i > 0) g.fillText(String(i / 10), 76, y);
    }
  });
  const beam = new T.Mesh(new T.BoxGeometry(BEAM_W, BL, 0.14), M.steel); beam.position.set(BEAM_X, BL / 2, 0); calG.add(beam);
  const scale = new T.Mesh(new T.PlaneGeometry(BEAM_W - 0.04, BL), new T.MeshStandardMaterial({ map: sc.tex, metalness: 0.6, roughness: 0.5 }));
  scale.position.set(BEAM_X, BL / 2, 0.0715); calG.add(scale);
  // fixed jaw at the top end
  const fj = new T.Mesh(new T.BoxGeometry(1.5, 1.25, 0.14), M.steel); fj.position.set(BEAM_X - BEAM_W / 2 - 0.75 + 0.02, BL - 0.625, 0); calG.add(fj);
  // slider (its origin is the top edge, centre); y runs down the body
  const body = new T.Mesh(new T.BoxGeometry(1.62, 3.0, 0.5), M.body); body.position.set(0, -1.5, 0); slider.add(body); sliderHit.push(body);
  const sj = new T.Mesh(new T.BoxGeometry(1.3, 0.95, 0.14), M.steel); sj.position.set(-BEAM_W / 2 - 0.6, -0.7, 0); slider.add(sj); sliderHit.push(sj);
  // LCD
  const lcdBezel = new T.Mesh(new T.BoxGeometry(1.34, 0.62, 0.04), M.dark); lcdBezel.position.set(0, -0.62, 0.255); slider.add(lcdBezel);
  lcdCv = canvasTex(320, 128, () => {});
  const lcdMesh = new T.Mesh(new T.PlaneGeometry(1.2, 0.48), new T.MeshBasicMaterial({ map: lcdCv.tex }));
  lcdMesh.position.set(0, -0.62, 0.277); slider.add(lcdMesh);
  // buttons: ZERO and in/mm
  [['zero', 'ZERO', -0.36], ['unit', 'in/mm', 0.36]].forEach(([id, label, x]) => {
    const tx = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#2a2d32'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4e6ea'; g.font = '700 26px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, h / 2 + 2); });
    const b = new T.Mesh(new T.BoxGeometry(0.56, 0.28, 0.07), [M.btn, M.btn, M.btn, M.btn, new T.MeshStandardMaterial({ map: tx.tex, roughness: 0.7 }), M.btn]);
    b.position.set(x, -1.18, 0.285); b.userData.btn = id; b.userData.z0 = 0.285; slider.add(b); buttons[id] = b;
  });
  // thumb roller
  roller = new T.Mesh(new T.CylinderGeometry(0.3, 0.3, 0.9, 20), M.steel); roller.rotation.z = Math.PI / 2; roller.position.set(0, -2.45, 0.3);
  slider.add(roller); sliderHit.push(roller);
  const plate = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#6d737c'; g.fillRect(0, 0, w, h); g.fillStyle = '#e4e6ea'; g.font = '700 28px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DIGITAL  0–6 in', w / 2, h / 2); });
  const pl = new T.Mesh(new T.PlaneGeometry(1.2, 0.3), new T.MeshBasicMaterial({ map: plate.tex })); pl.position.set(0, -1.7, 0.255); slider.add(pl);
  // depth rod (comes out of the beam's lower end)
  rodMesh = new T.Mesh(new T.BoxGeometry(0.12, 1, 0.04), M.rod); rodMesh.position.set(ROD_X, 0, 0); calG.add(rodMesh);
  contactRing = new T.Mesh(new T.TorusGeometry(0.13, 0.018, 8, 32), new T.MeshBasicMaterial({ color: 0x5fcf8a, transparent: true, opacity: 0 }));
  contactRing.rotation.x = Math.PI / 2; contactRing.position.set(ROD_X, 0, 0); scene.add(contactRing);
})();
let lcdLast = '';
function drawLcd(text, unit){
  const k = text + unit; if (k === lcdLast) return; lcdLast = k;
  const { g, cv, tex } = lcdCv;
  g.fillStyle = '#c9d1c0'; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = '#1d211b'; g.textAlign = 'right'; g.textBaseline = 'alphabetic';
  g.font = '700 64px Inter, sans-serif'; g.fillText(text, cv.width - 66, 88);
  g.font = '700 30px Inter, sans-serif'; g.fillText(unit, cv.width - 14, 92);
  tex.needsUpdate = true;
}

// ---- tray, working, hints ----
const tray = $('tray');
PINS.forEach(L => {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'pin'; b.dataset.l = L; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = '<span class="g" style="height:' + Math.round(L * 7 + 8) + 'px"></span><b>' + fin(L) + ' in</b><small>(' + fmm(L) + ' mm)</small>';
  b.addEventListener('click', () => pickPin(L));
  tray.appendChild(b);
});
const chips = [...tray.querySelectorAll('.pin')];
const toastEl = $('toast'); let toastT = 0;
function toast(msg, ms){ toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), ms || 2600); }
function steps(now){ document.querySelectorAll('#steps li').forEach(li => { const n = +li.dataset.s; li.classList.toggle('now', n === now); li.classList.toggle('done', n < now); }); }
function setIcon(btn, name){ const s = btn.querySelector('svg'); const i = document.createElement('i'); i.className = 'fa-solid fa-' + name; if (s) s.replaceWith(i); }

function setPhase(p){
  st.phase = p;
  const inHole = p === 'in' || p === 'rec' || p === 'short', cal = p === 'in' || p === 'rec';
  $('dropBtn').disabled = p !== 'ready'; $('outBtn').disabled = !inHole;
  ['autoBtn', 'zeroBtn', 'unitBtn', 'rodBtn', 'recBtn'].forEach(id => $(id).disabled = !cal);
  $('revealBtn').disabled = !(p === 'rec' || st.revealed);
  steps(p === 'pick' ? 1 : p === 'ready' || p === 'dropping' || p === 'short' ? 2 : p === 'in' ? 3 : 4);
  $('hint').textContent = ({
    pick: 'Pick a pin from the tray below.',
    ready: 'Drag the pin over the hole and let go, or press Drop pin in.',
    dropping: '',
    short: 'That pin is shorter than the hole. Take it out and pick a longer one.',
    in: 'Drag the slider down (or use the arrow keys, Shift for hairline steps) until the rod touches the part, then read the display.',
    rec: 'Done. Show the actual depth to check, or try a new hole.'
  })[p];
  refresh();
}
function showWork(){
  const hasPin = st.pin > 0, rec = st.rec != null;
  $('wL').textContent = hasPin ? both(st.pin) : '—'; $('rowL').classList.toggle('off', !hasPin);
  $('wS').textContent = rec ? both(st.rec) : '—'; $('rowS').classList.toggle('off', !rec);
  const D = rec ? (thou(st.pin) - thou(st.rec)) / 1000 : null;
  $('eq').textContent = rec ? 'Hole depth = ' + fin(st.pin) + ' − ' + fin(st.rec) + ' = ' + fin(D) + ' in' : 'Hole depth = pin length − sticking out';
  $('wD').textContent = rec ? both(D) : '—'; $('rowD').classList.toggle('off', !rec);
  const res = $('res'); res.className = 'res'; res.textContent = '';
  if (rec && st.revealed){
    const diff = Math.abs(thou(D) - thou(st.depth));
    res.classList.add(diff <= 1 ? 'ok' : 'warn');
    res.textContent = diff <= 1 ? 'Actual depth ' + both(st.depth) + '. Your measurement matches.' : 'Actual depth ' + both(st.depth) + '. Off by ' + fin(diff / 1000) + ' in. Check that the display was zeroed with the rod in, and that the rod was touching.';
  }
}
function lcdText(){
  const d = shown();
  return st.unit === 'in' ? d.toFixed(4) : (d * 25.4).toFixed(2);
}
function refresh(){
  const cal = st.phase === 'in' || st.phase === 'rec', txt = lcdText();
  $('lcd').textContent = txt; $('lunit').textContent = st.unit;
  $('lcdmm').textContent = st.unit === 'in' ? '(' + (shown() * 25.4).toFixed(2) + ' mm)' : '(' + shown().toFixed(4) + ' in)';
  drawLcd(txt, st.unit);
  slider.position.set(BEAM_X, BL - st.r, 0);
  rodMesh.scale.y = Math.max(st.r, 0.0001); rodMesh.position.y = -st.r / 2;
  roller.rotation.x = st.r * 3.2;
  const touch = cal && stick() - st.r < 0.0005;
  contactRing.material.opacity = touch ? 1 : 0;
  contactRing.position.y = Math.max(0, stick() - st.r) + 0.012;
  const s = $('status');
  if (cal){
    if (touch){ s.className = 'status ok'; s.textContent = 'Rod is touching the part'; }
    else { s.className = 'status warn'; s.textContent = 'Rod is ' + fin(stick() - st.r) + ' in above the part'; }
  } else { s.className = 'status'; s.textContent = st.phase === 'pick' ? 'Pick a pin to start' : st.phase === 'short' ? 'No pin sticking out' : 'Waiting for the pin'; }
}

// ---- cameras ----
let camTw = null;
function goView(name, instant){
  const S = stick(), cal = st.phase === 'in' || st.phase === 'rec';
  let tgt, dir, dist;
  const asp = camera.aspect, tf = Math.tan(camera.fov * Math.PI / 360);
  if (name === 'contact'){ tgt = new T.Vector3(0.8, 0.5, 0); dir = [18, 8]; dist = 5.2; }
  else if (name === 'display'){ tgt = new T.Vector3(0.62, BL - st.r - 1.2 + (cal ? stick() : 0), 0.3); dir = [8, 4]; dist = 4.8; }
  else if (cal){ const H = S + BL + 4.2; tgt = new T.Vector3(0.5, (S + BL) / 2 - 1.3, 0); dir = [24, 10]; dist = Math.max(H / (2 * tf), 9 / (2 * tf * asp)) * 1.08; }
  else { tgt = new T.Vector3(0, 1.4, 0); dir = [26, 22]; dist = Math.max(6.5 / (2 * tf), 9.5 / (2 * tf * asp)) * 1.05; }
  const az = dir[0] * Math.PI / 180, el = dir[1] * Math.PI / 180;
  const pos = new T.Vector3(tgt.x + dist * Math.sin(az) * Math.cos(el), tgt.y + dist * Math.sin(el), tgt.z + dist * Math.cos(az) * Math.cos(el));
  if (instant){ camera.position.copy(pos); controls.target.copy(tgt); controls.update(); return; }
  camTw && camTw.stop();
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  camTw = tween(800, t => { camera.position.lerpVectors(p0, pos, t); controls.target.lerpVectors(t0, tgt, t); }, ease.inout);
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));

// ---- the flow: pick, drop, measure, record ----
function resetPinHover(){
  tweens.forEach(t => t.stop());
  calG.visible = false; st.r = 0; st.zero = 0; st.rec = null; st.revealed = false; st.busy = false;
  const dim = blockG.getObjectByName('dim'); if (dim) dim.visible = false;
  setXray(false); $('dimLbl').classList.remove('on');
  const rb = $('revealBtn'); rb.querySelector('span').textContent = 'Show actual depth'; setIcon(rb, 'eye');
  showWork();
}
function pickPin(L){
  if (st.busy || (st.pin === L && st.phase === 'ready')) return;
  st.pin = L;
  chips.forEach(c => c.setAttribute('aria-pressed', String(+c.dataset.l === L)));
  resetPinHover(); buildPin(L);
  const y0 = hoverCenterY() + 3;
  pinMesh.visible = true; pinMesh.position.set(0, y0, 0);
  setPhase('ready'); goView('overview');
  tween(520, t => { pinMesh.position.y = y0 + (hoverCenterY() - y0) * t; });
}
function dropPin(){
  if (st.phase !== 'ready' || st.busy) return;
  st.busy = true; setPhase('dropping');
  const p0 = pinMesh.position.clone(), y1 = pinCenterY();
  tween(300 + Math.sqrt(Math.max(0, p0.y - y1)) * 150, t => {
    const a = Math.min(1, t * 2.4);
    pinMesh.position.set(p0.x * (1 - a), p0.y + (y1 - p0.y) * t, p0.z * (1 - a));
  }, ease.fall, () => {
    st.busy = false; pinMesh.position.set(0, y1, 0);
    if (stick() <= 0){ setPhase('short'); toast('The pin is shorter than the hole, so it dropped to the bottom with nothing sticking out. Try a longer one.', 3800); return; }
    st.r = 0; st.zero = 0; placeCal(); setPhase('in'); goView('overview');
    toast('Pin is down. Lower the rod onto the part, then read the display.', 3200);
  });
}
function placeCal(){
  calG.visible = true; const y0 = stick(); calG.position.set(0, y0 + 3.5, 0);
  tween(650, t => { calG.position.set(0, y0 + 3.5 * (1 - t), 0); }, ease.out, () => calG.position.set(0, y0, 0));
}
function takeOut(){
  if (!(st.phase === 'in' || st.phase === 'rec' || st.phase === 'short') || st.busy) return;
  st.busy = true; tweens.forEach(t => t.stop());
  const y0 = calG.position.y;
  st.rec = null; st.r = 0; st.zero = 0; setReveal(false);
  setPhase('ready'); $('dropBtn').disabled = true; showWork();
  const p0 = pinMesh.position.y, p1 = hoverCenterY();
  tween(420, t => { calG.position.y = y0 + 5 * t; }, ease.out, () => { calG.visible = false; });
  tween(700, t => { pinMesh.position.y = p0 + (p1 - p0) * t; }, ease.inout, () => { st.busy = false; setPhase('ready'); goView('overview'); });
}
function newHole(){
  tweens.forEach(t => t.stop());
  st.depth = (600 + Math.floor(Math.random() * 3001)) / 1000;           // 0.600 to 3.600 in, to the thousandth
  const keep = st.pin; st.busy = false; resetPinHover(); buildBlock();
  if (keep){ st.pin = 0; pickPin(keep); } else { pinMesh.visible = false; setPhase('pick'); showWork(); goView('overview'); }
  toast('New hole, depth unknown.', 1800);
}
function setXray(on){ M.block.transparent = on; M.block.opacity = on ? 0.2 : 1; M.block.depthWrite = !on; M.block.needsUpdate = true; }
function setReveal(on){
  st.revealed = on; setXray(on);
  const rb = $('revealBtn');
  rb.querySelector('span').textContent = on ? 'Hide actual depth' : 'Show actual depth'; setIcon(rb, on ? 'eye-slash' : 'eye');
  const dim = blockG.getObjectByName('dim'); if (dim) dim.visible = on;
  $('dimLbl').textContent = both(st.depth); $('dimLbl').classList.toggle('on', on);
  rb.disabled = !(st.phase === 'rec' || on);
  showWork();
}

// ---- caliper controls ----
function setR(v, user){
  const nv = clamp(v, 0, rMax());
  if (user && st.rec != null && Math.abs(nv - st.r) > 1e-6){ st.rec = null; st.revealed && setReveal(false); if (st.phase === 'rec') setPhase('in'); showWork(); }
  st.r = nv; refresh();
}
function record(){
  if (!(st.phase === 'in' || st.phase === 'rec')) return;
  if (stick() - st.r > 0.0005){ toast('Lower the rod until it touches the part, then record the reading.', 3000); return; }
  const d = shown();
  if (d < 0.001){ toast('The display reads ' + lcdText() + '. Zero it with the rod fully in first.', 3200); return; }
  st.rec = Math.round(d * 1000) / 1000;                        // the display, in inches (millimetre readings are converted)
  setPhase('rec'); showWork(); toast('Reading recorded: ' + both(st.rec));
}
let autoTw = null;
function autoMeasure(){
  if (!(st.phase === 'in' || st.phase === 'rec')) return;
  autoTw && autoTw.stop();
  const a = st.r, b = rMax();
  autoTw = tween(300 + Math.abs(b - a) * 260, t => setR(a + (b - a) * t, true), ease.inout, () => toast('Rod is touching. Read the display, then record it.'));
}
function rodIn(){
  if (!(st.phase === 'in' || st.phase === 'rec')) return;
  autoTw && autoTw.stop();
  const a = st.r; autoTw = tween(300 + a * 200, t => setR(a * (1 - t), true), ease.inout);
}
function pressBtn(id){
  const b = buttons[id]; if (b){ b.position.z = b.userData.z0 - 0.04; setTimeout(() => { b.position.z = b.userData.z0; }, 140); }
  if (!(st.phase === 'in' || st.phase === 'rec')) return;
  if (id === 'zero'){ st.zero = st.r; refresh(); toast(st.r === 0 ? 'Display zeroed with the rod in.' : 'Display zeroed at ' + fin(st.r) + ' in. Zero it with the rod fully in for a true reading.', 2800); }
  else { st.unit = st.unit === 'in' ? 'mm' : 'in'; refresh(); }
}

// ---- pointer interaction in the 3D view ----
const ray = new T.Raycaster(), ndc = new T.Vector2();
function setNdc(e){ const r = canvas.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, camera); }
function pick(e){
  setNdc(e);
  const cal = st.phase === 'in' || st.phase === 'rec';
  if (cal && calG.visible){
    const hb = ray.intersectObjects(Object.values(buttons), false)[0]; if (hb) return { kind: 'btn', id: hb.object.userData.btn };
    const hs = ray.intersectObjects(sliderHit, false)[0]; if (hs) return { kind: 'slider' };
  }
  if (st.phase === 'ready' && !st.busy){ const hp = ray.intersectObject(pinMesh, false)[0]; if (hp) return { kind: 'pin' }; }
  return null;
}
let drag = null;
canvas.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  const h = pick(e); if (!h) return;
  controls.enabled = false; canvas.setPointerCapture(e.pointerId); canvas.focus({ preventScroll: true });
  if (h.kind === 'slider'){
    autoTw && autoTw.stop(); camTw && camTw.stop();
    const c = new T.Vector3(); slider.getWorldPosition(c); c.y -= 1.5;
    const p0 = c.clone().project(camera), p1 = c.clone().add(new T.Vector3(0, 1, 0)).project(camera), r = canvas.getBoundingClientRect();
    drag = { kind: 'slider', y: e.clientY, r: st.r, pxIn: Math.max(8, Math.abs(p1.y - p0.y) * 0.5 * r.height) };
  } else if (h.kind === 'btn'){ drag = { kind: 'btn', id: h.id, x: e.clientX, y: e.clientY }; }
  else if (h.kind === 'pin'){
    camTw && camTw.stop();
    const n = new T.Vector3(); camera.getWorldDirection(n);
    const plane = new T.Plane().setFromNormalAndCoplanarPoint(n, pinMesh.position), pt = new T.Vector3(); ray.ray.intersectPlane(plane, pt);
    drag = { kind: 'pin', plane, off: pinMesh.position.clone().sub(pt), moved: false };
    $('hint').textContent = 'Let go over the hole to drop it.';
  }
  e.preventDefault();
});
canvas.addEventListener('pointermove', e => {
  if (!drag){ if (e.buttons === 0){ const h = pick(e); canvas.style.cursor = h ? (h.kind === 'btn' ? 'pointer' : 'grab') : ''; } return; }
  if (drag.kind === 'slider'){
    const dy = e.clientY - drag.y; drag.y = e.clientY;
    drag.r += dy / drag.pxIn * (e.shiftKey ? 0.1 : 1); setR(drag.r, true);
  } else if (drag.kind === 'pin'){
    setNdc(e); const pt = new T.Vector3();
    if (ray.ray.intersectPlane(drag.plane, pt)){ pt.add(drag.off); pt.y = clamp(pt.y, 0.9 + st.pin / 2, 14); pt.x = clamp(pt.x, -5, 5); pt.z = clamp(pt.z, -3, 3); pinMesh.position.copy(pt); drag.moved = true; }
  }
});
function endDrag(e){
  if (!drag) return; const d = drag; drag = null; controls.enabled = true;
  try { canvas.releasePointerCapture(e.pointerId); } catch (x) {}
  if (d.kind === 'btn'){ if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) pressBtn(d.id); }
  else if (d.kind === 'pin'){
    $('hint').textContent = 'Drag the pin over the hole and let go, or press Drop pin in.';
    const p = pinMesh.position;
    if (d.moved && Math.hypot(p.x, p.z) < 0.9) dropPin();
    else if (d.moved){ const p0 = p.clone(), y1 = hoverCenterY(); st.busy = true; tween(420, t => pinMesh.position.set(p0.x * (1 - t), p0.y + (y1 - p0.y) * t, p0.z * (1 - t)), ease.out, () => { st.busy = false; }); }
  }
}
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('keydown', e => {
  if (!(st.phase === 'in' || st.phase === 'rec')) return;
  const k = e.key, fine = e.shiftKey ? 0.001 : 0.01; let d = 0;
  if (k === 'ArrowDown' || k === 'ArrowRight') d = fine; else if (k === 'ArrowUp' || k === 'ArrowLeft') d = -fine;
  else if (k === 'PageDown') d = 0.1; else if (k === 'PageUp') d = -0.1;
  else if (k === 'Home'){ e.preventDefault(); setR(0, true); return; } else if (k === 'End'){ e.preventDefault(); setR(rMax(), true); return; }
  else if (k === 'Enter'){ e.preventDefault(); record(); return; }
  if (d){ e.preventDefault(); autoTw && autoTw.stop(); setR(Math.round((st.r + d) * 1000) / 1000, true); }
});

$('dropBtn').addEventListener('click', dropPin);
$('outBtn').addEventListener('click', takeOut);
$('newBtn').addEventListener('click', newHole);
$('revealBtn').addEventListener('click', () => setReveal(!st.revealed));
$('autoBtn').addEventListener('click', autoMeasure);
$('rodBtn').addEventListener('click', rodIn);
$('zeroBtn').addEventListener('click', () => pressBtn('zero'));
$('unitBtn').addEventListener('click', () => pressBtn('unit'));
$('recBtn').addEventListener('click', record);

// ---- render loop (labels follow their objects) ----
const v3 = new T.Vector3();
function place(el, world, dx, dy){
  v3.copy(world).project(camera);
  const r = view.getBoundingClientRect();
  el.style.transform = 'translate(' + ((v3.x * 0.5 + 0.5) * r.width + (dx || 0)).toFixed(1) + 'px,' + ((-v3.y * 0.5 + 0.5) * r.height + (dy || 0)).toFixed(1) + 'px)';
}
const pinLbl = $('pinLbl'), dimLbl = $('dimLbl');
function frame(now){
  requestAnimationFrame(frame);
  controls.update();
  ring.material.opacity = st.phase === 'ready' ? 0.45 + 0.4 * Math.sin(now / 280) : 0;
  const showPin = pinMesh.visible && st.pin && st.phase !== 'short' && st.phase !== 'dropping';
  pinLbl.style.opacity = showPin ? 1 : 0;
  if (showPin){ pinLbl.textContent = fin(st.pin) + ' in'; place(pinLbl, new T.Vector3(pinMesh.position.x, pinMesh.position.y + st.pin / 2, pinMesh.position.z), 0, -16); }
  if (st.revealed) place(dimLbl, new T.Vector3(-0.95, -st.depth / 2, 1.1), -6, 0);
  renderer.render(scene, camera);
}
newHole();
$('loading').hidden = true;
goView('overview', true);
requestAnimationFrame(frame);
window.__pindepth = {
  st, stick, pickPin, dropPin, setR, record, setReveal, newHole, pressBtn, goView, camera, controls, renderer,
  setDepth(d){ st.depth = d; buildBlock(); },
  where(kind){
    const w = new T.Vector3();
    (kind === 'pin' ? pinMesh : kind === 'btn-zero' ? buttons.zero : kind === 'btn-unit' ? buttons.unit : roller).getWorldPosition(w); w.project(camera);
    const r = canvas.getBoundingClientRect(); return { x: r.left + (w.x * 0.5 + 0.5) * r.width, y: r.top + (-w.y * 0.5 + 0.5) * r.height };
  }
};
toast('Pick a pin, drop it in, measure the stick-out.', 3200);
})();
