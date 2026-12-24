// npcVillagers.js — named delivery recipients at landmarks + wandering town folk.
import { mulberry32, dist } from './worldLayout.js';

// Recipients stand beside their landmark (quest target = landmark + 70y; offset to the side).
export const RECIPIENTS = [
  { name: 'Mira', role: 'lighthouse keeper', x: 712, y: 2452, coat: '#c94f3d', hat: '#f3e2c2', lines: ['Mira: "Lamp oil first, gossip second. That is the rule."', 'Mira: "Gulls stole my sandwich again. Twice."'] },
  { name: 'Bram', role: 'miller', x: 2752, y: 1852, coat: '#8c6a3b', hat: '#5a4030', lines: ['Bram: "Feel that wind? Good flour weather."', 'Bram: "Sails creak, bread rises. Fair trade."'] },
  { name: 'Sella', role: 'falls warden', x: 3632, y: 892, coat: '#2e7fa8', hat: '#dff4fb', lines: ['Sella: "Veilfall sings louder after rain."', 'Sella: "Mind the wet stones, courier."'] },
  { name: 'Odo', role: 'quarry surveyor', x: 4452, y: 1952, coat: '#7a4a8c', hat: '#3c3833', lines: ['Odo: "Every stone here remembers a wall."', 'Odo: "Amber in the benches, if you know where to tap."'] },
  { name: 'Yuna', role: 'shrine keeper', x: 2392, y: 1152, coat: '#e8eef4', hat: '#c94f3d', lines: ['Yuna: "The flags carry wishes downhill to the town."', 'Yuna: "Tea first. The ridge can wait a minute."'] },
];
export function createVillagers(seed = 14) {
  const rnd = mulberry32(seed * 131 + 5);
  const folk = [];
  const names = ['Pip', 'Nora', 'Tomas', 'Wren', 'Alba', 'Finn', 'June', 'Rook'];
  const coats = ['#5d7a8c', '#a85d7a', '#6a9a5b', '#c98d54', '#7a6ab0', '#4a8a7a', '#b5523c', '#8c7a3b'];
  const lines = [
    'Pip: "Roads are faster than shortcuts. Usually."',
    'Nora: "Ember shards glow near the bridge at dusk."',
    'Tomas: "Scooter loves the coast road. Hates the quarry."',
    'Wren: "Press M — the map shows every landmark."',
    'Alba: "Five parcels today, courier. The valley believes in you."',
    'Finn: "Rain makes the falls roar. Worth the trip."',
    'June: "Sky Shrine at golden hour. Trust me."',
    'Rook: "Keep banner still flies. Nobody knows who raises it."',
  ];
  for (let i = 0; i < names.length; i++) {
    folk.push({
      name: names[i], role: 'villager', line: lines[i],
      x: 1300 + rnd() * 480, y: 2350 + rnd() * 300,
      homeX: 1300 + rnd() * 480, homeY: 2350 + rnd() * 300,
      tx: 0, ty: 0, wait: rnd() * 3, phase: rnd() * 6.28,
      coat: coats[i], hat: '#f3e2c2', speed: 42 + rnd() * 30, facing: 1, moving: false,
    });
    folk[i].tx = folk[i].x; folk[i].ty = folk[i].y;
  }
  return folk;
}
export function stepVillagers(folk, dt, time, rnd = Math.random) {
  for (const v of folk) {
    const d = dist(v.x, v.y, v.tx, v.ty);
    if (d < 8) {
      v.moving = false; v.wait -= dt;
      if (v.wait <= 0) {
        v.tx = v.homeX + (rnd() - 0.5) * 520;
        v.ty = v.homeY + (rnd() - 0.5) * 340;
        v.wait = 1.5 + rnd() * 3.5;
      }
    } else {
      v.moving = true;
      const step = Math.min(d, v.speed * dt);
      v.facing = v.tx > v.x ? 1 : -1;
      v.x += ((v.tx - v.x) / d) * step; v.y += ((v.ty - v.y) / d) * step;
      v.phase += dt * 7;
    }
  }
}
export function drawPerson(ctx, person, time, opts = {}) {
  const bob = person.moving ? Math.abs(Math.sin(person.phase)) * 2.4 : Math.sin(time * 1.8 + person.x) * 0.7;
  const swing = person.moving ? Math.sin(person.phase) * 5.5 : 0;
  ctx.save(); ctx.translate(person.x, person.y);
  ctx.fillStyle = 'rgba(30,25,18,0.28)';
  ctx.beginPath(); ctx.ellipse(2, 3, 14, 5, 0, 0, 6.29); ctx.fill();
  ctx.translate(0, -bob);
  ctx.strokeStyle = '#4a4038'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3.5, -12); ctx.lineTo(-3.5 + swing * 0.7, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4.5, -12); ctx.lineTo(4.5 - swing * 0.7, 0); ctx.stroke();
  ctx.fillStyle = person.coat;
  ctx.beginPath(); ctx.roundRect(-9.5, -34, 19, 24, 6); ctx.fill();
  ctx.strokeStyle = person.coat; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-8, -29); ctx.lineTo(-11.5, -17 - swing * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(8, -29); ctx.lineTo(11.5, -17 + swing * 0.4); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(0, -41, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = person.hat || '#f3e2c2';
  ctx.beginPath(); ctx.ellipse(0, -46, 11.5, 3.6, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -46, 7.6, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#33241a';
  ctx.beginPath(); ctx.arc((person.facing || 1) * 3, -41, 1.35, 0, 6.29); ctx.fill();
  if (opts.marker) { // bouncing quest marker
    const my = -66 + Math.sin(time * 4) * 4;
    ctx.fillStyle = '#ffb454';
    ctx.beginPath(); ctx.moveTo(0, my + 12); ctx.lineTo(-8, my); ctx.lineTo(8, my); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2a18'; ctx.font = '900 13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', 0, my + 3);
  }
  if (opts.noLabel) { ctx.restore(); return; }
  // name label (scaled up when the camera is far out, so names stay readable)
  const ls = opts.scale || 1;
  ctx.save(); ctx.translate(0, -76); ctx.scale(ls, ls); ctx.translate(0, 76);
  ctx.font = '700 14.5px system-ui, sans-serif'; ctx.textAlign = 'center';
  const label = opts.role ? `${person.name} · ${person.role}` : person.name;
  const w = ctx.measureText(label).width + 16;
  ctx.fillStyle = 'rgba(24,20,16,0.58)';
  ctx.beginPath(); ctx.roundRect(-w / 2, -86, w, 21, 10); ctx.fill();
  ctx.fillStyle = '#fff6e6'; ctx.fillText(label, 0, -71.5);
  ctx.restore();
  ctx.restore();
}
export function nearestTalkable(folk, recipients, x, y, radius = 95) {
  let best = null, bestD = radius;
  for (const p of [...recipients, ...folk]) {
    const d = dist(x, y, p.x, p.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}
