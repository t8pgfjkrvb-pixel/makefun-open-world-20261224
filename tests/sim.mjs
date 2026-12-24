// sim.mjs — 200-seed route simulation over the REAL road graph, quest chain and speed models.
// Each seed: an agent rides (or, in the baseline, walks) all 5 deliveries, choosing per leg
// between the road route and an off-road shortcut, with seeded speed jitter, shard detours
// and rain slowdown. Prints the measured numbers quoted in the README/title.
import { LANDMARKS, landmarkById, mulberry32, dist, terrainFactor } from '../game/src/worldLayout.js';
import { DELIVERIES, roadRoute, straightLength } from '../game/src/questDeliveries.js';
import { scooterTopSpeed, SCOOTER_ROAD_SPEED } from '../game/src/vehicleSystem.js';
import { WALK_SPEED, SPRINT_SPEED } from '../game/src/playerController.js';
import { DISCOVERY_RADIUS } from '../game/src/discoveryJournal.js';

const SEEDS = 200;
const PX_TO_KM = 0.9 / 1000;

// Sample a straight shortcut: harmonic-mean speed over terrain, water detour penalty.
function shortcutSpeed(ax, ay, bx, by, mode) {
  const steps = Math.max(8, Math.floor(dist(ax, ay, bx, by) / 90));
  let timePerPx = 0;
  for (let i = 0; i <= steps; i++) {
    const x = ax + (bx - ax) * i / steps, y = ay + (by - ay) * i / steps;
    const v = mode === 'ride' ? scooterTopSpeed(x, y) : 238 * terrainFactor(x, y); // sustainable walk+sprint-burst pace
    timePerPx += 1 / Math.max(40, v);
  }
  return (steps + 1) / timePerPx;
}
function runAgent(seed, mode) {
  const rnd = mulberry32(seed * 104729 + (mode === 'ride' ? 17 : 29));
  const pace = 0.9 + rnd() * 0.16;                    // rider skill jitter
  const rainSlow = rnd() < 0.3 ? 0.92 : 1;            // 30% of runs catch a shower
  let time = 0, distance = 0, roadLegs = 0, detours = 0;
  const discovered = new Set();
  const visit = (x, y) => {
    for (const lm of LANDMARKS) if (dist(x, y, lm.x, lm.y) <= DISCOVERY_RADIUS) discovered.add(lm.id);
  };
  let cx = landmarkById('market').x, cy = landmarkById('market').y + 70;
  visit(cx, cy);
  for (const d of DELIVERIES) {
    const from = landmarkById(d.from), to = landmarkById(d.to);
    const tx = to.x, ty = to.y + 70;
    const road = roadRoute(d.from, d.to);
    const straight = straightLength(cx, cy, tx, ty);
    // Agent picks the road unless the shortcut looks much shorter (seeded judgement).
    const chooseRoad = rnd() < (road.length < straight * 1.45 ? 0.78 : 0.42);
    let legDistance, legTime;
    if (chooseRoad) {
      roadLegs++;
      legDistance = road.length + 90;
      const cruise = mode === 'ride' ? SCOOTER_ROAD_SPEED * 0.92 : 238;
      legTime = legDistance / (cruise * pace * rainSlow);
      for (const [x, y] of road.points) visit(x, y);
    } else {
      legDistance = straight * 1.08; // weaving around trees/rocks/shore
      legTime = legDistance / (shortcutSpeed(cx, cy, tx, ty, mode) * pace * rainSlow);
      for (let i = 0; i <= 10; i++) visit(cx + (tx - cx) * i / 10, cy + (ty - cy) * i / 10);
    }
    // Occasional ember-shard detour.
    if (rnd() < 0.45) { detours++; legDistance += 260; legTime += 260 / (mode === 'ride' ? 380 : 240) + 3; }
    time += legTime + 3; // pick up + deliver handling
    distance += legDistance;
    cx = tx; cy = ty; visit(cx, cy);
  }
  return { time, distance, roadLegs, detours, discovered: discovered.size, finished: time < 900 };
}

const ride = [], foot = [];
for (let seed = 1; seed <= SEEDS; seed++) { ride.push(runAgent(seed, 'ride')); foot.push(runAgent(seed, 'foot')); }
const avg = (arr, f) => arr.reduce((s, r) => s + f(r), 0) / arr.length;
const completion = ride.filter((r) => r.finished).length / SEEDS * 100;
const rideTime = avg(ride, (r) => r.time), footTime = avg(foot, (r) => r.time);
const saving = (1 - rideTime / footTime) * 100;
const result = {
  seeds: SEEDS,
  completionPct: Math.round(completion),
  avgRideSeconds: Math.round(rideTime),
  avgFootSeconds: Math.round(footTime),
  vehicleSavingPct: Math.round(saving),
  avgDistanceKm: Number((avg(ride, (r) => r.distance) * PX_TO_KM).toFixed(1)),
  avgRoadLegs: Number(avg(ride, (r) => r.roadLegs).toFixed(1)),
  avgDetours: Number(avg(ride, (r) => r.detours).toFixed(1)),
  avgDiscoveries: Number(avg(ride, (r) => r.discovered).toFixed(1)),
};
console.log('Embervale 200-seed route sim (real road graph + quest chain + speed models)');
console.log(`  completion:        ${result.completionPct}% of seeds finish all 5 deliveries`);
console.log(`  avg ride time:     ${result.avgRideSeconds}s  (foot-only baseline ${result.avgFootSeconds}s)`);
console.log(`  vehicle saving:    ${result.vehicleSavingPct}% faster than walking`);
console.log(`  avg distance:      ${result.avgDistanceKm} km per full delivery day`);
console.log(`  road choice:       ${result.avgRoadLegs}/5 legs on roads, ${result.avgDetours} shard detours`);
console.log(`  discoveries:       ${result.avgDiscoveries}/6 landmarks found en route`);
console.log(JSON.stringify(result));
