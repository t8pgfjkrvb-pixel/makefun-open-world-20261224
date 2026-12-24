// worldLayout.js — the whole valley as data: biomes, road graph, landmarks, scatter.
// Pure data + pure helpers (no DOM), so node tests and the route sim import it directly.

export const WORLD = { w: 5200, h: 3400, name: 'Embervale' };

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

// Six named landmarks. `icon` is drawn on both maps; `hue` tints the discovery toast.
export const LANDMARKS = [
  { id: 'market', name: 'Market Square', short: 'Market', x: 1520, y: 2480, icon: '⌂', hue: '#ffb454', blurb: 'Embervale harbour town — postbox, stalls and the courier scooter.' },
  { id: 'lighthouse', name: 'Gullwing Lighthouse', short: 'Lighthouse', x: 640, y: 2380, icon: '▲', hue: '#ff7a66', blurb: 'Its lamp sweeps the harbour mouth every dusk.' },
  { id: 'windmill', name: 'Harvest Windmill', short: 'Windmill', x: 2680, y: 1780, icon: '✳', hue: '#ffd166', blurb: 'Four sails grind the wheat fields below.' },
  { id: 'waterfall', name: 'Veilfall', short: 'Waterfall', x: 3560, y: 820, icon: '≈', hue: '#6fd3e7', blurb: 'The river leaps off the ridge in a white veil.' },
  { id: 'keep', name: 'Ruined Keep', short: 'Keep', x: 4380, y: 1880, icon: '♜', hue: '#c9a7eb', blurb: 'A broken tower above the amber quarry.' },
  { id: 'shrine', name: 'Sky Shrine', short: 'Shrine', x: 2320, y: 1080, icon: '✦', hue: '#a8e6ff', blurb: 'Prayer flags on the snowy ridge spur.' },
];
export const landmarkById = (id) => LANDMARKS.find((l) => l.id === id);

// Road graph nodes (junctions + landmark gates). Edges are drawn as polylines via `via` points.
export const ROAD_NODES = {
  market: [1520, 2480], harbour: [980, 2560], lighthouse: [700, 2420],
  townNorth: [1560, 2140], forestGate: [1180, 1780], pineCross: [1620, 1500],
  shrineFoot: [2050, 1330], shrine: [2320, 1120], windmill: [2680, 1820],
  wheatCross: [2380, 2080], bridgeWest: [2980, 1960], bridgeEast: [3300, 1920],
  fallsFoot: [3440, 1180], waterfall: [3560, 880], lakeNorth: [3720, 2380],
  lakeTown: [3980, 2720], quarryGate: [4080, 2140], keep: [4380, 1920],
  ridgePass: [2920, 1080], eastFields: [3520, 1620],
};
export const ROAD_EDGES = [
  ['market', 'harbour', [[1260, 2540]]], ['harbour', 'lighthouse', [[830, 2500]]],
  ['market', 'townNorth', [[1540, 2310]]], ['townNorth', 'forestGate', [[1360, 1960]]],
  ['forestGate', 'pineCross', [[1400, 1640]]], ['pineCross', 'shrineFoot', [[1840, 1420]]],
  ['shrineFoot', 'shrine', [[2190, 1210]]], ['pineCross', 'windmill', [[2160, 1620], [2440, 1720]]],
  ['townNorth', 'wheatCross', [[1960, 2120]]], ['wheatCross', 'windmill', [[2540, 1960]]],
  ['wheatCross', 'bridgeWest', [[2680, 2020]]], ['bridgeWest', 'bridgeEast', [[3140, 1940]]],
  ['bridgeEast', 'eastFields', [[3420, 1780]]], ['eastFields', 'fallsFoot', [[3480, 1400]]],
  ['fallsFoot', 'waterfall', [[3500, 1020]]], ['shrine', 'ridgePass', [[2640, 1060]]],
  ['ridgePass', 'waterfall', [[3240, 940]]], ['bridgeEast', 'lakeNorth', [[3520, 2160]]],
  ['lakeNorth', 'lakeTown', [[3860, 2560]]], ['lakeNorth', 'quarryGate', [[3900, 2260]]],
  ['quarryGate', 'keep', [[4240, 2020]]], ['eastFields', 'quarryGate', [[3820, 1880]]],
  ['windmill', 'bridgeWest', [[2840, 1880]]],
];
export function edgePoints(edge) {
  const [a, b, via] = edge;
  return [ROAD_NODES[a], ...via, ROAD_NODES[b]];
}
export function polylineLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += dist(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
  return total;
}
export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return dist(px, py, ax + t * dx, ay + t * dy);
}
const ROAD_SEGMENTS = ROAD_EDGES.flatMap((e) => {
  const pts = edgePoints(e); const segs = [];
  for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1], pts[i]]);
  return segs;
});
export function distanceToRoad(x, y) {
  let best = Infinity;
  for (const [[ax, ay], [bx, by]] of ROAD_SEGMENTS) best = Math.min(best, distanceToSegment(x, y, ax, ay, bx, by));
  return best;
}
export const isOnRoad = (x, y, width = 46) => distanceToRoad(x, y) <= width;

