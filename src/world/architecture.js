import * as THREE from 'three';
import { getTerrainHeight } from './terrain.js';

function addShadow(obj) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return obj;
}

/**
 * Helper: Build a pitched or hipped roof with clean UVs for photographic slate/tile textures
 */
function createRoofGeometry(width, depth, height, hipLeft = 0, hipRight = 0) {
  const hw = width / 2;
  const hd = depth / 2;
  const rl = -hw + hipLeft;
  const rr = hw - hipRight;

  const bl = [-hw, 0, hd];
  const br = [hw, 0, hd];
  const tr = [hw, 0, -hd];
  const tl = [-hw, 0, -hd];
  const rL = [rl, height, 0];
  const rR = [rr, height, 0];

  const verts = [
    ...bl, ...br, ...rR,
    ...bl, ...rR, ...rL,
    ...tr, ...tl, ...rL,
    ...tr, ...rL, ...rR,
    ...tl, ...bl, ...rL,
    ...br, ...tr, ...rR,
  ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();

  const uvs = [];
  for (let i = 0; i < verts.length; i += 3) {
    const vx = verts[i];
    const vy = verts[i + 1];
    const vz = verts[i + 2];
    uvs.push((vx + hw) * 0.085, (vy + Math.abs(vz) * 0.45) * 0.12);
  }
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return geo;
}

/**
 * Helper: Box with distinct material per face [+X, -X, +Y, -Y, +Z, -Z]
 */
function makePhotoBuilding(w, h, d, { frontMat, backMat, leftMat, rightMat, roofMat, roofH, hipL = 0.2, hipR = 0.2, chimneyMat }) {
  const g = new THREE.Group();
  const mats = [
    rightMat,
    leftMat,
    roofMat,
    rightMat,
    frontMat, // +Z faces the pond / viewer
    backMat || frontMat,
  ];
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
  body.position.y = h / 2;
  g.add(body);

  const roof = new THREE.Mesh(createRoofGeometry(w + 0.45, d + 0.65, roofH, hipL, hipR), roofMat);
  roof.position.y = h - 0.06;
  g.add(roof);

  if (chimneyMat) {
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.5, 0.65), chimneyMat);
    chim.position.set(w * 0.25, h + roofH * 0.72, -0.4);
    g.add(chim);
  }

  return addShadow(g);
}

/**
 * 1. CHAPELLE SAINTE-CROIX — Photorealistic multi-view textured 3D monument!
 */
