// What lies under the ship's floor: rooms like the ones in the cave, but built, and with glitches leaking in all the time. Rules first, then how it looks.
import * as THREE from 'three';
import {time, calm} from './core.js';
import {dig} from './cave.js';
import {FLOOR, spotOf} from './rooms.js';
import {bend, strip, nook} from './ship.js';
import {foe, mother, stiffen, braced} from './fight.js';
export const DEEP = { // look: the name, the light, the metal. leak: seconds between the glitches that keep coming
  engine: {looks: [['Engine underdeck', '#6df0cf', '#445862'], ['Coolant tunnels', '#57c7ff', '#435564'], ['Frost lines', '#c3e6ff', '#4c5968']], boss: 'reactor', leak: 38},
  server: {looks: [['The server room', '#9fb6ff', '#49536a']], boss: 'mother', leak: 50}, // on the Storage Ship: only once, and again for whoever likes a hard fight
};
const MOST = 13;
export function open(kind, rand = Math.random, size = 1, lvl = 1, top = lvl + 2) { const d = DEEP[kind], c = dig(rand, size, lvl, d); c.metal = kind; c.lit = lamps; c.leak = d.leak; c.every = d.leak; c.leaks = 0; c.size = size; for (const f of c.foes) if (!f.boss) { f.dmg /= .8; stiffen(f, size); } else if (f.kind === 'reactor') braced(f, lvl);
  if (kind === 'server') { c.lit = racks; const i = c.foes.findIndex(f => f.kind === 'mother'), f = c.foes[i], r = c.rooms.find(r => r.kind === 'boss'), [x, z] = spotOf(r.i, r.k); c.foes[i] = mother(top, f.x, f.z, f.pack); c.heart = [x, z - 6.4]; c.tiles.posts.push([x, z - 6.4, 1.5]); }
  c.skin = hull; nook(c.tiles); return c;
}
export function seep(c, b, at, lvl, dt, rand = Math.random) { // new ones come through somewhere out of sight, never in a fight, and never once the source is quiet. Gives the place back when it happens
  if (c.won || b.on || (c.leak -= dt) > 0) return null; c.leak = c.every; if (b.foes.length >= MOST) return null; const l = c.rooms.filter(r => r.kind === 'guard' || r.kind === 'cache').map(r => [...spotOf(r.i, r.k)]).filter(([x, z]) => Math.hypot(x - at.x, z - at.z) > 13 && !b.foes.some(f => Math.hypot(f.x - x, f.z - z) < 6)); if (!l.length) return null;
  const [x, z] = l[Math.floor(rand() * l.length)], id = 200 + c.leaks++; for (let i = 0; i < 2; i++) { const f = foe(rand() < .3 ? 'shard' : 'flicker', lvl, x + (i ? 1.1 : -1.1), z, id); b.foes.push(stiffen(f, c.size)); } return [x, z];
}

