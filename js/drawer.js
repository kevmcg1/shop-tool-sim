/* Tool drawer, in 3D: a shop drawer with a foam insert. Each hand tool lies in its own cutout (cut from the same outline the tool is built from).
   Click a tool, in the picture or in the list, to lift it out of the foam and read how it is used and what not to do with it.
   To add a tool: add a row to TOOLS (name, stations or outline, how it is built, text). The drawer and the foam grow by one row. window.__drawer is the test handle. 1 scene unit = 1 inch. */
(function () {
  'use strict';
  const T = THREE, $ = id => document.getElementById(id);
  const PITCH = 1.6, W = 11.6, FOAM_T = .5, RED_T = .2;

  /* ---------------- the tools ---------------- */
  // a screwdriver is a body of revolution: stations [x, radius]; the hole in the foam follows the same stations
  const SD_HANDLE = [[0, .0], [.03, .16], [.1, .23], [.3, .27], [.8, .26], [1.3, .215], [1.8, .255], [2.0, .24], [2.15, .13], [2.2, .09]];
  const steel = (c, m, r) => new T.MeshStandardMaterial({ color: c, metalness: m == null ? .9 : m, roughness: r == null ? .3 : r });
  const rubber = c => new T.MeshStandardMaterial({ color: c, metalness: .05, roughness: .6, envMapIntensity: .45 });
  const lathe = (st, mat) => { const g = new T.LatheGeometry(st.map(p => new T.Vector2(p[1], p[0])), 48); g.rotateZ(-Math.PI / 2); return new T.Mesh(g, mat); };
  const add = (par, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); par.add(m); return m; };
  const alongX = g => { g.rotateZ(Math.PI / 2); return g; };

  function screwdriver(g, color, tip){
    g.add(lathe(SD_HANDLE, rubber(color)));
    // a black band at the butt and a chrome ferrule where the shaft enters
    add(g, alongX(new T.CylinderGeometry(.165, .165, .12, 40)), rubber(0x15171a), .06, 0, 0);
    add(g, alongX(new T.CylinderGeometry(.115, .125, .22, 40)), steel(0xcfd4dc, 1, .2), 2.26, 0, 0);
    const sh = add(g, alongX(new T.CylinderGeometry(.075, .075, 2.1, 32)), steel(0xc8cdd5, 1, .22), 3.3, 0, 0);
    if (tip === 'flat'){ add(g, new T.BoxGeometry(.3, .03, .3), steel(0xb9bec6, 1, .3), 4.5, 0, 0); }
    else { add(g, alongX(new T.CylinderGeometry(.03, .075, .32, 32)).rotateZ(Math.PI), steel(0x2a2d31, .5, .5), 4.52, 0, 0); }
    return sh;
  }
  function wrenchPlan(){ return [[0.12, -.17], [3.5, -.22], [3.95, -.5], [3.95, -.66], [4.3, -.66], [4.3, -.55], [5.05, -.5], [5.1, -.22], [4.3, -.22], [4.3, .2], [5.1, .2], [5.05, .5], [4.5, .55], [3.95, .5], [3.5, .22], [.12, .17], [0, .08], [0, -.08]]; }
  function tapePlan(){ const p = [], r = .2; [[1.35 - r, -.6 + r, -90], [1.35 - r, .6 - r, 0], [r, .6 - r, 90], [r, -.6 + r, 180]].forEach(c => { for (let j = 0; j <= 5; j++){ const a = (c[2] + j * 18) * Math.PI / 180; p.push([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)]); } }); return p; }
  function pliersPlan(){ return [[5.15, -.67], [5.15, -.24], [3.9, -.05], [3.9, .05], [5.15, .24], [5.15, .67], [4.4, .55], [3.5, .35], [3.1, .3], [2.4, .5], [.1, .73], [0, .7], [0, .4], [.1, .38], [2.9, .04], [2.9, -.04], [.1, -.38], [0, -.4], [0, -.7], [.1, -.73], [2.4, -.5], [3.1, -.3], [3.5, -.35], [4.4, -.55]]; }
  function ratchetPlan(){ const p = [[0, -.19], [4.5, -.19]]; for (let j = 0; j <= 14; j++){ const a = (-141 + j * 282 / 14) * Math.PI / 180; p.push([4.85 + .45 * Math.cos(a), .45 * Math.sin(a)]); } return p.concat([[4.5, .19], [0, .19]]); }
  function comboPlan(){                                              // a box end on the left (a ring), a long handle, an open end on the right
    const p = []; for (let j = 0; j <= 16; j++){ const a = (-65 - j * 230 / 16) * Math.PI / 180; p.push([.5 + .5 * Math.cos(a), .5 * Math.sin(a)]); }
    return p.concat([[3.7, .17], [3.95, .5], [4.5, .55], [5.05, .5], [5.1, .22], [4.3, .22], [4.3, -.2], [5.1, -.2], [5.05, -.5], [4.5, -.55], [3.95, -.5], [3.7, -.17]]);
  }
  function area(p){ let a = 0; for (let i = 0; i < p.length; i++){ const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }
  function offsetPoly(p, m){                                         // grow a polygon outward by m (mitered corners)
    const s = area(p) > 0 ? 1 : -1, n = p.length, out = [];
    for (let i = 0; i < n; i++){
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
      const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - b[0], c[1] - b[1]], l1 = Math.hypot(e1[0], e1[1]) || 1, l2 = Math.hypot(e2[0], e2[1]) || 1;
      const n1 = [s * e1[1] / l1, -s * e1[0] / l1], n2 = [s * e2[1] / l2, -s * e2[0] / l2], d = 1 + n1[0] * n2[0] + n1[1] * n2[1];
      out.push([b[0] + (n1[0] + n2[0]) / d * m, b[1] + (n1[1] + n2[1]) / d * m]);
    }
    return out;
  }
  function revPlan(st){ const up = st.map(p => [p[0], -p[1]]), dn = st.slice().reverse().map(p => [p[0], p[1]]); return up.concat(dn); }
  const SD_PLAN = (tipW) => revPlan(SD_HANDLE.concat([[2.25, .09], [4.35, .09], [4.7, tipW]]));

  const DESC = {"flat":["A steel shank with a flat, chisel-shaped blade and a grip handle.","Drives and removes slotted screws. Use one whose blade fills the slot, and never use it as a pry bar or chisel."],"phillips":["A screwdriver with a pointed cross-shaped tip, made in sizes #0 to #3.","Drives and removes cross-head (Phillips) screws. The tip is made to cam out at high torque so the screw is not over-tightened."],"wrench":["A wrench with one fixed jaw and one jaw that slides on a worm screw.","Turns nuts and bolt heads of many sizes. Close the jaw snug on the flats and pull toward the moving jaw."],"allen":["A bent bar of hex-shaped steel, with a long arm and a short arm.","Turns socket head cap screws and set screws. The short arm gives reach into the socket, the long arm gives torque."],"combo":["A wrench with a box (ring) end on one side and an open end on the same size on the other.","Box end for breaking a nut loose and a full grip on all six flats; open end for fast work where the box end cannot slip over."],"hammer":["A steel head on a handle, with a flat striking face and a curved claw.","The face drives nails and strikes punches; the claw pulls nails out. Grip near the end of the handle and swing from the elbow."],"tape":["A flexible, marked steel blade that coils into a spring-loaded case, with a hook on the end.","Measures length and distance. The hook slides to account for its own thickness, so inside and outside measurements both read true."],"pliers":["Two jaws on a pivot with two positions, one for small work and one for large.","Grips, holds, pulls and bends small parts and wire. Not for turning hardened nuts, which round off the corners."],"ratchet":["A handle with a gear inside that turns a square drive in one direction, with a socket that fits over a nut.","Tightens and loosens bolts and nuts quickly: swing the handle one way to turn the nut and back the other way without removing the socket."],"deadblow":["A hammer with a hollow urethane head filled with steel shot, on a rubber-gripped handle.","Hits without bouncing back, so it seats parts, taps work down onto parallels and sets a vise without marring the surface. Use it, not a steel hammer, on finished work."],"deburr":["A knurled handle with a swivel holder and a thin hooked blade on a steel shank.","Breaks and cleans the sharp edge and burr left on a cut, drilled or milled part. Drag the blade along the edge with light pressure; the swivel lets it follow the edge."],"radius":["A set of thin steel leaves on one pivot, each with a different radius ground on its end.","Checks the radius of a rounded corner or fillet. Hold a leaf against the edge in good light: when no light shows between them, that leaf is the radius."],"allenin":["A set of L-shaped hex keys in fractional inch sizes, from 1/16 to 1/4, nested from small to large.","Turns socket head cap screws and set screws with inch sizes. Pick the key that fills the socket with no play."],"allenmm":["A set of L-shaped hex keys in millimeter sizes, from 1.5 to 8, nested from small to large.","Turns socket head cap screws and set screws with metric sizes. Never mix inch and metric keys: they are close but they round the socket."],"vise":["A small precision vise: a ground steel body with a slot, a fixed jaw, a sliding jaw, and a screw with a knurled knob.","Holds a small part square and still so you can measure, inspect or grind it. Close the jaws until the part is snug, no tighter."],"pin":["A hardened steel plug with a handle and a pin at each end: a GO pin and a slightly larger NO-GO pin.","Checks a drilled or reamed hole against its size tolerance. The GO pin must enter freely and the NO-GO pin must not enter."],"fold":["A set of hex keys that fold out of a case, like the blades of a pocketknife.","Turns socket head cap screws and set screws. Pick the key that fills the socket with no play, and unfold it all the way before you turn."],"clamp":["Two flat steel jaws held by two screws. Turning the screws brings the jaws together while keeping them parallel.","Clamps parts together, or to a plate or fixture, while you drill, weld or lay out. Tighten both screws evenly so the jaws stay parallel."]};
  let viseMv = null, viseHd = null, foldKeys = [], clampMv = null, clampSc = [];
  /* L-key sets: each key lies flat, long arm along x, short arm along -z, nested like the keys of a long-arm set in its roll */
  const LK = { allenin: { af: [1/16, 5/64, 3/32, 1/8, 5/32, 3/16, 7/32, 1/4], k: 1.25 }, allenmm: { af: [1.5/25.4, 2/25.4, 2.5/25.4, 3/25.4, 4/25.4, 5/25.4, 6/25.4, 8/25.4], k: 1.25 } };
  const lkSet = id => { const q = LK[id], out = []; let z = 0, pr = 0; q.af.forEach((a, i) => { const r = a / 2 * q.k; z += i ? pr + r + .07 : 0; out.push({ r, z, ll: 1.6 + i * .27 }); pr = r; }); const w = out[out.length - 1].z; out.forEach(o => { o.z -= w / 2; o.ls = o.z - out[0].z + out[0].r + .12; }); return out; };
  const lkR = o => o.r + .01;
  const lkPlan = id => { const k = lkSet(id), zl = k[0].z - k[0].r - .06, zr = k[k.length - 1].z + k[k.length - 1].r + .06; return [[0, zl], [3.6, zl], [3.6, zr], [0, zr]]; };
  function lkBuild(g, id, band){ const m = steel(0x1c1e22, .55, .42), bd = steel(band, .3, .5), Z = Math.PI / 2;
    lkSet(id).forEach(o => { add(g, new T.CylinderGeometry(o.r, o.r, o.ll, 6).rotateZ(Z), m, o.ll / 2, 0, o.z); add(g, new T.CylinderGeometry(o.r, o.r, o.ls, 6).rotateX(Z), m, o.ll, 0, o.z - o.ls / 2); add(g, new T.SphereGeometry(o.r * 1.02, 12, 10), m, o.ll, 0, o.z); add(g, new T.CylinderGeometry(o.r * 1.18, o.r * 1.18, .07, 6).rotateZ(Z), bd, .3, 0, o.z); }); }
  const TOOLS = [
    { id: 'flat', name: 'Flat-head screwdriver', sub: 'Slotted screws', L: 4.7, rest: .26, plan: () => SD_PLAN(.15), build: g => screwdriver(g, 0xe0a020, 'flat'),
      how: ['Pick a blade that fills the slot: as wide as the slot and as thick as the slot is narrow. A narrow blade chews the slot and slips out.', 'Seat the tip all the way in the slot, and keep the shaft in line with the screw.', 'Push in as you turn. Counterclockwise loosens, clockwise tightens.', 'Do not use it as a pry bar, a chisel or a punch. The tip chips and the shaft bends.'] },
    { id: 'phillips', name: 'Phillips screwdriver', sub: 'Cross-head screws', L: 4.7, rest: .26, plan: () => SD_PLAN(.07), build: g => screwdriver(g, 0xc8302a, 'phillips'),
      how: ['Match the size to the screw (#0 small electronics, #1, #2 most shop screws, #3 large). The tip should fill the cross with no wobble.', 'Seat the tip fully in the cross, in line with the screw, and press firmly.', 'Turn with steady pressure. A Phillips tip is made to slip out under high torque, so a worn tip or too little push strips the head.', 'If the cross is already damaged, use a new tip or a screw extractor; do not keep forcing it.'] },
    { id: 'wrench', name: 'Adjustable wrench', sub: 'Nuts and bolt heads', L: 5.1, rest: .09, plan: wrenchPlan,
      build: g => {
        const sh = new T.Shape(); wrenchPlan().forEach((p, i) => i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])); sh.closePath();
        const geo = new T.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2);
        add(g, geo, steel(0xaab0ba, .8, .5), 0, -.06, 0);
        add(g, new T.CylinderGeometry(.16, .16, .22, 36).rotateX(Math.PI / 2), steel(0x8d939d, .9, .4), 4.12, .0, -.6);
      },
      how: ['Open the jaws a little wider than the nut, slip them on square, then roll the thumbwheel until the jaws are snug with no play.', 'Pull the handle toward you instead of pushing, so the solid jaw takes the load and the movable jaw does not spread.', 'If it slips, close the jaws tighter first. Never add a pipe to the handle, and never hammer on it.', 'Use a box-end wrench or a socket on tight fasteners. An adjustable wrench is for light work and rounds off a worn bolt head.'] },
    { id: 'allen', name: 'Hex key (Allen key)', sub: 'Socket head screws', L: 3.5, rest: .1, plan: () => [[0, -.65], [3.5, -.65], [3.5, .65], [3.3, .65], [3.3, -.45], [0, -.45]],
      build: g => { const m = steel(0x2b2e33, .6, .45);
        add(g, alongX(new T.CylinderGeometry(.1, .1, 3.5, 6)), m, 1.75, 0, -.55); add(g, new T.CylinderGeometry(.1, .1, 1.2, 6).rotateX(Math.PI / 2), m, 3.4, 0, .05); add(g, new T.SphereGeometry(.1, 16, 12), m, 3.4, 0, -.55); },
      how: ['Pick the size that fits the socket snugly. A loose key rounds the corners of the socket. If a key rocks, try the next size down before you force anything.', 'Push the short arm all the way into the socket before you turn. A key that is only part way in wears out the socket.', 'Use the long arm for speed and the short arm for the last bit of torque. Clockwise tightens, counterclockwise loosens. Pull the key toward you instead of pushing, so a slip does not drive your knuckles into the part.', 'Do not slip a pipe over the key for more leverage. It breaks the key or rounds the socket.'] },
    { id: 'allenin', name: 'Hex key set, inch', sub: 'Fractional sizes, 1/16 to 1/4', L: 3.6, rest: lkR(lkSet('allenin').pop()), plan: () => lkPlan('allenin'),
      build: g => lkBuild(g, 'allenin', 0x3a7bd5),
      how: ['Pick the key that fills the socket with no play. A loose key rounds the socket. If a key rocks, try the next size down before you force anything.','Push the short arm all the way into the socket. Use the long arm for speed, and the short arm for the last bit of torque.','Pull the key toward you instead of pushing, so a slip does not drive your knuckles into the part. Never slip a pipe over the key.','Keep the set in order. Check each key by eye: a key with rounded corners rounds the socket, so replace it.'] },
    { id: 'allenmm', name: 'Hex key set, metric', sub: 'Millimeter sizes, 1.5 to 8', L: 3.6, rest: lkR(lkSet('allenmm').pop()), plan: () => lkPlan('allenmm'),
      build: g => lkBuild(g, 'allenmm', 0xd5483a),
      how: ['Pick the key that fills the socket with no play. A loose key rounds the socket. If a key rocks, try the next size down before you force anything.','Push the short arm all the way into the socket. Use the long arm for speed, and the short arm for the last bit of torque.','Pull the key toward you instead of pushing, so a slip does not drive your knuckles into the part. Never slip a pipe over the key.','Keep the set in order. Check each key by eye: a key with rounded corners rounds the socket, so replace it.'] },
    { id: 'combo', name: 'Combination wrench', sub: 'Box end and open end', L: 5.1, rest: .09, plan: comboPlan,
      build: g => {
        const sh = new T.Shape(); comboPlan().forEach((p, i) => i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])); sh.closePath();
        const hp = new T.Path(); for (let k = 0; k < 6; k++){ const a = k * Math.PI / 3 + Math.PI / 6; k ? hp.lineTo(.5 + .27 * Math.cos(a), .27 * Math.sin(a)) : hp.moveTo(.5 + .27 * Math.cos(a), .27 * Math.sin(a)); } hp.closePath(); sh.holes.push(hp);
        const geo = new T.ExtrudeGeometry(sh, { depth: .12, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2);
        add(g, geo, steel(0xaab0ba, .8, .5), 0, -.06, 0); },
      how: ['It has an open end and a box end of the same size. Use the box end first: it grips all six corners, so it rounds the bolt head less.', 'Use the open end when the box end cannot drop over the bolt, such as a nut in the middle of a long bolt or a fitting on a line.', 'Make sure the wrench sits square and fully on the flats, then pull the handle toward you. Do not push with an open palm in case it slips.', 'Do not extend the handle with a pipe or hammer on it. A worn or wrong size wrench rounds the flats.'] },
    { id: 'hammer', name: 'Claw hammer', sub: 'Driving and pulling nails', L: 4.9, rest: .17, plan: () => [[0, -.17], [4.2, -.2], [4.2, -.65], [4.8, -.65], [4.8, .55], [4.2, .55], [4.2, .2], [0, .17]],
      build: g => {
        const hs = [[0, .0], [.02, .15], [.3, .17], [2, .13], [3.6, .12], [4.3, .15], [4.45, .0]]; g.add(lathe(hs, rubber(0xb98b4f)));
        const hd = new T.Group(); hd.position.set(4.5, 0, 0); g.add(hd); const m = steel(0x8d939d, .9, .35);
        const pr = [[-.45, .1], [-.3, .19], [-.1, .27], [.35, .27], [.4, .24], [.5, .24], [.55, 0]];
        const hg = new T.LatheGeometry(pr.map(p => new T.Vector2(p[1], p[0])), 40); hg.rotateX(Math.PI / 2); hd.add(new T.Mesh(hg, m));
        const cs = new T.Shape(); [[-.24, .35], [-.2, .5], [-.05, .65], [-.015, .6], [0, .45], [.015, .6], [.05, .65], [.2, .5], [.24, .35]].forEach((p, i) => i ? cs.lineTo(p[0], p[1]) : cs.moveTo(p[0], p[1])); cs.closePath();
        const cg = new T.ExtrudeGeometry(cs, { depth: .16, bevelEnabled: false }); cg.rotateX(-Math.PI / 2); add(hd, cg, m, 0, -.08, 0); },
      how: ['Hold the handle near the end, not up by the head. You get more control and a harder swing for the same effort.', 'Start the nail with light taps, with your eyes on the nail head. Then swing from the elbow and let the weight of the head do the work. Hit the nail square so it does not bend.', 'To pull a nail, slide the claw under the head and roll the hammer back. A block under the hammer head gives more leverage and saves the surface.', 'Wear safety glasses. Never strike hardened steel, a chisel or another hammer face; chips can fly off. Throw out a hammer with a loose or cracked head.'] },
    { id: 'tape', name: 'Tape measure', sub: 'Length and distance', L: 1.35, rest: .01, plan: tapePlan,
      build: g => {
        const sh = new T.Shape(); tapePlan().forEach((p, i) => i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])); sh.closePath();
        const mk2 = (d, col) => { const geo = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); return new T.Mesh(geo, rubber(col)); };
        g.add(mk2(.2, 0x1a1c20)); const top = mk2(.3, 0xe8b923); top.position.y = .2; g.add(top);
        add(g, new T.BoxGeometry(.15, .05, .3), rubber(0x1a1c20), .9, .53, 0); add(g, new T.BoxGeometry(.03, .1, .4), steel(0x9aa0a8, .9, .4), -.005, .28, 0); },
      how: ['Hook the end over the edge of the work and pull the case along the part. The hook slides in and out by its own thickness, so an outside measurement and an inside measurement both read true.', 'Pull the tape out straight and keep it tight. A sagging tape reads long.', 'Read the mark at the edge of the case. For an inside measurement add the case length printed on the case. Press the lock to hold the reading.', 'Let the tape go back slowly. A fast snap-back can cut your fingers, bend the hook or crack the case.'] },
    { id: 'pliers', name: 'Slip-joint pliers', sub: 'Gripping, holding and bending', L: 5.15, rest: .14, plan: pliersPlan,
      build: g => {
        const half = (sg, yOff) => { const h = new T.Group(); h.position.set(3.2, yOff, 0); g.add(h); const sm = steel(0xaab0ba, .85, .4);
          const strip = (x0, z0, x1, z1, w0, w1, d, y, mat) => { const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, sh = new T.Shape();
            [[x0 + nx * w0 / 2, z0 + nz * w0 / 2], [x1 + nx * w1 / 2, z1 + nz * w1 / 2], [x1 - nx * w1 / 2, z1 - nz * w1 / 2], [x0 - nx * w0 / 2, z0 - nz * w0 / 2]].forEach((p, i) => i ? sh.lineTo(p[0] - 3.2, -p[1]) : sh.moveTo(p[0] - 3.2, -p[1])); sh.closePath();
            const geo = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .018, bevelSize: .018, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2); add(h, geo, mat, 0, y, 0); };
          const hp = [[0, -.66], [1.15, -.7], [2.1, -.42], [3.2, 0]].map(p => [p[0], p[1] * sg]), rg = rubber(0xc8302a);
          for (let k = 0; k < 3; k++) strip(hp[k][0], hp[k][1], hp[k + 1][0], hp[k + 1][1], .3, .3, .13, -.065, sm); strip(3.2, 0, 5.1, .45 * sg, .64, .42, .13, -.065, sm);
          strip(hp[0][0], hp[0][1], hp[1][0], hp[1][1], .42, .42, .2, -.1, rg); strip(hp[1][0], hp[1][1], hp[2][0], hp[2][1], .42, .4, .2, -.1, rg);
          [1, 2].forEach(k => add(h, new T.CylinderGeometry(.15, .15, .13, 20), sm, hp[k][0] - 3.2, 0, hp[k][1])); add(h, new T.CylinderGeometry(.21, .21, .2, 20), rg, hp[1][0] - 3.2, 0, hp[1][1]);
          add(h, new T.CylinderGeometry(.32, .32, .13, 32), sm, 0, 0, 0);
          const tm = steel(0x70767f, .9, .45); for (let k = 0; k < 9; k++){ const t = .1 + k * .1, w = .64 - .22 * t; add(h, new T.BoxGeometry(.07, .15, .05), tm, t * 1.9, 0, .45 * sg * t - sg * w / 2 + sg * .02); }
          return h; };
        g.userData.halves = [half(1, .065), half(-1, -.065)];
        add(g, new T.CylinderGeometry(.07, .07, .36, 20), steel(0x6a707a, .9, .35), 3.2, 0, 0); },
      how: ['Use pliers to grip, hold and bend. Do not use them to turn nuts and bolts: a wrench fits the flats, pliers chew the corners.', 'Open the jaws a little wider than the work, close them square on it and squeeze. Put the work deep in the jaws, near the pivot, for the strongest hold.', 'Pull or twist with your wrist. Do not rock the pliers back and forth, which wears the jaws.', 'Do not cut hardened wire with the gripping jaws, and do not use them on live wiring unless the handles are rated for it. Keep the pivot clean and lightly oiled.'] },
    { id: 'ratchet', name: 'Ratchet and socket', sub: 'Fast turning of bolts and nuts', L: 5.3, rest: .17, plan: ratchetPlan,
      build: g => { const c = steel(0xc9ced6, 1, .22);
        add(g, alongX(new T.CylinderGeometry(.17, .17, 4.5, 32)), c, 2.3, 0, 0); add(g, new T.CylinderGeometry(.42, .42, .3, 40), c, 4.85, 0, 0);
        add(g, new T.BoxGeometry(.3, .07, .1), steel(0x1a1c20, .5, .5), 4.85, .185, .38);
        add(g, new T.CylinderGeometry(.3, .3, .4, 6).rotateY(Math.PI / 6), steel(0x7b828c, .9, .3), 4.85, .35, 0); add(g, new T.CylinderGeometry(.2, .2, .01, 6).rotateY(Math.PI / 6), steel(0x08090a, .2, .8), 4.85, .551, 0); },
      how: ['Pick a socket that fits the bolt head exactly. A 6-point socket grips the flats and is the one for tight fasteners. Push it all the way on.', 'Set the direction with the switch on the head. The ratchet turns the fastener one way and clicks freely the other way, so you swing back without lifting the tool off.', 'Pull the handle toward you with steady force. Keep your wrist straight and do not push with an open palm in case it slips.', 'A ratchet is for speed. Use a breaker bar or a torque wrench for the final tightening or for a stuck bolt, and never hammer the handle or slip a pipe over it.'] },
    { id: 'deadblow', name: 'Dead blow hammer', sub: 'Striking without rebound', L: 4.3, rest: .38, plan: () => [[0, -.13], [3.5, -.13], [3.5, -.87], [4.3, -.87], [4.3, .87], [3.5, .87], [3.5, .13], [0, .13]],
      build: g => { const body = rubber(0xd9531e), blk = rubber(0x16181c), grip = rubber(0x1d2024), st = steel(0x8d949e, .9, .35);
        add(g, alongX(new T.CylinderGeometry(.11, .11, 3.4, 28)), grip, 1.7, 0, 0); add(g, alongX(new T.CylinderGeometry(.15, .12, .18, 28)), blk, .09, 0, 0);
        for (let i = 0; i < 9; i++) add(g, alongX(new T.TorusGeometry(.115, .02, 8, 24)), blk, .45 + i * .26, 0, 0).rotation.y = Math.PI / 2;
        add(g, alongX(new T.CylinderGeometry(.17, .17, .34, 24)), st, 3.45, 0, 0);
        add(g, new T.CylinderGeometry(.38, .38, 1.5, 40).rotateX(Math.PI / 2), body, 3.9, 0, 0);
        [-1, 1].forEach(s => { add(g, new T.CylinderGeometry(.4, .4, .12, 40).rotateX(Math.PI / 2), blk, 3.9, 0, s * .8); add(g, new T.CylinderGeometry(.39, .39, .03, 40).rotateX(Math.PI / 2), st, 3.9, 0, s * .88); }); },
      how: ['Use a dead blow when a steel hammer would dent or mar the work: seating a part on parallels, tapping a vise down, setting a fixture on a mill table. The shot inside the head slumps on impact, so the hammer does not bounce back at you.','Hold the handle near the end and swing from the elbow. Let the head do the work: a heavier swing does not help, the shot already makes the blow stay put.','Strike squarely with the flat face. A glancing blow on the rim will slip, and the rim is the part that wears.','Do not use it on hardened steel pins, punches or chisels, and do not strike another hammer with it. Keep the urethane clean of oil and chips, which would be driven into the work.'] },
    { id: 'deburr', name: 'Deburring tool', sub: 'Cleaning sharp edges', L: 4.3, rest: .17, plan: () => [[0, -.17], [2.7, -.17], [2.7, -.1], [3.9, -.05], [4.3, -.05], [4.3, .05], [3.9, .05], [2.7, .1], [2.7, .17], [0, .17]],
      build: g => { const grip = rubber(0xe08a1e), blk = rubber(0x16181c), st = steel(0xc9ced6, 1, .22);
        add(g, alongX(new T.CylinderGeometry(.17, .17, 2.6, 28)), grip, 1.3, 0, 0); for (let i = 0; i < 12; i++) add(g, alongX(new T.TorusGeometry(.172, .018, 8, 28)), blk, .25 + i * .2, 0, 0).rotation.y = Math.PI / 2;
        add(g, alongX(new T.CylinderGeometry(.19, .17, .12, 28)), blk, 2.66, 0, 0); add(g, alongX(new T.CylinderGeometry(.12, .12, .3, 24)), st, 2.8, 0, 0);
        add(g, alongX(new T.CylinderGeometry(.045, .045, 1.1, 14)), st, 3.45, 0, 0); add(g, alongX(new T.CylinderGeometry(.07, .07, .3, 14)), st, 4.1, 0, 0);
        add(g, new T.BoxGeometry(.2, .02, .05), st, 4.2, -.01, 0); add(g, new T.BoxGeometry(.03, .12, .05), st, 4.29, -.07, 0); },
      how: ['Use a deburring tool on a freshly cut, drilled or milled edge. A sharp burr cuts hands and keeps parts from seating flat.','Hold the handle like a pen. Set the blade on the edge at a shallow angle and pull it along the edge toward you with light pressure, in one smooth stroke. The swivel head lets it follow curves and the rim of a hole.','Take off only the burr and break the edge a hair. Do not carve a big chamfer, and never push the blade into a corner, where it catches and snaps.','Wipe the chips off the part afterward, and swap the blade when it stops cutting cleanly. Blades are sharp, so keep your fingers behind the cutting edge.'] },
    { id: 'radius', name: 'Radius gage set', sub: 'Checking corner radii', L: 3.4, rest: .13, plan: () => [[0, -.3], [.8, -.38], [3.4, -.7], [3.4, .7], [.8, .38], [0, .3]],
      build: g => { const st = steel(0xc9ced6, 1, .25), dk = steel(0x3a3e45, .9, .4), RR = [.06, .09, .12, .15, .18, .22], P2 = Math.PI / 2, leaf = (l, r) => { const sh = new T.Shape(), h = l / 2; sh.moveTo(-h, -.25); sh.lineTo(h - r, -.25); sh.absarc(h, -.25, r, Math.PI, P2, true); sh.lineTo(h, .25 - r); sh.absarc(h - r, .25 - r, r, 0, P2, false); sh.lineTo(-h, .25); sh.closePath(); return new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: false, curveSegments: 16 }).rotateX(-P2).translate(0, -.015, 0); }; for (let i = 0; i < 6; i++){ const a = (i - 2.5) * .12, l = 2.6 + (i % 2) * .15; const lf = add(g, leaf(l, RR[i]), i % 2 ? st : steel(0xb7bdc7, 1, .28), .35 + Math.cos(a) * l / 2, -.1 + i * .035, Math.sin(a) * l / 2); lf.rotation.y = -a; }
        add(g, new T.CylinderGeometry(.33, .33, .1, 32), dk, .35, .12, 0); add(g, new T.CylinderGeometry(.33, .33, .06, 32), dk, .35, -.19, 0); add(g, new T.CylinderGeometry(.07, .07, .42, 16), steel(0x8d949e, .9, .35), .35, 0, 0); },
      how: ['Use a radius gage on a rounded corner or fillet. Pick the leaf you think matches and hold it square to the edge, with the flat of the leaf flat against the part.','Hold the part and gage up to a light. The right leaf leaves no gap of light along the whole curve. A leaf with light at the middle is too small (too sharp); light at the ends means it is too large.','A convex leaf checks an outside corner and a concave leaf checks an inside fillet. Try the leaf above and below to be sure.','Keep the leaves clean and dry, and never force one onto a corner. A bent or burred leaf gives a wrong answer.'] },
    { id: 'vise', name: 'Precision vise', sub: 'Holding a small part to measure it', L: 3.0, rest: .4, plan: () => [[0, -.28], [.6, -.28], [.6, -.5], [3.0, -.5], [3.0, .5], [.6, .5], [.6, .28], [0, .28]],
      build: g => { const gs = steel(0xcdd2da, 1, .2), ds = steel(0x4d535c, .65, .45), bk = steel(0x101113, .4, .55), br = steel(0xb08a3a, .85, .3), Z = Math.PI / 2;
        const prof = (pts, dep) => { const sh = new T.Shape(); pts.forEach((p, n) => n ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])); const ge = new T.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false }); ge.translate(0, 0, -dep / 2); return ge; };
        add(g, new T.BoxGeometry(2.4, .1, .72), bk, 1.8, -.34, 0); add(g, new T.BoxGeometry(2.4, .35, .28), gs, 1.8, -.225, .36); add(g, new T.BoxGeometry(2.4, .35, .28), gs, 1.8, -.225, -.36);
        for (let n = 0; n < 6; n++){ add(g, new T.CylinderGeometry(.05, .05, .02, 14).rotateX(Z), bk, 1.2 + n * .32, -.2, .505); add(g, new T.CylinderGeometry(.05, .05, .02, 14).rotateX(Z), bk, 1.2 + n * .32, -.2, -.505); }
        add(g, prof([[0, -.4], [.4, -.4], [.4, .3], [.34, .36], [0, .36]], 1.0), ds, .6, 0, 0); add(g, new T.CylinderGeometry(.1, .1, .06, 20).rotateZ(Z), br, .57, .06, 0);
        add(g, prof([[0, -.4], [.34, -.4], [.34, .4], [.1, .4], [0, .3]], 1.0), gs, 2.66, 0, 0); add(g, new T.BoxGeometry(.04, .38, .88), steel(0xeef0f3, 1, .12), 2.64, .18, 0);
        const mv = new T.Group(); mv.position.set(1.7, 0, 0); g.add(mv); add(mv, prof([[0, -.05], [.5, -.05], [.5, .3], [.34, .42], [0, .42]], 1.0), gs, 0, 0, 0); add(mv, new T.BoxGeometry(.04, .38, .88), steel(0xeef0f3, 1, .12), .52, .18, 0);
        add(mv, new T.CylinderGeometry(.075, .075, .07, 18), bk, .17, .455, 0); add(mv, new T.CylinderGeometry(.035, .035, .04, 6), steel(0x000000, .1, .9), .17, .49, 0);
        const hd = new T.Group(); hd.position.set(.25, .06, 0); g.add(hd); add(hd, new T.CylinderGeometry(.27, .27, .5, 36).rotateZ(Z), bk, 0, 0, 0);
        for (let n = 0; n < 24; n++){ const a = n / 24 * Math.PI * 2, rb = add(hd, new T.BoxGeometry(.5, .035, .05), bk, 0, Math.cos(a) * .27, Math.sin(a) * .27); rb.rotation.x = -a; }
        add(hd, new T.CylinderGeometry(.05, .05, .02, 12).rotateZ(Z), steel(0x3a3d42, .3, .7), -.25, 0, .15); add(hd, new T.CylinderGeometry(.075, .075, .1, 20).rotateZ(Z), bk, .3, 0, 0);
        add(hd, new T.CylinderGeometry(.07, .07, 1.5, 18).rotateZ(Z), bk, 1.1, 0, 0); for (let n = 0; n < 9; n++) add(hd, new T.CylinderGeometry(.088, .088, .04, 18).rotateZ(Z), bk, .78 + n * .1, 0, 0);
        viseMv = mv; viseHd = hd; },
      how: ['Bolt or clamp the vise down first. Open the jaws a little wider than the part, and set the part on the flat bed or on parallels so it sits low and square.','Turn the handle to close the movable jaw until the part is snug. Tap the part down with a soft hammer, then tighten firmly. Do not lengthen the handle with a pipe.','Keep the cut as close to the jaws as you can, and push the cutting force toward the solid jaw, not the moving one. A part held high rocks and chatters.','Wipe chips off the bed and jaw faces before each part. Use soft jaws or paper on finished surfaces so the faces do not mark them.'] },
    { id: 'pin', name: 'Go / no-go plug gage', sub: 'Checking hole size', L: 3.7, rest: .42, plan: () => [[0, -.4], [.8, -.4], [.8, -.25], [1.03, -.25], [1.03, -.3], [2.96, -.3], [2.96, -.2], [3.19, -.2], [3.19, -.43], [3.7, -.43], [3.7, .43], [3.19, .43], [3.19, .2], [2.96, .2], [2.96, .3], [1.03, .3], [1.03, .25], [.8, .25], [.8, .4], [0, .4]],
      build: g => { const st = steel(0xdfe3e9, 1, .18), cl = steel(0x9aa0a8, .9, .35), rd = steel(0xc0302a, .4, .5), Z = Math.PI / 2;
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1024; const c = cv.getContext('2d'); c.fillStyle = '#a4aab3'; c.fillRect(0, 0, 1024, 1024); c.strokeStyle = 'rgba(20,22,26,.45)'; c.lineWidth = 2;
        for (let k = -1024; k < 2048; k += 14){ c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 1024, 1024); c.stroke(); c.beginPath(); c.moveTo(k + 1024, 0); c.lineTo(k, 1024); c.stroke(); }
        c.fillStyle = '#d3d8df'; c.fillRect(90, 410, 844, 204); c.fillStyle = '#23262b'; c.font = '700 62px Inter, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('GO 1.0000', 120, 512); c.textAlign = 'right'; c.fillText('1.0003 NO GO', 904, 512);
        const tx = new T.CanvasTexture(cv); tx.anisotropy = 8; tx.center.set(.5, .5); tx.rotation = Math.PI / 2; const hm = new T.MeshStandardMaterial({ map: tx, metalness: .7, roughness: .45 });
        const cyl = (r0, r1, len, mat, x, dir) => add(g, new T.CylinderGeometry(r0, r1, len, 40).rotateZ(dir > 0 ? -Z : Z), mat, x, 0, 0);
        cyl(.4, .4, .76, st, .42, 1); cyl(.36, .4, .04, st, .02, -1); cyl(.25, .25, .23, cl, .915, 1);
        const hdl = add(g, new T.CylinderGeometry(.3, .3, 1.83, 64).rotateZ(-Z), hm, 1.995, 0, 0); hdl.rotation.x = Math.PI; cyl(.318, .318, .05, cl, 1.055, 1); cyl(.318, .318, .05, cl, 2.935, 1);
        cyl(.2, .2, .23, cl, 3.075, 1); cyl(.43, .43, .06, rd, 3.22, 1); cyl(.412, .412, .47, st, 3.455, 1); cyl(.372, .412, .04, st, 3.68, 1); },
      how: ['Clean the hole and the pins first. Chips or oil change the reading. Let the part and the gage reach the same temperature.','Line the GO pin up with the hole and let it slide in under its own weight or with a light touch. It must go in the full depth of the hole. Never force it or twist it in.','Turn the gage around and try the NO-GO pin. It must not enter. If it starts to go in, the hole is oversize. If the GO pin will not enter, the hole is undersize.','Pins wear with use. Check them against a master ring or a gage block stack on a schedule, and keep them oiled and in their case.'] },
    { id: 'fold', name: 'Fold-up hex key set', sub: 'Several sizes in one case', L: 2.6, rest: .34, plan: () => [[0, -.2], [.3, -.3], [2.55, -.3], [2.55, .3], [.3, .3], [0, .2]],
      build: g => { const ch = steel(0xf4f6f9, .55, .22), ky = steel(0x23262b, .6, .4), bk = steel(0x0c0d0f, .4, .55), rr = [.06, .052, .045, .038, .032, .026], ll = [1.95, 1.8, 1.65, 1.5, 1.35, 1.2], Z = Math.PI / 2; foldKeys = [];
        const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#e9ecf0'; c.fillRect(0, 0, 1024, 256); c.fillStyle = '#3a3f47'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '800 84px Inter, sans-serif'; c.fillText('HEX KEY SET', 512, 84); c.font = '600 40px Inter, sans-serif'; c.fillText('.050  1/16  5/64  3/32  7/64  1/8', 512, 178);
        const tx = new T.CanvasTexture(cv); tx.anisotropy = 8; const lm = new T.MeshStandardMaterial({ map: tx, metalness: .6, roughness: .3 });
        add(g, new T.BoxGeometry(2.3, .04, .6), ch, 1.4, -.273, 0); add(g, new T.BoxGeometry(2.3, .04, .6), ch, 1.4, .273, 0); add(g, new T.BoxGeometry(2.3, .55, .04), ch, 1.4, 0, -.29);
        const lb = add(g, new T.PlaneGeometry(1.9, .4), lm, 1.45, .2935, .04); lb.rotation.x = -Z;
        let yy = -.253; for (let i = 0; i < 6; i++){ const a = .3 + i * .2, y = yy + rr[i]; yy += 2 * rr[i]; const lf = add(g, new T.CylinderGeometry(rr[i], rr[i], ll[i], 6).rotateZ(Z), ky, 0, y, 0); foldKeys.push({ lf, a, l: ll[i], y }); }
        add(g, new T.CylinderGeometry(.05, .05, .62, 16), steel(0xc9ced6, 1, .2), .55, 0, 0); add(g, new T.CylinderGeometry(.11, .11, .06, 6), bk, .55, .31, 0); add(g, new T.CylinderGeometry(.11, .11, .06, 6), bk, .55, -.31, 0);
        add(g, new T.TorusGeometry(.14, .018, 10, 36).rotateX(Z), bk, .17, 0, 0); },
      how: ['Pick the key that fills the socket with no play. A loose key rounds the socket. If a key rocks, try the next size down before you force anything.','Swing the key all the way out until it stands at a right angle to the case, then hold the case and the key together so the key cannot fold back on your fingers.','Push the short end all the way into the socket and turn with steady pressure. Use the case as a handle for speed and the long arm for the last bit of torque.','Fold the key back into the case after use. Keep the set dry, and replace a key that has rounded corners.'] },
    { id: 'clamp', name: 'Parallel clamp', sub: 'Holding parts together', L: 2.4, rest: .2, plan: () => [[0, -.45], [.3, -.45], [.3, -.9], [.7, -.9], [.7, -.45], [1.7, -.45], [1.7, -.9], [2.1, -.9], [2.1, -.45], [2.4, -.45], [2.4, .45], [2.1, .45], [2.1, .9], [1.7, .9], [1.7, .45], [.7, .45], [.7, .9], [.3, .9], [.3, .45], [0, .45]],
      build: g => { const jw = steel(0x9aa0a8, .9, .4), hd = steel(0x2b2e34, .7, .4), Z = Math.PI / 2; clampSc = [];
        const jawG = () => { const sh = new T.Shape(); sh.moveTo(-1.2, -.2); sh.lineTo(1.2, -.2); sh.lineTo(1.2, .2); sh.lineTo(-1.2, .2); sh.closePath(); const gg = new T.ExtrudeGeometry(sh, { depth: .24, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }); gg.translate(0, 0, -.12); return gg; }, dk = steel(0x0d0e11, .6, .6);
        add(g, jawG(), jw, 1.2, 0, -.29);
        [.5, 1.9].forEach(x => { const sg = new T.Group(); sg.position.set(x, 0, 0); g.add(sg); add(sg, new T.CylinderGeometry(.06, .06, 1.35, 16).rotateX(Z), steel(0xc9ced6, 1, .2), 0, 0, .175); add(sg, new T.CylinderGeometry(.15, .15, .16, 24).rotateX(Z), hd, 0, 0, -.5); for (let i = 0; i < 20; i++){ const a = i / 20 * Math.PI * 2, m = add(sg, new T.BoxGeometry(.035, .05, .16), dk, Math.cos(a) * .15, Math.sin(a) * .15, -.5); m.rotation.z = a; } add(sg, new T.CylinderGeometry(.03, .03, .34, 12).rotateZ(Z), dk, 0, 0, -.5); add(sg, new T.CylinderGeometry(.1, .1, .03, 20).rotateX(Z), steel(0xc9ced6, 1, .2), 0, 0, -.59); clampSc.push(sg); });
        clampMv = new T.Group(); g.add(clampMv); add(clampMv, jawG(), jw, 1.2, 0, .29); [.5, 1.9].forEach(x => add(clampMv, new T.CylinderGeometry(.12, .12, .08, 20).rotateX(Z), hd, x, 0, .49)); },
      how: ['Set the clamp so the jaws are about parallel and a little wider than the work. Seat the work flat against the jaws.','Turn both screws in small steps, one then the other, so the jaws stay parallel. Tightening one end alone tilts the jaws and the work lifts.','Use it to hold parts together, or to a plate or fixture, while you drill, weld or lay out. Do not use a pipe or a hammer on the screws.','Keep the threads clean and lightly oiled, and wipe off chips before you close the jaws on a part.'] },
  ];

  /* ---------------- 3D scene ---------------- */
  const gl = $('gl'), renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0); renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .8;
  renderer.domElement.className = 'gl'; renderer.domElement.tabIndex = 0; gl.appendChild(renderer.domElement);
  const scene = new T.Scene(), OH = 10, camera = new T.OrthographicCamera(-OH, OH, OH, -OH, -60, 200);   // orthographic: parallel lines stay parallel, nothing shrinks with distance (zoom is the camera's zoom)
  const controls = new T.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.dampingFactor = .08; controls.minZoom = .5; controls.maxZoom = 8; controls.maxPolarAngle = Math.PI * .49;
  (function env(){
    const es = new T.Scene(); es.add(new T.Mesh(new T.BoxGeometry(24, 24, 24), new T.MeshBasicMaterial({ color: 0x3a3e44, side: T.BackSide })));
    const panel = (w, h, c, pos) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m); };
    panel(16, 6, new T.Color(6, 6, 6), [0, 11, 3]); panel(4, 10, new T.Color(3.5, 3.6, 3.8), [-11, 3, 6]); panel(4, 12, new T.Color(2.2, 2.4, 2.8), [11, 2, -4]); panel(10, 2, new T.Color(3, 3, 3), [0, 1, 11]); panel(24, 24, new T.Color(.05, .05, .06), [0, -11.5, 0]);
    const pm = new T.PMREMGenerator(renderer); scene.environment = pm.fromScene(es, .035, .1, 100).texture; pm.dispose();
  })();
  const key = new T.DirectionalLight(0xffffff, 1.0); key.position.set(4, 9, 8); scene.add(key); const rim = new T.DirectionalLight(0xbcd4ff, .5); rim.position.set(-6, 4, -6); scene.add(rim); scene.add(new T.HemisphereLight(0xffffff, 0x30343a, .35));

  const N = TOOLS.length, ROWS = Math.ceil(N / 2), D = ROWS * PITCH + .6, zOf = i => -D / 2 + .3 + PITCH * ((i >> 1) + .5), xOf = i => (i & 1 ? 1 : -1) * 2.9;   // two columns
  const root = new T.Group(); scene.add(root);
  const paint = new T.MeshStandardMaterial({ color: 0x2f3b4d, metalness: .6, roughness: .45 });
  const box = (w, h, d, mat, x, y, z) => add(root, new T.BoxGeometry(w, h, d), mat, x, y, z);
  box(W + .9, .2, D + .9, paint, 0, -.1, 0);                                                              // the drawer floor
  box(.2, .95, D + .9, paint, -(W / 2 + .35), .375, 0); box(.2, .95, D + .9, paint, W / 2 + .35, .375, 0); // the sides
  box(W + .9, .95, .2, paint, 0, .375, -(D / 2 + .35));                                                  // the back
  box(W + .9, .95, .2, paint, 0, .375, D / 2 + .35);                                                     // the front panel
  add(root, new T.CylinderGeometry(.07, .07, 2.6, 24).rotateZ(Math.PI / 2), steel(0xd0d5dd, 1, .2), 0, .45, D / 2 + .75);   // the pull handle
  [-1.2, 1.2].forEach(x => add(root, new T.CylinderGeometry(.05, .05, .35, 16).rotateX(Math.PI / 2), steel(0xd0d5dd, 1, .2), x, .45, D / 2 + .6));
  box(W, RED_T, D, new T.MeshLambertMaterial({ color: 0x7a1717 }), 0, RED_T / 2, 0);   // the red foam layer under the black one
  const foamShape = new T.Shape(); foamShape.moveTo(-W / 2, -D / 2); foamShape.lineTo(W / 2, -D / 2); foamShape.lineTo(W / 2, D / 2); foamShape.lineTo(-W / 2, D / 2); foamShape.closePath();
  TOOLS.forEach((t, i) => {                                                                              // one hole per tool, from the tool's own outline, a little bigger
    const pts = offsetPoly(t.plan(), .05), x0 = xOf(i) - t.L / 2, z = zOf(i), h = new T.Path();
    pts.forEach((p, k) => { const X = p[0] + x0, Y = -(p[1] + z); k ? h.lineTo(X, Y) : h.moveTo(X, Y); }); h.closePath(); foamShape.holes.push(h);
  });
  const fg = new T.ExtrudeGeometry(foamShape, { depth: FOAM_T, bevelEnabled: false }); fg.rotateX(-Math.PI / 2);
  const foam = add(root, fg, new T.MeshLambertMaterial({ color: 0x101216 }), 0, RED_T, 0);
  const ground = new T.Mesh(new T.CircleGeometry(14, 64), new T.MeshBasicMaterial({ color: 0x04060a, toneMapped: false })); ground.rotation.x = -Math.PI / 2; ground.position.y = -.25; scene.add(ground);

  const items = TOOLS.map((t, i) => {
    const g = new T.Group(); t.build(g); g.userData.tool = t.id;
    g.traverse(o => { o.userData.tool = t.id; });
    const pose = new T.Group(), home = new T.Vector3(xOf(i) - t.L / 2, RED_T + t.rest, zOf(i)); pose.position.copy(home); pose.add(g); root.add(pose);
    const hu = { uHv: { value: 0 }, uX0: { value: 0 }, uL: { value: t.L } };                      // hover: the tool rises a little and takes a blue gradient from its handle end to its working end
    const hulls = [], hmat = new T.ShaderMaterial({ uniforms: hu, side: T.BackSide, transparent: true, depthWrite: false,   // hover outline: a slightly fatter copy drawn from the inside, so only a rim shows around the tool
      vertexShader: 'varying float vHx; void main(){ vec3 p = position + normalize(normal) * 0.045; vHx = (modelMatrix * vec4(p, 1.0)).x; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'varying float vHx; uniform float uHv, uX0, uL; void main(){ float gx = clamp((vHx - uX0) / uL, 0.0, 1.0); gl_FragColor = vec4(mix(vec3(0.04, 0.25, 1.0), vec3(0.5, 0.85, 1.0), gx), uHv); }' });
    g.traverse(o => { if (!o.isMesh || o.userData.hull) return; const h = new T.Mesh(o.geometry, hmat); h.userData.hull = true; h.raycast = () => {}; h.visible = false; h.renderOrder = 2; o.add(h); hulls.push(h); });
    return { t, g, pose, home, k: 0, t0: null, halves: g.userData.halves, hu, hv: 0, hulls };
  });
  let hover = null;

  /* ---------------- the bench in front of the drawer: a tool that is picked goes to a screw or a nut here and shows its job ---------------- */
  const BX = -.6, BZ = D / 2 + 3.0, TOP = .35, TIPX = 4.66;
  box(4.8, .6, 3.4, new T.MeshLambertMaterial({ color: 0x4a3b2c }), BX, .05, BZ);
  const plate = steel(0xa7adb7, .9, .35), dark = steel(0x1a1c20, .5, .6), FIX = {};
  const mk = (id, fn) => { const g = new T.Group(); g.position.set(BX, TOP, BZ); g.visible = false; root.add(g); const o = new T.Group(); g.add(o); fn(o); FIX[id] = { g, o }; };
  mk('flat', o => { add(o, new T.CylinderGeometry(.26, .26, .1, 40), plate, 0, .05, 0); add(o, new T.BoxGeometry(.05, .04, .34), dark, 0, .1, 0); });
  mk('phillips', o => { add(o, new T.CylinderGeometry(.26, .26, .1, 40), plate, 0, .05, 0); add(o, new T.BoxGeometry(.3, .04, .05), dark, 0, .1, 0); add(o, new T.BoxGeometry(.05, .04, .3), dark, 0, .1, 0); });
  mk('wrench', o => { add(o, new T.CylinderGeometry(.2425, .2425, .28, 6).rotateY(Math.PI / 6), plate, 0, .14, 0); add(o, new T.BoxGeometry(.3, .012, .03), dark, 0, .286, 0); });
  mk('allen', o => { add(o, new T.CylinderGeometry(.22, .22, .24, 40), steel(0x23262b, .6, .45), 0, .12, 0); add(o, new T.CylinderGeometry(.11, .11, .02, 6), steel(0x050506, .2, .8), 0, .24, 0); add(o, new T.BoxGeometry(.04, .01, .1), plate, .17, .245, 0); });
  mk('combo', o => { add(o, new T.CylinderGeometry(.2425, .2425, .28, 6).rotateY(Math.PI / 6), plate, 0, .14, 0); add(o, new T.BoxGeometry(.3, .012, .03), dark, 0, .286, 0); });
  mk('pliers', o => { add(o, new T.CylinderGeometry(.1, .1, 1, 24), steel(0xb8bcc4, .9, .35), 0, .5 - .15, 0); });
  mk('ratchet', o => { add(o, new T.CylinderGeometry(.2425, .2425, .28, 6).rotateY(Math.PI / 6), plate, 0, .14, 0); add(o, new T.BoxGeometry(.3, .012, .03), dark, 0, .286, 0); });
  mk('hammer', o => { add(o, new T.CylinderGeometry(.035, .035, 1.2, 12), steel(0xb8bcc4, .9, .35), 0, .05, 0); add(o, new T.CylinderGeometry(.1, .1, .03, 20), steel(0xb8bcc4, .9, .35), 0, .665, 0); });
  mk('tape', o => { add(o, new T.BoxGeometry(.08, .2, .5), steel(0x9aa0a8, .9, .4), -2.44, .0, 0); const bl = add(o, new T.BoxGeometry(1, .015, .5), steel(0xe8e2c8, .2, .6), -2.2, .01, 0); o.userData.blade = bl; });
  mk('deadblow', o => { add(o, new T.BoxGeometry(1.3, .5, .8), steel(0xb8bcc4, .9, .35), 0, .25, 0); add(o, new T.BoxGeometry(1.5, .06, 1.0), steel(0x6a707a, .8, .45), 0, -.03, 0); });
  mk('deburr', o => { add(o, new T.BoxGeometry(2.4, .5, .8), steel(0x9aa0a8, .9, .4), 0, .25, 0); add(o, new T.BoxGeometry(2.4, .02, .03), steel(0xe6e9ee, 1, .15), 0, .5, .4); });
  mk('radius', o => { add(o, new T.BoxGeometry(1.4, .5, 1.0), steel(0x9aa0a8, .9, .4), 1.0, .25, 0); add(o, new T.CylinderGeometry(.4, .4, .5, 32), steel(0x9aa0a8, .9, .4), .3, .25, 0); });
  mk('allenin', o => {}); mk('allenmm', o => {});
  mk('vise', o => { add(o, new T.BoxGeometry(.3, .35, .6), steel(0xb8bcc4, .9, .35), 1.01, .575, 0); });
  mk('pin', o => { const sh = new T.Shape(); sh.moveTo(-.8, 0); sh.lineTo(.8, 0); sh.lineTo(.8, 1.6); sh.lineTo(-.8, 1.6); sh.closePath(); const ho = new T.Path(); ho.absarc(0, .8, .406, 0, Math.PI * 2, true); sh.holes.push(ho);
    const gm = new T.ExtrudeGeometry(sh, { depth: .7, bevelEnabled: false, curveSegments: 24 }); gm.rotateY(Math.PI / 2); add(o, gm, steel(0x9aa0a8, .9, .4), -2.9, 0, 0); });
  const ease = q => q * q * (3 - 2 * q), tri = (t, P) => { const u = (t % P) / P; return u < .5 ? ease(u * 2) : ease(2 - u * 2); };
  function screwDemo(t, F, live){                                   // the tip sits in the head; the screw turns out and rises, then turns back in
    const k = tri(t, 5), ang = 4 * Math.PI * k, rise = .16 * k;
    if (live){ F.o.rotation.y = ang; F.o.position.y = rise; }
    return { p: [BX, TOP + rise + .1 - .035 + TIPX, BZ], rz: -Math.PI / 2, ry: 0, spin: -ang };
  }
  const SW = Math.PI / 3;                                          // a hex nut looks the same every 60 degrees, so each pull lines up the jaws again
  function phases(t){ const P = 3.6, u = (t % P) / P, n = Math.floor(t / P); let sw = 0, lift = 0, turned = 1;
    if (u < .4){ sw = -SW * ease(u / .4); turned = ease(u / .4); } else if (u < .5){ sw = -SW; lift = ease((u - .4) / .1); } else if (u < .85){ sw = -SW * (1 - ease((u - .5) / .35)); lift = 1; } else { lift = 1 - ease((u - .85) / .15); }
    return { sw, lift, turned, n }; }
  function lkDemo(t, F, live){ return { p: [BX - 1.8, TOP + .22, BZ], rx: 0, ry: .22 * Math.sin(t * .6), rz: 0, spin: 0 }; }
  function keyDemo(t, F, live){                                      // the short arm goes into the socket, the long arm is pulled round 60 degrees, lifted out, swung back and put in again
    const q = phases(t), th = Math.PI + q.sw, cx = 3.4 * Math.cos(th), cz = -3.4 * Math.sin(th);
    if (live) F.o.rotation.y = -SW * (q.n + q.turned);
    return { p: [BX - cx, TOP + .11 + .65 + .4 * q.lift, BZ - cz], rx: Math.PI / 2, ry: th, rz: 0, spin: 0 };
  }
  const comboDemo = (t, F, live) => { const q = phases(t), th = Math.PI + q.sw, cx = 4.62 * Math.cos(th) + .01 * Math.sin(th), cz = -4.62 * Math.sin(th) + .01 * Math.cos(th);
    if (live) F.o.rotation.y = -SW * (q.n + q.turned);
    return { p: [BX - cx, TOP + .14 + .45 * q.lift, BZ - cz], rz: 0, ry: th, spin: 0 }; };
  function wrenchDemo(t, F, live){                                  // pull the handle toward you, lift off, swing back, drop on, pull again
    const P = 3.6, u = (t % P) / P, n = Math.floor(t / P); let sw = 0, lift = 0, turned = 1;
    if (u < .4){ sw = -SW * ease(u / .4); turned = ease(u / .4); } else if (u < .5){ sw = -SW; lift = .45 * ease((u - .4) / .1); } else if (u < .85){ sw = -SW * (1 - ease((u - .5) / .35)); lift = .45; } else { lift = .45 * (1 - ease((u - .85) / .15)); }
    if (live) F.o.rotation.y = -SW * (n + turned);
    const th = Math.PI + sw, cx = 4.62 * Math.cos(th) - .01 * Math.sin(th), cz = -4.62 * Math.sin(th) - .01 * Math.cos(th);
    return { p: [BX - cx, TOP + .14 + lift, BZ - cz], rz: 0, ry: th, spin: 0 };
  }
  function hammerDemo(t, F, live){                                   // five blows drive the nail flush, the hammer lifts away, a new nail goes in
    const PV = TOP + 1.4, PX = BX - 3.5, SL = 3.5, BEF0 = TOP + .65, STR = .9, N5 = 5, CYC = N5 * STR + 1, tt = t % CYC, PHI_R = .8;
    const contact = y => Math.asin(Math.max(-1, Math.min(1, (y + .5 - PV) / SL)));
    let phi = PHI_R, ny = BEF0;
    if (tt < N5 * STR){
      const k = Math.floor(tt / STR), u = (tt % STR) / STR, before = BEF0 - .12 * k, after = before - .12, low = contact(after);
      phi = low + (PHI_R - low) * (.5 + .5 * Math.cos(2 * Math.PI * u));
      ny = u < .5 ? Math.min(before, PV + SL * Math.sin(phi) - .5) : after;
    } else { ny = tt < N5 * STR + .5 ? BEF0 - .12 * N5 : BEF0; }
    if (live) F.o.position.y = ny - TOP - .65;
    return { p: [PX - Math.cos(phi), PV - Math.sin(phi), BZ], rx: Math.PI / 2, ry: 0, rz: phi, spin: 0, order: 'ZXY' };
  }
  function tapeDemo(t, F, live){                                     // hook the plank edge, pull the case out along the part, hold, let the tape go back
    const P = 6, tt = t % P; let xc = -2.2;
    if (tt < .5) xc = -2.2; else if (tt < 3) xc = -2.2 + 3.2 * ease((tt - .5) / 2.5); else if (tt < 4.2) xc = 1; else if (tt < 5.6) xc = 1 - 3.2 * ease((tt - 4.2) / 1.4);
    if (live){ const bl = F.o.userData.blade, len = Math.max(.01, xc - (-2.4)); bl.scale.x = len; bl.position.x = -2.4 + len / 2; }
    return { p: [BX + xc, TOP + .01, BZ], rz: 0, ry: 0, spin: 0 };
  }
  function pliersDemo(t, F, live){                                   // open, close on the rod, pull it up a little and push it back, let go
    const P = 5, tt = t % P, JG = .055; let jaw = 0, rise = 0;
    if (tt < .8) jaw = 0; else if (tt < 1.3) jaw = JG * ease((tt - .8) / .5); else if (tt < 3.3){ jaw = JG; rise = .5 * tri(tt - 1.3, 2); } else if (tt < 3.8) jaw = JG * (1 - ease((tt - 3.3) / .5));
    if (live) F.o.position.y = rise;
    return { p: [BX - 4.9, TOP + .5 + rise, BZ], rz: 0, ry: 0, spin: 0, jaw };
  }
  function ratchetDemo(t, F, live){                                  // the socket stays on the nut: pull 60 degrees (the nut turns), swing back (the ratchet clicks, the nut stays), pull again
    const P = 3, u = (t % P) / P, n = Math.floor(t / P); let sw, turned = 1;
    if (u < .4){ sw = -SW * ease(u / .4); turned = ease(u / .4); } else if (u < .5) sw = -SW; else sw = -SW * (1 - ease((u - .5) / .5));
    if (live) F.o.rotation.y = -SW * (n + turned);
    const th = Math.PI + sw, cx = 4.85 * Math.cos(th), cz = -4.85 * Math.sin(th);
    return { p: [BX - cx, TOP + .02 + .55, BZ - cz], rx: Math.PI, ry: th, rz: 0, spin: 0 };
  }
  function deadDemo(t, F, live){                                  // four soft taps on a steel block, with no bounce, then a rest
    const PV = TOP + 1.4, PX = BX - 3.5, SL = 3.5, TOPY = TOP + .5, low = Math.asin(Math.max(-1, Math.min(1, (TOPY + .5 - PV) / SL))), PHI_R = .8, tt = t % 6; let phi = PHI_R;
    if (tt < 4){ const u = tt % 1; phi = low + (PHI_R - low) * (.5 + .5 * Math.cos(2 * Math.PI * u)); }
    return { p: [PX - Math.cos(phi), PV - Math.sin(phi), BZ], rx: Math.PI / 2, ry: 0, rz: phi, spin: 0, order: 'ZXY' };
  }
  function deburrDemo(t, F, live){                                // the blade rides along the front edge of a plate, pulls across it, lifts and comes back
    const tt = t % 4.4; let sw = -.9, lift = .25; if (tt < .5){ sw = -.9; lift = .25 * (1 - ease(tt / .5)); } else if (tt < 3.4){ sw = -.9 + 1.8 * ease((tt - .5) / 2.9); lift = 0; } else if (tt < 3.9){ sw = .9; lift = .25 * ease((tt - 3.4) / .5); } else { sw = .9 - 1.8 * ease((tt - 3.9) / .5); lift = .25; }
    return { p: [BX + sw, TOP + .52 + lift + 4.26, BZ + .4], rz: -Math.PI / 2, ry: 0, spin: 0 };
  }
  function radiusDemo(t, F, live){                                // the leaf is held to the rounded corner, rocked a little, and drawn away so the light shows
    const tt = t % 5; let sw = 0, off = 0; if (tt < 1.2) off = .5 * (1 - ease(tt / 1.2)); else if (tt < 3.2) sw = .08 * Math.sin((tt - 1.2) * 3.1); else if (tt < 4) off = .5 * ease((tt - 3.2) / .8); else off = .5 * (1 - ease((tt - 4) / 1));
    return { p: [BX - 3.15 - off + sw, TOP + .3, BZ], rx: 0, ry: 0, rz: 0, spin: 0 };
  }
  function viseDemo(t, F, live){                                  // the handle turns, the movable jaw closes on the block and holds it, then opens again
    const tt = t % 7; let k = 0; if (tt < 1) k = 0; else if (tt < 3.5) k = ease((tt - 1) / 2.5); else if (tt < 4.8) k = 1; else if (tt < 6.5) k = 1 - ease((tt - 4.8) / 1.7);
    if (viseMv){ viseMv.position.x = 1.7 + .16 * k; viseHd.rotation.x = -.16 * k * 40; }
    return { p: [BX - 1.5, TOP + .4, BZ], rx: 0, ry: 0, rz: 0, spin: 0 };
  }
  function pinDemo(t, F, live){                                   // the GO pin slides all the way in; the gage is turned over and the NO-GO pin stops at the mouth of the hole
    const tt = t % 10.6, lerp = (a, b, u) => a + (b - a) * ease(Math.max(0, Math.min(1, u)));
    let s = .8, th = 0, lift = 0;
    if (tt < 1) s = .8; else if (tt < 2.5) s = lerp(.8, -.6, (tt - 1) / 1.5); else if (tt < 3.2) s = -.6; else if (tt < 4.4) s = lerp(-.6, .8, (tt - 3.2) / 1.2);
    else if (tt < 6){ const u = (tt - 4.4) / 1.6; th = Math.PI * ease(u); lift = .6 * Math.sin(Math.PI * u); }
    else if (tt < 7.4){ th = Math.PI; s = lerp(.8, 0, (tt - 6) / 1.4); } else if (tt < 8.2){ th = Math.PI; s = 0; } else if (tt < 9.4){ th = Math.PI; s = lerp(0, .8, (tt - 8.2) / 1.2); }
    else { const u = (tt - 9.4) / 1.2; th = Math.PI * (1 - ease(u)); lift = .6 * Math.sin(Math.PI * u); }
    const hx = BX - 2.2, cx = hx + s + 1.85, y = TOP + .8 + lift;
    return { p: [cx - 1.85 * Math.cos(th), y, BZ + 1.85 * Math.sin(th)], rx: 0, ry: th, rz: 0, spin: 0 };
  }
  function foldDemo(t, F, live){                                  // the keys start fanned out, fold back into the case one after another, then swing out again
    const tt = t % 7, q = u => ease(Math.max(0, Math.min(1, u))); let k = 0; if (tt < 1) k = 0; else if (tt < 2.5) k = q((tt - 1) / 1.5); else if (tt < 4.7) k = 1; else if (tt < 6.2) k = 1 - q((tt - 4.7) / 1.5);
    foldKeys.forEach(o => { const a = o.a * k, c = Math.cos(a), s = Math.sin(a); o.lf.position.set(.55 + c * o.l / 2, o.y, s * o.l / 2); o.lf.rotation.y = -a; });
    return { p: [BX - 1.3, TOP + .34, BZ], rx: 0, ry: 0, rz: 0, spin: 0 };
  }
  function clampDemo(t, F, live){                                 // both screws are turned in step, the movable jaw closes on the work, holds, then opens again
    const tt = t % 7, q = u => ease(Math.max(0, Math.min(1, u))); let k = 0; if (tt < 1) k = 0; else if (tt < 3.5) k = q((tt - 1) / 2.5); else if (tt < 4.8) k = 1; else if (tt < 6.5) k = 1 - q((tt - 4.8) / 1.7);
    if (clampMv){ clampMv.position.z = .3 * (1 - k); clampSc.forEach(sg => { sg.rotation.z = -.3 * k * 40; }); }
    return { p: [BX - 1.2, TOP + .2, BZ], rx: 0, ry: 0, rz: 0, spin: 0 };
  }
  const DEMOS = { allenin: lkDemo, allenmm: lkDemo, clamp: clampDemo, fold: foldDemo, pin: pinDemo, vise: viseDemo, radius: radiusDemo, deburr: deburrDemo, deadblow: deadDemo, ratchet: ratchetDemo, pliers: pliersDemo, hammer: hammerDemo, tape: tapeDemo, flat: screwDemo, phillips: screwDemo, wrench: wrenchDemo, allen: keyDemo, combo: comboDemo };

  /* ---------------- picking and the panel ---------------- */
  let sel = null;
  const list = $('drList'), nameEl = $('drName'), subEl = $('drSub'), howEl = $('drHow');
  TOOLS.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dr-it'; b.dataset.t = t.id; b.innerHTML = '<b>' + t.name + '</b><i>' + t.sub + '</i>'; b.addEventListener('click', () => select(sel === t.id ? null : t.id)); b.addEventListener('mouseenter', () => { hover = t.id; }); b.addEventListener('mouseleave', () => { if (hover === t.id) hover = null; }); list.appendChild(b); });
  function select(id){
    sel = id; [...list.children].forEach(b => b.classList.toggle('on', b.dataset.t === id));
    const t = TOOLS.find(x => x.id === id);
    { const lb = $('drLabel'); if (lb){ lb.textContent = t ? t.name : ''; lb.hidden = !t; } } nameEl.textContent = t ? t.name : 'Pick a tool'; subEl.textContent = t ? t.sub : 'Click a tool in the drawer, or in the list, to lift it out and see how it is used.';
    howEl.innerHTML = t ? '<li class="what"><b>What it is</b> ' + DESC[t.id][0] + '</li><li class="what"><b>What it is used for</b> ' + DESC[t.id][1] + '</li>' + t.how.map(s => '<li>' + s + '</li>').join('') : '';
    if (typeof goView === 'function' && VIEWS.bench) goView(t ? 'bench' : 'iso');
  }
  const ray = new T.Raycaster(), m2 = new T.Vector2();
  const pick = e => { const r = renderer.domElement.getBoundingClientRect(); m2.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)); ray.setFromCamera(m2, camera); const h = ray.intersectObjects(items.map(i => i.g), true)[0]; return h ? h.object.userData.tool : null; };
  let down = null;
  renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  renderer.domElement.addEventListener('pointerup', e => { if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return; const id = pick(e); if (id) select(sel === id ? null : id); else if (sel) select(null); });
  renderer.domElement.addEventListener('pointermove', e => { const id = pick(e); hover = id; renderer.domElement.style.cursor = id ? 'pointer' : ''; });
  renderer.domElement.addEventListener('pointerleave', () => { hover = null; });

  /* ---------------- views ---------------- */
  const E = Math.max(D, W * .55) + 6;                                                   // the drawer and the bench in front of it
  const VIEWS = { iso: { pos: [0, E * .72 + 4, E * 1.3 + 8], at: [0, .6, 2.9] }, top: { pos: [0, E * 1.95 + 2, 3], at: [0, 0, 2.9] }, front: { pos: [0, 5, E * 1.5 + 9], at: [0, 1.6, 2.9] }, bench: { pos: [BX + 2.2, 5.4, BZ + 11], at: [BX + .2, 1.5, BZ - .5] } };
  let vTw = null;
  const vBtns = [...document.querySelectorAll('.cvs [data-view]')], vMark = k => vBtns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
  function goView(k, instant){
    const v = VIEWS[k]; if (!v) return; vMark(k);
    const p1 = new T.Vector3(v.pos[0], v.pos[1], v.pos[2]), a1 = new T.Vector3(v.at[0], v.at[1], v.at[2]);
    const z1 = OH / (p1.distanceTo(a1) * Math.tan(16 * Math.PI / 180));              // the zoom that frames the same picture a 32 degree lens would at this distance
    if (instant){ camera.position.copy(p1); controls.target.copy(a1); camera.zoom = z1; camera.updateProjectionMatrix(); controls.update(); return; }
    const p0 = camera.position.clone(), a0 = controls.target.clone(), z0 = camera.zoom, t0 = performance.now(), my = {}; vTw = my;
    (function step(){ if (vTw !== my) return; const q = Math.min(1, (performance.now() - t0) / 700), e = q * q * (3 - 2 * q); camera.position.lerpVectors(p0, p1, e); controls.target.lerpVectors(a0, a1, e); camera.zoom = z0 + (z1 - z0) * e; camera.updateProjectionMatrix(); controls.update(); if (q < 1) requestAnimationFrame(step); })();
  }
  vBtns.forEach(b => b.addEventListener('click', () => goView(b.dataset.view)));
  controls.addEventListener('start', () => { vTw = null; vMark(''); });
  window.__goView = goView;

  function size(){ const w = gl.clientWidth, h = gl.clientHeight; if (!w || !h) return; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); const as = w / h; camera.left = -OH * as; camera.right = OH * as; camera.top = OH; camera.bottom = -OH; camera.updateProjectionMatrix(); }
  new ResizeObserver(size).observe(gl); window.addEventListener('resize', size);
  function loop(){
    requestAnimationFrame(loop);
    const now = performance.now() / 1000;
    items.forEach(it => {
      const on = sel === it.t.id; it.pose.visible = !sel || on || it.k > .01;   // with one tool picked, the rest of the drawer's tools are put away so it shows alone
      const want = on ? 1 : 0, F = FIX[it.t.id], dm = DEMOS[it.t.id];
      it.k += (want - it.k) * .07; if (Math.abs(want - it.k) < .003) it.k = want; if (F) F.g.visible = on;
      let d, k = ease(it.k);
      if (on && it.k === 1){ if (it.t0 == null) it.t0 = now; d = dm(now - it.t0, F, true); } else { if (!on) it.t0 = null; d = dm(0, F, false); if (on && F) dm(0, F, true); }
      const h = it.home; const hw = hover === it.t.id && !on ? 1 : 0; it.hv += (hw - it.hv) * .18; if (Math.abs(hw - it.hv) < .004) it.hv = hw; it.hu.uHv.value = it.hv; { const vis = it.hv > .01; it.hulls.forEach(q => { if (q.visible !== vis) q.visible = vis; }); } it.hu.uX0.value = h.x;
      it.pose.position.set(h.x + (d.p[0] - h.x) * k, h.y + (d.p[1] - h.y) * k + Math.sin(Math.PI * k) * 2.2 + .32 * ease(it.hv), h.z + (d.p[2] - h.z) * k);
      it.pose.rotation.order = d.order || 'YXZ'; it.pose.rotation.set((d.rx || 0) * k, d.ry * k, d.rz * k); it.g.rotation.x = d.spin * k; if (it.halves){ const a = (d.jaw || 0) * k; it.halves[0].rotation.y = a; it.halves[1].rotation.y = -a; }
    });
    { const alone = !!sel, keep = new Set(items.map(i => i.pose));                                  // a tool is picked: everything but that tool is put away (the drawer, the foam, the bench, the floor)
      root.children.forEach(c => { if (keep.has(c)) return; if (alone) c.visible = false; else if (!Object.values(FIX).some(f => f.g === c)) c.visible = true; });
      ground.visible = !alone; }
    controls.update(); camera.updateMatrixWorld(); renderer.render(scene, camera);
  }
  window.__drawer = { TOOLS, select, items, setHover: id => { hover = id; }, three: { scene, camera, renderer, controls } };
  window.__partInfo = () => ({ type: 'drawer', mats: [] });
  { const Dissolve = window.__dissolveFx ? window.__dissolveFx(T) : null;
    if (Dissolve && Dissolve.tool){ const rg = new T.Group(); scene.children.filter(c => !c.isLight).forEach(c => rg.add(c)); scene.add(rg); Dissolve.tool(rg, { frame: () => {} }); } }
  select(null); size(); goView('iso', true); requestAnimationFrame(loop);
  const ld = $('loading'); if (ld){ ld.classList.add('off'); setTimeout(() => ld.remove(), 400); }
  window.__phase = 'ready';
})();
