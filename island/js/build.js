// Everything placed on the island: what fills which cell, placing, picking, and where people can roll.
import * as THREE from 'three';
import {scene, camera, march, U, V3, clamp, canvas, calm, pane} from './core.js';
import {ground, mow, rocks, gridAt, near as land, EAST, ZONES} from './island.js';
import {isSmooth, surface, crown} from './forms.js';
import {ready, matOf, okMat, badMat, popMat, pickMat} from './shapes.js';
import {walk} from './people.js';
import {point, HALF, WALL} from './homes.js';

const key = (x, y, z) => (x + 512) | (y + 16) << 10 | (z + 512) << 18;
const full = new Map(), live = new Map();                 // cell → item id; item id → {item, mesh}
const FLAT = ~(255 << 10), columns = new Map(), over = (k, d) => { const c = k & FLAT, n = (columns.get(c) || 0) + d; if (n) columns.set(c, n); else columns.delete(c); }; // how many cells are filled above each spot
export const find = id => live.get(id)?.item;
const cellsOf = (shape, it) => ready(shape).turns[it.r].map(([x, y, z]) => key(x + it.x, y + it.y, z + it.z));
function seat(mesh, shape, it) { const [w, , d] = ready(shape).size(it.r); mesh.position.set((it.x + w / 2) * U, it.y * U, (it.z + d / 2) * U); mesh.rotation.y = it.r * Math.PI / 2; mesh.updateMatrixWorld(); }
let mowSoon = 0; const trim = () => { clearTimeout(mowSoon); mowSoon = setTimeout(() => mow((x, y, z) => { const a = Math.floor(x / U), b = Math.floor(z / U), c = Math.floor((y + .1) / U); return full.has(key(a, c, b)) || full.has(key(a, c + 1, b)) || lanes.some(([p, q, r, s]) => x > p && z > q && x < r && z < s); }), 30); };
export const lanes = [], mowed = l => { lanes.splice(0, 99, ...l); trim(); }; // paths where the grass stays short: [x0, z0, x1, z1] in metres

export function add(shape, it, pop) {
  const mesh = new THREE.Mesh(ready(shape).geo, matOf(shape)); mesh.castShadow = mesh.receiveShadow = true; seat(mesh, shape, it); scene.add(mesh);
  live.set(it.id, {item: it, mesh, shape}); for (const k of cellsOf(shape, it)) { if (!full.has(k)) over(k, 1); full.set(k, it.id); } trim();
  if (pop && !calm) { const g = new THREE.Mesh(mesh.geometry, popMat); g.position.copy(mesh.position); g.rotation.copy(mesh.rotation); g.renderOrder = 80; scene.add(g); pops.push([g, 0]); }
}
export function drop(id) { const l = live.get(id); if (!l) return; for (const k of cellsOf(l.shape, l.item)) if (full.delete(k)) over(k, -1); scene.remove(l.mesh); live.delete(id); trim(); }
export function clear() { for (const id of [...live.keys()]) drop(id); }
const pops = [];
export function tick(dt) { for (const p of [...pops]) { p[1] += dt; popMat.uniforms.fade.value = Math.max(0, 1 - p[1] / .7) * 2.2; p[0].scale.setScalar(1 + p[1] * .06); if (p[1] > .7) { scene.remove(p[0]); pops.splice(pops.indexOf(p), 1); } } }

