/* made by src-tools/square-block.js */
(function(){
'use strict';
const T = THREE, $ = id => document.getElementById(id), PI = Math.PI, lim = (v, a, b) => Math.max(a, Math.min(b, v));
const IN = 25.4, f3 = v => v.toFixed(3), both = v => f3(v) + ' in (' + (v * IN).toFixed(2) + ' mm)';
const ICONS = {"angles-left":[512,512,"M41.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L109.3 256 246.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-160 160zm352-160l-160 160c-12.5 12.5-12.5 32.8 0 45.3l160 160c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L301.3 256 438.6 118.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0z"],"angles-right":[512,512,"M470.6 278.6c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L402.7 256 265.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0l160-160zm-352 160l160-160c12.5-12.5 12.5-32.8 0-45.3l-160-160c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3L210.7 256 73.4 393.4c-12.5 12.5-12.5 32.8 0 45.3s32.8 12.5 45.3 0z"],"cube":[512,512,"M234.5 5.7c13.9-5 29.1-5 43.1 0l192 68.6C495 83.4 512 107.5 512 134.6V377.4c0 27-17 51.2-42.5 60.3l-192 68.6c-13.9 5-29.1 5-43.1 0l-192-68.6C17 428.6 0 404.5 0 377.4V134.6c0-27 17-51.2 42.5-60.3l192-68.6zM256 66L82.3 128 256 190l173.7-62L256 66zm32 368.6l160-57.1v-188L288 246.6v188z"],"magnifying-glass-plus":[512,512,"M416 208c0 45.9-14.9 88.3-40 122.7L502.6 457.4c12.5 12.5 12.5 32.8 0 45.3s-32.8 12.5-45.3 0L330.7 376c-34.4 25.2-76.8 40-122.7 40C93.1 416 0 322.9 0 208S93.1 0 208 0S416 93.1 416 208zM184 296c0 13.3 10.7 24 24 24s24-10.7 24-24V232h64c13.3 0 24-10.7 24-24s-10.7-24-24-24H232V120c0-13.3-10.7-24-24-24s-24 10.7-24 24v64H120c-13.3 0-24 10.7-24 24s10.7 24 24 24h64v64z"],"crosshairs":[512,512,"M256 0c17.7 0 32 14.3 32 32V42.4c93.7 13.9 167.7 88 181.6 181.6H480c17.7 0 32 14.3 32 32s-14.3 32-32 32H469.6c-13.9 93.7-88 167.7-181.6 181.6V480c0 17.7-14.3 32-32 32s-32-14.3-32-32V469.6C130.3 455.7 56.3 381.7 42.4 288H32c-17.7 0-32-14.3-32-32s14.3-32 32-32H42.4C56.3 130.3 130.3 56.3 224 42.4V32c0-17.7 14.3-32 32-32zM107.4 288c12.5 58.3 58.4 104.1 116.6 116.6V384c0-17.7 14.3-32 32-32s32 14.3 32 32v20.6c58.3-12.5 104.1-58.4 116.6-116.6H384c-17.7 0-32-14.3-32-32s14.3-32 32-32h20.6C392.1 165.7 346.3 119.9 288 107.4V128c0 17.7-14.3 32-32 32s-32-14.3-32-32V107.4C165.7 119.9 119.9 165.7 107.4 224H128c17.7 0 32 14.3 32 32s-14.3 32-32 32H107.4zM256 224a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"],"industry":[576,512,"M64 32C46.3 32 32 46.3 32 64V304v48 80c0 26.5 21.5 48 48 48H496c26.5 0 48-21.5 48-48V304 152.2c0-18.2-19.4-29.7-35.4-21.1L352 215.4V152.2c0-18.2-19.4-29.7-35.4-21.1L160 215.4V64c0-17.7-14.3-32-32-32H64z"],"eye":[576,512,"M288 32c-80.8 0-145.5 36.8-192.6 80.6C48.6 156 17.3 208 2.5 243.7c-3.3 7.9-3.3 16.7 0 24.6C17.3 304 48.6 356 95.4 399.4C142.5 443.2 207.2 480 288 480s145.5-36.8 192.6-80.6c46.8-43.5 78.1-95.4 93-131.1c3.3-7.9 3.3-16.7 0-24.6c-14.9-35.7-46.2-87.7-93-131.1C433.5 68.8 368.8 32 288 32zM144 256a144 144 0 1 1 288 0 144 144 0 1 1 -288 0zm144-64c0 35.3-28.7 64-64 64c-7.1 0-13.9-1.2-20.3-3.3c-5.5-1.8-11.9 1.6-11.7 7.4c.3 6.9 1.3 13.8 3.2 20.7c13.7 51.2 66.4 81.6 117.6 67.9s81.6-66.4 67.9-117.6c-11.1-41.5-47.8-69.4-88.6-71.1c-5.8-.2-9.2 6.1-7.4 11.7c2.1 6.4 3.3 13.2 3.3 20.3z"],"eye-slash":[640,512,"M38.8 5.1C28.4-3.1 13.3-1.2 5.1 9.2S-1.2 34.7 9.2 42.9l592 464c10.4 8.2 25.5 6.3 33.7-4.1s6.3-25.5-4.1-33.7L525.6 386.7c39.6-40.6 66.4-86.1 79.9-118.4c3.3-7.9 3.3-16.7 0-24.6c-14.9-35.7-46.2-87.7-93-131.1C465.5 68.8 400.8 32 320 32c-68.2 0-125 26.3-169.3 60.8L38.8 5.1zM223.1 149.5C248.6 126.2 282.7 112 320 112c79.5 0 144 64.5 144 144c0 24.9-6.3 48.3-17.4 68.7L408 294.5c8.4-19.3 10.6-41.4 4.8-63.3c-11.1-41.5-47.8-69.4-88.6-71.1c-5.8-.2-9.2 6.1-7.4 11.7c2.1 6.4 3.3 13.2 3.3 20.3c0 10.2-2.4 19.8-6.6 28.3l-90.3-70.8zM373 389.9c-16.4 6.5-34.3 10.1-53 10.1c-79.5 0-144-64.5-144-144c0-6.9 .5-13.6 1.4-20.2L83.1 161.5C60.3 191.2 44 220.8 34.5 243.7c-3.3 7.9-3.3 16.7 0 24.6c14.9 35.7 46.2 87.7 93 131.1C174.5 443.2 239.2 480 320 480c47.8 0 89.9-12.9 126.2-32.5L373 389.9z"],"ruler":[512,512,"M177.9 494.1c-18.7 18.7-49.1 18.7-67.9 0L17.9 401.9c-18.7-18.7-18.7-49.1 0-67.9l50.7-50.7 48 48c6.2 6.2 16.4 6.2 22.6 0s6.2-16.4 0-22.6l-48-48 41.4-41.4 48 48c6.2 6.2 16.4 6.2 22.6 0s6.2-16.4 0-22.6l-48-48 41.4-41.4 48 48c6.2 6.2 16.4 6.2 22.6 0s6.2-16.4 0-22.6l-48-48 41.4-41.4 48 48c6.2 6.2 16.4 6.2 22.6 0s6.2-16.4 0-22.6l-48-48 50.7-50.7c18.7-18.7 49.1-18.7 67.9 0l92.1 92.1c18.7 18.7 18.7 49.1 0 67.9L177.9 494.1z"],"rotate-left":[512,512,"M48.5 224H40c-13.3 0-24-10.7-24-24V72c0-9.7 5.8-18.5 14.8-22.2s19.3-1.7 26.2 5.2L98.6 96.6c87.6-86.5 228.7-86.2 315.8 1c87.5 87.5 87.5 229.3 0 316.8s-229.3 87.5-316.8 0c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0c62.5 62.5 163.8 62.5 226.3 0s62.5-163.8 0-226.3c-62.2-62.2-162.7-62.5-225.3-1L185 183c6.9 6.9 8.9 17.2 5.2 26.2s-12.5 14.8-22.2 14.8H48.5z"],"play":[384,512,"M73 39c-14.8-9.1-33.4-9.4-48.5-.9S0 62.6 0 80V432c0 17.4 9.4 33.4 24.5 41.9s33.7 8.1 48.5-.9L361 297c14.3-8.7 23-24.2 23-41s-8.7-32.2-23-41L73 39z"],"circle-info":[512,512,"M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM216 336h24V272H216c-13.3 0-24-10.7-24-24s10.7-24 24-24h48c13.3 0 24 10.7 24 24v88h8c13.3 0 24 10.7 24 24s-10.7 24-24 24H216c-13.3 0-24-10.7-24-24s10.7-24 24-24zm40-208a32 32 0 1 1 0 64 32 32 0 1 1 0-64z"],"screwdriver-wrench":[512,512,"M78.6 5C69.1-2.4 55.6-1.5 47 7L7 47c-8.5 8.5-9.4 22-2.1 31.6l80 104c4.5 5.9 11.6 9.4 19 9.4h54.1l109 109c-14.7 29-10 65.4 14.3 89.6l112 112c12.5 12.5 32.8 12.5 45.3 0l64-64c12.5-12.5 12.5-32.8 0-45.3l-112-112c-24.2-24.2-60.6-29-89.6-14.3l-109-109V104c0-7.5-3.5-14.5-9.4-19L78.6 5zM19.9 396.1C7.2 408.8 0 426.1 0 444.1C0 481.6 30.4 512 67.9 512c18 0 35.3-7.2 48-19.9L233.7 374.3c-7.8-20.9-9-43.6-3.6-65.1l-61.7-61.7L19.9 396.1zM512 144c0-10.5-1.1-20.7-3.2-30.5c-2.4-11.2-16.1-14.1-24.2-6l-63.9 63.9c-3 3-7.1 4.7-11.3 4.7H352c-8.8 0-16-7.2-16-16V102.6c0-4.2 1.7-8.3 4.7-11.3l63.9-63.9c8.1-8.1 5.2-21.8-6-24.2C388.7 1.1 378.5 0 368 0C288.5 0 224 64.5 224 144l0 .8 85.3 85.3c36-9.1 75.8 .5 104 28.7L429 274.5c49-23 83-72.8 83-130.5zM56 432a24 24 0 1 1 48 0 24 24 0 1 1 -48 0z"],"layer-group":[576,512,"M264.5 5.2c14.9-6.9 32.1-6.9 47 0l218.6 101c8.5 3.9 13.9 12.4 13.9 21.8s-5.4 17.9-13.9 21.8l-218.6 101c-14.9 6.9-32.1 6.9-47 0L45.9 149.8C37.4 145.8 32 137.3 32 128s5.4-17.9 13.9-21.8L264.5 5.2zM476.9 209.6l53.2 24.6c8.5 3.9 13.9 12.4 13.9 21.8s-5.4 17.9-13.9 21.8l-218.6 101c-14.9 6.9-32.1 6.9-47 0L45.9 277.8C37.4 273.8 32 265.3 32 256s5.4-17.9 13.9-21.8l53.2-24.6 152 70.2c23.4 10.8 50.4 10.8 73.8 0l152-70.2zm-152 198.2l152-70.2 53.2 24.6c8.5 3.9 13.9 12.4 13.9 21.8s-5.4 17.9-13.9 21.8l-218.6 101c-14.9 6.9-32.1 6.9-47 0L45.9 405.8C37.4 401.8 32 393.3 32 384s5.4-17.9 13.9-21.8l53.2-24.6 152 70.2c23.4 10.8 50.4 10.8 73.8 0z"],"triangle-exclamation":[512,512,"M256 32c14.2 0 27.3 7.5 34.5 19.8l216 368c7.3 12.4 7.3 27.7 .2 40.1S486.3 480 472 480H40c-14.3 0-27.6-7.7-34.7-20.1s-7-27.8 .2-40.1l216-368C228.7 39.5 241.8 32 256 32zm0 128c-13.3 0-24 10.7-24 24V296c0 13.3 10.7 24 24 24s24-10.7 24-24V184c0-13.3-10.7-24-24-24zm32 224a32 32 0 1 0 -64 0 32 32 0 1 0 64 0z"],"circle-check":[512,512,"M256 512A256 256 0 1 0 256 0a256 256 0 1 0 0 512zM369 209L241 337c-9.4 9.4-24.6 9.4-33.9 0l-64-64c-9.4-9.4-9.4-24.6 0-33.9s24.6-9.4 33.9 0l47 47L335 175c9.4-9.4 24.6-9.4 33.9 0s9.4 24.6 0 33.9z"]};
document.querySelectorAll('i[data-ic]').forEach(i => { const d = ICONS[i.dataset.ic]; if (!d) return; const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'i'); s.setAttribute('viewBox', '0 0 ' + d[0] + ' ' + d[1]); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d[2]); s.appendChild(p); i.replaceWith(s); });
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const dec = v => { const s = v.toFixed(3); return s.startsWith('0.') ? s.slice(1) : s; };               // .005 style, as machinists write it
const inmm = (v, d = 2) => dec(v) + ' in (' + (v * IN).toFixed(d) + ' mm)';

