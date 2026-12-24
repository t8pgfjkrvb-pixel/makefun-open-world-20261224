// vehicleSystem.js — the courier scooter: speed model (pure) + drawing.
// Route choice matters: roads are fast, off-road is slow, water is impassable.
import { isOnRoad, terrainFactor, isWater, WORLD } from './worldLayout.js';

export const SCOOTER_ROAD_SPEED = 560;   // px/s on a road
export const SCOOTER_OFFROAD_SPEED = 265;
export function scooterTopSpeed(x, y) {
  if (isOnRoad(x, y)) return SCOOTER_ROAD_SPEED;
  return SCOOTER_OFFROAD_SPEED * (0.55 + terrainFactor(x, y) * 0.45);
}
export function createScooter(x, y) {
  return { x, y, angle: -0.4, speed: 0, ridden: false, distance: 0 };
}
// Pure step while ridden: input {dx,dy}; returns {speed, onRoad} for HUD/audio/dust.
export function stepScooter(s, input, dt) {
  const mag = Math.hypot(input.dx, input.dy);
  const top = scooterTopSpeed(s.x, s.y);
  const target = mag > 0 ? top : 0;
  const accel = target > s.speed ? 520 : 900;
  s.speed += Math.sign(target - s.speed) * Math.min(Math.abs(target - s.speed), accel * dt);
  if (mag > 0 && s.speed > 4) {
    const want = Math.atan2(input.dy, input.dx);
    let diff = want - s.angle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    s.angle += diff * Math.min(1, dt * 5.2); // steering weight
  }
  let nx = s.x + Math.cos(s.angle) * s.speed * dt;
  let ny = s.y + Math.sin(s.angle) * s.speed * dt;
  nx = Math.max(60, Math.min(WORLD.w - 60, nx)); ny = Math.max(70, Math.min(WORLD.h - 60, ny));
  if (isWater(nx, ny)) { s.speed *= 0.35; if (!isWater(nx, s.y)) ny = s.y; else if (!isWater(s.x, ny)) nx = s.x; else { nx = s.x; ny = s.y; } }
  s.distance += Math.hypot(nx - s.x, ny - s.y);
  s.x = nx; s.y = ny;
  return { speed: s.speed, onRoad: isOnRoad(s.x, s.y), topSpeed: top };
}
export const kmh = (pxPerSec) => Math.round(pxPerSec * 0.09); // 1px = 0.9m world scale

export function drawScooter(ctx, s, time, headlight) {
  ctx.save(); ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(30,25,18,0.32)';
  ctx.beginPath(); ctx.ellipse(3, 5, 26, 8, 0, 0, 6.29); ctx.fill();
  if (headlight > 0.05) {
    const g = ctx.createRadialGradient(30, 0, 4, 30, 0, 150);
    g.addColorStop(0, `rgba(255,236,170,${0.35 * headlight})`); g.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.save(); ctx.rotate(s.angle); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(170, -52); ctx.lineTo(170, 52); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  ctx.rotate(s.angle);
  const wobble = s.ridden && s.speed > 30 ? Math.sin(time * 31) * 0.6 : 0;
  ctx.translate(0, wobble);
  // wheels
  ctx.fillStyle = '#2b2622';
  ctx.beginPath(); ctx.arc(-19, 0, 8.5, 0, 6.29); ctx.arc(21, 0, 8.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#cfd6d4';
  ctx.beginPath(); ctx.arc(-19, 0, 3.4, 0, 6.29); ctx.arc(21, 0, 3.4, 0, 6.29); ctx.fill();
  // body: teal step-through with cream panels
  ctx.fillStyle = '#2e8f86';
  ctx.beginPath(); ctx.roundRect(-24, -9, 34, 13, 6); ctx.fill();
  ctx.beginPath(); ctx.roundRect(6, -12, 20, 15, 7); ctx.fill();
  ctx.fillStyle = '#f3e2c2'; ctx.beginPath(); ctx.roundRect(-20, -6, 24, 7, 3); ctx.fill();
  // seat + delivery crate
  ctx.fillStyle = '#5a4030'; ctx.beginPath(); ctx.roundRect(-14, -13, 20, 7, 3); ctx.fill();
  ctx.fillStyle = '#c99a5b'; ctx.beginPath(); ctx.roundRect(-34, -16, 15, 15, 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.85)'; ctx.lineWidth = 1.6; ctx.strokeRect(-34, -16, 15, 15);
  ctx.beginPath(); ctx.moveTo(-34, -8.5); ctx.lineTo(-19, -8.5); ctx.stroke();
  // handlebar + lamp + mirror
  ctx.strokeStyle = '#3a3430'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(20, -6); ctx.lineTo(27, -17); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(21, -17); ctx.lineTo(33, -17); ctx.stroke();
  ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(28, -9, 4.6, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#8a9290'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(27, -17); ctx.lineTo(24, -25); ctx.stroke();
  ctx.fillStyle = '#bfe3ea'; ctx.beginPath(); ctx.ellipse(23, -27, 4.6, 3.2, -0.4, 0, 6.29); ctx.fill();
  ctx.restore();
}
export function drawRider(ctx, s, carrying, time) {
  // Courier seated on the scooter, drawn over the body.
  ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle);
  const bob = Math.sin(time * 17) * (s.speed > 30 ? 0.9 : 0.2);
  ctx.translate(-2, -16 + bob);
  ctx.fillStyle = '#e86a2e'; ctx.beginPath(); ctx.roundRect(-10, -24, 20, 24, 7); ctx.fill();
  ctx.fillStyle = '#b34a1d'; ctx.fillRect(-10, -8, 20, 4);
  ctx.strokeStyle = '#d95f26'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(6, -19); ctx.lineTo(26, -4); ctx.stroke();
  ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(12, 8); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(1, -32, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2e6f6a'; ctx.beginPath(); ctx.arc(1, -35, 9.4, Math.PI, 0); ctx.fill();
  ctx.fillRect(3, -36, 11, 3.4);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-6, -27, 14, 4.6);
  if (carrying) { ctx.fillStyle = '#c99a5b'; ctx.beginPath(); ctx.roundRect(-20, -22, 12, 13, 3); ctx.fill(); }
  ctx.restore();
}