// where a piece lands when somebody else places it: on the ground, or on top of what is there; the nearest free spot if that one is taken
export function settle(shape, cx, cz, r, stack, avoid = () => false) {
  const [w, h, d] = ready(shape).size(r);
  const tryAt = (x, z) => {
    const it = {x: Math.round(x - w / 2), y: 0, z: Math.round(z - d / 2), r}; it.y = lowest(it, w, d);
    if (stack) for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let y = 199; y >= it.y; y--) if (full.has(key(it.x + i, y, it.z + k))) { it.y = y + 1; break; }
    return why(shape, it) || avoid(it.x - 1, it.z - 1, it.x + w + 1, it.z + d + 1) ? null : it;
  };
  for (let q = 0; q <= 14; q++) for (let a = 0; a < Math.max(1, q * 6); a++) { const t = a / (q * 6 || 1) * Math.PI * 2, it = tryAt(cx + Math.cos(t) * q, cz + Math.sin(t) * q); if (it) return it; }
  return null;
}
// where a home fits: nearly level, dry, clear of rocks and other pieces, with an open way to the door. ring: how far from (cx, cz) it would like to be
const GX = 460, seenGround = new Float32Array(GX * 290).fill(NaN); // heights at the corners of cells, worked out once
const high = (a, b) => { const i = a + 110 + GX * (b + 130), v = seenGround[i]; return v === v ? v : seenGround[i] = ground(a * U, b * U); };
function levelAt(x, z, r, mine = new Set(), slope = 1.1) { // could a home stand right here? mine: pieces that will make way. slope: how uneven the ground may be, in metres. The foundation makes up for it
  { const b = [(x - HALF) * U, (z - HALF) * U, (x + HALF) * U, (z + HALF) * U]; if (keep.off(...b) || keep.calm(...b) || keep.way(...b) || keep.road(b, slope > 2 ? 0 : .5)) return null; } const filled = (a, b, c) => { const id = full.get(key(a, b, c)); return id && !mine.has(id); };
    let lo = 99, hi = -99; for (const s of [HALF, 1]) for (let i = -HALF; i <= HALF; i += s) for (let k = -HALF; k <= HALF; k += s) { const h = high(x + i, z + k); if (h < lo) lo = h; if (h > hi) hi = h; if (lo < .75 || hi - lo > slope) return null; }
    if (lo < .75 || hi - lo > slope) return null; const low = Math.floor(lo / U + .02), y = Math.max(low, Math.ceil((hi - .05) / U) - 1), top = (y + 1) * U; if (y - low > Math.ceil(slope / U) - 2) return null; let steep = false;
    for (let q = HALF; q <= HALF + 7; q++) for (let w = -2; w <= 2; w++) { const [a, b] = point({x, z, r}, w, q), h = high(a, b); if (h > top + .1 || h < top - 1.06) return null; if (h < top - .55) steep = true; }
    if (rocks.some(([a, b, R]) => { const p = point({x, z, r}, 0, HALF + 4), m = HALF * U + .5 + R; return Math.abs(a - x * U) < m && Math.abs(b - z * U) < m || Math.hypot(a - p[0] * U, b - p[1] * U) < 1.8 + R; })) return null;
    for (let i = -HALF - 2; i < HALF + 2; i++) for (let k = -HALF - 2; k < HALF + 2; k++) for (let j = low - 1; j < y + WALL + 14; j++) if (filled(x + i, j, z + k)) return null;
    for (let q = HALF; q <= HALF + 8; q++) for (let w = -4; w <= 4; w++) { const [a, b] = point({x, z, r}, w, q); for (let j = low - 1; j < y + 10; j++) if (filled(a, j, b)) return null; }
    return {x, y, z, r, half: HALF, base: y - low, steep};
}
export const siteAt = (x, z, r, mine) => levelAt(x, z, r, mine, 2.2);
export function homeSite(cx, cz, ring, face, ok = () => true, mine = new Set()) { // mine: pieces that will make way
  const level = (x, z, r) => levelAt(x, z, r, mine);
  const all = [], m = HALF * U + 1, far = z => Object.values(ZONES).every(([a, b, c, d]) => z[0] + m < a || z[0] - m > c || z[1] + m < b || z[1] - m > d); // the street, fields and woods stay clear
  for (let x = -72; x <= 324; x += 2) for (let z = -92; z <= 140; z += 2) if ((Math.hypot(x, z) < 76 || Math.hypot(x * U - EAST.x, z * U - EAST.z) < 54) && far([x * U, z * U])) all.push([Math.abs(Math.hypot(x - cx, z - cz) - ring), x, z]);
  all.sort((a, b) => a[0] - b[0]);
  // homes on the new land face its main street
  for (const [, x, z] of all) { if (!ok(x, z)) continue; const [fx, fz] = x > 90 ? [204, 22] : face, dx = fx - x, dz = fz - z, turns = [0, 1, 2, 3].sort((a, b) => Math.sin(b * Math.PI / 2) * dx + Math.cos(b * Math.PI / 2) * dz - Math.sin(a * Math.PI / 2) * dx - Math.cos(a * Math.PI / 2) * dz); for (const r of turns.slice(0, 2)) { const h = level(x, z, r); if (h) return h; } }
  return null;
}
export function veil(h) { for (const {item: i, mesh, shape} of live.values()) { const [w, , d] = ready(shape).size(i.r); mesh.visible = !(h && i.y >= h.y + WALL && i.x < h.x + h.half && i.x + w > h.x - h.half && i.z < h.z + h.half && i.z + d > h.z - h.half); } } // lift the roof off while the player is inside
export function sight(from, to) { // how much of the way from a person to the camera is clear, 0 to 1
  const d = to.clone().sub(from), far = d.length(); d.divideScalar(far); const hit = march(from.clone().divideScalar(U), d, far / U, (a, b, c) => full.has(key(a, b, c))); return hit && hit.t * U < far ? Math.max(0, hit.t * U - .35) / far : 1;
}
export const lampAt = (x, z) => lowest({x, z}, 1, 1);
const lowest = (it, w, d) => { let m = 99; for (let i = 0; i <= w; i += Math.max(1, w >> 2)) for (let k = 0; k <= d; k += Math.max(1, d >> 2)) m = Math.min(m, ground((it.x + i) * U, (it.z + k) * U)); return Math.floor(m / U + .02); };

