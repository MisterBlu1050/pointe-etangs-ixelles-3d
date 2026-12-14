import * as THREE from 'three';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Deterministic pseudo-noise for organic terrain undulations
function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

/**
 * Spatial coordinate system (meters, Y = 0 is pond water surface):
 * - North = -Z (Pointe des Étangs, Chapelle Sainte-Croix at x=0, z=-19)
 * - South = +Z (Grand Étang extending southward to z=+165)
 * - East  = +X (Quai de Pierre at x=+36, village & poplar bank)
 * - West  = -X (Tree-lined curving promenade bank at x≈-38..-58)
 */
export function getWestBankX(z) {
  // Gently curving western shoreline matching Vue 3 foreground left
  return -39 - 0.14 * Math.max(0, z) + Math.sin(z * 0.045) * 4.5 - smoothstep(40, 120, z) * 14;
}

export function getEastBankX(z) {
  // Straight stone quay (x = 36) from z = -8 to z = 72, then slight natural curve southward
  if (z < 72) return 36;
  return 36 + Math.sin((z - 72) * 0.04) * 3.5 + smoothstep(72, 130, z) * 6;
}

export function getNorthShoreZ(x) {
  // Slightly curved natural northern shore of the Pointe (z ≈ -6.5 to -9)
  return -7.5 + Math.sin(x * 0.07) * 1.4 - smoothstep(22, 38, x) * 1.0;
}

export function getTerrainHeight(x, z) {
  const northZ = getNorthShoreZ(x);
  const westX = getWestBankX(z);
  const eastX = getEastBankX(z);

  // Distance inside pond (positive = in water, negative = on land)
  const dNorth = z - northZ;
  const dWest = x - westX;
  const dEast = eastX - x;

  // Îlot aux Saules at (x=14, z=38), elliptical mound matching Vue 3
  const dxI = (x - 14) / 7.2;
  const dzI = (z - 38) / 4.8;
  const rI = Math.sqrt(dxI * dxI + dzI * dzI);
  const isletH = rI < 1.35 ? (1 - smoothstep(0.35, 1.3, rI)) * 0.85 : 0;

  // Pond basin check
  const inPond = dNorth > 0 && dWest > 0 && dEast > 0 && z < 165;

  let h = 0;

  if (inPond) {
    // Smooth bathymetry sloping down to -2.2m
    const edgeDist = Math.min(dNorth, dWest, dEast);
    const depth = -2.2 * smoothstep(0, 7.5, edgeDist);
    h = Math.max(depth, isletH - 0.12);
    if (isletH > 0.15) h = isletH;
    return h;
  }

  // Land heights:
  // 1. North parvis & village plateau (z <= northZ)
  const northDist = Math.max(0, northZ - z);
  const parvisRise = smoothstep(0, 5.5, northDist) * 0.95;

  // Rolling Ixellois hillside rising behind the village (z < -30)
  const hillNoise = (valueNoise(x * 0.018, z * 0.018) - 0.5) * 4.5 + (valueNoise(x * 0.05, z * 0.05) - 0.5) * 1.2;
  const backHill = smoothstep(-28, -115, z) * (16.5 + smoothstep(-20, -90, x) * 7.0) + smoothstep(-25, -80, z) * hillNoise;

  // 2. East stone quay (flat at Y = 0.95m near x = 36..52, then gentle rise)
  const eastDist = Math.max(0, x - eastX);
  const eastQuay = z < 76
    ? smoothstep(0, 1.2, eastDist) * 0.95 + smoothstep(18, 95, eastDist) * (7.5 + hillNoise * 0.5)
    : smoothstep(0, 5.5, eastDist) * 1.15 + smoothstep(18, 95, eastDist) * (6.5 + hillNoise * 0.5);

  // 3. West promenade bank (gently sloping from water up to path at ~1.5m, then wooded slope)
  const westDist = Math.max(0, westX - x);
  const westBank = smoothstep(0, 5.5, westDist) * 1.55 + smoothstep(9, 70, westDist) * (12.5 + hillNoise * 0.6);

  // Combine land zones smoothly
  if (z <= northZ && x >= westX && x <= eastX) {
    h = parvisRise + backHill;
  } else if (x > eastX && z > northZ) {
    h = eastQuay;
  } else if (x < westX && z > northZ) {
    h = westBank;
  } else if (x > eastX && z <= northZ) {
    h = Math.max(parvisRise, eastQuay) + backHill * 0.85;
  } else {
    // North-west corner (hill rises steeply behind the timber-framed house, Vue 1 left)
    h = Math.max(parvisRise, westBank) + backHill;
  }

  // Slight organic micro-variation on grassy areas (keep parvis & quay flat)
  const onQuay = x > eastX && x < eastX + 12 && z > -10 && z < 72;
  const onParvis = z < northZ - 1 && z > -26 && x > -34 && x < 38;
  if (!onQuay && !onParvis) {
    h += (valueNoise(x * 0.11, z * 0.11) - 0.5) * 0.25;
  }

  return h;
}

/**
 * Build continuous vertex-colored terrain mesh + dressed stone Quai de Pierre
 */
