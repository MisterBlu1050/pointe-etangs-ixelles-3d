import { getEastBankX, getNorthShoreZ, getWestBankX } from '../world/terrain.js';
import { LANDMARKS, VIEWPOINTS } from '../world/landmarks.js';

export class MiniMap {
  constructor(canvas, onSelectWorldPoint, onSelectViewpoint) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onSelectWorldPoint = onSelectWorldPoint;
    this.onSelectViewpoint = onSelectViewpoint;

    // World bounds mapped to minimap
    this.minX = -75;
    this.maxX = 65;
    this.minZ = -48;
    this.maxZ = 105;

    this.baseCanvas = document.createElement('canvas');
    this.baseCanvas.width = canvas.width;
    this.baseCanvas.height = canvas.height;
    this._renderStaticMap();

    this.canvas.addEventListener('click', (e) => this._handleClick(e));
  }

  worldToMap(x, z) {
    const u = (x - this.minX) / (this.maxX - this.minX);
    const v = (z - this.minZ) / (this.maxZ - this.minZ);
    return [u * this.canvas.width, v * this.canvas.height];
  }

  mapToWorld(mx, my) {
    const x = this.minX + (mx / this.canvas.width) * (this.maxX - this.minX);
    const z = this.minZ + (my / this.canvas.height) * (this.maxZ - this.minZ);
    return [x, z];
  }

  _renderStaticMap() {
    const ctx = this.baseCanvas.getContext('2d');
    const W = this.baseCanvas.width;
    const H = this.baseCanvas.height;

    // Google Maps land base (soft warm park green + cream village)
    ctx.fillStyle = '#dce7cc';
    ctx.fillRect(0, 0, W, H);

    // Village parvis / street beige area
    const [px1, pz1] = this.worldToMap(-36, -34);
    const [px2, pz2] = this.worldToMap(48, -7);
    ctx.fillStyle = '#efe9dc';
    ctx.fillRect(px1, pz1, px2 - px1, pz2 - pz1);

    // East Quai de Pierre road strip
    const [qx1, qz1] = this.worldToMap(36, -12);
    const [qx2, qz2] = this.worldToMap(46, 52);
    ctx.fillStyle = '#e5dfd2';
    ctx.fillRect(qx1, qz1, qx2 - qx1, qz2 - qz1);

    // Grand Étang water polygon
    ctx.beginPath();
    let started = false;
    for (let x = -40; x <= 36; x += 2) {
      const [mx, my] = this.worldToMap(x, getNorthShoreZ(x));
      if (!started) {
        ctx.moveTo(mx, my);
        started = true;
      } else {
        ctx.lineTo(mx, my);
      }
    }
    for (let z = -8; z <= 105; z += 4) {
      const [mx, my] = this.worldToMap(getEastBankX(z), z);
      ctx.lineTo(mx, my);
    }
    for (let z = 105; z >= -8; z -= 4) {
      const [mx, my] = this.worldToMap(getWestBankX(z), z);
      ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.fillStyle = '#a3ccff';
    ctx.fill();
    ctx.strokeStyle = '#7bb0ee';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Îlot aux Saules
    const [ix, iy] = this.worldToMap(14, 38);
    ctx.beginPath();
    ctx.ellipse(ix, iy, 9, 6, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#9ac586';
    ctx.fill();
    ctx.strokeStyle = '#6f9c5d';
    ctx.lineWidth = 1;
    ctx.stroke();

    // West Promenade path line
    ctx.beginPath();
    for (let z = -6; z <= 102; z += 5) {
      const [mx, my] = this.worldToMap(getWestBankX(z) - 4.8, z);
      if (z === -6) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    ctx.strokeStyle = '#d4c3a3';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Building footprints (Google Maps crisp grey/warm blocks)
    const drawFootprint = (x, z, w, d, color = '#d6cfc4') => {
      const [x1, y1] = this.worldToMap(x - w / 2, z - d / 2);
      const [x2, y2] = this.worldToMap(x + w / 2, z + d / 2);
      ctx.fillStyle = color;
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
      ctx.strokeStyle = '#9a9285';
      ctx.lineWidth = 1;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
    };

    // Chapelle Sainte-Croix (highlighted slightly)
    drawFootprint(2, -19.5, 21, 10.6, '#c7b8a1');
    // Timber-framed house + wing
    drawFootprint(-26.5, -18.5, 10.2, 8.4);
    drawFootprint(-17.5, -18.0, 8.4, 6.8);
    // East row ("Au Grand Pierre")
    drawFootprint(26, -21.5, 28, 8.0);
    // East Quay row
    drawFootprint(46.2, 18, 7.2, 52);

    // Subtle labels
    ctx.fillStyle = '#3c4043';
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    const [cx, cy] = this.worldToMap(2, -28);
    ctx.fillText('Chapelle Ste-Croix', cx, cy);

    ctx.fillStyle = '#1a5fa8';
    ctx.font = 'italic 600 10px Inter, system-ui, sans-serif';
    const [ex, ey] = this.worldToMap(-6, 56);
    ctx.fillText('Grand Étang d\'Ixelles', ex, ey);
  }

  _handleClick(e) {
    const rect = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - rect.left) / rect.width) * this.canvas.width;
    const my = ((e.clientY - rect.top) / rect.height) * this.canvas.height;

    // Check if user clicked near one of the 3 reference Viewpoint blue dots
    for (const vpId of ['vue1', 'vue2', 'vue3']) {
      const vp = VIEWPOINTS.find((v) => v.id === vpId);
      if (!vp) continue;
      const [vx, vy] = this.worldToMap(vp.pos[0], vp.pos[2]);
      if (Math.hypot(mx - vx, my - vy) < 11) {
        this.onSelectViewpoint(vp);
        return;
      }
    }

    const [wx, wz] = this.mapToWorld(mx, my);
    this.onSelectWorldPoint(wx, wz);
  }

  render(cameraPos, headingDeg, activeViewId) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.drawImage(this.baseCanvas, 0, 0);

    // Draw reference viewpoint blue dots (Google Street View photosphere style!)
    for (const [idx, vpId] of ['vue1', 'vue2', 'vue3'].entries()) {
      const vp = VIEWPOINTS.find((v) => v.id === vpId);
      if (!vp) continue;
      const [vx, vy] = this.worldToMap(vp.pos[0], vp.pos[2]);
      const isAct = activeViewId === vpId;

      ctx.beginPath();
      ctx.arc(vx, vy, isAct ? 6.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = isAct ? '#ea4335' : '#1a73e8';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 8px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), vx, vy + 0.5);
    }

    // Draw subtle red landmark pins
    for (const lm of LANDMARKS) {
      const [lx, ly] = this.worldToMap(lm.pos[0], lm.pos[2]);
      ctx.beginPath();
      ctx.arc(lx, ly, 2.8, 0, Math.PI * 2);
      ctx.fillStyle = '#d93025';
      ctx.fill();
    }

    // Draw live camera position & FOV cone
    const [cx, cy] = this.worldToMap(cameraPos.x, cameraPos.z);
    const rad = ((headingDeg - 90) * Math.PI) / 180; // 0 deg North = -Y on canvas

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rad);

    // Translucent blue Google Maps heading cone
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    grad.addColorStop(0, 'rgba(26, 115, 232, 0.45)');
    grad.addColorStop(1, 'rgba(26, 115, 232, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 26, -0.5, 0.5);
    ctx.closePath();
    ctx.fill();

    // Blue location dot with white halo
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = '#1a73e8';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}
