// the tools: each one's page is a text/html block in index.html (id "tool-<page>");
// the vernier caliper is the caliper page opened as the vernier
const APPS = [
  { id: 'caliper', ic: '<defs><mask id="icm-cal" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="44"><rect x="-4" y="-4" width="72" height="44" fill="#fff"/><g class="cal-sl"><rect x="19.5" y="17" width="21.5" height="11.5" fill="#000"/></g></mask></defs><g mask="url(#icm-cal)"><path d="M4 22.5H61V27.5H4Z"/><path stroke-width="1" d="M44.0 22.5v3.5M46.0 22.5v2M48.0 22.5v3.5M50.0 22.5v2M52.0 22.5v3.5M54.0 22.5v2M56.0 22.5v3.5M58.0 22.5v2"/></g><path fill="currentColor" fill-opacity=".14" d="M4 27.5V35h4.2l1.8-7.5M4 22.5V12h2l2.4 10.5"/><path d="M4 27.5V35h4.2l1.8-7.5M4 22.5V12h2l2.4 10.5"/><path fill="currentColor" stroke="none" d="M4 31.5V35h4.2l.9-3.5z"/><g class="cal-sl"><path fill="currentColor" fill-opacity=".14" stroke="none" d="M23.96 19H22a2 2 0 0 0-2 2v4.5a2 2 0 0 0 2 2h1.96A7.38 7.38 0 0 1 24.75 19zM36.04 19H38a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-1.96A7.38 7.38 0 0 0 36.04 19z"/><path d="M23.96 19H22a2 2 0 0 0-2 2v4.5a2 2 0 0 0 2 2h1.96M36.04 19H38a2 2 0 0 1 2 2v4.5a2 2 0 0 1-2 2h-1.96"/><path fill="currentColor" fill-opacity=".14" d="M20 27.5V35h-4.2l-1.3-7.5M20 22.5V12h-2l-2.4 10.5"/><path fill="currentColor" stroke="none" d="M20 31.5V35h-4.2l-.9-3.5z"/><g transform="translate(30 23.25) scale(.82) translate(-30 -10)"><circle cx="30" cy="10" r="9"/><circle stroke-width="1" cx="30" cy="10" r="7.1"/><path stroke-width="1" d="M30.00 3.20L30.00 2.20M33.40 4.11L33.90 3.25M35.89 6.60L36.75 6.10M36.80 10.00L37.80 10.00M35.89 13.40L36.75 13.90M33.40 15.89L33.90 16.75M30.00 16.80L30.00 17.80M26.60 15.89L26.10 16.75M24.11 13.40L23.25 13.90M23.20 10.00L22.20 10.00M24.11 6.60L23.25 6.10M26.60 4.11L26.10 3.25"/><g class="nd" style="transform-origin:30px 10px"><path d="M30 10l3.3 -3.5"/></g><circle cx="30" cy="10" r="1.1" fill="currentColor" stroke="none"/></g><circle cx="40.6" cy="23.5" r="2.8" fill="currentColor" fill-opacity=".14"/></g>', name: 'Dial caliper', page: 'caliper' },
  { id: 'vernier', ic: '<defs><mask id="icm-ver" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="44"><rect x="-4" y="-4" width="72" height="44" fill="#fff"/><g class="ver-sl"><rect x="18.5" y="14" width="25" height="13.5" fill="#000"/></g></mask></defs><g mask="url(#icm-ver)"><path d="M4 16H59V25.5H4Z"/><path stroke-width="1" d="M46.0 16v4M47.0 16v2.5M48.0 16v2.5M49.0 16v2.5M50.0 16v2.5M51.0 16v4M52.0 16v2.5M53.0 16v2.5M54.0 16v2.5M55.0 16v2.5M56.0 16v4M57.0 16v2.5"/></g><path d="M59 20.5h4.5"/><path fill="currentColor" fill-opacity=".14" d="M4 25.5V35h4.2l1.8-9.5M4 16V8.5l2.5-1.5H8l1.2 9"/><path d="M4 25.5V35h4.2l1.8-9.5M4 16V8.5l2.5-1.5H8l1.2 9"/><path fill="currentColor" stroke="none" d="M4 31.5V35h4.2l.9-3.5z"/><g class="ver-sl"><g transform="translate(4 0)"><rect fill="currentColor" fill-opacity=".14" x="15" y="11.5" width="24" height="16" rx="2"/><path fill="currentColor" fill-opacity=".14" d="M15 27.5V35h-4.2l-1.3-7.5M15 16V8.5h-2.5l-1.2 7.5"/><path fill="currentColor" stroke="none" d="M15 31.5V35h-4.2l-.9-3.5z"/><rect stroke-width="1" x="18" y="18.5" width="17" height="6" rx=".6"/><path stroke-width="1" d="M19.5 18.5v3.4M20.5 18.5v2.2M21.5 18.5v3.4M22.5 18.5v2.2M23.5 18.5v3.4M24.5 18.5v2.2M25.5 18.5v3.4M26.5 18.5v2.2M27.5 18.5v3.4M28.5 18.5v2.2M29.5 18.5v3.4M30.5 18.5v2.2M31.5 18.5v3.4M32.5 18.5v2.2M33.5 18.5v3.4"/><rect x="21" y="7.5" width="7" height="4" rx="1"/><path stroke-width="1" d="M23 9.5h3"/><circle cx="39" cy="19.5" r="3.4"/><path stroke-width="1" d="M37.3 19.5h3.4M39 17.8v3.4"/></g></g>', name: 'Vernier caliper', page: 'caliper', inst: 'vern' },
  { id: 'pindepth', ic: '<rect x="10" y="26" width="44" height="11" rx="1.5"/><path d="M27 26v7h10v-7"/><rect x="29.5" y="3" width="5" height="26" rx="1"/><path d="M42 3v23M39.5 7L42 3l2.5 4" stroke-width="1.4"/>', name: 'Pin depth', page: 'pindepth', badge: 'New' },
  { id: 'micrometer', ic: '<defs><clipPath id="icm-sp"><rect x="-4" y="0" width="32" height="36"/></clipPath><clipPath id="icm-tk"><rect x="44" y="4" width="12" height="14" rx="1.5"/></clipPath><mask id="icm-mic" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="44"><rect x="-4" y="-4" width="72" height="44" fill="#fff"/><g class="mic-th"><rect x="43.5" y="3.5" width="13" height="15" fill="#000"/></g></mask></defs><path fill="currentColor" fill-opacity=".14" d="M4 6H10V23A5 5 0 0 0 15 28H23A5 5 0 0 0 28 23V6H34V24A10 10 0 0 1 24 34H14A10 10 0 0 1 4 24Z"/><path d="M4 6H10V23A5 5 0 0 0 15 28H23A5 5 0 0 0 28 23V6H34V24A10 10 0 0 1 24 34H14A10 10 0 0 1 4 24Z"/><rect x="10" y="8.5" width="4.5" height="4.5"/><g clip-path="url(#icm-sp)"><g class="mic-th"><rect x="19.5" y="9.5" width="22" height="3"/></g></g><g mask="url(#icm-mic)"><rect fill="currentColor" fill-opacity=".14" x="34" y="7" width="12" height="8" rx=".8"/><path stroke-width="1" d="M34 11h12M37 7v2M40 7v2M43 7v2"/></g><g class="mic-th"><rect fill="currentColor" fill-opacity=".14" x="44" y="4" width="12" height="14" rx="1.5"/><path stroke-width="1" d="M47 4v14M50 4v14M53 4v14"/><g clip-path="url(#icm-tk)"><g class="mic-tk"><path stroke-width="1" d="M44 3.5h2M44 6h2M44 8.5h2M44 11h2M44 13.5h2M44 16h2M44 18.5h2M54 3.5h2M54 6h2M54 8.5h2M54 11h2M54 13.5h2M54 16h2M54 18.5h2"/></g></g><rect x="56" y="6.5" width="6" height="9" rx="2.2"/><path stroke-width="1" d="M58 6.5v9M60 6.5v9"/></g>', name: 'Outside micrometer', page: 'micrometer' },
  { id: 'depth', ic: '<path fill="currentColor" fill-opacity=".14" d="M5 30V26.5H17Q26 26 26 17H38Q38 26 47 26.5H59V30Z"/><path d="M5 30V26.5H17Q26 26 26 17H38Q38 26 47 26.5H59V30Z"/><rect x="28.5" y="1" width="7" height="4.5" rx="1.8"/><rect fill="currentColor" fill-opacity=".14" x="25" y="5.5" width="14" height="7" rx="1.2"/><defs><clipPath id="icm-dep"><rect x="25" y="5.5" width="14" height="7" rx="1.2"/></clipPath></defs><g clip-path="url(#icm-dep)"><g class="dep-kn"><path stroke-width="1" d="M22 5.5v7M25 5.5v7M28 5.5v7M31 5.5v7M34 5.5v7M37 5.5v7M40 5.5v7"/></g></g><rect x="27" y="12.5" width="10" height="5"/><path stroke-width="1" d="M30 12.5v5M34 12.5v5"/><g class="dep-rod"><rect x="31" y="30" width="2" height="5.5"/></g>', name: 'Depth micrometer', page: 'depth' },
  { id: 'height', ic: '<rect fill="currentColor" fill-opacity=".14" x="4" y="31" width="58" height="4.5" rx="1"/><rect x="4" y="31" width="58" height="4.5" rx="1"/><defs><mask id="icm-hg" maskUnits="userSpaceOnUse" x="-4" y="-4" width="72" height="44"><rect x="-4" y="-4" width="72" height="44" fill="#fff"/><g class="hg-sl"><rect x="43.5" y="9" width="11" height="15" fill="#000"/></g></mask></defs><g mask="url(#icm-hg)"><rect x="45" y="1" width="8" height="30"/><path stroke-width="1" d="M45 4h3M45 7h2M45 10h3M45 13h2M45 16h3M45 19h2M45 22h3M45 25h2M45 28h3"/></g><g class="hg-sl"><rect fill="currentColor" fill-opacity=".14" x="41" y="10" width="16" height="13" rx="1.8"/><path stroke-width="1" d="M44 14h10M44 19h10"/><circle cx="58.5" cy="13.5" r="2.3"/><circle cx="58.5" cy="19.5" r="2.3"/><rect x="48" y="6" width="4" height="4" rx="1"/><path fill="currentColor" fill-opacity=".14" d="M41 14H31V21H11V24H34V18H41"/><path d="M41 14H31V21H11V24H34V18H41"/><path fill="currentColor" stroke="none" d="M11 21H14V24H11z"/></g>', name: 'Height gage', page: 'height' },
  { id: 'telescopic', ic: '<g transform="translate(10 0)"><rect class="tel-l" fill="currentColor" stroke="none" x="1" y="25.2" width="14" height="6" rx="3"/><rect class="tel-r" fill="currentColor" stroke="none" x="29" y="25.2" width="14" height="6" rx="3"/><rect fill="currentColor" fill-opacity=".14" x="13" y="25" width="18" height="6.5" rx="1.4"/><rect x="13" y="25" width="18" height="6.5" rx="1.4"/><rect fill="currentColor" fill-opacity=".14" x="17.5" y="1" width="9" height="5.5" rx="1.5"/><path stroke-width="1" d="M20.5 1v5.5M23.5 1v5.5"/><rect fill="currentColor" fill-opacity=".14" x="18.5" y="6.5" width="7" height="14" rx="1"/><path stroke-width="1" d="M18.5 9.5h7M18.5 12.5h7M18.5 15.5h7"/><rect fill="currentColor" fill-opacity=".14" x="20.2" y="20.5" width="3.6" height="4.5"/><rect x="20.2" y="20.5" width="3.6" height="4.5"/></g>', name: 'Telescopic gauge', page: 'telescopic' },
  { id: 'comparator', ic: '<circle cx="32" cy="14" r="11"/><path d="M32 3v22M21 14h22"/><path d="M12 33h40M18 33v-4M46 33v-4"/><circle class="cmp-dot" cx="32" cy="14" r="2.2" fill="currentColor" stroke="none"/>', name: 'Optical comparator', page: 'comparator', badge: 'Alpha' },
  { id: 'bore', ic: '<rect x="5" y="24" width="13" height="10" rx="1.5"/><rect x="46" y="24" width="13" height="10" rx="1.5"/><path stroke-width="1" d="M8 33l4-4M12.5 33l4-4M49 33l4-4M53.5 33l4-4"/><g class="bor-m"><rect x="29.5" y="1.2" width="5" height="3.6" rx="1"/><rect fill="currentColor" fill-opacity=".14" x="27" y="4.8" width="10" height="11" rx="1.4"/><rect x="27" y="4.8" width="10" height="11" rx="1.4"/><path stroke-width="1" d="M29.5 8h3M29.5 10.5h3M29.5 13h3"/><rect fill="currentColor" fill-opacity=".14" x="25.5" y="15.6" width="13" height="7" rx="1.8"/><rect x="25.5" y="15.6" width="13" height="7" rx="1.8"/><path stroke-width="1" d="M29 17v4M32 17v4M35 17v4"/><rect x="28.5" y="22.6" width="7" height="5" rx="1"/><g class="bor-l"><path d="M31 25h-7"/><rect fill="currentColor" stroke="none" x="21.4" y="23" width="2.6" height="4" rx=".9"/></g><g class="bor-r"><path d="M33 25h7"/><rect fill="currentColor" stroke="none" x="40" y="23" width="2.6" height="4" rx=".9"/></g></g>', name: 'Tri Mic', page: 'bore', badge: 'Alpha' },
  { id: 'indicator', ic: '<circle cx="32" cy="14" r="11"/><path class="ind-nd" d="M32 14l5-7"/><path d="M32 3v3M21 14h3M43 14h-3"/><g class="ind-pl"><path d="M32 25v7"/><circle cx="32" cy="34" r="1.8" fill="currentColor" stroke="none"/></g>', name: 'Dial indicator', page: 'indicator', badge: 'Alpha' },
  // two more that are on the way: always shown as "Coming soon" (greyed, they do not open)
  { id: 'squareblock', ic: '<path d="M5 34.5h54"/><path fill="currentColor" fill-opacity=".14" d="M9 34.5V19h11v15.5zM44 34.5V19h11v15.5z"/><path d="M9 34.5V19h11v15.5M44 34.5V19h11v15.5"/><rect fill="currentColor" fill-opacity=".3" x="20" y="14" width="24" height="15"/><rect x="20" y="14" width="24" height="15"/><path stroke-width="1" d="M24 29v5.5M40 29v5.5"/><g class="sqb-c"><path d="M20 1v4.5"/><rect fill="currentColor" fill-opacity=".14" x="12" y="5.5" width="16" height="6" rx="1"/><rect x="12" y="5.5" width="16" height="6" rx="1"/><path d="M14.500 11.500v2M20 11.500v2M25.500 11.500v2"/></g>', name: 'Square a Block', page: 'squareblock', badge: 'Alpha' },
  { id: 'drawer', ic: '<rect x="6" y="16" width="52" height="17" rx="2"/><path d="M24 24h16"/><g class="drw-t"><path d="M12 8l9 8M24 6l3 10"/><path d="M44 8l-5 8"/></g>', name: 'Tool drawer', page: 'drawer', badge: 'Alpha' },
];
// On the public site (github.io) the unfinished tools are shown as "Coming soon" (the Comparator, Tri Mic and Dial Indicator open, with an Alpha badge): a greyed tab that does not open. Flowpath, a local copy and the tests keep them
// (add ?soon=1 to see the public look anywhere, ?soon=0 to switch it off).
(function(){ const q = location.search, on = /[?&]soon=0/.test(q) ? false : /[?&]soon=1/.test(q) || /github.io$/.test(location.hostname);
  if (on) ['drawer'].forEach(id => { const a = APPS.find(x => x.id === id); if (a){ a.soon = true; a.badge = 'Coming soon'; } }); })();
