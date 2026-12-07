// Puts the Microhite into the Shop Tool Sim with small exact-string patches (it never rewrites other tools' blocks, unlike inject.js whose sources are older than index.html).
// Run from the repo folder:  node src-tools/mh-inject.js     (safe to run again: it replaces its own pieces; the other patches only apply once)
// Touches: index.html (block tool-microhite), js/shell.js (the tab), js/guide.js (tool detect + the tour between MHTOUR markers), js/practice3.js (the mh Practice config).
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(root, f), 'utf8'), wr = (f, t) => fs.writeFileSync(path.join(root, f), t);
const once = (t, a, b, what) => { const n = t.split(a).length - 1; if (n !== 1) throw new Error(what + ': expected 1 match, found ' + n); return t.replace(a, () => b); };
const bak = f => { const p = path.join(root, f + '.before-microhite'); if (!fs.existsSync(p)) fs.copyFileSync(path.join(root, f), p); };
['index.html', 'js/shell.js', 'js/guide.js', 'js/practice3.js'].forEach(bak);
const bump = (t, name) => { let mx = 0; t.replace(new RegExp('js/' + name + '\\.js\\?v=(\\d+)', 'g'), (m, n) => { mx = Math.max(mx, +n); return m; }); return t.replace(new RegExp('js/' + name + '\\.js\\?v=\\d+', 'g'), 'js/' + name + '.js?v=' + (mx + 1)); };

// 1. index.html: the page template
{
  let t = rd('index.html'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  const i0 = t.indexOf('<script type="text/html" id="tool-indicator">'), i1 = t.indexOf('</script>', i0);
  const legend = t.slice(i0, i1).split('\n').find(l => l.includes('<div class="legend"')); if (!legend) throw new Error('no legend markup');
  let html = fs.readFileSync(path.join(__dirname, 'microhite.html'), 'utf8').replace(/\r\n/g, '\n').replace('@@LEGEND@@', legend.trim()).replace(/<base [^>]*>/g, '');
  const open = '<script type="text/html" id="tool-microhite">', block = open + '\n' + html.replace(/\n$/, '') + '\n</script>', k = t.indexOf(open);
  if (k >= 0){ const e = t.indexOf('</script>', k) + 9; t = t.slice(0, k) + block + t.slice(e); }
  else {
    const c = t.indexOf('<script type="text/html" id="tool-comparator">'); if (c < 0) throw new Error('no comparator block');
    const e = t.indexOf('</script>', c) + 9; t = t.slice(0, e) + '\n' + block + t.slice(e);
    t = bump(t, 'guide'); t = bump(t, 'practice3'); t = bump(t, 'shell');
  }
  wr('index.html', crlf ? t.replace(/\n/g, '\r\n') : t);
}
// 2. js/shell.js: the tab opens (not on the public github.io host, like the other new tools)
{
  let t = rd('js/shell.js'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  t = t.replace(/^(  \{ id: 'microhite'.*?), badge: 'Coming soon', soon: true \},/m, "$1, badge: 'New' },");
  if (!/id: 'microhite'[^\n]*badge: 'New'/.test(t)) throw new Error('shell entry not opened');
  t = t.replace(/(if \(on\) \[)([^\]]*)(\]\.forEach)/, (m, a, b, c) => b.includes("'microhite'") ? m : a + b + ", 'microhite'" + c);
  if (!/if \(on\) \[[^\]]*'microhite'/.test(t)) throw new Error('soon gate not patched');
  wr('js/shell.js', crlf ? t.replace(/\n/g, '\r\n') : t);
}
// 3. js/guide.js: detect the page, and the tour
{
  let t = rd('js/guide.js'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  if (!t.includes("$('mhSeg') ? 'mh'")) t = once(t, ": null;\n  if (!tool) return;", ": $('mhSeg') ? 'mh' : null;\n  if (!tool) return;", 'tool detect');
  const part = fs.readFileSync(path.join(__dirname, 'mh-tour.part.js'), 'utf8').replace(/\r\n/g, '\n').replace(/  \/\/ MHTOUR end\n?$/, ''), A = '  // <<MHTOUR\n', B = '  // MHTOUR>>\n', blk = A + part + B, i = t.indexOf(A);
  if (i >= 0){ const j = t.indexOf(B, i) + B.length; t = t.slice(0, i) + blk + t.slice(j); } else t = once(t, '  // NEWTOURS>>\n', blk + '  // NEWTOURS>>\n', 'tour marker');
  wr('js/guide.js', crlf ? t.replace(/\n/g, '\r\n') : t);
}
// 4. js/practice3.js: Practice for the Microhite
{
  let t = rd('js/practice3.js'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  if (!t.includes('MHX')){
    t = once(t, 'PF = window.__prof;', 'PF = window.__prof, MHX = window.__mh;', 'practice vars');
    t = once(t, ": M ? 'cmm' : null;", ": M ? 'cmm' : MHX ? 'mh' : null;", 'practice tool');
    t = once(t, '(C || B || I || M || PF).S', '(C || B || I || M || PF || MHX).S', 'practice S');
  }
  const part = fs.readFileSync(path.join(__dirname, 'mh-practice.part.js'), 'utf8').replace(/\r\n/g, '\n'), A = '    // <<MHPRACTICE\n', B = '    // MHPRACTICE>>\n', blk = A + part + B, i = t.indexOf(A);
  if (i >= 0){ const j = t.indexOf(B, i) + B.length; t = t.slice(0, i) + blk + t.slice(j); } else t = once(t, '  }[tool];', blk + '  }[tool];', 'practice cfg');
  wr('js/practice3.js', crlf ? t.replace(/\n/g, '\r\n') : t);
}
console.log('microhite injected');
