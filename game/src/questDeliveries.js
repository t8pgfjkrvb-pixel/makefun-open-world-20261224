// questDeliveries.js — the 5-parcel delivery chain + road-graph routing (Dijkstra).
// Pure logic, no DOM: the sim and the tests drive the exact same state machine.
import { ROAD_NODES, ROAD_EDGES, edgePoints, polylineLength, dist, landmarkById } from './worldLayout.js';

export const DELIVERIES = [
  { parcel: 'brass lamp oil', from: 'market', to: 'lighthouse', npc: 'Mira', reward: 30, line: 'Mira: "The lamp thanks you, courier. Mind the gulls."' },
  { parcel: 'sack of millstones', from: 'lighthouse', to: 'windmill', npc: 'Bram', reward: 40, line: 'Bram: "Heavy! The sails will sing tonight."' },
  { parcel: 'waterproof ledger', from: 'windmill', to: 'waterfall', npc: 'Sella', reward: 45, line: 'Sella: "Dry pages at Veilfall — a small miracle."' },
  { parcel: 'quarry survey kit', from: 'waterfall', to: 'keep', npc: 'Odo', reward: 55, line: 'Odo: "Now we will know which stones still dream."' },
  { parcel: 'sky lanterns', from: 'keep', to: 'shrine', npc: 'Yuna', reward: 80, line: 'Yuna: "Light them at dusk. The whole valley will see."' },
];

export function createQuest() {
  return { stage: 0, carrying: false, done: 0, coins: 0, finished: false };
}
// Where the player must go next: pickup gate or delivery NPC.
export function questTarget(quest) {
  if (quest.finished) return null;
  const d = DELIVERIES[quest.stage];
  const place = landmarkById(quest.carrying ? d.to : d.from);
  return { x: place.x, y: place.y + 70, place, delivery: d, kind: quest.carrying ? 'deliver' : 'pickup' };
}
export function questLabel(quest) {
  if (quest.finished) return 'All 5 parcels delivered — Embervale thanks you!';
  const d = DELIVERIES[quest.stage];
  return quest.carrying
    ? `Deliver the ${d.parcel} to ${d.npc} at ${landmarkById(d.to).name}`
    : `Pick up the ${d.parcel} at ${landmarkById(d.from).name}`;
}
// Interact (E) near the target. Returns an event string or null.
export function questInteract(quest, px, py, radius = 110) {
  const target = questTarget(quest);
  if (!target || dist(px, py, target.x, target.y) > radius) return null;
  const d = DELIVERIES[quest.stage];
  if (!quest.carrying) { quest.carrying = true; return `Picked up: ${d.parcel} → ${d.npc} at ${landmarkById(d.to).name}`; }
  quest.carrying = false; quest.done += 1; quest.coins += d.reward; quest.stage += 1;
  if (quest.stage >= DELIVERIES.length) quest.finished = true;
  return d.line;
}

// --- Road routing: Dijkstra over ROAD_NODES, polyline out for the dotted route line. ---
const ADJ = new Map();
for (const edge of ROAD_EDGES) {
  const [a, b] = edge; const w = polylineLength(edgePoints(edge));
  if (!ADJ.has(a)) ADJ.set(a, []);
  if (!ADJ.has(b)) ADJ.set(b, []);
  ADJ.get(a).push({ to: b, w, edge });
  ADJ.get(b).push({ to: a, w, edge });
}
export function nearestNode(x, y) {
  let best = null, bestD = Infinity;
  for (const [name, [nx, ny]] of Object.entries(ROAD_NODES)) {
    const d = dist(x, y, nx, ny);
    if (d < bestD) { bestD = d; best = name; }
  }
  return best;
}
export function roadRoute(fromName, toName) {
  if (fromName === toName) return { nodes: [fromName], length: 0, points: [ROAD_NODES[fromName]] };
  const distMap = new Map([[fromName, 0]]), prev = new Map(), seen = new Set();
  while (true) {
    let cur = null, curD = Infinity;
    for (const [name, d] of distMap) if (!seen.has(name) && d < curD) { cur = name; curD = d; }
    if (cur === null) break;
    if (cur === toName) break;
    seen.add(cur);
    for (const { to, w, edge } of ADJ.get(cur) || []) {
      const nd = curD + w;
      if (nd < (distMap.get(to) ?? Infinity)) { distMap.set(to, nd); prev.set(to, { from: cur, edge }); }
    }
  }
  if (!distMap.has(toName)) return null;
  const nodes = [toName]; const edges = [];
  let cur = toName;
  while (cur !== fromName) { const p = prev.get(cur); edges.unshift(p); nodes.unshift(p.from); cur = p.from; }
  const points = [];
  for (const { from, edge } of edges) {
    let pts = edgePoints(edge);
    if (edge[0] !== from) pts = [...pts].reverse();
    for (const p of pts) if (!points.length || points[points.length - 1] !== p) points.push(p);
  }
  return { nodes, length: distMap.get(toName), points };
}
// Full dotted route from a free position to a free target, via the road network.
export function routeTo(px, py, tx, ty) {
  const a = nearestNode(px, py), b = nearestNode(tx, ty);
  const road = roadRoute(a, b);
  if (!road) return { points: [[px, py], [tx, ty]], length: dist(px, py, tx, ty), roadLength: 0 };
  const points = [[px, py], ...road.points, [tx, ty]];
  return { points, length: polylineLength(points), roadLength: road.length, nodes: road.nodes };
}
export const straightLength = (ax, ay, bx, by) => dist(ax, ay, bx, by);
