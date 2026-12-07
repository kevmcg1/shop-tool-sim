// Adds the profilometer to js/practice3.js (the Practice button + question card). Safe to run twice. Run from the repo folder: node src-tools/splice-prof-practice.js
const fs = require('fs'), path = require('path'), p = path.join(path.resolve(__dirname, '..'), 'js/practice3.js');
let s = fs.readFileSync(p, 'utf8'); if (s.includes('window.__prof')){ console.log('already there'); process.exit(0); }
function rep(a, b){ const n = s.split(a).length - 1; if (n !== 1) throw new Error('count ' + n + ' for ' + a.slice(0, 60)); s = s.replace(a, () => b); }
rep("const C = window.__cmp, B = window.__bore, I = window.__ind;", "const C = window.__cmp, B = window.__bore, I = window.__ind, PF = window.__prof;");
rep(": I ? 'ind' : null;", ": I ? 'ind' : PF ? 'prof' : null;");
rep("const S = (C || B || I).S;", "const S = (C || B || I || PF).S;");
rep("  }[tool];", `    ,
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
  }[tool];`);
rep("$('prQ').innerHTML = cur.q + ' <span class=\"pr3-u\">Answer in ' + unit() + '.</span>';", "$('prQ').innerHTML = cur.q + ' <span class=\"pr3-u\">Answer in ' + (cur.unit || unit()) + '.</span>';");
rep("const v = S.mm ? raw / 25.4 : raw, tv", "const v = cur.user ? cur.user(raw) : S.mm ? raw / 25.4 : raw, tv");
rep("const diff = (err >= 0 ? '+' : '−') + (S.mm ? (ae * 25.4).toFixed(3) + ' mm' : ae.toFixed(4) + ' in');", "const ff = cur.fmt || fmt, diff = (err >= 0 ? '+' : '−') + (cur.fmt ? cur.fmt(ae) : S.mm ? (ae * 25.4).toFixed(3) + ' mm' : ae.toFixed(4) + ' in');");
rep("The true size is ' + fmt(tv) + '. You typed ' + fmt(v) + '", "The true size is ' + ff(tv) + '. You typed ' + ff(v) + '");
rep("$('guess').placeholder = S.mm ? '0.000' : '0.0000';", "$('guess').placeholder = cur.unit ? '0.0' : S.mm ? '0.000' : '0.0000';");
new Function(s); fs.writeFileSync(p, s); console.log('spliced');
