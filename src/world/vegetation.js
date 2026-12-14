import * as THREE from 'three';
import { getTerrainHeight, getWestBankX, getEastBankX } from './terrain.js';

function mulberry32(a) {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Photorealistic 3D tree built from 3 crossed alpha-tested photo planes (0°, 60°, 120°).
 * Looks completely natural from 360° orbit, aerial Google Maps view, and Street View,
 * and reflects faithfully in the real-time mirror pond!
 */
function makePhotoTree(mat, width, height, x, z, rotOffset = 0) {
  const g = new THREE.Group();
  const geo = new THREE.PlaneGeometry(width, height);
  geo.translate(0, height / 2, 0);

  for (let i = 0; i < 3; i++) {
    const plane = new THREE.Mesh(geo, mat);
    plane.rotation.y = rotOffset + (i * Math.PI) / 3;
    plane.castShadow = true;
    plane.receiveShadow = false;
    g.add(plane);
  }

  g.position.set(x, getTerrainHeight(x, z) - 0.15, z);
  return g;
}

export function createVegetation(materials) {
  const group = new THREE.Group();
  group.name = 'Vegetation';
  const rng = mulberry32(1755);

  // 1. Îlot aux Saules — REAL photographic gnarled pollarded willows from Vue 3!
  const isletGroup = new THREE.Group();
  const willowGeo = new THREE.PlaneGeometry(11.5, 6.5);
  willowGeo.translate(0, 3.0, 0);
  const wPlane1 = new THREE.Mesh(willowGeo, materials.isletWillows);
  wPlane1.rotation.y = 0.25;
  wPlane1.castShadow = true;
  const wPlane2 = new THREE.Mesh(willowGeo, materials.isletWillows);
  wPlane2.rotation.y = 0.25 + Math.PI / 2;
  wPlane2.castShadow = true;
  isletGroup.add(wPlane1, wPlane2);
  isletGroup.position.set(14.0, getTerrainHeight(14.0, 38.0) - 0.15, 38.0);
  group.add(isletGroup);

  // 2. Iconic trees framing Chapelle Sainte-Croix (Vue 1 & Vue 3)
  // Large autumn-tinted oak right of Chapelle (Vue 1!)
  group.add(makePhotoTree(materials.treeOak, 8.2, 13.5, 16.5, -13.5, 0.2));
  // Slender green trees near Chapelle & Maison à Colombages
  group.add(makePhotoTree(materials.treeLush, 6.2, 10.5, -8.8, -14.2, 0.7));
  group.add(makePhotoTree(materials.treePoplar, 5.2, 16.5, -14.5, -24.5, 0.4));
  group.add(makePhotoTree(materials.treePoplar, 5.4, 16.0, -37.5, -18.0, 1.1));

  // 3. Neat avenue of trees along East Quai de Pierre (Vue 1 right!)
  for (let z = -3; z <= 42; z += 7.5) {
    const h = 9.2 + rng() * 1.8;
    group.add(makePhotoTree(materials.treeOak, h * 0.52, h, 38.0, z, rng() * Math.PI));
  }

  // 4. Dense Lombardy poplar screen along southern East bank (Vue 3 far right!)
  for (let z = 48; z <= 125; z += 5.2) {
    const ex = getEastBankX(z);
    const h1 = 14 + rng() * 5;
    group.add(makePhotoTree(materials.treePoplar, h1 * 0.36, h1, ex + 2.5 + rng() * 2.5, z, rng() * Math.PI));
    const h2 = 15 + rng() * 5;
    group.add(makePhotoTree(materials.treePoplar, h2 * 0.36, h2, ex + 7.5 + rng() * 4.5, z + 2.5, rng() * Math.PI));
  }

  // 5. Tall mature trees lining the West Promenade (Vue 3 foreground left!)
  for (let z = -5; z <= 118; z += 7.5) {
    const wx = getWestBankX(z);
    const h1 = 13.5 + rng() * 4.5;
    const mat1 = rng() > 0.35 ? materials.treeLush : materials.treeOak;
    group.add(makePhotoTree(mat1, h1 * 0.68, h1, wx - 2.0 - rng() * 1.5, z, rng() * Math.PI));

    const h2 = 14.5 + rng() * 4.5;
    group.add(makePhotoTree(materials.treeLush, h2 * 0.72, h2, wx - 10.0 - rng() * 5.0, z + 3.0, rng() * Math.PI));
  }

  // 6. Lush wooded hillside backdrop behind the village (North horizon — Vue 1, 2 & 3)
  for (let x = -85; x <= 80; x += 6.2) {
    const z = -34 - rng() * 22;
    if (Math.abs(x + 54) < 8 && Math.abs(z + 36) < 7) continue; // Keep brick manor visible
    const isPop = rng() > 0.72;
    const h = isPop ? 15 + rng() * 5 : 11 + rng() * 5;
    const mat = isPop ? materials.treePoplar : (rng() > 0.4 ? materials.treeLush : materials.treeOak);
    group.add(makePhotoTree(mat, isPop ? h * 0.36 : h * 0.68, h, x + (rng() - 0.5) * 3, z, rng() * Math.PI));
  }
  for (let x = -110; x <= 110; x += 10.5) {
    const z = -68 - rng() * 28;
    const h = 15 + rng() * 6;
    group.add(makePhotoTree(materials.treeLush, h * 0.72, h, x + (rng() - 0.5) * 5, z, rng() * Math.PI));
  }

  return group;
}
