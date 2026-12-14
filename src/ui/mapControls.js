import * as THREE from 'three';
import { getTerrainHeight } from '../world/terrain.js';

/**
 * Authentic Google Maps 3D + Street View camera controller:
 * - Map 3D mode:
 *     Left-drag: Pan across ground plane (just like Google Maps)
 *     Right-drag or Shift/Ctrl + Left-drag: Orbit & Tilt 3D
 *     Wheel: Smooth zoom in/out
 * - Street View mode:
 *     Left-drag: 360° look around
 *     WASD / Arrows: Walk smoothly along ground/water
 *     Wheel: Gentle dolly / FOV zoom
 */
export class GoogleMapsController {
  constructor(camera, domElement) {
    this.camera = camera;
    this.dom = domElement;
    this.mode = 'map'; // 'map' | 'street'

    // Orbit / Map spherical coordinates around target
    this.target = new THREE.Vector3(4, 2, -6);
    this.yaw = 0.35;       // radians around Y
    this.pitch = 0.44;     // radians above horizontal (0.04..1.52)
    this.distance = 88;    // distance from target

    // Street View look angles
    this.svPos = new THREE.Vector3(4, 2.7, 13);
    this.svYaw = 0;
    this.svPitch = 0.05;

    // Smooth animation state
    this.anim = null;

    // Pointer & keyboard state
    this.dragging = false;
    this.dragButton = 0;
    this.lastX = 0;
    this.lastY = 0;
    this.keys = new Set();
    this.onCameraChange = null;

    this._syncFromCameraInitial();
    this._bindEvents();
  }

  _syncFromCameraInitial() {
    this.applyImmediate();
  }

  setMode(newMode) {
    if (this.mode === newMode) return;
    this.mode = newMode;
    if (newMode === 'street') {
      // Drop smoothly down to eye level near current look target or camera
      const gx = THREE.MathUtils.clamp(this.camera.position.x, -65, 58);
      const gz = THREE.MathUtils.clamp(this.camera.position.z, -35, 110);
      const gy = Math.max(0.9, getTerrainHeight(gx, gz)) + 1.75;
      this.svPos.set(gx, gy, gz);
      const dir = new THREE.Vector3().subVectors(this.target, this.svPos).normalize();
      this.svYaw = Math.atan2(-dir.x, -dir.z);
      this.svPitch = THREE.MathUtils.clamp(Math.asin(dir.y), -0.45, 0.55);
    } else {
      // Pull back slightly into Google Maps 3D orbit from current street view
      const forward = new THREE.Vector3(
        -Math.sin(this.svYaw),
        0,
        -Math.cos(this.svYaw)
      );
      this.target.copy(this.svPos).addScaledVector(forward, 22);
      this.target.y = Math.max(0.5, getTerrainHeight(this.target.x, this.target.z));
      this.yaw = this.svYaw;
      this.pitch = 0.45;
      this.distance = 55;
    }
    this.applyImmediate();
  }

  flyTo(posArr, targetArr, mode = 'map', duration = 1.15) {
    const startPos = this.camera.position.clone();
    const startTarget = this.getLookTarget();
    const endPos = new THREE.Vector3(...posArr);
    const endTarget = new THREE.Vector3(...targetArr);

    this.anim = {
      t: 0,
      duration,
      startPos,
      startTarget,
      endPos,
      endTarget,
      endMode: mode,
    };
  }

  getLookTarget() {
    if (this.mode === 'map') return this.target.clone();
    const dir = new THREE.Vector3(
      -Math.sin(this.svYaw) * Math.cos(this.svPitch),
      Math.sin(this.svPitch),
      -Math.cos(this.svYaw) * Math.cos(this.svPitch)
    );
    return this.svPos.clone().addScaledVector(dir, 25);
  }

  getHeadingDeg() {
    // 0 = looking North (-Z), 90 = East (+X)
    const raw = this.mode === 'map' ? -this.yaw : -this.svYaw;
    return ((THREE.MathUtils.radToDeg(raw) % 360) + 360) % 360;
  }

