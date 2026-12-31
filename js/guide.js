// "Show me" (experimental): a hands-on walkthrough of one real measurement with each tool, done on the
// 3D tool itself: you turn the thumb wheel, ratchet or slider by hand, look around, and read each mark
// where it is lit up on the tool. Everything is dimmed except the one thing being shown, and a card
// beside it says what to do, with an arrow pointing at it. Where you do something by hand, a hand shows
// it: it presses where a ring pulses, carries the drag along a marked path (or round the knob) and lets
// go, over and over. Each reading is found again on the flat view (the minimap), whose every part is
// explained. Some steps wait for you to do it yourself, and every step can be skipped. Exit or Esc stops
// it at any time, and whatever it switched on (highlight colors, panels) goes back as it was.
(function(){
  const $ = id => document.getElementById(id);
  const slot = document.querySelector('.logo-foot') || $('guideSlot'); if (!slot) return;   // where the button goes: under the range line

  /* ---------- which tool this is, and its walkthrough ---------- */
  const tool = $('bezelRange') ? (window.__INST === 'vern' ? 'vern' : 'dial')
    : $('zeroAdj') ? 'height' : $('cutT') ? 'depth' : $('coachChk') ? 'mic' : $('chartSeg') ? 'cmp' : $('headSel') ? 'bore' : $('gradSeg') ? 'ind' : null;
  if (!tool) return;
  const val = id => { const e = $(id); return e ? e.textContent.trim() : ''; };
  const now = (id, pre) => val(id) ? `\n\u200c${pre || 'Here that’s'} <b>${val(id)}${/mm|″/.test(val(id)) ? '' : '″'}</b>.` : '';
  // how many marks past the last number: 27 on a dial numbered every 10 is "7 marks past the 20", so 20 + 7 = 27 thou
  const past = (id, every, what) => {
    const v = parseFloat(val(id)); if (isNaN(v)) return '';
    const m = Math.round(v * 1000), base = Math.floor(m / every) * every, n = m - base;
    return n === 0 ? `\n\u200c${what} is right on the <b>${base}</b>, so that’s <b>${m} thou</b>.`
      : `\n\u200c${what} is <b>${n} mark${n === 1 ? '' : 's'} past the ${base}</b>: ${base} + ${n} = <b>${m} thou</b>.`;
  };
  // depth mic: the covered hundred thou and 25-thou lines, from the reading cards (null until there is a reading)
  const depA = () => { const v = parseFloat(val('vA')); return isNaN(v) ? null : Math.round(v * 10); };
  const depB = () => { const v = parseFloat(val('vB')); return isNaN(v) ? null : Math.round(v / 0.025); };
  const touching = { dial: () => /on the part|on the bottom/i.test(val('status')), mic: () => /faces on the part/i.test(val('status')),
    depth: () => /rod on the floor/i.test(val('status')), height: () => !!$('contact') && $('contact').classList.contains('ok') };
  touching.vern = touching.dial;
  // wait until it has been backed off and brought back into contact, by hand
  const offThenOn = () => ({ enter: s => { s.phase = 0; s.dragAt = dragged; const o1 = partList && [...partList.options].find(o => o.value && o.value !== 'none'); if (partList && partList.value === 'none' && o1) pick(partList.id, o1.value); }, waitFor: s => { const on = touching[tool](); if (!on) s.phase = 1; return (s.phase === 1 || dragged > s.dragAt) && on; } });   // (backed off and back on, or a real drag that ended on the part: it may already have been resting there)

  // said where each tool's minimap (the flat view) first comes up
  const MINIMAP_NOTE = 'This corner view is the <b>flat view</b>, a minimap of the scales.\nYou won’t have one in real life. It’s only here to make the marks easier to see.\nHide it, or enlarge it for a closer look, whenever you like.';
  const INTRO = (name, hello) => ({ title: 'Let’s measure with the ' + name, text: () => (hello || (window.__quip ? window.__quip.cur : 'Hi, and welcome.\nI’ll walk you through it.')) + '\nWe’ll do one real measurement, one small step at a time. Everything except what you need right now gets dimmed.\nPress <b>Exit</b> or <b>Esc</b> whenever you like.' });
  // Every walkthrough starts with the habit that matters most: clean the contact points (a cloth, then the slip of paper), then
  // check that the lowest value really reads the lowest value. `wipe` says what to clean and `zero` what the closed tool should
  // read. The part comes off first, so nothing is in the way of closing up.
  // Closes the tool all the way once the part is off (the jaws, the spindle, the depth rod; the height gage comes down
  // onto the plate and is zeroed there), so the zero can be shown on the 3D tool. The second try is for when the
  // part was still being let go of at the first.
  // is the tool closed all the way (reading its lowest value)?
  const isClosed = () => { const v = parseFloat(val('lcd')), b = $('vBase') ? parseFloat(val('vBase')) : 0; return isNaN(v) || Math.abs(v - b) < 1e-9; };
  const ensureClosed = () => { if (!isClosed()) closeUp(); };
  const closeUp = () => {
    const at = (id, ms) => setTimeout(() => { const b = $(id); if (root && b && !b.disabled) b.click(); }, ms);
    if ($('closeBtn')){ at('closeBtn', 700); at('closeBtn', 3400); }
    else if ($('lowerBtn')){ at('lowerBtn', 700); at('zeroBtn', 3800); }
  };
  const CLEAN = (wipe, zero, extra) => Object.assign({ target: '#closeQuick, #view', title: 'First, clean and check zero',
    enter: s0 => {
      zeroArmed = false; if (s0) s0.armed = false; const l = $('sampleSel') || $('partSel'); if (l && l.value !== 'none' && [...l.options].some(o => o.value === 'none')){ l.value = 'none'; l.dispatchEvent(new Event('change')); STEPS.forEach(x => { if (x.part) x.done = false; }); }   // (the part is gone, so "Pick a part" has to be shown again)
      // the paper between the contact faces (js/paper.js) where the tool can show it; then the tool closes right up for the zero check
      const nav = navId, alive = () => !!root && navId === nav;
      Promise.resolve(window.__paperRun ? window.__paperRun(alive) : false).then(ok => { if (!alive()) return; if (!ok && card && window.__gdRich) window.__gdRich.paper(card, true, tool); });
    },
    paper: true, paper3d: !!window.__paperRun, text: () => { return wipe + (window.__gdRich ? window.__gdRich.paperText(tool) : '') + '\n' + (zero === '' ? '' : '\n' + (typeof zero === 'function' ? zero() : zero)); } }, extra);
  // "Pick a part" waits for a part to be picked from the list while the step is showing (the walkthrough
  // clears the part first, where the tool has a "no part" choice), and once one is picked, Back passes over it
  const partList = $('sampleSel') || $('partSel');
  let partPicked = false;
  // picking a part while "Pick a part" is showing puts it in place and moves straight on to the next step. The
  // list's own "change" only fires when the choice differs, so its "pick" (every click on a name, even the part
  // already chosen) counts too
  const onPartPick = () => {
    if (window.__gdProbe) return;   // (Do it for me tries the list's options to find one that works; those tries are not a real pick)
    partPicked = true;
    if (root && STEPS[stepI].part && !STEPS[stepI].done && partList.value !== 'none') partChosen();
  };
  if (partList){ partList.addEventListener('change', onPartPick); partList.addEventListener('pick', onPartPick); }
  const PART = sel => ({ target: sel, part: true, title: 'Pick a part',
    text: s => s.done ? 'That part is in place.\nPick another from the list if you like, or press <b>Next</b> to carry on.' : 'Something to measure comes next.\nAny part from this list will do.',
    skipSay: 'You skipped picking a part, so there is nothing to measure yet.\nPick one from the <b>Part</b> list when you want to try the readings.',
    enter: () => { partPicked = false; }, waitFor: () => false });
  // right after a part is picked: the part needs wiping where the tool's faces will touch it, the same as the tool's own faces were
  const WIPE_PART = {
    dial: 'Same habit for the part, where the jaws will touch it.\nChips, oil or a burr on the part reads as extra size.\nA clean cloth over the spots the jaws will grip takes care of it.',
    vern: 'Same habit for the part, where the jaws will touch it.\nChips, oil or a burr on the part reads as extra size.\nA clean cloth over the spots the jaws will grip takes care of it.',
    mic: 'Same habit for the part, at the two spots the anvil and spindle will touch.\nEven a speck of grit or a film of oil there adds to the reading.\nA clean cloth over both spots takes care of it.',
    depth: 'Same habit for the part: the surface the base will sit on, and the floor the rod will land on.\nA metal chip or speck of grit under the base lifts the tool, and one on the floor stops the rod short.\nEither way, the reading comes out wrong.\nA clean cloth over both spots takes care of it.',
    height: 'Same habit for the part: the face the scriber will land on, and the spot the base will sit on.\nA speck of grit under the base lifts the whole gage, and one under the scriber holds it up.\nEither way, the height comes out wrong.\nA clean cloth over both spots takes care of it.'
  };
  // the contact points are about to touch the part, so they get the paper check once more (the picture shows it again)
  const PART_PAPER = tool === 'height' ? '\nThen slip the paper under the scriber once more, since it’s about to touch the part.' : '\nThen run the slip of paper between the contact points once more, since they’re about to touch the part.';
  // what the part is made of, read from the part on the tool (each tool keeps it its own way), so the cleaning advice suits it
  const MAT_OF = { ground: 'steel', turned: 'steel', milled: 'steel', steelBar: 'steel', blue: 'steel', lapped: 'gage', turnedAlu: 'aluminum', milledAlu: 'aluminum', alu: 'aluminum', aluRed: 'aluminum', aluGreen: 'aluminum', brass: 'brass' };
  const CAL_MAT = { pin: 'steel', hex: 'steel', block: 'gage', ball: 'steel', tube: 'aluminum', tgauge: 'steel', ring: 'steel', bearing: 'steel', slot: 'aluminum', coupling: 'brass', pocket: 'aluminum', hole: 'steel', shoulder: 'aluminum', channel: 'steel' };
  const partMaterial = () => {
    try {
      const info = window.__partInfo && window.__partInfo(); if (!info) return null;
      if (info.type) return CAL_MAT[info.type] || null;   // the calipers know the kind of part
      const seen = {}; (info.mats || []).forEach(m => { const k = MAT_OF[m]; if (k) seen[k] = (seen[k] || 0) + 1; });
      return seen.gage ? 'gage' : Object.keys(seen).sort((a, b) => seen[b] - seen[a])[0] || null;
    } catch (e) { return null; }
  };
  window.__partMaterial = partMaterial;
  // isopropyl alcohol (IPA) and/or a Scotch-Brite pad, depending on the metal, and then a wipe; and a search to double-check the material
  const CLEAN_ADVICE = {
    steel: ['steel', '\nFor steel: wipe it with isopropyl alcohol (IPA) on a lint-free cloth.\nFor oil, a burr or light rust, rub it first with a fine Scotch-Brite pad, then wipe it with IPA.'],
    gage: ['gage blocks', '\nThis is a lapped gage block, so use IPA on a lint-free cloth only.\nNever use a Scotch-Brite pad on it: it scratches the lapped faces.'],
    aluminum: ['aluminum', '\nFor aluminum: wipe it with IPA on a lint-free cloth. It’s soft, so that’s usually enough.\nFor stuck-on residue, go gently over it with a fine (white or gray) Scotch-Brite pad, then wipe with IPA. A coarse pad would scratch it.'],
    brass: ['brass', '\nFor brass: wipe it with IPA on a lint-free cloth.\nA fine Scotch-Brite pad lifts tarnish and fingerprints; wipe it with IPA again afterward.']
  };
  const cleanAdvice = () => {
    const k = partMaterial(), a = k && CLEAN_ADVICE[k];
    if (!a) return '\nCleaning a different material? IPA on a lint-free cloth is the usual first step. Not sure what suits yours? Search the web for “how to clean your material before measuring” just in case.';
    return a[1] + '\nThen wipe it dry with a clean lint-free cloth.\nNot sure about your ' + (k === 'gage' ? 'gage block’s' : a[0]) + ' type? Search the web for “how to clean ' + a[0] + ' before measuring” just in case.';
  };
  // (the height gage points at the top of the part, the face the scriber will land on, and its picture shows the scriber over the part)
  const CLEAN_PART = () => Object.assign({ view: 'iso', next: 'Next', title: 'Clean the part too', paper: true, partClean: true, text: () => WIPE_PART[tool] + cleanAdvice() + (window.__gdRich ? PART_PAPER : '') }, tool === 'height' ? { spot: 'Top of the part', box: [260, 150] } : { target: '#view' });
  // "Look around" moves on by itself once the view has been dragged round a little (or Next is pressed)
  let looked = 0;
  const LOOK = what => ({ target: '#view', drag: 'look', next: 'Next', enter: () => { looked = 0; }, waitFor: () => looked >= 1, title: 'Look around', text: `Get your bearings on the ${what} before reading it.\nJust a tiny nudge: drag on an empty spot.\nScroll if you want to zoom.\nThe camera buttons up top reset the view any time.` });
  // the vernier caliper and height gage read inches or millimeters, so their walkthrough starts by asking
  // which; the other tools read inches, and the walkthrough simply switches them to inches
  const CHOOSE = { choose: [['in', 'Inches'], ['mm', 'Millimeters']], title: 'Inches or millimeters?', text: 'Which scale do you want to learn?\nPick one. You can run <b>How do I use it?</b> again for the other any time.' };
  const nowMM = (id, pre) => val(id) ? `\n\u200c${pre || 'Here that’s'} <b>${val(id)} mm</b>.` : '';
  // once the walkthrough is done: the quicker ways, next time (dragging the part in and out, Auto measure),
  // pointing at the Auto measure button where the tool has one
  const SHORTCUTS = {
    cal: 'Press <b>Auto measure</b>, the lit button.\nIt opens the jaws, then closes them gently on the part for you.',
    mic: 'Drag the part in and out yourself.\nWhatever feature sits under the spindle gets measured.\nOr press <b>Auto measure</b>, the lit button. It slides the part in and closes on it with the ratchet.',
    depth: 'Drag the part in and out under the base yourself.\nThe micrometer lifts out of the way, then seats back down.\nOr press <b>Auto measure</b>, the lit button. It does all of it for you.',
    height: 'Drag the part in and out under the scriber yourself.\nThe scriber lifts clear, and the face it will land on turns green.'
  };
  const SHORT = k => ({ target: '#autoBtn, #view', title: k === 'cal' || k === 'height' ? 'A shortcut for next time' : 'Two shortcuts for next time', text: SHORTCUTS[k] });
  // the last word before practice: nobody hits the exact value every time, and that is what tolerances are for
  const TOLERANCE = { title: 'Perfect isn’t the goal', text: 'One more thing worth knowing.\nYou won’t get exactly the same number every time you measure, and that’s normal.\nParts, tools and hands all vary a little, so slightly different readings don’t mean you did it wrong.\nGood news: that’s exactly why tolerances exist. A tolerance just tells you how far off is still good enough.' };
  // the last word on every tool: the simulator is no substitute for the real thing
  const REAL = { dial: 'a pair of dial calipers', vern: 'a pair of vernier calipers', mic: 'an outside micrometer', depth: 'a depth micrometer', height: 'a height gage' };
  const NL_REAL = '\nEven though you can practice with this, I recommend you also get a feel for what it’s like to use ' + REAL[tool] + ' in real life.\nThis will give you an idea, but using the tools in real life will give you the experience.';
  const PRACTICE = { target: '#practiceBtn', title: 'Now try one yourself', text: () => 'Click <b>Practice</b>.\nThe answers hide and you do the reading.\nSlip up? That’s normal. It shows you why, and that’s how it sticks.\nYou can run <b>How do I use it?</b> again any time.' + NL_REAL };
  // the jaws or rod close on the part by hand: which way to roll the thumb wheel depends on the part
  const wheelWay = () => { const h = val('fH'); return /open/.test(h) ? ['right', 'open the jaws'] : /extend/.test(h) ? ['right', 'run the depth rod out'] : ['left', 'close the jaws']; };
  const BY_HAND_CAL = { spot: 'Thumb wheel', box: [300, 200], view: 'iso', title: 'Close it on the part by hand', byHand: true, dir: () => wheelWay()[0], drag: true,
    enter: () => { const o1 = partList && [...partList.options].find(o => o.value && o.value !== 'none'); if (partList && partList.value === 'none' && o1) pick(partList.id, o1.value); },
    text: () => `The part’s in place.\nWatch the hand. Press on the thumb wheel where the ring pulses.\nHold the button and drag ${wheelWay()[0]} along the arrow to ${wheelWay()[1]} until they touch the part.\nHold <b>Shift</b> to ease it in gently.`,
    waitFor: () => touching[tool]() };

  // is the lowest value really the lowest value? (the caliper reads 0, the micrometer its frame size)
  // Only the line that fits right now is shown: at zero it says so (no "not on 0?" tip), a long way off it says to close up,
  // and only a hair off does the fix-it tip (the `hint`) appear. zeroBad also keeps the cheerful closing line off while it is not at zero.
  let zeroBad = false;
  const zeroNote = hint => {
    zeroBad = false;
    const lcd = val('lcd'), v = parseFloat(lcd), base = $('vBase') ? parseFloat(val('vBase')) : 0, tip = hint ? '\n\u200c' + hint : '';
    if (isNaN(v)) return tip;
    if (Math.abs(v - base) < 1e-9) return '\n\u200c<b>It reads ' + lcd + ' with nothing in it. Perfect, you’re good to go.</b>';
    zeroBad = true;
    return Math.abs(v - base) > (/mm/.test(lcd) ? 0.5 : 0.02)
      ? '\n\u200cRight now it reads <b>' + lcd + '</b>: it isn’t closed all the way yet. Close it up and see if it lands on the lowest value.'
      : '\n\u200cRight now it reads <b>' + lcd + '</b>, a hair off the lowest value.' + (tip || ' Close it up gently and check again.');
  };

  // ---- Zero check by hand (dial, vernier, micrometer, depth micrometer): after the paper check the tool is opened a little, and the person has to
  // slide it back to its lowest value. A big green arrow runs from the slider's handle to the left end, a ring pulses round the slider, the card says
  // "Your turn" with the live reading, and "Show me how" slides it for them. Skipping the step closes it for them.
  let zeroArmed = false, slideArrow = null;
  const hasSlide = () => !!($('slider') && $('closeBtn'));
  const setSlider = v => { const sl = $('slider'); if (!sl) return; sl.value = v; sl.dispatchEvent(new Event('input', { bubbles: true })); sl.dispatchEvent(new Event('change', { bubbles: true })); };
  const openForZero = (s, alive) => {
    const sl = $('slider'); if (!sl){ zeroArmed = true; s.armed = true; return; }
    setSlider(Math.round((+sl.max || 1000) * 0.17));
    setTimeout(() => { if (alive()){ zeroArmed = true; s.armed = true; } }, 900);
  };
  // (the hint is on the 3D tool only: the hand-drag demo on its thumb wheel or ratchet stop, and, once it is closed, a green check right there on the tool)
  const hideSlideArrow = () => { if (slideArrow){ slideArrow.remove(); slideArrow = null; } };
  const syncSlideArrow = () => {
    const s = STEPS[stepI], sp = s && s.zeroWait && s.armed && (s.zeroTest ? s.zeroTest() : isClosed()) && window.__guideSpot ? window.__guideSpot(s.spot) : null;
    if (!root || !sp) return hideSlideArrow();
    if (!slideArrow){
      slideArrow = document.createElement('div'); slideArrow.className = 'gd-zerook'; slideArrow.setAttribute('aria-hidden', 'true');
      slideArrow.style.cssText = 'position:fixed;z-index:2147482000;pointer-events:none;white-space:nowrap;padding:5px 13px;border-radius:999px;background:#14301f;color:#9be8b6;font:700 13px/1.3 Inter,sans-serif;border:2px solid #5fcf8a;box-shadow:0 0 14px rgba(95,207,138,.55)';
      root.appendChild(slideArrow);
    }
    slideArrow.textContent = s.zeroTest && $('lowerBtn') ? '✓ On the plate: it reads 0' : '✓ Closed: it reads ' + val('lcd');
    slideArrow.style.left = Math.round(sp.x - slideArrow.offsetWidth / 2) + 'px'; slideArrow.style.top = Math.round(sp.y - 64) + 'px';
  };
  // "Show me how": it slides it closed for them, slowly, while the arrow shows the way
  const showSlide = () => {
    const sl = $('slider'); if (!sl) return;
    const job = ++howJob, nav = navId, alive = () => root && navId === nav && howJob === job;
    const doEl = card.querySelector('.gd-do'), say = t => { doEl.hidden = false; doEl.querySelector('span').textContent = t; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      if (isClosed()){ say('Let’s open it a little first, so there is something to close…'); setSlider(Math.round((+sl.max || 1000) * 0.17)); await wait(1000); if (!alive()) return; }
      const v0 = +sl.value; say('Watch the tool: it closes all the way, down to its lowest value.');
      await wait(900); if (!alive()) return;
      for (let i = 1; i <= 30; i++){ setSlider(Math.round(v0 * (1 - i / 30))); await wait(55); if (!alive()) return; }
      setSlider(0);
    })();
  };
  // The zero check, by hand, on the 3D tool: it is opened a little, the hand shows where to press and which way to drag (the caliper's thumb wheel, or
  // the micrometer's ratchet stop), and the step waits until it really is closed. Only the lines that fit right now show: nothing while it opens, then the
  // instruction with the live reading, then "Closed: that is the zero".
  const ZERO_HAND = (kind, slide, fact, u) => {
    const hg = kind === 'height', tot = () => (u === 'mm' ? 'mTot' : 'iTot'), read = () => val(hg ? tot() : 'lcd'),
      done = () => hg ? Math.abs(parseFloat(val(tot()))) < 1e-9 : isClosed(),
      near = () => hg && Math.abs(parseFloat(val(tot()))) < (u === 'mm' ? 1.3 : 0.05);
    return Object.assign(
      kind === 'wheel' ? { spot: 'Thumb wheel', box: [300, 200], view: 'iso', dir: 'left', drag: true }
        : hg ? { spot: 'Slider', box: [260, 240], view: 'iso', refit: true, dir: 'y', drag: true }
        : { spot: 'Ratchet stop', box: [280, 220], view: 'iso', arrow3d: true, drag: true },
      { title: hg ? 'Bring it down to zero by hand' : 'Close it to zero by hand', zeroWait: true, holdMs: 2600, zeroTest: done,
        enter: s => {
          zeroArmed = false; s.armed = false; const nav = navId, alive = () => !!root && navId === nav;
          if (!hg) return openForZero(s, alive);
          const up = document.querySelector('[data-move="25.4"]'); if (up && done()) up.click();   // (the scriber goes up an inch, so there is something to bring down)
          const st = window.__hgt && window.__hgt.state; if (st && st.part){ const x0 = st.px, x1 = -250; (async () => { for (let i = 1; i <= 20 && alive(); i++){ st.px = x0 + (x1 - x0) * i / 20; st.partTarget = null; st.partGoal = null; await new Promise(r => setTimeout(r, 30)); } })(); }
          setTimeout(() => { if (alive()){ zeroArmed = true; s.armed = true; } }, 900);
        },
        waitFor: s => !!s.armed && done(),
        how: () => { if (!hg) return showSlide();
          const nav = navId, wait = ms => new Promise(r => setTimeout(r, ms));
          (async () => { const lb = $('lowerBtn'); if (lb && !lb.disabled) lb.click(); let last = null, still = 0; for (let i = 0; i < 70 && root && navId === nav; i++){ await wait(400); const v = val(tot()); if (done()) return; still = v === last ? still + 1 : 0; last = v; if (still >= 3) break; } if (root && navId === nav && !done() && $('zeroBtn')) $('zeroBtn').click(); })(); },
        text: () => {
          if (!zeroArmed) return slide;
          if (done()) return '\u200c<b>On the plate. It reads ' + read() + ': that’s the zero.</b>\n' + fact;
          zeroBad = true;
          return slide + '\n\u200cRight now it reads <b>' + read() + '</b>.' + (near() ? '\n\u200cOn the plate but not on 0? Use the zero adjustment.' : '') + '\n' + fact;
        } });
  };

  // "Show me how" for "Not on 0?": the bezel is turned by its own slider, so the face turns round until the needle is on 0.
  // With the dial already on 0 it is turned off a little first, so there is something to put right.
  let howJob = 0;
  // The arrow that shows which way to turn the bezel, drawn round the dial on the screen (clockwise or counterclockwise) with how much to turn it.
  let bezArrow = null;
  const hideBezArrow = () => { if (bezArrow){ bezArrow.remove(); bezArrow = null; } };
  const showBezArrow = (cw, text) => {
    hideBezArrow();
    const dd = window.__guideDial && window.__guideDial(), sp = dd || (window.__guideSpot && window.__guideSpot('dial')), v = $('view'), vr = v && v.getBoundingClientRect(); if (!sp || !vr || !root) return;
    const r = dd ? Math.max(40, Math.min(dd.r * 0.8, 150)) : Math.max(46, Math.min(vr.width, vr.height) * 0.13);
    bezArrow = document.createElement('div'); bezArrow.className = 'gd-bezarrow'; bezArrow.setAttribute('aria-hidden', 'true');
    bezArrow.style.cssText = 'position:fixed;z-index:2147482000;pointer-events:none;left:' + (sp.x - r - 6) + 'px;top:' + (sp.y - r - 6) + 'px;width:' + (2*r + 12) + 'px;height:' + (2*r + 12) + 'px';
    const c = r + 6, a0 = -2.2, a1 = 0.9, ex = c + r*Math.cos(a1), ey = c + r*Math.sin(a1), tx = -Math.sin(a1), ty = Math.cos(a1);   // (an arc that runs clockwise on screen, its head at the end)
    bezArrow.innerHTML = '<svg width="100%" height="100%" viewBox="0 0 ' + (2*c) + ' ' + (2*c) + '" style="overflow:visible;' + (cw ? '' : 'transform:scaleX(-1)') + '"><path d="M' + (c + r*Math.cos(a0)) + ' ' + (c + r*Math.sin(a0)) + ' A' + r + ' ' + r + ' 0 0 1 ' + ex + ' ' + ey + '" fill="none" stroke="#5fcf8a" stroke-width="5" stroke-linecap="round" opacity=".95"/><polygon points="' + (ex + tx*12) + ',' + (ey + ty*12) + ' ' + (ex - ty*9 - tx*4) + ',' + (ey + tx*9 - ty*4) + ' ' + (ex + ty*9 - tx*4) + ',' + (ey - tx*9 - ty*4) + '" fill="#5fcf8a"/></svg>'
      + '<span style="position:absolute;left:50%;top:100%;transform:translate(-50%,6px);white-space:nowrap;padding:3px 9px;border-radius:999px;background:#14301f;color:#9be8b6;font:600 12px/1.3 Inter,sans-serif;border:1px solid #2f7a4d">' + text + '</span>';
    root.appendChild(bezArrow);
  };
  // "Show me how" for the dial: it looks at the dial, says which way to turn the bezel and how far (an arrow round the dial says it too), and then
  // really turns it, by its own slider, until the needle is on 0. With the dial already on 0 it is turned off a little first, so there is something to put right.
  const guidedBezel = (turnTo) => {
    const rng = $('bezelRange'); if (!rng) return;
    if ($('bezelLockBtn') && $('bezelLockBtn').getAttribute('aria-pressed') === 'true') $('bezelLockBtn').click();   // (a locked bezel won't turn)
    const job = ++howJob, nav = navId, alive = () => root && navId === nav && howJob === job;
    const doEl = card.querySelector('.gd-do'), say = t => { doEl.hidden = false; doEl.querySelector('span').textContent = t; };
    const wait = ms => new Promise(r => setTimeout(r, ms));
    (async () => {
      const dv = document.querySelector('#view [data-view="dial"]'); if (dv) dv.click();   // the camera comes in on the dial
      await wait(900); if (!alive()) return;
      if (+rng.value === 0){ say('Let’s nudge it off a little, the way a real one can drift…'); if (!await turnTo(6, 900, alive)) return; await wait(500); if (!alive()) return; }
      const v = +rng.value, n = Math.abs(v), cw = v > 0;   // (a positive offset has turned the face counterclockwise, so putting it right is clockwise)
      const mark = n === 1 ? '1 mark' : n + ' marks';
      say('The needle is ' + mark + ' ' + (cw ? 'past' : 'short of') + ' 0. Turning the bezel ' + (cw ? 'clockwise' : 'counterclockwise') + ' by ' + mark + ' puts it right.');
      showBezArrow(cw, (cw ? 'Clockwise' : 'Counterclockwise') + ' · ' + mark);
      await wait(1800); if (!alive()) return;
      if (!await turnTo(0, 2000, alive)) return;
      say('There. The needle is on 0 now, and good to go.'); await wait(1400); if (alive()) hideBezArrow();
    })();
  };
  const showBezel = () => { guidedBezel((to, ms, alive) => turnBezel(to, ms, alive)); };

  // "Turn the bezel to zero": with the jaws closed the needle must read exactly 0, so the person turns the bezel (its slider) until it does,
  // or presses "Zero the bezel" and watches the face turn round by itself. If the bezel happens to be on 0 already, it is turned off a
  // little first (the way a real one can drift), so there is something to put right.
  const needleZero = () => { const v = parseFloat(val('vC')); return !isNaN(v) && Math.abs(v) < 1e-9; };
  const turnBezel = (to, ms, alive) => new Promise(done => {
    const rng = $('bezelRange'); if (!rng) return done(false);
    const from = +rng.value, t0 = performance.now();
    const f = now => {
      if (!alive()) return done(false);
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      rng.value = Math.round(from + (to - from) * e); rng.dispatchEvent(new Event('input', { bubbles: true }));
      k < 1 ? requestAnimationFrame(f) : done(true);
    };
    requestAnimationFrame(f);
  });
  const unlockBezel = () => { if ($('bezelLockBtn') && $('bezelLockBtn').getAttribute('aria-pressed') === 'true') $('bezelLockBtn').click(); };   // (a locked bezel won't turn)
  const zeroBezel = () => { if (+($('bezelRange') || {}).value === 0){ const doEl = card.querySelector('.gd-do'); doEl.hidden = false; doEl.querySelector('span').textContent = 'Already dead on 0.'; return; } guidedBezel((to, ms, alive) => turnBezel(to, ms, alive)); };
  const BEZEL = { target: '#bezelRange', view: 'dial', title: 'Turn the bezel to zero', howLabel: 'Zero the bezel', how: zeroBezel,
    enter: s => { s.stage = 0; s.nudged = false; s.asked = false; },
    text: s => 'The jaws are closed, so the needle has to read exactly 0.\n'
      + (s.stage ? (needleZero() && +($('bezelRange') || {}).value === 0
          ? 'It’s sitting right on 0. That’s exactly what we want.'
          : (s.nudged ? 'It has drifted a little, the way a real bezel can. ' : 'It isn’t quite on 0. ') + 'Turn the <b>bezel</b> until the needle is on 0: drag the <b>Bezel offset</b> slider and watch the dial face turn.\nOr press <b>Zero the bezel</b> and watch it done for you.')
        : 'Watching the jaws close…') + (s.stage && !needleZero() ? now('vC') : ''),
    waitFor: s => {
      const r = $('bezelRange'); if (!r) return true;
      if (!s.stage){
        if (!isClosed()){ if (!s.asked || Date.now() - s.askedAt > 4800){ s.asked = true; s.askedAt = Date.now(); ensureClosed(); } return false; }   // (asks again if the jaws stopped short, as they can on a slow screen)
        s.stage = 1;
        if (+r.value === 0){ unlockBezel(); s.nudged = true; s.busy = true; const nav = navId; turnBezel(6, 900, () => root && navId === nav).then(() => { s.busy = false; }); }
        return false;
      }
      return !s.busy && needleZero() && +r.value === 0;
    } };

  const TOURS = {
    dial: [
      INTRO('dial caliper'),
      CLEAN('Start with a habit worth keeping: wipe the jaws’ contact points with a clean cloth.\nA little grit or oil there throws every reading off.',
        ''),
      ZERO_HAND('wheel', 'Now close it yourself, right here on the tool.\nWatch the hand: press on the thumb wheel where the ring pulses.\nHold the button and drag left along the arrow until the jaws are shut.', 'At the lowest value, the dial should read exactly 0.'),
      BEZEL,
      { spot: 'inch', view: 'scale', hl: 'inch', title: 'Zero on the beam', text: () => 'Jaws closed, so the slider edge sits right on the beam’s 0.\nNot a single inch number has been passed, so that’s zero whole inches.' + now('vA') },
      { spot: 'tenth', view: 'scale', hl: 'tenth', title: 'Zero on the hundred-thou lines', text: () => 'Not a single hundred-thou line has been passed either.\nZero lines means zero hundred thou.' + now('vB') },
      { spot: 'dial', view: 'dial', hl: 'dial', title: 'Zero on the dial', text: () => 'The needle points straight at 0.\nIf yours ever drifts, turn the bezel to bring it back.' + now('vC') },
      { target: '#flat', title: 'Zero on the flat view', text: MINIMAP_NOTE + '\nIt agrees with the tool: the beam shows the slider edge on 0, and the needle sits on 0 too.' },
      { target: '#reading .bd', title: 'Zero all the way round', text: () => 'Every card reads zero as well.' + now('vT', 'The reading is') + '\nThat’s a tool you can trust.\nNow you’re ready to measure.' },
      PART('.sample-sec .dd, #sampleSel'),
      CLEAN_PART(),
      BY_HAND_CAL,
      LOOK('caliper'),
      { spot: 'inch', view: 'scale', hl: 'inch', flat: 'the inch number', title: 'Read the inch number', text: () => 'The camera’s on the beam now.\nLook for the last whole-inch number the slider edge has passed.\nNot the next one: only a number it has already passed counts.\nIt’s outlined.' + now('vA') },
      { spot: 'tenth', view: 'scale', hl: 'tenth', flat: 'the last hundred-thou line', title: 'Count the hundred-thou lines', text: () => 'Next, the lines after that number.\nEach line is a hundred thou (0.100″).\nCount the ones the slider edge has passed. The last one is lit up.' + now('vB') },
      { spot: 'dial', view: 'dial', hl: 'dial', flat: 'the dial mark under the needle', title: 'Read the dial', text: () => 'Each mark on the dial is one thou (0.001″).\nThe mark under the needle is lit.' + past('vC', 10, 'The needle') + now('vC') },
      { target: '#reading .bd', title: 'Add them up', text: () => 'Inches + hundred thou + dial = the reading.\nThese cards do the adding, so you can check yourself.' + now('vT', 'This one reads') },
      SHORT('cal'),
      TOLERANCE,
      PRACTICE
    ],
    vern: u => [
      CHOOSE,
      INTRO('vernier caliper'),
      CLEAN('Start with a habit worth keeping: wipe the jaws’ contact points with a clean cloth.\nA little grit or oil there throws every reading off.',
        ''),
      ZERO_HAND('wheel', 'Now close it yourself, right here on the tool.\nWatch the hand: press on the thumb wheel where the ring pulses.\nHold the button and drag left along the arrow until the jaws are shut.', 'At the lowest value, the vernier’s 0 should sit right on the beam’s 0.\nThe reading should be 0 and nothing else.'),
      { spot: 'inch', view: 'scale', hl: 'inch', title: 'Zero on the beam', text: () => 'Jaws closed, so the vernier’s 0 sits right on the beam’s 0.\nNot a single ' + (u === 'mm' ? 'centimeter' : 'inch') + ' number has been passed.' + (u === 'mm' ? nowMM : now)('vA') },
      { spot: 'vern', view: 'dial', hl: 'vern', title: 'Zero on the vernier', text: () => 'Up close, its 0 line meets the beam’s 0 line exactly.\nThat’s the line that lines up, so there is nothing to add from the vernier.' + (u === 'mm' ? nowMM : now)('vV') },
      { target: '#flat', title: 'Zero on the flat view', text: MINIMAP_NOTE + '\nIt agrees with the tool: the vernier’s 0 sits right on the beam’s 0, and the magnifier shows it up close.' },
      { target: '#reading .bd', title: 'Zero all the way round', text: () => 'Every card reads zero as well.' + (u === 'mm' ? nowMM : now)('vT', 'The reading is') + '\nThat’s a tool you can trust.\nNow you’re ready to measure.' },
      PART('.sample-sec .dd, #sampleSel'),
      CLEAN_PART(),
      BY_HAND_CAL,
      LOOK('caliper'),
      ...(u === 'mm' ? [
        { spot: 'inch', view: 'scale', hl: 'inch', flat: 'the centimeter number', title: 'Read the centimeter number', text: () => 'Millimeters are along the top edge.\nLook for the last centimeter number the top vernier’s 0 has passed.\nIt’s outlined. Each number is 10 mm.' + nowMM('vA') },
        { spot: 'tenth', view: 'scale', hl: 'tenth', flat: 'the last millimeter line', title: 'Count the millimeter lines', text: () => 'Next, the lines after that number.\nEach line is 1 mm.\nCount the ones the top vernier’s 0 has passed.' + nowMM('vB') },
        { spot: 'vern', view: 'scale', hl: 'vern', flat: 'the vernier line that lines up', loupe: 'loupe', title: 'Find the line that lines up', text: () => 'Look for the one top-vernier line that meets a beam line exactly.\nEach vernier line is 0.05 mm, and its numbers 1 to 10 count tenths of a millimeter.' + nowMM('vV') },
        { target: '#reading .bd', title: 'Add them up', text: () => 'Centimeters + millimeter lines + vernier (0.05 mm per line) = the reading in millimeters.' + nowMM('vT', 'This one reads') }
      ] : [
        { spot: 'inch', view: 'scale', hl: 'inch', flat: 'the inch number', title: 'Read the inch number', text: () => 'The camera’s on the beam now.\nLook for the last whole-inch number the vernier’s 0 has passed.\nIt’s outlined.' + now('vA') },
        { spot: 'tenth', view: 'scale', hl: 'tenth', flat: 'the last hundred-thou digit', title: 'Read the hundred-thou digit', text: () => 'Next, the small digits on the beam.\nEach digit is a hundred thou (0.100″).\nLook for the last one the vernier’s 0 has passed. It’s lit.' + now('vB') },
        { spot: 'sub', view: 'scale', hl: 'sub', flat: 'the last 25-thou line', title: 'Count the 25-thou lines', text: () => 'Now the short lines after that digit.\nEach line is 25 thou (0.025″).\nCount the ones the vernier’s 0 has passed.' + now('vS') },
        { spot: 'vern', view: 'dial', hl: 'vern', flat: 'the vernier line that lines up', loupe: 'loupe', title: 'Find the line that lines up', text: () => 'Now close up on the vernier.\nLook for the one vernier line that meets a beam line exactly.\nEach vernier line is a single thou (0.001″), and its number is how many thou to add.' + now('vV') },
        { target: '#reading .bd', title: 'Add them up', text: () => 'Inches + hundred thou + 25-thou lines + vernier = the reading.' + now('vT', 'This one reads') }
      ]),
      SHORT('cal'),
      TOLERANCE,
      PRACTICE
    ],
    mic: [
      INTRO('outside micrometer'),
      CLEAN('Start with a habit worth keeping: wipe the two contact points, the anvil and spindle faces, with a clean cloth.\nEven a speck of grit changes the reading.',
        ''),
      ZERO_HAND('ratchet', 'Now close it yourself, right here on the tool.\nWatch the hand: press on the ratchet stop where the ring pulses.\nHold the button and circle the way the arrow goes until the spindle is shut and the ratchet clicks.', 'Closed, it should read exactly the start of its range.\nThat’s 0.0000″ on the 0–1″ micrometer. A bigger frame is closed on its setting standard instead, and should read that standard’s size.'),
      { spot: 'a', view: 'scale', hl: 'num', title: 'Zero on the sleeve', text: () => 'Spindle closed, so the thimble’s edge sits right at the start of the sleeve.\nNothing on the sleeve has been uncovered yet.' + now('vA') },
      { spot: 'c', view: 'scale', hl: 'thimble', title: 'Zero on the thimble', text: () => 'Its 0 line sits right on the index line.\nThat’s the zero.' + now('vC') },
      { spot: 'vernSpan', flatKey: 'd', view: 'vernier', frame: ['d'], refit: true, hl: 'vernier', title: 'Zero on the vernier', text: () => 'Its 0 line lines up with a thimble line.\nThat’s zero tenths to add.' + now('vD') },
      { target: '#flat', title: 'Zero on the flat view', text: MINIMAP_NOTE + '\nIt agrees with the tool: the sleeve, the thimble and the vernier all sit on their lowest marks.' },
      { target: '#reading .bd', title: 'Zero all the way round', text: () => 'The cards agree too.\nThe reading is the frame size and nothing more.' + now('vT', 'Here that’s') + '\nThat’s a micrometer you can trust.' },
      PART('section:has(#sampleSel) .dd, #sampleSel'),
      CLEAN_PART(),
      { target: '[aria-label="Frame size"]', view: 'iso', next: 'Next', title: 'Check its range', text: () => 'One last check before you measure: how far this micrometer can reach.\nThis frame is the <b>' + (val('brand') || '0–1″') + '</b> one, so it only measures a part between those sizes.\nBigger than that? Pick the next frame up: <b>1–2″</b>, <b>2–3″</b> and so on.\nA part outside the range gives a wrong reading, or none at all.\nNot sure how big it is? Check it roughly with a caliper first.' },
      { target: '#view', view: 'iso', hands: true, next: 'Next', title: 'How to hold it', text: () => window.__guideHandsOption && window.__guideHandsOption() === 2
        ? 'Hold the micrometer in your right hand.\nThe frame rests in your palm, and your other fingers wrap round it.\nYour thumb and first finger reach up to the <b>ratchet</b>.\nHold the part in your left hand, between the faces.\nKeep it quick and light: warm hands make the steel grow.'
        : 'Rest the frame in your left palm, with your fingers curled round the back of it.\nTurn the <b>ratchet</b> with the thumb, first finger and middle finger of your right hand.\nTuck the other two fingers into your palm.\nUse the ratchet, not the thimble: it clicks when the pressure is right.\nKeep it quick and light: warm hands make the steel grow.' },
      Object.assign({ spot: 'Ratchet stop', box: [280, 220], view: 'iso', arrow3d: true, drag: true, byHand: true, title: 'Close it on the part by hand',
        text: 'The part slides in between the anvil and spindle for you.\nNow watch the hand. Press on the ratchet stop where the ring pulses.\nHold the button and circle the way the arrow goes.\nClose the spindle on the part until the ratchet clicks.\nThat click is the right feel.' }, offThenOn()),
      LOOK('micrometer'),
      { spot: 'a', view: 'scale', hl: 'num', flat: 'the sleeve number', title: 'Read the sleeve number', text: () => 'The camera’s on the sleeve now.\nLook for the last number the thimble has uncovered.\nEach number is a hundred thou (0.100″).' + now('vA') },
      { spot: 'b', view: 'scale', hl: 'line', flat: 'the last sleeve line', title: 'Count the sleeve lines', text: () => 'Next, the small lines past that number.\nEach line adds 25 thou (0.025″).\nCount the ones the thimble has uncovered.' + now('vB') },
      { spot: 'c', view: 'scale', hl: 'thimble', flat: 'the thimble mark on or just below the index line', title: 'Read the thimble', text: () => 'Follow the index line, the long one along the sleeve, across onto the thimble.\nTake the mark that sits on it, or the nearest one below it.\nA mark above the line hasn’t reached it yet, so skip it.\nEach thimble mark adds one thou (0.001″).' + past('vC', 5, 'The mark') + now('vC') },
      { spot: 'vernSpan', flatKey: 'd', view: 'vernier', frame: ['d'], refit: true, hl: 'vernier', flat: 'the vernier line that lines up with a thimble line', title: 'Find the vernier line',
        text: () => 'Almost there.\nLook for the one vernier line that lines up with a thimble line.\nThe two run on as one straight line.\nIts number is how many tenths to add, 0.0001″ each.' + now('vD') },
      { target: '#reading .bd', title: 'Add them up', text: () => 'Frame size + sleeve number + sleeve lines + thimble + vernier = the reading.' + now('vT', 'This one reads') },
      SHORT('mic'),
      TOLERANCE,
      PRACTICE
    ],
    depth: [
      INTRO('depth micrometer'),
      CLEAN('Start with a habit worth keeping: wipe the base and the rod’s end face, the two contact points, with a clean cloth.\nA little grit there throws every reading off.',
        ''),
      ZERO_HAND('ratchet', 'Now wind the rod in yourself, right here on the tool.\nWatch the hand: press on the ratchet stop where the ring pulses.\nHold the button and circle the way the arrow goes until the rod sits flush with the base.', 'Set the base flat on a clean surface.\nAt that lowest value, it should read exactly 0.\nA longer rod is checked with the base on two equal gage blocks the size of the rod’s starting length.'),
      { spot: 'c', view: 'scale', hl: 'thimble', title: 'Zero on the thimble', text: () => 'The rod is flush with the base, so the thimble’s 0 line sits right on the center line.\nThat’s the zero.' + now('vC') },
      { target: '#flat', title: 'Zero on the flat view', text: MINIMAP_NOTE + '\nIt agrees with the tool: the thimble’s 0 line sits right on the center line.' },
      { target: '#reading .bd', title: 'Zero all the way round', text: () => 'Every card reads zero as well.' + now('vT', 'The reading is') + '\nThat’s a tool you can trust.\nNow you’re ready to measure.' },
      PART('section:has(#sampleSel) .dd, #sampleSel'),
      CLEAN_PART(),
      Object.assign({ spot: 'Ratchet stop', box: [280, 220], view: 'iso', arrow3d: true, drag: true, byHand: true, title: 'Run the rod down by hand',
        text: 'The part slides under the base, and the base sits down on it.\nNow watch the hand. Press on the ratchet stop where the ring pulses.\nHold the button and circle the way the arrow goes.\nRun the rod down until it lands on the floor and the ratchet clicks.\nOn a real one, hold the base down firmly with your fingers: the rod can lift it, and then the depth reads too deep.' }, offThenOn()),
      LOOK('micrometer'),
      { spot: 'nextNum', view: 'scale', flat: 'the first number showing below the thimble', title: 'Find the first number you can see', text: () => {
        const a = depA(), n = a == null ? null : a + 1;
        return 'The thimble hides part of the sleeve on a depth mic.\nThat’s normal: a depth mic reads backward, so work from the numbers you can see.\nFind the first number showing below the thimble’s edge'
          + (n == null ? '.\nThe number just above it is hidden, so the hundred thou is one less.'
            : n === 10 ? `: there isn’t one, because “9” is the last number on the sleeve.\nSo “9” is the hidden one, and the hundred thou is <b>${a}</b>, or ${a * 100} thou.`
            : `: <b>“${n}”</b>.\nThe number above it is hidden, so the hundred thou is one less: <b>${a}</b>, or ${a * 100} thou.`);
      } },
      { spot: 'openLines', view: 'scale', flat: 'the group of lines still showing between the thimble and that number', title: 'Count the lines you can see', text: () => {
        const b = depB();
        return 'The small lines you can still see sit between the thimble’s edge and that number.\nThree lines fit in that gap, 25 thou (0.025″) each.\nSo the thimble has covered 3 minus the ones you see.'
          + (b == null ? '' : `\nHere you see <b>${3 - b}</b>, so it has covered <b>${b}</b>: ${b * 25} thou.`);
      } },
      { spot: 'c', view: 'scale', hl: 'thimble', flat: 'the thimble line on the center line', title: 'Read the thimble', text: () => 'Find the thimble line that sits on the center line.\nEach line is one thou (0.001″).' + past('vC', 5, 'The line') + now('vC') },
      { target: '#reading .bd', title: 'Add them up', text: () => 'Rod size + hundred thou (first number you see − 1) + 25-thou lines (3 − lines you see) + thimble = the reading.' + now('vT', 'This one reads') },
      SHORT('depth'),
      TOLERANCE,
      PRACTICE
    ],
    height: u => [
      CHOOSE,
      INTRO('height gage'),
      CLEAN('Start with a habit worth keeping: wipe the scriber, the base and the plate with a clean cloth.\nA little grit under either one throws the zero off.',
        '', { target: '#view', view: 'iso', refit: true }),
      ZERO_HAND('height', 'Now bring it down yourself, right here on the tool.\nWatch the hand: press on the slider where the ring pulses.\nHold the button and drag down the beam along the arrow until the scriber rests on the plate.', 'At the lowest value, it should read exactly 0.\nNot on 0? That’s a common one. Use the zero adjustment.', u),
      ...(u === 'mm' ? [
        { spot: 'mvernLine', side: 'left', box: [180, 90], frame: ['mvernZero', 'mvernEnd', 'mvernLine'], hl: 'mvern', title: 'Zero on the vernier', text: () => 'Scriber on the plate, so the vernier’s 0 line meets the main scale’s 0 line.\nThat’s the zero.' + nowMM('mVern') },
        { target: '#flat', title: 'Zero on the flat view', text: MINIMAP_NOTE + '\nIt agrees with the tool: the vernier’s 0 sits right on the main scale’s 0.' },
        { target: '#reading .rgroup ~ .rgroup', title: 'Zero all the way round', text: () => 'The readout says zero too.' + nowMM('mTot', 'The reading is') + '\nThat’s a gage you can trust.\nNow you’re ready to measure.' },
      ] : [
        { spot: 'vernLine', side: 'right', box: [180, 90], frame: ['vernZero', 'vernEnd', 'vernLine'], hl: 'ivern', title: 'Zero on the vernier', text: () => 'Scriber on the plate, so the vernier’s 0 line meets the main scale’s 0 line.\nThat’s the zero.' + now('iVern') },
        { target: '#flat', title: 'Zero on the flat view', text: MINIMAP_NOTE + '\nIt agrees with the tool: the vernier’s 0 sits right on the main scale’s 0.' },
        { target: '#reading .rgroup', title: 'Zero all the way round', text: () => 'The readout says zero too.' + now('iTot', 'The reading is') + '\nThat’s a gage you can trust.\nNow you’re ready to measure.' },
      ]),
      PART('section:has(#partSel) .dd, #partSel'),
      CLEAN_PART(),
      { spot: 'Slider clamp', box: [200, 150], view: 'iso', next: 'Next', phase: 'prep', title: 'Meet the slider clamp',
        text: () => 'The knurled screw on the slider’s side is the <b>slider clamp</b>. Loose, the slider glides along the beam. Tight, it stays exactly where you left it.\nTurn a clamp clockwise to tighten it and counterclockwise to loosen it. A tight clamp turns <b>red</b> on the screen.' },
      { spot: 'Fine-feed clamp', box: [200, 150], view: 'iso', next: 'Next', phase: 'prep', title: 'Meet the fine-feed clamp',
        text: () => 'The knurled screw above it, on the fine-feed unit, is the <b>fine-feed clamp</b>. It locks that unit to the beam.\nTight, the fine-feed nut can walk the slider. Loose, the unit moves freely with the slider.\nIt turns <b>red</b> when tight, just like the slider clamp.\nBoth clamps should be loose to move the slider freely.' },
      { spot: 'Fine-feed nut', box: [200, 150], view: 'iso', next: 'Next', phase: 'prep', title: 'Meet the fine-feed nut',
        text: () => 'The round nut on top is the <b>fine-feed nut</b>. It is for the last little bit of the way.\nFirst tighten the fine-feed clamp and make sure the slider clamp is loose. Then every turn of the nut walks the slider ' + (u === 'mm' ? '0.5 mm' : '0.020″') + ' up or down, slowly and steadily.\nClockwise walks the slider down, counterclockwise walks it up.\nNothing about the nut is rushed. Small, smooth turns are what it likes.' },
      { spot: 'Slider', box: [240, 200], view: 'iso', next: 'Next', phase: 'prep', title: 'Moving the slider',
        text: () => 'Loosen both clamps, then hold the slider by its body, not by the scriber or a clamp.\nSlide it along the beam in one smooth motion, keeping the base flat on the plate.\nStop a little short of the part. Closing the last bit with a rush is how a scriber gets bumped.\nThen tighten the fine-feed clamp and creep up on the part with the nut.\nWhen the reading is where you want it, tighten the slider clamp so it can’t drift.' },
      Object.assign({ spot: 'Slider', box: [260, 240], view: 'iso', refit: true, dir: 'y', drag: true, byHand: true, title: 'Bring the scriber down by hand',
        text: 'The part slides under the scriber for you.\nNow watch the hand. Press on the slider where the ring pulses.\nHold the button and drag down the beam along the arrow.\nStop when the scriber rests on the part’s face.' }, offThenOn()),
      LOOK('height gage'),
      // the card sits on the other scale's side of the beam: on the inch side while millimeters are read, and on
      // the metric side while inches are, so it never covers the scale being read
      ...(u === 'mm' ? [
        { spot: 'mmNum', side: 'left', box: [150, 110], flat: 'the centimeter number', frame: ['mmNum', 'mvernZero'], title: 'Find the centimeter mark', text: () => {
          const v = parseFloat(val('mMain'));
          return 'Look at the metric scale on the beam, on the right.\nThe big numbers are centimeters, 10 mm each.\nLook for the last one at or below the vernier’s 0'
            + (isNaN(v) ? '.' : `: <b>${Math.floor(v/10)} cm</b>, which is ${Math.floor(v/10)*10} mm.\nWhy ${Math.floor(v/10)} and not ${Math.floor(v/10) + 1}? The vernier’s 0 hasn’t reached the ${Math.floor(v/10) + 1} yet, so only ${Math.floor(v/10)} whole centimeters have been passed. The numbers above it are still ahead, so always take the one at or below.`);
        } },
        { spot: 'mmLine', side: 'left', box: [150, 90], flat: 'the main-scale line at or below the vernier’s 0', frame: ['mmLine', 'mvernZero'], hl: 'mmain', title: 'Find the main-scale line', text: () => {
          const v = parseFloat(val('mMain'));
          return 'Now go up from that number.\nLook for the last main-scale line at or below the vernier’s 0.\nEach line is one millimeter.\nNot the next line up: the vernier’s 0 hasn’t reached it yet, so it isn’t counted.'
            + (isNaN(v) ? '' : `\nHere it’s ${Math.round(v) % 10} line${Math.round(v) % 10 === 1 ? '' : 's'} past the ${Math.floor(v/10)}: <b>${Math.round(v)} mm</b>.`);
        } },
        { spot: 'mvernLine', side: 'left', box: [180, 90], flat: 'the vernier line that lines up', loupe: 'loupeMm', zoom: true, frame: ['mvernLine', 'mmLine'], hl: 'mvern', title: 'Find the line that lines up', text: () => 'Now the vernier scale.\nLook for the one vernier line that meets a main-scale line exactly.\nEach vernier line is 0.02 mm, and its big numbers count tenths of a millimeter.' + nowMM('mVern') },
        { target: '#reading .rgroup ~ .rgroup', title: 'Add them up', text: () => 'Centimeters + millimeter lines + vernier (0.02 mm per line) = the reading in millimeters.' + nowMM('mTot', 'This one reads') }
      ] : [
        { spot: 'inchNum', side: 'right', box: [150, 110], flat: 'the inch number', frame: ['inchNum', 'vernZero'], title: 'Find the inch mark', text: () => {
          const v = parseFloat(val('iMain'));
          return 'Look at the inch scale on the beam, on the left.\nThe big numbers are whole inches.\nLook for the last one at or below the vernier’s 0'
            + (isNaN(v) ? '.' : `: <b>${Math.floor(v)}″</b>.\nWhy ${Math.floor(v)}″ and not ${Math.floor(v) + 1}″? The vernier’s 0 hasn’t reached the ${Math.floor(v) + 1} yet, so only ${Math.floor(v)} whole inches have been passed. The numbers above it are still ahead, so always take the one at or below.`);
        } },
        { spot: 'mainLine', side: 'right', box: [150, 90], flat: 'the main-scale line at or below the vernier’s 0', frame: ['mainLine', 'vernZero'], hl: 'imain', title: 'Find the main-scale line', text: () => {
          const v = parseFloat(val('iMain')), n = parseInt(val('iMainH'), 10);
          return 'Now go up from that number.\nLook for the last main-scale line at or below the vernier’s 0.\nEach line is 50 thou (0.050″).\nNot the next line up: the vernier’s 0 hasn’t reached it yet, so it isn’t counted.'
            + (isNaN(v) || isNaN(n) ? '' : `\nHere it’s ${n % 20} line${n % 20 === 1 ? '' : 's'} past the ${Math.floor(v)}: <b>${v.toFixed(3)}″</b>.`);
        } },
        { spot: 'vernLine', side: 'right', box: [180, 90], flat: 'the vernier line that lines up', loupe: 'loupeIn', zoom: true, frame: ['vernLine', 'mainLine'], hl: 'ivern', title: 'Find the line that lines up', text: () => 'Now the vernier scale.\nLook for the one vernier line that meets a main-scale line exactly.\nEach vernier line is a single thou (0.001″), and its number is how many thou to add.' + now('iVern') },
        { target: '#reading .rgroup', title: 'Add them up', text: () => 'Inch + main-scale lines + vernier = the reading in inches.' + now('iTot', 'This one reads') }
      ]),
      SHORT('height'),
      TOLERANCE,
      PRACTICE
    ]
  };
  // the steps in use: the vernier caliper and height gage build theirs for the unit picked at the start
  // After each reading step comes the same mark on the flat view (the scales drawn out flat in the corner, the
  // minimap), lit up in the same color, so what was read on the tool and what the flat view shows are plainly
  // one thing. The first of them says what every part of the flat view is; a vernier step also gets the
  // magnifier (the close-up of the lines that line up) explained, where the tool has one.
  const MINI = {
    dial: 'The flat view draws the scales out flat, so nothing curves away.\nThe strip on top is the beam at the slider edge, with its inch numbers and hundred-thou lines.\nUnder it is the dial, needle and all.',
    vern: 'The flat view draws the scales out flat, so nothing curves away.\nOn top is the beam with the vernier plate under its edge, just as on the tool.\nThe strip at the bottom is a magnifier on the lines round the vernier line that lines up.',
    mic: 'The flat view unrolls the sleeve and thimble, so nothing curves round out of sight.\nThe sleeve is on the left, with its numbers and lines along the index line and the vernier lines running up its left side.\nThe thimble marks run down the right.',
    depth: 'The flat view unrolls the sleeve and thimble, so nothing curves round out of sight.\nThe thimble is at the top, hiding part of the sleeve just as it does on the tool.\nThe sleeve numbers under it run toward the base.',
    height: 'The flat view draws the scales out flat.\nThe close-up at the top magnifies the vernier line that lines up, the inch row first and then the metric row.\nBelow it, the beam’s inch scale (left) and metric scale (right) run up the middle, with both verniers riding beside them.'
  };
  const LOUPES = {
    loupe: () => curUnit === 'mm' ? 'The strip along the bottom of the flat view shows the millimeter scale round the top vernier line that lines up, magnified.\nThe vernier’s lines are above the edge and the beam’s millimeter lines below.\nThe lit vernier line meets a beam line exactly, while the lines either side plainly miss.\nThat lit line is the one that counts, 0.05 mm per line.' + nowMM('vV')
      : 'The strip along the bottom of the flat view shows the lines round the one that lines up, magnified ten times.\nThe beam’s lines are above the edge and the vernier’s numbered lines below.\nThe lit vernier line meets a beam line exactly, while the lines either side plainly miss.\nThat lit line is the one that counts, one thou per line.' + now('vV'),
    loupeIn: () => 'At the top of the flat view, the inch vernier (the top row) is magnified.\nThe view is centered on the vernier line that meets a main-scale line.\nThat line is lit and labeled with the thou it adds, so you can see it meet exactly while its neighbors miss.' + now('iVern'),
    loupeMm: () => 'At the top of the flat view, the metric vernier (the lower row) is magnified.\nThe view is centered on the vernier line that meets a main-scale line.\nThat line is lit and labeled with what it adds, so you can see it meet exactly while its neighbors miss.' + nowMM('mVern')
  };
  // a mark that sits just past an edge of the flat view (it only draws so much round the reading) is shown by a
  // strip along that edge, and the card says so
  let flatEdge = '';
  const edgeNote = () => flatEdge === 'note' ? 'Here the number itself is just off the edge of the flat view, so the flat view says where it is, in the lit note.'
    : flatEdge ? `Here it sits just past the ${flatEdge} edge of the flat view, where the lit strip is. The scale carries on past it.` : '';
  // the first of these explains the flat view; the rest only point out the mark again, so the same explanation isn't read five times
  const FLAT = (s, first) => ({ flatSpot: s.flatKey || s.spot, target: '#flat', hl: s.hl, flatStep: true, title: first ? 'What the flat view shows' : 'Now on the flat view',
    text: () => [first ? MINI[tool] : '',
      flatEdge === 'note' ? '' : `Here’s ${s.flat} again, in the lit window${s.hl ? ' and in the same color' : ''}.`,
      edgeNote(),
      'Use it to check what you read on the tool.'].filter(Boolean).join('\n').replace(/  +/g, ' ') });
  const LOUPE = s => ({ flatSpot: s.loupe, target: '#flat', hl: s.hl, flatStep: true, title: tool === 'height' ? 'The close-up' : 'The magnifier', text: () => LOUPES[s.loupe]() });
  const STEPS = [];
  let curUnit = 'in';
  // <<NEWTOURS
  // ---- the optical comparator and the tri mic (src-tools/): their walkthroughs. Lines that start with a zero-width mark always show on the short card.
  const live = t => '\n‌' + t;
  // Tri Mic: before and during insertion the head must be square and centered; the view buttons (front, right, top) let the user check it from three sides
  const gvb = (k, t) => '<button type="button" class="gvb" data-gv="' + k + '" style="font:inherit;padding:1px 8px;border-radius:6px;border:1px solid #3a4766;background:#18203a;color:#cfe0ff;cursor:pointer">' + t + '</button>';
  const alignTxt = () => '\nWatch the three split views on the right: the head seen from the Front, the Right and the Top at the same moment. Each frame turns green with a check when the head stands square, before it goes in and while it does.';
  const alignShort = () => 'Check it square in all three split views: Front, Right and Top.';
  const secNote = () => { const b = window.__bore; return b && (b.S.secRing || b.S.secHole) ? '\nHeads up: the quarter cut out of the ring is for demonstration only, so you can see inside. The real ring is a full, solid ring.' : ''; };   // (the section view is on)
  const squareUp = () => { const b = window.__bore; if (!b) return; if (b.tri) b.tri(true); if (Math.abs(b.S.tilt) > 1e-6){ b.S.tilt = 0; const k = document.getElementById('kR'); if (k) k.value = 0; b.setT(b.S.t); } if (window.__goView) window.__goView('front'); };
  document.addEventListener('click', e => { const q = e.target.closest && e.target.closest('[data-gv]'); if (q && window.__goView) window.__goView(q.dataset.gv); });
  const pick = (id, v) => { const e = $(id); if (e){ e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
  const press = sel => { const e = document.querySelector(sel); if (!e) return; if (e.classList.contains('on') && e.parentElement && /Seg$/.test(e.parentElement.id || '')) return; e.click(); };   // (a choice that is already the chosen one is left alone: no click on a control that may be outside the lit window)
  // the Tri Mic demos wait only as long as the thing they wait for takes: poll every 30 ms and move on the moment it is true (never a fixed pause)
  // the thimble backs off, or the head goes deeper, in the 3D view itself (smooth, no hand on a control outside the lit window)
  const bTween = async (alive, from, to, ms, set) => { const t0 = performance.now(); for (;;){ if (!alive()) return; const u = Math.min(1, (performance.now() - t0) / ms), e = u * u * (3 - 2 * u); set(from + (to - from) * e); if (u >= 1) return; await new Promise(r => requestAnimationFrame(r)); } };
  const bBack = async alive => { const b = window.__bore, t0 = b.S.t; if (t0 > 0) await bTween(alive, t0, 0, 650, v => b.setT(v)); };
  const bDeep = async (alive, to) => { const dr = document.getElementById('dR'); if (!dr) return; await bTween(alive, +dr.value, to, 1100, v => { dr.value = Math.round(v); dr.dispatchEvent(new Event('input', { bubbles: true })); }); };
  const bUntil = (cond, ms) => new Promise(r => { const t0 = performance.now(), tk = () => { let ok = false; try { ok = !!cond(); } catch (e) {} if (ok || performance.now() - t0 > ms) r(ok); else setTimeout(tk, 30); }; tk(); });
  const cmpToEdge = async alive => { const c = window.__cmp, scr = $('scr'); if (!scr || !c) return; for (let k = 0; k < 4 && alive() && !c.S.onEdge; k++){ const x0 = c.S.x; let best = null; for (let d = -.4; d <= .4; d += .0025){ c.set('x', x0 + d); if (c.S.onEdge && (best == null || Math.abs(d) < Math.abs(best))) best = d; } c.set('x', x0); if (best == null) return; const r = scr.getBoundingClientRect(), ipp = (14 / c.S.mag) / r.width, px = Math.max(-r.width * .4, Math.min(r.width * .4, -best / ipp)); await dhDrag(scr, [.5, .5], [.5 + px / r.width, .5], alive); await dhWait(300); } };   // (shared: "Touch the edge" and "Zero the reading here", so a part slid off the edge is brought back onto it first)
  TOURS.cmp = [
    INTRO('optical comparator', 'Hi, and welcome.\nThere is no ratchet on this one: your eyes do the touching, and I will show you how to use them well.'),
    { target: '#panel .about', title: 'Every comparator is different', next: 'Next', text: 'No two comparators are alike. Screens, lenses, lighting and DRO features change a lot from machine to machine.\nThis one is a simple example, just to give you a feel for X, Y and Z.\nSome DROs can do more, like finding a circle’s center from 3 points. You will try that near the end.' },
    { target: '#glass', title: 'What the screen shows', enter: () => { const c = window.__cmp; c.usePart('bracket'); }, text: 'This is the part’s shadow, magnified on a glass screen.\nThe red crosshair stays put, and the part moves behind it.\nDark is metal. Bright is air, or a hole.\nThe light runs level from the lamp, past the part, into the lens. Many horizontal projectors show the picture upside down and reversed: try the <b>Inverted</b> switch under Lens.' },
    { target: '#imgSeg', also: ['#glass'], title: 'Is the picture backwards?', point: '#imgSeg [data-i="inv"]', next: 'Next',
      text: 'The picture on the screen can be a <b>backwards, upside-down</b> version of the part, or the right way round. It depends on the kind of comparator.\nA simple lens turns the image <b>upside down and reversed</b>, left for right, the way a camera lens does. Many horizontal projectors show exactly that, a backwards version of the part, unless they have <b>erecting optics</b> that turn it back. Many newer bench-top units do, so their screen shows the part the right way round.\nSo it depends on the machine. To find out which you have, move the platform and watch the part: on a reversed screen it moves the opposite way, left for right and up for down.\nPress <b>Inverted</b> to see what a reversed picture looks like, and <b>Upright image</b> to turn it back. Moves, edges and angles still read true either way, you just have to think in the screen\u2019s direction.' },
    { target: '#glass', title: 'Judged by eye, not by touch', next: 'Next', text: 'A comparator is not perfect: it is a visual estimate. Nothing touches the part.\nA micrometer feels the part with its contacts and a set pressure from the ratchet. Here, <b>you</b> decide where the shadow’s edge is.\nFocus, lighting, burrs, dirt, a rounded edge and where you lay the crosshair can all change the number, and two people may not agree to the last tenth.\nThe <b>On edge</b> lamp in this sim is a helper. Many machines leave that call to your eye.\nIt shines for shapes, angles and small or soft features. For a tight size, confirm it with a contact tool or a CMM.' },
    { target: '#glass', also: ['#panel .sec[data-k="stage"]'], title: 'Touch the edge', point: '#glass', howLabel: 'Do it for me', how: () => doItForMe(cmpToEdge), enter: () => { const c = window.__cmp; c.set('x', 2.85); c.set('y', 1); c.set('z', .25); },
      text: () => 'The plate’s right edge is just to the right.\nClick and hold on the <b>screen</b> (the big picture in the 3D view, where the pointer is) and <b>drag it sideways</b>: the part slides under the crosshair. Do it right there in the 3D view, not with the slider in the left sidebar. The <b>← →</b> keys work too. Keep going until the crosshair touches the edge.\nThe <b>On edge</b> lamp lights when you are within about a thousandth.\nOn a real job, square the part first: run a long edge along X and see that it stays on the crosshair.' + (window.__cmp.S.onEdge ? live('On the edge. The lamp is lit.') : live('Not on the edge yet.')),
      waitFor: () => window.__cmp.S.onEdge },
    { target: '#dro', also: ['#glass'], title: 'Zero the reading here', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const c = window.__cmp; if (!c) return; if (!c.S.onEdge){ await cmpToEdge(alive); if (!alive()) return; await dhWait(400); } const b = document.querySelector('#dro [data-z="x"]'); if (b && alive() && c.S.onEdge) await dhStep({}, b, alive); }), point: () => window.__cmp.S.onEdge ? '#dro [data-z="x"]' : '#glass', text: () => 'The DRO shows where the crosshair is on the part.\nPress the <b>0</b> next to X to zero it on this edge.' + (window.__cmp.S.onEdge ? (Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) < 1e-6 ? live('X reads 0.0000 on the edge.') : live('X reads ' + $('dX').textContent + '. Press its 0.')) : live('You slid off the edge. Move back onto it first.')),
      waitFor: () => window.__cmp.S.onEdge && Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) < 1e-6 },
    { target: '#glass', also: ['#panel .sec[data-k="stage"]'], title: 'Travel to the other edge', point: '#glass', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const c = window.__cmp, scr = $('scr'); if (!scr || !c) return; const ok0 = () => c.S.onEdge && Math.abs(Math.abs(c.S.x - c.S.o.x) - 3) < .0015; if (!ok0()){ const farOff = () => { const x0 = c.S.x; let near = false; for (let d = -.05; d <= .05; d += .0025){ c.set('x', x0 + d); if (c.S.onEdge){ near = true; break; } } c.set('x', x0); return near; }; if (!c.S.onEdge){ await cmpToEdge(alive); if (!alive()) return; await dhWait(300); } if (c.S.onEdge && Math.abs(c.S.x - c.S.o.x) > 1e-6){ const zb = document.querySelector('#dro [data-z="x"]'); if (zb && alive()){ await dhStep({}, zb, alive); await dhWait(400); } } } const ok = () => c.S.onEdge && Math.abs(Math.abs(c.S.x - c.S.o.x) - 3) < .0015; for (let k = 0; k < 14 && alive() && !ok(); k++){ const x0 = c.S.x, sgn = (() => { for (const s of [-1, 1]){ for (let d = -.06; d <= .06; d += .0025){ c.set('x', c.S.o.x + s * 3 + d); if (c.S.onEdge){ c.set('x', x0); return s; } } } c.set('x', x0); return -1; })(), tg = c.S.o.x + sgn * 3, dl = tg - x0, r = scr.getBoundingClientRect(), ipp = (14 / c.S.mag) / r.width; let move = dl; if (Math.abs(dl) <= .4){ let best = null; for (let d = -.4; d <= .4; d += .0025){ c.set('x', x0 + d); if (c.S.onEdge && (best == null || Math.abs(d - dl) < Math.abs(best - dl))) best = d; } c.set('x', x0); if (best != null) move = best; } const pxr = -move / ipp / r.width, fr = Math.min(Math.abs(pxr), .75), sg = pxr < 0 ? -1 : 1; await dhDrag(scr, [.5 - sg * .3, .5], [.5 - sg * .3 + sg * fr, .5], alive); await dhWait(300); } }), text: () => 'Now move along X to the plate’s opposite edge, the one on the left. Click and hold on the <b>screen</b> in the 3D view and drag it sideways again; do not use the slider in the sidebar.\nThe plate is 3 in wide, so the DRO should read about 3.' + (window.__cmp.S.onEdge && Math.abs(Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) - 3) < .0015 ? live('On the far edge. The DRO reads ' + $('dX').textContent + ': the width is ' + $('dX').textContent.replace(/^[-−]/, '') + ' (a minus only means you traveled left).') : live('X reads ' + $('dX').textContent + ' right now.')),
      waitFor: () => window.__cmp.S.onEdge && Math.abs(Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) - 3) < .0015 },
    { target: '#panel .sec[data-k="z"]', also: ['#glass', '#dro'], title: 'Focus with Y', point: '#zR', enter: () => { const c = window.__cmp; c.set('x', 3); c.set('y', 1); c.set('z', .6); },
      text: () => 'An edge looks sharp only at its own height.\nTurn the <b>Y</b> focus, forward and back (or tap <b>Page Up / Page Down</b>) until the edge goes sharp.\nThe focus bar shows how sharp it is.' + (window.__cmp.S.focus > .9 ? live('Sharp. The edge is at Y ' + $('dZ').textContent + '.') : live('Focus is at ' + Math.round(window.__cmp.S.focus * 100) + '%.')),
      waitFor: () => window.__cmp.S.focus > .9 },
    { target: '#panel .sec[data-k="light"]', also: ['#glass', '#panel .sec[data-k="z"]', '#dro'], pre: ['#lightSeg [data-l="surface"]'], title: 'Surface light', point: () => Math.abs(window.__cmp.S.zUnder - .25) < 1e-6 && window.__cmp.S.focus > .9 ? '#dro [data-z="z"]' : '#zR', enter: () => { press('#lightSeg [data-l="surface"]'); const c = window.__cmp; c.set('x', 2.6); c.set('y', .3); c.set('z', .6); },
      text: () => 'Surface light shows the top faces, like a flashlight from above.\nFocus on the plate’s top face. When it is sharp, press the <b>0</b> next to Y.' + (Math.abs(window.__cmp.S.zUnder - .25) < 1e-6 && window.__cmp.S.focus > .9 ? (Math.abs(window.__cmp.S.z - window.__cmp.S.o.z) < 1e-6 ? live('Y reads 0.0000 on the plate’s face.') : live('Sharp on the face. Now press the Y 0.')) : live('Not sharp on a face yet.')),
      waitFor: () => Math.abs(window.__cmp.S.zUnder - .25) < 1e-6 && window.__cmp.S.focus > .9 && Math.abs(window.__cmp.S.z - window.__cmp.S.o.z) < 1e-6 },
    { target: '#panel .sec[data-k="z"]', also: ['#glass', '#dro'], title: 'A depth from Y', point: '#zR', enter: () => { const c = window.__cmp; c.set('x', 1.5); c.set('y', 1.6); },
      text: () => 'The crosshair is on the raised boss now, so the plate face is blurred.\nRefocus on the boss’s top face and read Y.' + (Math.abs(window.__cmp.S.zUnder - .5) < 1e-6 && window.__cmp.S.focus > .9 ? live('Sharp on the boss. Y reads ' + $('dZ').textContent + ': that is how far the boss stands out from the plate.') : live('Focus is at ' + Math.round(window.__cmp.S.focus * 100) + '%.')),
      waitFor: () => Math.abs(window.__cmp.S.zUnder - .5) < 1e-6 && window.__cmp.S.focus > .9 },
    { target: '#panel .sec[data-k="ang"]', also: ['#glass', '#dro'], title: 'Angles: turn the screen', next: 'Next', enter: () => { press('#lightSeg [data-l="contour"]'); const c = window.__cmp; c.set('a', 0); c.S.o.a = 0; c.set('x', 1.2); c.set('y', 2); c.set('z', .25); },
      text: () => 'A comparator measures an angle by <b>turning the crosshair</b>.\nThe ring around the screen is the <b>angle knob</b>: drag round its edge to turn the crosshair (hold <b>Shift</b> for fine turning). It is also a protractor, and the DRO shows the angle as degrees and minutes (60′ = 1°).\nThe idea is always the same: lie a line along one edge, zero, turn to the other edge, read.' },
    { target: '#dro', also: ['#glass', '#panel .sec[data-k="ang"]'], title: 'Zero on the reference edge', point: '#dro [data-z="a"]', enter: s => { const c = window.__cmp; c.set('a', 0); c.S.o.a = 7; c.set('x', 1.2); c.set('y', 2); s.z = false; },
      text: () => 'The plate’s <b>top edge</b> is the reference, and the level crosshair line already lies along it.\nPress the <b>0</b> next to <b>∠</b> so the angle counts from this edge.' + (Math.abs(window.__cmp.S.a - window.__cmp.S.o.a) < 1e-6 ? live('The angle reads 0° 00′ on the top edge.') : live('The angle reads ' + $('dA').textContent + '. Press its 0.')),
      waitFor: () => Math.abs(window.__cmp.S.a - window.__cmp.S.o.a) < 1e-6 },
    { target: '#panel .sec[data-k="ang"]', also: ['#glass', '#dro', '#panel .sec[data-k="stage"]'], title: 'Move to the angled edge', point: '#aR', howLabel: 'Show me', how: () => doItForMe(async alive => { const c = window.__cmp, scr = $('scr'); if (!scr || !c) return; const cur = ((c.S.a - c.S.o.a) % 90 + 90) % 90, t = ((cur - 45) % 90 + 90) % 90; if (t < .3){ return; } const A = t * Math.PI / 180, r = .44, P = k => [.5 + r * Math.sin(k), .5 - r * Math.cos(k)]; await dhDrag(scr, P(0), P(A), alive); await dhWait(400); }), enter: () => { const c = window.__cmp; c.set('x', 2.8125); c.set('y', 1.8125); },
      text: () => 'The crosshair is now on the cut corner (the chamfer).\n<b>Take hold of the ring around the screen and turn it</b>, or use the Angle slider and buttons. Hold <b>Shift</b> while dragging for fine turning.\nStop when one crosshair line lies flat along the slope, with no wedge of light between them.' + (() => { const a = ((window.__cmp.S.a - window.__cmp.S.o.a) % 90 + 90) % 90, off = Math.abs(a - 45); return off < .25 ? live('The line lies along the chamfer.') : off < 3 ? live('Close: ' + off.toFixed(1) + '° to go. Finish with the small buttons.') : live('Still ' + off.toFixed(0) + '° from the slope.'); })(),
      waitFor: () => { const a = ((window.__cmp.S.a - window.__cmp.S.o.a) % 90 + 90) % 90; return Math.abs(a - 45) < .25; } },
    { target: '#dro', also: ['#glass', '#panel .sec[data-k="ang"]'], title: 'Read the angle', next: 'Next', text: () => 'The DRO reads <b>' + $('dA').textContent + '</b> from the top edge: this is a <b>45° chamfer</b>.\n' + (/^[−-]/.test($('dA').textContent) ? 'The minus sign only tells you which way you turned the screen: the slope is 45° either way.'+'\n' : '') + 'The line that matched may be the level one or the upright one. They are 90° apart, so if the number is over 90, subtract 90 (135° is the same 45° slope).\nOn the print, check which edge the angle is called from, and zero on that edge.' },
    { target: '#dro', also: ['#glass', '#panel .sec[data-k="stage"]'], howLabel: 'Do it for me', how: () => doItForMe(async alive => { const c = window.__cmp; for (const a of [0, 120, 240]){ if (!alive()) return; const t = a * Math.PI / 180; c.set('x', 1.5 + .4375 * Math.cos(t)); c.set('y', 1 + .4375 * Math.sin(t)); await dhWait(450); const b = document.querySelector('#ptBtn'); if (b) await dhStep({}, b, alive); await dhWait(350); } }), title: 'Find a circle from 3 points', point: () => window.__cmp.S.onEdge ? '#ptBtn' : '#glass', enter: () => { const c = window.__cmp; c.clearPoints(); c.set('a', 0); c.set('x', 1.5 + .4375); c.set('y', 1); c.set('z', .5); },
      text: () => { const c = window.__cmp, S = c.S; return 'Some DROs find a circle’s center from 3 points.\nTouch the edge of the big hole with the crosshair (the <b>On edge</b> lamp lights), press <b>Pt</b>, and do it again at two more spots around the hole.' + (S.circle ? live('Done. The hole is Ø' + $('dCir').textContent + ' and its center is ' + $('cirInfo').textContent.replace('Center ', '') + '.') : live(S.msg || ('Points taken: ' + S.pts.length + ' of 3.' + (S.onEdge ? ' You are on the edge: press Pt.' : ' Not on the edge yet.')))); },
      waitFor: () => !!window.__cmp.S.circle },
    { target: '#dro', also: ['#glass', '#panel .sec[data-k="stage"]'], title: 'Mark and measure between points', point: () => window.__cmp.S.mark ? '#scr' : '#mark', howLabel: 'Show me', how: () => doItForMe(async alive => { const m = $('mark'); if (m && !window.__cmp.S.mark && alive()){ await dhStep({}, m, alive); await dhWait(500); } const scr = $('scr'); if (scr && alive()) await dhDrag(scr, [.62, .55], [.4, .4], alive); }), text: () => 'To measure between two spots, press <b>Mark</b>, move to the other spot and read ΔX and ΔZ.' + (window.__cmp.S.mark ? live('Marked. Move the platform and watch ΔX and ΔZ change.') : live('Press Mark to leave a mark here.')) + (window.__cmp.S.mark ? '\nThen <b>press and drag on the screen</b> to move the platform: the hand shows how.' : ''), waitFor: () => !!window.__cmp.S.mark && Math.hypot(window.__cmp.S.x - window.__cmp.S.mark.x, window.__cmp.S.y - window.__cmp.S.mark.y) > .02 },
    { target: '#panel .sec[data-k="auto"]', also: ['#glass'], title: 'Let the machine find the edge', point: '#aeBtn', enter: () => { const c = window.__cmp; c.usePart('bracket'); c.set('a', 0); c.set('x', 1.5); c.set('y', .2); window.__cmp.S.lastEdge = null; },
      text: () => 'Some comparators have <b>edge detection</b>: the machine finds the edge for you, which saves hunting for it by eye.\nPress <b>Find the nearest edge</b>.' + (window.__cmp.S.onEdge && window.__cmp.S.lastEdge ? live('The crosshair jumped onto the nearest edge and the On edge lamp lit. Now zero here, move, and measure as before.') : ''),
      waitFor: () => !!(window.__cmp.S.onEdge && window.__cmp.S.lastEdge) },
    { target: '#panel .sec[data-k="auto"]', also: ['#glass', '#panel .sec[data-k="z"]', '#panel .sec[data-k="ang"]'], title: 'Auto angle, auto circle, auto focus', next: 'Next', text: 'The other buttons in <b>Auto measure</b> do the same kind of job:\n<b>Auto angle</b> finds the nearest edge and turns the nearer crosshair line along it: an upright edge reads 0, not 90. <b>Auto reset to 0°</b> under Protractor turns it back.\n<b>Auto circle</b> drives to 3 points on the nearest hole or boss, takes each one, then moves to its center.\nIn the <b>Focus</b> section, <b>Auto focus</b> keeps whatever is under the crosshair sharp. Turn the focus by hand and it gives control back to you.\nThe machine is only as good as its picture: check that the edge it found is the one you meant.' },
    { title: 'You can measure with it now', text: 'You found edges, zeroed, measured a width, focused for a depth and read an angle.\nThe DRO shows tenths, but your eye on the edge is the real limit: take a reading more than once, and compare.\nIn Flowpath, the Measure this part button loads your own CAM part here.' }
  ];
  // the comparator tour opens with a choice of what to measure (or everything); each choice is a short path through the same steps (numbers = the steps above, 0 is the intro)
  { const ALL = TOURS.cmp; ALL.push({ target: '#chartSeg', also: ['#glass'], title: 'The radius chart', point: '#chartSeg [data-c="rings"]', text: () => "Some comparators come with a <b>chart</b> on the glass: rings .005 apart (zoomed far out, only the heavier ring every .025 is drawn), each heavier one marked with its radius.\nPress <b>Radius chart</b> (or the <b>Rings</b> button on the screen) to put one on the screen. Press it again to take it off." + (window.__cmp.S.chart ? live('The chart is on. The rings are drawn at the size of the part.') : live('Press Radius chart.')), waitFor: () => !!window.__cmp.S.chart }, { target: '#glass', also: ['#chartSeg', '#panel .sec[data-k="stage"]'], title: 'Read a radius from a ring', next: 'Next', drag: true, dir: 'left', circ: true, enter: () => { if (!window.__cmp.S.chart) press('#chartSeg [data-c="rings"]'); try { const C = window.__cmp, c = C.hintCirc(); if (c && Math.hypot(C.S.x - c.cx, C.S.y - c.cy) < .1){ C.set('x', c.cx - .45); C.set('y', c.cy + .25); } } catch (e) {} }, text: "To measure a radius, bring the rounded edge to the <b>middle of the screen</b>. The round edge is outlined in <b>blue</b> and the spot it has to reach is the <b>dashed white ring</b> in the middle: drag along the big arrow until the blue outline sits on the white one. Then <b>one ring lies right along the whole edge</b>, with no gap of light between them. Any ring that fits the edge all the way round is the right one.\nRead the number on that ring: that is the radius, in inches. Double it for a diameter.\nThe rings are .005 apart, and the heavier labeled ones are every .025. Check the answer against the 3-point circle on the readout." }); ALL.push({ target: '#panel .sec[data-k="auto"]', also: ['#glass', '#dro'], title: 'Let the machine find the circle', point: '#acBtn', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const b = $('acBtn'); if (b && alive()) await dhStep({}, b, alive); for (let w = 0; w < 120 && alive() && !window.__cmp.S.circle; w++) await dhWait(200); }), enter: () => { const c = window.__cmp; c.usePart('bracket'); c.clearPoints(); c.set('a', 0); c.set('x', 1.5); c.set('y', 1); c.set('z', .5); },
      text: () => { const S = window.__cmp.S; return 'Some comparators can find a circle for you, no hunting for three points.\nPress <b>Auto circle</b>: the machine drives to three points on the nearest hole, takes each one, then moves to its center.' + (S.circle ? live('Done. The hole is Ø' + $('dCir').textContent + ' and its center is ' + $('cirInfo').textContent.replace('Center ', '') + '.') : live(S.msg || 'Press Auto circle.')); },
      waitFor: () => !!window.__cmp.S.circle }); const T = { dist: [1, 2, 3, 4, 5, 6, 7, 8, 16, 19], center: [1, 2, 3, 4, 5, 8, 15, 22, 19], rad: [1, 2, 3, 4, 5, 8, 20, 21, 15, 17, 19], angle: [1, 2, 3, 4, 5, 11, 12, 13, 14, 18, 19], all: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 22, 18, 20, 21, 19] };   // (the 'Pick a lens' step is gone, so every number after 4 moved down one)
    const CH = { choose: [['all', 'Learn everything in one tutorial'], ['dist', 'A distance: up and down, or side to side'], ['center', 'The center of a circle'], ['rad', 'A radius or a diameter'], ['angle', 'An angle']], title: 'What do you want to measure?', text: 'Pick one and I will teach just that, step by step.\nOr pick <b>everything</b> to learn the whole comparator in one tutorial. You can run <b>How do I use it?</b> again any time.' };
    TOURS.cmp = u => T[u] ? [CH, ALL[0]].concat(T[u].map(i => ALL[i])) : [CH]; }

  TOURS.bore = [
    INTRO('tri mic'),
    { target: '#stage', title: 'The plan: three parts', phase: 'prep', enter: () => { if (window.__bore) window.__bore.stage('table'); },
      short: '{{Part 1 · Clean|#5b93ea}} The tri mic, the setting ring and the bore.\n{{Part 2 · Measure the setting ring|#e8c547}} Set the micrometer to a master of known size.\n{{Part 3 · Measure the bore|#5fcf8a}} Go in square, ratchet to snug, read it, check for taper.',
      text: 'Before we touch anything, here is the whole journey, so nothing ever surprises you.\n{{Part 1 · Clean|#5b93ea}} Wipe the tri mic head, the setting ring and the bore. A speck of grit can hide a thou.\n{{Part 2 · Measure the setting ring|#e8c547}} Set the micrometer to a master of known size. Every honest reading starts there.\n{{Part 3 · Measure the bore|#5fcf8a}} Go in square, ratchet to snug, read the sleeve and thimble, then check for taper.\nTake it one part at a time. There is no rush, and I will be with you for all of it.' },
    { target: '#stage', title: 'Meet the tri mic', enter: () => { if (window.__bore) window.__bore.stage('float'); },
      short: 'Three contacts, 120° apart, spread as the thimble turns and center themselves in the bore.\nNo table yet: just the tri mic and the two pieces it will meet, floating, so you can see them clearly.',
      text: 'Three contacts, 120° apart, spread as the thimble turns. They center themselves in the bore.\nNo table yet: just the tri mic and the two pieces it will meet, floating in front of you so you can look them over. Drag to turn them around.\nYou read a sleeve, a thimble and a vernier, down to 0.0001.\nThe sleeve is numbered with the real size, but backwards from an outside micrometer: the numbers grow toward the head, and the thimble <b>covers</b> them as it opens.' },
    { target: '#stage', title: 'Fair warning: it’s finicky', enter: () => { if (window.__bore) window.__bore.stage('table'); },
      short: 'A tri mic can be frustrating, and that is completely normal.\n{{Orientation|#5b93ea}} The head must sit square in the bore.\n{{Contact pressure|#e8c547}} Use the ratchet, the same few clicks every time.',
      text: 'The pieces settle onto the table. A tri mic is a wonderful tool, and an honest one. It can also be frustrating, and that is completely normal.\n{{Orientation|#5b93ea}} The head must sit square in the bore. A cocked head reads long, so check it from the front, the right and the top.\n{{Contact pressure|#e8c547}} Use the ratchet, and the same few clicks every time. Pushing harder never makes it more accurate.\n{{Expect several attempts|#a78bfa}} More measurements are better, but time is money, so one or two good ones are usually fine. Experienced machinists measure a bore two or three times when it matters, then confirm it with another instrument: a telescopic gauge, pin gauges or an air gauge.\n{{Protect your tools|#ff7a6b}} Like every instrument, it can be damaged, and it can mark the bore, if you measure too much, too hard or in the wrong way. Gentle, square and few.\nBe patient with yourself. Every machinist you admire started exactly here.' },
    { target: '#stage', title: 'Why a setting ring?', enter: () => { if (window.__bore){ window.__bore.stage('table'); window.__bore.spot('alt'); } },
      text: () => 'The two things on the table are the <b>setting ring</b> (gold, left) and the <b>part with the bore</b> (blue, right). Watch the cards: each one glows in turn.\nA tri mic is a comparator, not an absolute gauge. The ring is ground to a known size, so you set the micrometer to it and then trust its reading on the part.\nChange the head, and you set it in the ring again.' + secNote() },
    { target: '#stage', title: 'Part 1 of 3 · Clean everything', next: 'Next', phase: 'prep', enter: () => { if (window.__bore) window.__bore.spot('alt'); },
      text: 'Every great measurement begins with a clean start. This is Part 1 of 3.\n{{The tri mic|#5b93ea}} Wipe the head, the three contacts and the ratchet with a clean, lint-free cloth.\n{{The setting ring|#e8c547}} Wipe the bore of the ring and its faces. A speck of grit can hide a thou.\n{{The part bore|#4f9bff}} Clean the bore you will measure, and let the part come to room temperature.\nTake your time here. This care is what separates a trusted number from a guess.' },
    { target: '#panel .sec[data-k="head"]', title: 'Part 2 · Pick the head', point: '#headSel', enter: () => { pick('headSel', 1); },
      text: () => 'Today you measure a bearing bore of about Ø1.5 in.\nEach head covers only part of the range (the real set steps .075, .15, .2, .4 in), so pick the one that includes it: <b>1.200 – 1.600</b>.' + (window.__bore.S.head === 7 ? live('Right: 1.200 – 1.600 covers a Ø1.5 bore.') : live('This head covers ' + window.__bore.HEADS[window.__bore.S.head].toFixed(3) + ' – ' + window.__bore.HR[window.__bore.S.head][1].toFixed(3) + '. Pick another.')),
      waitFor: () => window.__bore.S.head === 7 },
    { target: '#boreHud', title: 'Part 2 · Into the setting ring', point: () => window.__bore.S.inBore ? '#hudRat' : '#hudIn', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const b = window.__bore, Q = s => document.querySelector(s);
        if (!b.S.inBore && alive()){ await bBack(alive); const e = Q('#hudIn'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); await bUntil(() => b.S.inBore, 1500); }   // (a head opened wider than the ring cannot go in: it is backed off first)
        if (alive() && b.S.inBore){ const e = Q('#hudRat'); if (e && !e.disabled) await dhStep({}, e, alive); await bUntil(() => b.status()[1] === 'ok', 8000); } }),
      enter: () => { const b = window.__bore; pick('holeSel', 2); press('#modeSeg [data-m="ring"]'); if (b.S.inBore) press('#insBtn'); b.setT(0); squareUp(); },   // the part is picked FIRST: picking a part switches the tool to its bore, which left the tour waiting for 'ring' mode forever
      short: () => 'Always set the micrometer first, with the head you will use.'+'\nFully retract the three contacts before it goes in.'+'\nIn the bar at the top, press <b>In</b>, then <b>Snug</b>.'+'\n' + alignShort(),
      text: () => 'Always set the micrometer first, with the head you will use.\nBefore it goes in, <b>fully retract the three contacts</b>: turn the thimble until they are all the way in, never spread.\nIn the bar at the top of the 3D view, press <b>In</b>, then <b>Snug</b>, or do it by hand: drag the tool down into the ring, then turn the ratchet in circles until it clicks.' + secNote() + alignTxt() + live(window.__bore.status()[0] + '.'),
      waitFor: () => window.__bore.S.inBore && window.__bore.S.mode === 'ring' && window.__bore.status()[1] === 'ok' },
    { target: '#panel .sec[data-k="set"], #cards', title: 'Part 2 · Set it to the ring', point: '#nR', text: () => { const b = window.__bore, ok = Math.abs(b.Eeff()) < .00005; return 'The ring is marked <b>' + (b.HEADS[b.S.head] + .125).toFixed(4) + '</b>.\nThe micrometer should read exactly that. If it does not, turn the <b>setting nut</b> until it does.' + (ok ? live('It reads ' + $('cR').textContent + ': set.') : live('It reads ' + $('cR').textContent + '. Turn the setting nut.')); },
      waitFor: () => Math.abs(window.__bore.Eeff()) < .00005 && window.__bore.S.inBore },
    { target: '#boreHud', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const b = window.__bore, Q = s => document.querySelector(s);
        if (b.S.inBore && alive()){ await bBack(alive); const e = Q('#hudOut'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); await bUntil(() => !b.S.inBore, 1500); }   // (the contacts are backed off first: the head cannot come out with them spread against the wall)
        if (alive() && b.S.mode !== 'hole'){ const e = Q('#hudMode'); if (e && !e.disabled) await dhStep({}, e, alive); await bUntil(() => b.S.mode === 'hole', 1500); }
        if (alive() && b.S.mode !== 'hole'){ const m = Q('#modeSeg [data-m="hole"]'); if (m) m.click(); } }), title: 'Part 3 · Now the part’s bore', point: () => window.__bore.S.inBore ? '#hudOut' : '#hudMode', enter: () => { if (window.__bore.S.inBore) press('#insBtn'); },
      text: () => 'The micrometer is set. In the bar at the top, press <b>Out</b> to take it out, then <b>To bore</b> to switch to the part bore.' + (window.__bore.S.mode === 'hole' ? live('Measuring the part bore.') : live('Still on the setting ring.')),
      waitFor: () => window.__bore.S.mode === 'hole' && !window.__bore.S.inBore },
    { target: '#boreHud', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const b = window.__bore, Q = s => document.querySelector(s);
        if (b.S.mode !== 'hole'){ const e = Q('#hudMode'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); await bUntil(() => b.S.mode === 'hole', 1500); }
        if (!b.S.inBore && alive()){ await bBack(alive); const e = Q('#hudIn'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); await bUntil(() => b.S.inBore, 1500); }   // (the contacts start backed off, or the head is too wide to go in)
        if (alive() && b.S.inBore){ const e = Q('#hudRat'); if (e && !e.disabled) await dhStep({}, e, alive); await bUntil(() => b.status()[1] === 'ok', 8000); } }), title: 'Part 3 · Snug in the bore', point: () => window.__bore.S.inBore ? '#hudRat' : '#hudIn', enter: () => { window.__bore.setT(0); squareUp(); },
      short: () => 'Fully retract the three contacts before it goes in.'+'\nIn the bar at the top, press <b>In</b>, square to the hole, then <b>Snug</b>.'+'\n' + alignShort(),
      text: () => 'Before it goes in, <b>fully retract the three contacts</b>: turn the thimble until they are all the way in, never spread.\nIn the bar at the top of the 3D view, press <b>In</b> to put it in the bore, square to the hole, then press <b>Snug</b> to ratchet, or do it by hand: drag the tool down, then turn the ratchet in circles.\nThe ratchet clicks when the contacts touch. Stop there: do not force it.\nOn a real one, rock the head gently as you ratchet so it seats, and check more than one spot around the bore.' + secNote() + alignTxt() + live(window.__bore.status()[0] + '.'),
      waitFor: () => window.__bore.S.inBore && window.__bore.S.mode === 'hole' && window.__bore.status()[1] === 'ok' },
    { target: '#cards', also: ['#stage'], title: 'Read the display', next: 'Next', phase: 'read', text: () => 'This tri mic is <b>digital</b>: the display on the body shows the diameter straight off, to <b>0.0001 in</b>. Read the number on the display; there are no scale lines to add up.' + live('The display reads <b>' + $('cR').textContent + ' in</b>.') },
    { target: '#panel .sec[data-k="depth"], #stage', title: 'Keep it square', text: () => { const b = window.__bore; return 'A cocked head reads long. Tilt the head with the <b>Tilt</b> slider, watch the reading grow, then square it up again.' + live(Math.abs(b.S.tilt) >= 1 ? 'Tilted ' + b.S.tilt.toFixed(1) + '°: it reads ' + $('cR').textContent + '.' : 'Square to the bore.'); },
      waitFor: s => { const b = window.__bore; if (Math.abs(b.S.tilt) >= 1) s.seen = true; return !!s.seen && Math.abs(b.S.tilt) < .05 && b.S.inBore; } },
    { target: '#boreHud', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const b = window.__bore, Q = s => document.querySelector(s);
        if (!b.S.inBore && alive()){ const e = Q('#hudIn'); if (e && !e.disabled) await dhStep({}, e, alive); await bUntil(() => b.S.inBore, 1500); }
        if (alive()) await bDeep(alive, 850);
        if (alive() && b.S.inBore){ const e = Q('#hudRat'); if (e && !e.disabled) await dhStep({}, e, alive); await bUntil(() => b.S.depth >= .8 && b.S.inBore && b.status()[1] === 'ok', 8000); } }), title: 'Check the taper', enter: () => { const b = window.__bore; if (b){ b.S.depth = 0; const d = $('dR'); if (d) d.value = 0; if (b.S.inBore) b.setT(0); } },
      text: () => { const b = window.__bore; return 'Bores are rarely perfect. The contacts are backed off, so the tool is free to move. Move the head deeper: drag the tool further down into the bore (or use the <b>Depth</b> slider on the left), then press <b>Snug</b> in the bar at the top to ratchet again.\nIf the reading changes, the bore tapers.' + live('Depth ' + Math.round(b.S.depth * 100) + '%. It reads ' + $('cR').textContent + '.'); },
      waitFor: () => { const b = window.__bore; return b.S.depth >= .8 && b.S.inBore && b.status()[1] === 'ok'; } },
    { target: '#cards', also: ['#stage'], title: 'The three keys', next: 'Next', text: () => '<b>HOLD</b> freezes the number so you can pull the tool out of the bore and still read it. <b>ZERO/ABS</b> zeroes the display here, or goes back to the true absolute reading. <b>PRESET</b> types in a known size, like the size marked on the setting ring.\nEither way the reading is only as good as your setting and your feel for the ratchet: a digital one can be fooled just like any other.' },
    { target: '#boreHud', point: '#hudPart', howLabel: 'Do it for me', how: () => doItForMe(async alive => { { const e = document.querySelector('#hudPart'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); } const hb = document.querySelector('.gd-how'); if (hb) hb.textContent = 'Measuring…'; await bUntil(() => !alive() || /^Done/.test($('autoN').textContent), 90000); }), title: 'Let the machine measure it', enter: () => { const n = $('autoN'); if (n) n.textContent = ''; },
      text: () => 'In the bar at the top, press <b>Auto</b> and watch. It picks the head, backs the contacts off, goes in, and ratchets to snug near the mouth, in the middle and deep.\nIn the setting ring it also turns the setting nut for you, so it reads the ring.' + live(/^Done/.test($('autoN').textContent) ? 'Done: ' + $('autoN').textContent.slice(5, 120) : 'Press the button.'),
      waitFor: () => /^Done/.test($('autoN').textContent) },
    { title: 'You can measure bores now', text: 'You did it, and you did it the way real machinists do: patiently, one careful part at a time.\nYou cleaned, you set the micrometer on its master, you measured the bore, kept the head square and checked for taper. That is the whole craft, and it is yours now.\nThe tri mic will test your patience, and every machinist you admire has stood exactly where you are. Measure gently, verify with a second instrument, and trust the process.\nPress <b>Show actual</b> to compare your reading with the true size. In Flowpath, Measure this part loads your own CAM part holes here.' }
  ];

  // drag arrows (the moving hand of the caliper tour) for the Tri Mic: drag the whole tool down into the bore, then turn the ratchet in circles
  { const bs = () => window.__bore.S, kind = () => !bs().inBore ? 'down' : 'turn';
    TOURS.bore.forEach(s => { if (/Into the setting ring|Snug in the bore/.test(s.title)){ s.drag = true; s.dragKind = kind; } else if (/Check the taper/.test(s.title)){ s.drag = true; s.dragKind = () => !bs().inBore || bs().depth < .8 ? 'down' : 'turn'; } }); }
  const nearZero = () => Math.abs(window.__ind.signed()) < window.__ind.S.grad * .6;
  const turns = () => window.__ind.p() / window.__ind.perRev();
  const preSay = (i, rv) => !i.touching() ? 'Not touching yet.' : rv <= .25 ? 'Touching, but only ' + rv.toFixed(2) + ' turn: lower it a bit more.' : rv >= .85 ? 'Pushed in ' + rv.toFixed(2) + ' turn: raise it a little.' : 'Good preload, ' + rv.toFixed(2) + ' turn. ' + (Math.abs(i.signed()) < i.S.grad * .6 ? 'The needle is on 0.' : 'Now zero the bezel.');
  // a plunger on a shaft is preloaded one full turn: the needle goes once around and comes back to the top, so after the bezel is zeroed the dial numbers stand upright (at half a turn the needle is at the bottom and the numbers end up upside down)
  const preSayFull = (i, rv) => !i.touching() ? 'Not touching yet.' : rv <= .85 ? 'Touching, but only ' + rv.toFixed(2) + ' turn: lower it until the needle has gone once around.' : rv >= 1.3 ? 'Pushed in ' + rv.toFixed(2) + ' turns: raise it a little.' : 'Good preload, ' + rv.toFixed(2) + ' turn, the needle is back at the top. ' + (Math.abs(i.signed()) < i.S.grad * .6 ? 'The needle is on 0.' : 'Now zero the bezel.');
  const I = () => window.__ind, pickSel = (id, v) => pick(id, v);
  // a known starting point for the dial lessons: plunger, fine graduation, a flat block, touching with a light preload, zeroed there, bezel unlocked
  const turnsPast = () => { const i = I(); return (i.p() - i.S.bz / 360 * i.perRev()) / i.perRev(); };   // full turns of the needle past the zero
  const leverReady = () => { if (window.__setLock){ window.__setLock('bezel', false, true); window.__setLock('post', false, true); window.__setLock('fine', false, true); } press('#typeSeg [data-t="lever"]'); press('#gradSeg [data-g="0.0001"]'); const i = I(); if (i.WORKS[i.S.work].type !== 'surface') pickSel('workSel', 0); i.S.spin = false; i.set('x', 0); i.set('pre', .004); i.set('bz', i.p() / i.perRev() * 360); i.reset(); };
  const readyAt = pre => { if (window.__setLock){ window.__setLock('bezel', false, true); window.__setLock('post', false, true); window.__setLock('fine', false, true); } press('#typeSeg [data-t="plunger"]'); press('#gradSeg [data-g="0.0001"]'); const i = I(); if (i.WORKS[i.S.work].type !== 'surface') pickSel('workSel', 0); i.S.spin = false; i.set('x', 0); i.set('pre', pre); i.set('bz', i.p() / i.perRev() * 360); i.reset(); };
  // a skipped step must not leave the lever lessons on the wrong type or on a flat block
  const onShaft = () => { if (I().WORKS[I().S.work].type !== 'cyl') pickSel('workSel', 2); };
  const leverOnShaft = () => { if (I().S.type !== 'lever') press('#typeSeg [data-t="lever"]'); if (window.__indPath === 'flatL'){ if (I().WORKS[I().S.work].type !== 'surface') pickSel('workSel', 0); return; } onShaft(); if (window.__gdWork != null && I().S.work !== window.__gdWork && I().WORKS[window.__gdWork] && I().WORKS[window.__gdWork].type === 'cyl') pickSel('workSel', window.__gdWork); };
  TOURS.ind = [
    INTRO('dial indicator', 'Hi, and welcome.\nAn indicator shows tiny changes, and by the end of this you will trust what its needle tells you.'),
    // ---- learn to read an indicator before measuring anything (for any indicator) ----
    { target: '#gl', also: ['#dialMap'], title: 'First, learn to read the dial', next: 'Next', enter: () => { readyAt(.003); window.__indShow && window.__indShow([{"p":"face","t":"This is the dial"}], 'dial'); },
      text: 'Before we measure a single part, let’s learn to read the instrument itself. I would teach you the same way at the bench.\nAn indicator is a <b>comparator</b>. It never tells you how big a part is. It tells you how far something moved from where you set zero. In the shop we call that <b>indicating</b>.\nSo the whole skill is three things: know which way the needle moves, know what each mark is worth, and keep count of the turns.' },
    { target: '#gl', also: ['#dialMap'], title: 'Meet the dial', next: 'Next', enter: () => { window.__indShow && window.__indShow([{"p":"bezel","t":"Bezel: the black ring"},{"p":"face","t":"Face: marks and numbers"},{"p":"needle","t":"Big needle"},{"p":"counter","t":"Counter: small dial"}], 'dial'); },
      text: 'The close-up shows the dial. From the outside in: the <b>bezel</b>, the knurled ring you turn to move the zero; the <b>face</b>, with its marks and numbers; the long <b>needle</b>; and the small dial in the middle, the <b>revolution counter</b>.\nThe bezel has a <b>clamp screw</b> (the small knurled screw at two o’clock on the real thing). Loosen it to turn the bezel, snug it when you are done. You can turn the bezel yourself: drag the black ring round the dial in the 3D view.' },
    { target: '#gl', also: ['#dialMap'], title: 'What every mark is worth', next: 'Next', enter: () => { window.__dialLook && window.__dialLook([1, 10, 30]); },
      text: () => { const g = I().S.grad, per = I().perRev(); return 'Every small mark is worth <b>' + g + ' in</b>' + (g === .0001 ? ', one tenth of a thou. Machinists just say <b>“a tenth”</b>.' : ', half a thou.') + '\nThe long marks carry numbers, and each numbered line is ten small marks, ' + (10 * g).toFixed(4) + ' in' + (g === .0001 ? ' (<b>one thou</b>)' : '') + '.\nThe face has 100 marks, so one full turn of the needle is <b>' + per.toFixed(3) + ' in</b>.\nSo a needle one mark past 0 is ' + g + ' in, and a needle at the number 3 is ' + (30 * g).toFixed(4) + ' in.\nWatch the <b>lit window on the 3D dial</b>: first one small mark, then the first numbered line (10 marks), then the number 3 (30 marks).' + live('One mark = ' + g + ' in. One turn = ' + per.toFixed(3) + ' in.'); } },
    { target: '#gl', also: ['#dialMap'], title: 'Needle to the right', enter: () => { readyAt(.003); window.__indShow && window.__indShow([{"p":"knob","t":"Fine knob: drag it DOWN"},{"p":"needle","t":"Watch the needle go right"}], 'iso'); }, how: () => doItForMe(async alive => { for (let k = 0; k < 90 && alive() && !(I().signed() > I().S.grad * 5); k++){ window.__fineTurn && window.__fineTurn(.0002); await dhWait(35); } }),
      text: () => 'Left means <b>less</b> contact, right means <b>more</b> contact. On the number line, less is negative and more is positive.\nNow try it. Find the <b>fine knob</b>: the small knurled wheel under the arm, where the lit window is. <b>Click it and drag it down</b>. The whole indicator creeps down, the plunger is pushed <b>in</b>, and the needle turns <b>clockwise, to the right</b>. Clockwise is <b>plus (+)</b>: more contact, the surface is <b>higher</b> than where you zeroed.' + live(I().signed() > I().S.grad * 5 ? 'To the right: plus ' + (I().signed() / I().S.grad).toFixed(0) + ' marks. More contact.' : 'Still near 0. Drag the fine knob down.'),
      waitFor: () => I().signed() > I().S.grad * 5 },
    { target: '#gl', also: ['#dialMap'], title: 'Needle to the left', enter: () => { readyAt(.003); window.__indShow && window.__indShow([{"p":"knob","t":"Fine knob: drag it UP"},{"p":"needle","t":"Watch the needle go left"}], 'iso'); }, how: () => doItForMe(async alive => { for (let k = 0; k < 90 && alive() && !(I().signed() < -I().S.grad * 5); k++){ window.__fineTurn && window.__fineTurn(-.0002); await dhWait(35); } }),
      text: () => 'Same knob, the other way. <b>Click the fine knob (in the lit window) and drag it up</b>, back past the start. The plunger comes <b>out</b> and the needle turns <b>counterclockwise, to the left</b>. Counterclockwise is <b>minus (−)</b>: less contact, the surface is <b>lower</b> than where you zeroed.\nThat is what the plunger does when the work drops into a low spot. Left is less contact, right is more.' + live(I().signed() < -I().S.grad * 5 ? 'To the left: minus ' + Math.abs(I().signed() / I().S.grad).toFixed(0) + ' marks. Less contact.' : 'Still near 0. Drag the fine knob up.'),
      waitFor: () => I().signed() < -I().S.grad * 5 },
    { target: '#gl', also: ['#dialMap'], title: 'Read the needle', next: 'Next', enter: () => { readyAt(.003); I().set('pre', .0037 + I().S.pre); window.__indShow && window.__indShow([{"p":"zero","t":"The 0 mark"},{"p":"needle","t":"The needle: read here"},{"p":"counter","t":"Counter: whole turns"}], 'dial'); },
      text: () => { const i = I(), m = Math.round(i.signed() / i.S.grad), a = Math.abs(m), w = Math.floor(a / 10), r = a % 10, sg = m < 0 ? 'minus' : 'plus'; return 'Read it in four moves: the <b>side</b> of 0, the last <b>number</b> passed, the <b>marks</b> beyond it, then the <b>counter</b>.\n' + 'This needle is ' + sg + ': it has passed the <b>' + w + '</b> and is <b>' + r + '</b> marks beyond it. That is ' + w + ' thou and ' + r + ' tenths: <b>' + (m < 0 ? '−' : '+') + (a * i.S.grad).toFixed(4) + ' in</b>. At the bench you would say “thirty-seven tenths”, or “three and seven tenths”.' + '\n1. Which side of 0? Right is plus, left is minus.\n2. Find the last number the needle has passed.\n3. Count the small marks past that number.\n4. Add them up.\n5. Look at the little counter for full turns.' + live('Needle at ' + (m < 0 ? '−' : '+') + (a * i.S.grad).toFixed(4) + ' in.'); } },
    { target: '#gl', also: ['#dialMap'], title: 'The small counter: 1, 2, 3', spot: 'counter,needle', box: [300, 300], howLabel: 'Show me', enter: () => { readyAt(.003); window.__indShow && window.__indShow([{"p":"counter","t":"Counter: one per turn"}], 'iso'); },
      how: () => doItForMe(async alive => { const i = I(); window.__fineTurn && window.__fineTurn(-i.S.grad * 40); await dhWait(500); for (let k = 0; k < 220 && alive() && !(turnsPast() >= 1.02); k++){ window.__fineTurn && window.__fineTurn(i.S.grad * 1.5); await dhWait(30); } await dhWait(900); }),
      text: () => { const per = () => Math.round(I().perRev() / I().S.grad), mk = () => turnsPast() * per(), turnsN = () => Math.floor(Math.max(0, turnsPast()) + 1e-6); const i = I(), n = turnsN(); return 'Look at the <b>small hand</b> in the middle of the dial: it is the <b>counter</b>. The big needle can go around more than once, and the small hand keeps count: <b>each number on it is one full turn</b> of the big needle. A 1 means one turn (' + i.perRev().toFixed(3) + ' in), a 2 means two turns (' + (2 * i.perRev()).toFixed(3) + ' in).\nPress <b>Show me</b> and watch: the big needle goes round once, and when it gets back to 0 the small hand moves on to <b>1</b>. Or drag the <b>fine knob</b> down yourself.\nAlways glance at the counter. A needle sitting on 5 could be 5 tenths, or one whole turn plus 5 tenths: only the counter tells you.' + live('Reading ' + (mk() < 0 ? '−' : '') + Math.abs(mk() * I().S.grad).toFixed(4) + ' in. Big needle: ' + (((mk() % per()) + per()) % per()).toFixed(0) + ' marks into this turn. Small hand: ' + turnsN() + '.'); },
      waitFor: () => turnsPast() >= 1.02 },
    { target: '#gl', also: ['#dialMap'], title: 'The big needle: the reading inside one turn', spot: 'needle', box: [300, 300], next: 'Next', howLabel: 'Show me', enter: () => { readyAt(.003); window.__indShow && window.__indShow([{"p":"needle","t":"Big needle"}], 'dial', true); },
      how: () => doItForMe(async alive => { const i = I(), g = i.S.grad, cur = () => turnsPast() * Math.round(i.perRev() / g), to = async m => { for (let k = 0; k < 360 && alive() && Math.abs(cur() - m) > 1.2; k++){ window.__fineTurn && window.__fineTurn(Math.sign(m - cur()) * g * 1.5); await dhWait(26); } await dhWait(800); }; await to(0); await to(37); await to(100); await to(137); }),
      text: () => { const per = () => Math.round(I().perRev() / I().S.grad), mk = () => turnsPast() * per(), turnsN = () => Math.floor(Math.max(0, turnsPast()) + 1e-6); const i = I(), g = i.S.grad; return 'The <b>big needle</b> reads the part of the measurement <b>inside one turn</b>. It counts the marks from 0 round the dial: 100 marks, each ' + g + ' in, so one full turn is ' + i.perRev().toFixed(3) + ' in.\nPress <b>Show me</b>: the needle goes to 37 marks (' + (37 * g).toFixed(4) + ' in), then right round to 0 again, and the small hand ticks to 1. Then 37 marks more makes ' + (i.perRev() + 37 * g).toFixed(4) + ' in.\nThe reading is the small hand\u2019s turns, then the big needle on top: <b>turns \u00d7 ' + i.perRev().toFixed(3) + ' in + marks \u00d7 ' + g + ' in</b>.' + live('Reading ' + (mk() < 0 ? '−' : '') + Math.abs(mk() * I().S.grad).toFixed(4) + ' in. Big needle: ' + (((mk() % per()) + per()) % per()).toFixed(0) + ' marks into this turn. Small hand: ' + turnsN() + '.'); } },
    { target: '#typeSeg', also: ['#gl'], title: 'Plunger or lever: which one?', next: 'Next', enter: () => readyAt(-.01),   // (the indicator rests free: tip up off the work, the big needle AND the small counter both exactly on 0)
      text: 'The <b>plunger</b> is the classic <b>dial indicator</b>: it reads motion straight in and out, with a long range and a revolution counter. The <b>lever</b> is the <b>dial test indicator</b>: a swinging stylus, short range, a balanced dial, made for tight spots.\nThe plunger type has a spindle that slides straight in and out along its own line, and you hold it by the round stem. It has a <b>long range</b> (an inch or more) and the little counter, so it handles big changes: the height of a part, the flatness of a surface, the drop of a step, the top of a shaft. Mount it square to the surface, or it reads long.\nThe <b>lever</b> type is the <b>dial test indicator</b>. A small stylus swings on a pivot, so it has a <b>short range</b> (about .030) and no counter, and the dial is <b>balanced</b>: it counts both ways from 0. Because it is small and swings sideways, it fits tight spots: inside a bore, a groove, behind a shoulder. You use it to tram a vise, to find center in a four-jaw chuck, to sweep an edge.\nTwo rules for the lever: it only reads well <b>dragged one way</b>, and the stylus should stay close to parallel with the surface, or the reading is off by the cosine of the angle.\nThe plunger reads motion <b>along</b> its stem, the lever reads motion <b>across</b> its stylus. Pick the one that matches the way the surface moves.' },
    { target: '#gl', title: 'The indicator and its stand', next: 'Next', enter: () => { window.__indShow && window.__indShow([{"p":"base","t":"Base knob: it must be ON"},{"p":"post","t":"Post clamp knob"},{"p":"knob","t":"Fine knob"},{"p":"clamp","t":"Indicator clamp knob"},{"p":"plunger","t":"Plunger and its tip"}], 'iso'); }, text: 'Check the stand before anything else: is it the right stand for this indicator, rigid, mounted properly, with nothing loose?\nThe indicator is held by a <b>magnetic base stand</b>: the blue block on the table, with the post standing up from it.\nThe magnet only works when the base knob is turned to <b>ON</b> (the first part lit, on the front of the blue block). At <b>OFF</b> the stand is not held down: it slides, tips, and every reading is wrong. Click the knob to try it: OFF is loose, ON grips. Leave it ON.\nThe lit window will show the rest of the stand in turn: the <b>post clamp</b> (moves the arm up and down), the <b>fine knob</b> (creeps the indicator down in tiny steps), the <b>indicator clamp</b> (holds the indicator) and the <b>plunger</b> (the part that touches the work).\nKeep the post and arm short and the knobs tight: a long arm sags and shakes. Hold a plunger indicator <b>square</b> to the surface, because leaning it makes it read wrong (cosine error).' },
    { target: '#gl', also: ['#dialMap'], title: 'What one mark is worth', spot: 'marks:1', box: [130, 130], enter: () => { press('#gradSeg [data-g="0.0005"]'); window.__indShow && window.__indShow([{"p":"face","t":"Dial"}], 'dial'); },
      text: () => { const g = I().S.grad; return (g === .0001 ? 'For the <b>.0001 in</b> graduation, every one of these marks means <b>one tenth</b>: 0.0001 in. One full turn of the needle is 0.010 in.' : 'For the <b>.0005 in</b> graduation, every one of these marks means <b>five tenths</b>: 0.0005 in. One full turn of the needle is 0.050 in.') + '\nMake sure you pay attention to the graduation: the same dial can be either, and the printed number on the face tells you which.' + live('Pointing at one mark: it is worth ' + g + ' in.'); }, next: 'Next' },
    { target: '#gradSeg', title: 'Pick the graduation', point: '#gradSeg [data-g="0.0001"]', enter: () => { press('#gradSeg [data-g="0.0005"]'); },
      text: () => 'Indicators come in different graduations. A <b>0.0005</b> one has marks 0.0005 in apart, so one turn of the needle is 0.050 in.\nA <b>0.0001</b> one reads finer: one turn is only 0.010 in.\nSwitch to <b>0.0001</b> for the finer work.' + live(I().S.grad === .0001 ? 'That’s 0.0001: one turn is 0.010 in.' : 'It is on 0.0005 right now.'),
      waitFor: () => I().S.grad === .0001 },
    { target: '#gl', also: ['#dialMap'], title: 'The finer marks', spot: 'marks:1', box: [130, 130], enter: () => { press('#gradSeg [data-g="0.0001"]'); window.__indShow && window.__indShow([{"p":"face","t":"Dial"}], 'dial'); },
      text: () => { const g = I().S.grad; return (g === .0001 ? 'For the <b>.0001 in</b> graduation, every one of these marks means <b>one tenth</b>: 0.0001 in. One full turn of the needle is 0.010 in.' : 'For the <b>.0005 in</b> graduation, every one of these marks means <b>five tenths</b>: 0.0005 in. One full turn of the needle is 0.050 in.') + '\nMake sure you pay attention to the graduation: the same dial can be either, and the printed number on the face tells you which.' + live('Pointing at one mark: it is worth ' + g + ' in.'); }, next: 'Next' },
    { target: '#gl', title: 'Zero it before it touches', enter: () => { window.__noZeroBtn = true; setTimeout(() => { window.__indShow && window.__indShow([{"p":"bezel","t":"Bezel: click here and drag"},{"p":"needle","t":"Bring the 0 under the needle"}], 'dial', true); }, 60); if (window.__setLock) window.__setLock('bezel', false, true); press('#typeSeg [data-t="plunger"]'); pickSel('workSel', 0); const i = I(); i.S.spin = false; i.set('x', 0); i.set('pre', -.01); i.set('bz', 47); i.reset(); },
      how: () => doItForMe(async alive => { const i = I(), gl = $('gl'), pe = (t, q) => gl.dispatchEvent(new PointerEvent(t, { clientX: q.x, clientY: q.y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, pointerId: 79, pointerType: 'mouse' }));
        for (let pass = 0; pass < 8 && alive() && !nearZero(); pass++){ const d = window.__guideDrag({ spot: 'bezel' }); if (!d || !d.pts || d.pts.length < 2) break; const P = d.pts; if (!await dhGo(P[0].x, P[0].y, 700, alive)) return; dhRip(); pe('pointerdown', P[0]); for (let k = 1; k < P.length && alive() && !nearZero(); k++){ pe('pointermove', P[k]); await dhGo(P[k].x, P[k].y, 40, alive); } pe('pointerup', P[P.length - 1]); await dhWait(350); }
        if (alive() && !nearZero()){ const goal = (i.p() / i.perRev() * 360) % 360; for (let k = 0; k < 80 && alive() && !nearZero(); k++){ const cur = i.S.bz; let d = ((goal - cur + 540) % 360) - 180; i.set('bz', cur + Math.sign(d) * Math.min(Math.abs(d), 3)); i.reset(); await dhWait(30); } } }),
      text: () => 'Start with <b>nothing touching</b>. ' + (nearZero() && !I().touching() ? 'The needle is on the 0: that is zeroed.' : 'The needle is not on the 0: the 0 mark has been turned away from it.') + '\nThe black ring around the dial is the <b>bezel</b> (the lit window shows it). <b>Click the bezel and drag it round</b> with your mouse, like turning a real ring with your thumb. The whole face turns with it.\nStop when the <b>0 mark sits right under the needle</b>.\nDo it right on the dial in the 3D view, by hand, to feel how the bezel moves.' + live(I().touching() ? 'It is touching: raise it first.' : nearZero() ? 'Zeroed, and nothing is touching.' : 'The needle is ' + Math.abs(I().signed() / I().S.grad).toFixed(0) + ' marks from 0. Keep dragging the bezel.'),
      waitFor: () => !I().touching() && nearZero() },
    { target: '#gl', spot: 'face,plunger', box: [60, 60], drag: 'tap', howLabel: 'Do it for me', how: () => doItForMe(async alive => { await window.__wipe3d('plunger')(alive); await dhWait(1600); }), title: 'Tap it: does it come back?', enter: s => { setTimeout(() => { try { const T3 = I().three; T3.camera.position.set(0, 1.3, 10.5); T3.controls.target.set(0, .85, 0); T3.controls.update(); } catch (e) {} }, 260); readyAt(-.01); const i = I(); s.n = i.S.taps || 0; s.m0 = i.signed() / i.S.grad; },
      text: s => { const i = I(); return 'Before the tip ever touches the part, check the indicator itself. Note the mark the needle is on (' + s.m0.toFixed(0) + ' now), then <b>click the lit plunger tip</b> to tap it: the spring throws the needle off, and it must drop <b>straight back to the same mark</b>, every time.\nThis is the free-movement check, done in the air, with nothing loaded on it.' + live((i.S.taps || 0) > s.n && !i.tapping() ? (Math.abs(i.signed() / i.S.grad - s.m0) <= .6 ? 'Back on the same mark. It repeats: now you can trust it.' : 'It came back to a different mark: this one has a problem.') : i.tapping() ? 'Watch the needle…' : 'Not tapped yet.'); },
      waitFor: s => { const i = I(); return (i.S.taps || 0) > s.n && !i.tapping() && Math.abs(i.signed() / i.S.grad - s.m0) <= .6; } },
    { target: '#gl', title: 'A light touch', enter: s => { s.z = I().S.bz; if (window.__setLock) ['clamp', 'post', 'fine'].forEach(k => { try { window.__setLock(k, false, true); } catch (e) {} }); window.__indShow && window.__indShow([{"p":"knob","t":"Fine knob: drag it down"},{"p":"plunger","t":"Tip: it touches the work"}], 'iso'); }, how: () => doItForMe(async alive => { for (let k = 0; k < 120 && alive() && !(I().touching() && turns() > .05); k++){ window.__fineTurn && window.__fineTurn(.0002); await dhWait(35); } }),
      text: () => { const i = I(), rv = turns(); return 'Click the <b>fine knob</b> (in the lit window) and drag it down slowly until the needle just moves: a <b>light contact</b>, no more than about a quarter turn.' + live(!i.touching() ? 'Not touching yet.' : rv <= .05 ? 'Barely touching: a hair more.' : rv > .3 ? 'That is ' + rv.toFixed(2) + ' turn, too heavy: back it off.' : 'Light contact, ' + rv.toFixed(2) + ' turn. Good.'); },
      waitFor: () => I().touching() && turns() > .05 && turns() <= .3 },
    { target: '#gl', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const i = I(), gl = $('gl'), pe = (t, q) => gl.dispatchEvent(new PointerEvent(t, { clientX: q.x, clientY: q.y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, pointerId: 79, pointerType: 'mouse' }));
        if (!i.touching()){ i.set('pre', .0025); await dhWait(900); }
        for (let pass = 0; pass < 8 && alive() && !nearZero(); pass++){ const d = window.__guideDrag({ spot: 'bezel' }); if (!d || !d.pts || d.pts.length < 2) break; const P = d.pts; if (!await dhGo(P[0].x, P[0].y, 700, alive)) return; dhRip(); pe('pointerdown', P[0]); for (let k = 1; k < P.length && alive() && !nearZero(); k++){ pe('pointermove', P[k]); await dhGo(P[k].x, P[k].y, 40, alive); } pe('pointerup', P[P.length - 1]); await dhWait(350); }
        if (alive() && !nearZero()){ const goal = (i.p() / i.perRev() * 360) % 360; for (let k = 0; k < 80 && alive() && !nearZero(); k++){ const cur = i.S.bz; let d = ((goal - cur + 540) % 360) - 180; i.set('bz', cur + Math.sign(d) * Math.min(Math.abs(d), 3)); i.reset(); await dhWait(30); } } await dhWait(400); }), title: 'Zero again on the contact', enter: s => { s.bz0 = I().S.bz; setTimeout(() => { window.__indShow && window.__indShow([{ p: 'bezel', t: 'Bezel: click here and drag' }, { p: 'needle', t: 'Bring the 0 under the needle' }], 'dial', true); }, 60); if (window.__setLock) window.__setLock('bezel', false, true); },
      text: s => 'The needle moved off 0 when it touched. <b>Click the bezel</b> (the black ring round the dial, in the lit window) and <b>drag it round</b> with your mouse until the <b>0 mark sits right under the needle</b>, just like turning a real bezel with your thumb.\nNow every reading is measured from this contact.' + live(nearZero() && I().S.bz !== s.bz0 ? 'The needle is on 0.' : 'Needle at ' + (I().signed() / I().S.grad).toFixed(1) + ' marks from 0.'),
      waitFor: s => I().touching() && nearZero() && I().S.bz !== s.bz0 },
    { target: '#gl', spot: 'work', box: [200, 120], drag: true, stock: 'left', dir: 'left', title: 'Drag across the surface', howLabel: 'Do it for me', how: () => doItForMe(window.__dragStock(-1, () => I().S.x > 1.1)), enter: s => { s.mn = 9; s.mx = -9; const i = I(); if (!i.touching()){ i.set('pre', .0022); i.set('bz', i.p() / i.perRev() * 360); } i.set('x', -1.5); i.reset(); },
      text: s => 'The indicator sits at the <b>left end</b> of the block. Click the lit block and <b>drag it slowly to the left</b>: the block slides under the plunger and the indicator travels to the right end. Watch the needle.\nThe readings under the picture keep the highest and lowest it reached.' + live('The needle has been between ' + (I().S.lo == null ? '—' : (I().S.lo / I().S.grad).toFixed(1).replace(/^-(0\.0)$/, '$1')) + ' and ' + (I().S.hi == null ? '—' : (I().S.hi / I().S.grad).toFixed(1).replace(/^-(0\.0)$/, '$1')) + ' marks.'),
      waitFor: s => { const x = I().S.x; s.mn = Math.min(s.mn, x); s.mx = Math.max(s.mx, x); return s.mn < -1 && s.mx > 1; } },
    { target: '#cards', title: 'How flat is it', next: 'Next', text: () => { const i = I(), S = i.S; return 'High minus low is the swing of the needle along the block: <b>' + (S.hi == null ? '—' : (S.hi - S.lo).toFixed(4)) + ' in</b>.\nA block that is tilted also shows a drift one way, so look at the pattern as well as the number.\nPress <b>Show actual</b> to compare with the true flatness.'; } },
    { target: '#panel .sec[data-k="work"]', also: ['#cards', '#graphBox'], title: 'Let the machine sweep it', point: '#sweepBtn', enter: () => { I().S.sweepMsg = ''; },
      text: () => 'You do not have to slide the block by hand. Press <b>Auto sweep the block</b>: the machine lowers the tip to a good preload, runs the whole block under it at a steady speed, and works out the high, low and swing for you. See the <b>indication graph</b> lit up? It draws the surface rising and falling as the machine goes. It is here <b>only to help you learn</b>: at a real machine you will not have this graph, just the needle and your eyes.'+(I().S.sweep ? live('Sweeping now. Watch the needle and the graph fill in.') : /^Done/.test(I().S.sweepMsg || '') ? live(I().S.sweepMsg) : '')+'\nA lever indicator only works dragged one way, so for a lever the machine starts at the far end and sweeps toward you.',
      waitFor: () => /^Done/.test(I().S.sweepMsg || '') },
    { target: '#workSel', title: 'Now a spinning shaft', point: '#workSel', enter: () => { I().S.spin = false; },
      text: () => 'The second way: a shaft turning on its centers or in a chuck.\nPick one of the <b>Shaft</b> choices in the Work list.' + live(I().WORKS[I().S.work].type === 'cyl' ? 'Shaft chosen: ' + I().WORKS[I().S.work].name + '.' : 'Still on a block.'),
      waitFor: () => I().WORKS[I().S.work].type === 'cyl' },
    { target: '#panel .sec[data-k="pre"], #gl', also: ['#panel .sec[data-k="bezel"]'], title: 'Preload and zero on the shaft', point: () => window.__ind.touching() && turns() > .85 ? '#zeroBtn' : '#hR', enter: s => { const i = I(); i.set('x', 0); i.set('pre', -.01); i.reset(); s.bz0 = i.S.bz; },
      text: () => { const i = I(), rv = i.p() / i.perRev(); return 'Zero, touch, zero again, tap, just as before. A shaft needs more preload, about <b>one full turn</b>: the needle goes once around and comes back to the top, so the tip can follow the low side and the dial numbers stay upright.\nThen zero the bezel.' + live(preSayFull(i, rv)); },
      waitFor: s => { const i = I(), rv = i.p() / i.perRev(); return i.touching() && rv > .85 && rv < 1.3 && Math.abs(i.signed()) < i.S.grad * .6 && i.S.bz !== s.bz0; } },
    { target: '#spinRow, #gl', title: 'Spin it', point: '#spinBtn', enter: () => { onShaft(); I().reset(); },
      text: () => 'Press <b>Spin it</b>. The needle swings once every turn of the shaft if it does not run true.' + live(I().S.spin ? 'Spinning. The needle swings between ' + (I().S.lo == null ? '—' : (I().S.lo / I().S.grad).toFixed(1).replace(/^-(0\.0)$/, '$1')) + ' and ' + (I().S.hi == null ? '—' : (I().S.hi / I().S.grad).toFixed(1).replace(/^-(0\.0)$/, '$1')) + ' marks.' : 'Not spinning yet.'),
      waitFor: () => I().S.spin && I().S.hi != null && (I().S.hi - I().S.lo) > .0002 },
    { target: '#cards', title: 'Read the runout', keepRun: true, next: 'Next', text: () => { const S = I().S; window.__gdTIR = S.hi == null ? null : S.hi - S.lo; window.__gdWork = S.work; return 'The circular runout at this one spot is <b>' + (S.hi == null ? '—' : (S.hi - S.lo).toFixed(4)) + ' in</b>: high minus low over one full turn, with the indicator NOT moved along the shaft (the reading is called the TIR, total indicator reading).\nIt only becomes total runout when you slide the indicator along the whole length while the shaft turns.\nThe shaft is off-center by half that.\nPress <b>Show actual</b> to check it.'; } },
    { target: '#panel .sec[data-k="run"]', also: ['#gl', '#cards'], title: 'Runout mode', point: () => window.__ind.S.run ? null : '#runBtn', enter: () => { onShaft(); const i = I(); if (i.S.run) press('#runBtn'); i.S.spin = true; },
      text: () => { const i = I(), S = i.S, R = S.run ? i.runInfo() : null; return 'Turn on <b>Runout mode</b> while the shaft spins. Every mark the needle reaches turns orange. The <b>blue</b> line is the low end and the <b>green</b> line is the high end, so you can see the runout on the dial itself.\nLet the shaft make one full turn.' + live(!S.run ? 'Runout mode is off.' : !R ? 'Waiting for the tip to touch.' : S.runDeg < 359.5 ? 'Turned ' + Math.round(S.runDeg) + '° of 360°.' : 'Full turn done: circular runout ' + R.tir.toFixed(4) + ' in, about ' + (R.tir / S.grad).toFixed(1) + ' marks of color.'); },
      waitFor: () => { const S = I().S; return S.run && S.runDeg >= 359.5 && S.pLo != null; } },
    { target: '#gl', spot: 'work', box: [200, 120], drag: true, stock: 'left', dir: 'left', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const i = I(); if (!i.S.spin){ { const e = document.querySelector('#spinBtn'); if (e && e.offsetParent && !e.disabled && alive()) await dhStep({}, e, alive); else i.S.spin = true; } await dhWait(600); } if (!i.touching()) i.set('pre', .003); await window.__dragStock(-1, () => I().S.x > 1.2)(alive); await dhWait(600); { const e = document.querySelector('#rstBtn'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); } for (let w = 0; w < 25 && alive() && !(i.S.spin && i.S.hi != null && (i.S.hi - i.S.lo) > .0002); w++) await dhWait(200); }), keepRun: true, title: 'Check along the shaft', enter: () => { onShaft(); I().set('x', -1.5); I().reset(); setTimeout(() => { try { const T3 = I().three; T3.camera.position.set(0, 1.25, 7.5); T3.controls.target.set(0, .55, 0); T3.controls.update(); } catch (e) {} }, 260); },
      text: () => 'Runout is not the same everywhere on a shaft that is cocked or bent.\n<b>Drag the lit block to the left</b> to slide the plunger along the shaft to near the far end, press <b>Reset peaks</b>, and read the swing again.' + live('Position ' + I().S.x.toFixed(3) + ' in, swing ' + (I().S.hi == null ? '—' : (I().S.hi - I().S.lo).toFixed(4)) + ' in.'),
      waitFor: () => I().S.spin && Math.abs(I().S.x) > 1.2 && I().S.hi != null && (I().S.hi - I().S.lo) > .0004 },
    { target: '#panel .sec[data-k="work"]', also: ['#cards', '#graphBox'], title: 'Let the machine turn the shaft', point: '#sweepBtn', enter: () => { I().S.spin = false; I().S.sweepMsg = ''; },
      text: () => 'With a shaft the button reads <b>Auto sweep: one full turn</b>. The machine lowers the tip, turns the shaft exactly once at a steady speed, and reports the high, low and circular runout (TIR) at that spot.'+(I().S.sweep ? live('Turning the shaft once&') : /^Done/.test(I().S.sweepMsg || '') ? live(I().S.sweepMsg) : '')+'\nIt checks one spot only. Slide along the shaft and sweep again to see how the runout changes.',
      waitFor: () => /^Done/.test(I().S.sweepMsg || '') },
    { target: '#typeSeg', title: 'The lever (test) type', point: '#typeSeg [data-t="lever"]', enter: () => { I().S.spin = false; },
      text: () => 'So far you used a <b>plunger</b> indicator: it moves straight in and out.\nThe other kind is a <b>lever</b> (test) indicator, with a stylus on a pivot. Pick <b>Lever (test)</b>.\nOne rule to remember for the lever type: <b>only move the work in the direction opposite to where the stylus points</b>, so the stylus trails behind it like a drag. Pushing against the way it points can bend or snap the stylus. If you ever do, a red warning will tell you.' + live(I().S.type === 'lever' ? 'Lever type chosen.' : 'Still on the plunger type.'),
      waitFor: () => I().S.type === 'lever' },
    { target: '#dialMap', also: ['#gl'], title: 'Reading a lever dial', next: 'Next', enter: () => leverReady(),
      text: () => { const g = I().S.grad; return 'The lever dial is <b>balanced</b>: 0 is at the top and the numbers count <b>up both ways</b> from it, so the needle goes right for plus and left for minus, the same rule as before.\nThere is <b>no counter</b>. The range is short (the needle seldom goes more than a half turn each way), so you never have to count turns. Each small mark is ' + g + ' in, and each numbered line is ten marks, so a needle on the 2 is ' + (20 * g).toFixed(4) + ' in either side of 0.\nThe numbers on the left half and the right half match. Read the number the needle has passed, add the marks beyond it, and say which side it is on.' + live('Needle at ' + (I().signed() / g).toFixed(0) + ' marks.'); } },
    { target: '#gl', also: ['#dialMap'], title: 'Push the stylus both ways', howLabel: 'Do it for me', how: () => doItForMe(async alive => { const i = I(), m = () => i.signed() / i.S.grad; for (let k = 0; k < 260 && alive() && m() <= 6; k++){ window.__fineTurn && window.__fineTurn(.0002); await dhWait(30); } await dhWait(500); for (let k = 0; k < 420 && alive() && m() >= -6; k++){ window.__fineTurn && window.__fineTurn(-.0002); await dhWait(30); } await dhWait(500); }), enter: s => { if (window.__setLock) ['clamp', 'post', 'fine'].forEach(k => { try { window.__setLock(k, false, true); } catch (e) {} }); setTimeout(() => { window.__indShow && window.__indShow([{ p: 'face', t: 'The case: drag down, then up' }], 'iso'); }, 60); { const i = I(); if (!(i.S.type === 'lever' && i.touching())) leverReady();   /* a dial the learner just zeroed by hand is kept as it is: on a spinning shaft the needle is off zero at this instant */ } s.pos = false; s.neg = false; },
      text: s => '<b>Press the case</b> of the indicator (the dial, in the lit window) and <b>drag it down</b>, then <b>up</b> past where you started. Down lowers the indicator, so the stylus tip is pressed <b>straight down onto the work</b> (plus); up lifts it off (minus). Watch the needle go to the right side of the dial for plus, then to the left side for minus, always counting up from 0.\nThis only moves the tip up and down: it never drags the stylus sideways. Sliding the work under the stylus comes later, and that has a direction rule: never push the tip against the way it points.\nOn the bench a high spot sends the needle right, a low spot sends it left.' + live((s.pos ? 'Plus side done. ' : 'Plus side: drag the case down. ') + (s.neg ? 'Minus side done.' : 'Minus side: drag it up.')),
      waitFor: s => { const i = I(), m = i.signed() / i.S.grad; if (m > 5) s.pos = true; if (m < -5) s.neg = true; return s.pos && s.neg; } },
    { target: '#gl', drag: true, dir: 'down', get spot(){ return window.__ind && window.__ind.touching() && turns() > .25 ? 'bezel' : 'face'; }, set spot(v){}, howLabel: 'Do it for me', how: () => doItForMe(async alive => { const i = I(), gl = $('gl'), pe = (t, q) => gl.dispatchEvent(new PointerEvent(t, { clientX: q.x, clientY: q.y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, pointerId: 79, pointerType: 'mouse' }));
        for (let k = 0; k < 400 && alive() && !(i.touching() && turns() > .4); k++){ window.__fineTurn && window.__fineTurn(.0002); await dhWait(30); } await dhWait(500);
        for (let pass = 0; pass < 8 && alive() && !nearZero(); pass++){ const d = window.__guideDrag({ spot: 'bezel' }); if (!d || !d.pts || d.pts.length < 2) break; const P = d.pts; if (!await dhGo(P[0].x, P[0].y, 700, alive)) return; dhRip(); pe('pointerdown', P[0]); for (let k = 1; k < P.length && alive() && !nearZero(); k++){ pe('pointermove', P[k]); await dhGo(P[k].x, P[k].y, 40, alive); } pe('pointerup', P[P.length - 1]); await dhWait(350); }
        if (alive() && !nearZero()){ const goal = (i.p() / i.perRev() * 360) % 360; for (let k = 0; k < 80 && alive() && !nearZero(); k++){ const cur = i.S.bz; let d = ((goal - cur + 540) % 360) - 180; i.set('bz', cur + Math.sign(d) * Math.min(Math.abs(d), 3)); i.reset(); await dhWait(30); } } await dhWait(400); }), title: 'Preload and zero the lever', enter: s => { if (window.__setLock) ['clamp', 'post', 'fine', 'bezel'].forEach(k => { try { window.__setLock(k, false, true); } catch (e) {} }); leverOnShaft(); const i = I(); i.set('x', 0); i.set('pre', -.01); i.S.dir = 1; i.reset(); s.bz0 = i.S.bz; },
      text: () => { const i = I(), rv = i.p() / i.perRev(); return 'Same routine as the plunger: <b>press the case of the indicator</b> (the dial, in the lit window) and <b>drag it down</b> until the stylus is in <b>light contact</b>, about half a turn of preload, then <b>click the bezel and drag it round</b> until the 0 sits under the needle. The tap check was already done in the air, before it touched.\nOn a real one, keep the stylus close to <b>parallel</b> with the surface: the steeper it sits, the bigger the cosine error.' + live(preSay(i, rv)); },
      waitFor: s => { const i = I(), rv = i.p() / i.perRev(); return i.touching() && rv > .25 && rv < .85 && Math.abs(i.signed()) < i.S.grad * .6 && i.S.bz !== s.bz0; } },
    { target: '#spinRow, #gl', title: 'A lever drags one way only', point: () => window.__ind.S.spin ? '#dirBtn' : '#spinBtn', howLabel: 'Show me', how: () => doItForMe(async alive => { const i = I(); if (!i.S.spin){ const e = document.querySelector('#spinBtn'); if (e && e.offsetParent && !e.disabled && alive()) await dhStep({}, e, alive); else i.S.spin = true; } for (let w = 0; w < 40 && alive() && !(i.S.hi != null && (i.S.hi - i.S.lo) > .0002); w++) await dhWait(250); { const e = document.querySelector('#dirBtn'); if (e && e.offsetParent && !e.disabled && alive()) await dhStep({}, e, alive); } await dhWait(2200); }),
      enter: s => { leverOnShaft(); I().set('x', 0); I().S.dir = 1; },
      text: s => 'Remember the rule: the work may only move <b>opposite to the way the stylus points</b>, so the stylus <b>trails</b> behind and is pulled, never pushed. Pushing into the way it points can bend or snap the stylus and ruins the reading.\nThe simulator keeps you safe: the shaft only ever turns the safe way, and sliding the work the other way while it touches is refused with a note.\nPress <b>Spin it</b> and read the runout. Then try <b>Turn</b>: it will not reverse.' + live(I().S.spin && I().S.dir === 1 ? (I().S.hi != null && (I().S.hi - I().S.lo) > .0002 ? 'Turning the safe way: the swing so far is ' + (I().S.hi - I().S.lo).toFixed(4) + ' in.' : 'Turning the safe way. Give it a moment.') : 'Not spinning yet.'),
      waitFor: s => { const i = I(); return i.S.spin && i.S.dir === 1 && !i.digging() && i.S.hi != null && (i.S.hi - i.S.lo) > .0002; } },
    { target: '#cards', title: 'Compare with the plunger', next: 'Next', text: () => { const S = I().S; return 'The lever reads <b>' + (S.hi == null ? '—' : (S.hi - S.lo).toFixed(4)) + ' in</b> of runout here.' + (window.__gdTIR != null && S.hi != null ? ' The plunger read <b>' + window.__gdTIR.toFixed(4) + ' in</b>.' : '') + '\nThe plunger and the lever should agree. The lever is handy where a plunger cannot reach, but remember: it only drags one way.'; } },
    { title: 'You can use an indicator now', text: 'You picked a graduation, set the preload, zeroed the bezel, dragged across a surface and read the runout of a spinning shaft.\nIn the shop the indicator hangs on a magnetic base or an arm, and runout is checked at a few places along the shaft.' }
  ];
  // ---- preparation first: clean the tip, clean the surface, check the stand and the graduation, check that a tap comes back to the same mark; only then zero, a light contact, zero again and the sweep ----
  { const wipe = id => async alive => { const e = document.querySelector(id); if (e && !e.disabled && alive()) await dhStep({}, e, alive); await dhWait(900); };
    const dragStock = window.__dragStock = (sign, done) => async alive => { const sp = window.__guideSpot && window.__guideSpot('work'), g = $('gl'); if (!sp || !g || !alive()) return; const pe = (t, x) => g.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: sp.y, button: 0, buttons: t === 'pointerup' ? 0 : 1, bubbles: true, pointerId: 78, pointerType: 'mouse' })); const sx = sp.x - (I().S.type === 'lever' ? sign * 120 : 0); if (!await dhGo(sx, sp.y, 800, alive)) return; dhRip(); pe('pointerdown', sx); let x = sx; for (let k = 0; k < 200 && alive() && !done(); k++){ x += sign * 5; pe('pointermove', x); await dhGo(x, sp.y, 30, alive); } pe('pointerup', x); await dhWait(700); };   // (the hand presses the block in the 3D view and drags it slowly, exactly as the learner does)
    const wipe3d = window.__wipe3d = part => async alive => { const sp0 = window.__guideSpot && window.__guideSpot(part), g = $('gl'); if (!sp0 || !g || !alive()) return; const hb = document.querySelector('.gd-hole:not(.none)'), hr = hb && hb.getBoundingClientRect(), sp = hr && hr.width > 20 ? { x: Math.max(hr.left + 10, Math.min(hr.right - 10, sp0.x)), y: Math.max(hr.top + 10, Math.min(hr.bottom - 10, sp0.y)) } : sp0; if (!await dhGo(sp.x, sp.y, 800, alive)) return; dhRip(); await dhWait(350); if (!alive()) return; for (const t of ['pointerdown', 'pointerup']) g.dispatchEvent(new PointerEvent(t, { clientX: sp.x, clientY: sp.y, button: 0, buttons: t === 'pointerdown' ? 1 : 0, bubbles: true, pointerId: 77, pointerType: 'mouse' })); await dhWait(900); };   // (the hand glides to the real tip or surface in the 3D view and clicks it)
    const closeUp = () => setTimeout(() => { try { const T3 = I().three; T3.camera.position.set(0, 1.25, 7.5); T3.controls.target.set(0, .55, 0); T3.controls.update(); } catch (e) {} }, 260);
    const marksOff = s => { const i = I(); return i.signed() / i.S.grad - s.m0; };
    TOURS.ind.push(
      { target: '#gl', spot: 'plunger', box: [190, 190], title: 'Clean the tip', howLabel: 'Do it for me', how: () => doItForMe(wipe3d('plunger')),
        enter: () => { readyAt(-.01); I().dirtSet(true, true); closeUp(); },
        text: () => 'Always start clean. The <b>contact tip</b> at the bottom of the indicator is the only thing that touches the part, so a speck of grit, a chip or a film of oil on it is read as part of the part.\nWipe it with a clean, lint-free cloth. <b>Click the lit contact tip</b> to wipe it and the dark specks go away.' + live(I().S.dirt.tip ? 'Grit on the tip: it would read about 0.0003 in high.' : 'The tip is clean.'),
        waitFor: () => !I().S.dirt.tip },
      { target: '#gl', spot: 'work', box: [260, 180], title: 'Clean the surface', keepDirt: true, howLabel: 'Do it for me', how: () => doItForMe(wipe3d('work')),
        enter: () => { readyAt(-.01); I().dirtSet(I().S.dirt.tip, true); closeUp(); },
        text: () => 'Now the top: the <b>surface you are going to measure</b> (the part, or the reference surface). Wipe it too. A chip under the tip lifts the reading exactly like grit on the tip.\n<b>Click the lit surface</b> to wipe it.' + live(I().S.dirt.top ? 'Grit on the surface: it would read about 0.0004 in high.' : 'The surface is clean.'),
        waitFor: () => !I().S.dirt.top },
      { target: '#tapBtn', also: ['#gl'], title: 'When it does not come back', keepStuck: true, point: '#tapBtn', howLabel: 'Show me', how: () => doItForMe(async alive => { const e = document.querySelector('#tapBtn'); if (e && !e.disabled && alive()) await dhStep({}, e, alive); await dhWait(1600); }),
        enter: s => { readyAt(-.01); const i = I(); i.stickSet(true); s.n = i.S.taps || 0; s.m0 = i.signed() / i.S.grad; },
        text: s => { const i = I(); return 'Here is an indicator with a problem. Note the mark the needle is on, then press <b>Tap the plunger</b>.\nThis time the needle does <b>not</b> come back to the same mark.' + live((i.S.taps || 0) > s.n && !i.tapping() ? 'It came back ' + Math.abs(marksOff(s)).toFixed(0) + ' marks away from where it started. That is a failed check.' : i.tapping() ? 'Watch the needle…' : 'Not tapped yet.'); },
        waitFor: s => { const i = I(); return (i.S.taps || 0) > s.n && !i.tapping() && Math.abs(marksOff(s)) >= 2; } },
      { target: '#gl', also: ['#tapBtn'], title: 'What to do about a bad indicator', keepStuck: true, next: 'Next',
        enter: s => { const i = I(); s.m0 = s.m0 == null ? 0 : s.m0; },
        text: () => 'A needle that does not return to the same mark means the indicator <b>cannot be trusted</b>. What to do:\n<b>1.</b> Clean the tip and the spindle, check the stand and the clamp, and tap it again.\n<b>2.</b> If it still comes back to a different mark, <b>stop using it</b>: tag it so nobody else grabs it, and have it <b>recalibrated or repaired</b>, or use another indicator.\n<b>3.</b> Never measure with it and "correct" the numbers afterward: the error is different on every tap.' + live('This one is stuck ' + Math.abs(I().signed() / I().S.grad).toFixed(0) + ' marks off. The next lesson uses a good indicator.') }
    );
    const order = ['Clean the tip', 'Clean the surface', 'The indicator and its stand', 'What one mark is worth', 'Pick the graduation', 'The finer marks', 'First, learn to read the dial', 'Meet the dial', 'What every mark is worth', 'Needle to the right', 'Needle to the left', 'Read the needle', 'The small counter: 1, 2, 3', 'The big needle: the reading inside one turn', 'Plunger or lever: which one?', 'Tap it: does it come back?', 'When it does not come back', 'What to do about a bad indicator', 'Zero it before it touches', 'A light touch', 'Zero again on the contact'];
    const intro = TOURS.ind[0];
    const head = [intro].concat(order.map(t => { const s = TOURS.ind.find(x => x.title === t); if (!s) console.warn('prep order: no step', t); return s; }).filter(Boolean));
    const rest = TOURS.ind.filter(s => head.indexOf(s) < 0); TOURS.ind.length = 0; head.concat(rest).forEach(s => TOURS.ind.push(s));
    // the lever (test) indicator gets the same preparation, and its guided motion is only ever the safe way (the stylus trailing)
    const lvOn = () => { leverReady(); I().set('pre', -.01); I().reset(); };
    const lvSteps = [
      { target: '#gl', spot: 'stylus,work', box: [300, 200], title: 'Clean the stylus tip and the surface', keepDirt: true, howLabel: 'Do it for me', how: () => doItForMe(async alive => { await wipe3d('stylus')(alive); await wipe3d('work')(alive); }),
        enter: () => { lvOn(); I().dirtSet(true, true); closeUp(); },
        text: () => 'The lever indicator needs the same care before anything else. The <b>ball at the end of the stylus</b> is the only thing that touches the part, and the surface under it must be clean too.\n<b>Click the lit stylus tip</b> to wipe it, then <b>click the lit surface</b>.' + live((I().S.dirt.tip ? 'Stylus tip: grit. ' : 'Stylus tip: clean. ') + (I().S.dirt.top ? 'Surface: grit.' : 'Surface: clean.')),
        waitFor: () => !I().S.dirt.tip && !I().S.dirt.top },
      { target: '#gl', spot: 'face,stylus', box: [60, 60], drag: 'tap', title: 'Tap the stylus: does it come back?', howLabel: 'Do it for me', how: () => doItForMe(async alive => { await window.__wipe3d('stylus')(alive); await dhWait(1600); }),
        enter: s => { lvOn(); setTimeout(() => { try { const T3 = I().three; T3.camera.position.set(0, 1.25, 7.5); T3.controls.target.set(0, .55, 0); T3.controls.update(); } catch (e) {} }, 260); const i = I(); s.n = i.S.taps || 0; s.m0 = i.signed() / i.S.grad; },
        text: s => { const i = I(); return 'Before the stylus touches the part, check the indicator itself: note the mark the needle is on, <b>click the lit stylus ball</b> to tap it, and it must swing back to <b>exactly the same mark</b>.\nIf it does not, do not use it (see the plunger lesson on what to do).' + live((i.S.taps || 0) > s.n && !i.tapping() ? (Math.abs(i.signed() / i.S.grad - s.m0) <= .6 ? 'Back on the same mark: good.' : 'It came back to a different mark.') : i.tapping() ? 'Watch the needle…' : 'Not tapped yet.'); },
        waitFor: s => { const i = I(); return (i.S.taps || 0) > s.n && !i.tapping() && Math.abs(i.signed() / i.S.grad - s.m0) <= .6; } }
    ];
    TOURS.ind.push(...lvSteps);
    { const T = TOURS.ind; const take = t => { const k = T.findIndex(s => s.title === t); return k < 0 ? null : T.splice(k, 1)[0]; };
      const both = take('Push the stylus both ways'); const k1 = T.findIndex(s => s.title === 'Reading a lever dial');
      const c = take('Clean the stylus tip and the surface'), tp = take('Tap the stylus: does it come back?');
      const k2 = T.findIndex(s => s.title === 'Reading a lever dial'); T.splice(k2 + 1, 0, c, tp);
      const k3 = T.findIndex(s => s.title === 'Preload and zero the lever'); if (both) T.splice(k3 + 1, 0, both); }
  }
  // pointers for the new steps
  // ---- 3D pointers (ask 110): every indicator step that talks about a part of the real indicator points at it ----
  (() => { const P = (title, list, view, keep) => { const s = TOURS.ind.find(x => x.title === title); if (!s) return console.warn('ptr110: no step', title); const e0 = s.enter; s.enter = function(st){ if (e0) e0.call(this, st); setTimeout(() => { window.__indShow && window.__indShow(list, view, keep !== false); }, 80); }; if (s.target !== '#gl' && !(s.also || []).includes('#gl')) s.also = (s.also || []).concat('#gl'); };   // the picture stays lit so the pointer reads
    const Q = (sel, list, view) => { const s = TOURS.ind.find(x => x.target === sel); if (!s) return console.warn('ptr110: no target', sel); const e0 = s.enter; s.enter = function(st){ if (e0) e0.call(this, st); setTimeout(() => { window.__indShow && window.__indShow(list, view, true); }, 80); }; };
    P('Clean the tip', [{ p: 'plunger', t: 'Tip: the only part that touches the work' }], 'iso');
    P('Clean the surface', [{ p: 'work', t: 'The surface you will measure' }], 'iso');
    P('When it does not come back', [{ p: 'plunger', t: 'Tap it' }, { p: 'needle', t: 'Needle: back on a different mark' }], 'iso');
    P('Clean the stylus tip and the surface', [{ p: 'stylus', t: 'Stylus tip: wipe it clean' }], 'iso');
    P('Tap the stylus: does it come back?', [{ p: 'stylus', t: 'Tap it: the needle must return' }, { p: 'needle', t: 'Needle: same mark' }], 'iso');
    P('Pick the graduation', [{ p: 'face', t: 'The marks change value' }], 'dial');
    Q('#zeroBtn', [{ p: 'bezel', t: 'Bezel: turn it to put 0 under the needle' }, { p: 'needle', t: 'Needle: sits on 0' }], 'dial');
    Q('#tapBtn', [{ p: 'plunger', t: 'Plunger: tapped, it springs back' }, { p: 'needle', t: 'Needle: must return to 0' }], 'iso');
    P('Drag across the surface', [{ p: 'work', t: 'The work slides under the tip' }, { p: 'plunger', t: 'Tip: rides the surface' }, { p: 'needle', t: 'Needle: shows every rise and dip' }], 'iso');
    P('How flat is it', [{ p: 'needle', t: 'Swing of the needle = high minus low' }], 'dial');
    P('Let the machine sweep it', [{ p: 'plunger', t: 'Tip: lowered for you' }, { p: 'work', t: 'The block runs under the tip' }], 'iso');
    P('Now a spinning shaft', [{ p: 'work', t: 'Shaft: turns on its centers' }], 'iso');
    P('Preload and zero on the shaft', [{ p: 'knob', t: 'Fine knob: about one full turn of preload' }, { p: 'bezel', t: 'Bezel: then zero it' }], 'iso');
    P('Spin it', [{ p: 'work', t: 'Shaft: spins under the tip' }, { p: 'needle', t: 'Needle: swings once per turn' }], 'iso');
    P('Read the runout', [{ p: 'needle', t: 'High to low swing = the runout' }], 'dial');
    P('Runout mode', [{ p: 'face', t: 'Orange marks: where the needle reached' }], 'dial');
    P('Let the machine turn the shaft', [{ p: 'work', t: 'Shaft: turns exactly once' }, { p: 'needle', t: 'Needle: records the swing' }], 'iso');
    P('The lever (test) type', [{ p: 'stylus', t: 'Stylus: swings on its pivot' }], 'iso');
    P('Reading a lever dial', [{ p: 'zero', t: '0 is at the top' }, { p: 'needle', t: 'Right is plus, left is minus' }], 'dial');
    P('Push the stylus both ways', [{ p: 'stylus', t: 'Stylus: pushed both ways' }, { p: 'needle', t: 'Needle: right plus, left minus' }], 'iso');
    P('Preload and zero the lever', [{ p: 'stylus', t: 'Stylus: about half a turn of preload' }, { p: 'bezel', t: 'Bezel: then zero it' }], 'iso');
    P('A lever drags one way only', [{ p: 'stylus', t: 'Stylus must trail behind the work' }, { p: 'work', t: 'The work moves away from the tip' }], 'iso');
    P('Compare with the plunger', [{ p: 'needle', t: 'Lever runout' }], 'dial');
    const along = TOURS.ind.find(x => x.howLabel && /Along the work/.test(String(x.text))); if (along){ const e0 = along.enter; along.enter = function(st){ if (e0) e0.call(this, st); setTimeout(() => { window.__indShow && window.__indShow([{ p: 'plunger', t: 'Tip: slide it along the shaft' }], 'iso', true); }, 80); }; }
  })();
  // NEWTOURS>>
