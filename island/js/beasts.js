// Monsters from the character creator: a glitch with a body of its own. The rules stay those of the glitch it stands for (fight.js): only its look and its name are new.
// Who there is stands in cartridges/island/monsters.json, the pictures are art/<figure>.js and art/<figure>.acts.js, made by art/tools/bake_elves.cjs. A kind nobody stands for stays made of cubes.
import * as THREE from 'three';
import {time, calm, wrap} from './core.js';
import {Person, drop} from './people.js';
import {lifebar} from './glitch.js';
import {FOES} from './fight.js';
const num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d, WHERE = ['forest', 'ruin'];
export function read(o) { // what the file says, and nothing it shouldn't
  return (Array.isArray(o?.monsters) ? o.monsters : []).filter(m => m && typeof m.figure === 'string' && /^[a-z0-9-]{1,40}$/i.test(m.figure) && typeof m.name === 'string').slice(0, 40).map(m => ({figure: m.figure, name: m.name.slice(0, 30), as: [].concat(m.as).filter(k => Object.hasOwn(FOES, k)), where: [].concat(m.where || 'forest').filter(w => WHERE.includes(w)), tall: num(m.tall, .5, 4, 1), tint: /^#[0-9a-f]{6}$/i.test(m.tint) ? m.tint : '#ff8a5c', floats: m.floats === true, glows: num(m.glows, .6, 2, 1), moves: m.moves === true})).filter(m => m.as.length);
}
let list = null, busy = 0; const ready = new Map(), asked = new Set(); // ready: the ones whose pictures are here
export async function gather(where, art) { // fetched on the way there, so a player who never goes doesn't load them
  busy++; try { list ||= read(await (await fetch('cartridges/island/monsters.json')).json()); } catch (e) { list = []; console.info('No monsters:', e.message); }
  for (const m of list) if (m.where.includes(where) && !ready.has(m) && !asked.has(m)) { asked.add(m); try { const a = await art(m); if (!a.walk) throw Error('it has no walk'); a.uses = (a.uses || 0) + 1; ready.set(m, a); } catch (e) { console.info(m.name + ' stays away:', e.message); } asked.delete(m); }
  busy--;
}
export function leave(where) { for (const [m, a] of ready) if (!where || !m.where.includes(where)) { ready.delete(m); drop(a); } } // back home: the graphics card gets its room back
export function dress(f, where) { // every pack has one look for each kind
  if (f.skin !== undefined || f.pet) return; if (busy) return; /* still on their way: cubes until then */ const l = [...ready.keys()].filter(m => m.as.includes(f.kind) && m.where.includes(where)); f.skin = l.length ? l[(f.pack || f.id) * 7919 % 104729 % l.length] : null; if (f.skin) f.name = f.skin.name;
}
const WHITE = [1, .93, .86], ICE = [.45, .85, 1], GREEN = [.45, 1, .2], falling = [];
export class Beast {
  constructor(foe) {
    const m = foe.skin, p = this.p = new Person(200 + foe.id, m.name, ready.get(m), m.tint, 1, foe.x, foe.z, foe.a); this.foe = foe; this.m = m; this.flash = 0; this.fade = 0; this.speed = 0; this.tall = 1.95 * m.tall; this.root = p.root; p.warm(true); p.growT = 9; p.size(m.tall); this.at = [foe.x, foe.z]; this.bar = lifebar(foe, this.tall); this.root.add(this.bar.root);
  }
  draw(y, dt) {
    const f = this.foe, p = this.p, u = p.u, still = f.stun > 0, t = time.value; this.flash = Math.max(0, this.flash - dt * 4); this.fade = Math.min(1, this.fade + dt * 1.6);
    const v = Math.hypot(f.x - this.at[0], f.z - this.at[1]) / Math.max(dt, .001); this.at = [f.x, f.z]; this.speed += (Math.min(v, 8) - this.speed) * Math.min(1, dt * 9);
    p.pos.set(f.x, y + (this.m.floats ? .22 + (calm || still ? 0 : .09 * Math.sin(t * 2.2 + f.id)) : 0), f.z); p.root.position.copy(p.pos); p.heading += wrap(f.a - p.heading) * Math.min(1, dt * 8); if (!still) p.pose(dt, this.speed / this.m.tall, true); p.face(); const veil = f.veil || 0;
    u.fade.value = this.fade * (1 - .9 * veil); u.dim.value = this.m.glows * (veil > .3 ? .6 : 1); p.cast.castShadow = veil < .3; const [c, k] = this.flash > .02 ? [WHITE, Math.min(.4, this.flash * .45)] : still ? [ICE, .45] : f.venom ? [GREEN, .35] : [WHITE, 0]; u.wash.value.set(...c, k); this.bar.draw(veil);
  }
  act(...l) { if (this.foe.stun > 0) return; for (const id of l) if (this.p.act(id)) return true; }
  attack() { // the blow lands now, so the swing starts halfway, and it is over before the next one
    if (!this.act('strike', 'slam', 'yell')) return; const a = this.p.acting, every = Math.min(1.7, FOES[this.foe.kind][3]), whole = a.g.round ? a.secs : 24 / 11.75; a.slow = Math.max(1, whole * .7 / every); a.secs = whole / a.slow; a.t = a.secs * .3;
  }
  gone() { const p = this.p; this.bar.gone(); if (this.foe.hp > 0) return p.gone(); p.endAct(); falling.push({p, t: 0, was: p.u.fade.value}); } // beaten: it sinks down and fades
}
export function tick(dt) { for (const e of [...falling]) { e.t += dt; const k = Math.min(1, e.t / .9); e.p.fainted = true; e.p.body.scale.y = 1 - .75 * k * k; e.p.u.fade.value = e.was * (1 - k); e.p.face(); if (k >= 1) { falling.splice(falling.indexOf(e), 1); e.p.gone(); } } }