/* ---------------- the lesson text ---------------- */
const D = { x: 2.0, y: 1.5, z: 3.0 };                                                 // the finished block, inches
const STEPS = [
  { n: 'Start', t: 'The rough block', tip: 'The rough block',
    d: ['This bar came off a saw. None of its six faces is flat, none is square to the next, and opposite faces are not parallel. The numbers below show how far off it is.',
      'The goal is a block ' + both(D.x) + ' by ' + both(D.y) + ' by ' + both(D.z) + ' with every face flat, every corner 90 degrees and opposite faces parallel.',
      'Saw the stock about .060 to .125 in (1.5 to 3 mm) over size in every direction, so each face has metal to clean up, and file the saw burrs off every edge.',
      'Check the setup: wipe the vise and parallels clean, sweep the fixed jaw with an indicator along X until it reads within .0005 in (0.013 mm) end to end, and tram the head if it can tilt.',
      'You will cut the six faces in a fixed order. Each new face is cut while an already finished face sits against the fixed jaw or on the parallels.'],
    w: 'Every later measurement and setup trusts the block. If it is a parallelogram, everything made from it is wrong by the same amount and nothing you do later can hide it. The fixed jaw and the parallels are flat and square, so the whole trick is passing their accuracy to the block one face at a time.',
    k: 'One chip under the block or on a jaw tilts it, and the error goes straight into the part. Wipe the jaws, the parallels and the block every time it comes out of the vise.',
    tools: 'Mill vise, a matched pair of parallels, a round rod about 1/4 in (6 mm), dead blow or soft hammer, file or deburring tool, dial test indicator, machinist square, micrometer or calipers, face mill.' },
  { n: '1', t: 'Face 1: clean up the top', tip: 'Face 1: clean up the top', face: 1,
    d: ['Pick the largest, flattest looking face to cut first.',
      'Set the block on the parallels so the cut clears the jaws but as much as possible is held in them.',
      'Lay the round rod between the moving jaw and the block. The sides are rough, so the rod gives the jaw one clean line to push on.',
      'Snug the vise, tap the block down with a dead blow hammer until neither parallel will slide, then tighten.',
      'Face mill face 1 until the whole top just cleans up. It does not have to be at any size yet.'],
    w: 'Face 1 only has to be flat. It becomes the first reference face, and every other face is cut square to it, directly or through another finished face.',
    k: 'Run the face mill a little off center rather than straight down the middle of the block. It cuts smoother and chatters less. Take a light last pass, about .005 in (0.13 mm), then deburr: a burr under the block would tilt it in the next step.' },
  { n: '2', t: 'Face 2: square to face 1', tip: 'Face 2: square to face 1', face: 2,
    d: ['Take the block out and wipe the jaws, the parallels and face 1 clean.',
      'Turn the block so face 1 is against the fixed jaw, the solid one that does not move.',
      'Put the rod between the moving jaw and the block, about halfway up the gripped area.',
      'Snug the vise, tap the block down onto the parallels, tighten, and mill face 2.'],
    w: 'Face 1 is flat and the fixed jaw is flat and square to the table, so face 1 lies tight against the jaw and the new top is cut square to it. The rod makes the moving jaw push straight at the block instead of tipping it off the fixed jaw.',
    k: 'Without the rod the moving jaw can roll the block on a high spot. The new face then comes out a degree or so out of square, and you will not notice until you check it.' },
  { n: '3', t: 'Face 3: parallel to face 1', tip: 'Face 3: parallel to face 1', face: 3,
    d: ['Turn the block over so finished face 1 sits flat on the parallels and face 2 is against the fixed jaw.',
      'The side at the moving jaw is still rough, so use the rod again.',
      'Tap down until the parallels are tight against face 1, then mill face 3.',
      'Rough to about .010 in (0.25 mm) over, measure, then finish to ' + both(D.y) + ' thick. Measure near all four corners: the readings should agree.'],
    w: 'Face 1 rests flat on a flat parallel, so the new top comes out parallel to it. Face 2 against the fixed jaw keeps the cut square as well.',
    k: 'Do not trust the handwheel dial alone. Take a light pass, measure, and only then take the last pass to size.' },
  { n: '4', t: 'Face 4: parallel to face 2', tip: 'Face 4: parallel to face 2', face: 4,
    d: ['Faces 1 and 3 are now flat and parallel to each other, so clamp across them. No rod is needed.',
      'Stand the block with face 2 on the parallels.',
      'Tap down, rough face 4 to about .010 in (0.25 mm) over, measure, then finish it to ' + both(D.x) + ' wide.'],
    w: 'Parallel faces are easy to clamp: the jaws grip squarely, so the block cannot rock. Face 2 flat on the parallels makes face 4 parallel to it, and being cut across the clamped faces it stays square to faces 1 and 3.',
    k: 'Both gripped faces must be clean and free of burrs. A burr on a clamped face is the same as a chip under the block.' },
  { n: '5', t: 'Face 5: the first end', tip: 'Face 5: the first end', face: 5,
    d: ['Stand the block on end, clamped on faces 1 and 3. Use short parallels so more of it is held in the jaws.',
      'The jaws hold faces 1 and 3, but the block can still lean along the jaws. Stand a machinist square on the parallels with its blade against face 2 and tap the top until no light shows.',
      'Then put a dial test indicator on the quill, touch face 2 and sweep it up and down with the quill or knee. Tap and sweep again until it reads within .0005 in (0.013 mm).',
      'Mill face 5 just until it cleans up.'],
    w: 'The jaws hold faces 1 and 3 square to the table, but nothing stops the block leaning sideways along the jaws. Setting face 2 upright with the square or indicator fixes that last direction, so the end is cut square to all four long faces.',
    k: 'A tall grip is springy, so keep the cut light. If the block is too long to stand up, clamp it flat with the end hanging past the side of the vise and cut the end with the side of an end mill instead.' },
  { n: '6', t: 'Face 6: the other end, to length', tip: 'Face 6: the other end', face: 6,
    d: ['Turn the block end for end so finished face 5 sits on the parallels.',
      'Clamp on faces 1 and 3 again and tap down until face 5 is tight on the parallels.',
      'Rough face 6 to about .010 in (0.25 mm) over, measure with a micrometer or calipers, then finish it to ' + both(D.z) + ' long.'],
    w: 'Face 5 flat on a parallel makes face 6 parallel to it. Face 5 is already square to the long faces, so sitting on it stands the block upright with no square needed.',
    k: 'Stop a few thousandths short, measure, then take the last cut. You cannot put metal back.' },
  { n: 'End', t: 'Check and finish', tip: 'Check and finish',
    d: ['Break all the sharp edges lightly with a file or a deburring tool.',
      'On a surface plate, stand the block against a machinist square and look for light at each corner, or sweep each face with an indicator on a height gauge.',
      'Measure each size in three places and compare them.',
      'Result: six flat faces, three pairs of parallel faces, every corner square.'],
    w: 'A real block is never perfect, but a careful job lands within about .001 to .002 in (0.03 to 0.05 mm) over its length. That is good enough to measure from, set up from and make parts from.',
    k: 'Deburr before you measure. A burr can add a thousandth to a reading.' }
];
const STEP_FACE = [0, 1, 2, 3, 4, 5, 6, 0];
const ROD_STEP = [false, true, true, true, false, false, false, false];
const PH = [.75, .75, .75, .75, .75, .4, .4, .75];                                    // parallel height for each step; ends stand on short ones

