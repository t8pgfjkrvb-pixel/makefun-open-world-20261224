// dayCycleWeather.js — dawn/day/dusk tint, lamp glow strength, passing rain (pure phase math).
export const DAY_LENGTH = 300; // seconds per full cycle
// phase 0..1 → {name, tint rgba, darkness 0..1, sunAngle}
export function dayPhase(t) {
  const p = ((t % DAY_LENGTH) + DAY_LENGTH) % DAY_LENGTH / DAY_LENGTH;
  // 0.00 dawn, 0.25 noon, 0.55 golden, 0.72 dusk, 0.85 night-ish, 1.00 dawn
  const stops = [
    [0.00, 'dawn', [255, 170, 110], 0.16, 0.14],
    [0.14, 'morning', [255, 240, 205], 0.02, 0.05],
    [0.38, 'midday', [255, 255, 245], 0.00, 0.00],
    [0.58, 'golden hour', [255, 190, 110], 0.10, 0.10],
    [0.72, 'dusk', [120, 90, 160], 0.34, 0.30],
    [0.86, 'night', [40, 50, 110], 0.52, 0.55],
    [1.00, 'dawn', [255, 170, 110], 0.16, 0.14],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (p <= stops[i][0]) {
      const [p0, n0, c0, d0, a0] = stops[i - 1]; const [p1, n1, c1, d1, a1] = stops[i];
      const f = (p - p0) / (p1 - p0 || 1);
      const c = c0.map((v, k) => Math.round(v + (c1[k] - v) * f));
      return { p, name: f < 0.5 ? n0 : n1, tint: c, darkness: d0 + (d1 - d0) * f, tintAlpha: a0 + (a1 - a0) * f };
    }
  }
  return { p, name: 'dawn', tint: [255, 170, 110], darkness: 0.16, tintAlpha: 0.14 };
}
export const lampGlow = (phase) => Math.max(0, Math.min(1, (phase.darkness - 0.08) * 2.6));
// Rain showers: deterministic windows from the seed — 35s of rain every ~110s, offset by seed.
export function rainAmount(t, seed = 14) {
  const cycle = 110, offset = (seed * 37) % cycle;
  const local = ((t + offset) % cycle + cycle) % cycle;
  if (local > 35) return 0;
  return Math.min(1, local / 4, (35 - local) / 4);
}
export function drawDayTint(ctx, w, h, phase) {
  if (phase.tintAlpha > 0.005) {
    ctx.fillStyle = `rgba(${phase.tint[0]},${phase.tint[1]},${phase.tint[2]},${phase.tintAlpha})`;
    ctx.fillRect(0, 0, w, h);
  }
  if (phase.darkness > 0.02) {
    ctx.fillStyle = `rgba(18,22,54,${phase.darkness * 0.55})`;
    ctx.fillRect(0, 0, w, h);
  }
}
export function drawRain(ctx, w, h, amount, time) {
  if (amount <= 0.01) return;
  ctx.save();
  ctx.strokeStyle = `rgba(190,220,240,${0.4 * amount})`; ctx.lineWidth = 1.4; ctx.lineCap = 'round';
  ctx.beginPath();
  const n = Math.floor(150 * amount);
  for (let i = 0; i < n; i++) {
    const x = ((i * 173.3 + time * 620) % (w + 80)) - 40;
    const y = ((i * 291.7 + time * 980) % (h + 60)) - 30;
    ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
  }
  ctx.stroke();
  ctx.fillStyle = `rgba(70,90,120,${0.10 * amount})`; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
export function drawLampGlow(ctx, x, y, strength, time, seedPhase = 0) {
  if (strength <= 0.03) return;
  const flicker = 0.92 + Math.sin(time * 9 + seedPhase) * 0.08;
  const g = ctx.createRadialGradient(x, y - 34, 2, x, y - 34, 95);
  g.addColorStop(0, `rgba(255,214,140,${0.5 * strength * flicker})`);
  g.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y - 34, 95, 0, 6.29); ctx.fill();
}
