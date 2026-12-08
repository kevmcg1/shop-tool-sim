/* Examine: the bars close in, every part of the instrument is named with a leader line, and a card
   explains the part you pick while the camera goes to it. The tool sets window.__exam = { T, camera, controls, el, parts: [{ n, t, at(), d }],
   home(): { pos, at }, stop() }. Same look as the caliper, micrometer and height gage: a label card (name + one short line) beside every part with a leader line and a white dot, placed so cards never sit on each other, on the dots or on the bars. */
(function () {
  'use strict';
  const X = window.__exam, view = document.getElementById('view'); if (!X || !view) return;
  const T = X.T, camera = X.camera, controls = X.controls, $ = id => document.getElementById(id);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  const chev = d => '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';

  // the button sits beside Practice under the logo
  const btn = el('button', 'wide xm-btn', '<i class="fa-solid fa-binoculars"></i><span>Examine</span>'); btn.id = 'examBtn'; btn.type = 'button';
  btn.title = 'Examine\nNames every part of the instrument and shows what it does.';
  const pb = $('practiceBtn');
  if (pb) { const row = el('div', 'xm-row'); pb.parentNode.insertBefore(row, pb); row.append(pb, btn); }
  else { const s = el('section', 'sec'); s.appendChild(btn); const hd = document.querySelector('#panel header.logo'); if (hd) hd.insertAdjacentElement('afterend', s); }

  const layer = el('div', 'xm-layer'); layer.id = 'xlayer';
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); layer.appendChild(svg);
  const top = el('div', 'xm-top', '<span class="ct">Examination</span><div class="cc"><button type="button" class="xm-b" id="spinBtn" aria-pressed="false"><i class="fa-solid fa-rotate"></i><span>Auto-rotate</span></button>' +
    '<button type="button" class="xm-b" id="labelsBtn" aria-pressed="true"><i class="fa-solid fa-tags"></i><span>Labels</span></button><button type="button" class="xm-b" id="exitExam"><i class="fa-solid fa-xmark"></i><span>Exit</span></button></div>');
  const bot = el('div', 'xm-bot', '<span class="xm-hint" id="xHint">Left-drag to rotate · right-drag to pan · scroll to zoom · Esc to exit</span>');
  view.append(layer, top, bot);
  // (a page may have a button of its own with the same id, the indicator's Spin it: Examine always uses its own buttons in the panel above the view, unless the page's one is already an Examine-style button)
  const xb = id => { const a = document.getElementById(id); return a && (a.classList.contains('xm-b') || a.classList.contains('pbtn')) ? a : (top.querySelector('#' + id) || a); };

  // one short line per part for its label card (the long text stays with the part for anything that wants it)
  const SUB = {
    'Digital display': 'Shows the reading in inches or mm', 'Three keys': 'HOLD, ZERO/ABS and PRESET', 'Battery lid and port': 'Coin battery and data port', 'Sleeve': 'Fixed barrel the thimble turns on',
    'Thimble': 'Turn it to spread the contacts', 'Ratchet': 'Clicks at a set, light force', 'Head: three contacts and cone': 'Three contacts center it in the bore', 'Setting ring': 'Master ring of a known size', 'Part bore': 'The hole being measured',
    'Dial face': 'Each mark is one ten-thousandth', 'Needle': 'Shows how far the plunger moved', 'Revolution counter': 'Counts full needle turns', 'Zero mark': 'Turn the bezel to put it under the needle', 'Bezel': 'Turn it to zero the dial',
    'Bezel clamp screw': 'Locks the bezel zero', 'Plunger and tip': 'Slides in and out; the ball touches the work', 'Fine knob': 'Creeps the indicator in tiny steps', 'Indicator clamp knob': 'Grips the indicator on the arm', 'Post clamp knob': 'Locks the arm on the post',
    'Magnetic base knob': 'ON holds the stand, OFF frees it', 'Work being measured': 'Slide this under the tip'
  };
  const subOf = p => { if (p.s) return p.s; if (SUB[p.n]) return SUB[p.n]; const t = String(p.t || '').split(/(?<=[.!?])\s/)[0]; return t.length > 46 ? t.slice(0, 44).trim() + '…' : t; };

  const items = X.parts.map(p => {
    const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line'), dot = el('span', 'xdot'), box = el('div', 'xl', '<b></b><small></small>');
    box.querySelector('b').textContent = p.n; box.querySelector('small').textContent = subOf(p); svg.appendChild(ln); layer.append(dot, box);
    return { p, ln, dot, box, bw: 0, bh: 0 };
  });

  let on = false, labels = true, saved = null, tw = null, raf = 0;
  function fly(pos, at, ms) {
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(...pos), a1 = new T.Vector3(...at), t0 = performance.now(), my = {}; tw = my; if (X.stop) X.stop();
    (function step() { if (tw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / (ms || 800)), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  function overview() { const h = X.home(); const k = camera.aspect < 1.1 ? 1.45 : .86; const a = new T.Vector3(...h.at), p = new T.Vector3(...h.pos).sub(a).multiplyScalar(k).add(a); fly([p.x, p.y, p.z], h.at); }
  function spin(v) { controls.autoRotate = v; controls.autoRotateSpeed = 1.1; xb('spinBtn').setAttribute('aria-pressed', String(v)); }
  function showLabels(v) { labels = v; layer.classList.toggle('off', !v); xb('labelsBtn').setAttribute('aria-pressed', String(v)); }

  // the labels: each card goes beside its dot, away from the middle of the picture; if that spot is taken (by another card, or by any dot) it moves to the nearest free one
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function layout() {
    if (!on) return; raf = requestAnimationFrame(layout);
    const vr = view.getBoundingClientRect(), cr = X.el.getBoundingClientRect(), W = vr.width, H = vr.height, ox = cr.left - vr.left, oy = cr.top - vr.top;
    const y0 = top.offsetHeight + 6, y1 = H - bot.offsetHeight - 6, m = 8, g = 5; camera.updateMatrixWorld();
    const pts = items.map(it => { const v = it.p.at().project(camera); return { it, x: ox + (v.x + 1) / 2 * cr.width, y: oy + (1 - v.y) / 2 * cr.height, vis: labels && v.z < 1 }; });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const vis = pts.filter(q => q.vis && q.x > 4 && q.x < W - 4 && q.y > y0 - 4 && q.y < y1 + 4);
    pts.forEach(q => { const h = !vis.includes(q); q.it.box.style.display = q.it.dot.style.display = q.it.ln.style.display = h ? 'none' : ''; });
    const cx = vis.reduce((a, q) => a + q.x, 0) / Math.max(1, vis.length), cy = vis.reduce((a, q) => a + q.y, 0) / Math.max(1, vis.length), placed = vis.map(q => ({ x: q.x - 9, y: q.y - 9, w: 18, h: 18, own: q }));
    vis.forEach((q, k) => {
      const it = q.it; if (!it.bw) { it.bw = it.box.offsetWidth; it.bh = it.box.offsetHeight; } const bw = it.bw, bh = it.bh;
      let dx = q.x - cx, dy = q.y - cy, L = Math.hypot(dx, dy); if (L < 30) { dx = k % 2 ? 1 : -1; dy = -.6; L = Math.hypot(dx, dy); } dx /= L; dy /= L;
      const off = 96, tx = q.x + dx * off, ty = q.y + dy * off, ax = dx < -.35 ? -1 : dx > .35 ? 0 : -.5, ay = dy < -.35 ? -1 : dy > .35 ? 0 : -.5;
      const hiX = Math.max(m, W - bw - m), hiY = Math.max(y0, y1 - bh);
      let bx = clamp(tx + ax * bw, m, hiX), by = clamp(ty + ay * bh, y0, hiY);
      const cover = (x, y) => placed.reduce((s, r) => r.own === q ? s : s + Math.max(0, Math.min(x + bw + g, r.x + r.w) - Math.max(x - g, r.x)) * Math.max(0, Math.min(y + bh + g, r.y + r.h) - Math.max(y - g, r.y)), 0);
      // (a card also never sits on its own dot)
      const own = (x, y) => (q.x > x - 6 && q.x < x + bw + 6 && q.y > y - 6 && q.y < y + bh + 6) ? 1e6 : 0;
      if (cover(bx, by) > 0 || own(bx, by)) {
        const xs = [bx], ys = [by];
        for (let i = 1; i <= 16; i++) ys.push(by + i * (bh + g) / 2, by - i * (bh + g) / 2);
        for (const r of placed) { xs.push(r.x - bw - g, r.x + r.w + g); }
        xs.push(q.x + 14, q.x - bw - 14);
        let best = null;
        for (const x0 of xs) for (const y of ys) { const x = clamp(x0, m, hiX), yy = clamp(y, y0, hiY), c = (cover(x, yy) + own(x, yy)) * 1e3 + Math.hypot(x - bx, yy - by); if (!best || c < best.c) best = { x, y: yy, c }; }
        bx = best.x; by = best.y;
      }
      placed.push({ x: bx, y: by, w: bw, h: bh, own: null });
      it.dot.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px)'; it.box.style.transform = 'translate(' + bx.toFixed(1) + 'px,' + by.toFixed(1) + 'px)';
      it.ln.setAttribute('x1', q.x.toFixed(1)); it.ln.setAttribute('y1', q.y.toFixed(1)); it.ln.setAttribute('x2', clamp(q.x, bx, bx + bw).toFixed(1)); it.ln.setAttribute('y2', clamp(q.y, by, by + bh).toFixed(1));
    });
  }

  function set(v) {
    if (v === on) return; on = v;
    if (v) {
      const pr = $("practiceBtn"); if (pr && pr.getAttribute("aria-pressed") === "true") pr.click();
      saved = { pos: camera.position.toArray(), at: controls.target.toArray(), polar: controls.maxPolarAngle };
      document.body.classList.add('exam'); showLabels(true); window.dispatchEvent(new Event('resize'));
      items.forEach(it => { it.bw = 0; });
      setTimeout(() => { if (on) overview(); }, 60); raf = requestAnimationFrame(layout);
    } else {
      cancelAnimationFrame(raf); spin(false); document.body.classList.remove('exam'); window.dispatchEvent(new Event('resize'));
      fly(saved.pos, saved.at, 700);
    }
  }
  btn.onclick = () => set(true); xb('exitExam').onclick = () => set(false); xb('spinBtn').onclick = () => spin(!controls.autoRotate); xb('labelsBtn').onclick = () => showLabels(!labels);
  controls.addEventListener('start', () => { tw = null; if (controls.autoRotate) spin(false); });
  document.addEventListener('keydown', e => {
    if (!on || e.key !== 'Escape') return; set(false); e.preventDefault(); e.stopPropagation();
  }, true);
  window.__examine = { set, get on() { return on; }, items };
})();
