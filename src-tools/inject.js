// Registers the extra gauges (src-tools/*.html) in the Shop Tool Sim: each page becomes a <script type="text/html" id="tool-<id>"> block in index.html
// (right after the telescopic block) and an entry in the APPS list of js/shell.js. Safe to run again: it replaces what it put there before.
// Run from the repo folder:  node src-tools/inject.js
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const TOOLS = [
  { id: 'comparator', file: 'comparator.html', name: 'Optical comparator', badge: 'New',
    ic: '<circle cx="32" cy="14" r="11"/><path d="M32 3v22M21 14h22"/><path d="M12 33h40M18 33v-4M46 33v-4"/><circle cx="32" cy="14" r="2.2" fill="currentColor" stroke="none"/>' },
  { id: 'indicator', file: 'indicator.html', name: 'Dial indicator', badge: 'New',
    ic: '<circle cx="32" cy="14" r="11"/><path d="M32 14l5-7M32 3v3M21 14h3M43 14h-3"/><path d="M32 25v7"/><circle cx="32" cy="34" r="1.8" fill="currentColor" stroke="none"/>' },
  { id: 'bore', file: 'bore.html', name: 'Bore micrometer', badge: 'New',
    ic: '<rect x="4" y="23" width="30" height="7" rx="2"/><path d="M34 26.5h12"/><circle cx="52" cy="26.5" r="8"/><circle cx="52" cy="18.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="45" cy="30.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="59" cy="30.5" r="1.6" fill="currentColor" stroke="none"/><rect x="10" y="12" width="12" height="9" rx="2"/>' }
].filter(t => fs.existsSync(path.join(__dirname, t.file)));

function rw(file, fn){ const p = path.join(root, file); let t = fs.readFileSync(p, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n'); t = fn(t); fs.writeFileSync(p, crlf ? t.replace(/\n/g, '\r\n') : t); }

rw('index.html', t => {
  for (const tool of TOOLS){
    let html = fs.readFileSync(path.join(__dirname, tool.file), 'utf8').replace(/\r\n/g, '\n').replace(/<base [^>]*>/g, '').replace(/<\/script>/g, '<\\/script>');
    const open = '<script type="text/html" id="tool-' + tool.id + '">', block = open + '\n' + html.replace(/\n$/, '') + '\n</script>\n';
    const i = t.indexOf(open);
    if (i >= 0){ const j = t.indexOf('</script>', i) + '</script>'.length; t = t.slice(0, i) + block.replace(/\n$/, '') + t.slice(j); }
    else {
      const k = t.indexOf('<script type="text/html" id="tool-telescopic">'); if (k < 0) throw new Error('no telescopic block');
      const e = t.indexOf('</script>', k) + '</script>'.length; t = t.slice(0, e) + '\n' + block.replace(/\n$/, '') + t.slice(e);
    }
  }
  return t.replace(/js\/shell\.js\?v=(\d+)/, (m, n) => 'js/shell.js?v=' + (+n + 1));
});

rw('js/shell.js', t => {
  for (const tool of TOOLS){
    const entry = "  { id: '" + tool.id + "', ic: '" + tool.ic.replace(/'/g, "\\'") + "', name: '" + tool.name + "', page: '" + tool.id + "'" + (tool.badge ? ", badge: '" + tool.badge + "'" : '') + ' },';
    const re = new RegExp("^  \\{ id: '" + tool.id + "'.*\\n", 'm');
    if (re.test(t)) t = t.replace(re, () => entry + '\n');
    else {
      const a = t.indexOf('const APPS = ['), e = t.indexOf('\n];', a); if (a < 0 || e < 0) throw new Error('APPS end not found');
      t = t.slice(0, e).replace(/,?\s*$/, ',') + '\n' + entry + t.slice(e);
    }
  }
  // the last entry needs no trailing comma problems: a trailing comma in an array literal is fine
  return t;
});
console.log('injected', TOOLS.map(t => t.id).join(', '));