/* ---------- what is under the pointer ---------- */
const ray = new THREE.Raycaster(), v = new V3();
export const aim = (x, y) => { ray.setFromCamera(new THREE.Vector2(x / pane.w * 2 - 1, 1 - y / innerHeight * 2), camera); return ray.ray; };
export function look(x, y, leaves = false) {
  const r = aim(x, y), o = r.origin.clone().divideScalar(U); let id, land;
  const hit = march(o, r.direction, 260, (a, b, c, t) => { if (a > -510 && a < 510 && c > -510 && c < 510 && b > -12 && b < 230 && (id = full.get(key(a, b, c)))) return true; r.at(t * U, v); return v.y < Math.max(ground(v.x, v.z), -.05) && (land = true); });
  if (leaves) { // pointing at the leaves of a tree counts as pointing at the tree
    let near = hit ? hit.t * U : 1e9, tree = null; for (const [k, l] of live) if (l.shape.kind === 'tree') { const c = crown(l.shape.style, l.shape.dims), m = l.mesh.position, s = new V3(c.rx, c.ry, c.rx).multiplyScalar(U), q = r.origin.clone().sub(m).sub(new V3(0, c.y * U, 0)).divide(s), e = r.direction.clone().divide(s), a = e.dot(e), b = q.dot(e), z = b * b - a * (q.dot(q) - 1), t = z > 0 ? (-b - Math.sqrt(z)) / a : -1; if (t > 0 && t < near) { near = t; tree = k; } }
    if (tree) return {id: tree, cell: [0, 0, 0], n: [0, 1, 0], p: r.at(near, new V3())};
  }
  if (!hit) return null;
  if (!land) return {id, cell: hit.cell, n: hit.n, p: r.at(hit.t * U, new V3())};
  let a = Math.max(0, hit.t * U - 1), b = hit.t * U; for (let i = 0; i < 14; i++) { const m = (a + b) / 2; r.at(m, v); if (v.y < Math.max(ground(v.x, v.z), -.05)) b = m; else a = m; }
  return {p: r.at(b, new V3())};
}