  resetNorth() {
    if (this.mode === 'map') {
      const endPos = new THREE.Vector3(
        this.target.x,
        this.target.y + Math.sin(this.pitch) * this.distance,
        this.target.z + Math.cos(this.pitch) * this.distance
      );
      this.flyTo([endPos.x, endPos.y, endPos.z], [this.target.x, this.target.y, this.target.z], 'map', 0.65);
    } else {
      const t = this.svPos.clone().add(new THREE.Vector3(0, 0, -25));
      this.flyTo([this.svPos.x, this.svPos.y, this.svPos.z], [t.x, t.y, t.z], 'street', 0.6);
    }
  }

  toggle2D3D() {
    this.mode = 'map';
    const isTopDown = this.pitch > 1.15;
    const targetPitch = isTopDown ? 0.44 : 1.48;
    const targetDist = isTopDown ? Math.min(this.distance, 86) : Math.max(this.distance, 110);
    const endPos = new THREE.Vector3(
      this.target.x + Math.sin(this.yaw) * Math.cos(targetPitch) * targetDist,
      this.target.y + Math.sin(targetPitch) * targetDist,
      this.target.z + Math.cos(this.yaw) * Math.cos(targetPitch) * targetDist
    );
    this.flyTo([endPos.x, endPos.y, endPos.z], [this.target.x, this.target.y, this.target.z], 'map', 0.75);
    return !isTopDown;
  }

  zoomStep(factor) {
    if (this.mode === 'map') {
      this.distance = THREE.MathUtils.clamp(this.distance * factor, 10, 175);
      this.applyImmediate();
    } else {
      const forward = new THREE.Vector3(-Math.sin(this.svYaw), 0, -Math.cos(this.svYaw));
      this.svPos.addScaledVector(forward, factor < 1 ? 4.5 : -4.5);
      this._clampStreetPos();
      this.applyImmediate();
    }
  }

  rotateStep(deltaRad) {
    if (this.mode === 'map') {
      this.yaw += deltaRad;
    } else {
      this.svYaw += deltaRad;
    }
    this.applyImmediate();
  }

  _clampStreetPos() {
    this.svPos.x = THREE.MathUtils.clamp(this.svPos.x, -80, 68);
    this.svPos.z = THREE.MathUtils.clamp(this.svPos.z, -45, 115);
    const gH = getTerrainHeight(this.svPos.x, this.svPos.z);
    const minH = Math.max(1.5, gH + 1.65);
    if (this.svPos.y < minH) this.svPos.y = minH;
  }

  applyImmediate() {
    if (this.mode === 'map') {
      const cosP = Math.cos(this.pitch);
      this.camera.position.set(
        this.target.x + Math.sin(this.yaw) * cosP * this.distance,
        this.target.y + Math.sin(this.pitch) * this.distance,
        this.target.z + Math.cos(this.yaw) * cosP * this.distance
      );
      this.camera.lookAt(this.target);
    } else {
      this.camera.position.copy(this.svPos);
      const look = this.getLookTarget();
      this.camera.lookAt(look);
    }
    if (this.onCameraChange) this.onCameraChange();
  }