// River: a polyline from Veilfall down past the bridge to the lake, then to the sea.
export const RIVER = [[3560, 760], [3480, 1120], [3360, 1500], [3160, 1940], [3380, 2320], [3820, 2620], [4300, 2920], [4780, 3160]];
export const LAKE = { x: 4080, y: 2820, rx: 430, ry: 250 };
export function distanceToRiver(x, y) {
  let best = Infinity;
  for (let i = 1; i < RIVER.length; i++) best = Math.min(best, distanceToSegment(x, y, RIVER[i - 1][0], RIVER[i - 1][1], RIVER[i][0], RIVER[i][1]));
  return best;
}
export function isWater(x, y) {
  if (x < 430 - Math.max(0, (3000 - y)) * 0.06) return true; // western sea
  if (y > 3140) return true; // southern sea
  const lakeD = ((x - LAKE.x) / LAKE.rx) ** 2 + ((y - LAKE.y) / LAKE.ry) ** 2;
  if (lakeD < 1) return true;
  if (distanceToRiver(x, y) < 52 && !isOnRoad(x, y, 60)) return true; // bridge crosses dry
  return false;
}
// Terrain speed factor for feet/wheels: roads fast, snow/quarry/forest slow.
export function terrainFactor(x, y) {
  if (isOnRoad(x, y)) return 1;
  if (y < 980) return 0.55;                       // snowy ridge
  if (x > 4050 && y > 1500 && y < 2400) return 0.62; // quarry gravel
  if (x < 1750 && y > 1250 && y < 2150) return 0.7;  // pine forest floor
  if (x > 1900 && x < 3000 && y > 1850 && y < 2400) return 0.82; // wheat stubble
  return 0.88;
}
export function biomeAt(x, y) {
  if (isWater(x, y)) return 'water';
  if (y < 980) return 'snow ridge';
  if (x > 4050 && y > 1500 && y < 2400) return 'amber quarry';
  if (x < 1750 && y > 1250 && y < 2150) return 'pine forest';
  if (x > 1900 && x < 3000 && y > 1850 && y < 2400) return 'wheat fields';
  if (x > 1100 && x < 2000 && y > 2250) return 'harbour town';
  return 'ember meadows';
}

// Deterministic scatter: trees, rocks, flowers, houses, lamps, shards.
export function buildScatter(seed = 14) {
  const rnd = mulberry32(seed * 7919 + 13);
  const trees = [], rocks = [], flowers = [], tufts = [];
  for (let i = 0; i < 900; i++) {
    const x = 120 + rnd() * (WORLD.w - 240), y = 120 + rnd() * (WORLD.h - 300);
    const forest = x < 1800 && y > 1200 && y < 2200;
    const ridge = y < 1050;
    if (isWater(x, y) || isOnRoad(x, y, 70)) continue;
    if (LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 150)) continue;
    if (forest || rnd() < 0.34) trees.push({ x, y, s: 0.75 + rnd() * 0.8, pine: forest || ridge || rnd() < 0.5, hue: rnd() });
    else if (rnd() < 0.3) rocks.push({ x, y, s: 0.6 + rnd() * 1.1, rot: rnd() * 6.28 });
    else if (rnd() < 0.55) flowers.push({ x, y, c: ['#ffd166', '#ff8fab', '#c9a7eb', '#ffffff'][Math.floor(rnd() * 4)] });
    else tufts.push({ x, y, s: 0.7 + rnd() * 0.7 });
  }
  // Town houses around Market Square in loose streets.
  const houses = [];
  const houseSpots = [
    [1280, 2320], [1420, 2300], [1660, 2310], [1800, 2340], [1240, 2520], [1330, 2660],
    [1490, 2680], [1660, 2660], [1810, 2580], [1200, 2400], [1900, 2440], [1560, 2240],
    [3920, 2620], [4060, 2560], [3860, 2760], [2620, 1980], [2780, 2020],
  ];
  for (const [x, y] of houseSpots) houses.push({ x, y, w: 86 + rnd() * 40, h: 64 + rnd() * 26, roof: ['#b5523c', '#8c5a3b', '#5d7a8c', '#a03d2d'][Math.floor(rnd() * 4)], wall: ['#f3e2c2', '#e8d3ae', '#dfe6da', '#f0d8c8'][Math.floor(rnd() * 4)] });
  const lamps = [];
  for (const [x, y] of [[1400, 2420], [1640, 2420], [1520, 2600], [1320, 2580], [1740, 2540], [980, 2500], [700, 2360], [2680, 1900], [3140, 1880], [3980, 2660]]) lamps.push({ x, y });
  // 20 ember shards: along roads and at scenic detours.
  const shardSpots = [[1050, 2520], [1560, 2180], [1330, 1830], [1700, 1460], [2140, 1270], [2480, 1560], [2820, 1900], [3140, 1860], [3460, 1320], [3680, 700], [3000, 1010], [3560, 1760], [3960, 2220], [4240, 2050], [4520, 1720], [4020, 2920], [2260, 2160], [760, 2240], [1900, 2720], [4700, 2480]];
  const shards = shardSpots.map(([x, y], i) => ({ id: i, x, y, taken: false }));
  return { trees, rocks, flowers, tufts, houses, lamps, shards };
}
export const SPAWN = { x: 1520, y: 2560 };
export const SCOOTER_HOME = { x: 1610, y: 2575 };
