// main.js — boot, input, camera, game loop, title/help/report screens, screenshot scenes.
import { WORLD, LANDMARKS, SPAWN, SCOOTER_HOME, buildScatter, biomeAt, isOnRoad, dist } from './worldLayout.js';
import { buildTerrain, drawTerrain, drawTree, drawRock, drawHouse, drawLampPost } from './terrainRenderer.js';
import { drawLandmark, drawBoats, setLabelScale } from './landmarkRenderer.js';
import { createPlayer, stepPlayer, drawCourier } from './playerController.js';
import { createScooter, stepScooter, drawScooter, drawRider, kmh } from './vehicleSystem.js';
import { createQuest, questTarget, questInteract, routeTo, DELIVERIES } from './questDeliveries.js';
import { RECIPIENTS, createVillagers, stepVillagers, drawPerson, nearestTalkable } from './npcVillagers.js';
import { createJournal, checkDiscovery, collectShards, pushToast, stepToasts, drawToasts, drawShard } from './discoveryJournal.js';
import { drawMinimap, drawQuestTracker, drawStatusBars, drawPrompt } from './minimapHud.js';
import { drawFullMap } from './fullMapOverlay.js';
import { dayPhase, lampGlow, rainAmount, drawDayTint, drawRain, drawLampGlow } from './dayCycleWeather.js';
import * as sound from './soundSynth.js';

const W = 1280, H = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 14);
const shot = params.get('shot');

const scatter = buildScatter(seed);
buildTerrain(seed);

let state;
function newGame() {
  return {
    mode: 'title', // title | play | report
    player: createPlayer(SPAWN.x, SPAWN.y),
    scooter: createScooter(SCOOTER_HOME.x, SCOOTER_HOME.y),
    quest: createQuest(), journal: createJournal(),
    villagers: createVillagers(seed),
    cam: { x: 1750, y: 1880, zoom: 0.42 },
    keys: new Set(), moveTarget: null, riding: false,
    time: 0, dayTime: 26, playTime: 0, routePoints: [], objective: null, objectiveDistance: 0,
    routeTimer: 0, particles: [], prompt: '', paused: false, mapOpen: false, helpOpen: false,
    reportDismissed: false, heroScale: 1, speedKmh: 0, onRoad: true, biome: 'harbour town',
    phaseName: 'morning', clock: '08:05', rain: 0, talkCooldown: 0,
  };
}
state = newGame();

function refreshRoute() {
  const target = questTarget(state.quest);
  state.objective = target;
  if (!target) { state.routePoints = []; state.objectiveDistance = 0; return; }
  const from = state.riding ? state.scooter : state.player;
  const route = routeTo(from.x, from.y, target.x, target.y);
  state.routePoints = route.points;
  state.objectiveDistance = route.length;
}
function burst(x, y, color, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, sp = 40 + Math.random() * 150;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70, life: 0.9, t: 0, color, r: 2.5 + Math.random() * 3.5, grav: 190 });
  }
}
function dust(x, y, n = 1, spread = 26) {
  for (let i = 0; i < n; i++) {
    state.particles.push({ x: x + (Math.random() - 0.5) * spread, y: y + (Math.random() - 0.5) * 8, vx: (Math.random() - 0.5) * 34, vy: -14 - Math.random() * 26, life: 0.65, t: 0, color: 'rgba(216,196,160,0.55)', r: 3 + Math.random() * 5, grav: -24 });
  }
}

