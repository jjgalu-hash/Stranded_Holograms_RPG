// The town on the new land, as you see it: the woods, the fields, the chickens, the road and the three shops. What it all does is in trade.js.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {scene, camera, time, calm, phone, U, V3, TAU, clamp, wrap} from './core.js';
import {ground, rocks, stones1, ROAD, PLOTS, PLOT, ZONES} from './island.js';
import {tree, treeMats} from './forms.js';
import {pack} from './shapes.js';
import * as W from './build.js';
import {TREES, NESTS, treeAt, fieldAt, laid} from './trade.js';
import {eggOf} from './finds.js';
import {glint} from './treasure.js';

const rnd = i => { const s = Math.sin(i * 127.1 + 11.3) * 43758.5453; return s - Math.floor(s); };
const steep = (x, z, g) => Math.hypot(ground(x + .5, z, g) - ground(x - .5, z, g), ground(x, z + .5, g) - ground(x, z - .5, g));
/* ---------- the woods ---------- */
export const woods = []; { const [x0, z0, x1, z1] = ZONES.woods; for (let i = 0; woods.length < TREES && i < 3000; i++) { const x = x0 + 2 + rnd(i) * (x1 - x0 - 4), z = z0 + rnd(i + .5) * (z1 - z0), h = ground(x, z, 1); if (h < 1.05 || h > 3 || steep(x, z, 1) > .35 || woods.some(w => Math.hypot(w.x - x, w.z - z) < 6) || stones1.some(([a, b, r]) => Math.hypot(a - x, b - z) < r + 2)) continue; woods.push({x, z, y: ground(x, z), r: rnd(i + .7) * TAU, k: Math.floor(rnd(i + .9) * 5)}); } }
export const nests = Array.from({length: NESTS}, (_, i) => ({x: 121.5 + i * 1.5, z: 40.3 + (i & 1) * .8})), YARD = [124.5, 44, 6];
const tint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const flat = g => { const o = g.index ? g.toNonIndexed() : g; delete o.attributes.uv; return o; }, join = l => mergeGeometries(l.map(flat));
const paint = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .8});
const METAL = {silver: new THREE.MeshStandardMaterial({color: '#9fc0de', metalness: .6, roughness: .18, emissive: '#5f9fd6', emissiveIntensity: .4}), golden: new THREE.MeshStandardMaterial({color: '#ffc628', metalness: .55, roughness: .2, emissive: '#ffae00', emissiveIntensity: .45})};
const ball = (r, c, sx, sy, sz, x, y, z) => tint(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), c);
const chicken = join([ball(.2, 0xf3e9d8, 1, .95, 1.25, 0, .34, 0), ball(.115, 0xf3e9d8, 1, 1.1, 1, 0, .6, .2), tint(new THREE.ConeGeometry(.045, .12, 8).rotateX(Math.PI / 2).translate(0, .59, .35), 0xf0a030), ball(.05, 0xd8432e, .5, 1.2, 1.5, 0, .73, .19), ball(.035, 0xd8432e, .7, 1.2, .8, 0, .5, .29),
  ball(.09, 0xd9c7a8, .5, 1.6, 1, 0, .48, -.25), ball(.13, 0xe2d3b8, .35, .8, 1.2, .19, .35, -.02), ball(.13, 0xe2d3b8, .35, .8, 1.2, -.19, .35, -.02), ball(.017, 0x15191a, 1, 1, 1, .09, .63, .26), ball(.017, 0x15191a, 1, 1, 1, -.09, .63, .26), ...[.07, -.07].map(x => tint(new THREE.CylinderGeometry(.013, .013, .18, 6).translate(x, .09, 0), 0xf0a030))]);
