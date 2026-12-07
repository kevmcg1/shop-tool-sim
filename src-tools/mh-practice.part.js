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
