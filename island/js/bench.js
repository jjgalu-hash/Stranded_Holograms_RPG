// The Builder: a projector platform in the sky where shapes are made and carved.
import * as THREE from 'three';
import {scene, camera, march, time, U, V3, TAU, clamp, wrap, phone, calm} from './core.js';
import {MAX, at, solid, count, build, matOf} from './shapes.js';
import {FIRST, isSmooth, fill, smooth, tree} from './forms.js';
import {aim} from './build.js';

export const HOME = new V3(0, 64, 0);
export const bench = {n: 1, bits: solid(1), mat: 0, kind: 'cube', dims: [1, 1, 1], style: 0, seed: 1, tool: 'cut', wide: 1, high: 1, deep: 1, door: false, mirrorX: false, mirrorZ: false, carve: false, undo: [], redo: [], changed: () => {}};

const root = new THREE.Group(); root.position.copy(HOME); root.visible = false; scene.add(root);
{ // the platform
  const P2 = (x, y) => new THREE.Vector2(x, y), metal = new THREE.MeshStandardMaterial({color: 0x2f474b, metalness: .85, roughness: .42}), light = new THREE.MeshBasicMaterial({color: new THREE.Color(0x5fd8ff).multiplyScalar(2)});
  const add = (g, m, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; root.add(o); return o; };
  add(new THREE.LatheGeometry([P2(.001, -1.5), P2(.5, -1.45), P2(1.1, -1), P2(2.6, -.62), P2(3.5, -.5), P2(3.65, -.36), P2(3.62, -.2), P2(3.4, -.16), P2(3.3, -.2), P2(.001, -.2)], 96), metal);
  for (const [r, w] of [[3.52, .022], [3.05, .012], [.62, .02]]) add(new THREE.TorusGeometry(r, w, 8, 128).rotateX(Math.PI / 2), light, r > 3.4 ? -.17 : -.19);
  const tick = new THREE.InstancedMesh(new THREE.BoxGeometry(.012, .01, .16), light, 72), o = new THREE.Object3D();
  for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; o.position.set(Math.sin(a) * 3.2, -.19, Math.cos(a) * 3.2); o.rotation.y = a; o.scale.z = i % 6 ? .6 : 1.5; o.updateMatrix(); tick.setMatrixAt(i, o.matrix); } root.add(tick);
  // light rising from the lens around the work
  const cone = add(new THREE.CylinderGeometry(3.3, .6, 5.4, 64, 1, true), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: {time},
    vertexShader: `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float time;varying vec2 u;float h(float n){return fract(sin(n*127.1)*43758.5453);}void main(){float i=floor(u.x*90.),r=pow(h(i),5.)*smoothstep(.5,.1,abs(fract(u.x*90.)-.5))*(.6+.4*sin(time*(1.+h(i+3.)*2.)+i));gl_FragColor=vec4(vec3(.25,.75,1.)*(r*.32+.02)*pow(max(1.-u.y,0.),1.6),1.);}`}), 2.5);
  cone.renderOrder = 90;
}
const piece = new THREE.Mesh(new THREE.BufferGeometry(), matOf({mat: 0})); root.add(piece);
const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({color: new THREE.Color(0x5fd8ff), transparent: true, opacity: .35})); piece.add(frame);
const cutters = Array.from({length: 4}, () => {
  const g = new THREE.Group(), b = new THREE.BoxGeometry(1, 1, 1);
  g.add(new THREE.LineSegments(new THREE.EdgesGeometry(b), new THREE.LineBasicMaterial({color: 0xffffff, depthTest: false, transparent: true})), new THREE.Mesh(b, new THREE.MeshBasicMaterial({transparent: true, opacity: .28, depthWrite: false, depthTest: false})));
  g.visible = false; g.children.forEach(c => c.renderOrder = 95); piece.add(g); return g;
});