/* ---------- the shape in your hand ---------- */
const hold = new THREE.Mesh(new THREE.BufferGeometry(), okMat); hold.renderOrder = 70; hold.visible = false; scene.add(hold);
export function spotFor(shape, r, hit) { // where a shape lands for this pointer hit
  const s = ready(shape), [w, h, d] = s.size(r), g = hit.p.clone().divideScalar(U), it = {x: Math.round(g.x - w / 2), y: 0, z: Math.round(g.z - d / 2), r};
  if (hit.id) {
    const [nx, ny, nz] = hit.n, c = hit.cell, on = live.get(hit.id).item;
    if (ny > 0) it.y = c[1] + 1; else if (ny < 0) it.y = c[1] - h; else it.y = Math.max(on.y, c[1] - (h >> 1));
    if (nx) it.x = nx > 0 ? c[0] + 1 : c[0] - w; if (nz) it.z = nz > 0 ? c[2] + 1 : c[2] - d;
  } else it.y = lowest(it, w, d);
  return it;
}
// neighbours pull the shape in your hand: edges and corners line up, sides close up, and the same shape stacks exactly
const isTree = s => s.kind === 'tree', apart = (a, w, b, n) => Math.max(b - a - w, a - b - n); // the gap between two stretches, negative when they overlap
export function snap(shape, it, hit, up = true) { // up: may climb on top of what is in the way
  if (isTree(shape)) return it; const [w, h, d] = ready(shape).size(it.r), most = Math.max(w, d), R = Math.min(3, most >> 1), on = hit?.id ? live.get(hit.id) : null, n = hit?.id ? hit.n : [0, 0, 0], xs = [], ys = [], zs = [];
  for (const l of live.values()) {
    const i = l.item; if (Math.abs(i.x - it.x) > 40 || Math.abs(i.z - it.z) > 40 || isTree(l.shape)) continue; const [W, H, D] = ready(l.shape).size(i.r), gx = apart(it.x, w, i.x, W), gz = apart(it.z, d, i.z, D), gy = apart(it.y, h, i.y, H);
    if (gx > R || gz > R || gy > 0) continue; const same = W === w && D === d, under = i.y + H === it.y, twin = same && under && l === on;
    const line = (list, a, s, b, S, other) => { // along one axis
      const reach = twin ? s : same ? Math.max(R, Math.min(4, s >> 1)) : R; for (const t of [b - a, b + S - a - s]) if (Math.abs(t) <= reach) list.push([twin ? -1 : Math.abs(t) + (l === on ? 0 : .5), t]);
      if (gy < 0 && other < 0) for (const t of [b - s - a, b + S - a]) if (Math.abs(t) <= (apart(a, s, b, S) < 0 ? Math.max(R, (s >> 1) + 1) : R)) list.push([Math.abs(t) - .25, t]);
    };
    if (!n[0]) line(xs, it.x, w, i.x, W, gz); if (!n[2]) line(zs, it.z, d, i.z, D, gx);
    if (!n[1] && gy < 0) for (const t of [i.y - it.y, i.y + H - it.y - h]) if (Math.abs(t) <= (l === on ? H === h ? h : R : hit?.id ? 0 : 1)) ys.push([Math.abs(t) + (l === on ? 0 : .5), t]);
  }
  const best = l => { l.sort((a, b) => a[0] - b[0]); return [...new Set([...l.map(q => q[1]).slice(0, 5), 0])]; }, X = best(xs), Y = best(ys), Z = best(zs), all = [];
  X.forEach((x, a) => Z.forEach((z, c) => Y.forEach((y, b) => all.push([a + c + b * .9, x, y, z])))); all.sort((a, b) => a[0] - b[0]);
  for (const [, x, y, z] of all) { const t = {...it, x: it.x + x, y: it.y + y, z: it.z + z}; if (!why(shape, t)) return t; }
  return up && climb(shape, it) || it;
}
function climb(shape, it) { // the first free height above, or null
  const c = cellsOf(shape, it), [, h] = ready(shape).size(it.r); if (isTree(shape)) return null;
  for (let u = 0; it.y + u + h <= 200; u++) { let id = 0; for (const k of c) if (id = full.get(k + (u << 10))) break; if (!id) { const t = {...it, y: it.y + u}; return why(shape, t) ? null : t; } if (isTree(live.get(id).shape)) return null; }
  return null;
}
export function nudge(shape, it, dx, dz, r = it.r, up = true) { // one little cube over, or a turn on the spot. It climbs what is in the way, and comes down when nothing holds it any more
  const [w, , d] = ready(shape).size(it.r), [W, , D] = ready(shape).size(r), t = {x: it.x + dx + (w - W >> 1), y: it.y, z: it.z + dz + (d - D >> 1), r}, land = lowest(t, W, D); if (it.y <= lowest(it, w, d) || t.y < land) t.y = land;
  if (cellsOf(shape, t).some(k => full.has(k))) return up && climb(shape, t) || t; if (t.y === land) return t;
  const c = cellsOf(shape, t), own = new Set(c), sides = [1, -1, 1 << 18, -(1 << 18), 1 << 10], held = u => c.some(k => full.has(k - (u + 1 << 10))); if (c.some(k => sides.some(s => !own.has(k + s) && full.has(k + s)))) return t;
  let u = 0; while (t.y - u > land && !held(u)) u++; t.y -= u; return t;
}
export const above = (shape, it) => climb(shape, it); // where the next one goes, on top of the one just placed
export const crest = (shape, it, out) => { const [w, h, d] = ready(shape).size(it.r); return out.set((it.x + w / 2) * U, (it.y + h) * U, (it.z + d / 2) * U); };
const box = new THREE.Box3(), pb = new THREE.Box3();
export const keep = {way: () => null, off: () => false, calm: () => false, town: () => false, road: () => false, lane: () => false}; // filled in by main.js: whether a piece of ground, in metres, is too close to monsters
export function why(shape, it) { // null when it fits, otherwise the reason it can't go here
  const [w, h, d] = ready(shape).size(it.r), cx = (it.x + w / 2) * U, cz = (it.z + d / 2) * U;
  if (!land(cx, cz) || Math.hypot(cx, cz) > 49 && cx < 38 || ground(cx, cz) < (shape.kind === 'tree' ? .35 : -2.2)) return shape.kind === 'tree' ? 'Trees need dry ground' : 'Too far out to sea';
  if (keep.calm(it.x * U, it.z * U, (it.x + w) * U, (it.z + d) * U)) return 'This quiet place belongs to everybody. Nobody builds here';
  { const w7 = keep.way(it.x * U, it.z * U, (it.x + w) * U, (it.z + d) * U); if (w7) return w7; }
  if (keep.town(it.x * U, it.z * U, (it.x + w) * U, (it.z + d) * U)) return 'The old ruin needs this ground. Build next to it';
  if (keep.off(it.x * U, it.z * U, (it.x + w) * U, (it.z + d) * U)) return 'Too close to the glitches. Nobody would be safe here';
  if (!shape.part && h > 1 && it.y * U < ground(cx, cz) + 3 && keep.lane([it.x * U, it.z * U, (it.x + w) * U, (it.z + d) * U])) return 'This is a road. Build beside it, or high enough to roll under';
  if (it.y + h > 200) return 'That is as high as you can build';
  if (cellsOf(shape, it).some(k => full.has(k))) return 'Something is in the way';
  // people in the way are fine: they end up riding on top (see people.js)
  return null;
}
export function show(shape, it, bad) {
  hold.visible = !!shape; gridAt.value.w = shape ? .5 : 0; if (!shape) return;
  hold.geometry = ready(shape).geo; hold.material = bad ? badMat : okMat; seat(hold, shape, it); hold.scale.setScalar(1.004);
  gridAt.value.x = hold.position.x; gridAt.value.y = hold.position.z; gridAt.value.z = 5 + ready(shape).size(0)[0] * U;
}
const glow = new THREE.Mesh(new THREE.BufferGeometry(), pickMat); glow.renderOrder = 71; glow.visible = false; scene.add(glow);
export function mark(id) { const l = live.get(id); glow.visible = !!l; if (l) { glow.geometry = l.mesh.geometry; glow.position.copy(l.mesh.position); glow.rotation.copy(l.mesh.rotation); glow.scale.setScalar(1.006); } }

