  // ---- the optical comparator and the bore micrometer (src-tools/): their walkthroughs. Lines that start with a zero-width mark always show on the short card.
  const live = t => '\n‌' + t;
  const pick = (id, v) => { const e = $(id); if (e){ e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); } };
  const press = sel => { const e = document.querySelector(sel); if (e) e.click(); };
  TOURS.cmp = [
    INTRO('optical comparator'),
    { target: '#glass', title: 'What the screen shows', text: 'This is the part’s shadow, magnified on a glass screen.\nThe red crosshair stays put, and the part moves under it.\nDark is metal. Bright is air, or a hole.' },
    { target: '#lensSeg', title: 'Pick a lens', enter: () => { press('#lensSeg [data-m="10"]'); window.__cmp.usePart('bracket'); },
      text: () => 'The lens sets the magnification: 10×, 20× or 50×.\nTry <b>20×</b>.' + (window.__cmp.S.mag === 20 ? live('That’s 20×. The screen shows 0.600 in of the part across.') : live('It is on ' + window.__cmp.S.mag + '× right now. Press 20×.')),
      waitFor: () => window.__cmp.S.mag === 20 },
    { target: '#panel .sec[data-k="stage"], #glass', title: 'Touch the edge', enter: () => { const c = window.__cmp; c.set('x', 2.85); c.set('y', 1); c.set('z', .25); },
      text: () => 'The plate’s right edge is just to the right.\nDrag the screen, or move the <b>X</b> slider, until the crosshair touches the edge.\nThe <b>On edge</b> lamp lights when you are within about a thousandth.' + (window.__cmp.S.onEdge ? live('On the edge. The lamp is lit.') : live('Not on the edge yet.')),
      waitFor: () => window.__cmp.S.onEdge },
    { target: '#dro', title: 'Zero the reading here', text: () => 'The DRO shows where the crosshair is on the part.\nPress the <b>0</b> next to X to zero it on this edge.' + (window.__cmp.S.onEdge ? (Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) < 1e-6 ? live('X reads 0.0000 on the edge.') : live('X reads ' + $('dX').textContent + '. Press its 0.')) : live('You slid off the edge. Move back onto it first.')),
      waitFor: () => window.__cmp.S.onEdge && Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) < 1e-6 },
    { target: '#panel .sec[data-k="stage"], #glass', title: 'Travel to the other edge', text: () => 'Now move along X to the plate’s opposite edge, the one on the left.\nThe plate is 3 in wide, so the DRO should read about 3.' + (window.__cmp.S.onEdge && Math.abs(Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) - 3) < .0015 ? live('On the far edge. The DRO reads ' + $('dX').textContent + ': that is the width.') : live('X reads ' + $('dX').textContent + ' right now.')),
      waitFor: () => window.__cmp.S.onEdge && Math.abs(Math.abs(window.__cmp.S.x - window.__cmp.S.o.x) - 3) < .0015 },
    { target: '#panel .sec[data-k="z"], #glass', title: 'Focus with Z', enter: () => { const c = window.__cmp; c.set('x', 3); c.set('y', 1); c.set('z', .6); },
      text: () => 'An edge looks sharp only at its own height.\nTurn the <b>Z</b> focus until the edge goes sharp.\nThe focus bar shows how sharp it is.' + (window.__cmp.S.focus > .9 ? live('Sharp. The edge is at Z ' + $('dZ').textContent + '.') : live('Focus is at ' + Math.round(window.__cmp.S.focus * 100) + '%.')),
      waitFor: () => window.__cmp.S.focus > .9 },
    { target: '#panel .sec[data-k="light"], #glass', title: 'Surface light', enter: () => { press('#lightSeg [data-l="surface"]'); const c = window.__cmp; c.set('x', 2.6); c.set('y', .3); c.set('z', .6); },
      text: () => 'Surface light shows the top faces, like a flashlight from above.\nFocus on the plate’s top face. When it is sharp, press the <b>0</b> next to Z.' + (Math.abs(window.__cmp.S.zUnder - .25) < 1e-6 && window.__cmp.S.focus > .9 ? (Math.abs(window.__cmp.S.z - window.__cmp.S.o.z) < 1e-6 ? live('Z reads 0.0000 on the plate’s face.') : live('Sharp on the face. Now press the Z 0.')) : live('Not sharp on a face yet.')),
      waitFor: () => Math.abs(window.__cmp.S.zUnder - .25) < 1e-6 && window.__cmp.S.focus > .9 && Math.abs(window.__cmp.S.z - window.__cmp.S.o.z) < 1e-6 },
    { target: '#panel .sec[data-k="z"], #glass', title: 'A height from Z', enter: () => { const c = window.__cmp; c.set('x', 1.5); c.set('y', 1.6); },
      text: () => 'The crosshair is on the raised boss now, so the plate face is blurred.\nRefocus on the boss’s top face and read Z.' + (Math.abs(window.__cmp.S.zUnder - .5) < 1e-6 && window.__cmp.S.focus > .9 ? live('Sharp on the boss. Z reads ' + $('dZ').textContent + ': that is how far the boss stands above the plate.') : live('Focus is at ' + Math.round(window.__cmp.S.focus * 100) + '%.')),
      waitFor: () => Math.abs(window.__cmp.S.zUnder - .5) < 1e-6 && window.__cmp.S.focus > .9 },
    { target: '#panel .sec[data-k="ang"], #glass', title: 'Measure an angle', enter: () => { press('#lightSeg [data-l="contour"]'); const c = window.__cmp; c.set('a', 0); c.set('x', 2.8125); c.set('y', 1.8125); c.set('z', .25); },
      text: () => 'The crosshair lines turn with the protractor.\nTurn the protractor until a crosshair line lies along the cut corner (the chamfer).\nThe angle shows on the DRO and on the ring.' + (() => { const a = ((window.__cmp.S.a - window.__cmp.S.o.a) % 90 + 90) % 90, off = Math.abs(a - 45); return off < .15 ? live('The line lies along the chamfer: ' + $('dA').textContent + '. It is a 45° chamfer.') : live('You are ' + off.toFixed(1) + '° from the chamfer.'); })(),
      waitFor: () => { const a = ((window.__cmp.S.a - window.__cmp.S.o.a) % 90 + 90) % 90; return Math.abs(a - 45) < .15; } },
    { target: '#dro', title: 'Mark and measure between points', text: () => 'To measure between two spots, press <b>Mark</b>, move to the other spot and read ΔX and ΔY.' + (window.__cmp.S.mark ? live('Marked. Move the stage and watch ΔX and ΔY change.') : live('Press Mark to leave a mark here.')), waitFor: () => !!window.__cmp.S.mark },
    { title: 'You can measure with it now', text: 'You found edges, zeroed, measured a width, focused for a height and read an angle.\nThe 12 in screen at 50× lets you read to a tenth of a thousandth.\nIn Flowpath, the Measure this part button loads your own CAM part here.' }
  ];

  TOURS.bore = [
    INTRO('bore micrometer'),
    { target: '#stage', title: 'Meet the bore micrometer', text: 'Three contacts, 120° apart, spread as the thimble turns. They center themselves in the bore.\nThe scales read like an outside micrometer: sleeve, thimble and vernier.\nThen you add the start size stamped on the head.' },
    { target: '#panel .sec[data-k="head"]', title: 'Pick the head', enter: () => { pick('headSel', 1); },
      text: () => 'Today you measure a bearing bore of about Ø1.5 in.\nA head covers only 0.250 in, so pick the one that includes it: <b>1.500 – 1.750</b>.' + (window.__bore.S.head === 5 ? live('Right: 1.500 – 1.750 covers a Ø1.5 bore.') : live('This head covers ' + window.__bore.HEADS[window.__bore.S.head].toFixed(3) + ' – ' + (window.__bore.HEADS[window.__bore.S.head] + .25).toFixed(3) + '. Pick another.')),
      waitFor: () => window.__bore.S.head === 5 },
    { target: '#panel .sec[data-k="thimble"], #stage', title: 'Into the setting ring', enter: () => { press('#modeSeg [data-m="ring"]'); const b = window.__bore; if (b.S.inBore) press('#insBtn'); b.setT(.1); pick('holeSel', 2); },
      text: () => 'Always set the micrometer first, with the head you will use.\nPress <b>Put it in</b>, then <b>Ratchet to snug</b> (or turn the thimble up yourself until the head is snug).' + live(window.__bore.status()[0] + '.'),
      waitFor: () => window.__bore.S.inBore && window.__bore.S.mode === 'ring' && window.__bore.status()[1] === 'ok' },
    { target: '#panel .sec[data-k="set"], #cards', title: 'Set it to the ring', text: () => { const b = window.__bore, ok = Math.abs(b.Eeff()) < .00005; return 'The ring is marked <b>' + (b.HEADS[b.S.head] + .125).toFixed(4) + '</b>.\nThe micrometer should read exactly that. If it does not, turn the <b>setting nut</b> until it does.' + (ok ? live('It reads ' + $('cR').textContent + ': set.') : live('It reads ' + $('cR').textContent + '. Turn the setting nut.')); },
      waitFor: () => Math.abs(window.__bore.Eeff()) < .00005 && window.__bore.S.inBore },
    { target: '#panel .sec[data-k="meas"]', title: 'Now the part’s bore', enter: () => { if (window.__bore.S.inBore) press('#insBtn'); },
      text: () => 'The micrometer is set. Take it out and switch to the <b>Part bore</b>.' + (window.__bore.S.mode === 'hole' ? live('Measuring the part bore.') : live('Still on the setting ring.')),
      waitFor: () => window.__bore.S.mode === 'hole' && !window.__bore.S.inBore },
    { target: '#panel .sec[data-k="thimble"], #stage', title: 'Snug in the bore', enter: () => { window.__bore.setT(0); },
      text: () => 'Put it in the bore, square to the hole, and ratchet to snug.\nThe ratchet clicks when the contacts touch. Stop there: do not force it.' + live(window.__bore.status()[0] + '.'),
      waitFor: () => window.__bore.S.inBore && window.__bore.S.mode === 'hole' && window.__bore.status()[1] === 'ok' },
    { target: '#cards', title: 'Read it', next: 'Next', text: () => { const b = window.__bore, p = b.split(); return 'Add it up: head + sleeve + thimble + vernier.\nHead <b>' + b.HEADS[b.S.head].toFixed(3) + '</b> + sleeve <b>' + (p.n * .025).toFixed(3) + '</b> + thimble <b>' + (p.k * .001).toFixed(3) + '</b> + vernier <b>' + (p.j * .0001).toFixed(4) + '</b>' + live('That is ' + $('cR').textContent + ' in.'); } },
    { target: '#panel .sec[data-k="depth"], #stage', title: 'Keep it square', text: () => { const b = window.__bore; return 'A cocked head reads long. Tilt the head with the <b>Tilt</b> slider, watch the reading grow, then square it up again.' + live(Math.abs(b.S.tilt) >= 1 ? 'Tilted ' + b.S.tilt.toFixed(1) + '°: it reads ' + $('cR').textContent + '.' : 'Square to the bore.'); },
      waitFor: s => { const b = window.__bore; if (Math.abs(b.S.tilt) >= 1) s.seen = true; return !!s.seen && Math.abs(b.S.tilt) < .05 && b.S.inBore; } },
    { target: '#panel .sec[data-k="depth"], #stage', title: 'Check the taper', text: () => { const b = window.__bore; return 'Bores are rarely perfect. Move the head deeper with the <b>Depth</b> slider and ratchet to snug again.\nIf the reading changes, the bore tapers.' + live('Depth ' + Math.round(b.S.depth * 100) + '%. It reads ' + $('cR').textContent + '.'); },
      waitFor: () => { const b = window.__bore; return b.S.depth >= .8 && b.S.inBore && b.status()[1] === 'ok'; } },
    { title: 'You can measure bores now', text: 'You picked a head, set the micrometer in its ring, measured a bore, kept the head square and checked for taper.\nPress <b>Show actual</b> to compare your reading with the true size.\nIn Flowpath, the Measure this part button loads your own CAM part holes here.' }
  ];
