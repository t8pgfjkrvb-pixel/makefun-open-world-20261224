// playerController.js — courier movement model (pure) + courier drawing.
import { terrainFactor, isWater, WORLD } from './worldLayout.js';

export const WALK_SPEED = 215;      // px/s
export const SPRINT_SPEED = 345;
export function createPlayer(x, y) {
  return { x, y, vx: 0, vy: 0, facing: 1, angle: Math.PI / 2, stamina: 100, moving: false, sprinting: false, stepPhase: 0, distance: 0 };
}
// Pure step: input {dx,dy,sprint} in [-1,1]; returns events {stepped} for footstep audio/particles.
export function stepPlayer(p, input, dt) {
  const mag = Math.hypot(input.dx, input.dy);
  const wantSprint = input.sprint && mag > 0 && p.stamina > 1;
  p.sprinting = wantSprint;
  if (wantSprint) p.stamina = Math.max(0, p.stamina - 26 * dt);
  else p.stamina = Math.min(100, p.stamina + (mag > 0 ? 9 : 20) * dt);
  const speed = (wantSprint ? SPRINT_SPEED : WALK_SPEED) * terrainFactor(p.x, p.y);
  const tx = mag > 0 ? (input.dx / mag) * speed : 0;
  const ty = mag > 0 ? (input.dy / mag) * speed : 0;
  const blend = Math.min(1, dt * 10); // movement weight: ease in/out, never teleport-stop
  p.vx += (tx - p.vx) * blend; p.vy += (ty - p.vy) * blend;
  let nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  nx = Math.max(60, Math.min(WORLD.w - 60, nx)); ny = Math.max(70, Math.min(WORLD.h - 60, ny));
  if (isWater(nx, ny)) { // slide along the shore instead of entering water
    if (!isWater(nx, p.y)) ny = p.y; else if (!isWater(p.x, ny)) nx = p.x; else { nx = p.x; ny = p.y; }
  }
  const moved = Math.hypot(nx - p.x, ny - p.y);
  p.distance += moved; p.x = nx; p.y = ny;
  p.moving = moved > 0.4;
  if (p.moving) {
    p.angle = Math.atan2(p.vy, p.vx);
    if (Math.abs(p.vx) > 12) p.facing = p.vx > 0 ? 1 : -1;
    p.stepPhase += moved * 0.055;
  }
  return { stepped: p.moving && Math.floor(p.stepPhase / Math.PI) !== Math.floor((p.stepPhase - moved * 0.055) / Math.PI), speed: Math.hypot(p.vx, p.vy) };
}

export function drawCourier(ctx, p, carrying, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.stepPhase)) * 3 : Math.sin(time * 2) * 0.8;
  const swing = p.moving ? Math.sin(p.stepPhase) * 7 : 0;
  ctx.save(); ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(30,25,18,0.30)';
  ctx.beginPath(); ctx.ellipse(2, 4, 17, 6, 0, 0, 6.29); ctx.fill();
  ctx.translate(0, -bob);
  // legs
  ctx.strokeStyle = '#4a3b2c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -14); ctx.lineTo(-4 + swing * 0.7, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, -14); ctx.lineTo(5 - swing * 0.7, 0); ctx.stroke();
  // coat (ember orange) + belt
  ctx.fillStyle = '#e86a2e';
  ctx.beginPath(); ctx.roundRect(-11, -38, 22, 27, 7); ctx.fill();
  ctx.fillStyle = '#b34a1d'; ctx.fillRect(-11, -20, 22, 4);
  // satchel / parcel on the back
  ctx.fillStyle = carrying ? '#c99a5b' : '#7a5a36';
  ctx.beginPath(); ctx.roundRect(p.facing > 0 ? -19 : 7, -36, 13, 15, 3); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,30,0.8)'; ctx.lineWidth = 1.6;
  ctx.strokeRect(p.facing > 0 ? -19 : 7, -36, 13, 15);
  if (carrying) { ctx.beginPath(); ctx.moveTo(p.facing > 0 ? -19 : 7, -28.5); ctx.lineTo(p.facing > 0 ? -6 : 20, -28.5); ctx.stroke(); }
  // arms
  ctx.strokeStyle = '#d95f26'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(-9, -33); ctx.lineTo(-13, -20 - swing * 0.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(9, -33); ctx.lineTo(13, -20 + swing * 0.5); ctx.stroke();
  // head + cap + scarf
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -46, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#2e6f6a'; ctx.beginPath(); ctx.arc(0, -49, 9.4, Math.PI, 0); ctx.fill();
  ctx.fillRect(p.facing > 0 ? 2 : -13, -50, 11, 3.4);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(-7, -40, 14, 4.6);
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.arc(p.facing * 3.4, -46, 1.5, 0, 6.29); ctx.fill();
  ctx.restore();
}