function interact() {
  const p = state.riding ? state.scooter : state.player;
  const before = state.quest.done;
  const event = questInteract(state.quest, p.x, p.y, 125);
  if (event) {
    const target = questTarget(state.quest);
    if (state.quest.done > before) {
      sound.playDelivery(); burst(p.x, p.y - 40, '#ffd166', 30); burst(p.x, p.y - 40, '#a8e063', 18);
      pushToast(state.journal, `✓ Delivered ${state.quest.done}/5 · +${DELIVERIES[state.quest.done - 1].reward} coins`, event, '#a8e063', 5);
      if (state.quest.finished) { state.mode = 'report'; state.reportDismissed = false; }
    } else {
      sound.playPickup();
      pushToast(state.journal, '▣ Parcel collected', event, '#ffb454', 4);
    }
    refreshRoute();
    return;
  }
  if (state.riding) {
    state.riding = false; state.scooter.ridden = false; state.scooter.speed = 0;
    state.player.x = state.scooter.x + 34; state.player.y = state.scooter.y + 16;
    sound.playMount();
  } else if (dist(state.player.x, state.player.y, state.scooter.x, state.scooter.y) < 100) {
    state.riding = true; state.scooter.ridden = true;
    state.player.x = state.scooter.x; state.player.y = state.scooter.y;
    sound.playMount();
    pushToast(state.journal, 'Scooter mounted', 'Roads are fast — off-road is slow. E to hop off.', '#6fd3e7', 3.2);
  }
}
function talk() {
  const p = state.riding ? state.scooter : state.player;
  const person = nearestTalkable(state.villagers, RECIPIENTS, p.x, p.y, 110);
  if (!person) return;
  const line = person.lines ? person.lines[Math.floor(Math.random() * person.lines.length)] : person.line;
  pushToast(state.journal, `${person.name} · ${person.role}`, line.replace(/^[^:]+: /, ''), '#c9a7eb', 4.4);
  sound.playTalk();
}

function inputVector() {
  const k = state.keys;
  let dx = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
  let dy = (k.has('s') || k.has('arrowdown') ? 1 : 0) - (k.has('w') || k.has('arrowup') ? 1 : 0);
  if ((dx || dy)) state.moveTarget = null;
  if (!dx && !dy && state.moveTarget) {
    const p = state.riding ? state.scooter : state.player;
    const d = dist(p.x, p.y, state.moveTarget.x, state.moveTarget.y);
    if (d < 26) state.moveTarget = null;
    else { dx = (state.moveTarget.x - p.x) / d; dy = (state.moveTarget.y - p.y) / d; }
  }
  return { dx, dy, sprint: k.has('shift') };
}

function update(dt) {
  state.time += dt;
  const phase = dayPhase(state.dayTime);
  state.phaseName = phase.name;
  const hour = (6 + phase.p * 24) % 24;
  state.clock = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
  state.rain = rainAmount(state.dayTime, seed);
  if (state.mode === 'title') {
    state.dayTime += dt * 0.35;
    stepVillagers(state.villagers, dt, state.time);
    stepToasts(state.journal, dt);
    return;
  }
  if (state.paused || state.mapOpen || state.helpOpen) return;
  state.dayTime += dt;
  if (state.mode === 'play') state.playTime += dt;
  const input = inputVector();
  if (state.riding) {
    const res = stepScooter(state.scooter, input, dt);
    state.player.x = state.scooter.x; state.player.y = state.scooter.y;
    state.player.distance += res.speed * dt;
    state.speedKmh = kmh(res.speed); state.onRoad = res.onRoad;
    if (res.speed > 140 && Math.random() < 0.75) dust(state.scooter.x - Math.cos(state.scooter.angle) * 26, state.scooter.y - Math.sin(state.scooter.angle) * 26 + 6, res.onRoad ? 1 : 3);
    sound.updateEngine(res.speed / 560, true);
  } else {
    const res = stepPlayer(state.player, input, dt);
    state.speedKmh = kmh(res.speed); state.onRoad = isOnRoad(state.player.x, state.player.y);
    if (res.stepped) { sound.playStep(state.onRoad); dust(state.player.x, state.player.y + 2, 1, 12); }
    sound.updateEngine(0, false);
  }
  stepVillagers(state.villagers, dt, state.time);
  const p = state.riding ? state.scooter : state.player;
  state.biome = biomeAt(p.x, p.y);
  for (const lm of checkDiscovery(state.journal, p.x, p.y)) { sound.playDiscover(); burst(lm.x, lm.y - 90, lm.hue, 26); }
  if (collectShards(state.journal, scatter.shards, p.x, p.y) > 0) { sound.playShard(); burst(p.x, p.y - 26, '#ff9a3c', 16); }
  state.routeTimer -= dt;
  if (state.routeTimer <= 0) { refreshRoute(); state.routeTimer = 0.45; }
  // prompt
  const target = questTarget(state.quest);
  if (target && dist(p.x, p.y, target.x, target.y) < 125) {
    state.prompt = target.kind === 'pickup' ? `E — Pick up the ${target.delivery.parcel}` : `E — Deliver to ${target.delivery.npc}`;
  } else if (state.riding) state.prompt = '';
  else if (dist(state.player.x, state.player.y, state.scooter.x, state.scooter.y) < 100) state.prompt = 'E — Ride the courier scooter';
  else if (nearestTalkable(state.villagers, RECIPIENTS, p.x, p.y, 110)) state.prompt = 'F — Talk';
  else state.prompt = '';
  // particles
  for (const pt of state.particles) { pt.t += dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += pt.grav * dt; }
  state.particles = state.particles.filter((pt) => pt.t < pt.life);
  stepToasts(state.journal, dt);
  sound.updateAmbience(dt, phase.darkness);
  // camera follow with lookahead
  const vx = state.riding ? Math.cos(state.scooter.angle) * state.scooter.speed : state.player.vx;
  const vy = state.riding ? Math.sin(state.scooter.angle) * state.scooter.speed : state.player.vy;
  const targetZoom = state.riding ? 0.74 : 0.88;
  state.cam.zoom += (targetZoom - state.cam.zoom) * Math.min(1, dt * 2.2);
  const tx = p.x + vx * 0.32, ty = p.y + vy * 0.32 - 30;
  state.cam.x += (tx - state.cam.x) * Math.min(1, dt * 4.2);
  state.cam.y += (ty - state.cam.y) * Math.min(1, dt * 4.2);
}

