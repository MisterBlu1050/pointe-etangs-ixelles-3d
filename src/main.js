import * as THREE from 'three';
import { createMaterials } from './world/materials.js';
import { createTerrain, getTerrainHeight } from './world/terrain.js';
import { createWater } from './world/water.js';
import { createSkyAndLights } from './world/sky.js';
import { createArchitecture } from './world/architecture.js';
import { createVegetation } from './world/vegetation.js';
import { createLife } from './world/life.js';
import { VIEWPOINTS, LANDMARKS } from './world/landmarks.js';
import { GoogleMapsController } from './ui/mapControls.js';
import { MiniMap } from './ui/minimap.js';

// 1. Setup Renderer, Scene, Camera
const wrap = document.getElementById('canvas-wrap');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
wrap.appendChild(renderer.domElement);

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.3, 600);

// 2. Build 18th-Century World
const materials = createMaterials();
const sky = createSkyAndLights(scene, materials);
const terrain = createTerrain(materials);
scene.add(terrain);

const water = createWater(materials);
scene.add(water.mesh);

const architecture = createArchitecture(materials);
scene.add(architecture);

const vegetation = createVegetation(materials);
scene.add(vegetation);

const life = createLife(materials);
scene.add(life.group);

// 3. Google Maps 3D Controller
const controller = new GoogleMapsController(camera, renderer.domElement);

// 4. UI Elements
const chipsEl = document.getElementById('viewpoint-chips');
const pinsLayer = document.getElementById('pins-layer');
const infoPanel = document.getElementById('info-panel');
const infoTitle = document.getElementById('info-title');
const infoSub = document.getElementById('info-subtitle');
const infoDesc = document.getElementById('info-desc');
const infoRefWrap = document.getElementById('info-ref-wrap');
const infoRefImg = document.getElementById('info-ref-img');
const compareControls = document.getElementById('compare-controls');
const compareSlider = document.getElementById('compare-slider');
const comparePct = document.getElementById('compare-pct');
const compareOverlay = document.getElementById('compare-overlay');
const compareOverlayImg = document.getElementById('compare-overlay-img');
const compassNeedle = document.getElementById('compass-needle');
const btnPegman = document.getElementById('btn-pegman');
const btn2d3d = document.getElementById('btn-2d3d');
const btnAtmo = document.getElementById('btn-atmo');
const btnTogglePins = document.getElementById('btn-toggle-pins');
const controlsHint = document.getElementById('controls-hint');

let activeViewId = 'aerial';
let showPins = true;
let activeTargetForActions = { pos: [4, 3.2, 11], target: [2, 5.2, -19.5] };

// Reset comparison overlay helper
function resetCompareOverlay() {
  compareSlider.value = '0';
  comparePct.textContent = '0%';
  compareOverlay.style.opacity = '0';
  compareOverlay.classList.add('hidden');
}

function showInfoCard({ title, subtitle, description, referenceImg, flyPos, flyTarget }) {
  infoTitle.textContent = title;
  infoSub.textContent = subtitle;
  infoDesc.textContent = description;

  if (referenceImg) {
    infoRefImg.src = referenceImg;
    compareOverlayImg.src = referenceImg;
    infoRefWrap.classList.remove('hidden');
    compareControls.classList.remove('hidden');
  } else {
    infoRefWrap.classList.add('hidden');
    compareControls.classList.add('hidden');
  }

  resetCompareOverlay();
  if (flyPos && flyTarget) {
    activeTargetForActions = { pos: flyPos, target: flyTarget };
  }
  infoPanel.classList.remove('collapsed');
}

function selectViewpoint(vp) {
  activeViewId = vp.id;
  document.querySelectorAll('.gm-chip').forEach((el) => {
    el.classList.toggle('active', el.dataset.id === vp.id);
  });

  controller.flyTo(vp.pos, vp.target, vp.mode, 1.15);
  updateModeUI(vp.mode);

  showInfoCard({
    title: vp.title,
    subtitle: vp.subtitle,
    description: vp.description,
    referenceImg: vp.referenceImg,
    flyPos: vp.pos,
    flyTarget: vp.target,
  });
}

function updateModeUI(mode) {
  const isStreet = mode === 'street';
  btnPegman.classList.toggle('active', isStreet);
  controlsHint.innerHTML = isStreet
    ? '<span><strong>Mode Street View</strong></span><span><strong>Glisser</strong> : Regarder à 360°</span><span><strong>ZQSD / Flèches</strong> : Marcher</span><span><strong>Molette</strong> : Avancer / Reculer</span>'
    : '<span><strong>Clic gauche</strong> : Déplacer</span><span><strong>Clic droit / Shift+Glisser</strong> : Orbite 3D</span><span><strong>Molette</strong> : Zoom</span><span><strong>ZQSD / Flèches</strong> : Naviguer</span>';
}

// 5. Build Quick-Jump Viewpoint Chips
for (const vp of VIEWPOINTS) {
  const btn = document.createElement('button');
  btn.className = 'gm-chip';
  btn.dataset.id = vp.id;
  if (vp.referenceImg && vp.id.startsWith('vue')) {
    btn.innerHTML = `<span class="gm-chip-badge"></span>${vp.shortLabel}`;
  } else {
    btn.textContent = vp.shortLabel;
  }
  btn.addEventListener('click', () => selectViewpoint(vp));
  chipsEl.appendChild(btn);
}

