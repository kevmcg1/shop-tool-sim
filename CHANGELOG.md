## 2026-12-31 No more lag spikes
- Comparator: switching the light to Both no longer freezes the page (1.2 s: every graphics program was built again because the number of lights changed). Moving the table no longer reads the picture back from the graphics card.
- All tools: other tools are no longer built behind the one in use (each froze it for 60 to 210 ms); they are built when their tab is pressed (?warm=1 brings the old way back). Files are still fetched ahead.
- Layout guard (js/hudguard.js): looks in small slices after a press, and only puts everything back when something changed or does not fit (was up to 92 ms).
- Loading screen: Pin depth and the small mill tools held it for a whole minute; now about 4 s.
- Telescopic gauge: its micrometer panel is built ahead, so Measure no longer stops the gauge's flight.


## 2026-12-30 Square a Block moved in
- New tab under Mill setup: the 3D lesson Square a Block.

## 2026-12-09 (loop) dial indicator tour: choose your path, work on the real 3D part
- How do I use it? opens with 5 choices: runout on a flat surface with the plunger or the lever, along a spinning cylinder with the plunger or the lever, or run through everything.
- Clean the tip / Clean the surface / Clean the stylus: the screen dims, the real tip or surface is lit in the 3D view and you click it to wipe it (Do it for me clicks it by hand).
- Tap it / Tap the stylus: the dial and plunger are lit together, you click the plunger tip; the spindle slides up and drops back while the needle springs back.
- Zero it: a big curved arrow runs round the 3D bezel the way it must turn; A light touch labels the fine knob; every tutorial drag arrow is much bigger.
- Drag across the surface: the indicator starts at the left end and you really drag the block slowly left in 3D; the flat-surface lever path has its own step (right end, drag right) because the old shaft step could never finish on a flat block.
- Preload and zero the lever: the next step no longer re-zeroes it (the face turned and the needle left 0).
- Comparator radius chart: when the rings would be closer than about 6 px (the usual 10x view) only the heavier labeled ring every .025 is drawn, so the glass no longer shows a moire of hairlines.
- Depth micrometer "Gently run the rod down" (and the other by-hand steps): if you skipped picking a part, the tour now picks one for you, so the step can always be finished by hand (depth micrometer, caliper and vernier).
- Tri Mic "Check the taper": the contacts are backed off when the step starts, so dragging the tool deeper along the arrow works instead of being refused as scratching the bore.
- Tri Mic ratchet: a circular drag now turns it (a smooth circle used to be read as a straight drag), the tour arrow is a circle that starts on the drum, so the setting ring, snug and taper steps can be done by hand.
- Dial indicator "Tap it": the lit window no longer bounces when the plunger is tapped, the camera shows the whole indicator, and a ring, hand and label point at the plunger tip (also on the lever tap step).
- Dial indicator "Zero it before it touches": only the 3D view is lit (no pointer to the side panel) and Show me how turns the bezel with the hand in 3D.
- Dial indicator lever tour: a dial the learner zeroed by hand is kept when the next step starts, even when the needle is off zero for a moment on the spinning shaft.
- Short landscape screens, by-hand steps: a drag arrow can no longer sit under the tool's own toolbar or Go-to bar (the press falls through to the tool), the scene scrolls back into view when the arrow is off-screen (vernier, Gently close it on the part), and the guide card narrows beside the lit window instead of covering the ring (height gage zero steps).
- Height gage "Bring it down to zero by hand": the part slides out from under the scriber first, so dragging the slider down to the plate really reaches zero (before, the scriber stopped on the part).
- Check along the shaft: you now drag the lit shaft left in 3D (arrow and label "The shaft: drag left") instead of using a slider in the side panel; the camera returns to the part and Do it for me drags it by hand.
- Tutorial card on a phone in portrait: when it is taller than the room above or below the lit part it shrinks into the roomier side and scrolls, so it never covers what the step shows.
- Landscape phone: named drag labels are shorter and never sit on the tutorial card; the card can narrow beside a lit window.
- Landscape phone: the "drag to turn the view" label wraps into the free side instead of sitting on the card; the card width fix works with the stronger width rule.
- Comparator: the radius step turns the rings on and draws the big arrow toward the middle of the screen; the circle path ends with the Auto circle button instead of the nearest edge.

