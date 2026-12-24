// logic.test.mjs — node --test: pure game logic (no DOM).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LANDMARKS, buildScatter, terrainFactor, isOnRoad, isWater, biomeAt } from '../game/src/worldLayout.js';
import { DELIVERIES, createQuest, questTarget, questInteract, roadRoute, routeTo, nearestNode } from '../game/src/questDeliveries.js';
import { createPlayer, stepPlayer, WALK_SPEED, SPRINT_SPEED } from '../game/src/playerController.js';
import { scooterTopSpeed, SCOOTER_ROAD_SPEED, createScooter, stepScooter } from '../game/src/vehicleSystem.js';
import { createJournal, checkDiscovery, collectShards } from '../game/src/discoveryJournal.js';
import { dayPhase, rainAmount, lampGlow, DAY_LENGTH } from '../game/src/dayCycleWeather.js';

test('six unique named landmarks', () => {
  assert.equal(LANDMARKS.length, 6);
  assert.equal(new Set(LANDMARKS.map((l) => l.id)).size, 6);
  for (const lm of LANDMARKS) assert.ok(lm.name.length > 3 && lm.blurb.length > 10);
});

test('five deliveries chain landmark to landmark', () => {
  assert.equal(DELIVERIES.length, 5);
  for (let i = 1; i < DELIVERIES.length; i++) assert.equal(DELIVERIES[i].from, DELIVERIES[i - 1].to);
  assert.equal(DELIVERIES.reduce((s, d) => s + d.reward, 0), 250);
});

test('quest state machine completes all five deliveries', () => {
  const q = createQuest();
  for (let i = 0; i < 5; i++) {
    let t = questTarget(q);
    assert.equal(t.kind, 'pickup');
    assert.ok(questInteract(q, t.x, t.y));
    t = questTarget(q);
    assert.equal(t.kind, 'deliver');
    assert.ok(questInteract(q, t.x, t.y));
  }
  assert.equal(q.finished, true);
  assert.equal(q.done, 5);
  assert.equal(q.coins, 250);
  assert.equal(questTarget(q), null);
});

test('quest interact refuses from far away', () => {
  const q = createQuest();
  assert.equal(questInteract(q, 100, 100), null);
  assert.equal(q.carrying, false);
});

test('road route exists between every delivery pair and beats no route', () => {
  for (const d of DELIVERIES) {
    const route = roadRoute(d.from, d.to);
    assert.ok(route, `${d.from} -> ${d.to}`);
    assert.ok(route.length > 400);
    assert.equal(route.nodes[0], d.from);
    assert.equal(route.nodes[route.nodes.length - 1], d.to);
  }
});

test('dotted route to a free position starts and ends at the endpoints', () => {
  const r = routeTo(1520, 2560, 712, 2452);
  assert.deepEqual(r.points[0], [1520, 2560]);
  assert.deepEqual(r.points[r.points.length - 1], [712, 2452]);
  assert.ok(r.length >= r.roadLength);
});

test('nearest road node for the market is the market', () => {
  assert.equal(nearestNode(1530, 2490), 'market');
  assert.equal(nearestNode(3130, 1945), 'bridgeWest');
});

test('scooter is much faster on roads than off-road (route choice matters)', () => {
  assert.equal(scooterTopSpeed(1520, 2480), SCOOTER_ROAD_SPEED);
  const off = scooterTopSpeed(2400, 1500);
  assert.ok(off < SCOOTER_ROAD_SPEED * 0.55, `off-road ${off}`);
  const snow = scooterTopSpeed(2320, 700);
  assert.ok(snow < off);
});

test('scooter accelerates, steers and stays out of water', () => {
  const s = createScooter(1520, 2480);
  s.angle = -Math.PI / 2; // north along the town road
  for (let i = 0; i < 90; i++) stepScooter(s, { dx: 0, dy: -1 }, 1 / 60);
  assert.ok(s.speed > 380, `speed ${s.speed}`);
  assert.ok(s.y < 2050, `y ${s.y}`);
  const w = createScooter(560, 2560);
  for (let i = 0; i < 300; i++) stepScooter(w, { dx: -1, dy: 0 }, 1 / 60);
  assert.equal(isWater(w.x, w.y), false);
});

test('player sprint drains stamina, rest restores it, sprint is faster', () => {
  assert.ok(SPRINT_SPEED > WALK_SPEED);
  const p = createPlayer(1520, 2480);
  for (let i = 0; i < 120; i++) stepPlayer(p, { dx: 1, dy: 0, sprint: true }, 1 / 60);
  assert.ok(p.stamina < 60, `stamina ${p.stamina}`);
  const drained = p.stamina;
  for (let i = 0; i < 180; i++) stepPlayer(p, { dx: 0, dy: 0, sprint: false }, 1 / 60);
  assert.ok(p.stamina > drained);
  assert.ok(p.distance > 300);
});

test('player cannot walk into the sea', () => {
  const p = createPlayer(560, 2560);
  for (let i = 0; i < 600; i++) stepPlayer(p, { dx: -1, dy: 0, sprint: true }, 1 / 60);
  assert.equal(isWater(p.x, p.y), false);
});

test('terrain factors: road 1, snow and quarry slow', () => {
  assert.equal(terrainFactor(1520, 2480), 1);
  assert.ok(isOnRoad(3140, 1940)); // stone bridge deck
  assert.ok(terrainFactor(2320, 700) < 0.6);
  assert.ok(terrainFactor(4520, 1960) < 0.7);
  assert.equal(biomeAt(2320, 700), 'snow ridge');
  assert.equal(biomeAt(1520, 2480), 'harbour town');
});

test('discovery fires once per landmark within radius', () => {
  const j = createJournal();
  const first = checkDiscovery(j, 1520, 2560);
  assert.deepEqual(first.map((l) => l.id), ['market']);
  assert.equal(checkDiscovery(j, 1520, 2560).length, 0);
  assert.equal(j.found.size, 1);
  assert.equal(j.toasts.length, 1);
});

test('ember shards collect once and count to twenty in the world', () => {
  const scatter = buildScatter(14);
  assert.equal(scatter.shards.length, 20);
  const j = createJournal();
  const s = scatter.shards[0];
  assert.equal(collectShards(j, scatter.shards, s.x, s.y), 1);
  assert.equal(collectShards(j, scatter.shards, s.x, s.y), 0);
  assert.equal(j.shards, 1);
});

test('day cycle phases and lamp glow are bounded and cyclic', () => {
  for (let t = 0; t < DAY_LENGTH; t += 7) {
    const ph = dayPhase(t);
    assert.ok(ph.darkness >= 0 && ph.darkness <= 0.55);
    assert.ok(lampGlow(ph) >= 0 && lampGlow(ph) <= 1);
  }
  assert.equal(dayPhase(10).name, dayPhase(10 + DAY_LENGTH).name);
  assert.ok(dayPhase(DAY_LENGTH * 0.86).darkness > dayPhase(DAY_LENGTH * 0.38).darkness);
});

test('rain is a bounded passing shower', () => {
  let sawRain = false, sawDry = false;
  for (let t = 0; t < 400; t += 2) {
    const r = rainAmount(t, 14);
    assert.ok(r >= 0 && r <= 1);
    if (r > 0.5) sawRain = true;
    if (r === 0) sawDry = true;
  }
  assert.ok(sawRain && sawDry);
});
