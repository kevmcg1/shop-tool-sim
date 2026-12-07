/* Practice for the comparator, the tri mic and the dial indicator. A Practice button under the logo picks a random part, hides the answer cards and asks
   for one number; Check says how close it was and why. Truths are in inches; the box is read in whatever unit the tool shows (S.mm). */
(function () {
  const $ = id => document.getElementById(id);
  const C = window.__cmp, B = window.__bore, I = window.__ind, M = window.__cmm, PF = window.__prof, MHX = window.__mh;
  const tool = C ? 'cmp' : B ? 'bore' : I ? 'ind' : PF ? 'prof' : M ? 'cmm' : MHX ? 'mh' : null; if (!tool) return;
  const S = (C || B || I || M || PF || MHX).S;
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
          return { q, kd: kd.t, name: p.name, truth: kd.v, tol: .002 + .001 * kd.v, why: kd.t === 'd' ? 'A hole’s diameter is measured across its center: the 3-point circle does that for you, or set the crosshair on one side, zero, and read the far side at its widest.' : 'Make sure the crosshair lines lie flat on the edge, in focus, with no wedge of light between them. Zero on one edge, read on the other.' };
        }
        return { q: 'Measure the part.', truth: 1, tol: .01, why: '' };
      }
    },
    bore: {
      hide: '',
      leave: () => {},
      next() {
        const mb = document.querySelector('#modeSeg [data-m="hole"]'); if (S.mode !== 'hole' && mb) mb.click();
        /* the tri mic is digital only for now */
        const n = Math.max(1, S.holes.length), i = n > 1 ? pick([...Array(n).keys()], S.hole) : 0;
        $('holeSel').value = i; fire($('holeSel'), 'change');
        return { q: 'Measure the bore in the part: pick a head that fits, put the micrometer in square, ratchet to snug, and read the number on the display. Then type the bore’s diameter.', tol: .0006,
          truth: () => { const h = S.holes[S.hole]; return h.d + h.err + h.taper * (S.depth * h.depth); },
          why: 'The head must be square to the bore (a cocked head reads long) and the ratchet must click, not be forced. If the tri mic is not zeroed on the setting ring first, every reading is off by the same amount.' };
      }
    },
    ind: {
      hide: '', leave: () => {},
      next() {
        const n = $('workSel').options.length, i = pick([...Array(n).keys()], S.work);
        $('workSel').value = i; fire($('workSel'), 'change'); if (I.reset) I.reset();
        const tv = I.trueSwing();
        return { q: 'What is the <b>total swing</b> of the work: the highest reading minus the lowest? Type what you found.', truth: () => I.trueSwing(), tol: Math.max(3 * S.grad, .04 * tv),   // (judged on what the work shows when you answer: each sweep adds its own small variation, which a person reads on the dial too)
         
          why: 'Swing is the highest reading minus the lowest, not the last reading. Watch the needle all the way round or along (Runout mode colors the marks it reached).' };
      }
    }
    ,
    prof: {
      hide: '', leave: () => {},
      next() {
        PF.setCut(800); PF.setTip(2); PF.setLay('across'); PF.setSurf(pick([0, 1, 2, 3, 4], S.surf));
        const kind = Math.random() < .65 ? 'Ra' : 'Rz', um = PF.unitName(), word = S.mm ? 'micrometers' : 'microinches';
        return { kind, unit: word, user: raw => S.mm ? raw : raw / 39.3700787, fmt: x => PF.fmt(x) + ' ' + um,
          q: 'Trace the surface and find its <b>' + kind + '</b>. The numbers are hidden: read the graph (grid lines are in ' + um + '). ' + (kind === 'Ra' ? 'Ra is the average height of the marks from the middle line.' : 'Rz is the typical height from peak to valley.'),
          truth: () => PF.measure()[kind], tol: kind === 'Ra' ? Math.max(.03, .25 * PF.measure().Ra) : .2 * PF.measure().Rz,
          why: kind === 'Ra' ? 'Ra is an average, so it is much smaller than the tallest peaks. Look at how far the line usually strays from the middle, not at the biggest spikes.' : 'Rz is the peak-to-valley height, measured in each of five equal lengths and averaged. Look at the top and bottom of a typical stretch.' };
      }
    }
    ,
    // <<CMMPRACTICE
    cmm: {
      hide: '', leave: () => { M.resetParts(); },
      next() {
        M.vary(); const G = M.G, kind = pick(['bore', 'bore', 'boss', 'dist']), hint = ' Touch the metal at 3 or more points spaced round it, at one depth (or press <b>Auto measure bore</b>), then press <b>Circle</b>.';
        if (kind === 'dist') return { tol: .0006, truth: () => Math.hypot(G.holes[1].cx - G.holes[0].cx, G.holes[1].cy - G.holes[0].cy),
          q: 'How far apart are the <b>centers</b> of the two holes in the plate? Measure each hole with <b>Auto measure bore</b> (Plate hole A, then Plate hole B), then press <b>Distance</b>.',
          why: 'Each hole’s center comes from a circle fit, not from one touch. Measure both holes, then Distance takes the last two points that are switched on (the two circle centers). If a touch point is still switched on, it is used instead.' };
        const f = kind === 'boss' ? { n: 'boss on top of the block', d: () => G.boss.d } : { n: 'bore in the block', d: () => G.bore.d };
        return { tol: .0006, truth: () => f.d(), q: 'What is the diameter of the <b>' + f.n + '</b>?' + hint,
          why: 'One or two points cannot fix a circle. Spread 3 or 4 points round it, all at the same depth, then fit the circle. A touch on the top face or the table belongs to a plane, not the circle: switch it off by clicking it in the list.' };
      }
    }
    // CMMPRACTICE>>
    // <<MHPRACTICE
    ,
    mh: {
      hide: '', leave: () => {},
      next() {
        const r4 = (a, b) => +(a + Math.random() * (b - a)).toFixed(4), fix = x => +x.toFixed(4), k = pick(['step', 'bore', 'center', 'cyl'], cur && cur.k);
        S.lo = S.hi = null; S.dir = -1;
        if (k === 'step') {
          const h3 = r4(.45, .8), h2 = fix(h3 + r4(.35, .7)), h1 = fix(h2 + r4(.3, .6)), st = [h1, h2, h3], nm = ['tallest (left)', 'middle', 'lowest (right)'], pr = pick([[0, 1], [1, 2], [0, 2]]);
          MHX.setPart('steps', { steps: st });
          return { k, tol: .0006, truth: st[pr[0]] - st[pr[1]], q: 'How much higher is the <b>' + nm[pr[0]] + '</b> step than the <b>' + nm[pr[1]] + '</b> step? Zero on the granite, touch each step and subtract.',
            why: 'Zero first, with the ball on the granite. Touch each step with the lamp lit (a bare touch, not pushing) and subtract the two readings. The cards keep the lowest and highest touch for you.' };
        }
        if (k === 'cyl') {
          const d = r4(1.2, 2); MHX.setPart('cyl', { cylD: d });
          return { k, tol: .0008, truth: d, q: 'What is the diameter of the <b>cylinder lying on its side</b>? Zero on the granite, then find its highest point: the top of the round.',
            why: 'The cylinder lies on the granite, so its diameter is the height of its top. Slide across it and watch the reading rise and fall: the highest touch is the crest.' };
        }
        const d = r4(1.5, 1.9), c = r4(d / 2 + .5, 2.6 - d / 2); MHX.setPart('bore', { boreD: d, boreC: c });
        return { k, tol: .0008, truth: k === 'bore' ? d : c,
          q: k === 'bore' ? 'What is the <b>diameter of the bore</b>? Touch its floor, then its ceiling with the top of the ball, and subtract. Zero on the granite first.' : 'How high above the granite is the <b>center of the bore</b>? Touch the floor and the ceiling and take the midpoint.',
          why: 'Slide across the floor and across the ceiling to find the lowest and highest touch: those are the true bottom and top. High minus low is the diameter, and half way between them is the center height. The ball radius cancels, but only if the probe is zeroed on the granite.' };
      }
    }
    // MHPRACTICE>>
  }[tool];

  const sec = document.createElement('section'); sec.className = 'sec pr3-sec';
  sec.innerHTML = '<button class="wide pr3-btn" id="practiceBtn" type="button" aria-pressed="false" title="Practice&#10;Hides the answers, picks a random part and asks for one number."><i class="fa-solid fa-graduation-cap"></i><span>Practice</span></button>';
  const hd = document.querySelector('#panel header.logo'); if (hd) hd.insertAdjacentElement('afterend', sec); else $('panel').prepend(sec);
  const card = document.createElement('div'); card.className = 'pr3'; card.id = 'prCard';
  card.innerHTML = '<div class="pr3-q" id="prQ"></div><div class="pr3-row"><label class="pl" for="guess">Your answer</label><input id="guess" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" aria-describedby="pfb"><button id="checkBtn" class="primary" type="button"><i class="fa-solid fa-check" aria-hidden="true"></i><span>Check</span></button><button id="nextBtn" type="button" title="New part&#10;A different random part to measure."><i class="fa-solid fa-shuffle" aria-hidden="true"></i><span>Next</span></button></div><div class="pr3-fb" id="pfb" role="status" aria-live="polite"></div>';
  sec.appendChild(card);
  const brk = document.createElement('div'); brk.className = 'pr3-brk'; brk.id = 'pbrk'; brk.hidden = true; card.appendChild(brk);
  { const st = document.createElement('style'); st.textContent = "\n.pr3{--panel:#0b0e14;--raise:#141a28;--line:#283044;--ink:#e6ecf8;--muted:#8f9bb5;--ok:#5fcf8a;--accent:#5b93ea}\n.pr3 .pl{flex:1 1 100%;display:block;font:600 11.5px Inter,sans-serif;color:var(--muted);margin:0 0 -3px}\n.pr3-row input{font-size:22px!important;font-weight:600!important;letter-spacing:-.01em;padding:6px 10px!important;border:2px solid var(--line)!important;border-radius:8px!important;flex:1 1 140px!important}\n.pr3-row input:focus{border-color:var(--accent)!important;box-shadow:none!important}\n.pr3-row button{display:inline-flex;align-items:center;justify-content:center;gap:6px;flex:0 0 auto!important;border-radius:8px!important;padding:0 14px!important;min-height:42px}\n.pr3-row .primary{background:#17233d!important;border:1px solid var(--accent)!important;color:#cfe0ff!important}.pr3-row .primary:hover{background:#1d2e50!important}\n.pr3-fb .fb-empty{display:flex;gap:8px;align-items:center;color:var(--muted);font-size:13px}.pr3-fb .fb-empty.warn{color:var(--warn,#ffb36a)}.pr3-fb .fb-empty.ok{color:var(--ok)}\n.pr3-fb.fx{display:flex;flex-direction:column;gap:12px;padding:2px 2px 10px;font-size:13px;color:#dfe6f5}\n.fx-hero{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:14px;background:linear-gradient(135deg,rgba(232,197,71,.17),rgba(232,197,71,.03) 70%);border:1px solid rgba(232,197,71,.35)}\n.fx-hero.ok{background:linear-gradient(135deg,rgba(95,207,138,.19),rgba(95,207,138,.03) 70%);border-color:rgba(95,207,138,.42)}\n.fx-badge{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:21px;background:#e8c547;color:#1a1505;flex:none;box-shadow:0 0 0 6px rgba(232,197,71,.14)}\n.fx-hero.ok .fx-badge{background:var(--ok);color:#06140b;box-shadow:0 0 0 6px rgba(95,207,138,.14)}\n.fx-head{flex:1;min-width:0}.fx-head h4{margin:0;font:700 18px/1.2 Inter,sans-serif;letter-spacing:-.01em;color:var(--ink)}.fx-head p{margin:3px 0 0;font-size:13px;color:#c3c7cd}\n.fx-score{display:flex;align-items:center;gap:10px;flex:none}\n.fx-ring{width:50px;height:50px;border-radius:50%;background:conic-gradient(var(--ok) calc(var(--p)*1%),#2c2f34 0);display:grid;place-items:center}\n.fx-ring span{width:38px;height:38px;border-radius:50%;background:var(--panel);display:grid;place-items:center;font-size:11.5px;font-weight:700}\n.fx-score small{display:block;font-size:11px;color:var(--muted)}.fx-score b{display:block;font-size:14px}\n.fx-cmp{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:12px}\n.fx-num{padding:10px 14px;border-radius:12px;background:var(--raise);border:1px solid var(--line)}\n.fx-num small{display:block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600}\n.fx-num b{display:block;font-size:24px;font-weight:700;letter-spacing:-.02em;line-height:1.2;font-variant-numeric:tabular-nums}\n.fx-num.you b{color:#ff9d94}.fx-num.ans{border-color:rgba(95,207,138,.55);background:rgba(95,207,138,.07)}.fx-num.ans b{color:var(--ok)}\n.fx-delta{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:11.5px;color:#aeb3ba;min-width:120px}\n.fx-delta b{font-size:13.5px;color:var(--ink);font-variant-numeric:tabular-nums}\n.fx-delta .ar{width:100%;height:3px;border-radius:2px;background:linear-gradient(90deg,#ff9d94,var(--ok));position:relative}\n.fx-delta .ar::after{content:\"\";position:absolute;right:-3px;top:-5px;border-left:10px solid var(--ok);border-top:6.5px solid transparent;border-bottom:6.5px solid transparent}\n.fx-note{display:flex;gap:12px;align-items:flex-start;background:rgba(91,147,234,.09);border:1px solid rgba(91,147,234,.42);border-radius:12px;padding:11px 14px}\n.fx-note>i{color:var(--accent);font-size:17px;margin-top:1px;flex:none}.fx-note b{display:block;font-size:13.5px;color:var(--ink)}.fx-note span{display:block;font-size:12.5px;color:#c9ccd1;line-height:1.5;margin-top:1px}\n.fx-sec{display:flex;align-items:center;gap:8px;font-size:10.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--muted);font-weight:700;margin:2px 0 -4px}.fx-sec::after{content:\"\";flex:1;height:1px;background:var(--line)}\n.fx-eq{display:flex;flex-wrap:wrap;align-items:stretch;gap:8px 6px;padding:10px 2px 4px}.fx-op{align-self:center;color:var(--muted);font-weight:700;font-size:15px}\n.fx-chip{flex:1 0 104px;border-radius:10px;background:var(--raise);border:1px solid var(--line);border-top:3px solid var(--c);padding:8px 10px 7px;display:flex;flex-direction:column;gap:1px;position:relative}\n.fx-chip small{font-size:11px;color:var(--muted);white-space:nowrap}.fx-chip b{font-size:16px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--ink)}.fx-chip em{font-style:normal;font-size:11px;color:#aeb3ba;white-space:nowrap}\n.fx-chip .yv{margin-top:4px;padding-top:4px;border-top:1px solid var(--line);font-size:11.5px;color:var(--ok);display:flex;align-items:center;gap:5px;white-space:nowrap;font-variant-numeric:tabular-nums}\n.fx-chip.bad{background:rgba(255,122,110,.07);border-color:rgba(255,122,110,.45);border-top-color:var(--c)}.fx-chip.bad .yv{color:#ff9d94}\n.fx-chip .tag{position:absolute;top:-9px;right:8px;font-size:9.5px;font-weight:800;letter-spacing:.05em;padding:2px 7px;border-radius:999px;background:#ff7a6e;color:#1a0906;white-space:nowrap}\n.fx-chip.total{border-top-color:var(--accent);background:rgba(91,147,234,.09);flex-basis:118px}\n.fx-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr));gap:10px}\n.fx-step{border-radius:12px;background:var(--raise);border:1px solid var(--line);overflow:hidden;display:flex;flex-direction:column}\n.fx-step-h{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--line);background:linear-gradient(90deg,color-mix(in srgb,var(--c) 20%,transparent),transparent 80%)}\n.fx-step-h .num{width:24px;height:24px;border-radius:50%;background:var(--c);color:#0b0c0e;display:grid;place-items:center;font-size:12px;font-weight:800;flex:none}.fx-step-h b{flex:1;font-size:14px;min-width:0;color:var(--ink)}\n.fx-step p{margin:0;padding:10px 12px 12px;font-size:13px;line-height:1.55;color:#dfe2e6}\n.fx-foot{display:flex;align-items:flex-start;gap:10px;padding:10px 14px;border-radius:12px;background:var(--raise);font-size:13px;color:#c9ccd1;line-height:1.45}.fx-foot>i{color:#e8c547;flex:none;margin-top:2px}.fx-foot b{color:var(--ink)}\n@media (max-width:860px){.fx-cmp{grid-template-columns:1fr}.fx-delta{min-width:0}}\n/* the practice panel under the 3D view: question and answer box on the left, the feedback column on the right (as in the micrometer) */\nbody.practice #prDock{overflow:hidden;padding:12px 18px}\n#prDock .pr3{grid-template-columns:minmax(250px,340px) minmax(0,1fr)!important;grid-template-areas:\"row fb\" \"q fb\"!important;grid-template-rows:auto 1fr;gap:10px 22px!important;height:100%;align-content:start}\n#prDock .pr3-q{align-self:start!important;font-size:13px!important}\n#prDock .pr3-row{align-self:start!important}\n#prDock .pr3-fb{grid-area:fb!important;min-height:0;max-height:100%!important;overflow-y:auto;scrollbar-width:thin;padding-right:4px}\n#prDock .pr3-brk{display:none!important}\n@media (max-width:900px){body.practice #prDock{overflow:auto}#prDock .pr3{grid-template-columns:1fr!important;grid-template-areas:\"row\" \"q\" \"fb\"!important;height:auto}#prDock .pr3-fb{max-height:none!important;overflow:visible}}\n"; document.head.appendChild(st); }
  { const st = document.createElement('style'); st.textContent = '.pr3-brk{margin-top:10px;border:1px solid #283044;border-radius:12px;background:#0f1420;padding:10px 12px 12px;font:12.5px/1.45 Inter,sans-serif;color:var(--mu,#9aa5bd)}.pr3-brk[hidden]{display:none}.pr3-brk h4{margin:0 0 8px;font:700 11px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#7fa6e6}.pr3-brk ol{list-style:none;margin:0;padding:0;counter-reset:s}.pr3-brk li{counter-increment:s;position:relative;padding:0 0 8px 28px}.pr3-brk li:before{content:counter(s);position:absolute;left:0;top:0;width:19px;height:19px;border-radius:50%;background:#1b2740;color:#9dbdf2;font:700 11px/19px Inter,sans-serif;text-align:center}.pr3-brk li b{display:block;color:var(--tx,#e8ecf5);font-weight:600}.pr3-brk .cmp{display:grid;grid-template-columns:1fr auto;gap:5px 12px;margin-top:4px;padding-top:9px;border-top:1px solid #222b3e}.pr3-brk .cmp span:nth-child(even){text-align:right;font-variant-numeric:tabular-nums;color:var(--tx,#e8ecf5)}.pr3-brk .cmp .good{color:#5fd08a!important}.pr3-brk .cmp .miss{color:#ff8d84!important}.pr3-brk p{margin:8px 0 0}'; document.head.appendChild(st); }
  const STEPS = {
    cmp: (c, tv, ff) => { const w = c.kd === 'w', h = c.kd === 'h'; return c.kd === 'd' ? [['Pick the biggest round hole', 'Find it on the ' + c.name + ' and bring it to the middle of the screen.'], ['Fit the circle', 'Press Pt on three or four spots round its edge, each with the crosshair flat on the edge and in focus.'], ['Read the diameter', 'The fitted circle gives ' + ff(tv) + '.']] : [['Find the ' + (w ? 'left' : 'bottom') + ' edge', 'Move the table until the crosshair line lies on the ' + (w ? 'left' : 'bottom') + ' edge of the ' + c.name + ', in focus, with no sliver of light between them.'], ['Zero ' + (w ? 'X' : 'Z'), 'Press 0 by ' + (w ? 'X' : 'Z') + ' so the readout says 0.'], ['Find the ' + (w ? 'right' : 'top') + ' edge', 'Move to the opposite edge and set the crosshair on it the same way.'], ['Read it', (w ? 'X' : 'Z') + ' now reads ' + ff(tv) + '. That is the ' + (w ? 'width' : 'height') + '.']]; },
    bore: (c, tv, ff) => [['Pick a head that fits', 'Choose the head size that goes into the bore with a little room to spare.'], ['Zero on the setting ring', 'Put the head in the setting ring and zero the gauge, so every reading is measured from a known size.'], ['Go in square and ratchet to snug', 'Hold the head square to the bore and turn the ratchet until it clicks. Do not force it.'], ['Read the display', 'The display shows the bore diameter: ' + ff(tv) + '. Press HOLD first if you need to pull the tool out to read it.']],
    ind: (c, tv, ff) => [['Sweep the work', 'Bring the tip down and move the part past it (turn the shaft or slide the block), slowly and steadily, over the whole pass.'], ['Zero the bezel', 'Push the tip in a little so the needle has a preload, then turn the bezel so 0 sits under the needle.'], ['Watch both ends', 'Note the highest reading and the lowest reading the needle reaches. Runout mode colors the marks it has been to.'], ['Subtract', 'Swing = highest minus lowest = ' + ff(tv) + '.']]
  };
  const fb = (h, c) => { const p = $('pfb'); p.className = 'pr3-fb ' + (c || ''); p.innerHTML = h ? '<div class="fb-empty ' + (c || '') + '">' + h + '</div>' : ''; };
  const unit = () => S.mm ? 'millimeters' : 'inches', fmt = x => S.mm ? (x * 25.4).toFixed(3) + ' mm' : x.toFixed(4) + ' in';
  let gate = null;
  const ask = () => { $('prQ').innerHTML = cur.q + ' <span class="pr3-u">Answer in ' + (cur.unit || unit()) + '.</span>'; };
  function round() {
    if (gate) { clearInterval(gate); gate = null; }
    cur = CFG.next(); ask();
    brk.hidden = true; brk.innerHTML = ''; $('guess').value = ''; $('guess').placeholder = cur.unit ? '0.0' : S.mm ? '0.000' : '0.0000'; fb('');
    const row = card.querySelector('.pr3-row');
    if (tool === 'ind' && row) {   // the dial indicator: sweep first
      { const sp = document.querySelector('#lenSeg [data-l="spot"]'); if (sp && !sp.classList.contains('on')) sp.click(); }   // (the practice answer is the runout at one spot, so the length chooser goes back to One spot and is hidden while practicing) (the machine does it, or you do it by hand), then the question is asked
      row.style.display = 'none';
      $('prQ').innerHTML = '<b>Step 1: sweep the work.</b> Press Auto sweep and the machine runs the whole pass, or sweep it yourself. You always move the part, never the indicator: bring the tip down, then slide the block (or turn the shaft) by hand, slowly and very steadily, from one end all the way to the other. The question comes when the whole pass has been traced.<div style="margin-top:8px"><button type="button" id="prAuto" style="background:#5b93ea;color:#fff;border:0;border-radius:8px;padding:7px 16px;font:700 13px Inter,sans-serif;cursor:pointer">Auto sweep</button></div>';
      $('prAuto').onclick = () => { const b = $('sweepBtn'); if (b && !I.S.sweep) b.click(); };
      gate = setInterval(() => { if (!on) return; const full = I.gbins.every(v => v != null); if (full && !I.S.sweep) { clearInterval(gate); gate = null; row.style.display = ''; ask(); fb('<b>The pass is traced.</b> Now give the reading.', 'ok'); setTimeout(() => $('guess').focus({ preventScroll: true }), 100); } }, 400);
    }
  }
  // the practice card lives in a bottom panel under the 3D view (like the micrometer and the calipers) while practice is on, and goes back to the sidebar after

  // the divider above the practice panel: same pill and feel as the micrometer's (pointer capture, one write per frame, arrows, double click to reset, remembered)
  function wireSplit(v) {
    const KEY = 'pr3-pd', DEF = 210; let pd = DEF; try { const x = parseFloat(localStorage.getItem(KEY)); if (x >= 120) pd = x; } catch (e) {}
    const sp = document.createElement('div'); sp.id = 'prSplit'; sp.className = 'pr-split'; sp.setAttribute('role', 'separator'); sp.setAttribute('aria-orientation', 'horizontal'); sp.setAttribute('aria-label', 'Resize the practice panel'); sp.tabIndex = 0; sp.innerHTML = '<span></span>';
    sp.setAttribute('data-tip', 'Drag to resize'+String.fromCharCode(10)+'Double click to reset'); v.appendChild(sp);
    const max = () => Math.max(160, v.clientHeight - (document.body.classList.contains('cmp3d') ? 455 : 280)); let drag = null, raf = 0;
    const apply = save => { pd = Math.max(120, Math.min(max(), Math.round(pd))); v.style.setProperty('--pd', pd + 'px'); sp.setAttribute('aria-valuenow', String(pd)); sp.setAttribute('aria-valuemin', '120'); sp.setAttribute('aria-valuemax', String(max())); if (save) { try { localStorage.setItem(KEY, String(pd)); } catch (e) {} } };
    sp.addEventListener('pointerdown', e => { drag = { y: e.clientY, h: pd }; try { sp.setPointerCapture(e.pointerId); } catch (x) {} sp.classList.add('drag'); document.body.classList.add('pr-drag'); e.preventDefault(); });
    sp.addEventListener('pointermove', e => { if (!drag) return; pd = drag.h - (e.clientY - drag.y); if (!raf) raf = requestAnimationFrame(() => { raf = 0; apply(false); }); });
    const end = () => { if (!drag) return; drag = null; sp.classList.remove('drag'); document.body.classList.remove('pr-drag'); apply(true); window.dispatchEvent(new Event('resize')); };
    sp.addEventListener('pointerup', end); sp.addEventListener('pointercancel', end); sp.addEventListener('lostpointercapture', end);
    sp.addEventListener('dblclick', () => { pd = DEF; apply(true); window.dispatchEvent(new Event('resize')); });
    sp.addEventListener('keydown', e => { if (e.key === 'ArrowUp') pd += e.shiftKey ? 64 : 16; else if (e.key === 'ArrowDown') pd -= e.shiftKey ? 64 : 16; else return; apply(true); window.dispatchEvent(new Event('resize')); e.preventDefault(); e.stopPropagation(); });
    window.addEventListener('resize', () => apply(false)); apply(false);
  }
  function dockCard(on) {
    let d = $('prDock');
    if (on) {
      if (!d) { d = document.createElement('div'); d.id = 'prDock'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Practice'); const v = $('view') || document.body; v.appendChild(d); }
      d.appendChild(card); if (!$('prSplit')) wireSplit($('view') || document.body);
      setTimeout(() => window.dispatchEvent(new Event('resize')), 60);
    } else { sec.appendChild(card); setTimeout(() => window.dispatchEvent(new Event('resize')), 60); }
  }
  function set(v) {
    if (v === on) return; on = v;
    document.body.classList.toggle('practice', on); $('practiceBtn').setAttribute('aria-pressed', String(on));
    dockCard(on);
    if (on) { const rv = $('revBtn'); if (rv && rv.getAttribute('aria-pressed') === 'true') rv.click(); round(); setTimeout(() => $('guess').focus({ preventScroll: true }), 300); }
    else { if (gate) { clearInterval(gate); gate = null; } const rw = card.querySelector('.pr3-row'); if (rw) rw.style.display = ''; CFG.leave(); }
  }
  const sc = { right: 0, total: 0, streak: 0 }, pickOne = a => a[Math.floor(Math.random() * a.length)], escH = t => String(t).replace(/[&<>]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[m]));
  const COL = ['#c9ced4', '#e8c547', '#5b93ea', '#5fcf8a', '#c58bff'];
  // the bore answer split the way the scales split it: head start, sleeve lines (0.025 each), thimble (0.001), vernier (0.0001)
  const parts = v => { let t = Math.round(v * 1e4); const hs = (window.__bore && window.__bore.HEADS || []).map(h => Math.round(h * 1e4)); let head = 0; hs.forEach(h => { if (h <= t + 1e-6) head = h; }); t -= head; const ln = Math.floor(t / 250); t -= ln * 250; const th = Math.floor(t / 10); return [head, ln * 250, th * 10, t - th * 10, ln, th]; };
  const eqHtml = (tv, v) => {
    const A = parts(tv), Y = parts(v), N = [['Head size', 'where this head starts'], ['Sleeve lines', A[4] + ' × 0.025'], ['Thimble', 'line ' + A[5]], ['Vernier', 'line ' + A[3]]], dp = [4, 3, 3, 4];
    let right = 0;
    const chips = N.map((n, i) => { const bad = A[i] !== Y[i]; if (!bad) right++; return '<div class="fx-chip' + (bad ? ' bad' : '') + '" style="--c:' + COL[i] + '">' + (bad ? '<span class="tag">CHECK</span>' : '') + '<small>' + n[0] + '</small><b>' + (A[i] / 1e4).toFixed(dp[i]) + '</b><em>' + n[1] + '</em><div class="yv"><i class="fa-solid fa-' + (bad ? 'xmark' : 'check') + '"></i>you: ' + (Y[i] / 1e4).toFixed(dp[i]) + '</div></div>'; });
    const sum = '<div class="fx-chip total" style="--c:#5b93ea"><small>Bore diameter</small><b>' + (Math.round(tv * 1e4) / 1e4).toFixed(4) + '</b><em>in</em></div>';
    return { right, html: '<div class="fx-sec">The true reading, piece by piece</div><div class="fx-eq">' + chips.map((c, i) => (i ? '<span class="fx-op">+</span>' : '') + c).join('') + '<span class="fx-op">=</span>' + sum + '</div>' };
  };
  function check() {
    const raw = parseFloat(String($('guess').value).replace(/[^0-9.]/g, '')); if (isNaN(raw) || raw <= 0) { fb('<i class="fa-solid fa-keyboard"></i> Whenever you are ready, type your answer and press <b>Check</b>.', 'warn'); return; }
    const v = cur.user ? cur.user(raw) : S.mm ? raw / 25.4 : raw, tv = typeof cur.truth === 'function' ? cur.truth() : cur.truth, err = v - tv, ae = Math.abs(err);
    const ff = cur.fmt || fmt, df = x => cur.fmt ? cur.fmt(x) : S.mm ? (x * 25.4).toFixed(3) + ' mm' : x.toFixed(4) + ' in';
    const ok = ae <= cur.tol, great = ae <= cur.tol * .5; sc.total++; if (ok) { sc.right++; sc.streak++; } else sc.streak = 0;
    const pct = Math.round(sc.right / sc.total * 100), sf = STEPS[tool], eq = null;
    const title = great ? pickOne(['Spot on!', 'Beautifully read!', 'Nailed it!']) : ok ? pickOne(['Well done!', 'Right where a careful eye lands!']) : ae <= cur.tol * 2.5 ? pickOne(['So close!', 'Almost there!']) : ae <= cur.tol * 8 ? pickOne(['Good effort: let’s go through it together', 'You’re on the right track: let’s fine-tune it']) : pickOne(['Every great reading starts here: let’s take it step by step', 'Fresh start: we’ll build it up one piece at a time']);
    const sub = ok ? (sc.streak >= 3 ? sc.streak + ' in a row. You’re really getting the hang of this.' : great ? 'Dead on. Keep it going!' : 'Inside the allowed error. A touch ' + (err > 0 ? 'long' : 'short') + ', but a careful eye lands here.')
      : 'A touch ' + (err > 0 ? 'long' : 'short') + ': look once more and you will have it.' + (eq ? ' You got ' + eq.right + ' of 4 pieces right.' : '');
    const hero = '<div class="fx-hero ' + (ok ? 'ok' : '') + '"><div class="fx-badge"><i class="fa-solid ' + (ok ? 'fa-check' : 'fa-seedling') + '"></i></div><div class="fx-head"><h4>' + title + '</h4><p>' + sub + '</p></div>'
      + '<div class="fx-score"><div class="fx-ring" style="--p:' + pct + '"><span>' + pct + '%</span></div><div><small>Score</small><b>' + sc.right + ' / ' + sc.total + '</b><small>' + (sc.streak ? sc.streak + ' in a row' : 'keep going') + '</small></div></div></div>';
    const cmp = '<div class="fx-cmp"><div class="fx-num ' + (ok ? 'ans' : 'you') + '"><small>You entered</small><b>' + escH(ff(v)) + '</b></div><div class="fx-delta"><span>' + (ok ? 'within tolerance' : err > 0 ? 'too high by' : 'too low by') + '</span><div class="ar"></div><b>' + (err >= 0 ? '+' : '−') + escH(df(ae)) + '</b></div><div class="fx-num ans"><small>True reading</small><b>' + escH(ff(tv)) + '</b></div></div>';
    const acc = '<div class="fx-note"><i class="fa-solid fa-crosshairs"></i><div><b>Accuracy: within ±' + escH(df(cur.tol)) + ' counts as right</b><span>You were ' + escH(df(ae)) + ' away, which is ' + (ae / cur.tol >= 10 ? 'more than ten times' : Math.round(ae / cur.tol * 100) + '% of') + ' what is allowed.' + (tool === 'bore' ? ' The digital tri mic reads to 0.0001 in, so a good reading lands within a few ten-thousandths.' : '') + '</span></div></div>';
    const steps = sf ? '<div class="fx-sec">How to get it</div><div class="fx-steps">' + sf(cur, tv, ff).map((st, i) => '<div class="fx-step" style="--c:' + COL[i % 5] + '"><div class="fx-step-h"><span class="num">' + (i + 1) + '</span><b>' + st[0] + '</b></div><p>' + st[1] + '</p></div>').join('') + '</div>' : '';
    const why = !ok && cur.why ? '<div class="fx-foot"><i class="fa-solid fa-lightbulb"></i><span><b>Why it can go wrong:</b> ' + cur.why + '</span></div>' : '';
    $('pfb').className = 'pr3-fb fx'; $('pfb').innerHTML = hero + cmp + acc + (eq ? eq.html : '') + why + steps; $('pfb').scrollTop = 0;
  }
  $('practiceBtn').onclick = () => set(!on); $('checkBtn').onclick = check; $('nextBtn').onclick = round;
  $('guess').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); check(); } e.stopPropagation(); });
  window.__inPractice = () => on;
})();