/* ---------------- the block: six planes (rough, tilted) and six clean planes ---------------- */
const AXI = { x: 0, y: 1, z: 2 }, FACE = { 1: ['y', 1], 2: ['x', 1], 3: ['y', -1], 4: ['x', -1], 5: ['z', 1], 6: ['z', -1] };
const N0 = { 1: [.05, 1, -.04], 3: [-.03, -1, -.065], 2: [1, .055, .035], 4: [-1, .02, -.05], 5: [.04, -.035, 1], 6: [-.035, .05, -1] };
const MARGIN = { 1: .1, 3: .14, 2: .12, 4: .1, 5: .14, 6: .1 };
const planes = {};
for (let f = 1; f <= 6; f++) {
  const [ax, s] = FACE[f], cn = new T.Vector3(); cn.setComponent(AXI[ax], s);
  const rn = new T.Vector3(...N0[f]).normalize(); let d = -1e9;
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) d = Math.max(d, rn.x * sx * D.x / 2 + rn.y * sy * D.y / 2 + rn.z * sz * D.z / 2);
  planes[f] = { clean: { n: cn, d: D[ax] / 2 }, over: { n: cn, d: D[ax] / 2 + .010 }, rough: { n: rn, d: d + MARGIN[f] } };
}
const pl = (f, clean) => clean[f] === 'r' ? planes[f].over : clean[f] ? planes[f].clean : planes[f].rough;   // 'r' = roughed to size plus .010
function det3(m){ return m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]); }
function solve3(a, b, c){ const M = [[a.n.x, a.n.y, a.n.z], [b.n.x, b.n.y, b.n.z], [c.n.x, c.n.y, c.n.z]], r = [a.d, b.d, c.d], d0 = det3(M), out = [];
  for (let j = 0; j < 3; j++){ const Mj = M.map((row, i) => row.map((v, k) => k === j ? r[i] : v)); out.push(det3(Mj) / d0); } return new T.Vector3(out[0], out[1], out[2]); }
const vi = (sx, sy, sz) => (sx > 0 ? 4 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 1 : 0);
function verts(clean){ const V = new Array(8);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) V[vi(sx, sy, sz)] = solve3(pl(sx > 0 ? 2 : 4, clean), pl(sy > 0 ? 1 : 3, clean), pl(sz > 0 ? 5 : 6, clean));
  return V; }
const CYC = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
function faceIdx(f){ const [ax, s] = FACE[f]; return CYC.map(([a, b]) => ax === 'y' ? vi(a, s, b) : ax === 'x' ? vi(s, a, b) : vi(a, b, s)); }
const FIDX = {}, FLIP = {}; for (let f = 1; f <= 6; f++) FIDX[f] = faceIdx(f);
{ const V0 = verts({ 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }); for (let f = 1; f <= 6; f++){ const q = FIDX[f].map(i => V0[i]), nrm = new T.Vector3().crossVectors(q[1].clone().sub(q[0]), q[3].clone().sub(q[0])); FLIP[f] = nrm.dot(planes[f].clean.n) < 0; } }
function volume(clean){ const V = verts(clean); let t = 0; for (let f = 1; f <= 6; f++){ const q = FIDX[f].map(i => V[i]); for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]]) t += Math.abs(q[a].dot(new T.Vector3().crossVectors(q[b], q[c]))) / 6; } return t; }

/* ---------------- scene ----------------
   Units are inches. Scene X = the machine's Y axis (column at -X, operator at +X), scene Z = the machine's X axis (the long table axis),
   scene Y = up. The vise jaws run along the table, fixed jaw toward the column, handle toward the operator. The table carries the vise
   and the block under a spindle that stays put, as on a real mill. */
const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.localClippingEnabled = true; gl.appendChild(renderer.domElement);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(34, 1, .1, 300), controls = new T.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = .12; controls.minDistance = 3; controls.maxDistance = 48; controls.maxPolarAngle = PI * .96; controls.zoomSpeed = .85; controls.rotateSpeed = .9;
scene.add(new T.HemisphereLight(0xdfe8ff, 0x232832, .7)); const sun = new T.DirectionalLight(0xffffff, .8); sun.position.set(8, 11, 5); scene.add(sun);
const rimL = new T.DirectionalLight(0x8fb0ff, .5); rimL.position.set(-6, 4, -8); scene.add(rimL);
const M = (color, metalness, roughness) => new T.MeshStandardMaterial({ color, metalness, roughness });
const MT = {
  steel: M(0xaab3c0, .2, .45), dark: M(0x3d4452, .4, .55), cast: M(0x4a586d, .3, .6), table: M(0x2a313d, .35, .7), slot: M(0x10141b, 0, 1), jaw: M(0x8a94a3, .25, .5),
  col: M(0x2a3342, .3, .7), body: M(0x5f6876, .55, .4), gold: M(0xd2a64a, .7, .35), rod: M(0xe0b34e, .75, .3), black: M(0x1a1e26, .3, .6), ind: M(0xc9ced6, .5, .35)
};
const mk = (g, m, x = 0, y = 0, z = 0, p) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); (p || scene).add(o); return o; };
const box = (w, h, d, m, x, y, z, p) => mk(new T.BoxGeometry(w, h, d), m, x, y, z, p), cyl = (r, h, m, x, y, z, p, seg = 32) => mk(new T.CylinderGeometry(r, r, h, seg), m, x, y, z, p);

const FIX_X = -1.3, PAR_TOP = .75, JAW_TOP = 1.55, ROD_R = .125, TABLE_Y = -3.2, JAW_HW = 3, VISE_END = 7.6;
const bed = new T.Group(); scene.add(bed);                                            // everything the table carries
// the table, its T-slots, and a handwheel at the operator's right
box(9.6, 2.2, 36, MT.table, .6, TABLE_Y - 1.1, 0, bed);
for (const x of [-2.4, .6, 3.6]) box(.72, .02, 36.01, MT.slot, x, TABLE_Y + .001, 0, bed);
{ const hw = new T.Group(); hw.position.set(.6, TABLE_Y - 1.1, 18.9); bed.add(hw); const rim = new T.Mesh(new T.TorusGeometry(1.6, .14, 10, 40), MT.dark); hw.add(rim);
  cyl(.35, .9, MT.dark, 0, 0, -.45, hw).rotation.x = PI / 2; for (let i = 0; i < 3; i++){ const s = box(.16, 1.5, .12, MT.dark, 0, 0, 0, hw); s.rotation.z = i * PI * 2 / 3; s.translateY(.75); }
  cyl(.13, .9, MT.black, 0, -1.6, .45, hw).rotation.x = PI / 2; }