function buildChapelleSainteCroix(materials) {
  const g = new THREE.Group();
  g.name = 'ChapelleSainteCroix';

  const len = 21.2;
  const wid = 10.6;
  const wallH = 5.6;
  const roofH = 6.9;

  // Box with exact photographic South Flank (+Z = 5 real lunette windows from vue2)
  // and real West Portal (-X = from vue1)
  const naveMats = [
    materials.stoneWall,     // +X East wall
    materials.chapelWest,    // -X West portal wall (vue1!)
    materials.slateRoof,     // +Y
    materials.stoneWall,     // -Y
    materials.chapelSouth,   // +Z South flank with 5 real lunette windows (vue2!)
    materials.chapelSouth,   // -Z North flank
  ];
  const nave = new THREE.Mesh(new THREE.BoxGeometry(len, wallH, wid), naveMats);
  nave.position.y = wallH / 2;
  g.add(nave);

  // West triangular gable wall
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-wid / 2, 0);
  gableShape.lineTo(wid / 2, 0);
  gableShape.lineTo(0, roofH);
  gableShape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.6, bevelEnabled: false });
  gableGeo.rotateY(Math.PI / 2);
  const westGable = new THREE.Mesh(gableGeo, materials.stoneWall);
  westGable.position.set(-len / 2 - 0.04, wallH, 0);
  g.add(westGable);

  // Steep weathered grey slate roof (real slate texture from vue2!)
  const roofGeo = createRoofGeometry(len + 0.9, wid + 1.1, roofH + 0.15, 0, 4.3);
  const roof = new THREE.Mesh(roofGeo, materials.slateRoof);
  roof.position.y = wallH - 0.1;
  g.add(roof);

  // Small lean-to stone annex on SW corner (vue2)
  const annex = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.4, 2.5), materials.stoneWall);
  annex.position.set(-len / 2 - 0.95, 1.2, wid / 2 - 1.6);
  g.add(annex);
  const annexRoof = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.18, 2.7), materials.slateRoof);
  annexRoof.position.set(-len / 2 - 0.95, 2.55, wid / 2 - 1.6);
  annexRoof.rotation.z = 0.35;
  g.add(annexRoof);

  // Clocheton (square belfry mapped with real clocheton_belfry.jpg + slate ogee cap & iron cross)
  const clocheton = new THREE.Group();
  clocheton.position.set(-len / 2 + 1.45, wallH + roofH - 1.35, 0);

  const shaft = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 4.9, 2.3),
    [
      materials.clochetonBelfry,
      materials.clochetonBelfry,
      materials.slateRoof,
      materials.slateRoof,
      materials.clochetonBelfry,
      materials.clochetonBelfry,
    ]
  );
  shaft.position.y = 2.45;
  clocheton.add(shaft);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 2.65), materials.slateRoof);
  cornice.position.y = 4.95;
  clocheton.add(cornice);

  const domePts = [
    new THREE.Vector2(1.36, 0),
    new THREE.Vector2(1.2, 0.55),
    new THREE.Vector2(0.86, 1.2),
    new THREE.Vector2(0.4, 1.85),
    new THREE.Vector2(0.16, 2.45),
    new THREE.Vector2(0.11, 3.8),
    new THREE.Vector2(0.03, 4.9),
  ];
  const domeGeo = new THREE.LatheGeometry(domePts, 8);
  domeGeo.rotateY(Math.PI / 8);
  const dome = new THREE.Mesh(domeGeo, materials.slateRoof);
  dome.position.y = 5.0;
  clocheton.add(dome);

  const crossV = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), materials.iron);
  crossV.position.y = 10.45;
  const crossH = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), materials.iron);
  crossH.rotation.z = Math.PI / 2;
  crossH.position.y = 10.8;
  clocheton.add(crossV, crossH);

  g.add(clocheton);

  const px = 2.0;
  const pz = -19.5;
  g.position.set(px, getTerrainHeight(px, pz) - 0.15, pz);
  return addShadow(g);
}

/**
 * 2. MAISON À COLOMBAGES & ANNEXE ROUGE (Photo-textured directly from Vue 1!)
 */
function buildTimberFramedHouse(materials) {
  const g = new THREE.Group();
  g.name = 'MaisonColombages';

  const mainH = makePhotoBuilding(10.6, 6.2, 8.4, {
    frontMat: materials.colombagesFront,
    backMat: materials.whiteWall,
    leftMat: materials.whiteWall,
    rightMat: materials.whiteWall,
    roofMat: materials.darkTileRoof,
    roofH: 4.3,
    hipL: 2.6,
    hipR: 2.6,
    chimneyMat: materials.brick,
  });
  g.add(mainH);

  // Lower attached red-roofed wing (photo-textured directly from Vue 1!)
  const wing = makePhotoBuilding(8.6, 3.2, 6.8, {
    frontMat: materials.annexeRougeFront,
    backMat: materials.whiteWall,
    leftMat: materials.whiteWall,
    rightMat: materials.whiteWall,
    roofMat: materials.redTileRoof,
    roofH: 3.4,
    hipL: 0.7,
    hipR: 1.5,
    chimneyMat: materials.brick,
  });
  wing.position.set(9.4, 0, 0.6);
  g.add(wing);

  const px = -26.5;
  const pz = -18.5;
  g.position.set(px, getTerrainHeight(px, pz) - 0.15, pz);
  g.rotation.y = 0.05;
  return g;
}