const wheat = join(Array.from({length: 7}, (_, i) => { const a = i * 2.4, r = .04 + .13 * rnd(i), h = .75 + .3 * rnd(i + 5), x = Math.cos(a) * r, z = Math.sin(a) * r; return [tint(new THREE.CylinderGeometry(.008, .014, h, 4).translate(x, h / 2, z), 0xa9a24b), tint(new THREE.SphereGeometry(.035, 6, 5).scale(1, 3, 1).translate(x, h + .06, z), 0xe8b84a)]; }).flat());
const pumpkin = join([...[0, 1, 2, 3, 4].map(i => ball(.17, i & 1 ? 0xe07a26 : 0xee8a30, .75, .85, .75, Math.cos(i * TAU / 5) * .09, .15, Math.sin(i * TAU / 5) * .09)), tint(new THREE.CylinderGeometry(.02, .035, .12, 6).translate(0, .33, 0), 0x5b7a3a), ...[0, 1, 2].map(i => ball(.13, 0x3f6b35, 1.3, .15, .8, Math.cos(i * 2.1) * .3, .08, Math.sin(i * 2.1) * .3))]);
export const pave = {value: 0}; // what every road is made of: 0 dirt, 1 brick, 2 stone
const roadMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}); const paving = kind => s => { s.uniforms.uPave = kind; // the bricks and stones are drawn on, so no pictures are needed
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRoad;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = position.xz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vRoad; uniform float uPave; float hashR(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }`).replace('#include <color_fragment>', `#include <color_fragment>
if (uPave > .5) { vec2 id; float e, size; vec3 c, joint;
  if (uPave < 1.5) { size = .24; vec2 p = vRoad / size, q = floor(p), f = p - q; float k = mod(q.x - q.y, 4.), l = f.x, r = 1. - f.x, b = f.y, t = 1. - f.y; id = q; e = min(min(l, r), min(b, t));
    if (k < .5) e = min(l, min(b, t)); else if (k < 1.5) { e = min(r, min(b, t)); id = q - vec2(1., 0.); } else if (k < 2.5) { e = min(t, min(l, r)); id = q - vec2(0., 1.); } else e = min(b, min(l, r));
    float h = hashR(id); c = mix(vec3(.30, .085, .05), vec3(.52, .19, .11), h); c = mix(c, vec3(.40, .22, .16), step(.86, h)); joint = vec3(.17, .13, .10); }
  else { size = .62; vec2 p = vRoad / vec2(.95, size); float row = floor(p.y); p.x += row * .5 + hashR(vec2(row, 3.)) * .35; vec2 q = floor(p), f = p - q; id = q; e = min(min(f.x, 1. - f.x) * 1.53, min(f.y, 1. - f.y)); float h = hashR(id); c = mix(vec3(.27, .27, .28), vec3(.44, .43, .41), h); c = mix(c, vec3(.36, .33, .31), step(.8, h)); joint = vec3(.13, .13, .12); }
  float w = fwidth(vRoad.x + vRoad.y) / size, g = .06; float in4 = smoothstep(g - w, g + w + .05, e); c *= .92 + .16 * hashR(floor(vRoad * 23.)); vec3 far = mix(c, joint, .12); diffuseColor.rgb = mix(mix(joint, c, in4), far, clamp(w * 2. - .4, 0., 1.)); }`); };
roadMat.onBeforeCompile = paving(pave);
const slabs = roadMat.clone(); slabs.onBeforeCompile = paving({value: 2}); // the town square is stone from the start
export function plaza(x, z, r) { // a round floor of stone that lies on the ground
  const P = [], C = [], I = [], c = new THREE.Color('#a08a78'), A = 72, Q = Math.ceil(r / .6); for (let q = 0; q <= Q; q++) for (let a = 0; a <= A; a++) { const d = r * q / Q, u = x + Math.cos(a / A * TAU) * d, v = z + Math.sin(a / A * TAU) * d; P.push(u, ground(u, v) + (q === Q ? -.05 : .05), v); c.toArray(C, C.length); if (q && a) { const k = q * (A + 1) + a; I.push(k, k - 1, k - A - 1, k - 1, k - A - 2, k - A - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, slabs); m.receiveShadow = true; return m;
}
export const lane = pts => { const m = new THREE.Mesh(strip(pts, 1.5, .045, 0xa08a78, .3), roadMat); m.receiveShadow = true; scene.add(m); return m; };
const strip = (pts, half, lift, color, noise) => { // a ribbon that lies on the ground
  const P = [], C = [], I = [], c = new THREE.Color(); let n = 0; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [d, e] = pts[i], L = Math.hypot(d - a, e - b), sx = -(e - b) / L, sz = (d - a) / L, N = Math.ceil(L / .7), M = Math.ceil(half * 2 / .6);
    for (let k = 0; k <= N; k++) for (let m = 0; m <= M; m++) { const s = (m / M * 2 - 1) * half * (1 + .08 * Math.sin(k * 1.7 + m)), x = a + (d - a) * k / N + sx * s, z = b + (e - b) * k / N + sz * s, edge = Math.abs(m / M * 2 - 1) > .99; P.push(x, ground(x, z) + (edge ? -.06 : lift), z); c.set(color).multiplyScalar(1 - noise / 2 + noise * rnd(k * 31 + m * 7 + i)); c.toArray(C, C.length); if (k && m) { const q = n + k * (M + 1) + m; I.push(q, q - M - 2, q - M - 1, q, q - 1, q - M - 2); } } n += (N + 1) * (M + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
/* ---------- shops: open in front, with a counter. Pieces like any other, but they belong to the town ---------- */
const cubes = ([w, h, d], f) => { const n = Math.max(w, h, d), ox = (n - w) >> 1, oz = (n - d) >> 1, bits = new Uint8Array(n ** 3), lo = [w, h, d]; for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y, z)) { bits[x + ox + n * (y + n * (z + oz))] = 1; lo.forEach((v, i) => { lo[i] = Math.min(v, [x, y, z][i]); }); } return {n, bits: pack(bits), kind: 'box', dims: [w, h, d], cut: true, lo}; }; // lo: where the first cube is, as a piece is placed by that corner
const stall = cubes([16, 10, 10], (x, y, z) => !y || !z || (x === 0 || x === 15) && (z < 7 || z === 9) && !(z > 2 && z < 5 && y > 3 && y < 7));
const top = cubes([18, 6, 12], (x, y, z) => Math.abs(z - 5.5) < 6.5 - y && !(y < 5 && Math.abs(z - 5.5) < 5.5 - y && x > 0 && x < 17)), counter = cubes([8, 2, 1], () => true), rack = cubes([5, 6, 2], (x, y, z) => !z || x === 0 || x === 4 || y === 0 || y === 3 || y === 5), block = d => cubes(d, () => true);
export const SHOPS = {workshop: {name: 'Workshop', x: 88, wall: 1, roof: 3, stuff: [[block([4, 2, 2]), 2, 9, 1, 2], [block([1, 5, 2]), 2, 1, 1, 1], [block([1, 4, 2]), 1, 2, 1, 1]]}, store: {name: 'Store', x: 102, wall: 0, roof: 2, stuff: [[rack, 2, 8, 1, 1], [rack, 4, 2, 1, 1]]}, kitchen: {name: 'Kitchen', x: 116, wall: 1, roof: 2, stuff: [[block([6, 3, 2]), 3, 8, 1, 1], [block([2, 1, 1]), 5, 10, 4, 1], [rack, 2, 2, 1, 1]]}};
for (const s of Object.values(SHOPS)) { const lo = Math.min(...[-4, 0, 4].flatMap(a => [1, 6].map(b => ground(s.x + a, b)))); s.y = Math.floor(lo / U + .02); s.x0 = s.x / U - 8; s.z0 = 2; s.inside = [s.x + 1, 4]; s.front = [s.x + .75, 8]; }

// the town hall, where the road comes into town: narrow and tall, with a bell on the roof
export const HALL = {name: 'Town hall', x: 79.25, wall: 0, roof: 3, x0: 153, z0: 1, inside: [79.25, 4], front: [79.25, 8.4]}; HALL.y = Math.floor(Math.min(...[-2.5, 0, 2.5].flatMap(a => [.8, 6.2].map(b => ground(79.25 + a, b)))) / U + .02);
const hallWalls = (x, y, z) => !y || (x === 0 || x === 10 || z === 0 || z === 11) && !(z === 11 && x > 3 && x < 7 && y < 9) && !(z === 11 && (x === 2 || x === 8) && y > 3 && y < 8) && !((x === 0 || x === 10) && (z > 2 && z < 5 || z > 6 && z < 9) && y > 3 && y < 8);
const hallTop = cubes([13, 7, 14], (x, y, z) => Math.abs(z - 6.5) < 7.5 - y && !(y < 6 && Math.abs(z - 6.5) < 6.5 - y && x > 0 && x < 12)), tower = cubes([5, 6, 5], (x, y, z) => y === 0 || y === 5 || (x === 0 || x === 4) && (z === 0 || z === 4)), bell = cubes([1, 2, 1], () => true), desk = cubes([5, 2, 2], () => true), sill = cubes([5, 1, 2], () => true);
// the ruins. level 0: broken walls and rubble, 1: the walls are up again and the rafters are on
const broken = (dims, f, seed) => cubes(dims, (x, y, z) => f(x, y, z) && (!y ? rnd(x * 7 + z * 13 + seed) > .25 : y <= 1 + 6 * rnd(Math.floor(x / 3) * 5 + Math.floor(z / 3) * 11 + seed) + 1.4 * rnd(x + z * 3 + seed))), rubble = (w, d, seed) => cubes([w, 2, d], (x, y, z) => rnd(x * 3 + z * 17 + seed) > (y ? .8 : .5) && (!y || rnd(x * 3 + z * 17 + seed) > .5)), rafters = (dims, f) => cubes(dims, (x, y, z) => x % 4 === 1 && f(x, y, z)), pole = h => cubes([1, h, 1], () => true);
const shopWalls = (x, y, z) => !y || !z || (x === 0 || x === 15) && (z < 7 || z === 9) && !(z > 2 && z < 5 && y > 3 && y < 7);
export const HOUSES = {...SHOPS, hall: HALL}, HALL_ID = -1 - 3 * 20; // the first piece of the hall, which is there when the hall is
const partsOf = (k, look) => { const s = HOUSES[k], i = Object.keys(HOUSES).indexOf(k), big = k === 'hall', d = big ? [11, 13, 12] : [16, 10, 10], f = big ? hallWalls : shopWalls;
  if (look > 1) return big ? [[cubes(d, f), 0, 0, 0, 0], [hallTop, 3, -1, 13, -1], [tower, 0, 3, 20, 3], [bell, 4, 5, 22, 5], [desk, 2, 3, 1, 3], [sill, 4, 3, 9, 12]] : [[stall, s.wall, 0, 0, 0], [counter, 2, 6, 1, 8], ...s.stuff, [top, s.roof, -1, 10, -1]];
  if (look) return [[cubes(d, f), s.wall, 0, 0, 0], big ? [rafters([13, 7, 14], (x, y, z) => Math.abs(Math.abs(z - 6.5) - (6.5 - y)) < 2), 1, -1, 13, -1] : [rafters([18, 6, 12], (x, y, z) => Math.abs(Math.abs(z - 5.5) - (5.5 - y)) < 2), 1, -1, 10, -1], ...(big ? [] : [-2, d[0] + 1]).map(x => [pole(9), 1, x, 0, d[2] - 2])];
  return [[broken(d, f, i * 31), s.wall, 0, 0, 0], [rubble(6, 4, i * 9 + 2), s.roof, big ? 2 : 5, 1, 3]]; };
/* what the ground of a ruin is kept free for, so that the finished building fits */
const looks = {}, room = k => { const s = HOUSES[k], big = k === 'hall'; return [(s.x0 - 2) * U, (s.z0 - 2) * U, (s.x0 + (big ? 13 : 18)) * U, (s.z0 + (big ? 14 : 12)) * U]; }; let raising = false;
export const kept = (a, b, c, d) => !raising && Object.keys(HOUSES).some(k => looks[k] < 2 && (([p, q, r, s]) => a < r && c > p && b < s && d > q)(room(k)));
let built = false; const trees = [], crops = [], hens = [], eggs = []; let spots = [], seen = '';
export function raise(want = {}, pop) { // they go up again whenever the island is loaded or cleared. want: how each one looks, 2 when nothing is said, below 0 when there is no room right now. Nothing goes where the player already built
  raising = true; Object.keys(HOUSES).forEach((k, i) => { const s = HOUSES[k], look = want[k] ?? 2, first = -1 - i * 20; if (look < 0 || looks[k] === look && W.find(first)) return; for (let q = 0; q < 20; q++) if (W.find(first - q)) W.drop(first - q); looks[k] = look;
    const parts = partsOf(k, look).map(([shape, mat, x, y, z], q) => [{...shape, mat, id: `town${k}${look}${q}`}, {id: first - q, x: s.x0 + x + shape.lo[0], y: s.y + y + shape.lo[1], z: s.z0 + z + shape.lo[2], r: 0}]); if (parts.every(([a, b]) => !W.why(a, b))) parts.forEach(([a, b]) => W.add(a, b, pop)); }); raising = false;
}
export function open() { // build the parts of the town that aren't cube pieces, once
  if (built) return; built = true; const kinds = [[1, [6, 17]], [0, [9, 14]], [1, [7, 20]], [0, [10, 16]], [1, [6, 14]]].map(([style, d], i) => tree(style, d, 40 + i)), stump = tint(new THREE.CylinderGeometry(.26, .34, .4, 12).translate(0, .15, 0), 0x6b4a33), cut = tint(new THREE.CylinderGeometry(.25, .25, .02, 12).translate(0, .36, 0), 0xc79b6a);
  const S = join([stump, cut]); for (const w of woods) { const m = new THREE.Mesh(kinds[w.k], treeMats), s = new THREE.Mesh(S, paint); m.position.set(w.x, w.y - .05, w.z); m.rotation.y = w.r; s.position.copy(m.position); m.castShadow = m.receiveShadow = s.receiveShadow = true; scene.add(m, s); trees.push({m, s, fall: 0, k: -1}); rocks.push([w.x, w.z, .3]); }
  const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), lay = (g, k = mat) => { const m = new THREE.Mesh(g, k); m.receiveShadow = true; scene.add(m); }; lay(strip(ROAD, 1.9, .035, 0xa08a78, .3), roadMat); lay(strip([[84, 9], [120, 9]], 1.6, .04, 0xa89280, .3), roadMat);
  for (const [x, z] of PLOTS) for (let r = -2; r < 3; r++) lay(strip([[x - PLOT[0], z + r * .95], [x + PLOT[0], z + r * .95]], .42, .09, 0x5a3b28, .35));
  const per = 5 * 10; for (const [g, odd] of [[wheat, 0], [pumpkin, 1]]) { const m = new THREE.InstancedMesh(g, paint, per * 6); m.castShadow = !phone; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); crops.push({m, odd, last: []}); }
  const egg = tint(new THREE.SphereGeometry(.075, 12, 10).scale(1, 1.3, 1).translate(0, .15, 0), 0xf6ead6), straw = tint(new THREE.TorusGeometry(.17, .07, 6, 14).rotateX(Math.PI / 2).translate(0, .06, 0), 0xc9a65a);
  for (const n of nests) { const y = ground(n.x, n.z), a = new THREE.Mesh(straw, paint), b = new THREE.Mesh(egg, paint); a.position.set(n.x, y, n.z); b.position.copy(a.position); b.castShadow = true; scene.add(a, b); eggs.push(b); }
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(chicken, paint); m.castShadow = true; m.scale.setScalar(.9 + .3 * rnd(i)); m.position.set(YARD[0] + rnd(i) * 6 - 3, 0, YARD[1] + rnd(i + 9) * 6 - 3); m.position.y = ground(m.position.x, m.position.z); scene.add(m); hens.push({m, to: null, wait: rnd(i) * 4, a: rnd(i) * 6}); }
}
export const chopped = i => { if (trees[i]) trees[i].fall = .001; };
export function tick(t, dt, folk) {
  if (!built) return; const o = tick.o ||= new THREE.Object3D();
  const seen = Math.hypot(camera.position.x - 99, camera.position.z - 43) < 95; for (const c of crops) c.m.visible = seen; // the fields are heavy to draw, so only from where they can be made out
  trees.forEach((q, i) => { const g = treeAt(t, i), c = camera.position; q.m.visible = Math.hypot(c.x - woods[i].x, c.z - woods[i].z) > 2.6; /* never look out from inside the leaves */ if (q.fall) { q.fall += dt * (calm ? 9 : 1.1); q.m.rotation.x = Math.min(1.5, q.fall * q.fall * 1.6); if (q.fall < 1.3) return; q.fall = 0; q.m.rotation.x = 0; } const k = g >= 1 ? 1 : .08 + .8 * g; if (Math.abs(k - q.k) > .01 || k === 1 && q.k !== 1) { q.k = k; q.m.scale.setScalar(k); q.s.visible = g < .45; } });
  for (const c of crops) { let dirty = false; for (let f = c.odd, b = 0; f < PLOTS.length; f += 2, b++) { const g = Math.max(.12, fieldAt(t, f)), k = Math.round(g * 24); if (c.last[b] === k) continue; c.last[b] = k; dirty = true; const [x, z] = PLOTS[f]; for (let i = 0; i < 50; i++) { const r = Math.floor(i / 10) - 2, a = x + (i % 10 - 4.5) * .74 + (rnd(i + f) - .5) * .2, d = z + r * .95 + (rnd(i * 3 + f) - .5) * .15; o.position.set(a, ground(a, d) + .07, d); o.rotation.set(0, rnd(i + 7) * 6, 0); o.scale.setScalar((c.odd && i % 2 ? .001 : 1) * k / 24 * (.85 + .3 * rnd(i + 3)) * (c.odd ? 1.25 : 1)); o.updateMatrix(); c.m.setMatrixAt(b * 50 + i, o.matrix); } } if (dirty) c.m.instanceMatrix.needsUpdate = true; }
  eggs.forEach((e, i) => { e.visible = laid(t, i); const rare = e.visible && eggOf(i, t.nests[i]); e.material = METAL[rare] || paint; e.scale.setScalar(rare ? 1.5 : 1); glint(40 + i, rare && seen ? [nests[i].x, e.position.y, nests[i].z] : null, rare === 'silver' ? '#a8d4ff' : '#ffffff'); }); // a rare one glints like the shiny things in the grass
  for (const h of hens) { // peck, look about, stroll, and get out of the way of anything that rolls
    const p = h.m.position, near = folk.find(f => Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < 1.7); if (near) { const a = Math.atan2(p.x - near.pos.x, p.z - near.pos.z); h.to = [clamp(p.x + Math.sin(a) * 3, YARD[0] - YARD[2] - 2, YARD[0] + YARD[2] + 2), clamp(p.z + Math.cos(a) * 3, YARD[1] - YARD[2] - 2, YARD[1] + YARD[2] + 2)]; h.run = 1.2; }
    h.run = Math.max(0, (h.run || 0) - dt); if (!h.to && (h.wait -= dt) < 0) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * YARD[2]; h.to = [YARD[0] + Math.cos(a) * r, YARD[1] + Math.sin(a) * r]; }
    if (h.to) { const dx = h.to[0] - p.x, dz = h.to[1] - p.z, d = Math.hypot(dx, dz), v = h.run ? 3.4 : .8; if (d < .15) { h.to = null; h.wait = 2 + Math.random() * 5; } else { h.a += wrap(Math.atan2(dx, dz) - h.a) * Math.min(1, dt * 7); p.x += Math.sin(h.a) * v * dt; p.z += Math.cos(h.a) * v * dt; if (d < 1) h.to = d < .4 ? null : h.to; if (!h.to) h.wait = 2 + Math.random() * 5; } }
    const hop = h.to && !calm ? Math.abs(Math.sin(time.value * (h.run ? 22 : 11) + h.a)) * .05 : 0; p.y = ground(p.x, p.z) + hop; h.m.rotation.set(!h.to && !calm && Math.sin(time.value * 1.3 + h.m.id) > .4 ? .5 + .25 * Math.sin(time.value * 13) : 0, h.a, 0);
  }
}
// where a piece of work is done: [x, z, how close is close enough]
export const place = k => k.do === 'chop' ? [woods[k.i].x, woods[k.i].z, 1.9] : k.do === 'pick' ? [...PLOTS[k.i], 1.5] : k.do === 'egg' ? [nests[k.i].x, nests[k.i].z, 1.1] : k.do === 'cook' ? [...SHOPS.kitchen.inside, .8] : k.do === 'tool' || k.do === 'chair' ? [...SHOPS.workshop.inside, .8] : k.do === 'mind' ? [...SHOPS.store.inside, .8] : k.do === 'eat' ? [SHOPS.kitchen.front[0] + ((k.q || 0) % 5 - 2) * 1.9, SHOPS.kitchen.front[1] + Math.floor((k.q || 0) / 5) % 3 * 1.9, 1.6] : /* everybody has their own spot, so nobody blocks the door */ [...SHOPS.store.front, 2];
export function reach(t, p) { // what the player could gather from here
  let best = null, near = 9; const look = (k, i, x, z, r) => { const d = Math.hypot(x - p.x, z - p.z); if (d < r && d < near) { near = d; best = {do: k, i, x, z}; } };
  woods.forEach((w, i) => { if (treeAt(t, i) >= 1) look('chop', i, w.x, w.z, 2.3); }); PLOTS.forEach(([x, z], i) => { if (fieldAt(t, i) >= 1 && Math.abs(x - p.x) < PLOT[0] + .6 && Math.abs(z - p.z) < PLOT[1] + .6) look('pick', i, x, z, 6); }); nests.forEach((n, i) => { if (laid(t, i)) look('egg', i, n.x, n.z, 1.6); }); return best;
}
export const hallAt = p => Math.abs(p.x - HALL.x) < 4.1 && p.z > .3 && p.z < 10.2;
export const shopAt = p => Object.entries(SHOPS).find(([, s]) => Math.abs(p.x - s.x) < 4.6 && p.z > .8 && p.z < 9.6)?.[0] || null;
