// landmarkRenderer.js — the six tall named landmarks + harbour boats and market stalls.
import { LANDMARKS } from './worldLayout.js';

function shadow(ctx, w) {
  ctx.fillStyle = 'rgba(30,28,20,0.28)';
  ctx.beginPath(); ctx.ellipse(8, 5, w, w * 0.22, 0, 0, 6.29); ctx.fill();
}
let labelScale = 1;
export function setLabelScale(v) { labelScale = v; }
function label(ctx, text, y, hue) {
  ctx.save();
  ctx.translate(0, y); ctx.scale(labelScale, labelScale); ctx.translate(0, -y);
  ctx.font = '700 21px Georgia, serif'; ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(24,20,16,0.66)';
  ctx.beginPath(); ctx.roundRect(-w / 2, y - 17, w, 30, 15); ctx.fill();
  ctx.fillStyle = hue; ctx.beginPath(); ctx.arc(-w / 2 + 15, y - 2, 4.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.fillText(text, 6, y + 5);
  ctx.restore();
}
function drawLighthouse(ctx, lm, time, lamp) {
  ctx.save(); ctx.translate(lm.x, lm.y); shadow(ctx, 52);
  // rocky point
  ctx.fillStyle = '#8d8a84';
  ctx.beginPath(); ctx.moveTo(-72, 14); ctx.lineTo(-38, -16); ctx.lineTo(42, -14); ctx.lineTo(76, 16); ctx.closePath(); ctx.fill();
  // striped tower
  for (let i = 0; i < 5; i++) {
    const y0 = -i * 44, w0 = 34 - i * 3.4, w1 = 34 - (i + 1) * 3.4;
    ctx.fillStyle = i % 2 ? '#f4ead8' : '#c94f3d';
    ctx.beginPath(); ctx.moveTo(-w0, y0); ctx.lineTo(w0, y0); ctx.lineTo(w1, y0 - 44); ctx.lineTo(-w1, y0 - 44); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#4a3b30'; ctx.beginPath(); ctx.roundRect(-9, -34, 18, 34, 8); ctx.fill();
  ctx.fillStyle = '#ffe9a8'; ctx.fillRect(-6, -128, 12, 15); ctx.fillRect(2, -196, 11, 14);
  // gallery + lamp room + rotating beam at dusk
  ctx.fillStyle = '#3c3833'; ctx.fillRect(-27, -232, 54, 9);
  ctx.fillStyle = lamp > 0.08 ? '#fff0b8' : '#cfe8ef'; ctx.fillRect(-16, -262, 32, 30);
  ctx.strokeStyle = '#3c3833'; ctx.lineWidth = 3; ctx.strokeRect(-16, -262, 32, 30);
  ctx.fillStyle = '#c94f3d';
  ctx.beginPath(); ctx.moveTo(-22, -262); ctx.lineTo(0, -292); ctx.lineTo(22, -262); ctx.closePath(); ctx.fill();
  if (lamp > 0.05) {
    const a = time * 0.55;
    ctx.save(); ctx.translate(0, -247); ctx.rotate(a);
    const g = ctx.createLinearGradient(0, 0, 460, 0);
    g.addColorStop(0, `rgba(255,240,180,${0.34 * lamp})`); g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(460, -58); ctx.lineTo(460, 58); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  label(ctx, lm.name, 44, lm.hue);
  ctx.restore();
}
function drawWindmill(ctx, lm, time) {
  ctx.save(); ctx.translate(lm.x, lm.y); shadow(ctx, 56);
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(-27, -168); ctx.lineTo(27, -168); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.10)';
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(12, -168); ctx.lineTo(27, -168); ctx.lineTo(40, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8c5a3b';
  ctx.beginPath(); ctx.moveTo(-34, -164); ctx.lineTo(0, -208); ctx.lineTo(34, -164); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.roundRect(-10, -42, 20, 42, 9); ctx.fill();
  ctx.fillStyle = '#bfe3ea'; ctx.fillRect(-7, -120, 14, 17); ctx.fillRect(-7, -78, 14, 15);
  // four turning sails
  ctx.save(); ctx.translate(0, -176); ctx.rotate(time * 0.5);
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 2);
    ctx.strokeStyle = '#7a5a36'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -118); ctx.stroke();
    ctx.fillStyle = 'rgba(250,243,224,0.94)';
    ctx.beginPath(); ctx.moveTo(3, -112); ctx.lineTo(34, -104); ctx.lineTo(30, -44); ctx.lineTo(3, -50); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,110,70,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, 6.29); ctx.fill();
  ctx.restore();
  // grain sacks
  ctx.fillStyle = '#c99a5b';
  for (const [x, y] of [[-58, -4], [-44, -14], [52, -6]]) { ctx.beginPath(); ctx.ellipse(x, y, 15, 11, 0, 0, 6.29); ctx.fill(); }
  label(ctx, lm.name, 42, lm.hue);
  ctx.restore();
}
function drawWaterfall(ctx, lm, time) {
  ctx.save(); ctx.translate(lm.x, lm.y);
  // cliff
  ctx.fillStyle = '#7d8894';
  ctx.beginPath(); ctx.moveTo(-190, 90); ctx.lineTo(-150, -190); ctx.lineTo(-40, -240); ctx.lineTo(120, -225); ctx.lineTo(185, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#93a2ae';
  ctx.beginPath(); ctx.moveTo(-150, -190); ctx.lineTo(-40, -240); ctx.lineTo(30, -228); ctx.lineTo(-30, 90); ctx.lineTo(-120, 90); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eef4fa';
  ctx.beginPath(); ctx.moveTo(-160, -196); ctx.lineTo(-40, -242); ctx.lineTo(128, -226); ctx.lineTo(96, -196); ctx.lineTo(-90, -188); ctx.closePath(); ctx.fill();
  // falling water with animated streaks
  const fall = ctx.createLinearGradient(0, -220, 0, 90);
  fall.addColorStop(0, '#dff4fb'); fall.addColorStop(1, '#7cc7de');
  ctx.fillStyle = fall;
  ctx.beginPath(); ctx.moveTo(-44, -224); ctx.lineTo(40, -224); ctx.lineTo(58, 86); ctx.lineTo(-62, 86); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const x = -38 + i * 13;
    const off = (time * 260 + i * 47) % 300;
    ctx.beginPath(); ctx.moveTo(x, -224 + off); ctx.lineTo(x + 3, -176 + off); ctx.stroke();
  }
  // plunge pool foam + mist
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 8; i++) {
    const x = -70 + i * 20 + Math.sin(time * 2.4 + i) * 4;
    ctx.beginPath(); ctx.ellipse(x, 92, 20, 8, 0, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = 'rgba(240,250,255,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 60, 95, 34, 0, 0, 6.29); ctx.fill();
  label(ctx, lm.name, 132, lm.hue);
  ctx.restore();
}
function drawKeep(ctx, lm, time) {
  ctx.save(); ctx.translate(lm.x, lm.y); shadow(ctx, 86);
  // curtain wall + broken tower
  ctx.fillStyle = '#9a938a'; ctx.fillRect(-120, -66, 240, 66);
  ctx.fillStyle = '#8a8378';
  for (let x = -120; x < 112; x += 28) ctx.fillRect(x, -84, 17, 20);
  ctx.fillStyle = '#a39b90';
  ctx.beginPath();
  ctx.moveTo(-52, 0); ctx.lineTo(-52, -236); ctx.lineTo(-28, -258); ctx.lineTo(-6, -232);
  ctx.lineTo(16, -266); ctx.lineTo(38, -240); ctx.lineTo(52, -252); ctx.lineTo(52, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(24, -244, 28, 244);
  ctx.strokeStyle = 'rgba(90,82,72,0.55)'; ctx.lineWidth = 2.4;
  for (let y = -210; y < -10; y += 34) { ctx.beginPath(); ctx.moveTo(-52, y); ctx.lineTo(52, y); ctx.stroke(); }
  ctx.fillStyle = '#3a3430';
  ctx.beginPath(); ctx.roundRect(-13, -196, 26, 40, 12); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-11, -118, 22, 34, 10); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-16, -52, 32, 52, 14); ctx.fill();
  // ivy + tattered banner
  ctx.fillStyle = 'rgba(80,130,70,0.8)';
  for (const [x, y, r] of [[-46, -90, 20], [-38, -140, 15], [44, -70, 17], [96, -50, 19], [-104, -44, 16]]) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = '#5a4a38'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(16, -262); ctx.lineTo(16, -306); ctx.stroke();
  ctx.fillStyle = '#7a4a8c';
  const wave = Math.sin(time * 3) * 5;
  ctx.beginPath(); ctx.moveTo(16, -306); ctx.lineTo(66, -298 + wave); ctx.lineTo(52, -282 + wave); ctx.lineTo(16, -284); ctx.closePath(); ctx.fill();
  // rubble
  ctx.fillStyle = '#8d8a84';
  for (const [x, y, s] of [[-96, 8, 17], [88, 10, 20], [130, 4, 13], [-140, 6, 12]]) {
    ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x - s * 0.3, y - s); ctx.lineTo(x + s, y); ctx.closePath(); ctx.fill();
  }
  label(ctx, lm.name, 44, lm.hue);
  ctx.restore();
}
function drawMarket(ctx, lm, time, lamp) {
  ctx.save(); ctx.translate(lm.x, lm.y);
  // fountain centrepiece
  ctx.fillStyle = '#a8a49c'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 24, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#4fb3cf'; ctx.beginPath(); ctx.ellipse(0, -3, 52, 19, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#9a938a'; ctx.fillRect(-6, -58, 12, 56);
  ctx.beginPath(); ctx.ellipse(0, -58, 26, 9, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(200,240,255,0.85)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(0, -72);
    ctx.quadraticCurveTo(dir * 30, -66 + Math.sin(time * 5) * 2, dir * 44, -8); ctx.stroke();
  }
  ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(0, -80, 8, 0, 6.29); ctx.fill();
  // market stalls with striped awnings
  const stalls = [[-190, -70, '#c94f3d'], [168, -78, '#2e8f86'], [-205, 66, '#e8a13c'], [186, 60, '#7a4a8c']];
  for (const [x, y, col] of stalls) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = 'rgba(40,32,20,0.25)'; ctx.beginPath(); ctx.ellipse(4, 6, 62, 12, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#8a6a48'; ctx.fillRect(-52, -26, 104, 30);
    ctx.fillStyle = '#a87f52'; ctx.fillRect(-52, -26, 104, 8);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? '#f7efdc' : col; ctx.fillRect(-58 + i * 19.4, -62, 19.4, 30); }
    ctx.fillStyle = 'rgba(0,0,0,0.14)'; ctx.fillRect(-58, -38, 116, 6);
    ctx.fillStyle = '#e86a2e';
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-36 + i * 18, -30, 6.5, 0, 6.29); ctx.fill(); }
    ctx.restore();
  }
  // postbox (quest pickup marker base)
  ctx.save(); ctx.translate(86, 96);
  ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.roundRect(-15, -44, 30, 46, 8); ctx.fill();
  ctx.fillStyle = '#922b21'; ctx.fillRect(-15, -44, 30, 9);
  ctx.fillStyle = '#2b2622'; ctx.fillRect(-9, -30, 18, 4);
  ctx.fillStyle = '#fff6e6'; ctx.font = '700 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('POST', 0, -12);
  ctx.restore();
  // bunting between poles
  ctx.strokeStyle = 'rgba(90,70,50,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-190, -128); ctx.quadraticCurveTo(0, -84, 190, -132); ctx.stroke();
  const cols = ['#ff7a66', '#ffd166', '#6fd3e7', '#a8e063', '#c9a7eb'];
  for (let i = 0; i < 13; i++) {
    const t = i / 12, x = -190 + t * 380, y = -128 + Math.sin(t * Math.PI) * 40 - t * 4;
    ctx.fillStyle = cols[i % 5];
    ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.lineTo(x + 8, y); ctx.lineTo(x, y + 17 + Math.sin(time * 3 + i) * 2); ctx.closePath(); ctx.fill();
  }
  label(ctx, lm.name, 150, lm.hue);
  ctx.restore();
}
function drawShrine(ctx, lm, time, lamp) {
  ctx.save(); ctx.translate(lm.x, lm.y); shadow(ctx, 70);
  // stone steps + torii-like gate (original twin-pillar gate)
  ctx.fillStyle = '#b9c2c9';
  ctx.fillRect(-86, -8, 172, 12); ctx.fillRect(-68, -22, 136, 14); ctx.fillRect(-50, -36, 100, 14);
  ctx.fillStyle = '#c94f3d';
  ctx.fillRect(-62, -168, 17, 136); ctx.fillRect(45, -168, 17, 136);
  ctx.beginPath(); ctx.roundRect(-96, -196, 192, 20, 9); ctx.fill();
  ctx.fillRect(-74, -150, 148, 13);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.roundRect(-96, -200, 192, 9, 5); ctx.fill();
  // shrine house
  ctx.fillStyle = '#f0e6d2'; ctx.fillRect(-38, -104, 76, 68);
  ctx.fillStyle = '#5d7a8c';
  ctx.beginPath(); ctx.moveTo(-52, -100); ctx.lineTo(0, -140); ctx.lineTo(52, -100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath(); ctx.moveTo(-52, -100); ctx.lineTo(0, -140); ctx.lineTo(52, -100); ctx.lineTo(34, -100); ctx.lineTo(0, -126); ctx.lineTo(-34, -100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = lamp > 0.1 ? '#ffd98a' : '#8a5a3b';
  ctx.beginPath(); ctx.roundRect(-13, -86, 26, 50, 10); ctx.fill();
  // prayer-flag lines
  const cols = ['#6fd3e7', '#ffffff', '#ff7a66', '#a8e063', '#ffd166'];
  for (const dir of [-1, 1]) {
    ctx.strokeStyle = 'rgba(90,90,100,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(dir * 60, -168); ctx.quadraticCurveTo(dir * 150, -120, dir * 215, -52); ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const t = (i + 0.5) / 7;
      const x = dir * (60 + t * 155), y = -168 + t * 116 - Math.sin(t * Math.PI) * 16;
      ctx.fillStyle = cols[i % 5];
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(time * 2.6 + i + dir) * 0.16);
      ctx.fillRect(-8, 0, 16, 20); ctx.restore();
    }
  }
  // stone lanterns
  for (const dir of [-1, 1]) {
    ctx.save(); ctx.translate(dir * 96, 6);
    ctx.fillStyle = '#9aa4ac'; ctx.fillRect(-5, -34, 10, 34);
    ctx.fillStyle = lamp > 0.08 ? '#ffe2a0' : '#cfd8dc'; ctx.fillRect(-11, -50, 22, 17);
    ctx.fillStyle = '#7d8894';
    ctx.beginPath(); ctx.moveTo(-16, -50); ctx.lineTo(0, -64); ctx.lineTo(16, -50); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  label(ctx, lm.name, 46, lm.hue);
  ctx.restore();
}
const DRAWERS = { lighthouse: drawLighthouse, windmill: drawWindmill, waterfall: drawWaterfall, keep: drawKeep, market: drawMarket, shrine: drawShrine };
export function drawLandmark(ctx, lm, time, lamp) { DRAWERS[lm.id](ctx, lm, time, lamp); }
export function drawAllLandmarks(ctx, time, lamp) { for (const lm of LANDMARKS) drawLandmark(ctx, lm, time, lamp); }

// Harbour boats bobbing by the pier.
export function drawBoats(ctx, time) {
  const boats = [[300, 2460, '#c94f3d'], [250, 2640, '#2e8f86'], [360, 2780, '#e8a13c']];
  for (const [x, y, col] of boats) {
    ctx.save(); ctx.translate(x, y + Math.sin(time * 1.4 + x) * 3); ctx.rotate(Math.sin(time * 0.9 + x) * 0.04);
    ctx.fillStyle = 'rgba(20,50,70,0.3)'; ctx.beginPath(); ctx.ellipse(4, 12, 52, 10, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(-52, -8); ctx.lineTo(52, -8); ctx.lineTo(36, 14); ctx.lineTo(-34, 14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f3e2c2'; ctx.fillRect(-40, -14, 80, 7);
    ctx.strokeStyle = '#6b4a2e'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -78); ctx.stroke();
    ctx.fillStyle = 'rgba(250,243,224,0.96)';
    ctx.beginPath(); ctx.moveTo(3, -76); ctx.lineTo(38, -16); ctx.lineTo(3, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff7a66';
    ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(20, -72); ctx.lineTo(0, -65); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
