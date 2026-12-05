/* Practice for the comparator, the tri-mic and the dial indicator. A Practice button under the logo picks a random part, hides the answer cards and asks
   for one number; Check says how close it was and why. Truths are in inches; the box is read in whatever unit the tool shows (S.mm). */
(function () {
  const $ = id => document.getElementById(id);
  const C = window.__cmp, B = window.__bore, I = window.__ind;
  const tool = C ? 'cmp' : B ? 'bore' : I ? 'ind' : null; if (!tool) return;
  const S = (C || B || I).S;
  const pick = (arr, not) => { const a = arr.filter(x => x !== not); return a[Math.floor(Math.random() * a.length)]; };
  const fire = (el, ev) => el.dispatchEvent(new Event(ev, { bubbles: true }));
  const bb = pts => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; pts.forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); return { w: b - a, h: d - c }; };
  let cur = null, on = false;

  const CFG = {
    cmp: {
      hide: '', leave: () => {},
      next() {
        const keys = [...$('partSel').options].map(o => o.value).filter(k => k !== 'cam' || false);
        for (let tries = 0; tries < 30; tries++) {
          const k = pick(keys, S.key), p = C.PARTS[k]; if (!p || !p.faces || !p.faces[0] || !p.faces[0].pts) continue;
          const all = []; p.faces.forEach(f => f.pts.forEach(q => all.push(q))); const box = bb(all);
          const rounds = (p.holes || []).map(h => ({ b: bb(h.pts), n: h.pts.length })).filter(h => h.n >= 24 && Math.abs(h.b.w - h.b.h) < .003 * Math.max(h.b.w, h.b.h)).sort((a, b) => b.b.w - a.b.w);
          const kinds = [{ t: 'w', v: box.w }, { t: 'h', v: box.h }]; if (rounds.length) kinds.push({ t: 'd', v: rounds[0].b.w });
          const kd = pick(kinds); $('partSel').value = k; fire($('partSel'), 'change');
          const q = kd.t === 'w' ? 'How wide is the <b>' + p.name + '</b>, left to right? Put the crosshair on the left edge, press <b>0</b> by X, go to the right edge and read X.'
            : kd.t === 'h' ? 'How tall is the <b>' + p.name + '</b> on the screen, from its bottom edge to its top edge? Zero Z on one edge and read it on the other.'
            : 'What is the diameter of the biggest round hole in the <b>' + p.name + '</b>? Take 3 points round its edge (Pt) or measure across it, edge to edge.';
          return { q, truth: kd.v, tol: .002 + .001 * kd.v, why: kd.t === 'd' ? 'A hole’s diameter is measured across its center: the 3-point circle does that for you, or set the crosshair on one side, zero, and read the far side at its widest.' : 'Make sure the crosshair lines lie flat on the edge, in focus, with no wedge of light between them. Zero on one edge, read on the other.' };
        }
        return { q: 'Measure the part.', truth: 1, tol: .01, why: '' };
      }
    },
    bore: {
      hide: '',
      leave: () => {},
      next() {
        const mb = document.querySelector('#modeSeg [data-m="hole"]'); if (S.mode !== 'hole' && mb) mb.click();
        const ra = document.querySelector('#rdSeg [data-r="a"]'); if (S.digital && ra) ra.click();
        const n = Math.max(1, S.holes.length), i = n > 1 ? pick([...Array(n).keys()], S.hole) : 0;
        $('holeSel').value = i; fire($('holeSel'), 'change');
        return { q: 'Measure the bore in the part: pick a head that fits, put the micrometer in square, ratchet to snug, and read the scales. Then type the bore’s diameter.', tol: .0006,
          truth: () => { const h = S.holes[S.hole]; return h.d + h.err + h.taper * (S.depth * h.depth); },
          why: 'The head must be square to the bore (a cocked head reads long) and the ratchet must click, not be forced. If the tri-mic is not zeroed on the setting ring first, every reading is off by the same amount.' };
      }
    },
    ind: {
      hide: '', leave: () => {},
      next() {
        const n = $('workSel').options.length, i = pick([...Array(n).keys()], S.work);
        $('workSel').value = i; fire($('workSel'), 'change'); if (I.reset) I.reset();
        const tv = I.trueSwing();
        return { q: 'Find the <b>total swing</b> of the work: the highest reading minus the lowest. Bring the indicator down, zero the bezel, sweep or spin it, and type the swing.', truth: tv, tol: Math.max(3 * S.grad, .04 * tv),
          why: 'Swing is the highest reading minus the lowest, not the last reading. Watch the needle all the way round or along (Runout mode colors the marks it reached).' };
      }
    }
  }[tool];

  const sec = document.createElement('section'); sec.className = 'sec pr3-sec';
  sec.innerHTML = '<button class="wide pr3-btn" id="practiceBtn" type="button" aria-pressed="false" title="Practice&#10;Hides the answers, picks a random part and asks for one number."><i class="fa-solid fa-graduation-cap"></i><span>Practice</span></button>';
  const hd = document.querySelector('#panel header.logo'); if (hd) hd.insertAdjacentElement('afterend', sec); else $('panel').prepend(sec);
  const card = document.createElement('div'); card.className = 'pr3'; card.id = 'prCard';
  card.innerHTML = '<div class="pr3-q" id="prQ"></div><div class="pr3-row"><input id="guess" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Your answer"><button id="checkBtn" class="primary" type="button">Check</button><button id="nextBtn" type="button">Next</button></div><div class="pr3-fb" id="pfb"></div>';
  sec.appendChild(card);
  const fb = (h, c) => { $('pfb').className = 'pr3-fb ' + (c || ''); $('pfb').innerHTML = h; };
  const unit = () => S.mm ? 'millimeters' : 'inches', fmt = x => S.mm ? (x * 25.4).toFixed(3) + ' mm' : x.toFixed(4) + ' in';
  function round() {
    cur = CFG.next(); $('prQ').innerHTML = cur.q + ' <span class="pr3-u">Answer in ' + unit() + '.</span>';
    $('guess').value = ''; $('guess').placeholder = S.mm ? '0.000' : '0.0000'; fb('');
  }
  function set(v) {
    if (v === on) return; on = v;
    document.body.classList.toggle('practice', on); $('practiceBtn').setAttribute('aria-pressed', String(on));
    if (on) { const rv = $('revBtn'); if (rv && rv.getAttribute('aria-pressed') === 'true') rv.click(); round(); setTimeout(() => $('guess').focus({ preventScroll: true }), 300); }
    else { CFG.leave(); }
  }
  function check() {
    const raw = parseFloat(String($('guess').value).replace(/[^0-9.]/g, '')); if (isNaN(raw) || raw <= 0) { fb('Type your reading first.', 'warn'); return; }
    const v = S.mm ? raw / 25.4 : raw, tv = typeof cur.truth === 'function' ? cur.truth() : cur.truth, err = v - tv, ae = Math.abs(err);
    const diff = (err >= 0 ? '+' : '−') + (S.mm ? (ae * 25.4).toFixed(3) + ' mm' : ae.toFixed(4) + ' in');
    let m, c; if (ae <= cur.tol * .5) { m = 'Spot on.'; c = 'ok'; } else if (ae <= cur.tol) { m = 'Good. That is within what you can read by eye.'; c = 'ok'; } else { m = err > 0 ? 'A little long.' : 'A little short.'; c = 'bad'; }
    fb('<b>' + m + '</b> The true size is ' + fmt(tv) + '. You typed ' + fmt(v) + ' (' + diff + ').' + (c === 'bad' ? ' ' + cur.why : ''), c);
  }
  $('practiceBtn').onclick = () => set(!on); $('checkBtn').onclick = check; $('nextBtn').onclick = round;
  $('guess').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } e.stopPropagation(); });
  window.__inPractice = () => on;
})();
