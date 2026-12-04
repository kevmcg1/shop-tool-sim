// Splices src-tools/tours.part.js (the comparator and bore walkthroughs) into js/guide.js before `const build = u => {`, and makes guide.js
// recognize those two pages. Safe to run again.  node src-tools/splice-tours.js
const fs = require('fs'), path = require('path');
const gp = path.join(__dirname, '..', 'js', 'guide.js'); let t = fs.readFileSync(gp, 'utf8'); const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
const part = fs.readFileSync(path.join(__dirname, 'tours.part.js'), 'utf8').replace(/\r\n/g, '\n');
const A = '  // <<NEWTOURS\n', B = '  // NEWTOURS>>\n', block = A + part + B;
const i = t.indexOf(A);
if (i >= 0){ const j = t.indexOf(B, i) + B.length; t = t.slice(0, i) + block + t.slice(j); }
else { const k = t.indexOf('  const build = u => {'); if (k < 0) throw new Error('build marker not found'); t = t.slice(0, k) + block + t.slice(k); }
const det = "$('coachChk') ? 'mic' : null;", det1 = "$('coachChk') ? 'mic' : $('lensSeg') ? 'cmp' : $('headSel') ? 'bore' : null;", det2 = "$('coachChk') ? 'mic' : $('lensSeg') ? 'cmp' : $('headSel') ? 'bore' : $('gradSeg') ? 'ind' : null;";
if (t.includes(det)) t = t.replace(det, det2); else if (t.includes(det1)) t = t.replace(det1, det2); else if (!t.includes(det2)) throw new Error('tool detect not found');
t = t.replace(/\n$/, '') + '\n';
fs.writeFileSync(gp, crlf ? t.replace(/\n/g, '\r\n') : t);
console.log('spliced');
