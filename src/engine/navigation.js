import * as THREE from 'three';

const EYE_HEIGHT = 1.56;
const PLAYER_RADIUS = 0.23;

/**
 * Builds collidable 2D XZ boxes from walls (excluding passable door_host openings)
 * and collidable furniture items.
 */
export function buildColliders(layout) {
  const boxes = [];

  for (const w of layout.walls) {
    if (w.type === 'door_host') continue; // Doorways are passable
    boxes.push({
      id: w.id,
      x1: w.x1,
      z1: w.z1,
      x2: w.x2,
      z2: w.z2
    });
  }

  // Curved bay outer guard collider
  for (const cw of layout.curvedWalls || []) {
    boxes.push({
      id: cw.id,
      x1: cw.centerX - cw.radiusOuter,
      z1: cw.centerZ - cw.radiusOuter,
      x2: cw.centerX - 0.1,
      z2: cw.centerZ + cw.radiusOuter
    });
  }

  for (const f of layout.furniture) {
    if (!f.collidable) continue;
    // Slight inset (0.04m) so narrow bedroom walkways feel comfortable
    const hw = Math.max(0.08, f.w / 2 - 0.04);
    const hd = Math.max(0.08, f.d / 2 - 0.04);
    boxes.push({
      id: f.id,
      x1: f.x - hw,
      z1: f.z - hd,
      x2: f.x + hw,
      z2: f.z + hd
    });
  }

  return boxes;
}