// the vise: base, body with ways, fixed jaw casting, jaw plates with their screws, the screw and the handle
box(11.6, .6, 6.2, MT.cast, 2.05, TABLE_Y + .3, 0, bed);
box(9.4, 2.6, 5.2, MT.cast, 2.9, -1.3, 0, bed);
box(1.7, 4.15, 6.3, MT.cast, -2.65, (-2.6 + JAW_TOP) / 2, 0, bed);
box(.5, 1.62, 6, MT.jaw, FIX_X - .25, JAW_TOP / 2 - .04, 0, bed);
for (const z of [-1.9, 1.9]) cyl(.17, .03, MT.black, FIX_X - .002, .8, z, bed, 16).rotation.z = PI / 2;
const movJaw = new T.Group(); bed.add(movJaw);
box(.5, 1.62, 6, MT.jaw, .25, JAW_TOP / 2 - .04, 0, movJaw);
box(1.8, 2.05, 6.3, MT.cast, 1.4, JAW_TOP - 1.025, 0, movJaw);
for (const z of [-1.9, 1.9]) cyl(.17, .03, MT.black, .002, .8, z, movJaw, 16).rotation.z = PI / 2;
const screw = cyl(.3, 1, MT.dark, 3, -.25, 0, bed); screw.rotation.z = PI / 2;
cyl(.5, .7, MT.dark, VISE_END + .35, -.6, 0, bed, 6).rotation.z = PI / 2;
const handle = new T.Group(); handle.position.set(VISE_END + .9, -.6, 0); bed.add(handle);
box(.36, .36, 4.6, MT.dark, 0, 0, 1.6, handle); cyl(.24, 1, MT.black, .5, 0, 3.7, handle).rotation.z = PI / 2;
// parallels, the rod
const parA = box(.25, PAR_TOP, 6, MT.steel, 0, PAR_TOP / 2, 0, bed), parB = box(.25, PAR_TOP, 6, MT.steel, 0, PAR_TOP / 2, 0, bed);
const rod = cyl(ROD_R, 4.6, MT.rod, 0, 1, 0, bed, 20); rod.rotation.x = PI / 2; rod.visible = false;
// below the table: saddle and the machine bed (these do not move along the table)
box(11, 1.8, 15, MT.col, .6, TABLE_Y - 3.1, 0); box(15, 7, 22, MT.col, .2, TABLE_Y - 7.5, 0);
// the column behind the vise, with the slide the head rides on
const COL_FACE = -9.2;
box(7, 26, 9, MT.col, COL_FACE - 3.5, 2, 0); box(.5, 22, 5, MT.dark, COL_FACE + .25, 3, 0);
// the head: origin = the underside of the face mill
const cutter = new T.Group(); scene.add(cutter);
const fm = new T.Group(); cutter.add(fm);                                              // the face mill itself, rebuilt by the calculator
cyl(.55, 1.2, MT.dark, 0, .98, 0, cutter); cyl(.75, 1.7, MT.ind, 0, 2.4, 0, cutter); box(2.8, 3.2, 2.8, MT.cast, 0, 4.8, 0, cutter); cyl(1.05, 2.2, MT.col, 0, 7.5, 0, cutter);
const arm = box(1, 1.6, 2.2, MT.col, 0, 4.8, 0);                                     // unit length in X, stretched from the column to the head
const CUT_IDLE = 7.5;
let CUT_R = 1.25;
function buildCutter(dia, z){
  while (fm.children.length) { const o = fm.children.pop(); o.geometry.dispose(); }
  CUT_R = dia / 2; const r = CUT_R;
  cyl(r, .45, MT.body, 0, .27, 0, fm, 48); cyl(Math.max(.45, r * .5), .12, MT.dark, 0, .52, 0, fm, 32);
  for (let i = 0; i < z; i++){ const a = i / z * PI * 2; const ins = box(.34, .22, .26, MT.gold, Math.cos(a) * (r - .1), .11, Math.sin(a) * (r - .1), fm); ins.rotation.y = -a;
    const pk = box(.36, .3, .3, MT.black, Math.cos(a + .32) * (r - .18), .3, Math.sin(a + .32) * (r - .18), fm); pk.rotation.y = -a; }
}
buildCutter(2.5, 5);
cutter.position.set(0, CUT_IDLE, 0);

/* a machinist square and a dial test indicator, for setting the end-up block upright before face 5 is cut */
const sqG = new T.Group(); bed.add(sqG); sqG.visible = false;                         // origin: the blade's foot, touching face 2
box(1.2, .5, 2.4, MT.dark, 0, .25, 1.25, sqG);                                       // the beam, lying across both parallels
box(.14, 2.7, .1, MT.ind, 0, 1.35, .05, sqG);                                         // the blade, standing against the face
const IND_L = 3.4;                                                                    // stylus ball to the underside of the face mill
const indG = new T.Group(); cutter.add(indG); indG.visible = false;                   // origin: the stylus ball; hangs from a magnetic base on the quill
mk(new T.SphereGeometry(.06, 12, 8), MT.rod, 0, 0, 0, indG);
{ const s = cyl(.022, .5, MT.dark, 0, 0, .27, indG, 8); s.rotation.x = PI / 2; }
box(.3, .32, .5, MT.ind, 0, 0, .75, indG);
const dial = new T.Group(); dial.position.set(0, .5, .78); dial.rotation.y = PI / 2; indG.add(dial);   // dial face turned toward the operator
{ const c = cyl(.55, .26, MT.ind, 0, 0, 0, dial); c.rotation.x = PI / 2; const fc = cyl(.49, .02, M(0xf2f4f7, 0, .6), 0, 0, .135, dial); fc.rotation.x = PI / 2;
  for (let i = 0; i < 20; i++){ const a = i / 20 * PI * 2, t = box(.02, i % 5 ? .07 : .13, .01, MT.black, Math.sin(a) * .41, Math.cos(a) * .41, .15, dial); t.rotation.z = -a; } }
const needleP = new T.Group(); needleP.position.set(0, 0, .16); dial.add(needleP); box(.025, .4, .01, M(0xc23a30, .3, .5), 0, .16, 0, needleP);
cyl(.08, IND_L + 2.1, MT.ind, 0, .2 + (IND_L + 2.1) / 2, .78, indG, 12);
const magArm = box(.16, .16, 1, MT.ind, 0, IND_L + 2.3, 0, indG), magBase = box(.5, .7, .5, MT.black, 0, IND_L + 2.3, 0, indG);
function setArm(q){ const qs = q < .78 ? q + .75 : q - .75, a = Math.min(qs, .78), b = Math.max(qs, .78); magArm.scale.z = b - a + .08; magArm.position.z = (a + b) / 2; magBase.position.z = q < .78 ? qs + .25 : qs - .25; }  // q: the quill's center along the indicator's own Z

/* the block: two copies of the same polytope. A = before the cut (clipped to ahead of the cutter), B = after (clipped to behind it) */
const part = new T.Group(); bed.add(part);
function faceTex(n, fin){
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); let sd = n * 977 + (fin ? 5 : 0); const R = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  if (fin){ const g = x.createLinearGradient(0, 0, 256, 256); g.addColorStop(0, '#dfe5ec'); g.addColorStop(.5, '#c4ccd7'); g.addColorStop(1, '#d9dfe7'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    x.globalAlpha = .1; x.strokeStyle = '#6f7f96'; x.lineWidth = 1.2; for (let i = -6; i < 14; i++){ x.beginPath(); x.arc(i * 30, 128, 150, -.9, .9); x.stroke(); } x.globalAlpha = 1; }   // the swirl marks a face mill leaves
  else { x.fillStyle = '#5a544b'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 320; i++){ const g = 20 + R() * 50 | 0; x.fillStyle = 'rgba(' + (g + 6) + ',' + g + ',' + (g - 6) + ',' + (.16 + R() * .22) + ')'; x.fillRect(R() * 256, R() * 256, 10 + R() * 70, 2 + R() * 6); } }
  x.font = '700 150px Inter,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fin ? 'rgba(20,30,50,.30)' : 'rgba(255,255,255,.32)'; x.fillText(String(n), 128, 140);
  const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
const TEX = {}; for (let f = 1; f <= 6; f++) TEX[f] = { rough: faceTex(f, false), fin: faceTex(f, true) };
const clipA = new T.Plane(new T.Vector3(0, 0, 1), 0), clipB = new T.Plane(new T.Vector3(0, 0, -1), 1e6);
function matSet(clip){ const o = { rough: {}, fin: {} }; for (let f = 1; f <= 6; f++){
  o.rough[f] = new T.MeshStandardMaterial({ map: TEX[f].rough, side: T.DoubleSide, roughness: .85, metalness: .25, clippingPlanes: [clip] });
  o.fin[f] = new T.MeshStandardMaterial({ map: TEX[f].fin, side: T.DoubleSide, roughness: .4, metalness: .15, clippingPlanes: [clip] }); } return o; }
function makePoly(ms){
  const g = new T.Group(), mesh = {};
  for (let f = 1; f <= 6; f++){ const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3));
    geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(FLIP[f] ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1]), 2)); geo.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new T.Mesh(geo, ms.rough[f]); m.frustumCulled = false; g.add(m); mesh[f] = m; }
  return { g, update(clean){ const V = verts(clean); for (let f = 1; f <= 6; f++){ const m = mesh[f], a = m.geometry.attributes.position; FIDX[f].forEach((vx, i) => a.setXYZ(i, V[vx].x, V[vx].y, V[vx].z)); a.needsUpdate = true; m.geometry.computeVertexNormals(); m.material = clean[f] ? ms.fin[f] : ms.rough[f]; } } };
}
const polyA = makePoly(matSet(clipA)), polyB = makePoly(matSet(clipB)); part.add(polyA.g, polyB.g); polyA.g.visible = false;

/* chips: a small pool of flakes thrown off the cutter while it is in the cut */
const chipGeo = new T.BoxGeometry(.06, .015, .1), chips = [];
for (let i = 0; i < 70; i++){ const c = mk(chipGeo, MT.steel); c.visible = false; chips.push({ m: c, v: new T.Vector3(), life: 0 }); }
let chipOn = false, chipAcc = 0;
function chipTick(dt){
  if (chipOn && !RM){ chipAcc += dt * 90; while (chipAcc > 1){ chipAcc--; const c = chips.find(c => c.life <= 0); if (!c) break; const a = Math.random() * PI * 2;
    c.m.position.set(cutter.position.x + Math.cos(a) * CUT_R, cutter.position.y + .05, cutter.position.z + Math.sin(a) * CUT_R); c.v.set(Math.cos(a + PI / 2) * 4 + Math.cos(a), 1.5 + Math.random() * 2, Math.sin(a + PI / 2) * 4 + Math.sin(a)); c.life = .7 + Math.random() * .4; c.m.visible = true; } }
  chips.forEach(c => { if (c.life <= 0) return; c.life -= dt; c.v.y -= 14 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 12; c.m.rotation.y += dt * 9;
    if (c.m.position.y < TABLE_Y) { c.m.position.y = TABLE_Y; c.v.set(0, 0, 0); } if (c.life <= 0) c.m.visible = false; });
}

