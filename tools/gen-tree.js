// One-off generator for the tree silhouette and the light slots.
// Run: node tools/gen-tree.js > tools/tree-data.json
// The output is pasted into index.html (path) and app.js (SLOTS), so the
// layout is fixed forever and lights never move between reloads.
'use strict';

function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CX = 150;
// Right-hand outline from the apex down; the left side mirrors it with its own jitter.
const RIGHT = [
  [0, 60],
  [64, 142], [34, 130],
  [94, 218], [52, 203],
  [122, 298], [70, 281],
  [144, 374], [70, 369], [20, 367],
];
const TRUNK = [[21, 367], [23, 414], [-23, 414], [-21, 367]];

function outline(rand) {
  const pts = [];
  RIGHT.forEach(([dx, y]) => pts.push([CX + dx, y]));
  TRUNK.forEach(([dx, y]) => pts.push([CX + dx, y]));
  for (let i = RIGHT.length - 1; i >= 1; i--) pts.push([CX - RIGHT[i][0], RIGHT[i][1]]);
  // Hand-drawn wobble: nudge each corner a little, then densify with small perpendicular jitter.
  const nudged = pts.map(([x, y], i) => i === 0 ? [x, y] : [x + (rand() - 0.5) * 3, y + (rand() - 0.5) * 3]);
  const dense = [];
  for (let i = 0; i < nudged.length; i++) {
    const a = nudged[i], b = nudged[(i + 1) % nudged.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.round(len / 9));
    const nx = -(b[1] - a[1]) / len, ny = (b[0] - a[0]) / len;
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const j = k === 0 ? 0 : (rand() - 0.5) * 2.4;
      dense.push([a[0] + (b[0] - a[0]) * t + nx * j, a[1] + (b[1] - a[1]) * t + ny * j]);
    }
  }
  return { corners: nudged, dense };
}

function toPath(poly) {
  // Smooth through midpoints so the jitter reads as a pen line, not a zigzag.
  const f = (v) => Math.round(v * 10) / 10;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = `M${f(mid(poly[poly.length - 1], poly[0])[0])} ${f(mid(poly[poly.length - 1], poly[0])[1])}`;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], m = mid(p, poly[(i + 1) % poly.length]);
    d += `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`;
  }
  return d + 'Z';
}

function inside(poly, x, y) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function edgeDist(poly, x, y) {
  let m = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j], [bx, by] = poly[i];
    const dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    m = Math.min(m, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return m;
}

function slots(poly, scale, seed) {
  const rand = mulberry32(seed);
  const pts = [];
  for (let a = 0; a < 60000; a++) {
    const x = 6 + rand() * 288, y = 66 + rand() * 300;
    if (y > 362 || !inside(poly, x, y) || edgeDist(poly, x, y) < 7) continue;
    const t = (y - 66) / 296; // 0 top, 1 bottom
    const d = scale * (1.18 - 0.36 * t); // tighter spacing towards the bottom
    if (pts.some(([px, py]) => Math.hypot(px - x, py - y) < d)) continue;
    pts.push([x, y]);
  }
  return pts;
}

const rand = mulberry32(191226);
const { dense } = outline(rand);
let lo = 8, hi = 30, best = null;
for (let i = 0; i < 30; i++) {
  const s = (lo + hi) / 2;
  const p = slots(dense, s, 1912);
  if (p.length > 166) lo = s; else if (p.length < 158) hi = s; else { best = p; break; }
  best = p;
}
// Seeded order: each new point takes the first free slot in this order.
const r2 = mulberry32(2612);
for (let i = best.length - 1; i > 0; i--) {
  const j = Math.floor(r2() * (i + 1));
  [best[i], best[j]] = [best[j], best[i]];
}
const out = {
  path: toPath(dense),
  slots: best.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]),
};
process.stdout.write(JSON.stringify(out));
