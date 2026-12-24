// terrainRenderer.js — pre-renders the valley floor once (biomes, river, roads, bridge),
// then blits the camera window each frame. Scatter (trees/rocks) draws live for depth sorting.
import { WORLD, RIVER, LAKE, ROAD_EDGES, edgePoints, mulberry32 } from './worldLayout.js';

export const TERRAIN_SCALE = 0.5;
let terrainCanvas = null;

function blob(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.29); ctx.fill();
}
export function buildTerrain(seed = 14) {
  const c = document.createElement('canvas');
  c.width = WORLD.w * TERRAIN_SCALE; c.height = WORLD.h * TERRAIN_SCALE;
  const ctx = c.getContext('2d');
  ctx.scale(TERRAIN_SCALE, TERRAIN_SCALE);
  const rnd = mulberry32(seed * 31 + 7);
  // Sea
  const sea = ctx.createLinearGradient(0, 0, 900, WORLD.h);
  sea.addColorStop(0, '#2e7fa8'); sea.addColorStop(0.6, '#3593b8'); sea.addColorStop(1, '#2a7d9e');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, WORLD.w, WORLD.h);
  ctx.strokeStyle = 'rgba(255,255,255,0.20)'; ctx.lineWidth = 3;
  for (let i = 0; i < 90; i++) {
    const x = rnd() * 520, y = rnd() * WORLD.h;
    ctx.beginPath(); ctx.arc(x, y, 16 + rnd() * 30, 0.3, 2.4); ctx.stroke();
    const x2 = rnd() * WORLD.w, y2 = 3160 + rnd() * 220;
    ctx.beginPath(); ctx.arc(x2, y2, 16 + rnd() * 30, 0.3, 2.4); ctx.stroke();
  }
  // Land mass with a curved west + south coast
  const land = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  land.addColorStop(0, '#8fae6b'); land.addColorStop(0.35, '#7fae5e'); land.addColorStop(0.75, '#86b364'); land.addColorStop(1, '#93ba6d');
  ctx.fillStyle = land;
  ctx.beginPath();
  ctx.moveTo(430, -20);
  ctx.bezierCurveTo(380, 700, 470, 1400, 420, 2100);
  ctx.bezierCurveTo(400, 2600, 520, 2980, 900, 3130);
  ctx.lineTo(WORLD.w + 20, 3130); ctx.lineTo(WORLD.w + 20, -20); ctx.closePath(); ctx.fill();
  // Beach rim
  ctx.strokeStyle = '#e8d29a'; ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.moveTo(430, -20);
  ctx.bezierCurveTo(380, 700, 470, 1400, 420, 2100);
  ctx.bezierCurveTo(400, 2600, 520, 2980, 900, 3130);
  ctx.lineTo(WORLD.w + 20, 3130); ctx.stroke();
  // Meadow mottling
  for (let i = 0; i < 260; i++) {
    const x = 500 + rnd() * 4500, y = rnd() * 3050;
    blob(ctx, x, y, 90 + rnd() * 220, 50 + rnd() * 120, rnd() < 0.5 ? 'rgba(255,240,170,0.07)' : 'rgba(40,90,40,0.08)');
  }
  // Pine forest floor (west-centre)
  blob(ctx, 1150, 1720, 720, 520, '#5d8a52');
  blob(ctx, 1000, 1600, 520, 400, '#54824c');
  blob(ctx, 1400, 1900, 460, 340, '#639257');
  // Wheat fields (centre-south): striped plots
  const plots = [[1980, 1960, 420, 300], [2460, 1920, 380, 340], [2040, 2320, 460, 260], [2560, 2300, 340, 240], [3300, 2050, 300, 220]];
  for (const [x, y, w, h] of plots) {
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.clip();
    ctx.fillStyle = '#e3b959'; ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(160,110,30,0.45)'; ctx.lineWidth = 5;
    for (let sx = x - h; sx < x + w; sx += 26) { ctx.beginPath(); ctx.moveTo(sx, y + h); ctx.lineTo(sx + h * 0.5, y); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(120,90,40,0.5)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 26); ctx.stroke();
  }
  // Snowy ridge (north) with shaded peaks
  const snow = ctx.createLinearGradient(0, 0, 0, 1050);
  snow.addColorStop(0, '#eef4fa'); snow.addColorStop(0.7, '#dbe7f2'); snow.addColorStop(1, '#b9cdbd');
  ctx.fillStyle = snow;
  ctx.beginPath(); ctx.moveTo(420, 0); ctx.lineTo(WORLD.w, 0); ctx.lineTo(WORLD.w, 620);
  for (let x = WORLD.w; x > 420; x -= 260) ctx.lineTo(x - 130, 760 + rnd() * 220), ctx.lineTo(x - 260, 640 + rnd() * 160);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 46; i++) { // peak facets
    const x = 600 + rnd() * 4400, y = 60 + rnd() * 620, s = 90 + rnd() * 190;
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(160,185,215,0.35)' : 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.moveTo(x, y - s * 0.6); ctx.lineTo(x + s * 0.55, y + s * 0.4); ctx.lineTo(x - s * 0.1, y + s * 0.4); ctx.closePath(); ctx.fill();
  }
  blob(ctx, 2320, 1120, 340, 210, 'rgba(230,240,250,0.75)'); // shrine snow spur
  // Amber quarry (east): terraced benches
  for (let i = 5; i >= 0; i--) {
    ctx.fillStyle = ['#c98d54', '#d69e63', '#e0aa70', '#e8b67e', '#efc28d', '#f5cf9e'][i];
    ctx.beginPath(); ctx.ellipse(4520, 1960, 260 + i * 95, 190 + i * 72, 0.2, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(120,75,35,0.25)';
  for (let i = 0; i < 60; i++) blob(ctx, 4150 + rnd() * 850, 1600 + rnd() * 760, 24 + rnd() * 60, 14 + rnd() * 34, 'rgba(120,75,35,0.18)');
  // Lake + river
  const lakeG = ctx.createRadialGradient(LAKE.x, LAKE.y, 60, LAKE.x, LAKE.y, LAKE.rx);
  lakeG.addColorStop(0, '#4fb3cf'); lakeG.addColorStop(1, '#2e8fb5');
  ctx.fillStyle = '#e8d29a'; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx + 26, LAKE.ry + 22, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = lakeG; ctx.beginPath(); ctx.ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, 0, 0, 6.29); ctx.fill();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const riverPath = () => { ctx.beginPath(); ctx.moveTo(RIVER[0][0], RIVER[0][1]); for (let i = 1; i < RIVER.length; i++) ctx.lineTo(RIVER[i][0], RIVER[i][1]); };
  ctx.strokeStyle = '#e8d29a'; ctx.lineWidth = 128; riverPath(); ctx.stroke();
  ctx.strokeStyle = '#3d9dc2'; ctx.lineWidth = 104; riverPath(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 7; ctx.setLineDash([46, 60]); riverPath(); ctx.stroke(); ctx.setLineDash([]);
  // Harbour town ground + market plaza + pier
  blob(ctx, 1550, 2480, 560, 400, '#cdbb96');
  blob(ctx, 1550, 2480, 480, 330, '#d8c6a2');
  ctx.fillStyle = '#b8a37e'; ctx.beginPath(); ctx.arc(1520, 2480, 150, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(120,95,60,0.55)'; ctx.lineWidth = 4;
  for (const r of [52, 96, 140]) { ctx.beginPath(); ctx.arc(1520, 2480, r, 0, 6.29); ctx.stroke(); }
  ctx.fillStyle = '#8a6a48'; ctx.fillRect(300, 2546, 300, 34); // pier
  ctx.fillStyle = '#75572f';
  for (let x = 316; x < 590; x += 34) ctx.fillRect(x, 2546, 5, 34);
  // Roads: casing, surface, centre dashes
  const drawRoads = (style, width, dash) => {
    ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash || []);
    for (const edge of ROAD_EDGES) {
      const pts = edgePoints(edge);
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const [x, y] = pts[i]; const [px, py] = pts[i - 1];
        ctx.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      }
      const last = pts[pts.length - 1]; ctx.lineTo(last[0], last[1]); ctx.stroke();
    }
    ctx.setLineDash([]);
  };
  drawRoads('rgba(110,84,52,0.85)', 62);
  drawRoads('#d9bd8a', 50);
  drawRoads('rgba(255,248,225,0.75)', 5, [30, 34]);
  // Stone bridge over the river (deck + parapets + arches shadow)
  ctx.save(); ctx.translate(3140, 1940); ctx.rotate(-0.06);
  ctx.fillStyle = 'rgba(30,60,80,0.35)'; ctx.fillRect(-215, 26, 430, 30);
  ctx.fillStyle = '#9a938a'; ctx.beginPath(); ctx.roundRect(-225, -46, 450, 92, 14); ctx.fill();
  ctx.fillStyle = '#b3aa9e'; ctx.beginPath(); ctx.roundRect(-225, -40, 450, 80, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(90,82,72,0.6)'; ctx.lineWidth = 3;
  for (let x = -210; x < 225; x += 42) { ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x, 40); ctx.stroke(); }
  ctx.fillStyle = '#7e766c'; ctx.fillRect(-225, -52, 450, 13); ctx.fillRect(-225, 39, 450, 13);
  ctx.fillStyle = '#8d8478';
  for (let x = -212; x < 220; x += 54) { ctx.fillRect(x, -58, 12, 20); ctx.fillRect(x, 38, 12, 20); }
  ctx.restore();
  terrainCanvas = c;
  return c;
}
export function drawTerrain(ctx, camX, camY, viewW, viewH) {
  if (!terrainCanvas) buildTerrain();
  ctx.drawImage(terrainCanvas,
    camX * TERRAIN_SCALE, camY * TERRAIN_SCALE, viewW * TERRAIN_SCALE, viewH * TERRAIN_SCALE,
    camX, camY, viewW, viewH);
}
// --- live scatter drawing (depth-sorted by caller) ---
export function drawTree(ctx, t, time) {
  const sway = Math.sin(time * 1.3 + t.x * 0.01) * 1.6;
  ctx.save(); ctx.translate(t.x, t.y); ctx.scale(t.s, t.s);
  ctx.fillStyle = 'rgba(30,40,22,0.28)';
  ctx.beginPath(); ctx.ellipse(7, 3, 24, 7, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b4a2e'; ctx.fillRect(-3.4, -20, 6.8, 21);
  if (t.pine) {
    const greens = ['#2f6b45', '#35754c', '#3d8154'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = greens[i];
      const w = 30 - i * 7, yBase = -16 - i * 21;
      ctx.beginPath();
      ctx.moveTo(sway * (i + 1) * 0.5, yBase - 34);
      ctx.lineTo(w, yBase); ctx.lineTo(-w, yBase); ctx.closePath(); ctx.fill();
    }
    if (t.y < 1050) { ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.beginPath(); ctx.moveTo(sway * 1.5, -92); ctx.lineTo(9, -72); ctx.lineTo(-9, -72); ctx.closePath(); ctx.fill(); }
  } else {
    const cols = t.hue < 0.22 ? ['#d97b3f', '#e89a4a', '#c9622f'] : ['#4d8a4a', '#5d9c52', '#6fae5e'];
    ctx.fillStyle = cols[0]; ctx.beginPath(); ctx.arc(-13 + sway, -34, 21, 0, 6.29); ctx.fill();
    ctx.fillStyle = cols[1]; ctx.beginPath(); ctx.arc(13 + sway, -36, 22, 0, 6.29); ctx.fill();
    ctx.fillStyle = cols[2]; ctx.beginPath(); ctx.arc(sway, -52, 24, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,220,0.20)'; ctx.beginPath(); ctx.arc(-7 + sway, -58, 11, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
export function drawRock(ctx, r) {
  ctx.save(); ctx.translate(r.x, r.y); ctx.scale(r.s, r.s); ctx.rotate(r.rot);
  ctx.fillStyle = 'rgba(30,28,24,0.25)'; ctx.beginPath(); ctx.ellipse(4, 4, 20, 6, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#8d8a84';
  ctx.beginPath(); ctx.moveTo(-19, 2); ctx.lineTo(-11, -15); ctx.lineTo(4, -21); ctx.lineTo(18, -8); ctx.lineTo(20, 3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a8a49c';
  ctx.beginPath(); ctx.moveTo(-11, -15); ctx.lineTo(4, -21); ctx.lineTo(9, -6); ctx.lineTo(-4, -4); ctx.closePath(); ctx.fill();
  ctx.restore();
}
export function drawHouse(ctx, h, lampStrength) {
  ctx.save(); ctx.translate(h.x, h.y);
  ctx.fillStyle = 'rgba(40,32,20,0.28)';
  ctx.beginPath(); ctx.ellipse(6, 6, h.w * 0.56, 13, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = h.wall; ctx.beginPath(); ctx.roundRect(-h.w / 2, -h.h, h.w, h.h, 4); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.10)'; ctx.fillRect(h.w / 2 - 13, -h.h, 13, h.h);
  // roof with ridge + chimney
  ctx.fillStyle = h.roof;
  ctx.beginPath();
  ctx.moveTo(-h.w / 2 - 9, -h.h + 4); ctx.lineTo(0, -h.h - 34); ctx.lineTo(h.w / 2 + 9, -h.h + 4);
  ctx.lineTo(h.w / 2 - 4, -h.h + 12); ctx.lineTo(-h.w / 2 + 4, -h.h + 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.moveTo(0, -h.h - 34); ctx.lineTo(h.w / 2 + 9, -h.h + 4); ctx.lineTo(h.w / 2 - 4, -h.h + 12); ctx.lineTo(0, -h.h - 12); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a7a68'; ctx.fillRect(h.w * 0.22, -h.h - 30, 11, 22);
  // door + windows (warm at dusk)
  ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.roundRect(-8, -30, 16, 30, 6); ctx.fill();
  const win = lampStrength > 0.15 ? '#ffd98a' : '#bfe3ea';
  ctx.fillStyle = win;
  ctx.fillRect(-h.w / 2 + 11, -h.h + 18, 15, 15); ctx.fillRect(h.w / 2 - 26, -h.h + 18, 15, 15);
  ctx.strokeStyle = 'rgba(90,64,40,0.8)'; ctx.lineWidth = 2;
  ctx.strokeRect(-h.w / 2 + 11, -h.h + 18, 15, 15); ctx.strokeRect(h.w / 2 - 26, -h.h + 18, 15, 15);
  ctx.restore();
}
export function drawLampPost(ctx, lamp, strength, time) {
  ctx.save(); ctx.translate(lamp.x, lamp.y);
  ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -42); ctx.stroke();
  ctx.fillStyle = strength > 0.1 ? '#ffe2a0' : '#d8e4e2';
  ctx.beginPath(); ctx.arc(0, -47, 6.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-7, -52); ctx.lineTo(0, -59); ctx.lineTo(7, -52); ctx.stroke();
  ctx.restore();
}