/* ---------------- state, poses, tweens ---------------- */
const qz = a => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), a * PI / 180), qx = a => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), a * PI / 180);
const Q = [qz(0), qz(0), qz(90), qz(180), qz(270), qx(-90).multiply(qz(270)), qx(90).multiply(qz(270)), qz(0)];
const S = { step: 0, clean: {}, cutDone: false, busy: false, gen: 0, P: null, jawX: 3, labels: true, v0: 0, upright: false, ind: false, pass: 0, swept: false };
function poseOf(k, clean){
  const ph = PH[k];
  let q = Q[k], V = verts(clean).map(v => v.clone().applyQuaternion(q));
  { // gravity and the parallels: the underside is the plane through the four lowest corners, and the block settles so that plane lies level on the parallels
    const lw = V.slice().sort((a, b) => a.y - b.y).slice(0, 4), n0 = new T.Vector3().crossVectors(lw[1].clone().sub(lw[0]), lw[2].clone().sub(lw[0])).normalize(); if (n0.y < 0) n0.negate();
    if (k < 4 && n0.y > .9 && n0.y < .99999){   /* from step 4 on the jaws grip two finished parallel faces, so the block cannot rock across them */ q = new T.Quaternion().setFromUnitVectors(n0, new T.Vector3(0, 1, 0)).multiply(q); V = verts(clean).map(v => v.clone().applyQuaternion(q)); } }
  let mnx = 1e9, mxx = -1e9, mny = 1e9, mxy = -1e9, mnz = 1e9, mxz = -1e9;
  V.forEach(v => { mnx = Math.min(mnx, v.x); mxx = Math.max(mxx, v.x); mny = Math.min(mny, v.y); mxy = Math.max(mxy, v.y); mnz = Math.min(mnz, v.z); mxz = Math.max(mxz, v.z); });
  const P = { q, t: new T.Vector3(FIX_X - mnx, ph - mny, -(mnz + mxz) / 2), w: mxx - mnx, h: mxy - mny, zl: mxz - mnz, parTop: ph, ph };
  // the parallels rise to touch the crooked underside (the block does not float above them)
  const low = V.slice().sort((a, b) => a.y - b.y).slice(0, 4), a0 = low[0], nrm = new T.Vector3().crossVectors(low[1].clone().sub(a0), low[2].clone().sub(a0)).normalize(); if (nrm.y < 0) nrm.negate();
  if (nrm.y > .5){ const cx = P.w / 2, h = parHalf(P.w); let top = 1e9;
    for (const px of [cx - h, cx + h]) for (const ex of [-.125, .125]) for (const zz of [mnz, mxz]){ const vx = px + ex + mnx; top = Math.min(top, ph - mny + a0.y - (nrm.x * (vx - a0.x) + nrm.z * (zz - a0.z)) / nrm.y); }
    P.parTop = lim(top, ph, ph + .6); }
  return P;
}
const parHalf = w => Math.min(.45, Math.max(.15, w / 2 - .2));
const anims = []; const tw = (dur, fn) => new Promise(res => anims.push({ t: 0, dur: Math.max(.001, RM ? dur * .35 : dur), fn, res, gen: S.gen }));
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2, lerp = (a, b, p) => a + (b - a) * p;
const live = g => g === S.gen;
function setJaw(x, P){ S.jawX = x; movJaw.position.x = x; const x0 = x + 2.3, L = Math.max(.1, VISE_END - x0); screw.scale.y = L; screw.position.x = x0 + L / 2;
  handle.rotation.x = -x * 2.2;                                                                                   // the handle turns as the jaw moves
  const cx = P ? FIX_X + P.w / 2 : 0, h = P ? parHalf(P.w) : .4; parA.position.x = cx - h; parB.position.x = cx + h; const pt = P && P.parTop ? P.parTop : PAR_TOP; parA.scale.y = parB.scale.y = pt / PAR_TOP; parA.position.y = parB.position.y = pt / 2; }
const closedX = (P, k) => FIX_X + P.w + (ROD_STEP[k] ? 2 * ROD_R : 0);
function putRod(P, k){ rod.visible = !!ROD_STEP[k] && k > 0; const ph = P.ph || PAR_TOP; rod.position.set(FIX_X + P.w + ROD_R, ph + (Math.min(P.h + ph, JAW_TOP) - ph) / 2, 0); }
const banner = t => { const b = $('banner'); if (t){ b.textContent = t; b.classList.add('on'); } else b.classList.remove('on'); };
const leanQ = a => new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), a * PI / 180);                  // the block leaning along the jaws (about scene X)

/* ---------------- the page: texts, checks, buttons ---------------- */
function angOf(a, b){ return Math.acos(lim(a.dot(b), -1, 1)) * 180 / PI; }
function checks(clean){
  const n = f => pl(f, clean).n, neg = v => v.clone().negate(), rows = [], V = verts(clean);
  const add = (name, dev) => rows.push({ name, dev });
  add('Faces 1 and 3 parallel', angOf(n(1), neg(n(3)))); add('Faces 2 and 4 parallel', angOf(n(2), neg(n(4)))); add('Faces 5 and 6 parallel', angOf(n(5), neg(n(6))));
  add('Face 1 square to face 2', Math.abs(angOf(n(1), n(2)) - 90)); add('Face 1 square to face 5', Math.abs(angOf(n(1), n(5)) - 90)); add('Face 2 square to face 5', Math.abs(angOf(n(2), n(5)) - 90));
  const rg = ax => { const v = []; for (const s1 of [-1, 1]) for (const s2 of [-1, 1]) { const p = ax === 'x' ? [vi(1, s1, s2), vi(-1, s1, s2)] : ax === 'y' ? [vi(s1, 1, s2), vi(s1, -1, s2)] : [vi(s1, s2, 1), vi(s1, s2, -1)]; v.push(V[p[0]].getComponent(AXI[ax]) - V[p[1]].getComponent(AXI[ax])); } return [Math.min(...v), Math.max(...v)]; };
  return { rows, sizes: [['Thickness, faces 1 to 3', rg('y'), D.y], ['Width, faces 2 to 4', rg('x'), D.x], ['Length, faces 5 to 6', rg('z'), D.z]] };
}
function drawChecks(clean){
  const c = checks(clean); let h = '';
  c.rows.forEach(r => { const ok = r.dev < .005, per = Math.tan(r.dev * PI / 180); h += '<div class="row' + (ok ? ' ok' : '') + '"><span>' + r.name + '</span><b>' + (ok ? '0.00° OK' : r.dev.toFixed(1) + '°') + '</b>' + (ok ? '' : '<i>about ' + dec(per) + ' in per in (' + (per * IN).toFixed(2) + ' mm per 25.4 mm) off</i>') + '</div>'; });
  c.sizes.forEach(([nm, [lo, hi], want]) => { const even = hi - lo < .0005, mid = (lo + hi) / 2, ok = even && Math.abs(mid - want) < .0005;
    h += '<div class="row sz' + (ok ? ' ok' : '') + '"><span>' + nm + '</span><b>' + (even ? both(mid) : f3(lo) + ' to ' + f3(hi) + ' in') + '</b>' + (ok ? '' : even ? '<i>even all over, ' + dec(mid - want) + ' in (' + ((mid - want) * IN).toFixed(2) + ' mm) over size</i>' : '<i>' + (lo * IN).toFixed(1) + ' to ' + (hi * IN).toFixed(1) + ' mm, it changes across the block</i>') + '</div>'; });
  const rem = S.v0 - volume(clean); h += '<div class="row sz"><span>Metal removed so far</span><b>' + rem.toFixed(2) + ' in³ (' + (rem * 16.387).toFixed(1) + ' cm³)</b><i>turned into chips</i></div>';
  $('chkRows').innerHTML = h;
}
function drawStep(){
  const k = S.step, st = STEPS[k];
  $('sTitle').textContent = k > 0 && k < 7 ? 'Step ' + k + ' of 6: ' + st.t : st.t;
  $('sDo').innerHTML = st.d.map(s => '<li>' + s + '</li>').join(''); $('sWhy').textContent = st.w; $('sWarn').textContent = st.k;
  $('toolsBlk').style.display = st.tools ? '' : 'none'; if (st.tools) $('sTools').textContent = st.tools;
  [...$('steps').children].forEach((b, i) => { b.classList.toggle('cur', i === k); b.classList.toggle('ok', i < k); b.setAttribute('aria-current', i === k ? 'step' : 'false'); });
  buttons(); drawChecks(S.clean); calc();
}
const SIZE = { 3: D.y, 4: D.x, 6: D.z }, LEAVE = .010;                                // faces that set a size: rough to .010 over, measure, then finish
const NEEDS_UP = k => k === 5;                                                         // the first end has to be set upright before it is cut
function buttons(){
  const k = S.step, f = STEP_FACE[k], b = S.busy;
  $('prev').disabled = b || k === 0; $('next').disabled = b || k === 7 || (f > 0 && !S.cutDone);
  const m = $('mill'); m.style.display = f ? '' : 'none'; m.disabled = b || S.cutDone || (NEEDS_UP(k) && !S.upright); $('millT').textContent = S.cutDone ? 'Face ' + f + ' done' : SIZE[f] ? (S.pass ? 'Finish face ' : 'Rough face ') + f : 'Mill face ' + f;
  const w = $('swp'); w.style.display = k === 0 ? '' : 'none'; w.disabled = b || S.swept; $('swpT').textContent = S.swept ? 'Jaw is true' : 'Sweep the jaw';
  const u = $('upr'); u.style.display = NEEDS_UP(k) ? '' : 'none'; u.disabled = b || S.upright; $('uprT').textContent = S.upright ? 'Upright' : 'Set upright';
  [...$('steps').children].forEach(c => c.disabled = b); $('reset').disabled = b;
}
STEPS.forEach((s, i) => { const b = document.createElement('button'); b.textContent = s.n; b.dataset.tip = s.tip; b.setAttribute('aria-label', s.tip); b.addEventListener('click', () => goStep(i)); $('steps').appendChild(b); });