let scale = 1, pop = 1;
const sizeOf = n => 1.7 + 2.7 * Math.sqrt((n - 1) / (MAX - 1));
export function draw() {
  const plant = bench.kind === 'tree', soft = plant || isSmooth(bench.kind), big = soft ? Math.max(...bench.dims) : bench.n;
  piece.geometry.dispose(); piece.geometry = plant ? tree(bench.style, bench.dims, bench.seed) : soft ? smooth(bench.kind, bench.dims) : build(bench.bits, bench.n); piece.material = matOf(bench);
  scale = sizeOf(Math.min(big, MAX)) * (plant ? .98 : 1) / (big * U); frame.scale.setScalar(bench.n * U * 1.002); frame.position.y = bench.n * U / 2;
  frame.visible = bench.kind === 'cube' && count(bench.bits) < bench.bits.length; bench.changed();
}
const PARTS = ['n', 'kind', 'dims', 'style', 'seed'], snap = () => ({...Object.fromEntries(PARTS.map(k => [k, bench[k]])), bits: bench.bits.slice()}), put = s => { for (const k of PARTS) bench[k] = s[k]; bench.bits = s.bits.slice(); };
export const whole = () => bench.kind !== 'cube' && (bench.kind !== 'box' || count(bench.bits) === bench.dims[0] * bench.dims[1] * bench.dims[2]) || count(bench.bits) === bench.n ** 3;
const keep = s => { bench.undo.push(s); if (bench.undo.length > 60) bench.undo.shift(); bench.redo = []; };
export function resize(n) { n = clamp(n, 1, MAX); if (n === bench.n) return; keep(snap()); bench.n = n; bench.bits = solid(n); bench.dims = [n, n, n]; pop = 0; hide(); draw(); }
const cells = () => { if (bench.kind === 'tree') { bench.n = 1; bench.bits = solid(1); } else Object.assign(bench, fill(bench.kind === 'cube' ? 'box' : bench.kind, bench.dims)); };
export function change(o, again) { keep(snap()); Object.assign(bench, o); cells(); if (again) pop = 0; hide(); draw(); } // new size, style or seed
export function become(kind) { if (kind !== bench.kind) change({kind, dims: FIRST[kind].slice(), style: bench.style, seed: bench.seed}, true); }
export function cubify() { keep(snap()); bench.kind = 'cube'; hide(); draw(); } // from a smooth shape to little cubes, ready to carve
export function refill() { keep(snap()); bench.bits = solid(bench.n); draw(); }
export function load(s) { keep(snap()); put({kind: 'cube', dims: [s.n, s.n, s.n], style: 0, seed: 1, ...s}); bench.mat = s.mat; pop = 0; draw(); }
function back(from, to) { if (!from.length) return; to.push(snap()); put(from.pop()); hide(); draw(); }
export const undo = () => back(bench.undo, bench.redo), redo = () => back(bench.redo, bench.undo);
export const open = on => { root.visible = on; hide(); if (on) { pop = 0; draw(); } };
export function tick(dt) { pop = calm ? 1 : Math.min(1, pop + dt * 2.6); const k = 1 - Math.pow(1 - pop, 3); piece.scale.setScalar(scale * (.55 + .45 * k)); }

