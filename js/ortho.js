/* Orthographic cameras for the tools, as a drop-in for a PerspectiveCamera. window.__orthoCam(THREE, fov, aspect, near, far) returns a PerspectiveCamera
   whose projection is parallel (orthographic): the picture is the size a lens of that field of view would give AT THE ORBIT TARGET, and nothing shrinks with
   distance. It stays a PerspectiveCamera in every other way, so OrbitControls still zooms by moving the camera nearer or farther, camera.aspect, camera.zoom,
   setViewOffset, project() and the tools' own distance maths keep working unchanged. After the controls exist: camera.__orthoAttach(controls).
   Rays: THREE.Raycaster.setFromCamera is patched once so picking uses parallel rays for these cameras. Add ?persp=1 to the address to get the old perspective. */
(function () {
  if (window.__orthoCam) return;
  const persp = (() => { try { return /[?&]persp=1/.test(location.search) || /[?&]persp=1/.test(parent.location.search); } catch (e) { return /[?&]persp=1/.test(location.search); } })();
  window.__orthoCam = (T, fov, aspect, near, far) => {
    const cam = new T.PerspectiveCamera(fov, aspect, near, far);
    if (persp) return cam;
    const base = T.Object3D.prototype.updateMatrixWorld, tmp = new T.Vector3(), tgt = new T.Vector3(); let ctl = null, lastD = -1, lastA = -1, lastZ = -1, lastV = '';
    cam.__ortho = true; cam.__orthoAttach = c => { ctl = c; };
    cam.updateProjectionMatrix = function () {
      const d = ctl ? this.position.distanceTo(ctl.target) : 10, hh = Math.max(d, .01) * Math.tan(this.fov * Math.PI / 360) / this.zoom, hw = hh * this.aspect;
      let l = -hw, r = hw, t = hh, b = -hh; const v = this.view;
      if (v && v.enabled){ const sw = (r - l) / v.fullWidth, sh = (t - b) / v.fullHeight; l += sw * v.offsetX; r = l + sw * v.width; t -= sh * v.offsetY; b = t - sh * v.height; }
      this.projectionMatrix.makeOrthographic(l, r, t, b, this.near, this.far); this.projectionMatrixInverse.copy(this.projectionMatrix).invert();
      lastD = d; lastA = this.aspect; lastZ = this.zoom; lastV = v && v.enabled ? [v.offsetX, v.offsetY, v.width, v.height].join() : '';
    };
    cam.updateMatrixWorld = function (force) {                          // the picture depends on the distance to the target, which the controls change: refresh when it moved
      base.call(this, force);
      const d = ctl ? this.position.distanceTo(ctl.target) : 10, v = this.view, vs = v && v.enabled ? [v.offsetX, v.offsetY, v.width, v.height].join() : '';
      if (Math.abs(d - lastD) > 1e-6 || this.aspect !== lastA || this.zoom !== lastZ || vs !== lastV) this.updateProjectionMatrix();
    };
    cam.updateProjectionMatrix();
    return cam;
  };
  const RC = window.THREE && THREE.Raycaster; const patch = T => {
    if (!T || !T.Raycaster || T.Raycaster.prototype.__orthoPatched) return; const sfc = T.Raycaster.prototype.setFromCamera; T.Raycaster.prototype.__orthoPatched = true;
    T.Raycaster.prototype.setFromCamera = function (coords, camera) {
      if (camera && camera.__ortho){ this.ray.origin.set(coords.x, coords.y, (camera.near + camera.far) / (camera.near - camera.far)).unproject(camera); this.ray.direction.set(0, 0, -1).transformDirection(camera.matrixWorld); this.camera = camera; }
      else sfc.call(this, coords, camera);
    };
  };
  const old = window.__orthoCam; window.__orthoCam = (T, a, b, c, d) => { patch(T); return old(T, a, b, c, d); };
})();
