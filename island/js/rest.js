// The quiet place on the shore near the old ring: ground that stays free, what the village makes of it, and room for the stones that may stand there one day.
// Nothing from a save is taken on trust.
import * as THREE from 'three';
import {scene, time, calm, phone, TAU, clamp} from './core.js';
import {ground, rocks, ZONES} from './island.js';
import {tree, treeMats} from './forms.js';
export const R = 6.9, COST = {coins: 300, wood: 60, furniture: 2}; // metres from the middle to the edge, and what the bench, the trees and the path take
export const SPOTS = [[7, -35], [-10.5, -36], [14, -36.5], [-22, -14], [0, 30], [-14, 30], [26, 22]]; // the first one where nothing stands
export const fresh = () => ({spot: -1, paid: {}, done: false});
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export function clean(o) { const s = fresh(), i = own(o, 'spot'), p = own(o, 'paid'); if (Number.isInteger(i) && SPOTS[i]) s.spot = i; for (const k in COST) { const n = own(p, k); if (Number.isInteger(n) && n > 0) s.paid[k] = Math.min(COST[k], n); } s.done = left(s).length === 0; return s; }
export const left = s => Object.keys(COST).map(k => [k, COST[k] - (s.paid[k] || 0)]).filter(e => e[1] > 0); // what is still missing
export function give(s, bag) { const out = []; for (const [k, n] of left(s)) { const q = Math.min(n, Math.max(0, Math.floor(bag[k] || 0))); if (!q) continue; bag[k] -= q; s.paid[k] = (s.paid[k] || 0) + q; out.push([k, q]); } s.done = !left(s).length; return out; }
export function fits(i, boxes) { // dry, nearly level and empty. boxes: everything that stands on the island, [x0, z0, x1, z1] in metres
  const [x, z] = SPOTS[i], h = [ground(x, z)]; for (let a = 0; a < 16; a++) for (const q of [.45, .9]) h.push(ground(x + Math.cos(a * TAU / 16) * R * q, z + Math.sin(a * TAU / 16) * R * q));
  const near = ([a, b, c, d]) => Math.hypot(clamp(x, a, c) - x, clamp(z, b, d) - z) < R + .6; return Math.min(...h) > .55 && Math.max(...h) - Math.min(...h) < 1.5 && !boxes.some(near) && !rocks.some(([a, b, r]) => Math.hypot(a - x, b - z) < R + r);
}
let here = null, done = null, buds = [], air = null, grown = 1; const FALL = phone ? 18 : 44;
export const up = () => !!here, built = () => !!done, middle = () => here, BENCH = [0, 2.1];
export const hits = (x, z, r = 0) => !!here && Math.hypot(x - here[0], z - here[1]) < R + r, over = (a, b, c, d) => !!here && (Math.hypot(clamp(here[0], a, c) - here[0], clamp(here[1], b, d) - here[1]) < R || kept.some(([x, z]) => Math.hypot(clamp(x, a, c) - x, clamp(z, b, d) - z) < 1)); // nobody builds here
export const lawns = graves => !here ? [] : [...(done ? [[-3.3, -1.7, 3.3, 2.5], [-1.7, -3.3, 1.7, 3.3], [-2.6, -2.6, 2.6, 2.6]] : [[-1, -.8, 1, .8]]), ...graves.map(([x, z]) => [x - here[0] - .55, z - here[1] - .5, x - here[0] + .55, z - here[1] + .7])].map(([a, b, c, d]) => [here[0] + a, here[1] + b, here[0] + c, here[1] + d]);
const arc = (a, r) => [here[0] + Math.sin(a) * r, here[1] - Math.cos(a) * r, -a]; // x, z and the turn that faces the middle
export const first = i => arc(([3, 4, 2, 5, 1, 6, 0, 7][i] - 3.5) * .385, 4.55); // the front row: one place for each of the first eight, and for nobody else
export const more = () => [8.3, 10.1].flatMap(r => Array.from({length: 11}, (_, i) => arc(-.35 - i * 1.9 / r, r))); // everybody else rests outside the ring of old stones, on the side of the old ring. Which of these are free is up to main.js
let kept = []; export const hold = l => { kept = l; }; // stones outside the ring keep their ground free too
export const seats = () => [-.58, .58, -1.74, 1.74].map(x => [here[0] + x, here[1] + BENCH[1] + .05]); // where people sit, all looking out to sea
export function reach(p) { if (!here) return null; const x = p.x - here[0], z = p.z - here[1]; if (done && Math.abs(x - BENCH[0]) < 2.9 && Math.abs(z - BENCH[1]) < 1.5) return {do: 'rest', x: here[0], z: here[1] + BENCH[1]}; return Math.hypot(x, z) < (done ? 3.2 : 4.4) ? {do: 'quiet', x: here[0], z: here[1]} : null; }