export class NavigationController {
  constructor(camera, domElement, layout, onStateChange) {
    this.camera = camera;
    this.dom = domElement;
    this.layout = layout;
    this.colliders = buildColliders(layout);
    this.onStateChange = onStateChange;

    this.mode = 'firstperson'; // 'firstperson' | 'dollhouse' | 'overhead'
    this.keys = new Set();

    // First-person Euler angles (YXZ) + smooth inertia velocity
    this.yaw = 0.45;
    this.pitch = -0.04;
    this.fpPos = new THREE.Vector3(9.05, EYE_HEIGHT, 12.32);
    this.velLocal = { fwd: 0, strafe: 0 };

    // Orbit state for Dollhouse & Overhead
    this.orbitTarget = new THREE.Vector3(6.6, 0.8, 7.0);
    this.orbitDist = 17.5;
    this.orbitTheta = 0.55;
    this.orbitPhi = 0.85;

    // Virtual joystick input
    this.joyVec = { x: 0, y: 0 };

    // Smooth camera tween
    this.tween = null;

    // Guided tour state
    this.tourActive = false;
    this.tourLoop = true;
    this.tourStepDuration = 4.4;
    this.tourOnComplete = null;
    this.tourIndex = 0;
    this.tourTimer = 0;

    this.dragging = false;
    this.lastPtr = { x: 0, y: 0 };

    this._bindEvents();
    this._syncCameraImmediate();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === '1') this.setMode('firstperson');
      if (k === '2') this.setMode('dollhouse');
      if (k === '3') this.setMode('overhead');
      if (k === 'r') this.resetView();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });

    this.dom.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      this.dragging = true;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      this.stopTour();
    });
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastPtr.x;
      const dy = e.clientY - this.lastPtr.y;
      this.lastPtr = { x: e.clientX, y: e.clientY };
      this._applyLookDelta(dx, dy);
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });

    this.dom.addEventListener(
      'wheel',
      (e) => {
        if (this.mode === 'firstperson') {
          // Gentle forward/back step on scroll in FP
          this._moveLocal(0, e.deltaY > 0 ? -0.35 : 0.35);
        } else {
          this.orbitDist = THREE.MathUtils.clamp(this.orbitDist + e.deltaY * 0.012, 5.5, 32);
        }
      },
      { passive: true }
    );

    // Touch look on main canvas
    let touchId = null;
    this.dom.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          touchId = e.touches[0].identifier;
          this.lastPtr = { x: e.touches[0].clientX, y: e.touches[0].clientY };
          this.stopTour();
        }
      },
      { passive: true }
    );
    this.dom.addEventListener(
      'touchmove',
      (e) => {
        for (const t of e.touches) {
          if (t.identifier === touchId) {
            const dx = t.clientX - this.lastPtr.x;
            const dy = t.clientY - this.lastPtr.y;
            this.lastPtr = { x: t.clientX, y: t.clientY };
            this._applyLookDelta(dx * 1.35, dy * 1.35);
          }
        }
      },
      { passive: true }
    );
    this.dom.addEventListener('touchend', () => {
      touchId = null;
    });
  }

  _applyLookDelta(dx, dy) {
    this.tween = null;
    if (this.mode === 'firstperson') {
      this.yaw -= dx * 0.0042;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0038, -1.15, 1.15);
    } else if (this.mode === 'dollhouse') {
      this.orbitTheta -= dx * 0.006;
      this.orbitPhi = THREE.MathUtils.clamp(this.orbitPhi - dy * 0.006, 0.22, 1.38);
    } else if (this.mode === 'overhead') {
      // Pan in top-down floorplan mode
      const panScale = this.orbitDist * 0.0014;
      this.orbitTarget.x = THREE.MathUtils.clamp(this.orbitTarget.x - dx * panScale, 0, 13);
      this.orbitTarget.z = THREE.MathUtils.clamp(this.orbitTarget.z - dy * panScale, 0, 14.5);
    }
  }

  setJoystick(x, y) {
    this.joyVec.x = x;
    this.joyVec.y = y;
    if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) {
      this.stopTour();
      this.tween = null;
    }
  }

  setMode(newMode) {
    this.mode = newMode;
    this.tween = null;
    if (newMode === 'dollhouse') {
      this.orbitTarget.set(6.5, 0.8, 7.0);
      this.orbitDist = 17.5;
      this.orbitTheta = 0.52;
      this.orbitPhi = 0.86;
    } else if (newMode === 'overhead') {
      this.orbitTarget.set(6.5, 0.0, 6.9);
      this.orbitDist = 20.5;
      this.orbitTheta = 0;
      this.orbitPhi = 0.04;
    }
    this._syncCameraImmediate();
    this.onStateChange?.({ mode: this.mode });
  }

  resetView() {
    this.stopTour();
    if (this.mode === 'firstperson') {
      this.flyToRoom('living_room');
    } else {
      this.setMode(this.mode);
    }
  }

  teleportTo(x, z) {
    this.stopTour();
    const resolved = this._resolveCollision(x, z);
    if (this.mode !== 'firstperson') {
      this.setMode('firstperson');
    }
    this.fpPos.set(resolved.x, EYE_HEIGHT, resolved.z);
    this.tween = null;
  }

  flyToRoom(roomId, immediate = false) {
    const room = this.layout.rooms.find((r) => r.id === roomId);
    if (!room) return;
    if (this.mode !== 'firstperson') {
      this.setMode('firstperson');
    }
    const [tx, ty, tz] = room.cameraView.pos;
    const [lx, ly, lz] = room.cameraView.lookAt;
    const targetVec = new THREE.Vector3(lx - tx, ly - ty, lz - tz).normalize();
    const targetYaw = Math.atan2(-targetVec.x, -targetVec.z);
    const targetPitch = Math.asin(THREE.MathUtils.clamp(targetVec.y, -0.9, 0.9));

    const safe = this._resolveCollision(tx, tz);
    if (immediate) {
      this.fpPos.set(safe.x, EYE_HEIGHT, safe.z);
      this.yaw = targetYaw;
      this.pitch = targetPitch;
      this.tween = null;
      this._syncCameraImmediate();
    } else {
      this.tween = {
        startPos: this.fpPos.clone(),
        endPos: new THREE.Vector3(safe.x, EYE_HEIGHT, safe.z),
        startYaw: this.yaw,
        endYaw: targetYaw,
        startPitch: this.pitch,
        endPitch: targetPitch,
        t: 0,
        duration: 1.05
      };
    }
    this.onStateChange?.({ roomId: room.id });
  }

  startTour({ loop = true, stepDuration = 4.4, onComplete = null } = {}) {
    this.tourActive = true;
    this.tourLoop = loop;
    this.tourStepDuration = stepDuration;
    this.tourOnComplete = onComplete;
    this.tourIndex = 0;
    this.tourTimer = stepDuration;
    this.flyToRoom(this.layout.rooms[0].id);
    this.onStateChange?.({ tourActive: true });
  }

  stopTour() {
    if (!this.tourActive) return;
    this.tourActive = false;
    const cb = this.tourOnComplete;
    this.tourOnComplete = null;
    this.onStateChange?.({ tourActive: false });
    cb?.();
  }

  toggleTour() {
    if (this.tourActive) this.stopTour();
    else this.startTour();
  }

  update(dt) {
    if (this.tourActive) {
      this.tourTimer -= dt;
      if (this.tourTimer <= 0) {
        const nextIdx = this.tourIndex + 1;
        if (!this.tourLoop && nextIdx >= this.layout.rooms.length) {
          this.stopTour();
        } else {
          this.tourIndex = nextIdx % this.layout.rooms.length;
          this.flyToRoom(this.layout.rooms[this.tourIndex].id);
          this.tourTimer = this.tourStepDuration;
        }
      }
    }

    if (this.tween) {
      this.tween.t += dt / this.tween.duration;
      const p = Math.min(1, this.tween.t);
      const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      this.fpPos.lerpVectors(this.tween.startPos, this.tween.endPos, ease);
      // Shortest-angle yaw lerp
      let diff = ((this.tween.endYaw - this.tween.startYaw + Math.PI) % (2 * Math.PI)) - Math.PI;
      if (diff < -Math.PI) diff += 2 * Math.PI;
      this.yaw = this.tween.startYaw + diff * ease;
      this.pitch = THREE.MathUtils.lerp(this.tween.startPitch, this.tween.endPitch, ease);
      if (p >= 1) this.tween = null;
    } else if (this.mode === 'firstperson') {
      const maxSpeed = 2.75;
      let targetFwd = 0;
      let targetStrafe = 0;
      if (this.keys.has('w') || this.keys.has('arrowup')) targetFwd += 1;
      if (this.keys.has('s') || this.keys.has('arrowdown')) targetFwd -= 1;
      if (this.keys.has('a') || this.keys.has('arrowleft')) targetStrafe -= 1;
      if (this.keys.has('d') || this.keys.has('arrowright')) targetStrafe += 1;

      targetFwd -= this.joyVec.y;
      targetStrafe += this.joyVec.x;

      const len = Math.hypot(targetFwd, targetStrafe);
      if (len > 1) {
        targetFwd /= len;
        targetStrafe /= len;
      }

      // Smooth acceleration & deceleration for cinematic architectural walkthrough feel
      const damp = 1 - Math.exp(-10.5 * dt);
      this.velLocal.fwd = THREE.MathUtils.lerp(this.velLocal.fwd, targetFwd * maxSpeed, damp);
      this.velLocal.strafe = THREE.MathUtils.lerp(this.velLocal.strafe, targetStrafe * maxSpeed, damp);

      if (Math.abs(this.velLocal.fwd) > 0.005 || Math.abs(this.velLocal.strafe) > 0.005) {
        this._moveLocal(this.velLocal.strafe * dt, this.velLocal.fwd * dt);
      }
    }

    this._syncCameraImmediate();
  }

  _moveLocal(strafeAmt, fwdAmt) {
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const dx = -sinY * fwdAmt + cosY * strafeAmt;
    const dz = -cosY * fwdAmt - sinY * strafeAmt;

    // Sub-step for smooth wall sliding
    const steps = 3;
    let nx = this.fpPos.x;
    let nz = this.fpPos.z;
    for (let s = 0; s < steps; s++) {
      const res = this._resolveCollision(nx + dx / steps, nz + dz / steps);
      nx = res.x;
      nz = res.z;
    }
    this.fpPos.x = nx;
    this.fpPos.z = nz;
  }

  _resolveCollision(x, z) {
    let rx = THREE.MathUtils.clamp(x, 0.25, 12.6);
    let rz = THREE.MathUtils.clamp(z, 0.25, 14.0);

    for (let pass = 0; pass < 2; pass++) {
      for (const b of this.colliders) {
        const cx = THREE.MathUtils.clamp(rx, b.x1, b.x2);
        const cz = THREE.MathUtils.clamp(rz, b.z1, b.z2);
        const distX = rx - cx;
        const distZ = rz - cz;
        const distSq = distX * distX + distZ * distZ;

        if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
          const dist = Math.sqrt(distSq);
          if (dist > 0.0001) {
            const push = PLAYER_RADIUS - dist;
            rx += (distX / dist) * push;
            rz += (distZ / dist) * push;
          } else {
            // Inside box center fallback: push out along nearest edge
            const dLeft = Math.abs(rx - b.x1);
            const dRight = Math.abs(b.x2 - rx);
            const dTop = Math.abs(rz - b.z1);
            const dBot = Math.abs(b.z2 - rz);
            const minD = Math.min(dLeft, dRight, dTop, dBot);
            if (minD === dLeft) rx = b.x1 - PLAYER_RADIUS;
            else if (minD === dRight) rx = b.x2 + PLAYER_RADIUS;
            else if (minD === dTop) rz = b.z1 - PLAYER_RADIUS;
            else rz = b.z2 + PLAYER_RADIUS;
          }
        }
      }
    }
    return { x: rx, z: rz };
  }

  _syncCameraImmediate() {
    if (this.mode === 'firstperson') {
      this.camera.position.copy(this.fpPos);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    } else {
      const sinP = Math.sin(this.orbitPhi);
      const cosP = Math.cos(this.orbitPhi);
      const sinT = Math.sin(this.orbitTheta);
      const cosT = Math.cos(this.orbitTheta);
      this.camera.position.set(
        this.orbitTarget.x + this.orbitDist * sinP * sinT,
        this.orbitTarget.y + this.orbitDist * cosP,
        this.orbitTarget.z + this.orbitDist * sinP * cosT
      );
      this.camera.lookAt(this.orbitTarget);
    }
  }

  getActiveRoom() {
    const x = this.fpPos.x;
    const z = this.fpPos.z;
    for (const r of this.layout.rooms) {
      const b = r.bounds;
      if (x >= b.x1 && x <= b.x2 && z >= b.z1 && z <= b.z2) return r;
    }
    return null;
  }
}