  _bindEvents() {
    this.dom.addEventListener('contextmenu', (e) => e.preventDefault());

    this.dom.addEventListener('pointerdown', (e) => {
      this.anim = null;
      this.dragging = true;
      this.dragButton = e.button;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.dom.setPointerCapture(e.pointerId);
    });

    this.dom.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;

      if (this.mode === 'street') {
        this.svYaw += dx * 0.0042;
        this.svPitch = THREE.MathUtils.clamp(this.svPitch + dy * 0.0036, -0.65, 0.72);
        this.applyImmediate();
        return;
      }

      // Google Maps 3D mode:
      // Right-drag or Shift/Ctrl + Left-drag => Orbit & Tilt
      const isOrbit = this.dragButton === 2 || e.shiftKey || e.ctrlKey;
      if (isOrbit) {
        this.yaw -= dx * 0.0055;
        this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.005, 0.08, 1.5);
      } else {
        // Left-drag => Pan across map plane
        const panScale = this.distance * 0.00145;
        const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
        const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.target.addScaledVector(right, -dx * panScale);
        this.target.addScaledVector(forward, dy * panScale);
        this.target.x = THREE.MathUtils.clamp(this.target.x, -85, 75);
        this.target.z = THREE.MathUtils.clamp(this.target.z, -55, 115);
      }
      this.applyImmediate();
    });

    this.dom.addEventListener('pointerup', (e) => {
      this.dragging = false;
      try {
        this.dom.releasePointerCapture(e.pointerId);
      } catch {}
    });

    this.dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.anim = null;
        const factor = e.deltaY > 0 ? 1.1 : 0.91;
        this.zoomStep(factor);
      },
      { passive: false }
    );

    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
  }

  update(dt) {
    // 1. Handle smooth flyTo animation
    if (this.anim) {
      this.anim.t += dt;
      const u = Math.min(1, this.anim.t / this.anim.duration);
      // Cubic ease-in-out
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;

      const curPos = new THREE.Vector3().lerpVectors(this.anim.startPos, this.anim.endPos, ease);
      const curTarget = new THREE.Vector3().lerpVectors(this.anim.startTarget, this.anim.endTarget, ease);

      this.camera.position.copy(curPos);
      this.camera.lookAt(curTarget);
      if (this.onCameraChange) this.onCameraChange();

      if (u >= 1) {
        const endMode = this.anim.endMode;
        const endPos = this.anim.endPos.clone();
        const endTarget = this.anim.endTarget.clone();
        this.anim = null;

        this.mode = endMode;
        if (endMode === 'map') {
          this.target.copy(endTarget);
          const off = new THREE.Vector3().subVectors(endPos, endTarget);
          this.distance = Math.max(8, off.length());
          this.pitch = THREE.MathUtils.clamp(Math.asin(off.y / this.distance), 0.06, 1.5);
          this.yaw = Math.atan2(off.x, off.z);
        } else {
          this.svPos.copy(endPos);
          const dir = new THREE.Vector3().subVectors(endTarget, endPos).normalize();
          this.svYaw = Math.atan2(-dir.x, -dir.z);
          this.svPitch = THREE.MathUtils.clamp(Math.asin(dir.y), -0.65, 0.72);
        }
        this.applyImmediate();
      }
      return;
    }

    // 2. Keyboard navigation (WASD / ZQSD / Arrows)
    if (this.keys.size === 0) return;

    const fwd =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const str =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const rot = (this.keys.has('KeyQ') ? 1 : 0) - (this.keys.has('KeyE') ? 1 : 0);

    if (fwd === 0 && str === 0 && rot === 0) return;

    if (this.mode === 'street') {
      const speed = 14 * dt;
      this.svYaw += rot * 1.4 * dt;
      const forward = new THREE.Vector3(-Math.sin(this.svYaw), 0, -Math.cos(this.svYaw));
      const right = new THREE.Vector3(Math.cos(this.svYaw), 0, -Math.sin(this.svYaw));
      this.svPos.addScaledVector(forward, fwd * speed);
      this.svPos.addScaledVector(right, str * speed);
      const gh = getTerrainHeight(this.svPos.x, this.svPos.z);
      this.svPos.y = Math.max(2.0, gh + 1.75);
      this._clampStreetPos();
    } else {
      const speed = Math.max(18, this.distance * 0.55) * dt;
      this.yaw += rot * 1.3 * dt;
      const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      this.target.addScaledVector(forward, fwd * speed);
      this.target.addScaledVector(right, str * speed);
      this.target.x = THREE.MathUtils.clamp(this.target.x, -85, 75);
      this.target.z = THREE.MathUtils.clamp(this.target.z, -55, 115);
    }
    this.applyImmediate();
  }
}