/* ---------- how it looks ---------- */
const o = new THREE.Object3D(), can = new THREE.CylinderGeometry(.5, .5, 1, 20), box = new THREE.BoxGeometry(1, 1, 1);
export function lamps(c, light) { // tanks with rings of light around them
  const n = c.lamps.length, body = new THREE.InstancedMesh(can, new THREE.MeshStandardMaterial({color: '#59666e', roughness: .38, metalness: .7}), Math.max(1, n)), glow = new THREE.InstancedMesh(can, light, Math.max(1, n * 3)); let k = 0;
  c.lamps.forEach(([x, z, s], i) => { const h = 1.5 + s * .9; o.rotation.set(0, 0, 0); o.position.set(x, FLOOR + h / 2, z); o.scale.set(.86, h, .86); o.updateMatrix(); body.setMatrixAt(i, o.matrix); for (const y of [.18, .5, .82]) { o.position.y = FLOOR + h * y; o.scale.set(.92, .09, .92); o.updateMatrix(); glow.setMatrixAt(k++, o.matrix); } }); body.count = n; glow.count = k; body.castShadow = true; body.frustumCulled = glow.frustumCulled = false; return [body, glow];
}
export function racks(c, light) { // servers with rows of small lights, and the big one behind the boss
  const l = [...c.lamps.map(([x, z, s]) => [x, z, 1, 2.1 + s * .6, .8]), ...[-1.35, 0, 1.35].map((d, i) => [c.heart[0] + d, c.heart[1], 1.2, i === 1 ? 4.4 : 3.4, 1.2])], n = l.length, body = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({color: '#2b323c', roughness: .35, metalness: .7}), n), glow = new THREE.InstancedMesh(box, light, n * 5);
  l.forEach(([x, z, w, h, d], i) => { o.rotation.set(0, 0, 0); o.position.set(x, FLOOR + h / 2, z); o.scale.set(w, h, d); o.updateMatrix(); body.setMatrixAt(i, o.matrix); for (let k = 0; k < 5; k++) { const part = .3 + .6 * Math.abs(Math.sin(i * 3.1 + k * 1.7)); o.position.set(x - w * (1 - part) * .42, FLOOR + h * (.16 + k * .17), z); o.scale.set(w * part * .84, .07, d + .06); o.updateMatrix(); glow.setMatrixAt(i * 5 + k, o.matrix); } }); body.castShadow = true; body.frustumCulled = glow.frustumCulled = false; return [body, glow];
}
const round = (d, y, r, n = 10) => Array.from({length: n + 1}, (_, i) => [d - r * Math.cos(i / n * 6.2832), y + r * Math.sin(i / n * 6.2832)]);
const SIDE = [[-.2, -.12], [-.2, .08], [-.13, .16], [-.13, 1.12], [.02, 1.36], [.12, 1.36], [.2, 1.24], [.2, -2]];
function grating() { // one tile of grate, two metres wide: a frame, long bars and a few across
  const P = [], N = [], I = [], put = (x, y, z, w, h, d) => { const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), s = P.length / 3; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (const i of g.index.array) I.push(s + i); g.dispose(); };
  for (const s of [-1, 1]) { put(s * .955, -.08, 0, .09, .16, 2); put(0, -.08, s * .955, 1.82, .16, .09); } for (let i = -3; i <= 3; i++) put(i * .24, -.07, 0, .075, .12, 1.82); for (const z of [-.45, 0, .45]) put(0, -.09, z, 1.82, .06, .05);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export function hull(c, tinted, light) { // a cold place full of pipes: they run along the walls, over them, and through the dark space under the grate one walks on
  const T = c.tiles, floor = [...T.all()].map(([i, k]) => [i, k]), walls = floor.flatMap(([i, k]) => [[0, -1], [1, 0], [0, 1], [-1, 0]].filter(([a, b]) => !T.at(i + a, k + b)).map(([a, b]) => [i, k, a, b])), own = new THREE.Color(), steel4 = new THREE.Color(c.look[2]), bare = new THREE.Color(), out = [], shade = (x, z, n, k = 1) => tinted(x, z, n, k).lerp(bare.copy(steel4).multiplyScalar(1.25 * k), .5) /* cold steel, with only a little of the light's color */, rnd = i => { const s = Math.sin(i * 57.3 + 2.7) * 43758.5453; return s - Math.floor(s); };
  const steel = new THREE.MeshStandardMaterial({roughness: .42, metalness: .55}), wall = new THREE.MeshStandardMaterial({roughness: .5, metalness: .45, vertexColors: true}), pipe = new THREE.MeshStandardMaterial({roughness: .3, metalness: .6, vertexColors: true});
  const G = new THREE.InstancedMesh(grating(), steel, floor.length), D = new THREE.InstancedMesh(box, steel, floor.length), U = new THREE.InstancedMesh(can, steel, floor.length * 4), S = new THREE.InstancedMesh(box, light, floor.length); let u = 0, s = 0;
  const tube = (x, y, z, r, len, side, k) => { o.position.set(x, y, z); o.rotation.set(side ? 0 : Math.PI / 2, 0, side ? Math.PI / 2 : 0); o.scale.set(r * 2, len, r * 2); o.updateMatrix(); U.setMatrixAt(u, o.matrix); U.setColorAt(u++, shade(x, z, 3, k)); };
  floor.forEach(([i, k], n) => { const [x, z] = spotOf(i, k), odd = (i + k) & 1; o.scale.set(1, 1, 1); o.rotation.set(0, odd ? Math.PI / 2 : 0, 0); o.position.set(x, FLOOR, z); o.updateMatrix(); G.setMatrixAt(n, o.matrix); G.setColorAt(n, shade(x, z, n, 1.25)); o.rotation.set(0, 0, 0); o.position.set(x, FLOOR - 2, z); o.scale.set(2.02, .1, 2.02); o.updateMatrix(); D.setMatrixAt(n, o.matrix); D.setColorAt(n, shade(x, z, n, .22));
    const a = ((i % 3) + 3) % 3, b = ((k % 4) + 4) % 4; if (!a) { tube(x, FLOOR - .62, z, .34, 2, false, 1.7); if (!(b % 2)) tube(x, FLOOR - .62, z, .42, .24, false, 2.2); } else if (a === 1) tube(x + .3, FLOOR - 1, z, .15, 2, false, 1.5); if (b === 1) tube(x, FLOOR - 1.35, z, .28, 2, true, 1.4);
    if (b === 3) { o.rotation.set(0, 0, 0); o.position.set(x, FLOOR - 1.88, z); o.scale.set(2, .06, .16); o.updateMatrix(); S.setMatrixAt(s++, o.matrix); } }); U.count = u; S.count = s;
  const lines = walls.map(w => bend(T, w)), wide = walls.map(w => bend(T, w, 1)), at = (q, k, warm = 0) => { const [x, z] = lines[q][Math.floor(lines[q].length / 2)]; return own.copy(shade(x, z, q, k)).lerp(FROST, warm); };
  out.push(strip(lines, SIDE, wall, (q, f) => at(q, f < 2 ? .75 : f > 5 ? .5 : 1.15 + .25 * rnd(q))), strip(lines, round(-.24, .42, .085), pipe, q => at(q, 1.3, .25)), strip(lines, round(-.22, .66, .055), pipe, q => at(q, .9)), strip(wide, round(.62, 1.12, .3, 12), pipe, q => at(q, 1.15, .18)), strip(wide, round(.42, 1.62, .13), pipe, q => at(q, 1.5, .3)), strip(wide, round(.7, .3, .24), pipe, q => at(q, .7)), strip(lines, [[-.14, .92], [-.17, .94], [-.17, .98], [-.14, 1]], light2(light), () => WHITE));
  const J = new THREE.InstancedMesh(can, steel, walls.length * 2); let j = 0; walls.forEach(([i, k, a, b], q) => { if (!T.at(i - b, k + a) || !T.at(i + b, k - a) || T.at(i + a - b, k + b + a) || T.at(i + a + b, k + b - a) || q % 2) return; const [x, z] = spotOf(i, k); for (const [d, y, r, l] of [[.62, 1.12, .37, .2], [.42, 1.62, .18, .14]]) { o.position.set(x + a * (1 + d), FLOOR + y, z + b * (1 + d)); o.rotation.set(a ? Math.PI / 2 : 0, 0, a ? 0 : Math.PI / 2); o.scale.set(r * 2, l, r * 2); o.updateMatrix(); J.setMatrixAt(j, o.matrix); J.setColorAt(j++, shade(x, z, q, 1.6)); } }); J.count = j;
  for (const m of out) m.castShadow = m.receiveShadow = true; for (const m of [G, D, U, J]) m.receiveShadow = true; J.castShadow = true; out.push(G, D, U, S, J); for (const m of out) m.frustumCulled = false; return out;
}
const FROST = new THREE.Color('#cfe4f2'), WHITE = new THREE.Color('#ffffff'), light2 = m => { const q = m.clone(); q.vertexColors = true; return q; };
export function hatchway(color = '#7dffb8') { // the way down, in the floor of the engine room: a torn grating with light coming up
  const g = new THREE.Group(), metal = new THREE.MeshStandardMaterial({color: '#39444d', roughness: .4, metalness: .6}), lit = new THREE.MeshBasicMaterial({color: new THREE.Color(color).multiplyScalar(1.5)}), put = (m, x, y, z, w, h, d) => { const q = new THREE.Mesh(box, m); q.position.set(x, y, z); q.scale.set(w, h, d); q.castShadow = true; g.add(q); return q; };
  put(lit, 0, .03, 0, 1.5, .04, 1.5); for (const s of [-1, 1]) { put(metal, s * .88, .1, 0, .24, .2, 2); put(metal, 0, .1, s * .88, 2, .2, .24); } for (const x of [-.45, 0, .45]) put(metal, x, .08, 0, .07, .06, 1.5); const lid = put(metal, 1.25, .5, -.2, .1, 1.5, 1.6); lid.rotation.z = -.5; return g;
}
