// Ozzo, the peddler from space: lands in a small ship now and then, sells a handful of things, and leaves again. Rules, prices, looks.
// Never anything legendary, no treasures and nothing that belongs to a quest. Nothing from a save is taken on trust.
import * as THREE from 'three';
import {scene, time, calm, phone, TAU} from './core.js';
import {ground, rocks} from './island.js';
import {GOODS} from './trade.js';
import {FINDS} from './finds.js';
import {ARMS, MAIL} from './arms.js';
export const FIRST = 150, EVERY = [600, 900], STAY = 300, SPOTS = [[136, 10], [141, 22], [80, 3], [70, 47]], ROOM = 2.5; // seconds of play, and where a ship can come down
const BUNDLE = {wood: 6, crops: 6, eggs: 4, meals: 4, tools: 2, furniture: 1}, GEAR = [45, 240], own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, pick = (l, R) => l[Math.min(l.length - 1, Math.floor(R() * l.length))];
const sold = id => FINDS[id][1] < 4 && !['shine', 'odd'].includes(FINDS[id][3]); // treasures are for finding, and so are the glints that holoballs need
export const cost = w => w.kind === 'good' ? Math.ceil(GOODS[w.id][1] * BUNDLE[w.id] * 1.1) : w.kind === 'find' ? Math.max(5, Math.round(FINDS[w.id][2] * 2.2)) : GEAR[w.tier]; // never read from a save
export const amount = w => w.kind === 'good' ? BUNDLE[w.id] : 1;
export const fresh = () => ({wait: FIRST, stay: 0, spot: -1, wares: [], came: 0});
export function stock(party = [], R = Math.random) { // two bundles, two or three finds and one piece of gear, never the same twice
  const l = [], goods = Object.keys(BUNDLE), finds = r => Object.keys(FINDS).filter(id => r.includes(FINDS[id][1]) && sold(id) && !l.some(w => w.id === id)); for (let i = 0; i < 2; i++) l.push({kind: 'good', id: goods.splice(Math.floor(R() * goods.length), 1)[0]});
  l.push({kind: 'find', id: pick(finds([1, 2]), R)}); l.push({kind: 'find', id: pick(finds([3]), R)}); if (R() < .4) l.push({kind: 'find', id: pick(finds([2, 3]), R)});
  const tier = R() < .3 ? 1 : 0, mail = R() < .5, cls = pick(tier && party.length ? party : Object.keys(ARMS), R); l.push({kind: 'gear', cls, tier, mail, n: Math.floor(R() * (mail ? MAIL : ARMS)[cls][tier].length)}); return l;
}
export function clean(o) {
  const s = fresh(), num = (k, hi) => { const v = own(o, k); return typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(0, v)) : null; }; s.wait = num('wait', EVERY[1]) ?? FIRST; s.came = Math.floor(num('came', 1e6) || 0); const at = own(o, 'spot'), stay = num('stay', STAY); if (!stay || !Number.isInteger(at) || !SPOTS[at]) return s;
  for (const w of Array.isArray(own(o, 'wares')) ? o.wares.slice(0, 8) : []) { const kind = own(w, 'kind'), id = own(w, 'id'), gone = own(w, 'gone') === true ? {gone: true} : {};
    if (kind === 'good' && typeof id === 'string' && Object.hasOwn(BUNDLE, id) || kind === 'find' && typeof id === 'string' && Object.hasOwn(FINDS, id) && sold(id)) s.wares.push({kind, id, ...gone});
    else if (kind === 'gear') { const cls = own(w, 'cls'), tier = own(w, 'tier'), mail = own(w, 'mail') === true, n = own(w, 'n'); if (typeof cls === 'string' && Object.hasOwn(ARMS, cls) && (tier === 0 || tier === 1) && Number.isInteger(n) && n >= 0 && n < (mail ? MAIL : ARMS)[cls][tier].length) s.wares.push({kind, cls, tier, mail, n, ...gone}); } }
  if (s.wares.length) { s.stay = stay; s.spot = at; } return s;
}
export const LINES = ['Fell off the back of a comet. No questions, please.', 'I don’t do refunds. I do do discounts, and these are them.', 'Three moons, one parking ticket. This place is lovely.', 'Everything here is almost completely mine.', 'I had more stock, but there was a black hole. There’s always a black hole.', 'Buy something, and I’ll tell you nothing about the sun. Never mind. Buy something.', 'Local currency? My favorite kind. It’s so hopeful.'];

