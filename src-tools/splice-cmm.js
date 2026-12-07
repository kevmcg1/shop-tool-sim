// Splices the CMM into the Shop Tool Sim with exact-string patches (each asserts it matched once; files are backed up as <file>.before-cmm the first time).
// Safe to run again. Re-reads every file right before patching, so it can run next to other sessions' splices.   node src-tools/splice-cmm.js
const fs = require('fs'), path = require('path'); const root = path.resolve(__dirname, '..');
function patch(file, fn){ const p = path.join(root, file); let t = fs.readFileSync(p, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  if (!fs.existsSync(p + '.before-cmm')) fs.writeFileSync(p + '.before-cmm', fs.readFileSync(p)); const o = t; t = fn(t); if (t !== o) fs.writeFileSync(p, crlf ? t.replace(/\n/g, '\r\n') : t); console.log(file, t === o ? 'unchanged' : 'patched'); }
const once = (t, a, b) => { const n = t.split(a).length - 1; if (n !== 1) throw new Error('expected 1 match, got ' + n + ' for: ' + a.slice(0, 70)); return t.replace(a, () => b); };

// 1. index.html: the template block (before the indicator block), and cache-bust bumps
patch('index.html', t => {
  let html = fs.readFileSync(path.join(__dirname, 'cmm.html'), 'utf8').replace(/\r\n/g, '\n').replace(/<base [^>]*>/g, '').replace(/<\/script>/g, '<' + String.fromCharCode(92) + '/script>');
  html = html.replace(/js\/cmm\.js\?v=\d+/, 'js/cmm.js?v=' + (process.env.CMMV || 1)).replace(/css\/cmm\.css\?v=\d+/, 'css/cmm.css?v=' + (process.env.CMMV || 1));
  const open = '<script type="text/html" id="tool-cmm">', block = open + '\n' + html.replace(/\n$/, '') + '\n</script>\n', i = t.indexOf(open);
  if (i >= 0){ const END = '</body>\n</html>\n</script>\n', j = t.indexOf(END, i) + END.length; if (j < END.length) throw new Error('block end not found'); t = t.slice(0, i) + block + t.slice(j); }
  else t = once(t, '<script type="text/html" id="tool-indicator">', block + '<script type="text/html" id="tool-indicator">');
  t = t.replace(/js\/shell\.js\?v=(\d+)/, (m, n) => 'js/shell.js?v=' + (+n + 1));
  // (practice3.js and guide.js changed, so their cache-bust goes up everywhere they are loaded)
  t = t.replace(/js\/practice3\.js\?v=(\d+)/g, (m, n) => 'js/practice3.js?v=' + (+n + 1));
  const gv = Math.max(...[...t.matchAll(/js\/guide\.js\?v=(\d+)/g)].map(m => +m[1])); t = t.replace(/js\/guide\.js\?v=\d+/g, 'js/guide.js?v=' + (gv + 1));
  return t;
});
// 2. shell.js: the tab opens (badge New); on the public github.io host it stays "Coming soon" like the other new tools
patch('js/shell.js', t => {
  t = t.replace(/(\{ id: 'cmm',[^\n]*?)badge: 'Coming soon', soon: true \}/, (m, a) => a + "badge: 'New' }");
  if (!/\{ id: 'cmm',[^\n]*badge: 'New' \}/.test(t)) throw new Error('cmm APPS entry not opened');
  if (!/\['comparator'[^\]]*'cmm'/.test(t)) t = once(t, "['comparator', 'bore', 'indicator'", "['comparator', 'bore', 'indicator', 'cmm'");
  return t;
});
// 3. guide.js: the tour, and the page detection
patch('js/guide.js', t => {
  const part = fs.readFileSync(path.join(__dirname, 'tours-cmm.part.js'), 'utf8').replace(/\r\n/g, '\n'), A = '  // <<CMMTOURS\n', B = '  // CMMTOURS>>\n', block = A + part + B, i = t.indexOf(A);
  if (i >= 0){ const j = t.indexOf(B, i) + B.length; t = t.slice(0, i) + block + t.slice(j); } else t = once(t, '  // NEWTOURS>>\n', block + '  // NEWTOURS>>\n');
  if (!t.includes("$('ballSeg') ? 'cmm'")) t = once(t, "$('gradSeg') ? 'ind' :", "$('gradSeg') ? 'ind' : $('ballSeg') ? 'cmm' :");
  return t;
});
// 4. practice3.js: Practice for the CMM
patch('js/practice3.js', t => {
  const cfg = fs.readFileSync(path.join(__dirname, 'practice-cmm.part.js'), 'utf8').replace(/\r\n/g, '\n').replace(/\n$/, ''), A = '    // <<CMMPRACTICE\n', B = '    // CMMPRACTICE>>\n';
  if (!t.includes('window.__cmm')){
    t = once(t, 'const C = window.__cmp, B = window.__bore, I = window.__ind', 'const C = window.__cmp, B = window.__bore, I = window.__ind, M = window.__cmm');
    t = once(t, ": null; if (!tool) return;", ": M ? 'cmm' : null; if (!tool) return;");
    t = once(t, 'const S = (C || B || I', 'const S = (C || B || I || M');
  }
  const block = A + cfg + '\n' + B, i = t.indexOf(A);
  if (i >= 0){ const j = t.indexOf(B, i) + B.length; t = t.slice(0, i) + block + t.slice(j); } else t = once(t, '  }[tool];', '    ,\n' + block + '  }[tool];');
  return t;
});