/*GAGE:tours*/

  const build = u => {
    curUnit = u;
    const t = TOURS[tool], list = (typeof t === 'function' ? t(u) : t).filter(s => !s.hands || window.__hands);   // (the 3D hands are switched off unless js/hands.js is loaded)
    let first = true;
    STEPS.splice(0, STEPS.length, ...list.flatMap(s => {
      if (!s.flat || !$('flat')) return [s];
      const out = [s, FLAT(s, first)]; first = false;
      if (s.loupe) out.push(LOUPE(s));
      return out;
    }));
  };
  build('in');
  const pressUnits = u => { const b = document.querySelector(`aside [data-units="${u}"]`); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); };

  /* ---------- the button, under the range line ---------- */
  const pair = document.createElement('span'); pair.className = 'gd-pair';
  slot.appendChild(pair);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.id = 'guideBtn'; btn.className = '';
  btn.innerHTML = '<span class="gd-q" aria-hidden="true">?</span><span>How do I use it?</span>';
  btn.setAttribute('aria-label', 'How do I use it? A guided walkthrough of one measurement');
  btn.dataset.tip = 'How do I use it?\nWalks you through one real measurement on the 3D tool, step by step.';
  pair.appendChild(btn);

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
.gd-pair{display:inline-flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap}
#guideBtn{position:static;display:inline-flex;align-items:center;justify-content:center;gap:10px;width:100%;max-width:250px;margin:8px auto 18px;padding:12px 18px;border-radius:12px;border:1px solid color-mix(in srgb,var(--accent) 70%,#fff)!important;background:linear-gradient(180deg,color-mix(in srgb,var(--accent) 80%,#fff),var(--accent))!important;color:#07111f!important;font:inherit;font-size:15px;font-weight:700;letter-spacing:.01em;line-height:1.2;cursor:pointer;box-shadow:0 6px 18px color-mix(in srgb,var(--accent) 38%,transparent),inset 0 1px 0 rgba(255,255,255,.4)!important;transition:transform .15s ease,box-shadow .2s ease,filter .2s ease}
#guideBtn:hover{transform:translateY(-1px);filter:brightness(1.08);box-shadow:0 9px 24px color-mix(in srgb,var(--accent) 50%,transparent),inset 0 1px 0 rgba(255,255,255,.45)!important}
#guideBtn:active{transform:none;filter:brightness(.97)}
#guideBtn:focus-visible{outline:3px solid #fff;outline-offset:3px}
#guideBtn .gd-q{display:inline-grid;place-items:center;flex:none;width:24px;height:24px;border-radius:50%;background:rgba(7,17,31,.2);font-size:15px;font-weight:800}
@media (prefers-reduced-motion: reduce){#guideBtn{transition:none}#guideBtn:hover{transform:none}}
.gd{position:fixed;inset:0;z-index:900;pointer-events:none}
.gd-hole{position:fixed;left:0;top:0;border-radius:10px;box-shadow:0 0 0 2px var(--accent),0 0 18px 2px color-mix(in srgb,var(--accent) 55%,transparent);pointer-events:none;will-change:transform}
.gd-hole.none{display:none}
.gd-dim{position:fixed;inset:0;pointer-events:auto;background:rgba(4,5,7,.74)}
.gd-svg{position:fixed;inset:0;width:100%;height:100%;overflow:visible}
.gd-svg path{fill:none;stroke:var(--accent);stroke-width:3;stroke-linecap:round;filter:drop-shadow(0 0 4px rgba(0,0,0,.6))}
.gd-svg polygon{fill:var(--accent)}
.gd-drag{position:fixed;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.gd-drag .gd-glow{fill:none;stroke:var(--accent);stroke-opacity:.4;stroke-width:18;stroke-linecap:round;stroke-linejoin:round}
.gd-drag .gd-trail{fill:none;stroke:#fff;stroke-opacity:.95;stroke-width:5;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1 13;animation:gd-march .6s linear infinite}
.gd-drag .gd-done{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
.gd-drag .gd-head{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round;stroke-linejoin:round}
.gd-drag .gd-grab{fill:color-mix(in srgb,var(--accent) 22%,transparent);stroke:#fff;stroke-width:1.5}
.gd-drag .gd-ring{fill:none;stroke:var(--accent);stroke-width:1.5}
@keyframes gd-march{to{stroke-dashoffset:-15}}
.gd-hand{position:fixed;left:0;top:0;width:44px;height:44px;transform-origin:12px 1px;font-size:40px;line-height:1;color:#fff;pointer-events:none;will-change:transform,opacity;filter:drop-shadow(0 2px 3px rgba(0,0,0,.85)) drop-shadow(0 0 1px #000)}
.gd-hand svg,.gd-hand i{width:40px;height:40px}
.gd-lbl{position:fixed;left:0;top:0;z-index:6;pointer-events:none;max-width:calc(100vw - 16px);box-sizing:border-box;line-height:1.2;will-change:transform;font-size:13.5px;font-weight:700;letter-spacing:.02em;color:#0b0c0e;background:var(--accent);padding:5px 10px 5px 8px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,.55);display:flex;gap:6px;align-items:center}
.gd-track{position:absolute;pointer-events:none;visibility:hidden}
.gd-card{position:fixed;left:0;top:0;width:min(330px,calc(100vw - 24px));max-height:calc(100vh - 24px);max-height:calc(100dvh - 24px);overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;max-height:calc(100vh - 24px);overflow-y:auto;overscroll-behavior:contain;pointer-events:auto;background:var(--panel,#16181b);color:var(--ink,#ececee);border:1px solid color-mix(in srgb,var(--accent) 55%,transparent);border-radius:12px;padding:14px 16px 12px;box-shadow:0 14px 40px rgba(0,0,0,.55);font-size:13.5px;line-height:20px}
.gd-card h4{margin:0 26px 6px 0;font-size:15px;font-weight:600}
.gd-card p{margin:0;color:var(--muted,#8a8f97)}
.gd-card p b{color:var(--ink,#ececee)}
.gd-l{display:block}
.gd-l + .gd-l{margin-top:6px}
/* explanation text is normal weight; the key words inside it are color highlights, not bold */
.gd-card p .gd-l:not(.up){font-weight:400!important}
/* 2026-12-07 (user: too cluttered): the key words are colored and a little heavier, with no boxes round them */
.gd-card p b,.gd-card p .gd-l b{font-weight:600!important;color:color-mix(in srgb,var(--ph,#e8c547) 55%,#fff)!important;background:none;padding:0;border-radius:0}
.gd-card p .gd-l.ok b,.gd-card p .gd-l.tip b{background:none}
.gd-choose{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.gd-choose[hidden]{display:none}
.gd-card .gd-choose button{flex:1 1 40%;padding:9px 10px;font-size:13px;font-weight:600}
.gd-do{margin-top:8px;font-size:12px;color:var(--accent);display:flex;gap:6px;align-items:center}
.gd-do[hidden]{display:none}
.gd-card .gd-max{display:flex;width:100%;margin-top:10px;padding:7px 10px;gap:7px;align-items:center;justify-content:center;font-weight:600}
.gd-card .gd-max[hidden]{display:none}
.gd-card .gd-how{display:block;width:100%;margin-top:10px;padding:7px 10px;font-weight:600}
.gd-card .gd-how[hidden]{display:none}
.gd-cursor{position:fixed;left:0;top:0;z-index:100000;pointer-events:none;opacity:0;transition:opacity .25s ease}
.gd-cursor.on{opacity:1}
.gd-cursor svg{position:absolute;left:-3px;top:-2px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.5));transition:transform .15s ease;transform-origin:3px 2px}
.gd-cursor.grab svg{transform:scale(.82)}
.gd-cursor i{position:absolute;left:-14px;top:-14px;width:28px;height:28px;border-radius:50%;border:2px solid var(--accent);opacity:0}
.gd-cursor.click i{animation:gdRip .5s ease-out}
@keyframes gdRip{from{transform:scale(.3);opacity:1}to{transform:scale(1.6);opacity:0}}
.gd-card .gd-hands{display:flex;width:100%;margin-top:10px;padding:7px 10px;gap:7px;align-items:center;justify-content:center;font-weight:600}
.gd-card .gd-hands[hidden]{display:none}
.gd-hands.off .ic-eye,.gd-hands:not(.off) .ic-eyeoff{display:none}
.gd-opts{display:flex;gap:6px;margin-top:10px}
.gd-opts[hidden]{display:none}
.gd-opts button{flex:1;text-align:left;padding:7px 9px;font-weight:600;line-height:1.25}
.gd-opts button small{display:block;font-weight:400;opacity:.75;font-size:11px;margin-top:2px}
.gd-opts button.on{outline:2px solid var(--accent)}
.gd-max .ic-shrink{display:none}
.gd-max.on .ic-grow{display:none}
.gd-max.on .ic-shrink{display:inline-block}
.gd-foot{display:flex;align-items:center;gap:6px;margin-top:12px;position:sticky;bottom:-12px;margin-bottom:-12px;padding:8px 0 12px;background:var(--panel,#16181b)}
.gd-ptr{width:30px;height:30px;padding:0!important;display:grid;place-items:center;border-radius:8px!important;font-size:13px}.gd-ptr.off{opacity:.55}.gd-ptr .ic-on{display:inline}.gd-ptr .ic-off{display:none}.gd-ptr.off .ic-on{display:none}.gd-ptr.off .ic-off{display:inline}.gd-count{flex:1;font-size:11.5px;color:var(--muted,#8a8f97);font-variant-numeric:tabular-nums}
.gd-card button{padding:6px 14px;font:600 12.5px Inter,sans-serif;border-radius:8px;border:1px solid #3d4350;background:rgba(255,255,255,.04);color:#e8ecf4;cursor:pointer;transition:background-color .2s,border-color .2s,color .2s,box-shadow .2s,transform .15s}
.gd-card button:hover:not(:disabled),.gd-card button:focus-visible{border-color:var(--accent,#f5c542);color:#fff;background:color-mix(in srgb,var(--accent,#f5c542) 14%,transparent);box-shadow:0 0 12px color-mix(in srgb,var(--accent,#f5c542) 35%,transparent)}
.gd-card button:active:not(:disabled){transform:translateY(1px)}
.gd-card button.primary{border-color:var(--accent,#f5c542);color:var(--accent,#f5c542);background:color-mix(in srgb,var(--accent,#f5c542) 10%,transparent)}
.gd-card button:disabled{opacity:.38;cursor:default}
.gd-x{position:absolute;top:8px;right:8px;width:26px;height:26px;padding:0!important;display:grid;place-items:center;border-radius:50%!important}
body.guiding .dd-list{z-index:950}
body.guiding .flat{transition:filter .25s,opacity .2s ease}
body.guiding .flat.gd-away{opacity:0;visibility:hidden;pointer-events:none;transition:filter .25s,opacity .2s ease,visibility 0s linear .2s}
@media (prefers-reduced-motion: reduce){ .gd-drag .gd-trail{animation:none} body.guiding .flat,body.guiding .flat.gd-away{transition:none} }`;
  document.head.appendChild(css);

  /* ---------- the overlay ---------- */
  let dragged = 0, root = null, hole, dim, svg, card, stepI = 0, timer = 0, waitDone = false, clickOff = null, saved = null, lastText = '';
  // the hand that shows a drag: its path, the moving hand, and its label (see showDrag)
  let dragSvg = null, dragEls = null, hand = null, dragLbl = null, pressing = false, lastDragKey = '', lastLbl = '';
  let lastR = null, lastSide = -1, lastCard = null, lastSvg = '', arrowPath = null, arrowHead = null, cardW = 0, cardH = 0;
  // what is on screen now, easing toward where things belong: the window (x, y, w, h) and the card (x, y)
  let shown = null, lastPlaceT = 0;
  // every move to a step gets a new number; an automatic "move on" only runs if nothing has moved since
  let navId = 0;
  // the card's size is measured when its words change, not on every frame
  const measureCard = () => { card.style.removeProperty('width'); card._wv = ''; card.style.maxHeight = Math.max(120, innerHeight - 24) + 'px'; cardW = card.offsetWidth; cardH = card.offsetHeight; };   // (a card taller than the window scrolls inside itself instead of running off the page)
  // write a style only when it changes, so a still frame costs nothing
  const put = (el, prop, v) => { const k = '_' + prop; if (el[k] !== v){ el[k] = v; el.style[prop] = v; } };
  const mk = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; (parent || root).appendChild(e); return e; };
  const visible = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const fn = (v, s) => typeof v === 'function' ? v(s) : v;
  function targetOf(s){
    const sel = s.target || (s.spot ? '#view' : '');
    if (!sel) return null;
    for (const q of sel.split(',').map(x => x.trim())){
      const e = document.querySelector(q);
      if (visible(e)) return e;
    }
    return null;
  }
  // the box the window opens on: around the 3D spot while it is on screen, else the step's element
  // A mark on the flat view is found by a tracker: an invisible box placed inside the flat view itself, over the
  // mark, in the canvas's own layout units. Whatever the flat view does (grow to full height, shrink back, glide
  // between the two), the tracker goes with it, and its box on screen is exactly where the mark is. A mark
  // past an edge (the flat view only draws so much round the reading) gets a strip along that edge instead.
  let tracker = null;
  // the height gage's "below" notes sit at the top-left of the minimap while a flat-view step is lit, so the step's label never covers them
  function setNoteTop(on){ if (!!window.__flatNoteTop === on) return; window.__flatNoteTop = on; if (window.__flatRedraw) window.__flatRedraw(); }
  function flatBox(name){
    flatEdge = '';
    const raw = window.__guideFlatRaw && window.__guideFlatRaw(name), cv = raw && $(raw.cv);
    if (!raw || !cv || !cv.clientWidth || !cv.getClientRects().length) return null;
    const host = cv.offsetParent; if (!host) return null;
    if (!tracker){ tracker = document.createElement('div'); tracker.className = 'gd-track'; tracker.setAttribute('aria-hidden', 'true'); }
    if (tracker.parentNode !== host) host.appendChild(tracker);
    if (raw.note) flatEdge = 'note';
    const W = raw.w, H = raw.h, m = 2, band = 26;
    let [x0, y0, x1, y1] = raw.box;
    if (y0 >= H - 6){ flatEdge = 'bottom'; y0 = H - band; y1 = H - m; } else if (y1 <= 6){ flatEdge = 'top'; y0 = m; y1 = band; }
    if (x0 >= W - 6){ flatEdge = 'right'; x0 = W - band; x1 = W - m; } else if (x1 <= 6){ flatEdge = 'left'; x0 = m; x1 = band; }
    setNoteTop(flatEdge === 'note' || flatEdge === 'bottom' || y1 > H - 26);   // (what is lit reaches the foot, where the "below" notes usually sit)
    x0 = Math.max(m, x0); y0 = Math.max(m, y0); x1 = Math.min(W - m, x1); y1 = Math.min(H - m, y1);
    if (x1 - x0 < 14){ const c = (x0 + x1)/2; x0 = Math.max(m, c - 7); x1 = Math.min(W - m, c + 7); }
    if (y1 - y0 < 14){ const c = (y0 + y1)/2; y0 = Math.max(m, c - 7); y1 = Math.min(H - m, c + 7); }
    const kx = cv.clientWidth/W, ky = cv.clientHeight/H, ox = cv.offsetLeft + cv.clientLeft, oy = cv.offsetTop + cv.clientTop;
    const px = v => (Math.round(v*10)/10) + 'px';
    put(tracker, 'left', px(ox + x0*kx)); put(tracker, 'top', px(oy + y0*ky));
    put(tracker, 'width', px((x1 - x0)*kx)); put(tracker, 'height', px((y1 - y0)*ky));
    const b = tracker.getBoundingClientRect();
    return b.width > 2 && b.height > 2 ? b : null;
  }
  function boxOf(s){
    if (s.flatSpot && window.__guideFlatRaw) return flatBox(s.flatSpot) || (targetOf(s) ? targetOf(s).getBoundingClientRect() : null);
    // a mark on the flat view: the box the tool gives, kept inside the flat view's canvas
    if (s.flatSpot && window.__guideFlatSpot){
      const b = window.__guideFlatSpot(s.flatSpot), cv = $('flatCv'), cr = cv && cv.getBoundingClientRect();
      if (b && cr && cr.width > 2){
        const l = Math.max(cr.left + 2, b.left - 4), t = Math.max(cr.top + 2, b.top - 4);
        const r = Math.min(cr.right - 2, b.right + 4), bt = Math.min(cr.bottom - 2, b.bottom + 4);
        if (r - l > 8 && bt - t > 8) return { left: l, top: t, right: r, bottom: bt };
      }
    }
    if (s.spot && window.__guideSpot){
      const p = window.__guideSpot(s.spot), v = $('view'), vr = v && v.getBoundingClientRect();
      if (p && vr && p.x > vr.left && p.x < vr.right && p.y > vr.top && p.y < vr.bottom){
        const [w, h] = p.w ? [p.w, p.h] : s.box || [250, 170];   // a spot can say how big it is on screen
        const l = Math.max(vr.left + 4, p.x - w / 2), t = Math.max(vr.top + 4, p.y - h / 2);
        let o = { left: l, top: t, right: Math.min(vr.right - 4, l + w), bottom: Math.min(vr.bottom - 4, t + h) };
        // a step that has the person use a control in the side panel lights that control too (the window opens round the spot and the control), or the hand and the person would be working in the dark
        const tg = s.target && s.target !== '#gl' && s.target !== '#view' ? targetOf(s) : null;
        if (tg && tg.closest('aside')) for (const e of [tg].concat((s.also || []).map(q => document.querySelector(q)))){ if (!e || e.id === 'gl' || e.id === 'view' || !visible(e)) continue; const b = e.getBoundingClientRect(); o = { left: Math.min(o.left, b.left), top: Math.min(o.top, b.top), right: Math.max(o.right, b.right), bottom: Math.max(o.bottom, b.bottom) }; }
        return o;
      }
    }
    const t = targetOf(s);
    if (!t) return null;
    let r = t.getBoundingClientRect();
    // (s.also: more things this step has you touch; the window opens round all of them, or they would be dimmed and locked)
    if (s.also) for (const q of s.also){ const e = document.querySelector(q); if (!visible(e)) continue; const b = e.getBoundingClientRect(); r = { left: Math.min(r.left, b.left), top: Math.min(r.top, b.top), right: Math.max(r.right, b.right), bottom: Math.max(r.bottom, b.bottom) }; }
    return r;
  }
  // make sure what a step points at is showing: the side panel, the reading panel, the flat view
  function reveal(e){
    if (!e) return;
    const b = document.body;
    if (e.closest('aside') && b.classList.contains('side-off') && $('sideBtn')) $('sideBtn').click();
    if (window.__expandFor) window.__expandFor(e);   // (a category folded away in the sidebar opens for what a step points at)
    if (e.closest('#reading') && b.classList.contains('panel-off') && $('panelBtn')) $('panelBtn').click();
    if (e.closest('aside')) e.scrollIntoView({ block: 'center', behavior: 'auto' });
  }
  // the flat view floats over the 3D view: while the lit window round a spot on the tool would show it on top
  // of what the step points at, it fades out of the way, and comes back once the window moves off it or the walkthrough ends. Its box
  // is still measured while it is faded (display is untouched), so it can't flicker in and out.
  const flatEl = $('flat');
  let flatAway = false, flatOpened = false, flatMax0 = false;
  const flatIsMax = () => !!$('flatMaxBtn') && $('flatMaxBtn').getAttribute('aria-pressed') === 'true';
  // a flat-view step makes sure the flat view is there to see: opened if it was shut, grown if the window is too
  // small for it to show its scales in the corner, and scrolled to on a phone (where it sits under the 3D view)
  function showFlat(){
    const fl = $('flat'); if (!fl) return;
    if (fl.classList.contains('closed') && $('flatBtn')){ $('flatBtn').click(); flatOpened = true; }
    if (['ov-hide', 'ov-min', 'min'].some(c => fl.classList.contains(c)) && $('flatMaxBtn') && !flatIsMax()) $('flatMaxBtn').click();
    if (fl.classList.contains('docked')) fl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  // the card's button to grow the flat view to full height, or shrink it back, whichever it isn't now
  function syncHands(){
    const hb = card && card.querySelector('.gd-hands'); if (!hb) return;
    const off = !!(window.__guideHandsHidden && window.__guideHandsHidden());
    const ob = card.querySelector('.gd-opts'), opt = window.__guideHandsOption ? window.__guideHandsOption() : 1;
    if (ob){ ob.hidden = !STEPS[stepI].hands; ob.querySelectorAll('button').forEach(b => { b.classList.toggle('on', +b.dataset.opt === opt); b.setAttribute('aria-pressed', String(+b.dataset.opt === opt)); }); }
    hb.hidden = !STEPS[stepI].hands; hb.classList.toggle('off', off); hb.setAttribute('aria-pressed', String(off));
    hb.querySelector('span').textContent = off ? 'Show the hands' : 'Hide the hands';
  }
  function syncMax(){
    const b = card && card.querySelector('.gd-max'), s = STEPS[stepI], fl = $('flat');
    if (!b) return;
    const show = !!(s && s.flatStep && $('flatMaxBtn') && fl && !fl.classList.contains('docked')), on = flatIsMax();
    const was = [b.hidden, b.classList.contains('on')];
    b.hidden = !show; b.classList.toggle('on', on);
    b.querySelector('span').textContent = on ? 'Shrink the minimap back' : 'Expand the minimap';
    b.setAttribute('aria-pressed', String(on));
    if (was[0] !== b.hidden || was[1] !== on) measureCard();
  }
  function dodgeFlat(r){
    if (!flatEl) return;
    let away = false;
    if (r && root && flatEl.getClientRects().length){
      const f = flatEl.getBoundingClientRect();
      away = f.left < r.x + r.w && r.x < f.right && f.top < r.y + r.h && r.y < f.bottom;
    }
    if (away !== flatAway){ flatAway = away; flatEl.classList.toggle('gd-away', away); }
  }
  // what the card has to stay off: the lit window, and on a step that frames several marks on the tool (the
  // number, the vernier's 0 and so on), every one of them that is in sight, with a little room round each
  function keepClear(s, r){
    let l = r.x, t = r.y, rt = r.x + r.w, bt = r.y + r.h;
    // the part preview beside an open Part list is something else the card must keep off, so it goes on past it
    const pv = !s.spot && window.__holo && window.__holo.area(targetOf(s));
    if (pv){ l = Math.min(l, pv.x); t = Math.min(t, pv.y); rt = Math.max(rt, pv.x + pv.w); bt = Math.max(bt, pv.y + pv.h); }
    const vr = s.spot && s.frame && window.__guideSpot && $('view') && $('view').getBoundingClientRect();
    if (vr) for (const n of s.frame){
      const p = window.__guideSpot(n), m = 28;
      if (!p || p.x < vr.left || p.x > vr.right || p.y < vr.top || p.y > vr.bottom) continue;
      l = Math.min(l, p.x - m); t = Math.min(t, p.y - m); rt = Math.max(rt, p.x + m); bt = Math.max(bt, p.y + m);
    }
    return { x: l, y: t, w: rt - l, h: bt - t };
  }
  function setHl(name, on){
    const c = document.querySelector(`input[data-hl="${name}"]`);
    if (c && c.checked !== on){ c.checked = on; c.dispatchEvent(new Event('change', { bubbles: true })); }
  }

  function start(){
    if (root) return;
    if (window.__quip) window.__quip.next();   // a fresh opening line each time the walkthrough starts
    // leave practice and examination first: both hide the answers the walkthrough points at
    const b = document.body;
    if (b.classList.contains('exam') && $('exitExam')) $('exitExam').click();
    if (b.classList.contains('practice') && $('practiceBtn')) $('practiceBtn').click();
    saved = [...document.querySelectorAll('input[data-hl]')].map(c => [c, c.checked]);
    flatMax0 = flatIsMax();
    build('in');
    if (!STEPS[0].choose) pressUnits('in');
    STEPS.forEach(x => { x.done = false; });
    shown = null; lastPlaceT = 0;
    // clear the old part a moment after the overlay has faded in, so the two never share a frame
    setTimeout(() => {
      if (!root || !partList || STEPS[stepI].part && STEPS[stepI].done) return;
      if ([...partList.options].some(o => o.value === 'none') && partList.value !== 'none'){
        partList.value = 'none'; partList.dispatchEvent(new Event('change', { bubbles: true }));
        partPicked = false;
      }
    }, 320);
    root = document.createElement('div'); root.className = 'gd';
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'How do I use it? walkthrough');
    dim = mk('div', 'gd-dim');
    hole = mk('div', 'gd-hole');
    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'gd-svg'); svg.setAttribute('aria-hidden', 'true'); root.appendChild(svg);
    svg.innerHTML = '<path/><polygon/>'; arrowPath = svg.firstChild; arrowHead = svg.lastChild;
    // the drag hint: its path (a soft glow, a white trail marching the way to go, the stretch already covered, an
    // arrowhead), a ring pulsing where to press, the hand that does it, and a label saying what to do
    dragSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); dragSvg.setAttribute('class', 'gd-drag'); dragSvg.setAttribute('aria-hidden', 'true'); root.appendChild(dragSvg);
    dragSvg.innerHTML = '<path class="gd-glow"/><path class="gd-trail"/><path class="gd-done"/><polyline class="gd-head"/><circle class="gd-ring"/><circle class="gd-grab"/>';
    dragEls = { glow: dragSvg.children[0], trail: dragSvg.children[1], done: dragSvg.children[2], head: dragSvg.children[3], ring: dragSvg.children[4], grab: dragSvg.children[5] };
    hand = mk('div', 'gd-hand'); hand.setAttribute('aria-hidden', 'true'); hand.innerHTML = '<i class="fa-solid fa-hand-pointer"></i>';
    dragLbl = mk('div', 'gd-lbl'); dragLbl.setAttribute('aria-hidden', 'true');
    lastDragKey = ''; lastLbl = ''; pressing = false;
    card = mk('div', 'gd-card');
    card.innerHTML = `<button class="gd-x" type="button" aria-label="Exit the walkthrough" data-tip="Exit">✕</button><h4></h4><p aria-live="polite"></p>
      <div class="gd-choose" hidden></div>
      <div class="gd-do" hidden><i class="fa-solid fa-hand-pointer"></i><span></span></div>
      <button type="button" class="gd-how" hidden>Show me how</button>
      <button type="button" class="gd-max" hidden><i class="fa-solid fa-expand ic-grow"></i><i class="fa-solid fa-compress ic-shrink"></i><span>Expand the minimap</span></button>
      <div class="gd-opts" hidden role="group" aria-label="Ways to hold it"><button type="button" data-opt="1">Option 1<small>Left hand on the frame, right hand on the ratchet</small></button><button type="button" data-opt="2">Option 2<small>Right hand holds the micrometer, left hand holds the part</small></button></div>
      <button type="button" class="gd-hands" hidden aria-pressed="false"><i class="fa-solid fa-eye ic-eye"></i><i class="fa-solid fa-eye-slash ic-eyeoff"></i><span>Hide the hands</span></button>
      <div class="gd-foot"><span class="gd-count"></span><button type="button" class="gd-ptr" aria-label="Pointers on the screen" data-tip="Pointers: on"><i class="fa-solid fa-eye ic-on"></i><i class="fa-solid fa-eye-slash ic-off"></i></button><button type="button" class="gd-back">Back</button><button type="button" class="gd-next primary">Next</button></div>`;
    card.querySelector('.gd-x').addEventListener('click', stop);
    if (window.__guideBot) window.__guideBot.mount(card);
    card._gdForce = () => { lastText = null; };
    // picking a unit sets the tool to it, builds the steps for it, and moves on
    card.querySelector('.gd-choose').addEventListener('click', e => {
      const b = e.target.closest('[data-u]'); if (!b) return;
      pressUnits(b.dataset.u); build(b.dataset.u);
      STEPS.forEach(x => { x.done = false; });
      go(1);
    });
    // pages that do not load gdrich.js still get a working pointers switch
    if (!window.__ptrsOff){ window.__ptrsOff = () => { try { return localStorage.getItem('gd-pointers') === '0'; } catch (x) { return false; } }; window.__setPtrs = on => { try { localStorage.setItem('gd-pointers', on ? '1' : '0'); } catch (x) {} document.documentElement.classList.toggle('gd-noptr', !on); }; document.documentElement.classList.toggle('gd-noptr', window.__ptrsOff()); }
    { const pb = card.querySelector('.gd-ptr'), paint = () => { const off = window.__ptrsOff && window.__ptrsOff(); pb.classList.toggle('off', !!off); pb.setAttribute('data-tip', off ? 'Pointers: off. Click to show them' : 'Pointers: on. Click to hide them'); pb.setAttribute('aria-pressed', String(!off)); };
      paint(); pb.addEventListener('click', () => { window.__setPtrs(window.__ptrsOff()); paint(); }); }
    card.querySelector('.gd-back').addEventListener('click', () => go(stepI - 1));
    card.querySelector('.gd-how').addEventListener('click', () => { const s = STEPS[stepI]; if (s.how) s.how(); else doItForMe(); });
    // "Expand the minimap" / "Shrink the minimap back": the flat view grows to full height or goes back to its
    // corner; whichever size it had before the walkthrough comes back when it ends
    card.querySelector('.gd-max').addEventListener('click', () => {
      if ($('flatMaxBtn')) $('flatMaxBtn').click();
      syncMax();
    });
    // "Hide the hands" / "Show the hands": the 3D hands that show how to hold the tool (the choice is remembered)
    card.querySelector('.gd-hands').addEventListener('click', () => {
      if (window.__guideHandsHide) window.__guideHandsHide(!window.__guideHandsHidden());
      syncHands();
    });
    document.addEventListener('hands-visibility', () => { if (root) syncHands(); });   // (the toolbar button changes it too)
    card.querySelector('.gd-opts').addEventListener('click', e => { const b = e.target.closest('button[data-opt]'); if (b && window.__guideHandsSetOption){ window.__guideHandsSetOption(+b.dataset.opt); syncHands(); } });
    card.querySelector('.gd-next').addEventListener('click', () => { if (stepI >= STEPS.length - 1) stop(); else { markSkip(); advance(); } });
    document.body.appendChild(root);
    if (root.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });   // it fades in like it fades out
    b.classList.add('guiding');
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('resize', onResize);
    window.addEventListener('pointerdown', onPress, true);
    window.addEventListener('pointermove', onMove, true);
    window.addEventListener('pointerup', onRelease, true);
    window.addEventListener('pointercancel', onRelease, true);
    timer = setInterval(tick, 90);
    // every frame: the window and card ease toward where they belong (and follow the 3D spot as the camera moves)
    const follow = () => { if (!root) return; place(); requestAnimationFrame(follow); };
    requestAnimationFrame(follow);
    if (root.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    STEPS.forEach(x => { x.skipped = false; x.settled = false; });
    go(0);
  }
  // "Do it for me": a hand glides to the control, shows the move, and the tool does it. A step can give its own how(); every other step that waits
    // for something (a click, a slider, a list, a hold) is worked out here from the control the gold ring points at.
    const DH = { busy: false, el: null, x: 0, y: 0 };
    const dhCur = () => { if (DH.el) return DH.el; const d = document.createElement('div'); d.className = 'gd-cursor'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = '<i></i><svg width="26" height="30" viewBox="0 0 26 30"><path d="M3 2 L3 22 L8.5 17.5 L12 26 L16 24.3 L12.5 16 L20 15.5 Z" fill="#fff" stroke="#111" stroke-width="1.6" stroke-linejoin="round"/></svg>'; document.body.appendChild(d); DH.el = d; return d; };
    const dhPut = (x, y) => { DH.x = x; DH.y = y; dhCur().style.transform = 'translate(' + x + 'px,' + y + 'px)'; };
    const dhFrame = () => new Promise(r => requestAnimationFrame(r));
    const dhWait = ms => new Promise(r => setTimeout(r, ms));
    async function dhGo(x, y, ms, alive){ const c = dhCur(); c.classList.add('on'); const x0 = DH.x, y0 = DH.y, t0 = performance.now(); for (;;){ if (!alive()) return false; const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); dhPut(x0 + (x - x0) * e, y0 + (y - y0) * e); if (k >= 1) return true; await dhFrame(); } }
    const dhRip = () => { const c = dhCur(); c.classList.remove('click'); void c.offsetWidth; c.classList.add('click'); };
    const dhCenter = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
    const dhOk = s => { try { return !!(s.waitFor && s.waitFor(s)); } catch (e) { return false; } };
    const dhCanvas = () => document.querySelector('#gl canvas, #view canvas, canvas.gl');
    const dhSet = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
    // the slider value that makes the step's goal true: tried over the whole range, coarse first and then finer
    function dhSolve(el, s){
      const min = +el.min, max = +el.max, st = +el.step || 1, v0 = el.value;
      const pq = () => { try { return typeof s.point === 'function' ? s.point(s) : null; } catch (e) { return null; } }, q0 = pq();   // (a step whose goal needs a later press counts as reached once its pointer moves on)
      const goal = () => dhOk(s) || (q0 != null && pq() !== q0);
      for (const N of [400, 2400, 12000]){
        const d = Math.max(st, (max - min) / N);
        for (let v = min; v <= max + 1e-9; v += d){ dhSet(el, Math.round(v / st) * st); if (goal()){ const f = el.value; dhSet(el, v0); return +f; } }
      }
      dhSet(el, v0); return null;
    }
    async function dhSlide(el, to, alive){
      const r = el.getBoundingClientRect(), min = +el.min, max = +el.max, at = v => ({ x: r.left + 9 + (r.width - 18) * ((v - min) / (max - min || 1)), y: r.top + r.height / 2 });
      let p = at(+el.value); if (!await dhGo(p.x, p.y, 650, alive)) return false; dhCur().classList.add('grab'); await dhWait(150);
      const v0 = +el.value, t0 = performance.now(), ms = 900 + Math.min(900, Math.abs(to - v0) / (max - min || 1) * 1500);
      for (;;){ if (!alive()) return false; const k = Math.min(1, (performance.now() - t0) / ms), e = k * k * (3 - 2 * k); dhSet(el, v0 + (to - v0) * e); p = at(+el.value); dhPut(p.x, p.y); if (k >= 1) break; await dhFrame(); }
      dhSet(el, to); dhCur().classList.remove('grab'); return true;
    }
    async function dhOrbit(alive){
      const cv = dhCanvas(); if (!cv) return; const r = cv.getBoundingClientRect(), cx = r.left + r.width * .5, cy = r.top + r.height * .5, ev = (t, x, y, b) => cv.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: x, clientY: y, button: 0, buttons: b })), mv = (t, x, y, b) => cv.dispatchEvent(new MouseEvent(t, { bubbles: true, clientX: x, clientY: y, button: 0, buttons: b }));
      if (!await dhGo(cx, cy, 700, alive)) return; dhCur().classList.add('grab'); ev('pointerdown', cx, cy, 1); mv('mousedown', cx, cy, 1);
      const t0 = performance.now(); for (;;){ if (!alive()) break; const k = Math.min(1, (performance.now() - t0) / 1100), x = cx + Math.sin(k * Math.PI) * 90 + k * 60, y = cy + Math.sin(k * Math.PI * 2) * 16; dhPut(x, y); ev('pointermove', x, y, 1); mv('mousemove', x, y, 1); if (k >= 1) break; await dhFrame(); }
      ev('pointerup', DH.x, DH.y, 0); mv('mouseup', DH.x, DH.y, 0); dhCur().classList.remove('grab');
    }
    // the hand presses on an element, drags it along a path (given as fractions of the element) and lets go: the way the user moves the platform on the screen
    async function dhDrag(el, a, b, alive){
      dhShow(el);
      const r = el.getBoundingClientRect(), P = f => ({ x: r.left + r.width * f[0], y: r.top + r.height * f[1] }), p0 = P(a), p1 = P(b), pe = (t, p, bt) => el.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, clientX: p.x, clientY: p.y, button: 0, buttons: bt }));
      if (!await dhGo(p0.x, p0.y, 700, alive)) return false; dhCur().classList.add('grab'); dhRip(); await dhWait(250); pe('pointerdown', p0, 1);
      const t0 = performance.now(); for (;;){ if (!alive()) break; const k = Math.min(1, (performance.now() - t0) / 1500), e = k * k * (3 - 2 * k), p = { x: p0.x + (p1.x - p0.x) * e, y: p0.y + (p1.y - p0.y) * e }; dhPut(p.x, p.y); pe('pointermove', p, 1); if (k >= 1) break; await dhFrame(); }
      pe('pointerup', p1, 0); dhCur().classList.remove('grab'); await dhWait(300); return true;
    }
    const dhShow = el => { try { if (el && el.closest && el.closest('aside')) el.scrollIntoView({ block: 'nearest', behavior: 'auto' }); } catch (e) {} };   // (the hand only ever goes to a control that is on the screen)
    async function dhStep(s, el, alive){
      dhShow(el);
      if (el.matches('input[type=range]')){ const to = dhSolve(el, s); if (to == null) return false; return dhSlide(el, to, alive); }
      if (el.tagName === 'SELECT'){
        const opts = [...el.options].map(o => o.value), v0 = el.value; let pick = null;
        window.__gdProbe = true; try {
          for (const v of opts){ if (v === v0) continue; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); if (s.part || dhOk(s)){ pick = v; break; } }
          el.value = v0; el.dispatchEvent(new Event('change', { bubbles: true }));
        } finally { window.__gdProbe = false; }
        if (pick == null) pick = opts.find(v => v !== v0); if (pick == null) return false;
        const dd = el.closest('.dd'), vis = (dd && dd.querySelector('.dd-btn')) || el, c = dhCenter(vis);
        if (!await dhGo(c.x, c.y, 750, alive)) return false; dhRip(); await dhWait(350);
        if (dd && vis !== el){ vis.click(); await dhWait(500); const txt = ([...el.options].find(o => o.value === pick) || {}).textContent, it = [...dd.querySelectorAll('.dd-opt')].find(q => q.textContent === txt);   // the real list: open it, go to the choice, click it
          if (it && alive()){ const ic = dhCenter(it); if (!await dhGo(ic.x, ic.y, 700, alive)) return false; dhRip(); await dhWait(350); if (!alive()) return false; it.click(); return true; } }
        el.value = pick; el.dispatchEvent(new Event('change', { bubbles: true })); return true;
      }
      const c = dhCenter(el); if (!await dhGo(c.x, c.y, 750, alive)) return false; dhRip(); await dhWait(350); if (!alive()) return false; el.click(); return true;
    }
    function dhTargetEl(s){
      if (s.byHand){ const b = $(SETTLE[tool]); if (b && !b.disabled) return b; }
      const g = window.__gdRich && window.__gdRich.pointEl && window.__gdRich.pointEl(); if (g) return g;
      let q = null; try { q = typeof s.point === 'function' ? s.point(s) : s.point; } catch (e) {} if (q){ const e = document.querySelector(q); if (e) return e; }
      if (s.part){ const e = document.querySelector(String(s.target).split(',')[0]); if (e) return e; }
      return null;
    }
    const dhCan = s => !!(s && !s.how && (s.waitFor || s.waitClick || s.part || s.byHand || s.drag === 'look'));
    async function doItForMe(custom){
      /* a run left over from the step before does not block this one: its alive() is already false */ const s = STEPS[stepI]; if (!s || (DH.busy && DH.nav === navId)) return; const nav = navId, id = {}; DH.busy = id; DH.nav = nav; const alive = () => DH.busy === id && navId === nav && !!root;
      const btn = card.querySelector('.gd-how'); btn.disabled = true; btn.textContent = 'Showing you…';
      const wd = setTimeout(() => { if (DH.busy === id){ DH.busy = false; btn.disabled = false; if (root && STEPS[stepI] === s) btn.textContent = s.howLabel || 'Do it for me'; if (DH.el) DH.el.classList.remove('on', 'grab', 'click'); } }, 90000);   // (a helper that never finishes lets go after 90 s: the button comes back)
      try {
        const b = btn.getBoundingClientRect(); dhPut(b.left + b.width / 2, b.top + b.height / 2); dhCur().classList.add('on'); await dhWait(250);
        if (custom) await custom(alive);
        else if (s.drag === 'look') await dhOrbit(alive);
        else { for (const q of [].concat(s.pre || [])){ const pe = document.querySelector(q); if (pe && pe.getAttribute('aria-pressed') !== 'true' && alive()){ await dhStep(s, pe, alive); await dhWait(500); } } for (let n = 0; n < 6 && alive() && !(s.waitFor && dhOk(s) && !s.part); n++){
          const el = dhTargetEl(s); if (!el) break; if (!await dhStep(s, el, alive)) break; await dhWait(600);
          if (s.part || s.waitClick) break;
          // a press that starts a slow move (the head going in, a sweep): give it time, and never press the same control twice
          for (let w = 0; w < 25 && alive() && !dhOk(s) && dhTargetEl(s) === el; w++) await dhWait(200);
          if (!alive() || dhOk(s)) break; if (dhTargetEl(s) === el && !el.matches('input[type=range]')) break;
        } }
        if (alive()) await dhWait(500);
      } catch (e) { try { console.warn(e); } catch (x) {} }
      if (DH.el) DH.el.classList.remove('on', 'grab', 'click');
      clearTimeout(wd);
      if (DH.busy === id){ DH.busy = false; btn.disabled = false; if (root && STEPS[stepI] === s) btn.textContent = s.howLabel || 'Do it for me'; }
    }
  function stop(){
    if (!root) return;
    if (tool === 'ind' && window.__ind){ window.__ind.stickSet(false); window.__ind.dirtSet(false, false); }
    clearInterval(timer); timer = 0;
    if (clickOff) { clickOff(); clickOff = null; }
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onResize);
    window.removeEventListener('pointerdown', onPress, true);
    window.removeEventListener('pointermove', onMove, true);
    window.removeEventListener('pointerup', onRelease, true);
    window.removeEventListener('pointercancel', onRelease, true);
    hideBezArrow(); hideSlideArrow(); const gone = root; root = null; navId++;
    dodgeFlat(null);
    const fl = $('flat');
    if ($('flatMaxBtn') && flatIsMax() !== flatMax0) $('flatMaxBtn').click();   // back to the size it had
    if (flatOpened && fl && !fl.classList.contains('closed') && $('flatBtn')) $('flatBtn').click();
    flatOpened = false;
    if (tracker){ tracker.remove(); tracker = null; }
    setNoteTop(false);
    // and the camera goes back to the plain iso view
    const iso = document.querySelector('#view [data-view="iso"]');
    if (iso) iso.click();
    if (gone.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      gone.style.pointerEvents = 'none';
      gone.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: 'ease-in' }).onfinish = () => gone.remove();
      setTimeout(() => gone.remove(), 400);
    } else gone.remove();
    document.body.classList.remove('guiding');
    if (window.__guideArrow) window.__guideArrow(false);
    if (window.__guideHands) window.__guideHands(false);
    // put the highlight colors back the way they were
    if (saved) saved.forEach(([c, on]) => { if (c.checked !== on){ c.checked = on; c.dispatchEvent(new Event('change', { bubbles: true })); } });
    saved = null;
    btn.focus({ preventScroll: true });
  }
  function onResize(){ measureCard(); place(); }
  // while a button is held (the drag being done), the hand steps aside so it isn't in the way
  function onPress(e){
    if (card && card.contains(e.target)) return;
    pressing = { x: e.clientX, y: e.clientY, far: false, view: !!(e.target.closest && e.target.closest('#view canvas')) };
  }
  // a drag across the 3D view counts for "Look around": the first press arms it, a drag of just 10 px lets it go on
  function onMove(e){ if (pressing && !pressing.far && Math.hypot(e.clientX - pressing.x, e.clientY - pressing.y) > 10) pressing.far = true; }
  function onRelease(){ if (pressing && pressing.view && pressing.far) looked = 1; if (pressing && pressing.far) dragged++; pressing = false; }
  function onKey(e){
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); stop(); }
  }

  function go(i){
    if (i < 0 || i >= STEPS.length) return;
    // a step whose element isn't on this screen is passed over, in whichever direction we were going
    const dirn = i >= stepI ? 1 : -1;
    // (a flat-view step is never passed over: it brings the flat view out itself)
    const skip = x => ((x.target || x.spot) && !x.flatStep && !targetOf(x)) || (x.part && x.done);   // a part is already picked: never back to that step
    while (skip(STEPS[i]) && i + dirn >= 0 && i + dirn < STEPS.length) i += dirn;
    if (STEPS[i].part && STEPS[i].done) return;   // nowhere else to go
    stepI = i; navId++;
    const s = STEPS[i];
    if (clickOff) { clickOff(); clickOff = null; }
    hideBezArrow(); hideSlideArrow(); waitDone = false; lastText = ''; lastR = null; lastSide = -1; lastCard = null;
    if (window.__dialPoint) window.__dialPoint(null); if (window.__indShow) window.__indShow(null); window.__noZeroBtn = false; { const zb = document.getElementById('zeroBtn'); if (zb && zb.disabled && !(window.__lk && window.__lk.LKS && window.__lk.LKS.bezel)) zb.disabled = false; }   // a pointer on the 3D dial belongs to one step only (and the Zero button the lesson switched off comes back at once, not at the next redraw)
    if (tool === 'ind' && window.__ind){ const iS = window.__ind; if (!s.keepStuck && (iS.S.stuck || iS.S.stickOff)) iS.stickSet(false); if (!s.keepDirt && (iS.S.dirt.tip || iS.S.dirt.top)) iS.dirtSet(false, false); }
    if (tool === 'ind' && !s.keepRun && window.__ind && window.__ind.S.run){ const rb = document.getElementById('runBtn'); if (rb) rb.click(); }   // (the orange swing band and the high/low spots belong to the step that made them: a new step starts clean, unless it reads or checks that run)
    if (s.enter) s.enter(s);
    s.armed = !(tool === 'bore' && s.waitFor && s.waitFor(s));   // (a step whose goal was already met when it opened waits for the user: they act, or press Next)
    // a "by hand" step says the part slides in for you: so it always does, whatever happened since the part was picked (the tool moved, the
    // frame changed, the part wiped off, or the part step skipped), and the spindle stops just short of it, ready to be closed by hand
    if (s.byHand && window.__guidePlacePart){ const at = i; setTimeout(() => { if (root && stepI === at){ try { window.__guidePlacePart(); } catch (e) {} } }, 150); }
    if (/^Zero on /.test(s.title)) ensureClosed();   // (a person who skipped ahead early would otherwise find the tool still open, and every "zero" reading wrong)
    if (window.__guideArrow) window.__guideArrow(!!s.arrow3d);   // the 3D arrow around the ratchet, where a step asks for it
    if (window.__guideHands) window.__guideHands(!!s.hands);     // the 3D hands that show how to hold the tool, where a step asks for them
    // only this step's highlight is lit, and the camera flies to where the step looks
    if (saved) saved.forEach(([c]) => setHl(c.dataset.hl, c.dataset.hl === s.hl));
    const vb = s.view && document.querySelector(`#view [data-view="${s.view}"]`);
    if (!(s.frame && window.__guideFrame && window.__guideFrame(s.frame, !!s.zoom)) && vb) vb.click();
    setNoteTop(false);   // (a flat-view step sets it again, in flatBox, while it shows)
    const t = targetOf(s);
    if (!s.spot) reveal(t); if (s.also) for (const q of s.also){ const e = document.querySelector(q); if (visible(e) && e.closest('aside')) e.scrollIntoView({ block: 'nearest', behavior: 'auto' }); }
    // a flat-view step brings the flat view out (opened, grown or scrolled to), and it goes back when the walkthrough ends
    if (s.flatStep) showFlat();
    card.querySelector('h4').textContent = friendly(s.title); card.querySelector('h4').dataset.step = s.title;
    card.querySelector('.gd-count').textContent = `Step ${i + 1} of ${STEPS.length}`;
    if (window.__gdRich){ window.__gdRich.paint(root, card, STEPS, i, tool); window.__gdRich.paper(card, !!s.paper && !s.paper3d, tool, !!s.partClean); }   // the phase, its color, the progress bar, the cleaning picture
    card.querySelector('.gd-back').disabled = i === 0;
    const next = card.querySelector('.gd-next');
    next.textContent = i === STEPS.length - 1 ? 'Finish' : s.next || (s.waitClick || s.waitFor ? 'Skip for now' : 'Next');
    next.hidden = !!s.choose;
    const ch = card.querySelector('.gd-choose');
    ch.hidden = !s.choose;
    ch.innerHTML = s.choose ? s.choose.map(([u, label]) => `<button type="button" data-u="${u}">${label}</button>`).join('') : '';
    // on a flat-view step, a button to expand the flat view, or shrink it back once it is expanded
    syncMax(); syncHands();
    card.querySelector('.gd-how').hidden = !(s.how || dhCan(s)); card.querySelector('.gd-how').disabled = false; card.querySelector('.gd-how').textContent = s.howLabel || (s.how ? 'Show me how' : 'Do it for me');   // "Show me how": a step that can act out its advice
    const doEl = card.querySelector('.gd-do');
    doEl.hidden = !(s.waitClick || s.waitFor || s.drag);
    doEl.querySelector('span').textContent = s.drag === 'tap' ? 'Follow the hand: click where the ring pulses.' : s.drag === 'look' ? 'Follow the hand: press on empty space, hold, and drag.'
      : s.drag ? 'Follow the hand: press where the ring pulses, hold, and ' + (s.arrow3d ? 'circle round the way the arrow goes.' : 'drag along the arrow.')
      : 'Give it a try!';
    // steps that wait for a click move on by themselves a moment after it (long enough to watch it happen)
    if (s.waitClick && t){
      const onClick = e => {
        if (s.clickIn && !e.target.closest(s.clickIn)) return;
        if (clickOff) { clickOff(); clickOff = null; }
        doEl.querySelector('span').textContent = 'Nice! Watch it happen…';
        const id = navId; setTimeout(() => { if (root && navId === id) advance(); }, s.waitClick);
      };
      t.addEventListener('click', onClick, true);
      clickOff = () => t.removeEventListener('click', onClick, true);
    }
    measureCard();
    tick();
    setTimeout(() => { try { (s.choose ? ch.querySelector('button') : next).focus({ preventScroll: true }); } catch (e) {} }, 30);
  }
  // a part is picked: the tool puts it in place by itself (the person brings the tool to it by hand), and on we go
  function partChosen(){
    STEPS[stepI].done = true; STEPS[stepI].skipped = false; waitDone = true;
    if (window.__guidePlacePart) setTimeout(() => { try { window.__guidePlacePart(); } catch (e) {} }, 150);
    const doEl = card.querySelector('.gd-do'); doEl.hidden = false;
    doEl.querySelector('span').textContent = 'Nice! On to the next step…';
    const id = navId; setTimeout(() => { if (root && navId === id) advance(); }, 500);
  }
  // an automatic "on to the next step": always forward, never back to a step that is done
  // The skip tracker: a step that asks for something to be done (a drag, a click, a part) and is moved past with Skip is marked, the bar shows
  // it, and the steps after it say so and carry on from where the tool really is. A by-hand step that is skipped is done for the person, so
  // the readings that follow still have the tool on the part.
  // How a step's name is worded on the card: warm and unhurried. (The plain name stays on the card as data-step, for anything that looks a step up.)
  const FRIENDLY = { 'Add them up': 'Let’s add it all up', 'Bring the scriber down by hand': 'Gently bring the scriber down', 'Bring it down to zero by hand': 'Bring it down to zero, gently', 'Check its range': 'Take a quick look at its range',
    'Clean the part too': 'A little wipe for the part, too', 'Close it on the part by hand': 'Gently close it on the part', 'Run the rod down by hand': 'Gently run the rod down',
    'First, clean and check zero': 'First, a little clean and a zero check', 'How to hold it': 'A comfortable way to hold it', 'Inches or millimeters?': 'Which would you like: inches or millimeters?',
    'Look around': 'Take a little look around', 'Moving the slider': 'Moving the slider, gently', 'Now try one yourself': 'Now, when you’re ready, try one', 'Pick a part': 'Pick a part whenever you like',
    'Turn the bezel to zero': 'Let’s turn the bezel to zero', 'Zero all the way round': 'Zero, all the way round' };
  const friendly = t => FRIENDLY[t] || t.replace(/^Count /, 'Let’s count ').replace(/^Find /, 'Let’s find ').replace(/^Read /, 'Let’s read ').replace(/^Zero on /, 'Checking the zero on ');
  // a few blunt phrases, said more gently
  const SOFT = [['Now watch the hand.', 'Take a moment to watch the hand.'], ['Stop when', 'Ease off when'], ['Hold the button and', 'Gently hold the button and'], ['Press on the', 'Gently press on the']];
  const soften = t => SOFT.reduce((x, [a, b]) => x.split(a).join(b), String(t));
  const SETTLE = { dial: 'closeBtn', vern: 'closeBtn', mic: 'closeBtn', depth: 'ratchetBtn', height: 'lowerBtn' };
  function markSkip(){
    const s = STEPS[stepI];
    if (waitDone || s.done || !(s.waitFor || s.waitClick || s.part || (s.drag && s.drag !== 'look'))) return;
    s.skipped = true;
    if (s.zeroWait && !(s.zeroTest ? s.zeroTest() : isClosed())){ closeUp(); s.settled = true; }   // (skipping the zero check closes it for them, so the next steps read zero)
    if (s.byHand && !touching[tool]()){ const b = $(SETTLE[tool]); if (b && !b.disabled){ b.click(); s.settled = true; } }
  }
  function skipNote(){
    const run = []; for (let k = stepI - 1; k >= 0 && STEPS[k].skipped; k--) run.unshift(STEPS[k]);
    const say = x => x.skipSay ? fn(x.skipSay, x) : x.settled ? 'You skipped “' + friendly(x.title) + '”, so I did it for you.' : 'You skipped “' + friendly(x.title) + '”, so we carry on from where the tool is now.';
    const own = run.filter(x => x.skipSay), rest = run.filter(x => !x.skipSay);
    const lines = own.map(say).concat(rest.length < 2 ? rest.map(say) : ['You skipped ' + rest.length + ' steps, so we carry on from where the tool is now' + (rest.some(x => x.settled) ? ' (I finished some of them for you).' : '.')]);
    return lines.join('\n') + (lines.length ? '\n' : '');
  }
  function advance(){
    let j = stepI + 1;
    while (j < STEPS.length - 1 && STEPS[j].part && STEPS[j].done) j++;
    if (j > stepI && j < STEPS.length) go(j);
  }
  // An uplifting line closes every step's card: warm, specific and sure of you. Which one a step gets depends on what the step is (a check, a read, a
  // hand move, the sum), it changes to a cheer once the step is done, and it stays the same on a step when you come back to it.
  const UP = {
    prep: ['Taking this care is what sets great machinists apart, and you’re doing it right from the start.', 'Habits like this are the secret behind every trusted reading, and now they’re yours.', 'Already working like a pro. This care is the whole game, and you’ve got it.', 'This small step makes every reading after it count. Great instincts.'],
    zero: ['Starting from a true zero is how the pros do it, and you’re right there with them.', 'A clean zero is the best foundation a reading can have. You’re building it well.', 'You’re setting yourself up for readings you can trust. That’s real craft.'],
    hand: ['Light and steady is the whole trick, and your hands are going to learn it fast.', 'Take your time. Every smooth motion here builds skill that stays with you.', 'You’ve got this. A gentle touch now means a confident reading in a moment.'],
    read: ['Look at you, reading marks most people never learn to see.', 'You’re seeing thousandths of an inch. That’s a genuinely impressive skill, and it’s becoming yours.', 'Every mark you read makes the next one easier. You’re on a roll.', 'This is the part that feels like magic at first, and you’re already getting it.'],
    sum: ['And there it is: a real reading, built by you, one clear step at a time. Well done.', 'You just did something that takes many people weeks to feel sure about. Enjoy that.', 'That’s the whole reading, and it’s yours. You should feel proud.'],
    done: ['Beautiful work. That’s exactly how it’s done.', 'Spot on. You’re getting a real feel for this.', 'Nailed it. Your confidence is showing, and it’s earned.'],
    gen: ['You’re doing great, and every step from here builds on what you already know.', 'Right on track. This is going to click for you.', 'Nice and steady. You’re getting better with every step.', 'You’re learning this the way the best machinists do. Keep going.']
  };
  const upHash = str => { let h = 0; for (let i = 0; i < str.length; i++) h = (h*31 + str.charCodeAt(i)) | 0; return Math.abs(h); };
  // Praise only means something when it is rare: a line shows only after a real accomplishment (a hands-on step you just finished, or the sum), never in the
  // first steps, and never within 5 steps of the last one. Once a step has earned its line it keeps it, so going back to it reads the same.
  const upAt = new Map();
  function lift(s){
    if (stepI === 0){ upAt.clear(); return ''; }
    const t = String(s.title || ''), last = stepI === STEPS.length - 1;
    if (last) return 'You did it. What you learned here will walk into every shop with you, and you should feel genuinely proud of how far you have come.';
    const kind = (waitDone || s.done) && (s.waitFor || s.waitClick || s.byHand || s.drag) && s.drag !== 'look' ? 'done'
      : /add them up/i.test(t) ? 'sum'
      : /^(read|count|find|first number|the )/i.test(t) || s.hl ? (/zero/i.test(t) ? 'zero' : 'read')
      : /zero/i.test(t) ? 'zero'
      : /clean|check|paper|wipe|prep/i.test(t) || s.paper || s.phase === 'prep' ? 'prep'
      : s.byHand || (s.drag && s.drag !== 'look') ? 'hand' : 'gen';
    if (!upAt.has(stepI)){
      const earned = kind === 'done' || kind === 'sum', prev = [...upAt.keys()].filter(k => k < stepI), gap = prev.length ? stepI - Math.max(...prev) : 99;
      if (!(earned && stepI >= 3 && gap >= 5)) return '';
      upAt.set(stepI, kind);
    }
    const pool = UP[upAt.get(stepI)];
    return pool[upHash(t + '|' + stepI) % pool.length];
  }
  function tick(){
    if (!root) return;
    const s = STEPS[stepI];
    zeroBad = false;
    syncSlideArrow();
    const raw = fn(s.text, s), bot = window.__guideBot, shown = bot ? bot.text(card, raw, s.short != null ? fn(s.short, s) : null, s.title, !!(s.waitFor || s.waitClick)) : raw;
    const base = soften(skipNote() + shown), up = (!bot || bot.isOpen(card)) && !zeroBad ? lift(s) : '';
    const text = base + (up ? '\n\u200b' + up : '');
    if (text !== lastText){
      card.querySelector('p').innerHTML = window.__gdRich ? window.__gdRich.lines(String(text)) : String(text).split('\n').map(l => '<span class="gd-l">' + l.replace(/^\u200b/, '') + '</span>').join('');
      if (window.__gdRich) window.__gdRich.shortcuts(card, tool, base);
      lastText = text; measureCard();
    }
    syncMax();
    if (s.refit && window.__guideRefit) window.__guideRefit();
    if (s.waitFor && s.armed === false && !s.waitFor(s)) s.armed = true;
    if (s.waitFor && !waitDone && s.armed !== false && s.waitFor(s)){
      waitDone = true; s.done = true; s.skipped = false;
      card.querySelector('.gd-do span').textContent = 'Nice! On to the next step…';
      const id = navId; setTimeout(() => { if (root && navId === id) advance(); }, s.holdMs || 900);
    }
    place();
  }

  // the bright window, the four click-catchers around it, the card beside it and the arrow between them
  // the bright window, the dim panels and click-catchers round it, the card beside it and the arrow between
  // them. All of it moves by transform to exact positions, every frame the 3D spot moves, so it glides with
  // the camera instead of stepping after it, and never makes the page repaint.
  // a rounded rectangle as a path, for cutting the window out of the dim
  const roundRect = (x, y, w, h, rr) => { const f = v => v.toFixed(1), a = f(rr), x2 = x + w, y2 = y + h;
    return `M${f(x + rr)} ${f(y)}H${f(x2 - rr)}A${a} ${a} 0 0 1 ${f(x2)} ${f(y + rr)}V${f(y2 - rr)}A${a} ${a} 0 0 1 ${f(x2 - rr)} ${f(y2)}H${f(x + rr)}A${a} ${a} 0 0 1 ${f(x)} ${f(y2 - rr)}V${f(y + rr)}A${a} ${a} 0 0 1 ${f(x + rr)} ${f(y)}Z`; };

  function place(){
    if (!root) return;
    const s = STEPS[stepI], W = innerWidth, H = innerHeight, pad = s.spot || s.flatSpot ? 0 : 8;
    const b = boxOf(s);
    let r = null;
    if (b){
      // an open dropdown list belongs to the window too, so it can be clicked
      const t = s.spot ? null : targetOf(s), list = t && t.querySelector && t.querySelector('.dd.open .dd-list');
      const lb = list ? list.getBoundingClientRect() : null;
      const x0 = Math.min(b.left, lb ? lb.left : Infinity), y0 = Math.min(b.top, lb ? lb.top : Infinity);
      const x1 = Math.max(b.right, lb ? lb.right : -Infinity), y1 = Math.max(b.bottom, lb ? lb.bottom : -Infinity);
      r = { x: Math.max(4, x0 - pad), y: Math.max(4, y0 - pad) };
      r.w = Math.min(W - 4, x1 + pad) - r.x; r.h = Math.min(H - 4, y1 + pad) - r.y;
      if (r.w < 4 || r.h < 4) r = null;
    }
    // a drag to make by hand: the lit window takes in the whole of its path, so it can all be seen and done
    const dg = dragPath(s, r);
    if (dg && r && !dg.look){
      const xs = dg.pts.map(p => p.x), ys = dg.pts.map(p => p.y), m = 30;
      const x0 = Math.max(4, Math.min(r.x, Math.min(...xs) - m)), y0 = Math.max(4, Math.min(r.y, Math.min(...ys) - m));
      const x1 = Math.min(W - 4, Math.max(r.x + r.w, Math.max(...xs) + m)), y1 = Math.min(H - 4, Math.max(r.y + r.h, Math.max(...ys) + m));
      r = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
    }
    lastR = r;
    dodgeFlat(s.spot ? r : null);   // only a spot on the 3D tool can be covered; a whole-view step keeps it showing
    const px = v => (Math.round(v * 10) / 10) + 'px', tr = (x, y) => `translate(${px(x)},${px(y)})`;
    // ease toward the target: quick enough to follow the camera, soft enough that a new step glides over
    const now = performance.now(), dt = lastPlaceT ? Math.min(0.1, (now - lastPlaceT) / 1000) : 1; lastPlaceT = now;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, k = reduce ? 1 : 1 - Math.exp(-dt * 11);
    const want = r || { x: W / 2, y: H / 2, w: 0, h: 0 };
    if (!shown) shown = { x: want.x, y: want.y, w: want.w, h: want.h, cx: null, cy: null };
    for (const key of ['x', 'y', 'w', 'h']){ const dv = want[key] - shown[key]; shown[key] = Math.abs(dv) < 0.25 ? want[key] : shown[key] + dv * k; }
    const hr = { x: shown.x, y: shown.y, w: shown.w, h: shown.h };
    const open = hr.w >= 4 && hr.h >= 4;
    hole.classList.toggle('none', !open);
    if (open){ put(hole, 'width', px(hr.w)); put(hole, 'height', px(hr.h)); put(hole, 'transform', tr(hr.x, hr.y)); }
    // the dim: one sheet over the whole page with the window cut out of it, its corners rounded like the ring,
    // so there are no seams anywhere; the cut-out also lets clicks through to what is inside it
    const cut = open ? `path(evenodd, "M0 0H${W}V${H}H0Z ${roundRect(hr.x, hr.y, hr.w, hr.h, Math.min(10, hr.w / 2, hr.h / 2))}")` : 'none';
    put(dim, 'clipPath', cut); put(dim, 'webkitClipPath', cut);
    // the card never covers what the step shows: it goes on a side of the window (and of every mark the step
    // frames on the tool) that has room, the step's own side first where it asks for one, and never off screen
    if (!cardW) measureCard();
    let cw = cardW; const g = 46; let ch = cardH;   // g: room for the arrow between them
    const fullMax = Math.max(120, innerHeight - 24), setMax = v => { if (card._mx !== v){ card._mx = v; card.style.maxHeight = v + 'px'; } }, setW = v => { const want = v ? v + 'px' : ''; if ((card._wv || '') !== want){ card._wv = want; if (want) card.style.setProperty('width', want, 'important'); else card.style.removeProperty('width'); } }; setMax(fullMax); setW(0);
    let cx, cy;
    if (!r){ cx = (W - cw) / 2; cy = (H - ch) / 2; lastSide = -1; }
    else {
      const A = keepClear(s, r);
      const at = (side, gap) => side === 'right' ? { side, x: A.x + A.w + gap, y: r.y + r.h / 2 - ch / 2, room: W - (A.x + A.w) - gap - cw - 12 }
        : side === 'left' ? { side, x: A.x - gap - cw, y: r.y + r.h / 2 - ch / 2, room: A.x - gap - cw - 12 }
        : side === 'below' ? { side, x: r.x + r.w / 2 - cw / 2, y: A.y + A.h + gap, room: H - (A.y + A.h) - gap - ch - 12 }
        : { side, x: r.x + r.w / 2 - cw / 2, y: A.y - gap - ch, room: A.y - gap - ch - 12 };
      const order = [fn(s.side, s), 'right', 'left', 'below', 'above'].filter((x, i, a) => x && a.indexOf(x) === i);
      const opts = order.map(x => at(x, g));
      // the control the gold ring points at is something else the card must not sit on
      const pr = window.__gdRich && window.__gdRich.pointRect && window.__gdRich.pointRect();
      const onPr = o => { if (!pr) return false; const x = Math.max(12, Math.min(W - cw - 12, o.x)), y = Math.max(12, Math.min(H - ch - 12, o.y)); return x < pr.x + pr.w && pr.x < x + cw && y < pr.y + pr.h && pr.y < y + ch; };
      // it keeps its side while that side still has room, instead of hopping as the window moves
      const kept = opts.find(o => o.side === lastSide && o.room >= 0 && !onPr(o));
      let fit = kept || opts.find(o => o.room >= 0 && !onPr(o)) || opts.find(o => o.room >= 0);
      if (!fit){
        // a card taller than the room above or below the window shrinks into the roomier of the two and scrolls inside itself
        { const gq = 24, ar = W - (A.x + A.w) - gq - 12, al = A.x - gq - 12, am = Math.max(ar, al); if (am >= 200 && am < cw){ const right = ar >= al; cw = Math.floor(am); setW(cw); ch = Math.min(fullMax, Math.ceil(cardH * cardW / cw * 1.08)); fit = { side: right ? 'right' : 'left', x: right ? A.x + A.w + gq : A.x - gq - cw, y: r.y + r.h / 2 - ch / 2 }; } }
        { const sa = A.y - 24, sb = H - (A.y + A.h) - 24, rm = Math.max(sa, sb); if (!fit && rm >= 170 && rm < ch){ const up = sa >= sb; ch = Math.floor(rm); setMax(ch); fit = { side: up ? 'above' : 'below', x: r.x + r.w / 2 - cw / 2, y: up ? 12 : A.y + A.h + 12 }; } }
        if (!fit){
        // no side has room for the card and its arrow: the place that covers least of what is shown, with only a
        // small gap (the window is big enough to need no arrow then), else a corner of the page
        const cands = order.map(x => at(x, 12)).concat([[12, 12], [W - cw - 12, 12], [12, H - ch - 12], [W - cw - 12, H - ch - 12]].map(([x, y]) => ({ side: 'corner', x, y })));
        const cover = o => {
          const x = Math.max(12, Math.min(W - cw - 12, o.x)), y = Math.max(12, Math.min(H - ch - 12, o.y));
          const hit = q => Math.max(0, Math.min(x + cw, q.x + q.w) - Math.max(x, q.x)) * Math.max(0, Math.min(y + ch, q.y + q.h) - Math.max(y, q.y));
          return hit(r) * 4 + hit(A) + (pr ? hit(pr) * 40 : 0) + Math.hypot(x + cw / 2 - (r.x + r.w / 2), y + ch / 2 - (r.y + r.h / 2)) * 0.01;
        };
        const clear = cands.filter(o => !onPr(o));   // (a place that leaves the pointed-at control free beats any place that covers it)
        const pool = clear.length ? clear : cands;
        fit = pool.reduce((a, o) => cover(o) < cover(a) ? o : a);
        }
      }
      lastSide = fit.side;
      cx = fit.x; cy = fit.y;
    }
    cx = Math.max(12, Math.min(W - cw - 12, cx)); cy = Math.max(12, Math.min(H - ch - 12, cy));
    // the card eases over to its new place too
    if (shown.cx == null){ shown.cx = cx; shown.cy = cy; }
    else { const dx = cx - shown.cx, dy = cy - shown.cy; shown.cx = Math.abs(dx) < 0.25 ? cx : shown.cx + dx * k; shown.cy = Math.abs(dy) < 0.25 ? cy : shown.cy + dy * k; }
    cx = shown.cx; cy = shown.cy;
    lastCard = { x: cx, y: cy };
    // (placed by left/top on whole device pixels, not by a transform: a transformed card is drawn on its own layer, whose text comes out softer)
    { const dp = window.devicePixelRatio || 1, sn = v => (Math.round(v * dp) / dp) + 'px'; put(card, 'left', sn(cx)); put(card, 'top', sn(cy)); }
    // the arrow runs from the card's nearest edge to the window's nearest edge
    let d = '', pts = '';
    r = hr.w >= 4 && hr.h >= 4 ? hr : null;
    if (r){
      const c = { x: cx, y: cy, w: cw, h: ch };
      const overlap = c.x < r.x + r.w && r.x < c.x + c.w && c.y < r.y + r.h && r.y < c.y + c.h;
      const pv = !s.spot && window.__holo && window.__holo.area(targetOf(s), true), way = overlap ? null : pv && window.__holo.arrow(c, r, pv);
      if (way){ d = way.d; pts = way.pts; }   // round the preview, never across it
      else if (!overlap){
        const clampTo = (v, a, b) => Math.max(a, Math.min(b, v));
        const tc = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
        const p0 = { x: clampTo(tc.x, c.x, c.x + c.w), y: clampTo(tc.y, c.y, c.y + c.h) };
        const p1 = { x: clampTo(p0.x, r.x, r.x + r.w), y: clampTo(p0.y, r.y, r.y + r.h) };
        const dx = p1.x - p0.x, dy = p1.y - p0.y, L = Math.hypot(dx, dy);
        if (L > 14){
          const ux = dx / L, uy = dy / L, end = { x: p1.x - ux * 6, y: p1.y - uy * 6 };
          const bend = Math.min(40, L * 0.25), mx = (p0.x + end.x) / 2 - uy * bend, my = (p0.y + end.y) / 2 + ux * bend;
          // the head points along the curve's last stretch
          const hx = end.x - mx, hy = end.y - my, hl = Math.hypot(hx, hy) || 1, ax = hx / hl, ay = hy / hl;
          const f = v => v.toFixed(1);
          d = `M${f(p0.x)},${f(p0.y)} Q${f(mx)},${f(my)} ${f(end.x - ax * 8)},${f(end.y - ay * 8)}`;
          pts = `${f(end.x)},${f(end.y)} ${f(end.x - ax * 13 - ay * 7)},${f(end.y - ay * 13 + ax * 7)} ${f(end.x - ax * 13 + ay * 7)},${f(end.y - ay * 13 - ax * 7)}`;
        }
      }
    }
    if (d + pts !== lastSvg){
      lastSvg = d + pts;
      arrowPath.setAttribute('d', d || 'M0,0'); arrowHead.setAttribute('points', pts || '0,0');
      put(svg, 'display', d ? '' : 'none');
    }
    showDrag(dg, now);
  }

  /* ---------- the hand that shows a drag ---------- */
  // The drag the step asks for, in page coordinates: from the tool (the thumb wheel's run to the part, a turn round
  // the ratchet, the slider down the beam), or for "Look around" a sweep across the middle of the view. Without
  // one from the tool it falls back to the way the step says, from the middle of the lit window.
  function dragPath(s, r){
    if (!s.drag || waitDone) return null;
    if (s.drag === 'tap'){ const q = window.__guideTap && window.__guideTap(s); return q ? { pts: [{ x: q.x, y: q.y }, { x: q.x, y: q.y + 0.5 }], tap: true } : null; }
    if (s.drag === 'look'){
      const vr = $('view') && $('view').getBoundingClientRect(); if (!vr || vr.width < 80) return null;
      const cx = vr.left + vr.width*0.5, cy = vr.top + vr.height*0.8, w = Math.min(90, vr.width*0.12), pts = [];   // low in the view, where it's usually empty
      for (let i = 0; i <= 24; i++){ const u = i/24; pts.push({ x: cx - w/2 + u*w, y: cy - Math.sin(u*Math.PI)*w*0.16 }); }
      return { pts, look: true };
    }
    let d = window.__guideDrag && window.__guideDrag(s);
    // on a short landscape screen the page may be scrolled down to the panels: the scene with the tool comes back into view first
    if (d && d.pts && d.pts.length > 1 && !d.pts.some(p => p.y > 8 && p.y < innerHeight - 8 && p.x > 0 && p.x < innerWidth) && !s.__vs && $('view')){
      s.__vs = 1; setTimeout(() => { s.__vs = 0; }, 4000);
      try { $('view').scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (err) {}
      const d2 = window.__guideDrag(s); if (d2 && d2.pts && d2.pts.length > 1) d = d2;
    }
    let pts = d && d.pts && d.pts.length > 1 ? d.pts.slice() : null;
    if (!pts){
      const dir = fn(s.dir, s); if (!dir || !r) return null;
      const c = { x: r.x + r.w/2, y: r.y + r.h/2 }, v = { left: [-1, 0], right: [1, 0], x: [1, 0], y: [0, 1], down: [0, 1], up: [0, -1] }[dir] || [1, 0];
      return { pts: [c, { x: c.x + v[0]*150, y: c.y + v[1]*150 }] };
    }
    if (d.turn){
      // a turn too small to follow is drawn bigger round the same middle: press on the knob, then circle out round it
      const xs = pts.map(p => p.x), ys = pts.map(p => p.y), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
      const cx = (x0 + x1)/2, cy = (y0 + y1)/2, size = Math.max(x1 - x0, y1 - y0);
      if (size < 120 && !d.keep){ const k = 120/Math.max(size, 1); pts = [pts[0], ...pts.map(p => ({ x: cx + (p.x - cx)*k, y: cy + (p.y - cy)*k }))]; }
      return { pts, turn: true, cw: d.cw };
    }
    // a straight drag that reads at a glance: never shorter than 170 px, never longer than 340
    // (the tool may give a longer stretch than the move, just to aim by: len is the share of it the move takes)
    const a = pts[0], b = pts[pts.length - 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
    if (L < 0.5) return null;
    const want = Math.max(d.min == null ? 170 : d.min, Math.min(340, L*(d.len == null ? 1 : d.len)));
    return { pts: [a, { x: a.x + dx/L*want, y: a.y + dy/L*want }] };
  }
  // The hint, drawn over the dim so it always shows: the path with a trail marching the way to go and an arrowhead
  // at the end, a ring pulsing where to press, and a hand that presses there, carries the drag along the path
  // (the stretch it has covered lighting up behind it), lets go and starts again. While a button is held down
  // the hand steps aside and the path fades back, so it never gets in the way of the drag itself.
  // a drag to make by hand must reach the tool: any button or field of the tool's own view that sits on the path (the
  // toolbar and the Go-to bar of a short landscape screen do) lets the press fall through to the scene until the step is over
  const thruSet = new Set();
  function thruClear(){ thruSet.forEach(el => { el.style.pointerEvents = el.__gdPe || ''; el.__gdPe = null; }); thruSet.clear(); }
  function thruOn(pts){
    const spots = [];
    for (let i = 0; i < pts.length; i++){
      const a = pts[i], b = pts[i + 1] || a, n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y)/14));
      for (let k = 0; k < n; k++) spots.push({ x: a.x + (b.x - a.x)*k/n, y: a.y + (b.y - a.y)*k/n });
    }
    spots.push(pts[pts.length - 1]);
    spots.forEach(p => {
      if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) return;
      for (const el of document.elementsFromPoint(p.x, p.y)){
        if (el.tagName === 'CANVAS') break;
        if (el.closest('.gd,.gd-card,.gd-drag,.gd-lbl,.gd-hand,.gd-dim')) continue;
        if (el === document.body || el === document.documentElement || el.contains(document.querySelector('canvas'))) continue;
        const hit = el;
        if (hit && !thruSet.has(hit)){ hit.__gdPe = hit.style.pointerEvents; hit.style.pointerEvents = 'none'; thruSet.add(hit); }
      }
    });
  }
  const S_TAPNAME = () => { try { return window.__ind.S.type === 'lever' ? 'Stylus' : 'Plunger'; } catch (e) { return 'Tip'; } };
  function showDrag(dg, t){
    const on = !!dg && !pressing;
    put(dragSvg, 'display', dg ? '' : 'none'); put(hand, 'display', on ? '' : 'none'); put(dragLbl, 'display', on ? '' : 'none');
    if (!dg) { lastDragKey = ''; thruClear(); return; }
    put(dragSvg, 'opacity', pressing ? '0.3' : '1');
    ['glow', 'trail', 'done', 'head'].forEach(k => { if (dragEls[k]) put(dragEls[k], 'display', dg.tap ? 'none' : ''); });
    const pts = dg.pts, f = v => v.toFixed(1), cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    const total = cum[cum.length - 1] || 1;
    const at = len => {
      let i = 1; while (i < pts.length - 1 && cum[i] < len) i++;
      const a = pts[i - 1], b = pts[i], seg = (cum[i] - cum[i - 1]) || 1, k = Math.max(0, Math.min(1, (len - cum[i - 1])/seg));
      return { x: a.x + (b.x - a.x)*k, y: a.y + (b.y - a.y)*k, ax: (b.x - a.x)/seg, ay: (b.y - a.y)/seg };
    };
    const d = 'M' + pts.map(p => f(p.x) + ',' + f(p.y)).join('L');
    if (d !== lastDragKey){
      lastDragKey = d;
      try { thruOn(pts); } catch (err) {}
      const E = dragEls;
      E.glow.setAttribute('d', d); E.trail.setAttribute('d', d); E.done.setAttribute('d', d);
      // the arrowhead sits on the end, along the last stretch; the press ring on the start
      const e = pts[pts.length - 1], q = at(Math.max(0, total - 12)), ux = q.ax, uy = q.ay, L = Math.hypot(ux, uy) || 1, ax = ux/L, ay = uy/L;
      E.head.setAttribute('points', `${f(e.x - ax*20 - ay*20)},${f(e.y - ay*20 + ax*20)} ${f(e.x + ax*10)},${f(e.y + ay*10)} ${f(e.x - ax*20 + ay*20)},${f(e.y - ay*20 - ax*20)}`);   // (a slim open chevron, not a filled wedge)
      E.grab.setAttribute('cx', f(pts[0].x)); E.grab.setAttribute('cy', f(pts[0].y)); E.grab.setAttribute('r', '8');
      E.ring.setAttribute('cx', f(pts[0].x)); E.ring.setAttribute('cy', f(pts[0].y));
    }
    // the ring keeps pulsing out from where to press
    const rp = (t % 1300)/1300;
    put(dragEls.ring, 'opacity', (1 - rp).toFixed(2)); dragEls.ring.setAttribute('r', f(9 + rp*24));
    // the loop: appear and press (0–16%), carry the drag along (16–80%), let go (80–88%), fade (90–100%)
    const period = dg.turn ? 3000 : dg.look ? 2600 : 2400, u = (t % period)/period;
    const ease = x => x < 0.5 ? 2*x*x : 1 - Math.pow(-2*x + 2, 2)/2;
    const tr = u < 0.16 ? 0 : u > 0.8 ? 1 : ease((u - 0.16)/0.64);
    const press = u < 0.16 ? Math.min(1, u/0.1) : u < 0.8 ? 1 : Math.max(0, 1 - (u - 0.8)/0.08);
    const alpha = u < 0.06 ? u/0.06 : u > 0.9 ? Math.max(0, 1 - (u - 0.9)/0.1) : 1;
    const p = at(tr*total);
    put(hand, 'transform', `translate(${f(p.x - 12)}px,${f(p.y - 1)}px) scale(${(1 - 0.18*press).toFixed(3)})`);
    put(hand, 'opacity', alpha.toFixed(2));
    put(dragEls.done, 'strokeDasharray', `${f(tr*total)} ${f(total + 20)}`);
    put(dragEls.done, 'opacity', (press > 0 ? alpha : 0).toFixed(2));
    // what to do, in a label by the start: off the far side of the path from where it goes, or above a turn
    const stp = STEPS[stepI] || {}, nm = { knob: 'Fine knob', bezel: 'Bezel', work: (stp.title === 'Check along the shaft') ? 'The shaft' : 'The block' }[stp.spot];   // (a step that names its part: the label says which one it is)
    const lbl = dg.tap ? (S_TAPNAME() + ': click the tip') : dg.look ? 'Press, hold & drag to turn the view' : dg.turn ? (nm ? nm + ': circle ' + (dg.cw === true ? 'clockwise' : dg.cw === false ? 'counterclockwise' : 'round') : 'Press, hold & circle round') : (nm ? nm + ': drag ' + (typeof stp.dir === 'string' ? stp.dir : '') : 'Press, hold & drag');
    if (lbl !== lastLbl){ lastLbl = lbl; dragLbl.style.maxWidth = ''; dragLbl.innerHTML = '<i class="fa-solid fa-computer-mouse"></i><span>' + lbl + '</span>'; dragLbl._w = 0; }
    { const ow = dragLbl.offsetWidth; if (ow){ dragLbl._w = ow; dragLbl._h = dragLbl.offsetHeight; } }   // (measured every frame: the icon font or a new size can change its width after the first look)
    const lw = dragLbl._w || 150, lh = dragLbl._h || 26;
    let lx, ly;
    if (dg.turn || dg.look){
      const xs = pts.map(q => q.x), ys = pts.map(q => q.y);
      lx = (Math.min(...xs) + Math.max(...xs))/2 - lw/2; ly = Math.min(...ys) - lh - 26;
      if (ly < 8) ly = Math.max(...ys) + 26;
    } else {
      const s0 = at(0), L = Math.hypot(s0.ax, s0.ay) || 1, ax = s0.ax/L, ay = s0.ay/L;
      lx = pts[0].x - ax*(lw/2 + 34) - lw/2; ly = pts[0].y - ay*(lh/2 + 30) - lh/2;
      if (Math.abs(ay) < 0.5) ly -= lh + 6;   // a sideways drag: the label sits up out of the path's way
    }
    lx = Math.max(8, Math.min(innerWidth - lw - 8, lx)); ly = Math.max(8, Math.min(innerHeight - lh - 8, ly));
    // the card never covers the label: if they meet, the label tries the other sides of the start of the drag (above, below, left, right) and takes the first that is on screen and clear of the card
    if (card && !card.hidden){ const cb = card.getBoundingClientRect(), hit = (x, y) => !(x + lw + 8 <= cb.left || x - 8 >= cb.right || y + lh + 8 <= cb.top || y - 8 >= cb.bottom), fit = (x, y) => x >= 8 && y >= 8 && x + lw <= innerWidth - 8 && y + lh <= innerHeight - 8;
      if (hit(lx, ly)){ const a = pts[0], mx = dg.turn || dg.look ? (Math.min(...pts.map(q => q.x)) + Math.max(...pts.map(q => q.x))) / 2 : a.x, my = dg.turn || dg.look ? (Math.min(...pts.map(q => q.y)) + Math.max(...pts.map(q => q.y))) / 2 : a.y;
        const C = [[mx - lw / 2, my - lh - 30], [mx - lw / 2, my + 30], [mx - lw - 30, my - lh / 2], [mx + 30, my - lh / 2], [mx - lw / 2, my - lh - 64], [mx - lw / 2, my + 64]];
        for (const [x0, y] of C){ const x = Math.max(8, Math.min(innerWidth - lw - 8, x0)); if (fit(x, y) && !hit(x, y)){ lx = x; ly = y; break; } }
        if (hit(lx, ly)){ let bx = null, bd = 1e9; for (let gy = 8; gy <= innerHeight - lh - 8; gy += 12) for (let gx = 8; gx <= innerWidth - lw - 8; gx += 12){ if (hit(gx, gy)) continue; const dd = Math.hypot(gx + lw / 2 - mx, gy + lh / 2 - my); if (dd < bd){ bd = dd; bx = [gx, gy]; } } if (bx){ lx = bx[0]; ly = bx[1]; } else { const free = Math.max(innerWidth - cb.right, cb.left) - 24; if (free >= 100 && free < lw) dragLbl.style.maxWidth = Math.floor(free) + 'px'; } } } }
    put(dragLbl, 'transform', `translate(${Math.round(lx)}px,${Math.round(ly)}px)`);
  }

  btn.addEventListener('click', start);
})();
