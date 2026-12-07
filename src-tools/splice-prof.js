// Puts the profilometer's tour (src-tools/tours-prof.part.js) into js/guide.js, and teaches the tool detector and the "real thing" note about it. Run from the repo folder: node src-tools/splice-prof.js
const fs = require('fs'), path = require('path'), root = path.resolve(__dirname, '..'), gp = path.join(root, 'js/guide.js');
let t = fs.readFileSync(gp, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
const part = fs.readFileSync(path.join(__dirname, 'tours-prof.part.js'), 'utf8').replace(/\r\n/g, '\n');
const i0 = t.indexOf('  // ---- the surface profilometer'); if (i0 >= 0){ const i1 = t.indexOf('\n  ];\n', i0) + '\n  ];\n'.length; t = t.slice(0, i0) + t.slice(i1); }
const a = '  TOURS.ind = ['; if (t.split(a).length !== 2) throw new Error('TOURS.ind anchor'); t = t.replace(a, () => part + a);
const d = "$('gradSeg') ? 'ind' : null;"; if (!t.includes("$('cutSeg') ? 'prof'")){ if (t.split(d).length !== 2) throw new Error('detect anchor'); t = t.replace(d, () => "$('gradSeg') ? 'ind' : $('cutSeg') ? 'prof' : null;"); }
const r = "height: 'a height gage' };"; if (!t.includes("prof: 'a surface roughness tester'")){ if (t.split(r).length !== 2) throw new Error('REAL anchor'); t = t.replace(r, () => "height: 'a height gage', prof: 'a surface roughness tester' };"); }
fs.writeFileSync(gp, crlf ? t.replace(/\n/g, '\r\n') : t); console.log('spliced');
