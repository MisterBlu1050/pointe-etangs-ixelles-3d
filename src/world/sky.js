import * as THREE from 'three';

export const ATMOSPHERE_PRESETS = {
  xviii: {
    label: 'Ciel XVIIIe (fidèle aux vues)',
    fogColor: '#cdd5dc',
    fogNear: 110,
    fogFar: 335,
    skyTint: '#ffffff',
    sunColor: '#fff8ee',
    sunIntensity: 1.55,
    hemiSky: '#dae3eb',
    hemiGround: '#595f4a',
    hemiIntensity: 1.15,
    sunPos: [55, 78, 65],
    waterDeep: '#2c3624',
  },
  morning: {
    label: 'Matin brumeux',
    fogColor: '#dde3e6',
    fogNear: 75,
    fogFar: 260,
    skyTint: '#edf1f5',
    sunColor: '#ffefd9',
    sunIntensity: 1.25,
    hemiSky: '#e0e8ef',
    hemiGround: '#606652',
    hemiIntensity: 1.2,
    sunPos: [85, 42, 35],
    waterDeep: '#353e2f',
  },
  golden: {
    label: "Fin d'après-midi dorée",
    fogColor: '#dfd1bd',
    fogNear: 100,
    fogFar: 310,
    skyTint: '#fae0be',
    sunColor: '#ffd499',
    sunIntensity: 2.05,
    hemiSky: '#ebdac4',
    hemiGround: '#584e39',
    hemiIntensity: 0.95,
    sunPos: [-80, 34, 55],
    waterDeep: '#2e3322',
  },
};

export function createSkyAndLights(scene, materials) {
  // Real photographic Belgian sky panorama extracted directly from vue1.jpg & vue3.jpg!
  const skyGeo = new THREE.SphereGeometry(340, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.56);
  const skyMat = new THREE.MeshBasicMaterial({
    map: materials.skyPanoTex,
    color: new THREE.Color('#ffffff'),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.position.y = -12;
  skyDome.name = 'SkyDome';
  scene.add(skyDome);

  // Soft lower horizon skirt so reflections never see black below horizon
  const lowerGeo = new THREE.SphereGeometry(338, 24, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
  const lowerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#c8d1d8'),
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const lowerDome = new THREE.Mesh(lowerGeo, lowerMat);
  scene.add(lowerDome);

  // Lights
  const hemiLight = new THREE.HemisphereLight(
    ATMOSPHERE_PRESETS.xviii.hemiSky,
    ATMOSPHERE_PRESETS.xviii.hemiGround,
    ATMOSPHERE_PRESETS.xviii.hemiIntensity
  );
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(
    ATMOSPHERE_PRESETS.xviii.sunColor,
    ATMOSPHERE_PRESETS.xviii.sunIntensity
  );
  sunLight.position.set(...ATMOSPHERE_PRESETS.xviii.sunPos);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 10;
  sunLight.shadow.camera.far = 260;
  sunLight.shadow.camera.left = -95;
  sunLight.shadow.camera.right = 95;
  sunLight.shadow.camera.top = 95;
  sunLight.shadow.camera.bottom = -95;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  const fillLight = new THREE.DirectionalLight('#c4d2de', 0.42);
  fillLight.position.set(-45, 24, -40);
  scene.add(fillLight);

  scene.fog = new THREE.Fog(
    ATMOSPHERE_PRESETS.xviii.fogColor,
    ATMOSPHERE_PRESETS.xviii.fogNear,
    ATMOSPHERE_PRESETS.xviii.fogFar
  );

  function applyPreset(key, water) {
    const p = ATMOSPHERE_PRESETS[key] || ATMOSPHERE_PRESETS.xviii;
    skyMat.color.set(p.skyTint);
    lowerMat.color.set(p.fogColor);

    sunLight.color.set(p.sunColor);
    sunLight.intensity = p.sunIntensity;
    sunLight.position.set(...p.sunPos);

    hemiLight.color.set(p.hemiSky);
    hemiLight.groundColor.set(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    scene.fog.color.set(p.fogColor);
    scene.fog.near = p.fogNear;
    scene.fog.far = p.fogFar;

    if (water) water.setAtmosphere(p);
  }

  return {
    applyPreset,
    update(dt) {
      skyDome.rotation.y += dt * 0.0022;
    },
  };
}
