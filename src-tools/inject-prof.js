// Puts the profilometer into the sim: its page (src-tools/profilometer.html) becomes <script type="text/html" id="tool-profilometer"> in index.html, and it gets a tab in js/shell.js.
// Touches nothing else (unlike inject.js, which would overwrite the newer templates with the older src-tools pages). Safe to run again. Run from the repo folder: node src-tools/inject-prof.js
const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '..'), BS = String.fromCharCode(92);
function rw(file, fn){ const p = path.join(root, file); let t = fs.readFileSync(p, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n'); t = fn(t); fs.writeFileSync(p, crlf ? t.replace(/\n/g, '\r\n') : t); }
rw('index.html', t => {
  const html = fs.readFileSync(path.join(__dirname, 'profilometer.html'), 'utf8').replace(/\r\n/g, '\n').replace(/<base [^>]*>\n?/g, '').split('</script>').join('<' + BS + '/script>');
  const open = '<script type="text/html" id="tool-profilometer">', block = open + '\n' + html.replace(/\n$/, '') + '\n</script>';
  const i = t.indexOf(open);
  if (i >= 0){ const j = t.indexOf('</script>', t.indexOf('</html>', i)) + '</script>'.length; t = t.slice(0, i) + block + t.slice(j); }
  else { const k = t.indexOf('<script type="text/html" id="tool-comparator">'); if (k < 0) throw new Error('no comparator block'); const e = t.indexOf('</script>', t.indexOf('</html>', k)) + '</script>'.length; t = t.slice(0, e) + '\n' + block + t.slice(e); }
  return t;
});
rw('js/shell.js', t => {
  if (!t.includes("id: 'profilometer'")){
    const a = t.indexOf("  { id: 'indicator',"), b = t.indexOf('\n', a) + 1; if (a < 0) throw new Error('no indicator entry');
    t = t.slice(0, b) + "  { id: 'profilometer', ic: '<path d=\"M5 42q4-9 8 0t8 0t8 0t8 0t8 0t8 0\"/><path d=\"M32 6v24\"/><path d=\"M29 30l3 9 3-9z\" fill=\"currentColor\"/>', name: 'Profilometer', page: 'profilometer', badge: 'New' },\n" + t.slice(b);
  }
  if (!/\['comparator', 'bore', 'indicator'(, '[a-z]+')*\]\.forEach/.test(t)) throw new Error('soon list not found');
  if (!t.includes("'indicator', 'profilometer'")) t = t.replace("'indicator'].forEach", "'indicator', 'profilometer'].forEach");
  return t.replace(/js\/shell\.js\?v=(\d+)/, (m, n) => m);
});
console.log('injected');