export function createArchitecture(materials) {
  const group = new THREE.Group();
  group.name = 'Architecture';

  // 1. Chapelle Sainte-Croix
  group.add(buildChapelleSainteCroix(materials));

  // 2. Maison à Colombages + Annexe Rouge (Vue 1 left)
  group.add(buildTimberFramedHouse(materials));

  // 3. Auberge "AU GRAND PIERRE" & Brabant East Row (Photo-textured directly from Vue 2!)
  const grandPierre = makePhotoBuilding(13.8, 7.2, 8.4, {
    frontMat: materials.auGrandPierre,
    backMat: materials.creamWall,
    leftMat: materials.creamWall,
    rightMat: materials.creamWall,
    roofMat: materials.darkTileRoof,
    roofH: 3.7,
    hipL: 0.3,
    hipR: 0.3,
    chimneyMat: materials.brick,
  });
  grandPierre.position.set(24.5, getTerrainHeight(24.5, -21.8) - 0.15, -21.8);
  group.add(grandPierre);

  const eastCorner = makePhotoBuilding(11.5, 6.4, 7.8, {
    frontMat: materials.brabantLeftRow,
    backMat: materials.whiteWall,
    leftMat: materials.whiteWall,
    rightMat: materials.whiteWall,
    roofMat: materials.redTileRoof,
    roofH: 3.3,
    hipL: 0.3,
    hipR: 0.5,
    chimneyMat: materials.brick,
  });
  eastCorner.position.set(37.2, getTerrainHeight(37.2, -20.5) - 0.15, -20.5);
  group.add(eastCorner);

  // Dark brick square dovecote tower peeking behind "Au Grand Pierre" (Vue 2)
  const tower = new THREE.Group();
  const tBody = new THREE.Mesh(new THREE.BoxGeometry(4.6, 11.8, 4.6), materials.brickManor);
  tBody.position.y = 5.9;
  const tRoof = new THREE.Mesh(new THREE.ConeGeometry(3.65, 3.8, 4), materials.slateRoof);
  tRoof.rotation.y = Math.PI / 4;
  tRoof.position.y = 13.7;
  tower.add(tBody, tRoof);
  tower.position.set(27.5, getTerrainHeight(27.5, -31.5) - 0.3, -31.5);
  group.add(addShadow(tower));

  // 4. Whitewashed Brabant Row behind North-West side of Chapel (photo-textured from Vue 2 left!)
  const nwRow = makePhotoBuilding(18.5, 6.4, 7.2, {
    frontMat: materials.brabantLeftRow,
    backMat: materials.whiteWall,
    leftMat: materials.whiteWall,
    rightMat: materials.whiteWall,
    roofMat: materials.darkTileRoof,
    roofH: 3.3,
    hipL: 0.3,
    hipR: 0.3,
    chimneyMat: materials.brick,
  });
  nwRow.position.set(-16.5, getTerrainHeight(-16.5, -30.5) - 0.25, -30.5);
  group.add(nwRow);

  // 5. East Quai de Pierre Whitewashed Houses Row (photo-textured from Vue 1 right!)
  const quayRow = makePhotoBuilding(48.0, 6.1, 7.6, {
    frontMat: materials.eastQuayHouses,
    backMat: materials.whiteWall,
    leftMat: materials.whiteWall,
    rightMat: materials.whiteWall,
    roofMat: materials.redTileRoof,
    roofH: 3.2,
    hipL: 0.5,
    hipR: 0.5,
    chimneyMat: materials.brick,
  });
  quayRow.position.set(46.2, getTerrainHeight(46.2, 18) - 0.15, 18);
  quayRow.rotation.y = -Math.PI / 2;
  group.add(quayRow);

  // 6. Brick Manor on the wooded hill (photo-textured from Vue 1 top-left!)
  const manor = makePhotoBuilding(12.2, 7.6, 8.2, {
    frontMat: materials.brickManor,
    backMat: materials.brick,
    leftMat: materials.brick,
    rightMat: materials.brick,
    roofMat: materials.slateRoof,
    roofH: 3.8,
    hipL: 1.5,
    hipR: 1.5,
    chimneyMat: materials.brick,
  });
  manor.position.set(-54, getTerrainHeight(-54, -36) - 0.4, -36);
  manor.rotation.y = 0.45;
  group.add(manor);

  return group;
}