/* ---------- carving ---------- */
const local = (x, y) => { piece.updateWorldMatrix(true, false); const r = aim(x, y).clone().applyMatrix4(piece.matrixWorld.clone().invert()), n = bench.n; r.origin.divideScalar(U).add(new V3(n / 2, 0, n / 2)); return r; };
const inside = c => c.every(v => v >= 0 && v < bench.n);
function edges() { // the first and last filled cell each way
  const n = bench.n, lo = [n, n, n], hi = [-1, -1, -1]; for (let z = 0, i = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bench.bits[i++]) [x, y, z].forEach((v, k) => { if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; });
  return [lo, hi];
}
export const roomy = () => { const [lo, hi] = edges(); return hi[1] - lo[1] >= 7 && Math.max(hi[0] - lo[0], hi[2] - lo[2]) >= 5; }; // tall enough for a doorway that people fit through
function doorAt({cell, n}, dir) { // a doorway starts at the outside of the wall, also when the pointer is on the top or in an older cut
  const [lo, hi] = edges(); let a = n.findIndex(Boolean), s = n[a]; if (a === 1) { a = Math.abs(dir.x) > Math.abs(dir.z) ? 0 : 2; s = dir.getComponent(a) > 0 ? -1 : 1; }
  cell = cell.slice(); cell[a] = s > 0 ? hi[a] : lo[a]; n = [0, 0, 0]; n[a] = s; return {cell, n};
}
function hitAt(x, y) { // the cell under the pointer, and which face of it
  const r = local(x, y); let last = null, ln = null;
  const h = march(r.origin, r.direction, 400, (a, b, c) => inside([a, b, c]) && bench.bits[at(bench.n, a, b, c)]);
  if (h && bench.door) return doorAt(h, r.direction);
  if (h) return bench.tool === 'cut' ? h : {cell: h.cell.map((v, i) => v + h.n[i]), n: h.n};
  if (bench.tool === 'cut') return null;
  march(r.origin, r.direction, 400, (a, b, c) => { const c3 = [a, b, c]; if (inside(c3)) last = c3; else if (last) return true; return false; }); // filling into empty space: use the far wall
  if (!last) return null; ln = [0, 0, 0]; const e = [0, 1, 2].filter(i => last[i] === 0 || last[i] === bench.n - 1), k = e.includes(1) && last[1] === 0 ? 1 : e[0] ?? 1; ln[k] = last[k] === 0 ? 1 : -1;
  return {cell: last, n: ln};
}
function blocks({cell, n}) { // the box to cut or fill, plus its mirror images
  const a = n.findIndex(Boolean), dir = (bench.tool === 'cut' ? -1 : 1) * n[a], deep = Math.min(bench.deep, bench.n), lo = [], hi = [];
  for (let i = 0; i < 3; i++) if (i === a) { const e = cell[i] + dir * (deep - 1); lo[i] = Math.min(cell[i], e); hi[i] = Math.max(cell[i], e); } else { const w = Math.min(i === 1 || a === 1 && i === 2 ? bench.high : bench.wide, bench.n); lo[i] = clamp(cell[i] - ((w - 1) >> 1), 0, bench.n - w); hi[i] = lo[i] + w - 1; } // the whole size, also near an edge
  if (bench.door) { // stands on the ground, leaves a roof and both posts, and settles in the middle when it is close
    const [l, h] = edges(), i = 2 - a, w = Math.min(bench.wide, Math.max(1, h[i] - l[i] - 1)), mid = (l[i] + h[i] + 1 - w) >> 1, at = clamp(cell[i] - ((w - 1) >> 1), Math.min(l[i] + 1, mid), Math.max(h[i] - w, mid));
    lo[i] = Math.abs(at - mid) < 2 ? mid : at; hi[i] = lo[i] + w - 1; lo[1] = l[1]; hi[1] = Math.max(l[1], Math.min(l[1] + bench.high - 1, h[1] - 1));
  }
  let out = [[lo, hi]]; const m = bench.n - 1, flip = i => { out = out.concat(out.map(([l, h]) => { l = l.slice(); h = h.slice(); [l[i], h[i]] = [m - h[i], m - l[i]]; return [l, h]; })); };
  if (bench.mirrorX) flip(0); if (bench.mirrorZ) flip(2);
  return out.map(([l, h]) => [l.map(v => Math.max(0, v)), h.map(v => Math.min(m, v))]).filter(([l, h]) => l.every((v, i) => v <= h[i]));
}
const hide = () => cutters.forEach(c => c.visible = false);
function outline(h) {
  hide(); if (!h) return; const col = bench.tool === 'cut' ? 0xff7a4d : 0x6fe0ff;
  blocks(h).forEach(([l, b], i) => { const g = cutters[i]; g.visible = true; g.children.forEach(c => c.material.color.set(col)); g.scale.set(...l.map((v, k) => (b[k] - v + 1) * U * 1.01)); g.position.set(((l[0] + b[0] + 1) / 2 - bench.n / 2) * U, (l[1] + b[1] + 1) / 2 * U, ((l[2] + b[2] + 1) / 2 - bench.n / 2) * U); });
}
let stroke = null;
function apply(h) {
  let hit = 0; const v = bench.tool === 'cut' ? 0 : 1;
  for (const [l, b] of blocks(h)) for (let z = l[2]; z <= b[2]; z++) for (let y = l[1]; y <= b[1]; y++) for (let x = l[0]; x <= b[0]; x++) { const i = at(bench.n, x, y, z); if (bench.bits[i] !== v) { bench.bits[i] = v; hit++; } }
  if (hit) { stroke.used = true; draw(); }
}
const canCut = () => bench.carve && (bench.kind === 'cube' || bench.kind === 'box');
export const hover = (x, y) => outline(canCut() ? hitAt(x, y) : null);
export function press(x, y) { // true when the press landed on the shape, so it carves instead of turning the view
  if (!canCut()) return false; const h = hitAt(x, y); if (!h || !inside(h.cell)) return false;
  stroke = {before: snap(), h, used: false}; apply(h); outline(h); return true;
}
export function drag(x, y) { // keep to the layer where the stroke began, so a drag never digs deeper
  if (!stroke || bench.door) return; const r = local(x, y), a = stroke.h.n.findIndex(Boolean), up = stroke.h.n[a] > 0, plane = stroke.h.cell[a] + ((bench.tool === 'cut') === up ? 1 : 0), t = (plane - r.origin.getComponent(a)) / r.direction.getComponent(a);
  if (!(t > 0)) return; const p = r.at(t, new V3()), cell = [p.x, p.y, p.z].map(Math.floor); cell[a] = stroke.h.cell[a];
  if (!inside(cell)) return; const from = stroke.at || stroke.h.cell, k = Math.max(...cell.map((v, i) => Math.abs(v - from[i])), 1);
  for (let i = 1; i <= k; i++) apply({cell: from.map((v, j) => Math.round(v + (cell[j] - v) * i / k)), n: stroke.h.n}); // fill gaps in a fast drag
  stroke.at = cell; outline({cell, n: stroke.h.n});
}
export function release(cancel) { if (!stroke) return; if (cancel) { bench.bits = stroke.before.bits; draw(); } else if (stroke.used) { keep(stroke.before); bench.changed(); } stroke = null; if (phone) hide(); }
export const leave = hide;
