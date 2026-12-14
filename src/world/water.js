import * as THREE from 'three';
import { Water } from 'three/examples/jsm/objects/Water.js';

/**
 * Real-time planar mirror-reflection pond water!
 * Reflects the actual 3D photographic Chapelle Sainte-Croix, trees, willow islet,
 * boats, and photographic cloudy sky in real time with gentle wind-driven ripples.
 */
export function createWater(materials) {
  const waterGeometry = new THREE.PlaneGeometry(175, 195);

  const water = new Water(waterGeometry, {
    textureWidth: 1024,
    textureHeight: 1024,
    waterNormals: materials.waterNormalsTex,
    sunDirection: new THREE.Vector3(0.4, 0.55, 0.65).normalize(),
    sunColor: 0xeee8d8,
    waterColor: 0x2c3624, // natural deep olive-green pond tint matching vue1/vue2/vue3
    distortionScale: 1.45,
    fog: true,
  });

  water.rotation.x = -Math.PI / 2;
  water.position.set(-10, 0.0, 74);
  water.name = 'EtangWater';

  // Slightly increase ripple frequency for realistic calm pond scale
  if (water.material.uniforms.size) {
    water.material.uniforms.size.value = 3.2;
  }

  return {
    mesh: water,
    update(dt) {
      water.material.uniforms.time.value += dt * 0.28;
    },
    setAtmosphere(preset) {
      water.material.uniforms.sunColor.value.set(preset.sunColor);
      water.material.uniforms.waterColor.value.set(preset.waterDeep);
      water.material.uniforms.sunDirection.value.set(...preset.sunPos).normalize();
    },
  };
}
