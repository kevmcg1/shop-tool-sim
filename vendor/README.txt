Third-party libraries, kept on this site so no tool has to wait on another server. All are MIT-licensed except where noted.
  three.r128.min.js, OrbitControls.r128.js, BufferGeometryUtils.r128.js   three.js r128 (https://threejs.org), for the micrometers and the telescopic gauge
  three/                                                                   three.js 0.170.0 as ES modules (+ addons), for the calipers and the height gage
  clipper.js                                                               Clipper 6.4.2 (Boost licence), for the depth micrometer
Fonts and icons are in fonts/ and js/icons.js (Font Awesome Free 6.5.2 icons, CC BY 4.0).

Changed files (2026-12-27): three.r128.min.js and three/three.module.min.js hold a "soft start".
  The graphics programs of a new 3D view are made side by side while the page keeps moving (KHR_parallel_shader_compile); the picture is drawn when they are ready.
  The untouched files give the same picture, but the page stood still for up to three seconds whenever a tool was opened for the first time.
  New in both: renderer.info.soft (numbers), window.__softBusy() (true while programs are made), window.__gl3d (the 3D views of the page, js/shell.js gives them back when it closes a tool).
  After an update of three.js put the changes in again: the note under the license in both files marks them (search for softStart).
