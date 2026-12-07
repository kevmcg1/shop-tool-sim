/* Examine, for the Microhite, the CMM and the profilometer: the bars close in, every part of the instrument is named with a leader line, and a card
   explains the part you pick while the camera goes to it. The tool sets window.__exam = { T, camera, controls, el, parts: [{ n, t, at(), d }],
   home(): { pos, at }, stop() }. Labels stand in two columns at the sides, spaced apart, so they never sit on each other or on the bars. */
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
  const bot = el('div', 'xm-bot', '<button type="button" class="xm-b xm-step" id="xPrev" aria-label="Previous part">' + chev('M15 5l-7 7 7 7') + '</button><div class="xm-card" aria-live="polite"><b id="xName"></b><p id="xText"></p><small id="xHint"></small></div>' +
    '<button type="button" class="xm-b xm-step" id="xNext" aria-label="Next part">' + chev('M9 5l7 7-7 7') + '</button>');
  view.append(layer, top, bot);

  const items = X.parts.map((p, i) => {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'), dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', '4'); svg.append(path, dot);
    const tag = el('button', 'xm-tag', '<i>' + (i + 1) + '</i><span>' + p.n + '</span>'); tag.type = 'button'; tag.onclick = () => pick(i); layer.appendChild(tag);
    return { p, path, dot, tag };
  });

  let on = false, sel = -1, labels = true, saved = null, tw = null, raf = 0;
  function fly(pos, at, ms) {
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = new T.Vector3(...pos), a1 = new T.Vector3(...at), t0 = performance.now(), my = {}; tw = my; if (X.stop) X.stop();
    (function step() { if (tw !== my) return; const q = Math.min(1, (my.a = (my.a || 0) + Math.min(performance.now() - (my.l || t0), 34), my.l = performance.now(), my.a) / (ms || 800)), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  function overview() { const h = X.home(); const k = camera.aspect < 1.1 ? 1.45 : 1; const a = new T.Vector3(...h.at), p = new T.Vector3(...h.pos).sub(a).multiplyScalar(k).add(a); fly([p.x, p.y, p.z], h.at); }
  function card() {
    const p = sel < 0 ? null : X.parts[sel];
    $('xName').textContent = p ? (sel + 1) + ' of ' + X.parts.length + ' · ' + p.n : 'Pick any part';
    $('xText').textContent = p ? p.t : 'Click a name, or use the arrows to go through all ' + X.parts.length + ' parts in turn.';
    $('xHint').textContent = 'Drag to rotate · right-drag to pan · scroll to zoom · ← → steps · Esc leaves';
    items.forEach((it, i) => { const s = i === sel; it.tag.classList.toggle('on', s); it.path.classList.toggle('on', s); it.dot.classList.toggle('on', s); });
  }
  function pick(i) {
    sel = (i + X.parts.length) % X.parts.length; spin(false); card();
    const p = X.parts[sel], a = p.at(), dir = camera.position.clone().sub(controls.target).normalize();
    dir.y = Math.max(.18, Math.min(.6, dir.y)); if (p.dir) dir.set(...p.dir); dir.normalize();
    const d = (p.d || 8) * (camera.aspect < 1.1 ? 1.4 : 1), pos = a.clone().addScaledVector(dir, d);
    fly([pos.x, pos.y, pos.z], [a.x, a.y, a.z]);
  }
  function spin(v) { controls.autoRotate = v; controls.autoRotateSpeed = 1.1; $('spinBtn').setAttribute('aria-pressed', String(v)); }
  function showLabels(v) { labels = v; layer.classList.toggle('off', !v); $('labelsBtn').setAttribute('aria-pressed', String(v)); }

  // the labels: split into a left and a right column by where their points are, in height order, pushed apart
  function layout() {
    if (!on) return; raf = requestAnimationFrame(layout);
    const vr = view.getBoundingClientRect(), cr = X.el.getBoundingClientRect(), W = vr.width, H = vr.height, ox = cr.left - vr.left, oy = cr.top - vr.top;
    const y0 = top.offsetHeight + 8, y1 = H - bot.offsetHeight - 8, narrow = W < 760;
    layer.classList.toggle('narrow', narrow); camera.updateMatrixWorld();
    const seen = [];
    items.forEach((it, i) => {
      const v = it.p.at().project(camera), x = ox + (v.x + 1) / 2 * cr.width, y = oy + (1 - v.y) / 2 * cr.height, vis = labels && v.z < 1 && x > 4 && x < W - 4 && y > y0 && y < y1;
      it.tag.style.display = it.path.style.display = it.dot.style.display = vis ? '' : 'none';
      if (vis) seen.push({ it, i, x, y });
    });
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    const lh = narrow ? 30 : 34, room = Math.max(1, Math.floor((y1 - y0) / lh));
    seen.sort((a, b) => a.x - b.x);
    let nl = seen.filter(s => s.x < W / 2).length; nl = Math.max(Math.min(nl, room), seen.length - room);
    [seen.slice(0, nl), seen.slice(nl)].forEach((col, side) => {
      col.sort((a, b) => a.y - b.y);
      col.forEach((s, k) => { s.ly = Math.max(s.y - lh / 2, k ? col[k - 1].ly + lh : y0); });
      for (let k = col.length - 1, lim = y1 - lh; k >= 0; k--, lim -= lh) col[k].ly = Math.max(y0, Math.min(col[k].ly, lim));
      col.forEach(s => {
        const t = s.it.tag, w = t.offsetWidth || 150, lx = side ? W - 10 - w : 10, ex = side ? lx : lx + w, mx = side ? ex - 18 : ex + 18, cy = s.ly + (t.offsetHeight || 28) / 2;
        t.style.transform = 'translate(' + lx.toFixed(1) + 'px,' + s.ly.toFixed(1) + 'px)';
        s.it.path.setAttribute('d', 'M' + ex.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + mx.toFixed(1) + ' ' + cy.toFixed(1) + 'L' + s.x.toFixed(1) + ' ' + s.y.toFixed(1));
        s.it.dot.setAttribute('cx', s.x.toFixed(1)); s.it.dot.setAttribute('cy', s.y.toFixed(1));
      });
    });
  }

  function set(v) {
    if (v === on) return; on = v;
    if (v) {
      const p = $('practiceBtn'); if (p && p.getAttribute('aria-pressed') === 'true') p.click();
      saved = { pos: camera.position.toArray(), at: controls.target.toArray(), polar: controls.maxPolarAngle };
      document.body.classList.add('exam'); sel = -1; showLabels(true); card(); window.dispatchEvent(new Event('resize'));
      setTimeout(() => { if (on) overview(); }, 60); raf = requestAnimationFrame(layout);
    } else {
      cancelAnimationFrame(raf); spin(false); document.body.classList.remove('exam'); window.dispatchEvent(new Event('resize'));
      fly(saved.pos, saved.at, 700);
    }
  }
  btn.onclick = () => set(true); $('exitExam').onclick = () => set(false); $('spinBtn').onclick = () => spin(!controls.autoRotate); $('labelsBtn').onclick = () => showLabels(!labels);
  $('xPrev').onclick = () => pick(sel < 0 ? X.parts.length - 1 : sel - 1); $('xNext').onclick = () => pick(sel + 1);
  controls.addEventListener('start', () => { tw = null; });
  document.addEventListener('keydown', e => {
    if (!on) return; const k = e.key;
    if (k === 'Escape') set(false); else if (k === 'ArrowRight') pick(sel + 1); else if (k === 'ArrowLeft') $('xPrev').click(); else return;
    e.preventDefault(); e.stopPropagation();
  }, true);
  window.__examine = { set, pick, get on() { return on; }, items };
})();