## 2026-12-09 (loop) comparator and tour fixes
- Comparator: the 10x/20x/50x/100x lens selector is gone (screen fixed at 10x), with its tour step and every line that pressed it.
- Comparator: a visible Rings button on the glass turns the radius chart on and off (it follows the panel buttons); rings are now every .005 in, heavier and labeled every .025.
- Dial indicator tour step "Check along the shaft": Do it for me brings the tip to light contact so the swing really shows (it used to stop after 8 s with swing 0.0000).
- Tour "Do it for me" on a dropdown really clicks it open and picks the choice.

## 2026-12-09 (loop) Tri Mic ANALYSIS no longer shifts
- The ANALYSIS dock has a fixed height (js/bore.js fitDock no longer re-measures after every step) and the layout guard (js/hudguard.js) no longer slides it about, so the dock, the 3D view, the reading card and the HUD stay put while a run adds steps.

## 2026-12-09 (loop) Tri Mic phone
- Phone view: the "Back to absolute" button no longer makes the reading card taller; it sits in the card top right corner, so pressing HOLD/ZERO/PRESET no longer slides the card up over the 3D keys.


## 2026-12-08 (side session) indicator polish
- Fine knob: only the up/down arrow cursor on hover, press and drag (never the pointer hand).
- Plunger tap: the spindle visibly slides in (0.75 units), holds, then springs out past rest in one damped bounce and settles on the exact starting spot; the needle physics is unchanged.
- Tutorial step "Plunger or lever: which one?" starts with the big needle and the small counter both exactly on 0 (tip free of the work).
- "Let the machine sweep it" now points at the indication graph and says it is only a learning aid, you will not have it at a real machine.
- Orange runout band and high/low are no longer collected while the preload is moving (moving the indicator is not runout); they restart when the preload changes in runout mode.
- Indicator on short landscape phones (about 844x390): the dial close-up sat above the top edge, the indication graph covered the 3D view and the Rotate/Pan/Zoom row, and the readout cards wrapped under the toolbar. Now the close-up and the small graph are hidden there (the graph still opens full size with its expand button), the four readout cards share one row beside the toolbar, nothing overlaps (css/indicator.css, backup .before-landscape; looked at ip-l5.png). Unverified: tutorial steps that spotlight the hidden close-up/graph at that size.
- 2026-12-09 indicator tour at 844x390 (ind-dofm-l.js): all steps advance to FINISH, page errors 0, so hiding #dialMap and the small graph in short landscape breaks no tutorial step. Not yet looked at the spotlight pictures of those steps. NEXT: scan other tools at 390x844 / 844x390.
- Tri Mic on short landscape phones (about 844x390): the tip line ran under the reading card and the 3D view was only 162 px tall. Now the tip line is hidden there, the reading card sits at the bottom and the 3D view is 216 px tall (css/bore.css appended block, backup .before-landscape2, toolscan.js picture sc-bore-l3.png). Phone scan at 390x844 and 844x390 (toolscan.js) found no horizontal overflow in caliper, vernier, micrometer, depth, height, telescopic and comparator.
- 2026-12-09 indicator shader programs (progs3.js/progs4.js): of 23 programs 11 are dissolve3 copies (js/dissolve.js patch(), compiled at the tool's first build-in sweep, all there 1.5 s after load) and the other 12 differ by real features (map, metalMap, vertTangents, doubleSided, toneMapped), so there is no safe near-identical pair to merge without changing looks. No code changed. Only candidate left: the 3 MeshBasic pairs that differ only in toneMapped (programs 6/11/12); needs a look at both materials before touching.
- 2026-12-09 phone/desktop scan (toolscan.js): all 9 public tools at 1100x800 and 1400x850 have no horizontal overflow and 0 page errors; looked at Tri Mic and Dial indicator at 1100x800, no HUD overlaps (the 3D stand sits behind the toolbar, expected). '#drawer' is not a tool (the hash just loads the caliper).
- 2026-12-09 Tri Mic spot-audit finding (steps 7-11 bot clicks outside the lit window): NOT short-landscape specific, same at 1366x768, and not visible bot clicks: they are the silent step enter() hooks in js/guide.js TOURS.bore (pick('holeSel',2), press('#modeSeg [data-m="ring"]'), press('#insBtn')) that set up state when a step opens; the visible hand (boresamp.js, 250 ms samples) only goes to the 3D view / #hudIn / #hudRat. No code change; audit false positive for enter() hooks.
- Indicator on weak devices (js/indicator.js, backup .before-adaptdpr, patch-adaptdpr.js): the 3D view now lowers its resolution a step (2 -> 1.25 -> 1) when it cannot hold about 36 fps (more than 40 slow frames), so a weak phone or laptop stays smooth. Tested with indthr.js (CPU throttle plus device scale 2): at 1x and 4x the ratio stays 2 (frames fast enough, orbit p50 4.2 ms and 20.8 ms), at 10x it falls to 1; ind-controls.js all ok, 0 page errors. Throttle numbers for the indicator at 1100x800: idle p50 4.2 ms (8.3 at 4x), orbit 4.2 ms (20.9 ms at 4x, p95 33), zoom 4.2 ms (8.2 ms at 4x). The loop still renders every frame even when idle (not changed: too many things animate to skip safely).
- Tri Mic (js/bore.js) and Optical comparator (js/comparator.js) now get the same adaptive resolution as the indicator (2 -> 1.25 -> 1 after about 40 frames slower than 28 ms; backups .before-adaptdpr, patch-adaptdpr2.js). toolthr.js with device scale 2: at 1x the ratio stays 2 in both; with the CPU slowed 20x (Tri Mic) and 10x (comparator) it falls to 1. toolscan.js at 1100x800: no overflow, 0 page errors, comparator picture looked at (ad-comparator.png).
- Load re-measure (loadprof.js, headless Edge on the real GPU, no sim files changed): indicator at 1400x850, CPU x1: DOMContentLoaded 4.7-6.4 s, first long task inside the tool frame 3.9-4.4 s (was 7.5 s before PR 168), 145 files, 6.4 MB; caliper 1400x850: first long task 0.57 s, 106 files, 4.5 MB. CPU x4 at 1100x800: DOMContentLoaded 5.9 s, first long task 4.4 s (shader compile, GPU/driver time, not slowed by the CPU throttle), then 24 long tasks / 12.9 s in total from the background warm-up of the other tools. The warm-up already waits for the cover, a quiet moment and skips <=2 cores or <=2 GB; raising that to <=4 would make tab switches on 4-core machines load the tool on open, a trade-off left for the user to decide. Adaptive resolution (indicator, Tri Mic, comparator) now covers every public 3D tool; caliper, depth, micrometer, height and telescopic already had quality tiers.

- 12-09 Indicator: dragging the fine adjust knob no longer nudges the camera (js/indicator.js: orbit is switched off the moment the knob is pressed, not after a 4 px drag). Real-click test fineorbit.js: camera moved 0.43 in before, 0 after.
- 12-09 Tri Mic: the setting-nut arrow now follows the real turn (clockwise = tightens, reading drops; counterclockwise = loosens, reading rises) and the collar turns the same way; tour steps and the replay now say to fully retract the three contacts before the head goes in; the tour note now says more measurements are better, but time is money, so one or two good ones are fine.
- 12-09 Background loading of other tools now skips devices with 4 cores or 4 GB or less (was 2), so weak machines load the open tool as fast as possible.
- 2026-12-09 Height gage on phones (portrait): the reading and error toast no longer covers the Set to field and Go button (css/height.css).
- 2026-12-09 Optical comparator on phones: the button column runs across the top of the 3D view, so it no longer lands on the readout numbers or the screen; on very narrow phones the readout and screen shrink a little to sit side by side (css/comparator.css).
- 2026-12-09 Optical comparator with the phone turned sideways: the screen and the readout are a little smaller and sit side by side instead of overlapping (css/comparator.css).
- 2026-12-09 Height gage on phones: the long reading/error message now sits above the highlighter swatches as well as the Set to row (css/height.css).
- 2026-12-09 Dial indicator on phones: the panel button no longer sits on the graph corner and the first reading card (css/indicator.css).
- 2026-12-09 Tri Mic and Optical comparator on a phone held sideways: the 3D view keeps a usable height and the page scrolls, so the buttons, cards and reading no longer sit on top of each other (css/bore.css, css/comparator.css).
- 2026-12-09 Very small phones (320 px wide): the tool list starts folded so the tool gets the whole width (the arrow button brings it back); the Tri Mic and comparator no longer overlap there (js/shell.js, css/bore.css, css/comparator.css).
- 2026-12-09 Height gage on small laptop and tablet windows: the reading message no longer covers the Go button (css/height.css).
- 2026-12-09 Telescopic gauge on mid-size windows: the slider values (like the depth in the bore) sit above their sliders instead of landing on the reset button (css/telescopic.css).
- 2026-12-09 Tri Mic and dial indicator on tablet-width windows: the Rotate / Pan / Zoom words beside the mouse icons no longer run under the reading card and the graph (css/bore.css, css/indicator.css).
- 2026-12-09 Tri Mic on mid-size windows: the top button strip scrolls sideways when it does not fit; a soft blue glow now shows on the edge that has more buttons to scroll to, so the hidden Tri and Part buttons are discoverable (css/bore.css).
- 2026-12-09 Tri Mic on tablet-width and short landscape windows: with the Tri views switched on, the Front view tile no longer sits under the Show actual button (the tile column starts below it), and on short windows the three tiles get shorter so the last one stays inside the frame (css/bore.css).
- 2026-12-09 The "Go to" box on every tool: its hint text (like "Go to depth 0.55 in" or "Enter inches only here") was cut off at the end on phones and short windows (and 3 px on desktop for the caliper and depth micrometer); the boxes now fit their hints (css/hud.css).
- Telescopic gauge tour: Back / Next buttons stay reachable on short windows (sticky footer in the tour card).
- Examine labels no longer overlap in short windows: with under 340 px of height the cards show just the part name (indicator and comparator, examine.css v=5).
- Examine mode of the outside micrometer and depth micrometer no longer shows a blank screen on phones and short windows (the 3D view was squeezed to 0 px wide); the caliper family also shows only part names in short windows so the cards stop overlapping.
- Dial indicator Practice on a phone: 3D view was a 65 px strip, now fills the space above the practice panel (indicator.css v=45).
- Dial indicator on a phone: the 3D model was drawn tiny (3 px stage) before any mode started; stage now pinned to the top and fills the space (indicator.css v=46).
- OFFLINE ONLY: new Saw layout tool (left bar group Saw). Type stock length, piece length, count, facing allowance and blade kerf; it plans the cuts (each cut costs one kerf), then walks the job in 3D with real buttons: clean the bar, Dykem (dries), scribe each line, mark the waste side, saw on the waste side / on the line / wrong side, measure every piece. Choose "Forget the kerf" to see the classic mistake. Shows a short lesson for each step. Also fixed the readout box covering the first card in the offline mill tools between 901 and 1340 px wide (microhite.css v=5). Stripped from the public build (build-public.js and push-public.ps1 updated).

## 2026-12-09 Tri Mic and comparator
- Tri Mic: drag the ratchet drum straight up or down to open and close the contacts (a circular drag still works); dragging the body slides the tool up and down.
- Tri Mic: moving the tool while the contacts are fully extended in the setting ring or the part shows a warning and does not move it, so the ring and the part do not get scratched.
- Tri Mic: the Auto measure panel is now ANALYSIS: a status chip, "What it did, step by step", "Results" and a "How to read this" box, all readable on phones.
- Comparator: the first time the scale ring is dragged to set an angle, a one-time card points at the protractor knob (on a real comparator you turn that knob; dragging the ring is only for learning). Reset all brings it back.

## 2026-12-09 (later) Tri Mic, comparator, dial indicator
- Tri Mic: the setting ring reads exactly the size marked on it (inches and mm), after Auto measure and the manual nut procedure, for every head.
- Tri Mic: HOLD, ZERO and PRESET are cleared when Auto measure starts, locked while it runs, cleared on a new head or target, explained when pressed, and the reading card shows the mode with a "Back to absolute" button.
- Tri Mic ANALYSIS: every step stays listed (scroll up and down at any time); click a step to go back to that point; numbers are centered; the contacts are backed off before the tool comes out of a ring or bore; the blue arrows before it goes in point inward.
- Tri Mic: the Front, Right and Top view buttons glide smoothly (panes ease out, the camera swings round the part).
- Comparator: the clamps on the screen ring turn with the angle; the knob reminder dims the page and spotlights the knob.
- Dial indicator: an Auto measure button in the HUD.
- Comparator protractor knob (ask I): turning the real 3D knob with the mouse turns the scale ring (about 6 degrees of knob per degree of ring, Shift for fine), and the knob turns when the ring is turned by the slider, the ring or the nudge buttons; dragging the knob does not orbit the camera.
- Tri Mic on a phone: the ratchet guide circle now fits the ratchet's real size on screen (raycast) and loops enough times to cover a full turn, so by-hand ratchet steps can be finished on small screens.
- Comparator "Let's read a radius from a ring": the round edge is outlined in blue on the glass, a dashed white ring in the middle shows where it has to end up, and the big arrow now runs from that edge's own centre to the middle (it follows the part wherever it is, also with the inverted image). The step starts with the part moved off center so the arrow has something to show.
- Dial indicator "Zero again on the contact": you now turn the bezel on the 3D dial by hand (big circling arrow, label, lit dial window), not the Zero here button in the left panel; Do it for me moves the real hand along the bezel.
- Dial indicator "A light touch": only the 3D fine knob is lit (the Preload nudge buttons in the sidebar are no longer lit) and the clamp, post and fine-knob locks are released quietly, so a locked clamp can no longer block the drag.
- Dial indicator "Push the stylus both ways": you press the stylus onto the work and lift it off with the 3D fine knob (lit knob, big drag arrow, Do it for me turns the real knob), not the Indicator height slider in the left panel.
- Dial indicator "Preload and zero the lever": you drag the 3D fine knob down to a light preload and then click and drag the 3D bezel round to zero the lever dial, with the guide arrow and Do it for me working on those 3D parts; the left panel sections are no longer lit.
- Lever dial indicator: press its case (the dial) and drag down or up in the 3D view to lower or lift it onto the work, since the lever mount has no fine knob to grab. The lever tour steps "Preload and zero the lever" and "Push the stylus both ways" use it, with the guide arrow on the case.
- Indicator lever: preload arrow shortened and bezel grab fixed so the lever tour steps work at phone size.
- Comparator: the protractor knob can be grabbed and turned with a finger on touch screens without the camera moving.
- Outside and depth micrometer: Examine mode now fills the whole phone screen instead of leaving an empty band under the model.
- Phones: pressing Practice now glides down to the answer box so it never looks like nothing happened.
- Dial indicator lesson: the hand that shows how to turn the bezel now turns only as far as the 0 needs, so one drag lands it instead of swinging back and forth.
- Comparator lesson: the hand that shows how to slide the part now travels only as far as the edge, instead of sailing far past it.