// 6. Build Floating 3D Landmark Pins
const pinNodes = LANDMARKS.map((lm) => {
  const el = document.createElement('button');
  el.className = 'gm-pin';
  el.innerHTML = `<span class="gm-pin-dot"></span><span class="gm-pin-label">${lm.name}</span>`;
  el.addEventListener('click', () => {
    activeViewId = lm.id;
    document.querySelectorAll('.gm-chip').forEach((c) => c.classList.remove('active'));
    controller.flyTo(lm.flyPos, lm.flyTarget, 'street', 1.1);
    updateModeUI('street');
    showInfoCard({
      title: lm.name,
      subtitle: lm.category,
      description: lm.description,
      referenceImg: lm.referenceImg,
      flyPos: lm.flyPos,
      flyTarget: lm.flyTarget,
    });
  });
  pinsLayer.appendChild(el);
  return { lm, el, worldPos: new THREE.Vector3(...lm.pos) };
});

// 7. Interactive 2D Mini-Map
const minimap = new MiniMap(
  document.getElementById('minimap-canvas'),
  (wx, wz) => {
    const gy = Math.max(0.5, getTerrainHeight(wx, wz));
    if (controller.mode === 'street') {
      const look = [wx, gy + 1.8, wz - 16];
      controller.flyTo([wx, gy + 2.0, wz], look, 'street', 0.9);
    } else {
      controller.flyTo([wx + 12, 34, wz + 36], [wx, gy, wz], 'map', 0.9);
    }
  },
  (vp) => selectViewpoint(vp)
);

// 8. Wire UI Controls
document.getElementById('btn-close-info').addEventListener('click', () => {
  infoPanel.classList.add('collapsed');
  resetCompareOverlay();
});

compareSlider.addEventListener('input', () => {
  const val = Number(compareSlider.value);
  comparePct.textContent = `${val}%`;
  if (val > 0) {
    compareOverlay.classList.remove('hidden');
    compareOverlay.style.opacity = String(val / 100);
  } else {
    compareOverlay.style.opacity = '0';
    compareOverlay.classList.add('hidden');
  }
});

document.getElementById('btn-fly-street').addEventListener('click', () => {
  controller.flyTo(activeTargetForActions.pos, activeTargetForActions.target, 'street', 0.95);
  updateModeUI('street');
});

document.getElementById('btn-fly-aerial').addEventListener('click', () => {
  const aerial = VIEWPOINTS.find((v) => v.id === 'aerial');
  selectViewpoint(aerial);
});

btnTogglePins.addEventListener('click', () => {
  showPins = !showPins;
  btnTogglePins.classList.toggle('active', showPins);
  pinsLayer.classList.toggle('hidden', !showPins);
});

btnPegman.addEventListener('click', () => {
  const next = controller.mode === 'street' ? 'map' : 'street';
  controller.setMode(next);
  updateModeUI(next);
});

btn2d3d.addEventListener('click', () => {
  const now2D = controller.toggle2D3D();
  btn2d3d.textContent = now2D ? '2D' : '3D';
  updateModeUI('map');
});

document.getElementById('btn-compass').addEventListener('click', () => {
  controller.resetNorth();
});

document.getElementById('btn-zoom-in').addEventListener('click', () => controller.zoomStep(0.8));
document.getElementById('btn-zoom-out').addEventListener('click', () => controller.zoomStep(1.25));

const atmoOrder = [
  { key: 'xviii', label: '☁️ XVIIIe' },
  { key: 'morning', label: '🌫️ Matin' },
  { key: 'golden', label: '🌅 Doré' },
];
let atmoIdx = 0;
btnAtmo.addEventListener('click', () => {
  atmoIdx = (atmoIdx + 1) % atmoOrder.length;
  const cur = atmoOrder[atmoIdx];
  btnAtmo.textContent = cur.label;
  sky.applyPreset(cur.key, water);
});

// 9. Resize handling
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 10. Start at the iconic 3D Aerial Google Maps overview
selectViewpoint(VIEWPOINTS[0]);

// Expose quick debug hook for automated visual verification
window.__etangs3d = {
  selectViewById(id) {
    const vp = VIEWPOINTS.find((v) => v.id === id);
    if (vp) {
      selectViewpoint(vp);
      // snap immediately if requested
      if (controller.anim) {
        controller.anim.t = controller.anim.duration;
        controller.update(0.01);
      }
    }
  },
  togglePanel(open) {
    infoPanel.classList.toggle('collapsed', !open);
  },
};

// 11. Animation Loop
const clock = new THREE.Clock();
const projVec = new THREE.Vector3();

function updatePins() {
  if (!showPins) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (const pn of pinNodes) {
    projVec.copy(pn.worldPos).project(camera);
    const inFront = projVec.z < 1 && projVec.z > -1;
    const x = (projVec.x * 0.5 + 0.5) * w;
    const y = (-projVec.y * 0.5 + 0.5) * h;
    if (inFront && x > -40 && x < w + 40 && y > 30 && y < h - 30) {
      pn.el.style.display = 'flex';
      pn.el.style.left = `${x.toFixed(1)}px`;
      pn.el.style.top = `${y.toFixed(1)}px`;
    } else {
      pn.el.style.display = 'none';
    }
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  controller.update(dt);
  water.update(dt);
  sky.update(dt);
  life.update(dt, camera);

  renderer.render(scene, camera);

  // Update Google Maps compass & minimap
  const heading = controller.getHeadingDeg();
  compassNeedle.style.transform = `rotate(${-heading}deg)`;
  minimap.render(camera.position, heading, activeViewId);
  updatePins();
}

animate();