if (!/[?&]soon=0/.test(location.search)) ['drawer'].forEach(id => { const a = APPS.find(x => x.id === id); if (a){ a.soon = true; a.badge = 'Coming soon'; } });
if (!/[?&]soon=0/.test(location.search)) ['drawer'].forEach(id => { const a = APPS.find(x => x.id === id); if (a) a.hide = true; });
const firstOpen = () => APPS.find(x => !x.soon) || APPS[0];
// links inside a tool that open another tool switch tabs instead
const LINKS = { 'depth-micrometer.html': 'depth', 'depth-micrometer-trainer.html': 'depth', 'height-gage.html': 'height', 'micrometer.html': 'micrometer', 'dial-caliper-trainer.html': 'caliper' };
// a tool's page as text, ready for its frame (relative css/ and js/ paths resolve against this page)
// every file a tool's page needs: its scripts, styles and fonts (and, for the pages built on three.js modules, those modules), so the
// loading screen can say how many of them have arrived ("12 / 31 assets")
const FROM_DISK = location.protocol === 'file:';
const CDN3 = 'https://cdn.jsdelivr.net/npm/three@0.170.0/';
// A page opened straight from disk (file://) has no origin, so the browser refuses the local ES modules and fonts that a hosted page loads
// without trouble. From disk they come from the CDN instead, as they always did.
function forDisk(html){
  return html
    .replace('./vendor/three/three.module.min.js?v=4a9d924f', CDN3 + 'build/three.module.js')
    .replace('./vendor/three/addons/', CDN3 + 'examples/jsm/')
    .replace(/<link rel="preload" href="fonts\/inter[^>]*>\s*<style>@font-face[\s\S]*?<\/style>/, '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">');
}
function assetsOf(html){
  const out = [], add = u => { if (u && !/^(data:|#|javascript:)/.test(u) && out.indexOf(u) < 0) out.push(u); };
  html.replace(/<script\b[^>]*\ssrc="([^"]+)"/g, (m, u) => { add(u); return m; });
  html.replace(/<link\b[^>]*>/g, tag => { if (/rel="(stylesheet|preload|modulepreload)"/.test(tag)){ const h = /\shref="([^"]+)"/.exec(tag); if (h) add(h[1]); } return tag; });
  if (/type="importmap"/.test(html)) (FROM_DISK ? [CDN3 + 'build/three.module.js', CDN3 + 'examples/jsm/controls/OrbitControls.js', CDN3 + 'examples/jsm/environments/RoomEnvironment.js', CDN3 + 'examples/jsm/utils/BufferGeometryUtils.js']
    : ['vendor/three/three.module.min.js?v=4a9d924f', 'vendor/three/addons/controls/OrbitControls.js', 'vendor/three/addons/environments/RoomEnvironment.js', 'vendor/three/addons/utils/BufferGeometryUtils.js']).forEach(add);
  return out;
}
function pageFor(a){
  let html = document.getElementById('tool-' + a.page).textContent.replace(/<\\\/script>/g, '</script>');
  if (FROM_DISK) html = forDisk(html);
  html = html.replace('<head>', '<head><script>window.__ASSETS=' + JSON.stringify(assetsOf(html)) + '</' + 'script>');
  if (a.inst) html = html.replace('<head>', '<head><script>window.__INST=' + JSON.stringify(a.inst) + '</' + 'script>');
  return html;
}
// no right-click menu, and no view-source or developer-tools shortcuts (Ctrl+U, Ctrl+Shift+I/J/C, F12,
// and the Mac Cmd+Option versions), on this page and inside every tool's frame
function lockDown(w){
  if (!w || w.__lockedDown) return;
  w.__lockedDown = true;
  // when the person last touched anything (here or in a tool's frame): background loading waits for a quiet moment so it never lands mid-drag
  ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart', 'touchmove'].forEach(t => w.addEventListener(t, () => { window.__lastIn = performance.now(); }, { capture: true, passive: true }));
  w.addEventListener('contextmenu', e => e.preventDefault(), true);
  // the backtick key opens the dev panel (js/devmode.js), also while a tool's frame has the keyboard (the page itself hears it directly)
  if (w !== window) w.addEventListener('keydown', e => {
    if (e.key !== '`' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || (t.tagName === 'INPUT' && /^(text|number|search|email|password|tel|url)$/.test(t.type || 'text')))) return;
    e.preventDefault(); if (window.__devToggle) window.__devToggle(); else if (window.__devLoad) window.__devLoad(function(){ if (window.__devToggle) window.__devToggle(); });
  }, true);
  w.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
    if (k === 'f12' || (mod && k === 'u') || (mod && (e.shiftKey || e.altKey) && ['i', 'j', 'c', 'u'].includes(k))){
      e.preventDefault(); e.stopPropagation();
    }
  }, true);
}
lockDown(window);
(function(){
  const tabs = document.getElementById('tabs'), stage = document.getElementById('stage');
  const frames = {};
  // the glowing line under the open tab, which slides to whichever tab opens
  const ink = document.createElement('span'); ink.className = 'tab-ink'; ink.setAttribute('aria-hidden', 'true');
  // it slides when you switch tabs, and simply appears in place on load and on resize
  const placeInk = (instant) => {
    const t = tabs.querySelector('.tab[aria-selected="true"]'); if (!t) return;
    if (instant === true || !ink.dataset.placed) ink.style.transition = 'none';
    ink.style.height = t.offsetHeight - 22 + 'px';
    ink.style.transform = 'translate(' + (t.offsetLeft - 5) + 'px,' + (t.offsetTop + 11) + 'px)';
    const bar = tabs.parentElement, top = t.offsetTop - 8, end = t.offsetTop + t.offsetHeight + 8;   // (the open tool is kept in sight in the column)
    if (top < bar.scrollTop) bar.scrollTop = top; else if (end > bar.scrollTop + bar.clientHeight) bar.scrollTop = end - bar.clientHeight;
    ink.style.opacity = '1';
    if (ink.style.transition){ void ink.offsetWidth; ink.style.transition = ''; }
    ink.dataset.placed = '1';
  };
  window.addEventListener('resize', () => placeInk(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placeInk(true));
  let current = null; const btns = {};
  APPS.forEach(a => {
    if (a.hide) return;
    const b = document.createElement('a');
    b.className = 'tab' + (a.soon ? ' soon' : ''); b.href = '#' + a.id; if (a.soon) b.setAttribute('aria-disabled', 'true'); b.setAttribute('role', 'tab'); b.id = 'tab-' + a.id;
    b.setAttribute('aria-label', a.name);
    if (a.badge){ const n = document.createElement('span'); n.className = 'tab-new'; n.textContent = a.badge; n.setAttribute('aria-hidden', 'true'); b.appendChild(n); }   // (a small label on the left of the name)
    if (a.ic){ const ic = document.createElement('span'); ic.className = 'tab-ic'; ic.setAttribute('aria-hidden', 'true'); const tall = [].includes(a.id); if (tall) ic.classList.add('tall'); ic.innerHTML = '<svg viewBox="' + (tall ? '0 0 64 62' : '0 0 64 36') + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + a.ic + '</svg>'; b.appendChild(ic); }   // (a small line drawing of the tool above its name)
    const tx = document.createElement('span'); tx.textContent = a.name; if (a.name.length > 12 && a.name.indexOf(' ') < 0) tx.style.fontSize = '.8em'; b.appendChild(tx); b.setAttribute('aria-selected', 'false'); b.setAttribute('aria-controls', 'app-' + a.id);
    b.addEventListener('click', e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); if (a.soon) return; show(a.id); });
    btns[a.id] = b;
  });
  // the tools are grouped by the kind of instrument; each group has a small heading (a tool not named here goes last)
  const CATS = [['Calipers', ['caliper', 'vernier', 'pindepth']], ['Micrometers', ['micrometer', 'depth', 'bore']], ['Gages', ['telescopic', 'height']], ['Mill setup', ['squareblock']], ['Inspection', ['indicator', 'comparator']], ['Hand tools', ['drawer']]];
  CATS.forEach(c => { const ids = c[1].filter(id => btns[id]); if (!ids.length) return; const h = document.createElement('div'); h.className = 'tab-cat'; h.setAttribute('role', 'presentation'); h.textContent = c[0]; tabs.appendChild(h); ids.forEach(id => { tabs.appendChild(btns[id]); delete btns[id]; }); });
  Object.keys(btns).forEach(id => tabs.appendChild(btns[id]));
  tabs.appendChild(ink);
  // a small button next to the site link folds the whole tool bar away (every tool's 3D view then has the width) and opens it again
  (function(){
    const strip = document.querySelector('.title-strip'); if (!strip) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'railBtn'; b.className = 'rail-btn';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" d=""/></svg>';
    const path = b.querySelector('path'), link = strip.querySelector('.site-link');
    const place = () => { const r = link && link.offsetParent ? link.getBoundingClientRect().right - strip.getBoundingClientRect().left : 0; b.style.left = (r ? r + 12 : 14) + 'px'; };
    const paint = off => { document.body.classList.toggle('rail-off', off); path.setAttribute('d', off ? 'M6 6l6 6-6 6M12 6l6 6-6 6' : 'M12 6l-6 6 6 6M18 6l-6 6 6 6'); b.setAttribute('aria-pressed', String(off)); b.setAttribute('aria-label', off ? 'Show the tool list' : 'Hide the tool list'); b.title = off ? 'Show the tool list' : 'Hide the tool list'; };
    b.addEventListener('click', () => { const off = !document.body.classList.contains('rail-off'); paint(off); try { localStorage.setItem('sts-rail-off', off ? '1' : '0'); } catch (e) {} setTimeout(() => window.dispatchEvent(new Event('resize')), 280); });
    strip.appendChild(b); place(); window.addEventListener('resize', place); if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    let was = false; try { const st = localStorage.getItem('sts-rail-off'); was = st === '1' || (st === null && window.innerWidth <= 340); } catch (e) {} paint(was);   // (a very narrow phone starts with the tool list folded so the tool gets the whole width; the arrow button brings it back and remembers the choice)
  })();
  // each app gets its own frame the first time it is opened, and keeps its state while it stays open
  // Only a few tools stay open at a time. Every open tool holds its own 3D view (about 15 MB in the page and 60 MB on the graphics card), and a browser
  // takes the oldest 3D view away once there are more than 16 of them: the first tools then came back as an empty white area. So the tool on show, the ones
  // used last and the neighbours in the list stay, and the one that was not looked at for the longest time is closed. It opens fresh the next time.
  const SMALL = !!((navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || Math.min(screen.width, screen.height) <= 600), KEEP = SMALL ? 3 : 6;
  const used = [];   // (the tools that were on show, the latest one last)
  const listed = () => [...tabs.querySelectorAll('.tab:not(.soon)')].map(t => t.id.slice(4));
  // the tools next to the one on show, in the order they are likely to be opened: the next one, the one before
  const beside = id => { const l = listed(), i = l.indexOf(id); return i < 0 ? [] : [l[i + 1], l[i - 1]].filter(Boolean); };
  // a page is taken down for good: its 3D views are given back at once instead of whenever the browser gets round to it
  function drop(f){
    try { (f.contentWindow.__gl3d || []).forEach(g => { const x = !g.isContextLost() && g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }); } catch (e) {}   // (the list is kept by the vendor files)
    f.remove();
  }
  function closeTool(id){
    const f = frames[id]; if (!f || id === current) return;
    delete frames[id]; const i = used.indexOf(id); if (i >= 0) used.splice(i, 1);
    if (id === 'telescopic'){ dockDrop(); dock.open = false; dock.tool = dock.payload = dock.labWas = null; dockSync(); }   // (its measuring panel goes with it)
    drop(f);
  }
  const inTheMiddle = f => { try { const c = f.contentDocument.body.classList; return c.contains('practice') || c.contains('guiding'); } catch (e) { return false; } };
  function tidy(){
    const near = beside(current), l = listed(), at = l.indexOf(current);
    for (let n = 0; n < 30; n++){
      const ids = Object.keys(frames), docked = Object.keys(dock.frames).length;
      if (ids.length + docked <= KEEP) return;
      if (docked && current !== 'telescopic'){ dockDrop(); continue; }
      // the first to go: loaded ahead but never looked at, far from the tool on show. Then the ones looked at longest ago; a tool that is in the middle of practice or of its walkthrough goes last.
      const rank = id => id === current || frames[id].dataset.warm ? -1 : !used.includes(id) ? (near.includes(id) ? 120 : 1000 + Math.abs(l.indexOf(id) - at)) : 900 - used.indexOf(id)*10 - (inTheMiddle(frames[id]) ? 800 : 0);
      const v = ids.filter(id => rank(id) >= 0).sort((x, y) => rank(y) - rank(x))[0];
      if (!v) return;
      closeTool(v);
    }
  }
  function frameFor(a, warm){
    if (frames[a.id]) return frames[a.id];
    const f = document.createElement('iframe');
    if (warm){ f.dataset.warm = '1'; f.classList.add('warm'); }
    f.id = 'app-' + a.id; f.title = a.name; f.setAttribute('role', 'tabpanel');
    f.setAttribute('allow', 'fullscreen; autoplay');
    f.addEventListener('load', () => {
      f.dataset.up = '1';   // (before this the frame holds an empty page, which also says it is complete)
      if (current !== a.id && !f.dataset.warm) pause(f, true);
      try { lockDown(f.contentWindow); } catch (err) {}
      try {
        f.contentDocument.addEventListener('click', e => {
          const link = e.target.closest && e.target.closest('a[href]');
          if (!link) return;
          const file = decodeURIComponent(link.getAttribute('href').split('#')[0].split('?')[0].split('/').pop());
          if (LINKS[file]){ e.preventDefault(); show(LINKS[file]); }
        }, true);
      } catch (err) {}
    });
    f.srcdoc = pageFor(a);
    stage.appendChild(f);
    return frames[a.id] = f;
  }
  // Every frame request goes through a gate: a callback that comes due while the tool is hidden is
  // held instead of run, and held ones run once when it shows again. Holding at run time (not at
  // request time) keeps exactly one callback in flight per loop, so a quick hide-and-show can never
  // start a second copy of a tool's animation loop.
  function pause(f, off){
    let w; try { w = f.contentWindow; } catch (e) { return; }
    if (!w) return;
    if (!w.__rafGate){
      const real = w.requestAnimationFrame.bind(w);
      w.__rafGate = true; w.__rafHeld = []; w.__rafPaused = false;
      w.requestAnimationFrame = cb => real(t => { if (w.__rafPaused) w.__rafHeld.push(cb); else cb(t); });
    }
    w.__rafPaused = off;
    if (!off) w.__rafHeld.splice(0).forEach(cb => w.requestAnimationFrame(cb));
  }
  // Switching tools: the open tool dissolves away first (js/dissolve.js), then the new tab's tool shows and builds
  // in. The tab lights up at once; clicking on meanwhile just changes which tool comes next.
  const toolFx = f => { try { return f && f.contentWindow && f.contentWindow.__toolFx; } catch (e) { return null; } };
  const QUICK_OUT = { ms: 780 }, QUICK_IN = { ms: 1100 };   // (a tool changed by its tab dissolves out and in quickly, with no wait for anything to load)
  let pend = null;
  function show(id){
    let a = APPS.find(x => x.id === id) || APPS[0]; if (a.soon) a = firstOpen();
    if (pend){ pend.id = a.id; mark(a); return; }
    if (current === a.id){ if (location.hash !== '#' + a.id) history.replaceState(null, '', '#' + a.id); return; }   // a made-up address (#nothing) is tidied back to the open tool
    // the phase tracker (js/bubbles.js): a tool is being changed, which the tool's page reads to arrive gently rather than as the page loading
    if (current && window.__setPhase){ window.__setPhase('switch'); setTimeout(() => { if (window.__phase === 'switch') window.__setPhase('ready'); }, 20000); }
    const fx = current && toolFx(frames[current]);
    if (fx && !matchMedia('(prefers-reduced-motion: reduce)').matches){
      pend = { id: a.id }; mark(a);
      const go = () => { if (!pend) return; const n = pend.id; pend = null; swap(n); };
      Promise.resolve(fx.out(QUICK_OUT)).then(go, go);
      setTimeout(go, 1900);   // never stuck on a tool that doesn't answer
      return;
    }
    swap(a.id);
  }
  // the tab, the address and the remembered tool follow the choice straight away
  function mark(a){
    tabs.querySelectorAll('.tab').forEach(t => t.setAttribute('aria-selected', String(t.id === 'tab-' + a.id)));
    placeInk();
    document.title = 'Shop Tool Sim';
    if (location.hash !== '#' + a.id) history.replaceState(null, '', '#' + a.id);
    try { localStorage.setItem('precision-tools-last', a.id); } catch (e) {}
  }
  function swap(id){
    const a = APPS.find(x => x.id === id) || APPS[0];
    mark(a);
    // back to the tool that was going: it builds in again where it is
    if (current === a.id){ const fx = toolFx(frames[a.id]); if (fx) fx.in(); return; }
    current = a.id;
    { const i = used.indexOf(a.id); if (i >= 0) used.splice(i, 1); used.push(a.id); }
    const f = frameFor(a);
    Object.values(frames).forEach(x => { x.classList.toggle('on', x === f); pause(x, x !== f); });
    // a hidden frame has no size, so its layout is stale: have it lay itself out again now it shows
    const relayout = () => { try { f.contentWindow.dispatchEvent(new Event('resize')); } catch (err) {} };
    requestAnimationFrame(relayout); setTimeout(relayout, 250);
    // The tools are all loaded in the background (warmUp, below), so changing tabs never loads or pops anything: the tool that is
    // there dissolves back in (a tool opened before its warm-up got to it builds in by itself as it finishes loading). The bubbles
    // are only for the page loading.
    const fx = toolFx(f);
    if (f.dataset.warm){ delete f.dataset.warm; f.classList.remove('warm'); pause(f, false); }
    const settled = () => { if (window.__phase === 'switch' && window.__setPhase) window.__setPhase('ready'); };
    if (fx) Promise.resolve(fx.in(QUICK_IN)).then(settled, settled); else settled();
    setTimeout(() => { try { f.focus(); } catch (e) {} }, 50);
    dockSync();
    if (a.id === 'telescopic') dockAhead();
    after();
  }
  // once the new tool stands: the tools nobody looks at any more close, and the ones beside it load (warmUp, below)
  let afterT = 0, warmer = null;
  function after(){ clearTimeout(afterT); afterT = setTimeout(() => { if (pend || window.__phase === 'switch') return after(); tidy(); if (warmer) warmer(); }, 1600); }
  // The Telescopic gauge tab can also measure its gauge on a tool's own, full simulator, in a panel on the right: the gauge flies
  // across the screen (the lab animates that), the tool opens in the panel, puts the gauge on and measures it. The lab folds its
  // side panel away to make room, and says where to click to bring it back (the card with "See where"). The tabs along the top
  // of the panel swap between the three tools; the X closes it, and the gauge flies home.
  const DOCK_TOOLS = ['micrometer', 'caliper', 'vernier'];
  const dock = { open: false, tool: null, payload: null, frames: {}, el: null, labWas: null };
  const labWin = () => { try { return frames.telescopic && frames.telescopic.contentWindow; } catch (err) { return null; } };
  function dockBuild(){
    if (dock.el) return;
    const d = document.createElement('div');
    d.className = 'dock'; d.id = 'dock'; d.hidden = true;
    d.innerHTML = '<div class="dock-bar"><div class="dock-tabs" role="tablist" aria-label="Measure the gauge with"></div><span class="dock-note"></span><button type="button" class="dock-x" aria-label="Close the panel" title="Close the panel and bring the sidebar back"><svg viewBox="0 0 384 512" aria-hidden="true" focusable="false" style="width:1em;height:1em;vertical-align:-.125em;fill:currentColor"><path d="M342.6 150.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L192 210.7 86.6 105.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L146.7 256 41.4 361.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0L192 301.3 297.4 406.6c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L237.3 256 342.6 150.6z"/></svg></button></div><div class="dock-body"></div>';
    stage.appendChild(d);
    dock.el = d; dock.tabs = d.querySelector('.dock-tabs'); dock.note = d.querySelector('.dock-note'); dock.body = d.querySelector('.dock-body');
    DOCK_TOOLS.forEach(id => {
      const a = APPS.find(x => x.id === id), b = document.createElement('button');
      b.type = 'button'; b.dataset.t = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false'); b.textContent = a.name;
      b.addEventListener('click', () => openDock(id, dock.payload, { fly: labPending() }));
      dock.tabs.appendChild(b);
    });
    d.querySelector('.dock-x').addEventListener('click', closeDock);
  }
  function dockFrame(a){
    const f = document.createElement('iframe');
    f.id = 'dock-' + a.id; f.title = a.name + ' (beside the gauge)';
    f.setAttribute('allow', 'fullscreen; autoplay');
    f.addEventListener('load', () => {
      try { lockDown(f.contentWindow); } catch (err) {}
      // the tool's own side panel folds away: half a screen is for the 3D view and the reading
      try { const w = f.contentWindow; w.document.body.classList.add('side-off'); const sb = w.document.getElementById('sideBtn'); if (sb) sb.setAttribute('aria-pressed', 'true'); w.dispatchEvent(new Event('resize')); } catch (err) {}
      dockPause();
    });
    f.srcdoc = pageFor(a);
    dock.body.appendChild(f);
    return f;
  }
  // the panel's tools are closed too when they are no longer needed; coming back to the gauge opens the one that was showing again
  function dockDrop(){ Object.keys(dock.frames).forEach(id => { const f = dock.frames[id]; delete dock.frames[id]; drop(f); }); }
  const dockShowing = () => dock.open && current === 'telescopic';
  function dockPause(){ Object.keys(dock.frames).forEach(id => dock.frames[id].dataset.pre || pause(dock.frames[id], !(dockShowing() && id === dock.tool))); }
  // show or hide the panel to match: only on the gauge tab, and only while it is open
  function dockSync(){
    if (!dock.el) return;
    const on = dockShowing(), lab = frames.telescopic;
    dock.el.hidden = !on;
    stage.classList.toggle('docked', on);
    if (lab){
      lab.classList.toggle('docked', on);
      try {
        const b = lab.contentDocument.body;
        if (on){ if (dock.labWas === null) dock.labWas = b.classList.contains('side-off'); b.classList.add('side-off'); }
        else if (dock.labWas !== null){ b.classList.toggle('side-off', dock.labWas); dock.labWas = null; }
        b.classList.toggle('dock-open', on);
        const sb = lab.contentDocument.getElementById('sideBtn'); if (sb) sb.setAttribute('aria-pressed', String(b.classList.contains('side-off')));
      } catch (err) {}
    }
    if (!on) hideWhere();
    if (on && dock.tool && !dock.frames[dock.tool]){ const t = dock.tool; dock.tool = null; setTimeout(() => { if (dockShowing() && !dock.frames[t]) openDock(t, dock.payload); }, 0); return; }
    dockPause();
    try { const L = labWin(); if (L && L.__lab && L.__lab.overlay) L.__lab.overlay(on); } catch (err) {}   // the gauge drawn over the panel goes when the panel does
    // the frames change width while the panel slides: lay them out again once it has settled
    setTimeout(() => { [lab, dock.frames[dock.tool]].forEach(f => { try { f && f.contentWindow.dispatchEvent(new Event('resize')); } catch (err) {} }); }, 460);
  }
  const labPending = () => { try { const L = labWin().__lab; return !!(L && L.pending && L.pending()); } catch (err) { return false; } };
  // The micrometer of the panel is built together with the gauge's own page, behind the loading screen or the change of tools: built at the first Measure it froze the flight of the gauge for 180 ms.
  function dockAhead(){
    if (SMALL || dock.frames[DOCK_TOOLS[0]]) return; dockBuild();
    const id = DOCK_TOOLS[0], f = dock.frames[id] = dockFrame(APPS.find(x => x.id === id)), t0 = Date.now(); f.dataset.pre = '1';
    (function poll(){ if (dock.frames[id] !== f || !f.dataset.pre) return; let w, up = false; try { w = f.contentWindow; up = w.document.readyState === 'complete' && w.__phase === 'ready' && !(w.__softBusy && w.__softBusy()); } catch (e) {} if (up || Date.now() - t0 > 20000){ delete f.dataset.pre; dockPause(); } else setTimeout(poll, 80); })();
  }
  function openDock(id, p, opts){
    if (opts && opts.fly){ try { labWin().__lab.swapping(); } catch (err) {} }   // (already over on a tool: its gauge waits for the next one)
    const a = APPS.find(x => x.id === id); if (!a || !DOCK_TOOLS.includes(id)) return;
    dockBuild();
    const prev = dock.frames[dock.tool], same = dock.tool === id;
    dock.open = true; dock.tool = id; dock.payload = p || dock.payload;
    const fresh = !dock.frames[id];
    const f = dock.frames[id] || (dock.frames[id] = dockFrame(a));
    let went = false;   // (it is asked twice on purpose, as a backup, and must only happen once)
    const go = () => {
      if (went) return; went = true;
      [...dock.body.children].forEach(x => x.classList.toggle('on', x === f));
      [...dock.tabs.children].forEach(b => b.setAttribute('aria-selected', String(b.dataset.t === id)));
      if (dock.payload) dock.note.textContent = 'Gauge ' + dock.payload.gauge + ' · ' + (dock.payload.mm/25.4).toFixed(4) + ' in (' + dock.payload.mm.toFixed(2) + ' mm)';
      dockSync();
      try { const L = labWin(); if (L && L.__lab && L.__lab.setTool) L.__lab.setTool(id); } catch (err) {}   // the lab's "Into" buttons follow the panel's tabs
      // a tool that was already built dissolves back in (a new one builds in by itself as it loads)
      if (!fresh && !same){ const fx = toolFx(f); if (fx) fx.in(); }
      give(f, dock.payload, !!(opts && opts.fly));
    };
    // the tool that was showing dissolves away first, then the new one
    const pfx = prev && !same && dock.el && !dock.el.hidden ? toolFx(prev) : null;
    if (pfx && !matchMedia('(prefers-reduced-motion: reduce)').matches){ Promise.resolve(pfx.out()).then(go, go); setTimeout(go, 2000); } else go();
  }
  function closeDock(){
    dock.open = false; dockSync();
    const w = labWin(); try { w && w.__lab && w.__lab.gaugeBack(); } catch (err) {}   // the gauge flies home
  }
  // "See where": the screen dims and an arrow runs from the lab's hint card to the panel's X
  let where = null;
  function hideWhere(){
    if (!where) return;
    const w = where; where = null; w.classList.remove('on'); setTimeout(() => w.remove(), 320);
  }
  // The screen dims with two lit windows: the panel's X, with a pulsing ring, and a dashed ghost of the sidebar where it comes back to.
  // An arrow draws itself from one to the other, and the note beside the X says what happens when it is clicked (or does it for you).
  function showWhere(){
    const x = dock.el && !dock.el.hidden && dock.el.querySelector('.dock-x'); if (!x || where) return;
    const W = innerWidth, H = innerHeight, xr = x.getBoundingClientRect();
    let lr = { left: 0, top: 0, width: Math.min(320, W*0.4), height: H };
    try { const r = frames.telescopic.getBoundingClientRect(); if (r.width > 40) lr = r; } catch (err) {}
    const gw = Math.min(310, lr.width*0.42), gx = lr.left + 6, gy = lr.top + 6, gh = Math.max(80, lr.height - 12);   // the sidebar's spot on the lab's left edge
    const cx = xr.left + xr.width/2, cy = xr.top + xr.height/2, R = xr.width/2 + 8;
    // the arrow: from the ghost's right edge, in a smooth S, to the left of the X; the head points along the last stretch
    const sx = gx + gw + 4, sy = gy + Math.min(gh*0.46, 220), ex = cx - R - 6, ey = cy, d = Math.max(60, ex - sx);
    const c1x = sx + d*0.5, c1y = sy, c2x = ex - d*0.45, c2y = ey, hx = ex, hy = ey, L = 17, ang = Math.atan2(ey - c2y, ex - c2x) || 0;
    const p1 = (hx - L*Math.cos(ang - 0.45)) + ',' + (hy - L*Math.sin(ang - 0.45)), p2 = (hx - L*Math.cos(ang + 0.45)) + ',' + (hy - L*Math.sin(ang + 0.45));
    const ov = document.createElement('div');
    ov.className = 'where'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Where the sidebar went');
    const capW = Math.min(300, W - 24), capL = Math.max(12, Math.min(W - capW - 12, xr.right - capW)), below = xr.bottom + 150 < H;
    ov.innerHTML =
      '<svg aria-hidden="true" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '"><defs><mask id="whereMask"><rect width="' + W + '" height="' + H + '" fill="#fff"/>' +
      '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="#000"/><rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" rx="12" fill="#000"/></mask></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="rgba(4,5,7,.8)" mask="url(#whereMask)"/>' +
      '<rect class="where-ghost" x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" rx="12"/>' +
      '<circle class="where-pulse" cx="' + cx + '" cy="' + cy + '" r="' + R + '"/><circle class="where-ring" cx="' + cx + '" cy="' + cy + '" r="' + R + '"/>' +
      '<path class="where-arrow" d="M' + sx + ',' + sy + ' C' + c1x + ',' + c1y + ' ' + c2x + ',' + c2y + ' ' + (ex - L*0.5*Math.cos(ang)) + ',' + (ey - L*0.5*Math.sin(ang)) + '"/>' +
      '<polygon class="where-head" points="' + hx + ',' + hy + ' ' + p1 + ' ' + p2 + '"/></svg>' +
      '<div class="where-tag" style="left:' + (gx + 14) + 'px;top:' + (gy + 14) + 'px"><b>Your sidebar</b><span>comes back right here</span></div>' +
      '<div class="where-cap" style="left:' + capL + 'px;width:' + capW + 'px;' + (below ? 'top:' + (xr.bottom + 22) + 'px' : 'bottom:' + (H - xr.top + 22) + 'px') + '"><b>Click the X</b>' +
      '<span>It closes this tool, the gauge flies home and the sidebar slides back in.</span>' +
      '<div class="where-btns"><button type="button" data-act="close">Close it for me</button><button type="button" data-act="ok">Got it</button></div></div>';
    ov.addEventListener('click', e => {
      const btn = e.target.closest && e.target.closest('button');
      if (btn && btn.dataset.act === 'close'){ hideWhere(); closeDock(); return; }
      hideWhere();
    });
    document.body.appendChild(ov); void ov.offsetWidth; ov.classList.add('on'); where = ov;
    const first = ov.querySelector('button'); if (first) try { first.focus({ preventScroll: true }); } catch (err) {}
  }
  document.addEventListener('keydown', e => { if (where && e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); hideWhere(); } }, true);
  // Once the tool has completely loaded, put the gauge on it. With `fly` the gauge from the lab is flying over: the tool builds its own gauge
  // out of sight and, once that has settled, says where it sits on screen; the lab flies its gauge to that spot, and the moment it lands
  // the tool shows its gauge there (reveal) and measures it. Without `fly` (swapping tools with the gauge already over), it just goes on.
  function give(f, p, fly){
    if (!p) return;
    const t0 = Date.now(), key = (give.n = (give.n || 0) + 1);
    const lab = () => { try { return labWin().__lab; } catch (err) { return null; } };
    const settle = w => {
      let last = null, still = 0; const s0 = Date.now();
      const poll = () => {
        if (give.n !== key) return;
        let sp = null; try { sp = w.__tgSpot && w.__tgSpot(); } catch (err) {}
        still = sp && last && Math.abs(sp.x - last.x) < 1 && Math.abs(sp.y - last.y) < 1 && Math.abs(sp.ppm - last.ppm) < 0.01*sp.ppm ? still + 1 : 0;
        last = sp;
        if ((sp && still >= 4) || Date.now() - s0 > 45000){   // (a slow machine takes a long while to build the caliper's gauge: wait for it to settle rather than give up early)
          const fr = f.getBoundingClientRect(), L = lab();
          if (!sp){ try { w.__tgShow && w.__tgShow(); } catch (err) {} }   // no pose to fly to: let the tool show its own gauge
          if (L && L.toolReady) L.toolReady(sp ? { x: fr.left + sp.x, y: fr.top + sp.y, ppm: sp.ppm, ax: sp.ax, hd: sp.hd, sl: sp.sl, lk: sp.lk, fp: sp.fp } : null);
          return;
        }
        setTimeout(poll, 120);
      };
      poll();
    };
    const tryIt = () => {
      if (give.n !== key) return;   // a newer gauge was handed over meanwhile
      let w; try { w = f.contentWindow; } catch (err) { return; }
      const ready = w && typeof w.__tgLoad === 'function' && w.document && w.document.readyState === 'complete' && !w.document.getElementById('loading');
      if (!ready){ if (Date.now() - t0 < 300000) setTimeout(tryIt, 250); return; }   // (a slow machine can take minutes to load a tool for the first time)
      setTimeout(() => {
        if (give.n !== key) return;
        const g = { mm: p.mm, truth: p.truth, gauge: p.gauge, practice: !!p.practice };
        if (!fly){ w.__tgLoad(g); const L = lab(); if (L && L.landed) L.landed(); return; }
        w.__tgLoad(g, { hold: true });
        settle(w);
      }, fly ? 600 : 900);
    };
    tryIt();
  }
  // ("Hey, no cheating!" (js/seeyou.js) is shown by whichever page has the focus: this one, or the tool's own page. Only that one, so Escape and Okay close it.)
  window.addEventListener('message', e => {
    const m = e.data && e.data.tgauge;
    if (!m || !frames.telescopic || e.source !== frames.telescopic.contentWindow) return;   // only our own tab sends these
    if (m.seeWhere){ showWhere(); return; }
    if (m.closeDock){ closeDock(); return; }
    if (!m.full || !(m.mm > 0)) return;
    const a = APPS.find(x => x.id === m.tool);
    if (!a || !DOCK_TOOLS.includes(a.id)) return;
    openDock(a.id, m, { fly: !!m.fly });
  });
  tabs.addEventListener('keydown', e => {
    if (!/^Arrow(Right|Left|Up|Down)$/.test(e.key)) return;
    const n = APPS.length, dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : n - 1;
    let i = APPS.findIndex(a => a.id === current), next; do { i = (i + dir) % n; next = APPS[i]; } while (next.soon);
    show(next.id); document.getElementById('tab-' + next.id).focus(); e.preventDefault();
  });
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  // The tool's own buttons that sit over its drawing (they hide a gauge the tool draws itself, so a gauge drawn over it must not cover them either).
  // Their rectangles in this window, a few times a second.
  let holeAt = 0, holeOf = null, holeList = [];
  function uiHoles(f){
    const now = performance.now();
    if (holeOf === f && now - holeAt < 200) return holeList;
    holeOf = f; holeAt = now; holeList = [];
    try {
      const fr = f.getBoundingClientRect(), out = [];
      f.contentDocument.querySelectorAll('button, input, select').forEach(el => {
        if (!el.offsetParent) return;
        const r = el.getBoundingClientRect();
        if (r.width < 8 || r.height < 8 || r.width > 520 || r.height > 120) return;
        const h = [fr.left + r.left, fr.top + r.top, fr.left + r.right, fr.top + r.bottom];
        if (out.some(o => o[0] <= h[0] + .5 && o[1] <= h[1] + .5 && o[2] >= h[2] - .5 && o[3] >= h[3] - .5)) return;
        out.push(h);
      });
      holeList = out.slice(0, 60);
    } catch (err) { holeList = []; }
    return holeList;
  }
  // Loading in the background: once the tool on show is up and the page is quiet, the tools next to it in the list load in their own frames, out of
  // sight (laid out at full size but invisible, one at a time). Each one builds in, dissolves out again and is put to sleep, so a tab
  // switch just dissolves it back in. (All 21 tools used to load: that took 1.5 GB and more 3D views than a browser allows.)
  function warmUp(){
    const c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;   // (a data-saving connection loads a tool when it is opened)
    // A low-end device (2 GB of memory or less, or 2 cores or fewer) has no room to build four more 3D scenes behind the one in use: that
    // costs the tool on screen its smoothness and can run the page out of memory. There the other tools load when their tab is opened instead
    // (swap() already handles that). ?warm=1 / ?warm=0 force the background loading on / off.
    const wq = /[?&]warm=([01])/.exec(location.search);
    // Building a tool behind the one in use froze that one for 60 to 210 ms each time, a lag spike a few seconds after every tool change (measured 2026-12-31). So a tool is built
    // when its tab is pressed, where the change from one tool to the next hides it. Its files are fetched ahead all the same (below).
    if (!(wq && wq[1] === '1')) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // A tool's start-up builds its whole 3D scene in one go, which on this one thread stalls whatever is on screen. While the cover is still up
    // (a struggling device waits behind it) that costs nothing; once the page is in use, the next tool only starts in a quiet moment: nothing
    // touched for a second, the tab on show, the frames steady, and an idle slice of the browser's own time. It also backs off between tools.
    const calmNow = () => {
      const P = window.__perf; if (!P || !P.ready) return true;   // (the cover is still up)
      return !document.hidden && performance.now() - (window.__lastIn || 0) > 2500 && !busyNow();
    };
    // reading a how-to card or answering a practice question is not input, but it is no quiet moment either: a tool built behind it freezes the screen for seconds
    // (an auto measure that runs is no quiet moment either: body.auto-run)
    const busyNow = () => { try { const d = frames[current] && frames[current].contentDocument; if (!d) return false; if (d.body && d.body.classList.contains('auto-run')) return true; const g = d.querySelector('.gd-card'); return !!(g && g.offsetParent) || !!(d.body && d.body.classList.contains('practice')); } catch (e) { return false; } };
    const whenCalm = (go, t00) => {
      if (calmNow() || Date.now() - t00 > (busyNow() ? 120000 : 20000)) return (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 50));
      setTimeout(() => whenCalm(go, t00), 400);
    };
    let busy = false;
    const next = () => {
      const id = beside(current).find(x => !frames[x]), a = id && APPS.find(x => x.id === id);
      if (!a){ busy = false; return; }
      busy = true;
      whenCalm(() => { if (beside(current).includes(id)) build(a); else next(); }, Date.now());   // (another tool was opened meanwhile: look again)
    };
    warmer = () => { if (!busy) next(); };
    const build = (a) => {
      if (frames[a.id]) return next();
      const f = frameFor(a, true), t0 = Date.now();
      const done = () => {
        if (f.dataset.warm){ delete f.dataset.warm; f.classList.remove('warm'); if (current !== a.id) pause(f, true); }
        tidy();
        setTimeout(next, window.__perf && window.__perf.ready && !window.__perf.troubled ? 1500 : 50);
      };
      const poll = () => {
        if (!f.dataset.warm) return done();   // (opened by its tab meanwhile: it carries on as the tool on show)
        let w; try { w = f.contentWindow; } catch (e) { return done(); }
        const fx = w && w.__toolFx, ld = w && w.document && w.document.getElementById('loading');
        // up: the page has loaded, its loading note is gone (some tools only hide it) and it says it is ready. The small mill tools and the pin depth gage have no phase
        // and no build-in of their own: waiting for those kept every other tool from loading for a minute and a half each.
        if (f.dataset.up && w && w.document && w.document.readyState === 'complete' && (!ld || ld.hidden || ld.classList.contains('gone')) && (w.__phase === 'ready' || w.__phase === undefined) && !(w.__softBusy && w.__softBusy())){
          if (calm || !fx) return done();
          const go = () => { if (f.dataset.warm) Promise.resolve(fx.out()).then(done, done); else done(); };
          return setTimeout(go, 50);
        }
        if (Date.now() - t0 > 90000) return done();
        setTimeout(poll, 60);
      };
      poll();
    };
    next();
  }
  // The other tools wait until the cover is down (the frame stabilizer, js/stabilize.js): building them while it is still up stalled the very frames it was
  // counting, so the first tool stayed hidden for ten seconds longer. Now the first tool is shown as soon as it is steady, and the rest load behind it.
  function afterCover(t00){
    const P = window.__perf, t = t00 || Date.now();
    if (P && !P.ready && Date.now() - t < 45000) return setTimeout(() => afterCover(t), 150);
    setTimeout(warmUp, P ? 400 : 0);
  }
  (function arm(){
    const t0 = Date.now();
    const tick = () => {
      let w; try { w = frames[current] && frames[current].contentWindow; } catch (e) {}
      const ready = w && w.document && w.document.readyState === 'complete' && !w.document.getElementById('loading');
      if (ready || Date.now() - t0 > 60000) afterCover(); else setTimeout(tick, 100);
    };
    tick();
  })();
  // dev mode (js/devmode.js) drives the tabs through this
  const needs = {};
  window.__shell = { APPS, show, frameFor, frames, current: () => current, keep: KEEP, beside, tidy,
  // the files the tool being opened needs (js/stabilize.js times the loading screen from the ones that have arrived)
  need: () => { const id = current || start, a = APPS.find(x => x.id === id) || APPS[0], tpl = document.getElementById('tool-' + a.page); return needs[a.page] || (needs[a.page] = tpl ? assetsOf(tpl.textContent.replace(/<\\\/script>/g, '</' + 'script>')) : []); },
  // where the tool's gauge is on screen right now (the lab's gauge is drawn over it), or null
  pose: () => { try { const f = dock.frames[dock.tool]; if (!f || !dockShowing() || (dock.el && dock.el.hidden)) return null; const sp = f.contentWindow.__tgSpot && f.contentWindow.__tgSpot(); if (!sp) return null; const fr = f.getBoundingClientRect(); return { x: fr.left + sp.x, y: fr.top + sp.y, ppm: sp.ppm, ax: sp.ax, hd: sp.hd, sl: sp.sl, lk: sp.lk, fp: sp.fp, clip: sp.box && [fr.left + sp.box[0], fr.top + sp.box[1], fr.left + sp.box[2], fr.top + sp.box[3]], holes: uiHoles(f) }; } catch (err) { return null; } },
  unghost: () => { try { const f = dock.frames[dock.tool]; if (f && f.contentWindow.__tgShow) f.contentWindow.__tgShow(); } catch (err) {} },
  // Next, in the practice the lab handed to the tool on the right: the lab takes the gauge home, picks a new hole and asks which tool again
  // (true when the lab took it; false leaves the tool to do its own Next)
  nextHole: () => { try { const w = labWin(); return !!(dock.open && w && w.__tgNextHole && w.__tgNextHole()); } catch (err) { return false; } },
  // the lab's gauge has landed: the tool draws it itself from here on, in its own scene (true when it can; the lab then lets its own copy go)
  nativeShown: () => { try { frames.telescopic.contentWindow.__lab.nativeShown(); } catch (err) {} },
  native: () => { try { const f = dock.frames[dock.tool]; return !!(f && f.contentWindow.__tgNative && f.contentWindow.__tgNative()); } catch (err) { return false; } },
  // the lab's gauge has landed on the tool's: the tool starts measuring it
  reveal: () => { try { const f = dock.frames[dock.tool]; if (f && f.contentWindow.__tgReveal) f.contentWindow.__tgReveal(); } catch (err) {} } };
  let start = location.hash.slice(1);
  if (!APPS.some(a => a.id === start)){ try { start = localStorage.getItem('precision-tools-last'); } catch (e) {} }
  if ((APPS.find(a => a.id === start) || {}).soon) start = firstOpen().id;
  // the first tool's heavy start-up (its 3D scene) waits for the opening animation to finish, so nothing busy shares the page with it and it stays at 60 fps
  const first = () => show(APPS.some(a => a.id === start) ? start : APPS[0].id);
  // While the opening animation plays the page is idle, so the first tool's scripts are fetched now (not after it): when the animation ends
  // its frame finds them already here. Only the network is busy meanwhile, so the animation keeps its 60 fps. (Skipped on a data-saving connection.)
  (function(){
    const c = navigator.connection;
    if (FROM_DISK || (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')))) return;
    const app = APPS.find(a => a.id === (APPS.some(a => a.id === start) ? start : APPS[0].id)), tpl = app && document.getElementById('tool-' + app.page);
    if (!tpl) return;
    const urls = assetsOf(tpl.textContent.replace(/<\\\/script>/g, '</script>')).filter(u => /\.(js|css|woff2)(\?|$)/.test(u) && !document.head.querySelector('link[href="' + u + '"]'));
    const go = () => urls.forEach(u => {
      const l = document.createElement('link'), font = /\.woff2(\?|$)/.test(u), css = /\.css(\?|$)/.test(u);
      l.rel = /^(\.\/)?vendor\/three\//.test(u) ? 'modulepreload' : 'preload';
      if (l.rel === 'preload') l.as = font ? 'font' : css ? 'style' : 'script';
      if (font){ l.type = 'font/woff2'; l.crossOrigin = ''; }
      l.href = u; document.head.appendChild(l);
    });
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go);
  })();
  if (window.__afterIntro) window.__afterIntro(first); else first();
})();
// "Reset all", for when someone is stuck with no way out. It has to be held for 3 seconds, so it never happens by
// accident, and a note under it says what it does while it is hovered or held. It clears everything the tools
// remember in this browser (units, panels, the flat view, the table, tutorials seen, the last tool open) and
// starts the page over on the same tool. Only this app's own saved settings are cleared, nothing else on the site.
(function(){
  const b = document.getElementById('resetAll'), pop = document.getElementById('resetPop');
  if (!b || !pop) return;
  const HOLD = 3000, KEYS = /^(sqblock-|pt-|precision-tools-|caliper-|depthmic-|height-|mic-|ind-|pr3-|sts-|shop-tool-sim:|cmm-|gd-pointers)/;
  let t0 = 0, raf = 0, timer = 0;
  const show = on => pop.classList.toggle('on', on);
  const fill = k => b.style.setProperty('--p', String(k));
  function start(e){
    if (t0 || b.classList.contains('done')) return;
    if (e) e.preventDefault();
    t0 = performance.now(); show(true);
    const tick = () => { if (!t0) return; const k = Math.min(1, (performance.now() - t0)/HOLD); fill(k); if (k < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    timer = setTimeout(reset, HOLD);
  }
  function cancel(){
    if (!t0) return;
    t0 = 0; cancelAnimationFrame(raf); clearTimeout(timer); fill(0);
    if (!b.matches(':hover') && document.activeElement !== b) show(false);
  }
  function reset(){
    t0 = 0; cancelAnimationFrame(raf); fill(1);
    b.classList.add('done'); b.querySelector('.ra-t').textContent = 'Resetting…';
    try { Object.keys(localStorage).filter(k => KEYS.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
    setTimeout(() => location.reload(), 250);
  }
  b.addEventListener('pointerdown', e => { if (e.button !== 0) return; try { b.setPointerCapture(e.pointerId); } catch (err) {} start(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => b.addEventListener(t, cancel));
  b.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) start(e); });
  b.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') cancel(); });
  b.addEventListener('click', e => e.preventDefault());
  b.addEventListener('blur', () => { cancel(); show(false); });
  b.addEventListener('mouseenter', () => show(true));
  b.addEventListener('mouseleave', () => { if (!t0) show(false); });
  b.addEventListener('focus', () => { if (b.matches(':focus-visible')) show(true); });
})();

// Loading ahead: once the first tool is up and the page is quiet, the libraries the other tools need are fetched in the background,
// so opening them is quick. (sw.js then keeps them for next time.) Skipped on a data-saving connection.
(function(){
  const c = navigator.connection;
  if (FROM_DISK || (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || '')))) return;   // (from disk there is nothing to fetch ahead)
  // the libraries live on this site (vendor/): the ones the other tools need are fetched while this one is idle
  const JS = ['vendor/three.r128.min.js?v=28a8df31', 'vendor/OrbitControls.r128.js?v=63530cfe', 'vendor/BufferGeometryUtils.r128.js?v=a120855e', 'vendor/clipper.js?v=2bfb10f0'];
  const MOD = ['vendor/three/three.module.min.js?v=4a9d924f', 'vendor/three/addons/controls/OrbitControls.js', 'vendor/three/addons/environments/RoomEnvironment.js', 'vendor/three/addons/utils/BufferGeometryUtils.js'];
  const go = () => {
    JS.forEach(u => { const l = document.createElement('link'); l.rel = 'prefetch'; l.as = 'script'; l.href = u; document.head.appendChild(l); });
    MOD.forEach(u => { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = u; document.head.appendChild(l); });
  };
  window.addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || (f => setTimeout(f, 50)))(go, { timeout: 500 }), 0));
  // repeat visits: keep the libraries and files on the device (not while developing on localhost, unless asked with ?sw=1)
  if ('serviceWorker' in navigator && /^https:$/.test(location.protocol) || (/[?&]sw=1/.test(location.search) && 'serviceWorker' in navigator)){
    window.addEventListener('load', () => { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} });
  }
})();