/* ---------------- the moves ---------------- */
async function goStep(k){
  const g = ++S.gen; anims.length = 0; S.busy = true; S.step = k; S.cutDone = false; S.upright = k !== 5; S.ind = false; S.pass = 0; banner(''); chipOn = false; indG.visible = false; sqG.visible = false;
  S.clean = {}; for (let f = 1; f <= 6; f++) S.clean[f] = (k === 7) || f < k; polyB.update(S.clean); polyA.g.visible = false; clipB.constant = 1e6; bed.position.z = 0; bed.position.x = 0; indG.rotation.y = 0; dial.rotation.y = PI / 2; drawStep();
  const first = !S.P, Pprev = S.P, kk = Math.max(k, 1), P = k === 7 ? { q: Q[7], t: new T.Vector3(.5, 4.2, 0), w: Pprev ? Pprev.w : 2, h: 2, zl: 3, ph: PAR_TOP, parTop: PAR_TOP } : poseOf(kk, S.clean);
  if (k === 5) P.q = leanQ(LEAN).multiply(P.q);                                        // stood on end, it is not yet upright along the jaws
  cutter.position.set(FIX_X + (k === 7 ? 1 : P.w / 2), CUT_IDLE, 0);
  if (first || !Pprev){ part.position.copy(P.t); part.quaternion.copy(P.q); S.P = P; setJaw(closedX(P, kk) + 1.8, P); rod.visible = false; S.busy = false; buttons(); return; }
  banner('Opening the vise'); rod.visible = false;
  const a = S.jawX, openPrev = Math.max(a, FIX_X + Pprev.w + 1.8); await tw(.35, p => setJaw(lerp(a, openPrev, ease(p)), Pprev)); if (!live(g)) return;
  const same = part.quaternion.angleTo(P.q) < 1e-3 && part.position.distanceTo(P.t) < 1e-3;
  if (!same){ banner(k === 7 ? 'Taking the block out' : 'Turning the block'); const q0 = part.quaternion.clone(), p0 = part.position.clone(), jx0 = S.jawX, jx1 = k === 7 ? jx0 : closedX(P, kk) + 1.8, lift = k === 7 ? 0 : 2.6;
    await tw(1.25, p => { const e = ease(p); part.quaternion.slerpQuaternions(q0, P.q, e); part.position.lerpVectors(p0, P.t, e); part.position.y += Math.sin(p * PI) * lift; setJaw(lerp(jx0, jx1, e), k === 7 ? Pprev : Object.assign({}, P, { parTop: lerp(Pprev.parTop || PAR_TOP, P.parTop || PAR_TOP, e) })); }); if (!live(g)) return; }
  S.P = P;
  if (k !== 7 && k !== 0){ banner('Closing the vise'); putRod(P, kk); const x0 = S.jawX; await tw(.45, p => setJaw(lerp(x0, closedX(P, kk), ease(p)), P)); if (!live(g)) return; }
  banner(''); S.busy = false; buttons();
}
/* setting the end-up block upright: a square gets it close, then a dial test indicator swept up face 2 gets it exact */
function face2Z(y){ const q = part.quaternion, n = planes[2].clean.n.clone().applyQuaternion(q), p0 = planes[2].clean.n.clone().multiplyScalar(planes[2].clean.d).applyQuaternion(q).add(part.position);
  const x = cutter.position.x; return (n.dot(p0) - n.x * x - n.y * y) / n.z; }                        // where face 2 is, along the jaws, at height y (table coordinates)
const LEAN = 1.2, LEAN2 = .15;                                                         // degrees: as stood up, and after the square
function showRead(v){ needleP.rotation.z = -lim(v / .02, -1.2, 1.2) * PI; const z = Math.abs(v) < 5e-5, a = z ? '.0000' : Math.abs(v).toFixed(4).replace(/^0/, ''); return (z ? '' : v > 0 ? '+' : '-') + a + ' in (' + (z ? '0.000' : (v * IN).toFixed(3)) + ' mm)'; }   // a test indicator reads in ten-thousandths
async function upright(){
  const k = S.step; if (S.busy || S.cutDone || S.upright || k !== 5) return; const g = ++S.gen; S.busy = true; S.ind = true; buttons();
  const P = S.P, yb = P.parTop, yt = P.parTop + P.h, cx = cutter.position.x;
  const tap = async (deg, dur) => { const q0 = part.quaternion.clone(), q1 = leanQ(deg).multiply(q0.clone()), z0 = part.position.z;
    await tw(dur, p => { const e = ease(p); part.quaternion.slerpQuaternions(q0, q1, e); part.position.z = z0 + Math.sin(p * PI * 3) * .012 * (1 - p); if (sqG.visible) sqG.position.z = face2Z(yb); }); part.position.z = z0; };
  // 1. the square
  banner('Standing a square on the parallels against face 2'); sqG.visible = true; const zs = face2Z(yb);
  await tw(.6, p => sqG.position.set(cx, yb, zs + (1 - ease(p)) * 1.6)); if (!live(g)) return;
  const gap = face2Z(yb + 2.6) - face2Z(yb);
  banner('Light shows at the top of the blade: face 2 leans out about ' + dec(gap) + ' in (' + (gap * IN).toFixed(2) + ' mm). Tapping the top in'); await tw(1.4, () => {}); if (!live(g)) return;
  await tap(-(LEAN - LEAN2), .9); if (!live(g)) return;
  banner('No light shows now. Good to a square, so check it with the indicator');
  await tw(.6, p => sqG.position.z = zs + ease(p) * 1.8); if (!live(g)) return; sqG.visible = false;
  // 2. the indicator, on a magnetic base on the quill; moving the head sweeps it up and down face 2
  const y1 = yt - .35, y0 = yb + .35; indG.rotation.y = 0; dial.rotation.y = PI / 2;
  const ride = (y, off) => { cutter.position.y = y + IND_L; const z = face2Z(y) + (off || 0); indG.position.set(0, -IND_L, z - cutter.position.z); setArm(cutter.position.z - z); };
  indG.visible = true; banner('Bringing the indicator down to the top of face 2');
  const cy0 = cutter.position.y; await tw(.8, p => { const e = ease(p); ride(lerp(cy0 - IND_L, y1, e), .25); }); if (!live(g)) return;
  await tw(.35, p => ride(y1, .25 * (1 - ease(p)))); if (!live(g)) return;
  let zero = face2Z(y1); banner('Indicator set to zero at the top. Sweeping down');
  await tw(1.6, p => { const y = lerp(y1, y0, ease(p)); ride(y); banner('Sweeping down face 2: ' + showRead(face2Z(y) - zero)); }); if (!live(g)) return;
  const r = face2Z(y0) - zero; banner('Reads ' + showRead(r) + ' at the bottom: the top still leans out. Tapping it in'); await tw(1.2, () => {}); if (!live(g)) return;
  await (async () => { const q0 = part.quaternion.clone(), q1 = leanQ(-LEAN2).multiply(q0.clone());
    await tw(.9, p => { part.quaternion.slerpQuaternions(q0, q1, ease(p)); ride(y0); banner('Tapping: ' + showRead(face2Z(y0) - zero)); }); })(); if (!live(g)) return;
  zero = face2Z(y0); banner('Zeroed at the bottom. Sweeping back up');
  await tw(1.4, p => { const y = lerp(y0, y1, ease(p)); ride(y); banner('Sweeping up face 2: ' + showRead(face2Z(y) - zero)); }); if (!live(g)) return;
  banner('Within .0005 in (0.013 mm) top to bottom. The block is upright'); await tw(1, () => {}); if (!live(g)) return;
  await tw(.35, p => ride(y1, .25 * ease(p))); if (!live(g)) return;
  const cy1 = cutter.position.y; await tw(.7, p => { cutter.position.y = lerp(cy1, CUT_IDLE, ease(p)); }); if (!live(g)) return;
  indG.visible = false; S.ind = false; P.q = part.quaternion.clone(); S.upright = true; banner(''); S.busy = false; buttons();
}
/* sweeping the fixed jaw: empty the vise, touch the jaw plate with the indicator and run the table end to end */
const SKEW0 = .0012, SKEW1 = .0002;                                                    // inches out over the jaw's sweep, before and after tapping the vise
async function sweepJaw(){
  if (S.busy || S.step !== 0 || S.swept) return; const g = ++S.gen; S.busy = true; S.ind = true; buttons();
  const P = S.P, home = part.position.clone(), aside = new T.Vector3(6.45, home.y - P.ph + .01, 0);                                             // set the block down on the vise body, past the moving jaw
  banner('Taking the block out: sweep the jaw with the vise empty');
  await tw(1, p => { const e = ease(p); part.position.lerpVectors(home, aside, e); part.position.y += Math.sin(p * PI) * 2.2; }); if (!live(g)) return;
  const Y = 1.1, L = 2.6, cxI = FIX_X + 2.4, q = cxI - FIX_X;                         // sweep height, half the sweep, where the quill sits
  indG.rotation.y = PI / 2; dial.rotation.y = -PI / 2; indG.visible = true; setArm(q);
  const ride = (zj, off, skew) => { cutter.position.x = cxI; indG.position.set(FIX_X + (off || 0) - cxI, -IND_L, 0); bed.position.z = -zj; return skew * (L - zj) / (2 * L); };
  const cx0 = cutter.position.x, cy0 = cutter.position.y; banner('Indicator on the quill. Bringing it down to the fixed jaw');
  await tw(.9, p => { const e = ease(p); cutter.position.x = lerp(cx0, cxI, e); cutter.position.y = lerp(cy0, Y + IND_L, e); ride(lerp(0, L, e), .3); cutter.position.x = lerp(cx0, cxI, e); }); if (!live(g)) return;
  await tw(.35, p => ride(L, .3 * (1 - ease(p)))); if (!live(g)) return;
  banner('Zeroed at one end. Running the table along X');
  await tw(2, p => { const zj = lerp(L, -L, ease(p)); const r = ride(zj, 0, SKEW0); banner('Sweeping the fixed jaw: ' + showRead(r)); }); if (!live(g)) return;
  banner('Reads ' + showRead(SKEW0) + ' over ' + (2 * L).toFixed(1) + ' in (' + (2 * L * IN).toFixed(0) + ' mm). Loosen one vise bolt, tap that end with a dead blow, snug it'); await tw(1.6, () => {}); if (!live(g)) return;
  await tw(.7, p => { const r = SKEW0 + (SKEW1 - SKEW0) * ease(p); ride(-L, 0, 0); showRead(r); bed.position.x = Math.sin(p * PI * 3) * .01 * (1 - p); }); bed.position.x = 0; if (!live(g)) return;
  banner('Sweeping back');
  await tw(2, p => { const zj = lerp(-L, L, ease(p)); const r = SKEW1 * (zj + L) / (2 * L); ride(zj, 0, 0); banner('Sweeping the fixed jaw: ' + showRead(SKEW1 - r)); }); if (!live(g)) return;
  banner('Within ' + showRead(SKEW1).replace('+', '') + ' end to end. Tighten both bolts and sweep once more'); await tw(1.3, () => {}); if (!live(g)) return;
  await tw(.35, p => ride(L, .3 * ease(p))); if (!live(g)) return;
  await tw(.9, p => { const e = ease(p); cutter.position.y = lerp(Y + IND_L, CUT_IDLE, e); bed.position.z = -L * (1 - e); cutter.position.x = lerp(cxI, FIX_X + P.w / 2, e); }); if (!live(g)) return;
  indG.visible = false; indG.rotation.y = 0; dial.rotation.y = PI / 2; S.ind = false;
  banner('Putting the block back');
  await tw(1, p => { const e = ease(p); part.position.lerpVectors(aside, home, e); part.position.y += Math.sin(p * PI) * 2.2; }); if (!live(g)) return;
  S.swept = true; banner(''); S.busy = false; buttons();
}
async function mill(){
  const k = S.step, f = STEP_FACE[k]; if (!f || S.busy || S.cutDone || (NEEDS_UP(k) && !S.upright)) return; const g = ++S.gen; S.busy = true; buttons();
  const rough = !!SIZE[f] && S.pass === 0, after = Object.assign({}, S.clean); after[f] = rough ? 'r' : true; const P = S.P;
  // where the finished face will be, in table coordinates
  const wv = verts(after).map(v => v.clone().applyQuaternion(P.q).add(part.position)); const cutY = Math.max(...wv.map(v => v.y)), zs = wv.map(v => v.z), z0 = Math.min(...zs) - CUT_R - .3, z1 = Math.max(...zs) + CUT_R + .3;
  polyA.update(S.clean); polyB.update(after); polyA.g.visible = true; clipA.normal.set(0, 0, 1); clipB.normal.set(0, 0, -1); clipA.constant = 0; clipB.constant = 0;
  const xs = wv.map(v => v.x), cx = (Math.min(...xs) + Math.max(...xs)) / 2, wid = Math.max(...xs) - Math.min(...xs), off = lim(CUT_R - wid / 2 - .1, 0, .22);  // a little off center
  const bz = r => { bed.position.z = -r; };                                            // the table moves so the cutter sits at r along the block
  banner('Moving the table so the cutter clears the end');
  const cx0 = cutter.position.x; await tw(.7, p => { const e = ease(p); bz(lerp(0, z0, e)); cutter.position.x = lerp(cx0, cx - off, e); }); if (!live(g)) return;
  banner('Bringing the cutter down to depth'); const y0 = CUT_IDLE;
  await tw(.6, p => { cutter.position.y = lerp(y0, cutY, ease(p)); }); if (!live(g)) return;
  banner((rough ? 'Roughing face ' + f + ' to .010 in (0.25 mm) over size' : SIZE[f] ? 'Finish pass on face ' + f + ', .010 in (0.25 mm) deep' : 'Milling face ' + f) + ': the table feeds the block under the cutter'); chipOn = true;
  await tw(2.8, p => bz(lerp(z0, z1, p))); chipOn = false; if (!live(g)) return;
  banner('Raising the cutter and bringing the table back');
  await tw(.5, p => { cutter.position.y = lerp(cutY, CUT_IDLE, ease(p)); }); if (!live(g)) return;
  S.clean = after; polyB.update(S.clean); polyA.g.visible = false; clipB.constant = 1e6;
  await tw(.6, p => bz(lerp(z1, 0, ease(p)))); if (!live(g)) return;
  if (rough){ S.pass = 1; const sz = SIZE[f] + LEAVE;
    banner('Measuring: ' + sz.toFixed(4) + ' in (' + (sz * IN).toFixed(3) + ' mm) at all four corners. Take the last .0100 in (0.254 mm)'); S.busy = false; drawStep(); return; }
  S.cutDone = true; S.busy = false; banner(SIZE[f] ? 'Measures ' + SIZE[f].toFixed(4) + ' in (' + (SIZE[f] * IN).toFixed(3) + ' mm). Face ' + f + ' is done' : ''); drawStep();
}
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const tg = e.target && e.target.tagName; if (tg === 'INPUT' || tg === 'SELECT' || tg === 'TEXTAREA') return;
  const b = e.key === 'ArrowRight' ? $('next') : e.key === 'ArrowLeft' ? $('prev') : (e.key === 'm' || e.key === 'M') ? $('mill') : (e.key === 'u' || e.key === 'U') ? $('upr') : (e.key === 's' || e.key === 'S') ? $('swp') : null;
  if (b && !b.disabled && b.style.display !== 'none') { e.preventDefault(); b.click(); } });
