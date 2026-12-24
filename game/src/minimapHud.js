// minimapHud.js — corner minimap (terrain/roads/landmarks/route) + quest tracker & bars.
import { WORLD, LANDMARKS, ROAD_EDGES, edgePoints, RIVER, LAKE } from './worldLayout.js';
import { questLabel, DELIVERIES } from './questDeliveries.js';

// Draws the whole valley into rect (x,y,w,h): the same cartography for minimap + full map.
export function drawMapBase(ctx, x, y, w, h, opts = {}) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  const X = (wx) => x + wx * sx, Y = (wy) => y + wy * sy;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, opts.radius ?? 14); ctx.clip();
  ctx.fillStyle = '#3593b8'; ctx.fillRect(x, y, w, h); // sea
  // land
  ctx.fillStyle = '#86b364';
  ctx.beginPath();
  ctx.moveTo(X(430), y);
  ctx.bezierCurveTo(X(380), Y(700), X(470), Y(1400), X(420), Y(2100));
  ctx.bezierCurveTo(X(400), Y(2600), X(520), Y(2980), X(900), Y(3130));
  ctx.lineTo(x + w, Y(3130)); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
  // biomes
  const blob = (wx, wy, rx, ry, col) => { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(X(wx), Y(wy), rx * sx, ry * sy, 0, 0, 6.29); ctx.fill(); };
  blob(1150, 1720, 720, 520, '#5d8a52');           // pine forest
  blob(2400, 2120, 620, 330, '#e3b959');          // wheat
  blob(4520, 1960, 640, 520, '#e0aa70');          // quarry
  blob(1550, 2480, 520, 380, '#d8c6a2');          // town
  ctx.fillStyle = '#e6eef6';                       // snow ridge
  ctx.beginPath(); ctx.moveTo(X(430), y); ctx.lineTo(x + w, y); ctx.lineTo(x + w, Y(620));
  for (let wx = WORLD.w; wx > 430; wx -= 380) ctx.lineTo(X(wx - 190), Y(800)), ctx.lineTo(X(wx - 380), Y(660));
  ctx.closePath(); ctx.fill();
  blob(2320, 1120, 340, 210, '#e6eef6');
  // lake + river
  ctx.fillStyle = '#3d9dc2';
  ctx.beginPath(); ctx.ellipse(X(LAKE.x), Y(LAKE.y), LAKE.rx * sx, LAKE.ry * sy, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#3d9dc2'; ctx.lineWidth = Math.max(2, 90 * sx); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(X(RIVER[0][0]), Y(RIVER[0][1]));
  for (let i = 1; i < RIVER.length; i++) ctx.lineTo(X(RIVER[i][0]), Y(RIVER[i][1]));
  ctx.stroke();
  if (opts.big) { // cartography texture: forest dots, field stripes, quarry rings, town blocks
    ctx.fillStyle = 'rgba(35,85,50,0.55)';
    for (let i = 0; i < 130; i++) {
      const a = i * 2.39996, r = Math.sqrt((i % 97) / 97);
      ctx.beginPath(); ctx.arc(X(1150 + Math.cos(a) * r * 640), Y(1720 + Math.sin(a) * r * 450), 3.2, 0, 6.29); ctx.fill();
    }
    ctx.save();
    ctx.beginPath(); ctx.ellipse(X(2400), Y(2120), 620 * sx, 330 * sy, 0, 0, 6.29); ctx.clip();
    ctx.strokeStyle = 'rgba(150,105,30,0.5)'; ctx.lineWidth = 2;
    for (let i = -6; i < 7; i++) { ctx.beginPath(); ctx.moveTo(X(2400 + i * 95 - 190), Y(2420)); ctx.lineTo(X(2400 + i * 95 + 190), Y(1830)); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(140,90,40,0.55)';
    for (const r of [150, 260, 380, 510]) { ctx.beginPath(); ctx.ellipse(X(4520), Y(1960), r * sx, r * 0.74 * sy, 0.2, 0, 6.29); ctx.stroke(); }
    ctx.fillStyle = 'rgba(150,90,60,0.75)';
    for (let i = 0; i < 26; i++) {
      const a = i * 2.39996, r = Math.sqrt((i % 23) / 23);
      ctx.fillRect(X(1550 + Math.cos(a) * r * 430) - 4, Y(2480 + Math.sin(a) * r * 300) - 3, 8, 6);
    }
  }
  // roads
  ctx.strokeStyle = '#f0dcb2'; ctx.lineWidth = Math.max(1.6, 44 * sx);
  for (const edge of ROAD_EDGES) {
    const pts = edgePoints(edge);
    ctx.beginPath(); ctx.moveTo(X(pts[0][0]), Y(pts[0][1]));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(X(pts[i][0]), Y(pts[i][1]));
    ctx.stroke();
  }
  // route line
  if (opts.route && opts.route.length > 1) {
    ctx.strokeStyle = '#ff7a3c'; ctx.lineWidth = Math.max(2.4, 26 * sx);
    ctx.setLineDash([Math.max(5, 90 * sx), Math.max(4, 70 * sx)]);
    ctx.beginPath(); ctx.moveTo(X(opts.route[0][0]), Y(opts.route[0][1]));
    for (let i = 1; i < opts.route.length; i++) ctx.lineTo(X(opts.route[i][0]), Y(opts.route[i][1]));
    ctx.stroke(); ctx.setLineDash([]);
  }
  // landmarks
  for (const lm of LANDMARKS) {
    const found = opts.found ? opts.found.has(lm.id) : true;
    ctx.fillStyle = found ? lm.hue : 'rgba(240,240,240,0.75)';
    ctx.strokeStyle = 'rgba(40,32,20,0.85)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(X(lm.x), Y(lm.y), opts.big ? 13 : 6.5, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.font = `${opts.big ? 15 : 10}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(found ? lm.icon : '?', X(lm.x), Y(lm.y) + 0.5);
    if (opts.labels) {
      ctx.font = '700 16.5px Georgia, serif';
      const label = found ? `${lm.name}${opts.found ? ' ✓' : ''}` : 'Undiscovered';
      const tw = ctx.measureText(label).width + 18;
      ctx.fillStyle = 'rgba(24,20,16,0.72)';
      ctx.beginPath(); ctx.roundRect(X(lm.x) - tw / 2, Y(lm.y) - 38, tw, 24, 12); ctx.fill();
      ctx.fillStyle = '#fff6e6'; ctx.fillText(label, X(lm.x), Y(lm.y) - 25);
    }
  }
  // objective star + player arrow
  if (opts.objective) {
    const ox = X(opts.objective.x), oy = Y(opts.objective.y);
    ctx.fillStyle = '#ffb454'; ctx.strokeStyle = '#7a4a12'; ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 6 : 13, a = -Math.PI / 2 + i * Math.PI / 5;
      ctx[i ? 'lineTo' : 'moveTo'](ox + Math.cos(a) * r, oy + Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (opts.player) {
    ctx.save(); ctx.translate(X(opts.player.x), Y(opts.player.y)); ctx.rotate(opts.player.angle || 0);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#c94f3d'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-7, -7); ctx.lineTo(-3.5, 0); ctx.lineTo(-7, 7); ctx.closePath();
    ctx.fill(); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,246,230,0.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, opts.radius ?? 14); ctx.stroke();
  return { X, Y };
}

export function drawMinimap(ctx, state, W) {
  const w = 252, h = 166, x = W - w - 18, y = 18;
  ctx.fillStyle = 'rgba(24,20,16,0.55)';
  ctx.beginPath(); ctx.roundRect(x - 7, y - 7, w + 14, h + 34, 16); ctx.fill();
  drawMapBase(ctx, x, y, w, h, { route: state.routePoints, objective: state.objective, player: state.player, found: state.journal.found, radius: 10 });
  ctx.fillStyle = '#fff6e6'; ctx.font = '700 13.5px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`EMBERVALE · ${state.biome}`, x + 2, y + h + 20);
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,246,230,0.75)';
  ctx.fillText('M = map', x + w - 2, y + h + 20);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,20,16,0.72)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.35)'; ctx.lineWidth = 1.6; ctx.stroke();
}
export function drawQuestTracker(ctx, state) {
  const q = state.quest;
  panel(ctx, 18, 18, 396, 104);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffb454'; ctx.font = '800 14px system-ui, sans-serif';
  ctx.fillText(q.finished ? '✦ QUEST COMPLETE' : `✦ DELIVERY ${Math.min(q.done + 1, 5)}/5`, 36, 44);
  ctx.fillStyle = '#fff6e6'; ctx.font = '700 17.5px Georgia, serif';
  const label = questLabel(q);
  const words = label.split(' '); let line = '', ly = 70;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > 356 && line) { ctx.fillText(line, 36, ly); ly += 21; line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  ctx.fillText(line, 36, ly);
  if (state.objective && !q.finished) {
    ctx.fillStyle = 'rgba(255,246,230,0.85)'; ctx.font = '600 14px system-ui, sans-serif';
    const metres = Math.round(state.objectiveDistance * 0.9);
    ctx.fillText(`◉ ${metres} m · follow the dotted route`, 36, 112);
  }
  // parcel pips
  for (let i = 0; i < DELIVERIES.length; i++) {
    ctx.fillStyle = i < q.done ? '#a8e063' : (i === q.stage && !q.finished ? '#ffb454' : 'rgba(255,246,230,0.3)');
    ctx.beginPath(); ctx.roundRect(322 + i * 17, 32, 13, 13, 3.5); ctx.fill();
  }
}
export function drawStatusBars(ctx, state, H) {
  panel(ctx, 18, H - 96, 362, 78);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6e6'; ctx.font = '800 15.5px system-ui, sans-serif';
  ctx.fillText(`◉ ${state.quest.coins} coins   ◆ ${state.journal.shards}/20 shards   ✦ ${state.journal.found.size}/6 found`, 34, H - 66);
  // stamina bar
  ctx.fillStyle = 'rgba(255,246,230,0.22)';
  ctx.beginPath(); ctx.roundRect(34, H - 52, 210, 12, 6); ctx.fill();
  ctx.fillStyle = state.player.stamina > 25 ? '#a8e063' : '#ff7a66';
  ctx.beginPath(); ctx.roundRect(34, H - 52, 210 * state.player.stamina / 100, 12, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,246,230,0.85)'; ctx.font = '600 12.5px system-ui, sans-serif';
  ctx.fillText(state.riding ? `Scooter ${state.speedKmh} km/h${state.onRoad ? ' · road bonus' : ' · off-road'}` : 'stamina · Shift = sprint', 34, H - 26);
  ctx.fillStyle = 'rgba(255,246,230,0.8)'; ctx.textAlign = 'right';
  ctx.fillText(`${state.clock} · ${state.phaseName}${state.rain > 0.1 ? ' · rain' : ''}`, 364, H - 26);
}
export function drawPrompt(ctx, text, W, H) {
  if (!text) return;
  ctx.font = '700 17px system-ui, sans-serif';
  const w = ctx.measureText(text).width + 44;
  ctx.fillStyle = 'rgba(24,20,16,0.82)';
  ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 86, w, 40, 20); ctx.fill();
  ctx.strokeStyle = 'rgba(255,180,84,0.8)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.fillStyle = '#fff6e6'; ctx.textAlign = 'center';
  ctx.fillText(text, W / 2, H - 60);
}
