window.__ptrsOff = () => { try { return localStorage.getItem('gd-pointers') === '0'; } catch (x) { return false; } };
window.__setPtrs = on => { try { localStorage.setItem('gd-pointers', on ? '1' : '0'); } catch (x) {} document.documentElement.classList.toggle('gd-noptr', !on); };
document.documentElement.classList.toggle('gd-noptr', window.__ptrsOff());
// How the "How do I use it?" walkthroughs (js/guide.js on the four tools, js/telescopic.js on the gauge) look: one shared style.
//
//   Phases    every step belongs to one of four, each with its own color that tints the step badge, the progress bar, the highlight ring,
//             the arrows and the bold words: Get ready (blue), Try it yourself (green), Read it (amber), Check it (violet).
//   Progress  a bar of small segments, one per step, colored by phase, the current one lit.
//   Lines     the first line leads; a line that tells you to do something (Press, Click, Drag, Turn...) gets a colored marker; a line that
//             warns or reassures ("Not on 0? That's common") is a tip card; one that confirms ("Perfect", "Nice") is a green note.
//   Keys      every key named in a step is drawn as a keycap, like  [A]  or  [Esc] , and a row of the shortcuts that step is about
//             sits under the text (what each tool answers to is listed in KEYS below, the same as its help section).
//
//   window.__gdRich.lines(text)                      the step's text as HTML
//   window.__gdRich.paint(root, card, steps, i, tool)   the badge, the bar, the colors and the shortcut row
(function(){
  const PHASES = [
    { id: 'prep',  name: 'Getting ready', c: '#5b93ea' },
    { id: 'do',    name: 'Your move', c: '#5fcf8a' },
    { id: 'read',  name: 'Reading it together',   c: '#e8c547' },
    { id: 'check', name: 'A gentle look back',  c: '#a78bfa' }
  ];
  // The phase of every step, in order: a walkthrough only ever moves forward through Get ready, Try it yourself, Read it and Check it. A step can say its
  // own (step.phase); otherwise a word in its title moves it on to the next phase it belongs to, and it stays there until a later one does.
  const WHERE = [
    ['do',    /close it|run the rod|bring the|insert|push the|unlock|rock |square it|lock\b|take it|slide|lower|set the|off it goes|light touch|press|touch/],
    ['read',  /look around|^read|read the|find |count|flat view|add |focus|close-up|dial\b|thimble|vernier|reading|inch mark|sleeve|first number/],
    ['check', /add them up|shortcut|perfect|same number|tolerance|try one|for free|won’t get|you won’t/]
  ];
  const ORDER = ['prep', 'do', 'read', 'check'], memo = new WeakMap();
  function phasesOf(steps){
    const hit = memo.get(steps);
    if (hit && hit.n === steps.length) return hit.p;
    let cur = 0; const out = steps.map(s => {
      if (s.phase && ORDER.includes(s.phase)) cur = Math.max(cur, ORDER.indexOf(s.phase));
      else { const t = (s.title || '').toLowerCase(); if (/^(zero|first,|clean|pick a|meet the gauge|choose|let’s)/.test(t)) return PHASES[cur]; for (const [id, re] of WHERE){ const k = ORDER.indexOf(id); if (k > cur && re.test(t)){ cur = k; break; } } }
      return PHASES[cur];
    });
    memo.set(steps, { n: steps.length, p: out });
    return out;
  }
  const phaseOf = (step, i, n, steps) => steps ? phasesOf(steps)[i] : PHASES[0];
  // the keys each tool answers to: [keys, what it does, words in a step's text that make it relevant]
  const KEYS = {
    mic:    [[['↑','↓'], '0.001″', /thimble|turn|move|fine|close|open/i], [['Shift', '↑', '↓'], '0.0001″ steps', /fine|ten-?thousandth|vernier|0\.0001/i], [['PgUp', 'PgDn'], '0.025″ steps', /sleeve line|0\.025|coarse/i], [['R'], 'Ratchet', /ratchet/i], [['L'], 'Lock', /lock/i], [['A'], 'Auto measure', /auto measure/i]],
    depth:  [[['↑','↓'], '0.001″', /thimble|turn|move|fine|lower|raise/i], [['Shift', '↑', '↓'], '0.010″ steps', /coarse|shift/i], [['PgUp', 'PgDn'], '0.025″ steps', /sleeve line|0\.025/i], [['R'], 'Ratchet', /ratchet/i], [['L'], 'Lock', /lock|clamp/i], [['A'], 'Auto measure', /auto measure/i], [['C'], 'Section view', /section/i]],
    dial:   [[['←','→'], '0.001″', /slider|jaw|move|close|open|fine/i], [['Shift', '←', '→'], '0.010″ steps', /coarse|shift/i], [['PgUp', 'PgDn'], '0.100″ steps', /hundred thou line|0\.100/i], [['F'], 'Fine adjust', /fine/i], [['L'], 'Lock the slider', /lock/i], [['B'], 'Lock the bezel', /bezel/i], [['Z'], 'Zero the bezel', /zero the bezel|bezel.*zero|turn the bezel/i], [['A'], 'Auto measure', /auto measure/i]],
    vern:   [[['←','→'], '0.001″', /slider|jaw|move|close|open|fine/i], [['Shift', '←', '→'], '0.010″ steps', /coarse|shift/i], [['PgUp', 'PgDn'], '0.100″ steps', /hundred thou line|0\.100/i], [['F'], 'Fine adjust', /fine/i], [['L'], 'Lock the slider', /lock/i], [['A'], 'Auto measure', /auto measure/i]],
    height: [[['↑','↓'], '0.001″', /slider|scriber|move|raise|lower|fine/i], [['Shift'], '0.050″ steps', /coarse|shift/i], [['F'], 'Fine adjust', /fine/i], [['U'], 'Clamp the upper unit', /upper unit|clamp/i], [['S'], 'Clamp the slider', /clamp the slider|slider clamp/i], [['V'], 'Vernier view', /vernier view|close-up/i]],
    gauge:  [[['A'], 'Auto measure', /auto measure|in a hurry/i], [['L'], 'Lock / unlock the knob', /lock|unlock/i], [['I'], 'Insert / take out', /insert|take it out|slide it in/i], [['M'], 'Measure', /measure the gauge|measure across|measure it/i], [['R'], 'Reset the gauge', /reset|start over/i], [['←','→'], 'Rock the handle', /\brock (the|it|through)|arrow keys|drag the gauge/i], [['↑','↓'], 'Depth in the bore', /depth|deeper|down into/i]]
  };
  const KEYNAMES = 'Esc|Shift|Ctrl|Enter|Tab|Space|PgUp|PgDn|Backspace';
  const cap = k => '<kbd class="gd-k' + (/^[←→↑↓]$/.test(k) ? ' arr' : k.length > 1 ? ' wide' : '') + '">' + k + '</kbd>';
  const OKRE = /(^|\b)(nice|perfect|spot on|well done|you’re good|you’re ready|that’s a (tool|gage|micrometer|caliper|gauge) you can trust|agree)/i;
  const TIPRE = /^(tip|heads up|careful|remember|note|not on|slip up|that’s (a common|normal|the most common)|a little grit|chips,|if it read|common)/i;
  const KEYRE = /^good news: that’s exactly why tolerances exist/i;   // the one line a walkthrough most wants remembered: lit up as a callout
  const ACTRE = /^(press|click|drag|turn|scroll|open|choose|pick|tap|use|close|slide|lock|unlock|rock|wipe|hold|touch|bring|swing|pan|zoom|point|try)\b/i;
  function lines(text){
    return String(text).split('\n').map((l, i) => {
      const tm = /^\{\{([^|}]+)\|(#[0-9a-fA-F]{3,8})\}\}\s*/.exec(l); if (tm) l = l.slice(tm[0].length);   // a topic line: {{Label|#color}} text
      // keys named in the text: <b>Esc</b>, Esc, and [[A]] (marked with control characters while it is worked out, so nothing is done twice)
      let h = l.replace(/\[\[([^\]]+)\]\]/g, '\u0001$1\u0002')
        .replace(new RegExp('<b>(' + KEYNAMES + ')</b>', 'g'), '\u0001$1\u0002')
        .replace(new RegExp('(^|[^\\w>\u0001])(' + KEYNAMES + ')(?![\\w<\u0002])', 'g'), '$1\u0001$2\u0002')
        .replace(/\u0001([^\u0002]+)\u0002/g, (m, k) => cap(k));
      const up = h.charAt(0) === '\u200b'; if (up) h = h.slice(1);
      const plain = h.replace(/<[^>]+>/g, '').trim();
      const kind = up ? 'up' : KEYRE.test(plain) ? 'key' : i === 0 ? 'lead' : TIPRE.test(plain) ? 'tip' : OKRE.test(plain) ? 'ok' : ACTRE.test(plain) ? 'act' : '';
      if (tm) return '<span class="gd-l topic" style="--tc:' + tm[2] + '"><em>' + tm[1] + '</em>' + h + '</span>';
      return '<span class="gd-l' + (kind ? ' ' + kind : '') + '">' + h + '</span>';
    }).join('');
  }
  const css = document.createElement('style');
  css.textContent = `
.gd{--ph:#5b93ea}
.gd-card{border-color:color-mix(in srgb,var(--ph) 55%,#2a2d31)!important;box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px color-mix(in srgb,var(--ph) 25%,transparent),0 0 36px -8px color-mix(in srgb,var(--ph) 55%,transparent)!important;transition:border-color .35s ease,box-shadow .35s ease}
.gd-card{width:min(360px,calc(100vw - 24px))!important}
.gd-card .gd-head{display:flex;align-items:center;gap:8px;margin:0 28px 8px 0;flex-wrap:wrap}
.gd-card .gd-badge{display:inline-flex;align-items:center;gap:6px;padding:2px 9px 2px 3px;border-radius:999px;background:color-mix(in srgb,var(--ph) 16%,transparent);border:1px solid color-mix(in srgb,var(--ph) 55%,transparent);color:var(--ph);font-size:10.5px;font-weight:800;letter-spacing:.09em;text-transform:uppercase;white-space:nowrap;transition:all .35s ease}
.gd-card .gd-badge b{display:grid;place-items:center;min-width:19px;height:19px;padding:0 4px;border-radius:999px;background:var(--ph);color:#0b0c0e;font-size:11px;font-weight:800;letter-spacing:0;font-variant-numeric:tabular-nums}
.gd-card h4{margin:0 26px 8px 0!important;font-size:16.5px!important;font-weight:700!important;line-height:21px;letter-spacing:-.005em}
.gd-card .gd-head+h4{margin-top:0}
.gd-card p{margin:0;display:grid;gap:7px;color:var(--muted,#9aa0a8)}
.gd-card p b{color:color-mix(in srgb,var(--ph) 40%,#fff)}
.gd-card p,.gd-l{line-height:20px}   /* whole pixels, so no line of text lands between two pixel rows */
.gd-l{display:block}
.gd-l+.gd-l{margin-top:0!important}
.gd-l.topic{display:block;padding:8px 10px 8px 12px;border-radius:10px;background:color-mix(in srgb,var(--tc) 12%,transparent);border:1px solid color-mix(in srgb,var(--tc) 38%,transparent);border-left:4px solid var(--tc);color:var(--ink,#ececee);font-size:13px;line-height:19px}
.gd-l.topic em{display:block;margin-bottom:3px;font:800 10.5px/1.2 Inter,sans-serif;letter-spacing:.1em;text-transform:uppercase;font-style:normal;color:var(--tc)}
.gd-l.lead{color:var(--ink,#ececee);font-size:14.5px;font-weight:550}
.gd-l.up{margin-top:4px!important;padding:2px 0 2px 11px;border-left:2px solid color-mix(in srgb,var(--ph) 70%,transparent);color:color-mix(in srgb,var(--ph) 45%,#fff);font-weight:600;transition:color .35s ease,border-color .35s ease}
.gd-l.act{position:relative;padding:6px 10px 6px 30px;border-radius:9px;background:color-mix(in srgb,var(--ph) 11%,transparent);border:1px solid color-mix(in srgb,var(--ph) 30%,transparent);color:var(--ink,#ececee)}
.gd-l.act::before{content:"";position:absolute;left:11px;top:calc(50% - 5px);width:8px;height:8px;border-radius:50%;background:var(--ph);box-shadow:0 0 0 4px color-mix(in srgb,var(--ph) 25%,transparent)}
.gd-l.tip{padding:6px 10px 6px 12px;border-radius:9px;border-left:3px solid #e8a547;background:rgba(232,165,71,.1);color:#e8d3a8}
.gd-l.ok{padding:6px 10px 6px 12px;border-radius:9px;border-left:3px solid #5fcf8a;background:rgba(95,207,138,.1);color:#bfeed0}
.gd-l.key{padding:9px 12px;border-radius:10px;border:1px solid color-mix(in srgb,var(--ph) 28%,transparent);border-left:4px solid color-mix(in srgb,var(--ph) 75%,transparent);background:color-mix(in srgb,var(--ph) 11%,transparent);color:var(--ink,#fff);font-size:14px;font-weight:500;line-height:1.5}
.gd-l.key b{color:inherit}
.gd-l.ok b,.gd-l.tip b{color:inherit;font-weight:700}
.gd-seg{display:flex;gap:3px;margin:12px 0 0}
.gd-seg i{flex:1;height:4px;border-radius:3px;background:color-mix(in srgb,var(--sc) 28%,#23262a);transition:background-color .3s ease,transform .3s ease}
.gd-seg i.done{background:color-mix(in srgb,var(--sc) 75%,#23262a)}
.gd-seg i.skip{background:transparent;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--sc) 85%,transparent)}
.gd-seg i.now{background:var(--sc);transform:scaleY(1.9);box-shadow:0 0 8px color-mix(in srgb,var(--sc) 70%,transparent)}
.gd-keys{display:flex;flex-wrap:wrap;gap:6px 12px;margin-top:11px;padding-top:10px;border-top:1px solid var(--line,#26292e)}
.gd-keys[hidden]{display:none}
.gd-keys span{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--muted,#9aa0a8)}
.gd-keys .caps{display:inline-flex;gap:3px}
kbd.gd-k{display:inline-grid;place-items:center;min-width:24px;height:24px;padding:0 6px;border-radius:6px;background:linear-gradient(#2b2f35,#1c1f24);border:1px solid rgba(255,255,255,.22);border-bottom-width:3px;box-shadow:0 1px 0 rgba(0,0,0,.6);color:#fff;font:700 12px/1 Inter,sans-serif;vertical-align:middle;margin:0 1px}
kbd.gd-k.wide{padding:0 8px;font-size:11px;letter-spacing:.02em}
kbd.gd-k.arr{font-size:13px;color:var(--ph)}
.gd-keys kbd.gd-k{height:22px;min-width:22px}
@media (prefers-reduced-motion: reduce){.gd-card,.gd-card .gd-badge,.gd-seg i{transition:none}}`;
  document.head.appendChild(css);

  // the badge, the bar, the colors and the shortcut row for step i of n (the card is built by the caller, with h4, p and .gd-foot)
  function paint(root, card, steps, i, tool){
    const n = steps.length, ph = phasesOf(steps)[i];
    (root || card).style.setProperty('--ph', ph.c);
    if (root) root.style.setProperty('--accent', ph.c);
    let head = card.querySelector('.gd-head');
    if (!head){ head = document.createElement('div'); head.className = 'gd-head'; const h4 = card.querySelector('h4'); h4.parentNode.insertBefore(head, h4); head.innerHTML = '<span class="gd-badge"><b></b><span></span></span>'; }
    head.querySelector('b').textContent = i + 1; head.querySelector('.gd-badge span').textContent = funName(steps[i]);
    follow(root || card, card, steps[i]);   // (root can be null: the frame loop reads root.isConnected)
    // the bar: one segment per step, in its phase's color
    let bar = card.querySelector('.gd-seg');
    if (!bar){ bar = document.createElement('div'); bar.className = 'gd-seg'; bar.setAttribute('aria-hidden', 'true'); const foot = card.querySelector('.gd-foot'); foot.parentNode.insertBefore(bar, foot); }
    const all = phasesOf(steps), sig = all.map(q => q.id).join();
    if (bar.dataset.sig !== sig){
      bar.dataset.sig = sig; bar.innerHTML = '';
      all.forEach(q => { const e = document.createElement('i'); e.style.setProperty('--sc', q.c); bar.appendChild(e); });
    }
    [...bar.children].forEach((e, k) => { e.classList.toggle('done', k < i); e.classList.toggle('now', k === i); const sk = !!(steps[k] && steps[k].skipped); e.classList.toggle('skip', sk); if (sk) e.title = 'Skipped'; else e.removeAttribute('title'); });
    return ph;
  }
  // the shortcut row for a step: the keys the tool has that its text is about (text can be a function's result)
  function shortcuts(card, tool, text, extra){
    let row = card.querySelector('.gd-keys');
    if (!row){ row = document.createElement('div'); row.className = 'gd-keys'; const foot = card.querySelector('.gd-seg') || card.querySelector('.gd-foot'); foot.parentNode.insertBefore(row, foot); }
    const plain = String(text).replace(/<[^>]+>/g, ' ');
    const asks = String(text).split('\n').slice(1).some(l => !/\b(Exit|Esc)\b/.test(l) && ACTRE.test(l.replace(/<[^>]+>/g, '').trim()));   // (shown only where the step asks you to do something)
    const hits = (!asks ? [] : (KEYS[tool] || []).filter(k => k[2].test(plain))).slice(0, 3).map(k => [k[0], k[1]]).concat(extra || []);
    row.hidden = !hits.length;
    row.innerHTML = hits.map(([ks, d]) => '<span><span class="caps">' + ks.map(cap).join('') + '</span>' + d + '</span>').join('');
  }
  // the cleaning reminder, appended to every "clean the contact points" step
  const PAPER = '\nThen slide a clean slip of paper between the contact points, close them lightly on it, and pull it out.\nAny dirt on the paper came off the tool.\nA clean slip is fine too: checking is the proper procedure every time, whether or not anything comes off.';
  // the height gage has no jaws to close: the paper goes under the scriber, which is lowered gently onto it against the plate
  const PAPER_HEIGHT = '\nThen slide a clean slip of paper under the scriber, lower the scriber gently onto it against the plate, and pull the paper out.\nAny dirt on the paper came off the tool.\nA clean slip is fine too: checking is the proper procedure every time, whether or not anything comes off.';
  const paperText = tool => tool === 'height' ? PAPER_HEIGHT : PAPER;
  // a small picture in the card: two contact faces, a slip of paper sliding in between, the dirt moving onto it, and the paper taken out with the dirt on it
  const SPECKS = [[22, 10, 2.4], [34, 18, 1.8], [47, 8, 2.1], [58, 20, 1.6], [70, 12, 2.6], [29, 24, 1.5], [52, 23, 2]];
  function paper(card, on, tool, part){
    let box = card.querySelector('.gd-paper');
    if (!on){ if (box) box.hidden = true; return; }
    const kind = tool === 'height' && part ? 'part' : 'gage';
    if (box && box.dataset.kind !== kind){ box.remove(); box = null; }   // (the part step draws the scriber over the part, not over the plate)
    if (!box){
      box = document.createElement('div'); box.className = 'gd-paper'; box.setAttribute('aria-hidden', 'true'); box.dataset.kind = kind;
      // the dirt sits on the faces; once it has come off, each speck lies on the outside of the paper, on the side it came from (never inside it).
      // The paper rests at x = 70 when the faces close on it, so a speck is just under the spot on the face it came from.
      const dirt = SPECKS.map(([x, y, r], k) => `<circle cx="${60 + x*2}" cy="${k % 2 ? 62 : 34}" r="${r}"/>`).join('');
      const onpaper = SPECKS.map(([x, y, r], k) => `<circle cx="${60 + x*2 - 70}" cy="${k % 2 ? 57 + r*0.5 : 39 - r*0.5}" r="${r*0.9}"/>`).join('');
      // (the height gage: the scriber's blade, its slanted nose on the left and its flat underside over the paper, above the wide surface plate)
      const faces = kind === 'part'
        ? '<path class="pf" d="M8 32 L40 8 Q44 4 50 4 H252 V32 Z"/><rect class="pf" x="8" y="86" width="324" height="26" rx="6"/><rect class="pf" x="50" y="64" width="210" height="22" rx="3"/><text class="pl" x="150" y="23" text-anchor="middle">Scriber</text><text class="pl" x="155" y="79" text-anchor="middle">Top of the part</text><text class="pl" x="170" y="104" text-anchor="middle">Surface plate</text>'
        : tool === 'height'
        ? '<path class="pf" d="M8 32 L40 8 Q44 4 50 4 H252 V32 Z"/><rect class="pf" x="8" y="64" width="324" height="28" rx="6"/><text class="pl" x="150" y="23" text-anchor="middle">Scriber</text><text class="pl" x="170" y="83" text-anchor="middle">Surface plate</text>'
        : '<rect class="pf" x="8" y="4" width="244" height="28" rx="6"/><rect class="pf" x="8" y="64" width="244" height="28" rx="6"/>';
      box.innerHTML = `<svg viewBox="0 0 340 ${kind === 'part' ? 116 : 96}">${faces}
        <g class="pd">${dirt}</g><g class="pp"><rect x="0" y="39" width="150" height="18" rx="2"/><g class="ps">${onpaper}</g></g></svg>
        <span>${kind === 'part' ? 'The dirt comes off the scriber and the top of the part and onto the paper.' : tool === 'height' ? 'The dirt comes off the scriber and plate and onto the paper.' : 'The dirt comes off the tool and onto the paper.'}</span>`;
      const anchor = card.querySelector('.gd-keys') || card.querySelector('.gd-seg') || card.querySelector('.gd-foot');
      anchor.parentNode.insertBefore(box, anchor);
    }
    box.hidden = false;
  }
  css.textContent += `
.gd-paper{margin-top:11px;padding:9px 10px 8px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid var(--line,#26292e)}
.gd-paper[hidden]{display:none}
.gd-paper svg{display:block;width:100%;height:auto;overflow:hidden}
.gd-paper .pf{fill:#3a4048;stroke:#59616b;stroke-width:1.2}
.gd-paper .pl{fill:#aab2bd;font-size:11px;font-weight:600;letter-spacing:.04em}
.gd-paper .pd circle{fill:#8c7a5a;animation:gd-dirt 7s ease-in-out infinite}
.gd-paper .pp{animation:gd-slip 7s cubic-bezier(.45,.05,.3,1) infinite}
.gd-paper .pp>rect{fill:#f4f1e8;stroke:#cfc9b8;stroke-width:1;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))}
.gd-paper .ps circle{fill:#7a6848;animation:gd-spk 7s ease-in-out infinite}
.gd-paper span{display:block;margin-top:6px;font-size:11.5px;color:var(--muted,#9aa0a8);text-align:center}
@keyframes gd-slip{0%{transform:translateX(262px)}16%{transform:translateX(70px)}38%{transform:translateX(70px)}56%{transform:translateX(262px)}92%{transform:translateX(262px)}100%{transform:translateX(262px)}}
@keyframes gd-dirt{0%,16%{opacity:1}34%,92%{opacity:.12}100%{opacity:1}}
@keyframes gd-spk{0%,18%{opacity:0}36%,92%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){.gd-paper .pd circle,.gd-paper .pp,.gd-paper .ps circle{animation:none}.gd-paper .pp{transform:translateX(262px)}.gd-paper .pd circle{opacity:.12}.gd-paper .ps circle{opacity:1}}`;
  // the badge: a short fun name for the instruction in hand
  const FUN = {"A depth from Y":"Deep dive","A lever drags one way only":"One-way street","A light touch":"Feather touch","Add them up":"Math time","Angles: turn the screen":"Twist the view","Bring the scriber down by hand":"Easy landing","Check along the shaft":"End to end","Check its range":"Size check","Check the taper":"Taper hunt","Clean the part too":"Wipe it down","Close it on the part by hand":"Gentle squeeze","Compare with the plunger":"Face-off","Count the 25-thou lines":"Little lines","Count the hundred-thou lines":"Big lines","Count the lines you can see":"Line count","Count the millimeter lines":"Tick tally","Count the sleeve lines":"Sleeve tally","Drag across the surface":"Sweep it","Every comparator is different":"No two alike","Fair warning: it’s finicky":"Heads up","Find a circle from 3 points":"Three-dot magic","Find the centimeter mark":"Spot the cm","Find the first number you can see":"First clue","Find the inch mark":"Spot the inch","Find the line that lines up":"Perfect match","Find the main-scale line":"Main clue","Find the vernier line":"Line detective","First, clean and check zero":"Spotless first","Focus with Y":"Sharpen up","How flat is it":"Flatness verdict","How to hold it":"Get a grip","Inches or millimeters?":"Pick your units","Into the setting ring":"Ring time","Judged by eye, not by touch":"Eagle eye","The indicator and its stand":"Say hello","Keep it square":"Stay square","Look around":"Take a tour","Mark and measure between points":"Connect the dots","Meet the fine-feed clamp":"New friend","Meet the fine-feed nut":"Tiny steps","Meet the slider clamp":"Hold tight","Meet the tri mic":"Say hello","Move to the angled edge":"Off to the slope","Moving the slider":"Slide time","Now a spinning shaft":"Round we go","Now the part’s bore":"The real thing","Now try one yourself":"Solo run","Perfect isn’t the goal":"Breathe easy","Pick a lens":"Zoom pick","Pick a part":"Pick your part","Pick the graduation":"Choose your marks","Pick the head":"Right-size it","Preload and zero on the shaft":"Settle in","Preload and zero the lever":"Settle in","Read it":"Crunch time","Read the angle":"Angle reveal","Read the centimeter number":"Big number","Read the dial":"Dial detective","Read the hundred-thou digit":"Digit hunt","Read the inch number":"Whole inches","Read the runout":"Wobble report","Read the sleeve number":"Sleeve secret","Read the thimble":"Thimble talk","Run the rod down by hand":"Easy does it","Runout mode":"Paint the swing","Set it to the ring":"Dial it in","Snug in the bore":"Click it snug","Spin it":"Give it a whirl","Surface light":"Lights on top","Tap it: does it come back?":"Tap test","The lever (test) type":"Meet the lever","Touch the edge":"Find the edge","Travel to the other edge":"Road trip","Turn the bezel to zero":"Zero hero","What the screen shows":"Shadow show","You can measure bores now":"Victory lap","You can measure with it now":"Victory lap","You can use an indicator now":"Victory lap","Zero again on the contact":"Zero encore","Zero all the way round":"Full-circle check","Zero it before it touches":"Zero hero","Zero on the beam":"Zero hero","Zero on the dial":"Zero hero","Zero on the flat view":"Zero close-up","Zero on the hundred-thou lines":"Line them up","Zero on the reference edge":"Set the baseline","Zero on the sleeve":"Sleeve zero","Zero on the thimble":"Thimble zero","Zero on the vernier":"Vernier zero","Zero the reading here":"Zero hero"};
  function funName(s){ const t = (s && s.title) || ''; if (FUN[t]) return FUN[t]; if (/^Let’s measure/.test(t)) return 'Here we go'; return /zero/i.test(t) ? 'Zero hero' : /read|count|find/i.test(t) ? 'Detective time' : /clean|wipe/i.test(t) ? 'Spotless first' : s && (s.waitFor || s.waitClick || s.drag) ? 'Your move' : 'Good to know'; }

  /* ---- point at the exact thing: a pulsing ring round the control a step asks for, and a bouncing tag saying what to do to it ---- */
  let cur = null, raf = 0;
  function follow(root, card, step){ if (cur && cur.ring){ cur.ring.remove(); cur.tag.remove(); } cur = { root, card, step, el: null }; if (!raf) raf = requestAnimationFrame(frame); }
  const shown = e => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const clean = x => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const CTL = 'button,select,input,summary,[role="button"]';
  const pressed = e => e.classList.contains('on') || e.getAttribute('aria-pressed') === 'true';
  function wanted(){
    const s = cur.step, card = cur.card, doEl = card.querySelector('.gd-do');
    if (!s || s.drag || !(s.point || s.waitFor || s.waitClick) || (doEl && /^Nice/.test(doEl.textContent.trim()))) return null;
    if (s.point){ let q = null; try { q = typeof s.point === 'function' ? s.point(s) : s.point; } catch (e) {} const e = q && document.querySelector(q); return shown(e) ? e : null; }
    const scopes = [s.target].concat(s.also || []).filter(Boolean).map(q => String(q).split(',').map(x => document.querySelector(x.trim())).find(shown)).filter(Boolean);
    const list = scopes.flatMap(e => (e.matches(CTL) ? [e] : []).concat([...e.querySelectorAll(CTL + ',label')])).filter(e => shown(e) && !e.disabled);
    for (const b of card.querySelectorAll('p b')){
      const w = clean(b.textContent); if (!w) continue;
      const hit = list.find(e => e.tagName !== 'LABEL' && !pressed(e) && (clean(e.textContent) === w || (w.length > 2 && clean(e.textContent).startsWith(w))));
      if (hit) return hit;
      const lab = w.length > 0 && list.find(e => e.tagName === 'LABEL' && e.querySelector('input,select') && (clean(e.textContent) === w || clean(e.textContent).startsWith(w + ' ') || (w.length > 3 && clean(e.textContent).startsWith(w))));
      if (lab) return lab.querySelector('input,select');
    }
    const own = scopes.find(e => e.matches(CTL) && !pressed(e)); if (own) return own;
    return list.find(e => e.type === 'range') || list.find(e => e.tagName === 'SELECT') || null;
  }
  function words(e){
    if (e.type === 'range') return 'DRAG THIS SLIDER';
    if (e.tagName === 'SELECT' || e.classList.contains('dd-btn')) return 'PICK FROM THIS LIST';
    if (e.type === 'checkbox') return 'TICK THIS BOX';
    if (e.tagName === 'CANVAS') return 'PRESS AND DRAG HERE';
    const t = (e.textContent || '').replace(/\s+/g, ' ').trim(); return t && t.length <= 22 ? 'PRESS “' + t + '”' : 'PRESS THIS';
  }
  function frame(){
    raf = 0;
    if (!cur || !cur.root.isConnected){ cur = null; return; }
    raf = requestAnimationFrame(frame);
    const e = wanted();
    if (!cur.ring){ cur.ring = document.createElement('div'); cur.ring.className = 'gd-pt'; cur.tag = document.createElement('div'); cur.tag.className = 'gd-chip'; cur.tag.innerHTML = '<i></i><span></span>'; cur.root.append(cur.ring, cur.tag); }
    cur.ring.hidden = cur.tag.hidden = !e;
    if (!e) return;
    if (e !== cur.el){ cur.el = e; const a = e.closest('aside'); if (a){ if (window.__expandFor) window.__expandFor(e); e.scrollIntoView({ block: 'center', behavior: 'auto' }); } }
    const ve = (e.closest('.dd') && e.closest('.dd').querySelector('.dd-btn')) || e;   // (a custom dropdown hides its real select in a tiny box: frame the visible button)
    const r = ve.getBoundingClientRect(), W = innerWidth, H = innerHeight;
    const px = v => Math.round(v) + 'px';
    Object.assign(cur.ring.style, { left: px(r.left - 5), top: px(r.top - 5), width: px(r.width + 10), height: px(r.height + 10) });
    const say = words(e), span = cur.tag.querySelector('span'); if (span.textContent !== say) span.textContent = say;
    const c = cur.card.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2;
    const pick = small => {
    cur.tag.classList.toggle('sm', small);
    const tw = cur.tag.offsetWidth, th = cur.tag.offsetHeight;
    const spots = [];
    (small ? [6, 14, 34] : [12, 34]).forEach(g => [0, -1, 1].forEach(k => { const pen = (g === 34 ? 3 : g === 14 ? 1 : 0) + (k !== 0 ? 3 : 0); spots.push(['right', r.right + g, my - th / 2 + k * th, pen], ['left', r.left - tw - g, my - th / 2 + k * th, pen], ['below', mx - tw / 2 + k * tw * .6, r.bottom + g, pen], ['above', mx - tw / 2 + k * tw * .6, r.top - th - g, pen]); }));   // (pen: a spot straight across from the target and close to it is preferred; an off-center or far one is only used when something is in the way)
    if (small && r.width > 140) spots.push(['inside', r.right - tw - 8, my - th / 2, 1]);   // (a crowded panel: the arrow alone sits on the right end of the wide control it points at, over its chevron only)
    spots.sort((a, b) => 0);
    const spots2 = spots
      .map(([side, x, y, pen]) => ({ side, x: side === 'below' || side === 'above' ? Math.max(6, Math.min(W - tw - 6, x)) : x, y, pen: pen || 0 }));
    const free = q => q.x >= 4 && q.y >= 4 && q.x + tw <= W - 4 && q.y + th <= H - 4 && !(q.x < c.right && c.left < q.x + tw && q.y < c.bottom && c.top < q.y + th);
    // the label should not sit on another control or its words either (the neighbor of the one it points at)
    const clash = p => [[p.x + 4, p.y + 4], [p.x + tw - 4, p.y + 4], [p.x + 4, p.y + th - 4], [p.x + tw - 4, p.y + th - 4], [p.x + tw / 2, p.y + th / 2]].reduce((sc, [x, y]) => { if (x < 0 || y < 0 || x >= W || y >= H) return sc; const n = document.elementsFromPoint(x, y).find(m => !m.closest('.gd')); if (!n || n === e || e.contains(n) || ve.contains(n)) return sc; if (n.closest('button,input,select,a,label,.dd,[role=button]')) return sc + 10; return sc + (Array.prototype.some.call(n.childNodes, t => t.nodeType === 3 && t.textContent.trim().length > 0) ? 1 : 0); }, 0);
    let q = null, bestSc = 1e9, best = 0; spots2.forEach(p => { if (!free(p)) return; const cl = clash(p), sc = cl * 10 + p.pen; if (sc < bestSc){ bestSc = sc; best = cl; q = p; } }); q = q || spots2[3];
    return { q, best }; };
    let pk = pick(false); if (pk.best > 0){ const p2 = pick(true); if (p2.best <= pk.best) pk = p2; else pk = pick(false); }
    const q = pk.q;
    cur.tag.dataset.side = q.side; cur.tag.style.left = px(q.x); cur.tag.style.top = px(Math.max(4, q.y));
    cur.tag.querySelector('i').textContent = q.side === 'right' || q.side === 'inside' ? '◀' : q.side === 'left' ? '▶' : q.side === 'below' ? '▲' : '▼';
  }
  const ptCss = document.createElement('style');
  ptCss.textContent = '.gd-pt{position:fixed;z-index:3;pointer-events:none;border:2px solid #ffd23f;border-radius:10px;box-shadow:0 0 0 3px rgba(255,210,63,.22),0 0 18px 4px rgba(255,210,63,.4);animation:gdPt .9s ease-in-out infinite}.gd-pt[hidden],.gd-chip[hidden]{display:none}' +
    '.gd-chip{position:fixed;z-index:4;pointer-events:none;display:flex;align-items:center;gap:8px;padding:6px 14px 6px 7px;border-radius:12px;background:linear-gradient(180deg,#1b1f29,#12141b);border:1px solid #ffd23f;color:#ffe9a6;font:700 12px/1.1 Inter,sans-serif;letter-spacing:.09em;text-transform:uppercase;white-space:nowrap;box-shadow:0 10px 26px rgba(0,0,0,.6),0 0 16px rgba(255,210,63,.28)}.gd-chip i{font-style:normal;font-size:10px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#ffd23f;color:#14100a}' +
    '.gd-chip.sm span{display:none}.gd-chip.sm{padding:3px}.gd-chip.sm i{width:20px;height:20px}.gd-chip[data-side="right"]{animation:gdL .7s ease-in-out infinite}.gd-chip[data-side="left"]{flex-direction:row-reverse;animation:gdR .7s ease-in-out infinite}.gd-chip[data-side="below"]{animation:gdU .7s ease-in-out infinite}.gd-chip[data-side="above"]{animation:gdD .7s ease-in-out infinite}' +
    '@keyframes gdPt{50%{box-shadow:0 0 0 9px rgba(255,210,63,.12),0 0 30px 12px rgba(255,210,63,.35)}}@keyframes gdL{50%{transform:translateX(7px)}}@keyframes gdR{50%{transform:translateX(-7px)}}@keyframes gdU{50%{transform:translateY(7px)}}@keyframes gdD{50%{transform:translateY(-7px)}}' +
    '@media (prefers-reduced-motion:reduce){.gd-pt,.gd-chip{animation:none!important}}' +
    /* 2026-12-07 (user: the pointers look comic): no bouncing gold pill and no pulsing gold glow, the same calm ring as the lit window: a thin accent ring round the control the step is about (the card already says what to press) */
    '.gd-noptr .gd-pt,.gd-noptr .gd-chip{display:none!important}.gd-chip{display:none!important}.gd-pt{border:2px solid var(--accent,#5b93ea);border-radius:10px;box-shadow:0 0 0 2px rgba(0,0,0,.35);animation:none!important}';
  document.head.appendChild(ptCss);

  // where the gold ring is just now (the control the step asks you to use), so a card can keep off it
  const pointRect = () => { if (!cur || !cur.el || !cur.ring || cur.ring.hidden || !cur.el.isConnected) return null; const r = ((cur.el.closest('.dd') && cur.el.closest('.dd').querySelector('.dd-btn')) || cur.el).getBoundingClientRect(); return r.width ? { x: r.left - 8, y: r.top - 8, w: r.width + 16, h: r.height + 16 } : null; };
  window.__gdRich = { pointEl: () => (cur && cur.el && cur.ring && !cur.ring.hidden && cur.el.isConnected ? cur.el : null), pointRect, funName, lines, paint, shortcuts, paper, PAPER, paperText, phaseOf, PHASES, cap };
})();