function drawWorld() {
  const { cam } = state;
  const viewW = W / cam.zoom, viewH = H / cam.zoom;
  const camX = Math.max(-160, Math.min(WORLD.w - viewW + 160, cam.x - viewW / 2));
  const camY = Math.max(-160, Math.min(WORLD.h - viewH + 160, cam.y - viewH / 2));
  const phase = dayPhase(state.dayTime);
  const lamp = lampGlow(phase);
  const labelScale = Math.max(1, Math.min(2.3, 0.88 / cam.zoom));
  setLabelScale(labelScale);
  ctx.fillStyle = '#2a7d9e'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-camX, -camY);
  drawTerrain(ctx, camX, camY, viewW, viewH);
  drawBoats(ctx, state.time);
  // flat scatter
  for (const f of scatter.flowers) {
    if (f.x < camX - 40 || f.x > camX + viewW + 40 || f.y < camY - 40 || f.y > camY + viewH + 40) continue;
    ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 3.4, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff6e6'; ctx.beginPath(); ctx.arc(f.x, f.y, 1.4, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(70,120,60,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  ctx.beginPath();
  for (const t of scatter.tufts) {
    if (t.x < camX - 40 || t.x > camX + viewW + 40 || t.y < camY - 40 || t.y > camY + viewH + 40) continue;
    ctx.moveTo(t.x, t.y); ctx.lineTo(t.x - 4, t.y - 11 * t.s);
    ctx.moveTo(t.x + 3, t.y); ctx.lineTo(t.x + 6, t.y - 9 * t.s);
  }
  ctx.stroke();
  // dotted route line + objective beacon
  if (state.routePoints.length > 1 && state.mode !== 'title' || (state.mode === 'title' && state.routePoints.length > 1)) {
    ctx.strokeStyle = 'rgba(255,122,60,0.95)'; ctx.lineWidth = Math.max(7, 5.2 / cam.zoom);
    ctx.setLineDash([26, 20]); ctx.lineDashOffset = -state.time * 46;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(state.routePoints[0][0], state.routePoints[0][1]);
    for (let i = 1; i < state.routePoints.length; i++) ctx.lineTo(state.routePoints[i][0], state.routePoints[i][1]);
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (state.objective && !state.quest.finished) {
    const o = state.objective;
    const pulse = 1 + Math.sin(state.time * 3.6) * 0.14;
    ctx.strokeStyle = 'rgba(255,180,84,0.95)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(o.x, o.y, 58 * pulse, 22 * pulse, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = '#ffb454';
    const by = o.y - 128 + Math.sin(state.time * 3) * 7;
    ctx.beginPath(); ctx.moveTo(o.x, by + 26); ctx.lineTo(o.x - 15, by); ctx.lineTo(o.x + 15, by); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a18'; ctx.font = '900 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', o.x, by + 7);
  }
  for (const s of scatter.shards) if (!s.taken) drawShard(ctx, s, state.time);
  if (state.moveTarget) {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.ellipse(state.moveTarget.x, state.moveTarget.y, 20, 8, 0, 0, 6.29); ctx.stroke();
  }
  // depth-sorted entities
  const entities = [];
  const inView = (x, y, m = 320) => x > camX - m && x < camX + viewW + m && y > camY - m && y < camY + viewH + m;
  for (const t of scatter.trees) if (inView(t.x, t.y)) entities.push({ y: t.y, draw: () => drawTree(ctx, t, state.time) });
  for (const r of scatter.rocks) if (inView(r.x, r.y, 120)) entities.push({ y: r.y, draw: () => drawRock(ctx, r) });
  for (const h of scatter.houses) if (inView(h.x, h.y)) entities.push({ y: h.y, draw: () => drawHouse(ctx, h, lamp) });
  for (const l of scatter.lamps) if (inView(l.x, l.y, 160)) entities.push({ y: l.y, draw: () => drawLampPost(ctx, l, lamp, state.time) });
  for (const lm of LANDMARKS) if (inView(lm.x, lm.y, 520)) entities.push({ y: lm.y + (lm.id === 'waterfall' ? 96 : 6), draw: () => drawLandmark(ctx, lm, state.time, lamp) });
  const targetNpc = state.quest.carrying && !state.quest.finished ? DELIVERIES[state.quest.stage].npc : null;
  const heroPos = state.riding ? state.scooter : state.player;
  for (const npc of RECIPIENTS) if (inView(npc.x, npc.y, 200)) entities.push({ y: npc.y, draw: () => drawPerson(ctx, npc, state.time, { role: true, marker: npc.name === targetNpc, scale: labelScale, noLabel: dist(npc.x, npc.y, heroPos.x, heroPos.y) > 480 }) });
  for (const v of state.villagers) if (inView(v.x, v.y, 200)) entities.push({ y: v.y, draw: () => drawPerson(ctx, v, state.time, { scale: labelScale, noLabel: dist(v.x, v.y, heroPos.x, heroPos.y) > 480 }) });
  const hero = state.heroScale || 1;
  entities.push({
    y: state.scooter.y + 2,
    draw: () => {
      ctx.save(); ctx.translate(state.scooter.x, state.scooter.y); ctx.scale(hero, hero); ctx.translate(-state.scooter.x, -state.scooter.y);
      drawScooter(ctx, state.scooter, state.time, lamp);
      if (state.riding) drawRider(ctx, state.scooter, state.quest.carrying, state.time);
      ctx.restore();
    },
  });
  if (!state.riding) {
    entities.push({
      y: state.player.y + 2,
      draw: () => {
        ctx.save(); ctx.translate(state.player.x, state.player.y); ctx.scale(hero, hero); ctx.translate(-state.player.x, -state.player.y);
        drawCourier(ctx, state.player, state.quest.carrying, state.time);
        ctx.restore();
      },
    });
  }
  entities.sort((a, b) => a.y - b.y);
  for (const e of entities) e.draw();
  // particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - pt.t / pt.life);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawDayTint(ctx, W, H, phase);
  // lamp glows over the tint
  if (lamp > 0.04) {
    ctx.save(); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-camX, -camY);
    for (const l of scatter.lamps) if (inView(l.x, l.y, 200)) drawLampGlow(ctx, l.x, l.y, lamp, state.time, l.x);
    ctx.restore();
  }
  drawRain(ctx, W, H, state.rain, state.time);
  // soft vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.52, W / 2, H / 2, H * 0.98);
  vg.addColorStop(0, 'rgba(20,14,8,0)'); vg.addColorStop(1, 'rgba(20,14,8,0.26)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

function roundPanel(x, y, w, h, fill = 'rgba(24,20,16,0.78)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,140,0.45)'; ctx.lineWidth = 2; ctx.stroke();
}
function drawTitle() {
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(20,16,12,0.34)'; ctx.fillRect(0, 0, W, 218);
  ctx.fillStyle = '#ffd166'; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('✦  A  C O U R I E R  O P E N  W O R L D  ✦', W / 2, 52);
  ctx.font = '900 92px Georgia, serif';
  ctx.fillStyle = 'rgba(58,32,14,0.85)'; ctx.fillText('EMBERVALE', W / 2 + 4, 142);
  const grad = ctx.createLinearGradient(0, 62, 0, 142);
  grad.addColorStop(0, '#fff3d6'); grad.addColorStop(0.55, '#ffb454'); grad.addColorStop(1, '#e86a2e');
  ctx.fillStyle = grad; ctx.fillText('EMBERVALE', W / 2, 138);
  ctx.fillStyle = '#fff6e6'; ctx.font = '700 24px Georgia, serif';
  ctx.fillText('6 Landmarks · 5 Deliveries · 1 Valley — Walk, Ride, Discover', W / 2, 182);
  // bottom control card + start button
  roundPanel(W / 2 - 350, H - 104, 700, 86);
  ctx.fillStyle = '#fff6e6'; ctx.font = '600 15.5px system-ui, sans-serif';
  ctx.fillText('WASD / Arrows — walk    Shift — sprint    E — pick up · deliver · ride scooter    F — talk', W / 2, H - 68);
  ctx.fillText('M / Tab — valley map    Click — walk there    H — help    P — pause    N — mute    R — restart', W / 2, H - 38);
  const bx = W / 2 - 130, by = H - 196;
  const pulse = 1 + Math.sin(state.time * 3) * 0.02;
  ctx.save(); ctx.translate(W / 2, by + 30); ctx.scale(pulse, pulse); ctx.translate(-W / 2, -(by + 30));
  ctx.fillStyle = '#e86a2e';
  ctx.beginPath(); ctx.roundRect(bx, by, 260, 60, 30); ctx.fill();
  ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#fff6e6'; ctx.font = '900 27px system-ui, sans-serif';
  ctx.fillText('▶  START DELIVERING', W / 2, by + 40);
  ctx.restore();
}
function drawHelp() {
  ctx.fillStyle = 'rgba(16,18,26,0.66)'; ctx.fillRect(0, 0, W, H);
  roundPanel(W / 2 - 360, 92, 720, 536);
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffb454'; ctx.font = '900 38px Georgia, serif';
  ctx.fillText('How to play Embervale', W / 2, 152);
  const rows = [
    ['Goal', 'Deliver 5 parcels across the valley, discover 6 landmarks, gather 20 ember shards.'],
    ['Move', 'WASD / arrow keys, or click a spot to walk/ride there. Shift sprints (stamina).'],
    ['Scooter', 'E mounts/dismounts. Roads give full speed; off-road, snow and quarry slow you.'],
    ['Interact', 'E picks up and delivers parcels at the glowing ring. F talks to villagers.'],
    ['Route', 'The dotted orange line follows real roads to your objective. Shortcuts exist — slower ground.'],
    ['Map', 'M or Tab opens the valley map. The minimap always shows route, landmarks and you.'],
    ['World', 'A full day cycle with dawn/dusk lamps, passing rain, birdsong and an engine hum.'],
    ['Keys', 'H help · P pause · R restart · N mute · Esc closes panels.'],
  ];
  let y = 204;
  for (const [k, v] of rows) {
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffd166'; ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(k, W / 2 - 238, y);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff6e6'; ctx.font = '600 16.5px system-ui, sans-serif';
    const words = v.split(' '); let line = '', ly = y;
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > 452 && line) { ctx.fillText(line, W / 2 - 218, ly); ly += 21; line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    ctx.fillText(line, W / 2 - 218, ly);
    y = ly + 34;
  }
  ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,246,230,0.75)'; ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('H / Esc — close', W / 2, 600);
}
function fmtTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
function drawReport() {
  ctx.fillStyle = 'rgba(16,18,26,0.30)'; ctx.fillRect(0, 0, W, H);
  const cx = 950; // panel centre; the shrine vista stays clear on the left
  roundPanel(cx - 292, 92, 584, 536);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166'; ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('✦  V A L L E Y  C O M P L E T E  ✦', cx, 152);
  ctx.fillStyle = '#fff6e6'; ctx.font = '900 43px Georgia, serif';
  ctx.fillText('All 5 Parcels Delivered!', cx, 208);
  ctx.font = '700 20px Georgia, serif'; ctx.fillStyle = 'rgba(255,246,230,0.88)';
  ctx.fillText('From harbour lamp oil to sky lanterns —', cx, 240);
  ctx.fillText('Embervale runs on you.', cx, 266);
  const stats = [
    ['▣ Deliveries', `${state.quest.done}/5`],
    ['✦ Landmarks discovered', `${state.journal.found.size}/6`],
    ['◆ Ember shards', `${state.journal.shards}/20`],
    ['◉ Coins earned', `${state.quest.coins}`],
    ['➤ Distance travelled', `${(state.player.distance * 0.9 / 1000).toFixed(2)} km`],
    ['◷ Delivery time', fmtTime(state.playTime)],
  ];
  let y = 322;
  for (const [k, v] of stats) {
    ctx.textAlign = 'left'; ctx.fillStyle = 'rgba(255,246,230,0.85)'; ctx.font = '600 20px system-ui, sans-serif';
    ctx.fillText(k, cx - 238, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ffb454'; ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText(v, cx + 238, y);
    ctx.strokeStyle = 'rgba(255,214,140,0.22)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(cx - 238, y + 12); ctx.lineTo(cx + 238, y + 12); ctx.stroke();
    y += 46;
  }
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff6e6'; ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Enter — keep exploring      R — new delivery day', cx, y + 28);
}

function draw() {
  drawWorld();
  if (state.mode === 'title') {
    drawQuestTracker(ctx, state);
    drawMinimap(ctx, state, W);
    drawTitle();
  } else if (state.mapOpen) {
    drawFullMap(ctx, state, W, H);
  } else if (state.helpOpen) {
    drawHelp();
  } else {
    drawQuestTracker(ctx, state);
    drawMinimap(ctx, state, W);
    drawStatusBars(ctx, state, H);
    drawPrompt(ctx, state.prompt, W, H);
    drawToasts(ctx, state.journal, W);
    if (state.mode === 'report' && !state.reportDismissed) drawReport();
    if (state.paused) {
      ctx.fillStyle = 'rgba(16,18,26,0.55)'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#fff6e6'; ctx.font = '900 54px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('Paused', W / 2, H / 2 - 8);
      ctx.font = '600 19px system-ui, sans-serif';
      ctx.fillText('P / Esc — resume · R — restart', W / 2, H / 2 + 34);
    }
  }
}

// --- screenshot scenes (deterministic staging for the 4 dossier shots) ---
function stageShot(name) {
  state.time = 12.4;
  if (name === '1') {
    state.mode = 'title'; state.heroScale = 2.15;
    state.player.x = 1336; state.player.y = 1886; state.player.facing = 1;
    state.scooter.x = 1462; state.scooter.y = 1898; state.scooter.angle = -0.25;
    state.cam = { x: 1660, y: 1720, zoom: 0.40 };
    state.biome = 'harbour town';
    state.dayTime = 34; // golden morning
    state.journal.found.add('market');
    refreshRoute();
  } else if (name === '2') {
    state.mode = 'play'; state.heroScale = 1.55;
    state.quest.stage = 2; state.quest.done = 2; state.quest.carrying = true; state.quest.coins = 70;
    state.journal.found = new Set(['market', 'lighthouse', 'windmill']);
    state.journal.shards = 7;
    for (let i = 0; i < 7; i++) scatter.shards[i].taken = true;
    state.riding = true; state.scooter.ridden = true;
    state.scooter.x = 3118; state.scooter.y = 1936; state.scooter.angle = -0.32; state.scooter.speed = 545;
    state.player.x = state.scooter.x; state.player.y = state.scooter.y;
    state.speedKmh = kmh(545); state.onRoad = true; state.biome = 'stone bridge';
    state.cam = { x: 3600, y: 1400, zoom: 0.45 };
    state.dayTime = 62;
    refreshRoute();
    for (let i = 0; i < 16; i++) dust(3118 - i * 22, 1948 + Math.sin(i) * 6, 1, 16);
    for (const pt of state.particles) pt.t = pt.life * 0.35;
  } else if (name === '3') {
    state.mode = 'play'; state.mapOpen = true;
    state.quest.stage = 4; state.quest.done = 4; state.quest.carrying = true; state.quest.coins = 170;
    state.journal.found = new Set(['market', 'lighthouse', 'windmill', 'waterfall', 'keep']);
    state.journal.shards = 12;
    state.player.x = 4380; state.player.y = 1960;
    state.scooter.x = 4310; state.scooter.y = 1985;
    state.cam = { x: 4380, y: 1900, zoom: 0.8 };
    state.dayTime = 70;
    refreshRoute();
  } else if (name === '4') {
    state.mode = 'report'; state.heroScale = 1.25;
    state.quest = { stage: 5, carrying: false, done: 5, coins: 250, finished: true };
    state.journal.found = new Set(LANDMARKS.map((l) => l.id));
    state.journal.shards = 14;
    for (let i = 0; i < 14; i++) scatter.shards[i].taken = true;
    state.player.x = 2262; state.player.y = 1172; state.player.facing = 1; state.player.distance = 8944;
    state.scooter.x = 2362; state.scooter.y = 1196; state.scooter.angle = 2.7;
    state.playTime = 402;
    state.cam = { x: 2400, y: 1050, zoom: 0.66 };
    state.dayTime = 176; // golden hour on the ridge
    state.biome = 'snow ridge';
    state.objective = null; state.routePoints = [];
  }
  const phase = dayPhase(state.dayTime);
  state.phaseName = phase.name;
  const hour = (6 + phase.p * 24) % 24;
  state.clock = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.floor((hour % 1) * 60)).padStart(2, '0')}`;
  state.rain = 0;
}
if (shot) stageShot(shot); else refreshRoute();

// --- input ---
function startGame() {
  if (state.mode !== 'title') return;
  sound.initAudio();
  state.mode = 'play'; state.heroScale = 1;
  state.cam = { x: state.player.x, y: state.player.y - 30, zoom: 0.88 };
  refreshRoute();
  pushToast(state.journal, '▣ First parcel waiting', 'Pick up the brass lamp oil at Market Square (E).', '#ffb454', 4.5);
}
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase();
  if (['tab', ' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
  if (e.repeat) { state.keys.add(key); return; }
  state.keys.add(key);
  sound.initAudio();
  if (state.mode === 'title' && (key === 'enter' || key === ' ')) { startGame(); return; }
  if (state.mode === 'report' && !state.reportDismissed && key === 'enter') { state.reportDismissed = true; state.mode = 'play'; return; }
  if (key === 'e') interact();
  else if (key === 'f') talk();
  else if (key === 'm' || key === 'tab') state.mapOpen = !state.mapOpen;
  else if (key === 'h') state.helpOpen = !state.helpOpen;
  else if (key === 'p') state.paused = !state.paused;
  else if (key === 'n' || key === '0') pushToast(state.journal, sound.setMuted(!sound.isMuted()) ? 'Sound off' : 'Sound on', '', '#c9a7eb', 1.8);
  else if (key === 'r') { const keepMode = 'play'; state = newGame(); state.mode = keepMode; state.cam = { x: SPAWN.x, y: SPAWN.y - 30, zoom: 0.88 }; for (const s of scatter.shards) s.taken = false; refreshRoute(); }
  else if (key === 'escape') { state.mapOpen = false; state.helpOpen = false; state.paused = false; }
});
window.addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', (e) => {
  sound.initAudio();
  const rect = canvas.getBoundingClientRect();
  const mx = (e.clientX - rect.left) / rect.width * W;
  const my = (e.clientY - rect.top) / rect.height * H;
  if (state.mode === 'title') { startGame(); return; }
  if (state.mapOpen || state.helpOpen) return;
  const viewW = W / state.cam.zoom, viewH = H / state.cam.zoom;
  const camX = Math.max(-160, Math.min(WORLD.w - viewW + 160, state.cam.x - viewW / 2));
  const camY = Math.max(-160, Math.min(WORLD.h - viewH + 160, state.cam.y - viewH / 2));
  state.moveTarget = { x: camX + mx / state.cam.zoom, y: camY + my / state.cam.zoom };
});

// Exposed for the smoke test (read-only handle).
window.__embervale = { get state() { return state; }, startGame };

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