export function createTerrain(materials) {
  const group = new THREE.Group();
  group.name = 'Terrain';

  const sizeX = 340;
  const sizeZ = 340;
  const segX = 220;
  const segZ = 220;

  const geo = new THREE.PlaneGeometry(sizeX, sizeZ, segX, segZ);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  // Splat weights stored in vertex color: R = dirt parvis/path, G = shoreline grass, B = hill meadow
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i) + 15;
    pos.setZ(i, z);

    const y = getTerrainHeight(x, z);
    pos.setY(i, y);

    const northZ = getNorthShoreZ(x);
    const westX = getWestBankX(z);
    const eastX = getEastBankX(z);

    let wDirt = 0.0;
    let wGrass = 1.0;
    let wHill = 0.0;

    // North dirt parvis in front of Chapelle Sainte-Croix & houses (Vue 1 & 2)
    const parvisMask =
      smoothstep(northZ + 0.5, northZ - 2.5, z) *
      smoothstep(-28, -22, z) *
      smoothstep(-36, -30, x) *
      smoothstep(42, 35, x);
    wDirt = Math.max(wDirt, parvisMask * 0.95);

    // West bank dirt promenade path (Vue 3 foreground left)
    const pathCenterX = westX - 4.8;
    const distPath = Math.abs(x - pathCenterX);
    if (z > -12 && z < 130 && distPath < 3.6) {
      wDirt = Math.max(wDirt, (1 - smoothstep(1.3, 3.5, distPath)) * 0.92);
    }

    // East Quai de Pierre surface
    if (x > eastX - 0.5 && x < eastX + 9.0 && z > -14 && z < 73) {
      const qMask = smoothstep(eastX - 0.3, eastX + 0.6, x) * smoothstep(eastX + 9.0, eastX + 6.5, x);
      wDirt = Math.max(wDirt, qMask * 0.88);
    }

    // Distant green pastoral hills (Vue 3 & 2 background)
    if (z < -30) {
      wHill = smoothstep(-30, -70, z) * 0.9;
    }

    wGrass = Math.max(0.0, 1.0 - Math.min(1.0, wDirt + wHill));
    const sum = wDirt + wGrass + wHill || 1.0;
    colors[i * 3] = wDirt / sum;
    colors[i * 3 + 1] = wGrass / sum;
    colors[i * 3 + 2] = wHill / sum;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  // Photorealistic 3-texture splat terrain material (preserves PBR shadows & fog!)
  const terrainMat = new THREE.MeshStandardMaterial({
    map: materials.groundGrassTex,
    roughness: 0.95,
    metalness: 0.0,
    vertexColors: true,
  });

  terrainMat.onBeforeCompile = (shader) => {
    shader.uniforms.uParvisTex = { value: materials.groundParvisTex };
    shader.uniforms.uHillTex = { value: materials.groundHillTex };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <map_pars_fragment>',
        `#include <map_pars_fragment>
        uniform sampler2D uParvisTex;
        uniform sampler2D uHillTex;`
      )
      .replace(
        '#include <color_fragment>',
        `#ifdef USE_MAP
          vec3 wSplat = vColor.rgb;
          vec4 cGrass = texture2D(map, vMapUv);
          vec4 cParvis = texture2D(uParvisTex, vMapUv * 1.15);
          vec4 cHill = texture2D(uHillTex, vMapUv * 0.7);
          diffuseColor.rgb = cParvis.rgb * wSplat.r + cGrass.rgb * wSplat.g + cHill.rgb * wSplat.b;
        #endif`
      )
      .replace('#include <map_fragment>', '');
  };

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // Dressed Stone Quay Wall along the East edge (Quai de Pierre — Vue 1 right)
  const quayLen = 82;
  const quayWallGeo = new THREE.BoxGeometry(1.1, 2.0, quayLen);
  const quayWall = new THREE.Mesh(quayWallGeo, materials.quayStone);
  quayWall.position.set(36.0, 0.02, -9 + quayLen / 2);
  quayWall.castShadow = true;
  quayWall.receiveShadow = true;
  group.add(quayWall);

  // Stone coping stones along the top edge of the East Quay
  const copingGeo = new THREE.BoxGeometry(1.35, 0.16, quayLen + 0.4);
  const coping = new THREE.Mesh(copingGeo, materials.stoneCoping);
  coping.position.set(36.0, 1.04, -9 + quayLen / 2);
  coping.castShadow = true;
  coping.receiveShadow = true;
  group.add(coping);

  // Short stone quay return at the north-east corner (Vue 1 center-right)
  const northQuayLen = 14;
  const nQuay = new THREE.Mesh(new THREE.BoxGeometry(northQuayLen, 1.9, 1.1), materials.quayStone);
  nQuay.position.set(36.0 - northQuayLen / 2, 0.02, -9.0);
  nQuay.receiveShadow = true;
  group.add(nQuay);

  const nCoping = new THREE.Mesh(new THREE.BoxGeometry(northQuayLen + 0.4, 0.16, 1.35), materials.stoneCoping);
  nCoping.position.set(36.0 - northQuayLen / 2, 1.04, -9.0);
  nCoping.receiveShadow = true;
  group.add(nCoping);

  // Low stone retaining wall on the far north-west edge (Vue 1 & 2 left)
  const nwWall = new THREE.Mesh(new THREE.BoxGeometry(14, 1.1, 0.6), materials.quayStone);
  nwWall.position.set(-29, getTerrainHeight(-29, -15.5) + 0.35, -15.5);
  nwWall.castShadow = true;
  nwWall.receiveShadow = true;
  group.add(nwWall);

  return group;
}
