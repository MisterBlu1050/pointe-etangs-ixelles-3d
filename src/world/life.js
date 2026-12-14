import * as THREE from 'three';
import { getTerrainHeight } from './terrain.js';

/**
 * Photorealistic living scene elements extracted directly from the 3 historical views:
 * - Real wooden rowboats with passengers (boat_vue1.png, boat_vue3.png)
 * - Real horse-drawn wooden farm carts (horse_cart.png)
 * - Graceful swans & ducks swimming around Îlot aux Saules
 */
function makePhotoBillboard(mat, width, height) {
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height / 2, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function makeWaterbird(isSwan = true) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: isSwan ? '#f4f2ec' : '#524a3e',
    roughness: 0.78,
  });
  const body = new THREE.Mesh(new THREE.SphereGeometry(isSwan ? 0.24 : 0.14, 8, 6), mat);
  body.scale.set(1.4, 0.72, 0.88);
  body.position.y = 0.1;
  g.add(body);

  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(isSwan ? 0.04 : 0.03, isSwan ? 0.06 : 0.04, isSwan ? 0.42 : 0.15, 6),
    mat
  );
  neck.position.set(isSwan ? 0.24 : 0.12, isSwan ? 0.32 : 0.18, 0);
  neck.rotation.z = -0.25;
  g.add(neck);

  return g;
}

export function createLife(materials) {
  const group = new THREE.Group();
  group.name = 'Life';

  // 1. Real photographic rowboats gently bobbing & gliding on the pond
  const boats = [];
  const boatConfigs = [
    { x: 10.5, z: 16.5, w: 4.8, h: 2.0, mat: materials.boatVue1, phase: 0, amp: 1.8, speed: 0.14 },
    { x: -1.5, z: 36.5, w: 5.0, h: 1.9, mat: materials.boatVue3, phase: 1.8, amp: 2.6, speed: 0.11 },
    { x: -12.0, z: 12.0, w: 3.8, h: 1.5, mat: materials.boatVue3, phase: 3.1, amp: 1.5, speed: 0.09 },
  ];
  for (const bc of boatConfigs) {
    const mesh = makePhotoBillboard(bc.mat, bc.w, bc.h);
    mesh.position.set(bc.x, -0.08, bc.z);
    group.add(mesh);
    boats.push({ mesh, ...bc });
  }

  // 2. Real photographic horse-drawn farm carts (Vue 2 right of Chapel & Vue 1 East Quay)
  const carts = [];
  const cart1 = makePhotoBillboard(materials.horseCart, 5.4, 3.0);
  cart1.position.set(14.5, getTerrainHeight(14.5, -11.8) - 0.1, -11.8);
  group.add(cart1);
  carts.push(cart1);

  const cart2 = makePhotoBillboard(materials.horseCart, 5.0, 2.8);
  cart2.position.set(40.8, getTerrainHeight(40.8, 15.5) - 0.1, 15.5);
  group.add(cart2);
  carts.push(cart2);

  // 3. Swans & Ducks around Îlot aux Saules (Vue 3!)
  const birds = [];
  const birdSpecs = [
    { cx: 18.5, cz: 41.5, r: 2.6, speed: 0.16, swan: true, ph: 0 },
    { cx: 22.5, cz: 39.0, r: 2.2, speed: -0.13, swan: true, ph: 1.5 },
    { cx: 9.0, cz: 43.0, r: 2.4, speed: 0.2, swan: false, ph: 0.8 },
    { cx: 20.0, cz: 34.5, r: 1.9, speed: 0.22, swan: false, ph: 2.4 },
    { cx: -11.0, cz: 44.5, r: 2.8, speed: -0.17, swan: false, ph: 3.9 },
  ];
  for (const bs of birdSpecs) {
    const m = makeWaterbird(bs.swan);
    group.add(m);
    birds.push({ mesh: m, ...bs });
  }

  let elapsed = 0;
  return {
    group,
    update(dt, camera) {
      elapsed += dt;
      // Gently billboard boats & carts horizontally toward the camera so they never look paper-thin
      for (const b of boats) {
        const t = elapsed * b.speed + b.phase;
        b.mesh.position.x = b.x + Math.sin(t) * b.amp;
        b.mesh.position.y = -0.08 + Math.sin(elapsed * 1.5 + b.phase) * 0.03;
        if (camera) {
          const dx = camera.position.x - b.mesh.position.x;
          const dz = camera.position.z - b.mesh.position.z;
          b.mesh.rotation.y = Math.atan2(dx, dz);
        }
      }
      if (camera) {
        for (const c of carts) {
          const dx = camera.position.x - c.position.x;
          const dz = camera.position.z - c.position.z;
          c.rotation.y = Math.atan2(dx, dz);
        }
      }
      for (const bd of birds) {
        const a = elapsed * bd.speed + bd.ph;
        const nx = bd.cx + Math.cos(a) * bd.r;
        const nz = bd.cz + Math.sin(a) * bd.r * 0.65;
        bd.mesh.position.set(nx, 0.0, nz);
        bd.mesh.rotation.y = -a + (bd.speed > 0 ? Math.PI / 2 : -Math.PI / 2);
      }
    },
  };
}
