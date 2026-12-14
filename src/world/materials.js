import * as THREE from 'three';

export function createMaterials() {
  const loader = new THREE.TextureLoader();

  function loadTex(file, repX = 1, repY = 1, repeat = false) {
    const tex = loader.load(`./textures/${file}`);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 16;
    if (repeat) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repX, repY);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    return tex;
  }

  function photoMat(file, { repX = 1, repY = 1, repeat = false, roughness = 0.9, metalness = 0.02 } = {}) {
    return new THREE.MeshStandardMaterial({
      map: loadTex(file, repX, repY, repeat),
      roughness,
      metalness,
    });
  }

  function cutoutMat(file, alphaTest = 0.46) {
    const tex = loadTex(file, 1, 1, false);
    return new THREE.MeshStandardMaterial({
      map: tex,
      transparent: false,
      alphaTest,
      side: THREE.DoubleSide,
      roughness: 0.96,
      metalness: 0.0,
      emissive: new THREE.Color('#22261e'),
      emissiveIntensity: 0.14,
    });
  }

  // Soft neutral plaster/stone sides for non-front faces so buildings look cohesive from 360°
  const neutralStone = photoMat('chapel_south_facade.jpg', { repX: 1, repY: 1, repeat: true, roughness: 0.92 });
  const slateRoof = photoMat('chapel_slate_roof.jpg', { repX: 3, repY: 2, repeat: true, roughness: 0.82, metalness: 0.06 });
  const redTileRoof = photoMat('red_tile_roof.jpg', { repX: 3, repY: 2, repeat: true, roughness: 0.86 });
  const darkTileRoof = photoMat('dark_tile_roof.jpg', { repX: 3, repY: 2, repeat: true, roughness: 0.86 });

  return {
    // Photographic Architectural Materials
    chapelSouth: photoMat('chapel_south_facade.jpg', { roughness: 0.92 }),
    chapelWest: photoMat('chapel_west_facade.jpg', { roughness: 0.92 }),
    chapelStone: neutralStone,
    clochetonBelfry: photoMat('clocheton_belfry.jpg', { roughness: 0.88 }),
    slateRoof,
    redTileRoof,
    darkTileRoof,
    colombagesFront: photoMat('colombages_facade.jpg', { roughness: 0.92 }),
    annexeRougeFront: photoMat('annexe_rouge_facade.jpg', { roughness: 0.92 }),
    auGrandPierre: photoMat('au_grand_pierre.jpg', { roughness: 0.9 }),
    brabantLeftRow: photoMat('brabant_left_row.jpg', { roughness: 0.9 }),
    eastQuayHouses: photoMat('east_quay_houses.jpg', { repX: 2, repY: 1, repeat: true, roughness: 0.9 }),
    brickManor: photoMat('brick_manor.jpg', { roughness: 0.9 }),
    quayStone: photoMat('quay_stone_wall.jpg', { repX: 14, repY: 1, repeat: true, roughness: 0.9 }),

    // Subtle cohesive side/trim materials sampled from the real photos' palette
    whiteWall: new THREE.MeshStandardMaterial({ color: '#ddd9cc', roughness: 0.94 }),
    creamWall: new THREE.MeshStandardMaterial({ color: '#ded4b9', roughness: 0.94 }),
    stoneWall: new THREE.MeshStandardMaterial({ color: '#beb8a6', roughness: 0.94 }),
    stoneCoping: new THREE.MeshStandardMaterial({ color: '#9c988c', roughness: 0.88 }),
    brick: new THREE.MeshStandardMaterial({ color: '#7a4f40', roughness: 0.9 }),
    darkTimber: new THREE.MeshStandardMaterial({ color: '#392e25', roughness: 0.9 }),
    iron: new THREE.MeshStandardMaterial({ color: '#27292c', roughness: 0.5, metalness: 0.65 }),

    // Real Photographic Terrain Textures
    groundParvisTex: loadTex('ground_parvis.jpg', 18, 18, true),
    groundGrassTex: loadTex('ground_grass.jpg', 22, 22, true),
    groundHillTex: loadTex('ground_hill.jpg', 14, 14, true),

    // Real Photographic Sky Dome Texture
    skyPanoTex: loadTex('sky_clouds_pano.jpg', 1, 1, false),

    // Water normal map
    waterNormalsTex: (() => {
      const t = loader.load('./textures/waternormals.png');
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      return t;
    })(),

    // Photorealistic Alpha-Cutout Materials (Trees, Willows, Boats, Cart)
    treePoplar: cutoutMat('tree_poplar.png', 0.44),
    treeOak: cutoutMat('tree_oak.png', 0.44),
    treeLush: cutoutMat('tree_lush.png', 0.42),
    isletWillows: cutoutMat('islet_willows.png', 0.4),
    boatVue1: cutoutMat('boat_vue1.png', 0.38),
    boatVue3: cutoutMat('boat_vue3.png', 0.38),
    horseCart: cutoutMat('horse_cart.png', 0.38),
  };
}