$('mill').addEventListener('click', mill); $('upr').addEventListener('click', upright); $('swp').addEventListener('click', sweepJaw); $('next').addEventListener('click', () => goStep(Math.min(7, S.step + 1))); $('prev').addEventListener('click', () => goStep(Math.max(0, S.step - 1)));
$('reset').addEventListener('click', () => { S.swept = false; goStep(0); });

/* ---------------- speeds and feeds ---------------- */
// Starting points for face milling, from typical catalog ranges. sfm = surface feet per minute, cl = chip load in per tooth,
// doc = a roughing depth a rigid knee mill can usually take, k = unit power, hp per in³/min at the spindle.
const MATS = {
  al:  { n: '6061-T6 aluminum',        c: { sfm: 1000, cl: .005, doc: .100 }, h: { sfm: 300, cl: .004, doc: .080 }, k: .3 },
  ms:  { n: '1018 mild steel',         c: { sfm: 650,  cl: .005, doc: .080 }, h: { sfm: 90,  cl: .004, doc: .050 }, k: 1.0 },
  ph:  { n: '4140 prehard, 28 to 32 HRC', c: { sfm: 450, cl: .004, doc: .060 }, h: { sfm: 55, cl: .003, doc: .040 }, k: 1.4 },
  ss:  { n: '304 stainless',           c: { sfm: 400,  cl: .004, doc: .050 }, h: { sfm: 50,  cl: .003, doc: .030 }, k: 1.5 },
  br:  { n: '360 brass',               c: { sfm: 800,  cl: .005, doc: .080 }, h: { sfm: 200, cl: .004, doc: .060 }, k: .7 },
  ci:  { n: 'Gray cast iron',          c: { sfm: 500,  cl: .006, doc: .080 }, h: { sfm: 65,  cl: .004, doc: .050 }, k: .9 }
};
const cMat = $('cMat'); Object.entries(MATS).forEach(([k, m]) => { const o = document.createElement('option'); o.value = k; o.textContent = m.n; cMat.appendChild(o); });
const CF = ['cMat', 'cTool', 'cDia', 'cZ', 'cMax', 'cHp'], LS = 'sqblock-calc-v1';
try { const sv = JSON.parse(localStorage.getItem(LS) || 'null'); if (sv) CF.forEach(id => { if (sv[id] !== undefined && $(id)) $(id).value = sv[id]; }); } catch (e) {}
const num = (id, d, a, b) => { const v = parseFloat($(id).value); return isFinite(v) ? lim(v, a, b) : d; };
let lastCut = '';
function calc(){
  const m = MATS[$('cMat').value] || MATS.al, tl = $('cTool').value === 'h' ? 'h' : 'c', t = m[tl];
  const dia = num('cDia', 2.5, .5, 8), z = Math.round(num('cZ', 5, 1, 16)), mx = num('cMax', 4200, 100, 30000), hp = num('cHp', 2, .25, 50);
  const key = dia + '/' + z; if (key !== lastCut){ lastCut = key; buildCutter(lim(dia, .75, 5), lim(z, 1, 16)); }
  const rpmIdeal = t.sfm * 12 / (PI * dia), rpm = Math.min(rpmIdeal, mx), sfm = rpm * PI * dia / 12, ipm = rpm * z * t.cl;
  const k = S.step, wid = k > 0 && k < 7 && S.P ? S.P.w : D.x, len = k > 0 && k < 7 && S.P ? S.P.zl : D.z, passes = Math.ceil(wid / (dia * .8) - 1e-9);
  const mrr = Math.min(wid, dia) * t.doc * ipm, need = mrr * m.k / .8, docFit = .8 * hp * .8 / (m.k * Math.min(wid, dia) * ipm);
  const tsec = (len + dia) / ipm * 60 * passes;
  const row = (a, b, i, cls) => '<div class="row' + (cls ? ' ' + cls : '') + '"><span>' + a + '</span><b>' + b + '</b>' + (i ? '<i>' + i + '</i>' : '') + '</div>';
  let h = row('Spindle speed', Math.round(rpm) + ' rpm', rpm < rpmIdeal - 1 ? 'Your machine tops out at ' + Math.round(mx) + ' rpm. The ideal is ' + Math.round(rpmIdeal) + ' rpm, so the feed drops with it.' : '', 'sz');
  h += row('Table feed', ipm.toFixed(1) + ' in/min (' + Math.round(ipm * IN) + ' mm/min)', '', 'sz');
  h += row('Chip load', dec(t.cl) + ' in per insert (' + (t.cl * IN).toFixed(2) + ' mm)', '', 'sz');
  h += row('Surface speed', Math.round(sfm) + ' ft/min (' + Math.round(sfm * .3048) + ' m/min)', '', 'sz');
  h += row('Roughing depth', 'up to ' + inmm(t.doc), need > hp * .8 ? 'That needs about ' + need.toFixed(1) + ' hp (' + (need * .7457).toFixed(1) + ' kW). Your ' + hp + ' hp machine can take about ' + inmm(Math.max(.005, docFit)) + ' at this feed.' : 'About ' + need.toFixed(1) + ' hp (' + (need * .7457).toFixed(1) + ' kW) at that depth.', need > hp * .8 ? 'warn' : 'sz');
  h += row('Finish pass', '.005 to .010 in (0.13 to 0.25 mm)', 'Leave it for the last pass on each face, and on faces 3, 4 and 6 measure before it.', 'sz');
  h += row('This face', inmm(wid) + ' wide', passes > 1 ? 'The cutter is too small to cover it in one pass: plan on ' + passes + ' passes, overlapping each by about 1/4 of the cutter. The 3D shows one pass.' : 'One pass covers it. A cutter about 1.3 to 1.5 times the width cuts best. One pass takes about ' + Math.round(tsec) + ' s.', passes > 1 ? 'warn' : 'sz');
  $('cOut').innerHTML = h; $('cDiaMm').textContent = '(' + (dia * IN).toFixed(1) + ' mm)';
  try { const sv = {}; CF.forEach(id => sv[id] = $(id).value); localStorage.setItem(LS, JSON.stringify(sv)); } catch (e) {}
}
CF.forEach(id => { $(id).addEventListener('input', calc); $(id).addEventListener('change', calc); });