/* ---------- how it looks ---------- */
const TREES = [[-5.5, 1.1, [11, 16], 3], [5.6, 1.3, [11, 17], 8], [-4.5, 4.7, [12, 18], 14], [4.7, 4.6, [11, 17], 21]]; // x, z, how wide and how tall, and which one
const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: .85, ...o}), rnd = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const put = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !phone; m.receiveShadow = true; g.add(m); return m; }, box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export function raise(s) { // the ring of old stones, always. The rest once it has been paid for
  if (!here) { if (s.spot < 0) return; here = SPOTS[s.spot]; const [x, z] = here, old = std('#8f918a', {roughness: 1, flatShading: true}); ZONES.rest = [x - R, z - R, x + R, z + R]; for (let k = 0; k < 13; k++) { const a = .55 + k / 13 * TAU, q = R - .35, u = x + Math.sin(a) * q, v = z + Math.cos(a) * q, r = .3 + rnd(k) * .22, m = put(scene, new THREE.DodecahedronGeometry(r, 1), old, u, ground(u, v) + r * .18, v); m.scale.set(1.15, .62, .95); m.rotation.set(rnd(k + 9) * .3, rnd(k + 5) * 6, 0); rocks.push([u, v, r]); }
    const flat = put(scene, new THREE.CylinderGeometry(.62, .7, .22, 9), old, x, ground(x, z) + .06, z); flat.rotation.y = .4; flat.name = 'flat'; }
  if (!s.done || done) return; const [x, z] = here, g = done = new THREE.Group(), y = (a, b) => ground(x + a, z + b); scene.add(g); g.position.set(x, 0, z);
  { const P = [], I = [], A = 56, Q = 7, r = 3.15; for (let q = 0; q <= Q; q++) for (let a = 0; a <= A; a++) { const d = r * q / Q * (1 + (q === Q ? .035 * Math.sin(a / A * TAU * 5) : 0)), u = Math.cos(a / A * TAU) * d, v = Math.sin(a / A * TAU) * d; P.push(u, y(u, v) + (q === Q ? -.05 : .045), v); if (q && a) { const k = q * (A + 1) + a; I.push(k, k - 1, k - A - 1, k - 1, k - A - 2, k - A - 1); } } const f = new THREE.BufferGeometry(); f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); f.setIndex(I); f.computeVertexNormals(); put(g, f, std('#c3b196', {roughness: 1})).castShadow = false; }
  // the bench: slats, a low back, and arms
  { const b = new THREE.Group(), wood = std('#96683f'), dark = std('#4a3a2f'); b.position.set(BENCH[0], y(...BENCH), BENCH[1]); g.add(b); for (const d of [-.2, 0, .2]) put(b, box(4.8, .06, .17), wood, 0, .47, d); for (const h of [.68, .87, 1.06]) { const m = put(b, box(4.8, .13, .05), wood, 0, h, .33 + (h - .6) * .16); m.rotation.x = .16; } for (const e of [-2.2, 0, 2.2]) { put(b, box(.09, .5, .55), dark, e, .2, .03); const m = put(b, box(.09, .75, .08), dark, e, .8, .4); m.rotation.x = .16; } for (const e of [-2.35, 2.35]) { put(b, box(.1, .06, .6), wood, e, .74, .04); put(b, box(.07, .3, .07), dark, e, .6, -.2); rocks.push([x + e, z + BENCH[1] + .1, .16]); } }
  for (const e of [-1, 1]) { const u = e * 2.95, v = BENCH[1], h = y(u, v); put(g, new THREE.CylinderGeometry(.045, .07, .85, 8), std('#3c4146'), u, h + .4, v); put(g, box(.2, .26, .2), std('#1a1410', {emissive: '#ffbe73', emissiveIntensity: 2}), u, h + .95, v); put(g, new THREE.ConeGeometry(.2, .14, 4), std('#3c4146'), u, h + 1.15, v).rotation.y = Math.PI / 4; }
  // blossom trees around the bench, so that whoever sits there looks out from under them
  buds = TREES.map(([u, v, d, n]) => { const m = put(g, tree(3, d, n), treeMats, u, y(u, v) - .05, v); m.rotation.y = n; rocks.push([x + u, z + v, .3]); return m; });
  const petal = new THREE.MeshStandardMaterial({color: '#ffc4d6', roughness: .8, side: THREE.DoubleSide}), leaf = new THREE.CircleGeometry(.055, 5), lie = new THREE.InstancedMesh(leaf, petal, 170), o = new THREE.Object3D(); for (let k = 0; k < 170; k++) { const [a, b] = TREES[k % 4], t = rnd(k) * TAU, q = Math.sqrt(rnd(k + .5)) * 3.1, u = a + Math.cos(t) * q, v = b + Math.sin(t) * q; o.position.set(u, y(u, v) + .07, v); o.rotation.set(-Math.PI / 2 + (rnd(k + .2) - .5) * .5, 0, rnd(k + .3) * 6); o.updateMatrix(); lie.setMatrixAt(k, o.matrix); } lie.receiveShadow = true; g.add(lie);
  if (!calm) { air = new THREE.InstancedMesh(leaf, petal, FALL); air.frustumCulled = false; g.add(air); }
}
const o3 = new THREE.Object3D();
export const grow = () => { grown = calm ? 1 : 0; }; // the trees come up in front of whoever built it
export function tick(dt, eye) { if (!done) return; if (grown < 1 || buds[0].scale.x < 1) { grown = Math.min(1, grown + dt / 2.6); for (const [k, m] of buds.entries()) { const t = clamp(grown * 1.6 - k * .2, .02, 1); m.scale.setScalar(1 - Math.pow(1 - t, 3)); } }
  if (air && (air.visible = grown === 1 && Math.hypot(eye.x - here[0], eye.z - here[1]) < 60)) { for (let k = 0; k < FALL; k++) { const s = k / FALL + time.value * (.045 + rnd(k) * .03), n = Math.floor(s), t = s - n, a = rnd(k + n * 3.1) * 9 - 4.5, b = 1 + rnd(k + n * 1.7) * 5, u = a + t * 2.2 + Math.sin(t * 9 + k) * .4, v = b - t * 3.4; o3.position.set(u, Math.max(ground(here[0] + u, here[1] + v) + .06, ground(...here) + 5 * (1 - t)), v); o3.rotation.set(t * 11 + k, t * 7, k); o3.scale.setScalar(Math.min(1, t * 8, (1 - t) * 8)); o3.updateMatrix(); air.setMatrixAt(k, o3.matrix); } air.instanceMatrix.needsUpdate = true; } }
