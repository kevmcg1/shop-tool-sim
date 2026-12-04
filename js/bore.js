/* Mechanical bore micrometer: a 3-point head (three contacts 120 degrees apart that spread as the thimble turns), seven heads of 0.250 in each from 0.250 to 2.000 in.
   Reading = head start size + sleeve (0.025 per turn) + thimble (0.001 per mark) + vernier (0.0001). The thimble reads a little high until it is SET in the
   setting ring (the setting nut). In a bore the contacts stop when they touch (the ratchet clicks); a cocked head reads long.
   window.__setCamPart({holes:[{x,y,d,depth}]}) puts the CAM part's holes in the Part bore list; window.__bore is the test handle. */
(function(){
  'use strict';
  const $ = id => document.getElementById(id), D2R = Math.PI / 180, MIN_STEP = 0.0001, SPAN = 0.25;
  const HEADS = [.25, .5, .75, 1, 1.25, 1.5, 1.75];
  const lim = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const f4 = v => v.toFixed(4), f3 = v => v.toFixed(3);

  const S = { head: 3, t: .125, nut: 0, E0: .0007, mode: 'ring', hole: 0, inBore: false, depth: 0, tilt: 0, mm: false, reveal: false, click: false, msg: '', holes: [] };
  // the built-in bores (a reamed hole, a bored hole with a little taper, a larger bore); real parts are never exactly nominal
  const BUILT = [{ name: 'Reamed hole, Ø0.5000 nominal', d: .5, depth: .75, err: .0002, taper: 0 }, { name: 'Bored hole, Ø1.0000 nominal', d: 1, depth: 1, err: -.0003, taper: .0004 }, { name: 'Bearing bore, Ø1.5000 nominal', d: 1.5, depth: .6, err: .0004, taper: .0002 }];
  S.holes = BUILT.slice();
  const ringD = () => HEADS[S.head] + .125;                      // the setting ring is marked at the middle of the head's range
  const Eeff = () => S.E0 - S.nut;                                // how much the scale reads high until it is set
  const holeAt = () => { const h = S.holes[S.hole] || BUILT[0]; return h.d + h.err + h.taper * (S.depth * h.depth); };
  const dTrue = () => S.mode === 'ring' ? ringD() : holeAt();
  const dEff = () => dTrue() / Math.cos(S.tilt * D2R);            // tilted: the three contacts meet the wall sooner, so it reads long
  const R = () => HEADS[S.head] + S.t + Eeff();                   // what the scale reads: the true spread plus the setting error (zero once it is set)
  const contactD = () => HEADS[S.head] + S.t;                      // how wide the contacts really are
  const tMax = () => dEff() - HEADS[S.head];                        // the farthest the thimble can turn while in the bore (the contacts touch)

  /* ---------- the reading, split the way a person reads it ---------- */
  function split(){ const T = Math.max(0, Math.round((S.t + Eeff()) / MIN_STEP)), n = Math.floor(T / 250), rem = T - n * 250; return { n, k: Math.floor(rem / 10), j: rem % 10, T }; }

  /* ---------- status ---------- */
  function status(){
    if (!S.inBore) return ['Free in the air', ''];
    const gap = dEff() - contactD();
    if (dEff() < HEADS[S.head] - 1e-9) return ['Bore is too small for this head', 'warn'];
    if (dEff() > HEADS[S.head] + SPAN + 1e-9) return ['Bore is too big for this head', 'warn'];
    if (gap > .00005) return ['Loose: the head rattles. Turn the thimble up', 'warn'];
    return ['Snug: the ratchet clicks. Read it now', 'ok'];
  }

  /* ---------- drawing ---------- */
  const cv = $('bc'), cx = cv.getContext('2d'); let W = 900, H = 500;
  function rr(x, y, w, h, r){ cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, r) : cx.rect(x, y, w, h); }
  function draw(){
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, W, H);
    const k = W / 900, sp = split();
    // ---- the micrometer, side view (top half)
    const yA = H * .27, sx0 = 70 * k, sL = W - 330 * k, tx = sx0 + sL * (S.t / SPAN);   // sleeve left end, length, thimble edge
    cx.fillStyle = '#1a2030'; rr(20 * k, yA - 56 * k, 60 * k, 112 * k, 10 * k); cx.fill();          // the head body (left)
    cx.fillStyle = '#242c40'; rr(sx0, yA - 44 * k, sL + 120 * k, 88 * k, 6 * k); cx.fill();           // the sleeve
    cx.strokeStyle = '#3a4560'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(sx0, yA); cx.lineTo(sx0 + sL + 120 * k, yA); cx.stroke();   // the axial line
    cx.fillStyle = '#c9d2e6'; cx.strokeStyle = '#c9d2e6'; cx.font = (11 * k) + 'px Inter,sans-serif'; cx.textAlign = 'center';
    for (let i = 0; i <= 10; i++){ const x = sx0 + sL * (i * .025 / SPAN), l = i % 4 === 0 ? 20 : 12; cx.beginPath(); cx.moveTo(x, yA); cx.lineTo(x, yA - l * k); cx.stroke(); if (i % 4 === 0) cx.fillText(String(i / 4 * .1).replace('0.', '.') || '0', x, yA - 26 * k); }
    // the vernier on the sleeve (below the line): 10 lines spanning 9 thimble marks
    const spd = 18 * k, T = sp.T, v = (T % 250) / 10, fl = Math.floor(v), f = v - fl;   // thimble position in marks
    cx.strokeStyle = '#8fd1a9'; cx.fillStyle = '#8fd1a9';
    for (let j = 0; j <= 10; j++){ const y = yA + j * .9 * spd * .8 + 6 * k; cx.beginPath(); cx.moveTo(sx0 + 4 * k, y); cx.lineTo(sx0 + 22 * k, y); cx.stroke(); if (j % 5 === 0) cx.fillText(String(j), sx0 + 36 * k, y + 3 * k); }
    // the thimble: a drum whose edge is at tx; its marks run around it (the mark at the axial line is the reading)
    cx.save(); cx.beginPath(); cx.rect(tx, yA - 70 * k, 220 * k, 140 * k); cx.clip();
    const g = cx.createLinearGradient(0, yA - 70 * k, 0, yA + 70 * k); g.addColorStop(0, '#5a6785'); g.addColorStop(.5, '#aab4cc'); g.addColorStop(1, '#4b5772'); cx.fillStyle = g; rr(tx, yA - 70 * k, 220 * k, 140 * k, 12 * k); cx.fill();
    cx.strokeStyle = '#161b27'; cx.fillStyle = '#161b27'; cx.font = (11 * k) + 'px Inter,sans-serif'; cx.textAlign = 'left';
    for (let m = -4; m <= 5; m++){ const mark = (((fl + m) % 25) + 25) % 25, y = yA + (m - f) * spd; if (y < yA - 62 * k || y > yA + 62 * k) continue; cx.lineWidth = m === 0 && f < .02 ? 2 : 1; cx.beginPath(); cx.moveTo(tx, y); cx.lineTo(tx + (mark % 5 === 0 ? 34 : 22) * k, y); cx.stroke(); if (mark % 5 === 0) cx.fillText(String(mark), tx + 40 * k, y + 4 * k); }
    cx.restore();
    cx.strokeStyle = '#e6c200'; cx.lineWidth = 2 * k; cx.beginPath(); cx.moveTo(tx - 10 * k, yA); cx.lineTo(tx + 6 * k, yA); cx.stroke();
    // the ratchet knob
    cx.fillStyle = '#2b3347'; rr(tx + 226 * k, yA - 34 * k, 40 * k, 68 * k, 8 * k); cx.fill();
    cx.fillStyle = '#8b95a8'; cx.font = (11 * k) + 'px Inter,sans-serif'; cx.textAlign = 'left'; cx.textAlign = 'right'; cx.fillText('sleeve · thimble · vernier', sx0 + sL + 120 * k, yA + 62 * k);
    // ---- the head, end view (bottom half): the bore, and the three contacts
    const cx0 = W * .5, cy0 = H * .72, pxIn = Math.min(W, H) * .30 / 1.0 * (1.0 / Math.max(1, HEADS[S.head] + SPAN) ) * 1.9;
    const bore = S.inBore || S.mode === 'ring' ? dTrue() : null, cd = contactD();
    cx.lineWidth = 3 * k;
    if (bore){ cx.strokeStyle = S.mode === 'ring' ? '#e6c200' : '#c9d2e6'; cx.fillStyle = '#0d1119'; cx.beginPath(); cx.arc(cx0, cy0, bore / 2 * pxIn + 14 * k, 0, 7); cx.arc(cx0, cy0, bore / 2 * pxIn, 0, 7, true); cx.fill('evenodd'); cx.beginPath(); cx.arc(cx0, cy0, bore / 2 * pxIn, 0, 7); cx.stroke(); }
    else { cx.strokeStyle = '#2a3348'; cx.setLineDash([6, 6]); cx.beginPath(); cx.arc(cx0, cy0, dTrue() / 2 * pxIn, 0, 7); cx.stroke(); cx.setLineDash([]); }
    for (let i = 0; i < 3; i++){ const a = (90 + i * 120) * D2R, r = cd / 2 * pxIn, x = cx0 + Math.cos(a) * r, y = cy0 - Math.sin(a) * r; cx.fillStyle = '#e6edf8'; cx.save(); cx.translate(x, y); cx.rotate(-a + Math.PI / 2); rr(-9 * k, -7 * k, 18 * k, 14 * k, 3 * k); cx.fill(); cx.restore(); cx.strokeStyle = 'rgba(200,215,240,.25)'; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(cx0, cy0); cx.lineTo(x, y); cx.stroke(); }
    cx.fillStyle = '#8b95a8'; cx.textAlign = 'center'; cx.font = (12 * k) + 'px Inter,sans-serif';
    cx.fillText(S.mode === 'ring' ? 'Setting ring · marked ' + f4(ringD()) + ' in' : S.inBore ? 'Looking down the bore' : 'The three contacts (end view)', cx0, H - 10 * k);
    if (S.reveal) { cx.fillStyle = '#c8ff3d'; cx.fillText('Actual: ' + f4(S.mode === 'ring' ? ringD() : holeAt()) + ' in', cx0, cy0 - (Math.max(bore || cd, cd) / 2 * pxIn) - 24 * k); }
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
    $('hint').textContent = s[1] === 'ok' ? 'Snug. Read the sleeve, thimble and vernier, and add the head size.' : 'Spread the contacts until they touch the bore, then read the scales.';
    $('revBtn').classList.toggle('on', S.reveal);
  }
  let q = 0; const render = () => { ui(); if (q) return; q = requestAnimationFrame(() => { q = 0; draw(); }); };   // (the readouts and buttons update at once; only the picture waits for a frame)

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
  // CAM holes: {x,y,d,depth} (units 'in' or 'mm'); each gets a small deterministic as-machined error so there is something real to measure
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
  window.__bore = { S, HEADS, tMax, dEff, Eeff, split, R, setT, status };

  function size(){ const dpr = Math.min(2, window.devicePixelRatio || 1), w = $('stage').clientWidth, h = $('stage').clientHeight; if (!w || !h) return; W = Math.round(w * dpr); H = Math.round(h * dpr); cv.width = W; cv.height = H; render(); }
  new ResizeObserver(size).observe($('stage')); window.addEventListener('resize', size);
  fillLists(); size();
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