/* ---------- the ship and Ozzo ---------- */
let ship = null, body, oz, tray, beam, lamps = [], marks = [], fly = 0, goal = 0, spot = -1; const std = (color, o = {}) => new THREE.MeshStandardMaterial({color, roughness: .5, ...o});
function build() {
  ship = new THREE.Group(); body = new THREE.Group(); ship.add(body); const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = !phone && !mat.transparent; g.add(m); return m; }, lathe = (l, n = 48) => new THREE.LatheGeometry(l.map(p => new THREE.Vector2(...p)), n);
  const hull = std('#8d9aa8', {metalness: .75, roughness: .3}), trim = std('#c98a3f', {metalness: .8, roughness: .35}), dark = std('#2b3038', {metalness: .5});
  add(body, lathe([[0, 1.1], [.8, 1.1], [1.25, 1.22], [2.35, 1.72], [2.42, 1.82], [2.3, 1.92], [1.2, 2.3], [.95, 2.36], [0, 2.36]]), hull); add(body, new THREE.TorusGeometry(2.36, .07, 10, 64), trim, 0, 1.82).rotation.x = Math.PI / 2; add(body, new THREE.TorusGeometry(1.08, .06, 10, 48), trim, 0, 2.34).rotation.x = Math.PI / 2;
  add(body, new THREE.SphereGeometry(1, 28, 14, 0, TAU, 0, Math.PI / 2), std('#8ff0e0', {transparent: true, opacity: .32, roughness: .05, emissive: '#2fbfa8', emissiveIntensity: .5, depthWrite: false}), 0, 2.34).scale.y = .85; add(body, new THREE.CylinderGeometry(.2, .3, .5, 16), dark, 0, 2.6); add(body, new THREE.SphereGeometry(.12, 12, 8), std('#ffb45c', {emissive: '#ff9a3c', emissiveIntensity: 2.4}), 0, 2.95);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, m = std('#101418', {emissive: ['#ff8a5c', '#58e0c4', '#ffc93c'][i % 3], emissiveIntensity: 1.5}); lamps.push(m); add(body, new THREE.SphereGeometry(.12, 12, 8), m, Math.cos(a) * 1.85, 2.08, Math.sin(a) * 1.85); }
  add(body, new THREE.CylinderGeometry(.75, .75, .05, 32), std('#102a28', {emissive: '#58e0c4', emissiveIntensity: 1.6}), 0, 1.08); for (let i = 0; i < 3; i++) { const g = new THREE.Group(); const l = add(g, new THREE.CylinderGeometry(.05, .07, 1.5, 10), dark, 1.45, .62); l.rotation.z = .35; add(g, new THREE.CylinderGeometry(.22, .26, .08, 18), trim, 1.7, .02); g.rotation.y = i / 3 * TAU + Math.PI / 2 + Math.PI / 3; body.add(g); }
  beam = new THREE.Mesh(new THREE.CylinderGeometry(.7, 2.4, 1, 32, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({color: '#7dffe6', transparent: true, opacity: .18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false})); ship.add(beam);
  oz = new THREE.Group(); const cloth = std('#3f3560', {roughness: .95, side: THREE.DoubleSide}), gold = std('#d8a24a', {metalness: .7, roughness: .35}), pack = std('#7a4f33', {roughness: .9}); add(oz, lathe([[.52, 0], [.48, .25], [.36, .8], [.3, 1.25], [.34, 1.42], [.2, 1.58], [.12, 1.66]], 28), cloth); add(oz, new THREE.TorusGeometry(.515, .025, 8, 40), gold, 0, .03).rotation.x = Math.PI / 2; add(oz, new THREE.TorusGeometry(.3, .045, 10, 28), gold, 0, 1.46).rotation.x = Math.PI / 2;
  add(oz, new THREE.SphereGeometry(.25, 24, 18), std('#0c0a14', {roughness: .9}), 0, 1.78); for (const x of [-.09, .09]) add(oz, new THREE.SphereGeometry(.045, 12, 10), std('#eafff8', {emissive: '#7dffe6', emissiveIntensity: 3}), x, 1.79, .225); add(oz, new THREE.CylinderGeometry(.55, .6, .04, 36), cloth, 0, 1.94); add(oz, new THREE.ConeGeometry(.3, .55, 28), cloth, 0, 2.2).rotation.z = -.14; add(oz, new THREE.TorusGeometry(.285, .03, 8, 28), gold, 0, 1.99).rotation.x = Math.PI / 2;
  add(oz, new THREE.BoxGeometry(.62, .8, .36), pack, 0, 1.12, -.44); add(oz, new THREE.CylinderGeometry(.13, .13, .75, 16), std('#b4553f', {roughness: .9}), 0, 1.62, -.44).rotation.z = Math.PI / 2; add(oz, new THREE.SphereGeometry(.09, 12, 10), std('#ffcf7a', {emissive: '#ffb347', emissiveIntensity: 2.6}), .42, 1.2, -.44); add(oz, new THREE.SphereGeometry(.14, 14, 10), gold, -.42, .95, -.42);
  for (const s of [-1, 1]) { const a = add(oz, new THREE.CylinderGeometry(.06, .1, .62, 12), cloth, s * .34, 1.18, .24); a.rotation.set(-1.1, 0, s * .25); }
  tray = new THREE.Group(); add(tray, new THREE.CylinderGeometry(.62, .52, .06, 32), std('#22403c', {metalness: .4, emissive: '#2fbfa8', emissiveIntensity: .35})); add(tray, new THREE.TorusGeometry(.62, .025, 8, 40), gold).rotation.x = Math.PI / 2;
  for (const [x, z, geo, c, e] of [[-.32, .05, new THREE.OctahedronGeometry(.13), '#ff5a86', .7], [.02, .2, new THREE.SphereGeometry(.1, 16, 12), '#ffc93c', .2], [.33, .08, new THREE.TorusGeometry(.1, .035, 10, 24), '#6fc3ff', .5], [-.08, -.2, new THREE.BoxGeometry(.17, .17, .17), '#ff8a5c', .15], [.24, -.22, new THREE.ConeGeometry(.09, .25, 16), '#8f7bff', .5]]) marks.push(add(tray, geo, std(c, {emissive: c, emissiveIntensity: e}), x, .19, z));
  tray.position.set(0, 1.02, .95); oz.add(tray); oz.position.set(0, 0, 3.3); ship.add(oz); ship.visible = false; scene.add(ship);
}
const base = new THREE.Vector3(), stones = []; export const near = p => goal && fly > .97 ? Math.hypot(oz.getWorldPosition(tip).x - p.x, tip.z - p.z) : Infinity; const tip = new THREE.Vector3(); export const where = () => { oz.getWorldPosition(tip); return tip; }, here = () => !!goal && fly > .97, about = () => !!ship?.visible;
export function land(i, quick) { if (!ship) build(); spot = i; goal = 1; fly = quick ? 1 : 0; const [x, z] = SPOTS[i], a = Math.atan2(102 - x, 9 - z); base.set(x, Math.max(...[0, 1, 2, 3, 4, 5].map(n => ground(x + Math.cos(n * TAU / 6) * 1.7, z + Math.sin(n * TAU / 6) * 1.7))), z); ship.rotation.y = a; const u = x + Math.sin(a) * 3.3, v = z + Math.cos(a) * 3.3; oz.position.y = ground(u, v) - base.y; stones.push([x, z, 2.1], [u, v, .55], [u + Math.sin(a) * .95, v + Math.cos(a) * .95, .5]); rocks.push(...stones); ship.visible = true; move(0); }
export function leave() { goal = 0; }
export function move(dt) { // six seconds down, six seconds up
  if (!ship?.visible) return; fly = Math.min(1, Math.max(0, fly + (goal ? dt : -dt) / 6)); if (!goal && !fly) { ship.visible = false; for (const s of stones.splice(0)) { const i = rocks.indexOf(s); if (i >= 0) rocks.splice(i, 1); } return; }
  const k = 1 - fly, h = k * k * 42, t = calm ? 0 : time.value, up = k * k * 26; ship.position.copy(base); body.position.set(up * .8, h, -up); body.rotation.set(Math.sin(t * 2.1) * .06 * Math.min(1, k * 4) - k * .3, t * .6 * Math.min(1, k * 3), Math.sin(t * 1.7) * .06 * Math.min(1, k * 4)); beam.visible = k > .01 && k < .55; beam.position.set(up * .8, h + 1, -up); beam.scale.y = h + 1.2;
  const o = Math.max(0, Math.min(1, (fly - .85) / .13)); oz.visible = o > 0; oz.scale.setScalar(Math.max(.001, o)); oz.rotation.y = Math.sin(t * .5) * .12; tray.position.y = 1.02 + Math.sin(t * 1.6) * .03; marks.forEach((m, i) => { m.rotation.y = t * .8 + i; }); lamps.forEach((m, i) => { m.emissiveIntensity = .5 + 2 * Math.max(0, Math.sin(t * 4 - i * .63)); });
}