/* ---------- where people can roll ---------- */
const STEP = .56, TALLP = 3.2, WIDE = .68;               // tallest step they climb, headroom, half width
function each(x, z, r, y0, y1, f) {
  for (let i = Math.floor((x - r) / U); i <= Math.floor((x + r) / U); i++) for (let k = Math.floor((z - r) / U); k <= Math.floor((z + r) / U); k++) {
    if (!columns.has(key(i, -16, k))) continue; // nothing was ever built here
    if (Math.hypot(clamp(x, i * U, i * U + U) - x, clamp(z, k * U, k * U + U) - z) >= r) continue;
    for (let j = Math.floor(y1 / U + .001); j >= Math.floor(y0 / U + .001); j--) { const id = full.get(key(i, j, k)); if (id && f((j + 1) * U, id, j)) return true; }
  }
  return false;
}
function rest(x, z, top, id, j) { // where a wheel really rests on this cell: smooth shapes are lower than the cells they fill
  const {shape: s, item: it, mesh: m} = live.get(id); if (!isSmooth(s.kind)) return top;
  const a = it.r * Math.PI / 2, c = Math.cos(a), n = Math.sin(a), dx = (x - m.position.x) / U, dz = (z - m.position.z) / U, y = surface(s.kind, s.dims, dx * c - dz * n, dx * n + dz * c, j - it.y); return y === null ? -99 : (y + it.y) * U;
}
const within = (x, z) => Math.abs(x) < 47 && Math.abs(z) < 47 || land(x, z);
walk.floor = (x, y, z) => { let f = ground(x, z); if (within(x, z)) each(x, z, .3, Math.max(-6, f - .5), y + STEP, (top, id, j) => { top = rest(x, z, top, id, j); if (top <= y + STEP) f = Math.max(f, top); });
  if (within(x, z) && y - f > STEP) each(x, z, WIDE, Math.max(-6, f - .5), y + STEP - U, top => { if (top <= y + STEP) f = Math.max(f, top); }); // a long drop: stay up until the whole platform is clear of the edge
  return f; };
