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