/* ---------------- camera views, labels, resize ---------------- */
// the operator stands at +X, facing the column
const VIEWS = { iso: [[19.5, 13.5, 16.5], [-1, 3.4, 0]], close: [[6.6, 4.9, 4.4], [-.2, 1.9, 0]], end: [[-.1, 2.6, 11.5], [-.1, 1.5, 0]], top: [[-.09, 15, 0], [-.1, 0, 0]], front: [[13, 5.2, 0], [-.4, 2.2, 0]] };
let goal = null, zr = null, zg = null;                           // zr: the camera's distance now, zg: where a zoom is heading
const easeC = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, camOff = new T.Vector3(), camU0 = new T.Vector3(), camU1 = new T.Vector3(), camQ = new T.Quaternion(), camQ0 = new T.Quaternion();
/* A view button glides the camera there: the aim point slides across while the camera swings around it on an arc,
   eased in and out, so it never jumps or cuts through the machine. */
function view(k, snap){ const v = VIEWS[k], p = new T.Vector3(...v[0]), t = new T.Vector3(...v[1]);
  if (snap || RM){ camera.position.copy(p); controls.target.copy(t); goal = null; zr = zg = null; }
  else { const p0 = camera.position.clone(), t0 = controls.target.clone(); goal = { p0, t0, p, t, u: 0, dur: Math.min(1.3, .75 + p0.distanceTo(p) / 60) }; }
  document.querySelectorAll('#views [data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k))); }
const clampZ = z => Math.min(controls.maxDistance, Math.max(controls.minDistance, z));
/* Every camera move eases. Orbit and pan glide to a stop (damping that holds the same feel at any frame rate), and the
   wheel or a pinch sets where the zoom is heading while the camera slides there over a short moment. */
function camStep(dt){
  controls.dampingFactor = RM ? 1 : 1 - Math.exp(-dt * 6);
  if (!goal && zr !== null && !RM){ camOff.subVectors(camera.position, controls.target); const d = camOff.length();
    if (d > 1e-6){ if (Math.abs(d - zr) > 1e-5) zg = clampZ(zg * d / zr); const z = zg + (zr - zg) * Math.exp(-dt * 9); camera.position.copy(controls.target).addScaledVector(camOff.divideScalar(d), z); } }
  controls.update();
  if (goal){ goal.u = Math.min(1, goal.u + dt / goal.dur); const e = easeC(goal.u);
    controls.target.lerpVectors(goal.t0, goal.t, e);
    camU0.subVectors(goal.p0, goal.t0); camU1.subVectors(goal.p, goal.t); const r = lerp(camU0.length(), camU1.length(), e);
    camQ.setFromUnitVectors(camU0.normalize(), camU1.normalize()); camQ0.identity().slerp(camQ, e);
    camera.position.copy(controls.target).addScaledVector(camU0.applyQuaternion(camQ0), r); camera.lookAt(controls.target);
    if (goal.u >= 1) goal = null; }
  zr = camera.position.distanceTo(controls.target); if (goal || zg === null || RM) zg = zr;
}
document.querySelectorAll('#views [data-view]').forEach(b => b.addEventListener('click', () => view(b.dataset.view)));
['pointerdown', 'wheel'].forEach(ev => renderer.domElement.addEventListener(ev, () => { goal = null; }, { passive: true }));   // a hand on the view takes over at once
$('lbBtn').addEventListener('click', () => { S.labels = !S.labels; $('lbBtn').setAttribute('aria-pressed', String(S.labels)); document.querySelectorAll('.lb').forEach(l => l.classList.toggle('off', !S.labels)); });
const onBed = v => v.add(bed.position);
const LBL = [['Fixed jaw', () => onBed(new T.Vector3(FIX_X - .5, JAW_TOP + .2, -2.6)), () => true], ['Moving jaw', () => onBed(new T.Vector3(S.jawX + .9, JAW_TOP + .2, -2.6)), () => true],
  ['Parallels', () => onBed(new T.Vector3(FIX_X + (S.P ? S.P.w / 2 : 1), (S.P ? S.P.parTop : PAR_TOP) * .5, 3.2)), () => true],
  ['Rod', () => onBed(new T.Vector3(rod.position.x, rod.position.y + .35, 2.5)), () => rod.visible], ['Face mill', () => new T.Vector3(cutter.position.x + CUT_R + .2, cutter.position.y + .25, cutter.position.z), () => !indG.visible],
  ['Indicator', () => indG.localToWorld(new T.Vector3(0, .9, 1.1)), () => indG.visible], ['Square', () => sqG.localToWorld(new T.Vector3(0, 2.9, 0)), () => sqG.visible], ['Vise handle', () => onBed(new T.Vector3(VISE_END + 1, -.2, 3.6)), () => true]];
const lbEls = LBL.map(l => { const e = document.createElement('div'); e.className = 'lb'; e.textContent = l[0]; $('labels').appendChild(e); return e; });
const fit = () => { const w = Math.max(10, gl.clientWidth), h = Math.max(10, gl.clientHeight); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w / h < .8 ? 48 : w / h < 1.3 ? 40 : 34; camera.updateProjectionMatrix(); };
new ResizeObserver(fit).observe(gl); addEventListener('resize', fit); fit();

let tPrev = performance.now(); const spinQ = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
function loop(t){
  const dt = Math.min(.05, (t - tPrev) / 1000); tPrev = t;
  for (let i = anims.length - 1; i >= 0; i--){ const a = anims[i]; if (a.gen !== S.gen){ anims.splice(i, 1); continue; } a.t += dt; const p = Math.min(1, a.t / a.dur); try { a.fn(p); } catch (e) { console.error(e); } if (p >= 1){ anims.splice(i, 1); a.res(); } }
  if (S.step === 7 && !S.busy && !RM) part.quaternion.premultiply(spinQ.setFromAxisAngle(UP, dt * .7));
  if ((cutter.position.y < CUT_IDLE - .01 || chipOn) && !S.ind) fm.rotation.y -= dt * 18;          // the spindle runs while the cutter is down
  chipTick(dt);
  const x1 = cutter.position.x - 1.4, L = Math.max(.3, x1 - COL_FACE - .5); arm.scale.x = L; arm.position.set(COL_FACE + .5 + L / 2, cutter.position.y + 4.8, 0);
  camStep(dt); renderer.render(scene, camera);
  const w = gl.clientWidth, h = gl.clientHeight; LBL.forEach((l, i) => { const e = lbEls[i], v = l[1]().project(camera), show = l[2]() && v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05; e.style.visibility = show ? '' : 'hidden'; e.style.opacity = (.5 - v.y / 2) * h > h - 78 ? 0 : ''; e.style.transform = 'translate(' + ((v.x + 1) / 2 * w).toFixed(1) + 'px,' + ((1 - v.y) / 2 * h).toFixed(1) + 'px) translate(-50%,-50%)'; });
  requestAnimationFrame(loop);
}
S.v0 = volume({}); view('iso', true); goStep(0); requestAnimationFrame(loop);
window.__sq = { S, goStep, mill, upright, sweepJaw, face2Z, checks, volume, scene, camera, part, cutter, bed, verts, planes, STEPS, renderer, calc, indG, view, controls };
})();
/* how the Shop Tool Sim brings a tool in and out (js/shell.js), and that this one is up (js/stabilize.js) */
(function(){
  const b = document.body, wait = ms => new Promise(r => setTimeout(r, ms));
  window.__toolFx = { out: () => { b.classList.remove('up'); return wait(500); }, in: () => { b.classList.add('up'); return wait(500); } };
  requestAnimationFrame(() => requestAnimationFrame(() => { b.classList.add('up'); window.__phase = 'ready'; }));
})();