walk.cliff = (x, y, z) => { const g = ground(x, z); return within(x, z) && g > y + .3 && walk.floor(x, y + 1, z) === g && Math.max(ground(x + .5, z), ground(x - .5, z), ground(x, z + .5), ground(x, z - .5)) - g > .55; }; // jumping doesn't get anybody up a mountain that is too steep to roll up
walk.blocked = (x, y, z) => {
  if (!within(x, z)) return true; const f = walk.floor(x, y, z), g = ground(x, z);
  if (f < .28) return true;                              // people stay out of the water unless there is a pier
  if (f === g && g > y + .02 && Math.max(ground(x + .5, z), ground(x - .5, z), ground(x, z + .5), ground(x, z - .5)) - g > .55) return true; // too steep
  if (f === g) for (const q of rocks) { const a = q[0] - x, b = q[1] - z, r = q[2] + .5; if (a < r && a > -r && b < r && b > -r && a * a + b * b < r * r) return true; }
  return each(x, z, WIDE, Math.max(f, Math.min(y, f + 40)) + STEP, Math.max(f, y) + TALLP - .02, (top, id) => !isSmooth(live.get(id).shape.kind) || top > Math.max(f, y) + STEP + .6);
};
// a way on foot from a to (x, z) around walls and through doors, on a one-meter grid. Returns the points to roll through, or null when there is none
// Open ground never changes, so its height, steepness and rocks are measured once per metre. Cells with pieces nearby are always looked at afresh.
let stones = 0; const open = new Map(), bare = (i, k) => { for (let a = i * 2 - 2; a <= i * 2 + 1; a++) for (let c = k * 2 - 2; c <= k * 2 + 1; c++) if (columns.has(key(a, -16, c))) return false; return true; };
const terrain = (i, k) => { if (rocks.length !== stones) { open.clear(); stones = rocks.length; } const id = i * 4096 + k; let t = open.get(id); if (!t) { const g = ground(i, k); t = {g, rise: Math.max(ground(i + .5, k), ground(i - .5, k), ground(i, k + .5), ground(i, k - .5)) - g, shut: !within(i, k) || g < .28 || rocks.some(([a, b, r]) => Math.hypot(a - i, b - k) < r + .5), land: land(i, k)}; open.set(id, t); } return t; };
export function path(a, x, z, near) { for (const s = search(a, x, z, near);;) { const r = s.next(); if (r.done) return r.value; } }
// the same, a little at a time: it hands back control every 100 squares, so a long search never holds up the picture
export function* search(a, x, z, near = .8) {
  const id = (i, k) => (i + 60) * 256 + k + 150, seen = new Map(), heap = [], goal = (i, k) => Math.hypot(i - x, k - z);
  const push = n => { let c = heap.push(n) - 1; while (c && heap[(c - 1) >> 1].f > n.f) { heap[c] = heap[(c - 1) >> 1]; c = (c - 1) >> 1; } heap[c] = n; };
  const pop = () => { const t = heap[0], n = heap.pop(); if (heap.length) { let c = 0; for (;;) { let d = 2 * c + 1; if (d >= heap.length) break; if (d + 1 < heap.length && heap[d + 1].f < heap[d].f) d++; if (heap[d].f >= n.f) break; heap[c] = heap[d]; c = d; } heap[c] = n; } return t; };
  const clear = (i, k) => [.25, .5, .75].every(t => !walk.blocked(a.x + (i - a.x) * t, a.y, a.z + (k - a.z) * t)); // not through a wall that they stand close to
  for (const strict of [true, false]) if (!heap.length) for (const i of new Set([Math.floor(a.x), Math.ceil(a.x)])) for (const k of new Set([Math.floor(a.z), Math.ceil(a.z)])) if (!walk.blocked(i, a.y, k) && (!strict || clear(i, k))) { const g = Math.hypot(i - a.x, k - a.z), n = {i, k, y: walk.floor(i, a.y, k), g, f: g + goal(i, k), from: null}; seen.set(id(i, k), g); push(n); }
  for (let t = 0; heap.length && t < 14000; t++) {
    if (t % 100 === 99) yield;
    const n = pop(); if (n.g > seen.get(id(n.i, n.k))) continue;
    if (goal(n.i, n.k) <= Math.max(near, .8)) { const way = []; for (let q = n; q; q = q.from) way.push(q); way.reverse(); return way.filter((q, i) => !i || i === way.length - 1 || way[i + 1].i - q.i !== q.i - way[i - 1].i || way[i + 1].k - q.k !== q.k - way[i - 1].k).map(q => new V3(q.i, 0, q.k)); }
    const free = {}; for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (di && dk && !(free[di + ',0'] && free['0,' + dk])) continue; const i = n.i + di, k = n.k + dk; const q = terrain(i, k); if (!q.land) continue; const plain = bare(i, k);
      const g = n.g + Math.hypot(di, dk), key = id(i, k), old = seen.get(key); const y = plain ? q.g : walk.floor(i, n.y, k); if (n.y - y > 1.1 || (plain ? q.shut || q.g > n.y + .02 && q.rise > .55 : walk.blocked(i, n.y, k)) || Math.abs(y - n.y) > .3 && walk.blocked(n.i + di / 2, Math.min(n.y, y), n.k + dk / 2) || !plain && each(i, k, .3, y + .05, y + TALLP - .1, (top, id) => !isSmooth(live.get(id).shape.kind))) continue; /* the last test: not inside something solid */ free[di + ',' + dk] = true; if (old <= g) continue; seen.set(key, g); push({i, k, y, g, f: g + goal(i, k), from: n});
    }
  }
  return null;
}
walk.path = path;
walk.above = (x, z) => { let y = ground(x, z); if (within(x, z)) each(x, z, WIDE, Math.max(-6, y), 110, top => { y = Math.max(y, top); }); return y; };
export const roofed = p => { const k = Math.floor((p.y + .1) / U), a = Math.floor(p.x / U), c = Math.floor(p.z / U); for (let j = k + 6; j < k + 34; j++) if (full.has(key(a, j, c))) return true; return false; };
