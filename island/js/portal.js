// The old ring on the north shore, and its four keys. Nothing in the game explains it. If you're reading this to find out: rolling around is more fun.
import * as THREE from 'three';
import {time, calm, TAU} from './core.js';
import {tale} from './tale.js';
export const KEYS = {bronze: ['Bronze portal key', '#c98147'], silver: ['Silver portal key', '#dfe6ee'], gold: ['Gold portal key', '#ffc93c'], diamond: ['Diamond portal key', '#c8f6ff']};
export const NAMES = Object.keys(KEYS), READY = true; // READY: is there anything on the other side yet? The last key waits for it
export const DUE = {bronze: 25, silver: 5, gold: 3, diamond: 1}; // shiny things looked at, quests finished, caves cleared, gatekeepers beaten
export const fresh = () => ({have: {}, open: false, met: false, beat: 0}); // met: the gatekeeper has come out of the ring. beat: how often it was beaten
export const awaits = p => READY && p.met && !p.beat; // it stands behind the ring until somebody wins
export const comes = p => READY && !p.met && NAMES.slice(0, 3).every(k => p.have[k]); // the other three have been found
export function clean(o) { const p = fresh(); if (!o || typeof o !== 'object') return p; for (const k of NAMES) if (o.have && typeof o.have === 'object' && Object.hasOwn(o.have, k) && o.have[k] === true) p.have[k] = true; p.open = READY && o.open === true && NAMES.every(k => p.have[k]); p.met = o.met === true && NAMES.slice(0, 3).every(k => p.have[k]); p.beat = p.met && Number.isInteger(o.beat) && o.beat > 0 ? Math.min(1e6, o.beat) : 0; return p; }
export const due = (p, k, n) => !p.have[k] && n >= DUE[k] && (k !== 'diamond' || READY);
export const count = p => NAMES.filter(k => p.have[k]).length;
// Once found they are "quest items" with a name and a picture, and not a word about the ones still missing or where to look. They belong to the whole island
// and the stranded one looks after them, whoever found them and whoever is being played. They are not in the collection, so nobody can sell, give or show them.
export const quiet = s => s.replace(/ found a (bronze|silver|golden|diamond) key\. Nobody knows what it’s for\.$/, (_, k) => ` found the ${k === 'golden' ? 'gold' : k} portal key.`); // the story as older saves wrote it down
const RUMORS = tale.others.rumors;
export const rumor = (name, i) => { let h = i; for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0; return RUMORS[h % RUMORS.length]; };
export function ringSays(p, last) { // what somebody sees when they walk up to it. The last line depends on who is looking
  const n = count(p), l = ['A ring of old metal, taller than anybody here, standing in the grass as if it grew there. It’s cold, and nothing on it moves.', 'There are four keyholes along its foot. One is the color of bronze, one of silver, one of gold. The last is clear as glass.']; if (n) l.push(`${n === 1 ? 'One keyhole is' : n === 2 ? 'Two keyholes are' : n === 3 ? 'Three keyholes are' : 'All four keyholes are'} filled. A line of light runs ${['', 'a quarter of the way', 'halfway', 'most of the way', 'all the way'][n]} around, and ${n === 4 ? 'the air inside the ring begins to turn' : 'stops'}.`); if (n === 3) l.push(p.have.diamond ? '' : 'The clear keyhole is still empty.'); if (awaits(p)) l.push(p.have.diamond ? 'Behind the ring stands the Gatekeeper. It lets you pass, since you hold all four keys, but it hasn’t taken its eyes off you.' : 'Behind the ring stands the Gatekeeper, and something clear as glass is shining on its chest.');
  l.push(last); return l.filter(Boolean);
}
const dark = () => new THREE.MeshStandardMaterial({color: '#55606a', metalness: .75, roughness: .42}), lit = (c, k) => new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k)}), R = 2.7;
export class Ring {
  constructor(scene, x, y, z) {
    const g = this.root = new THREE.Group(), m = dark(), add = (geo, mat, px, py, pz, s) => { const q = new THREE.Mesh(geo, mat); q.position.set(px, py, pz); if (s) q.scale.set(...s); q.castShadow = q.receiveShadow = true; g.add(q); return q; }, box = new THREE.BoxGeometry(1, 1, 1);
    add(new THREE.TorusGeometry(R, .3, 14, 72), m, 0, R + .55, 0); add(new THREE.TorusGeometry(R - .36, .07, 8, 72), m, 0, R + .55, 0); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, q = add(box, m, Math.cos(a) * (R + .12), R + .55 + Math.sin(a) * (R + .12), 0, [.55, .34, .78]); q.rotation.z = a; }
    add(box, m, 0, .28, 0, [4, .7, 1.5]); add(box, m, 0, .02, 0, [5, .4, 2.1]); this.holes = NAMES.map((k, i) => { const at = (i - 1.5) * .85, base = add(new THREE.CylinderGeometry(.27, .3, .1, 24).rotateX(TAU / 4), new THREE.MeshStandardMaterial({color: KEYS[k][1], metalness: .5, roughness: .35, emissive: KEYS[k][1], emissiveIntensity: .12}), at, .38, .78), slot = add(box, lit('#05080b', 1), at, .36, .84, [.07, .2, .04]); return {base, slot}; });
    this.arcs = NAMES.map((k, i) => { const a = new THREE.Mesh(new THREE.TorusGeometry(R - .02, .06, 8, 32, TAU / 4 - .06), lit(KEYS[k][1], 1.9)); a.position.set(0, R + .55, .31); a.rotation.z = -TAU / 4 + i * TAU / 4 + .03; a.visible = false; g.add(a); return a; }); this.pool = new THREE.Mesh(new THREE.CircleGeometry(R - .3, 64), new THREE.ShaderMaterial({transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: {time}, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float time;varying vec2 u;void main(){float r=length(u),a=atan(u.y,u.x),t=time*' + (calm ? '0.' : '1.') + ',s=.5+.5*sin(a*4.+r*11.-t*1.6),q=.5+.5*sin(a*7.-r*17.+t*2.3);vec3 c=mix(vec3(.02,.06,.16),vec3(.3,.8,1.3),s*q*(1.-r*.6))+vec3(1.4,1.1,.6)*pow(r,14.);gl_FragColor=vec4(c,.93);}'})); this.pool.position.y = R + .55; this.pool.visible = false; this.pool.renderOrder = 3; g.add(this.pool); g.position.set(x, y, z); scene.add(g);
  }
  tick(p) { this.pool.visible = count(p) === 4; NAMES.forEach((k, i) => { const on = !!p.have[k]; this.arcs[i].visible = on; this.holes[i].base.material.emissiveIntensity = on ? 1.1 + (calm ? 0 : .3 * Math.sin(time.value * 2 + i)) : .12; }); }
}
