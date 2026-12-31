// Fighting, as plain rules: who hits whom, and how hard. No pictures here, no Claude. Nobody dies: whoever is beaten wakes up at home.
export const STATS = { // hp, damage, seconds between hits, how far they reach
  ranger: [90, 10, .9, 10], cleric: [100, 8, 1.1, 7], warrior: [140, 14, 1, 2.9], wizard: [75, 13, 1.3, 9], paladin: [125, 11, 1, 2.9], rogue: [85, 9, .6, 2.8],
};
const hit = (name, cd, does, o) => ({name, cd, does, kind: 'hit', mult: 1, n: 1, times: 1, stun: 0, dash: false, ...o}), blast = (name, cd, does, o) => ({name, cd, does, kind: 'blast', mult: 1, r: 3.2, stun: 0, self: false, ...o}), heal = (name, cd, does, o) => ({name, cd, does, kind: 'heal', all: false, amount: 40, ...o}), guard = (name, cd, does, o) => ({name, cd, does, kind: 'guard', all: false, amount: 25, secs: 6, taunt: false, hide: false, ...o});
export const ARMOR = {warrior: .7, paladin: .7, rogue: .72}; // whoever fights up close can take more
export const SKILLS = {
  ranger: [hit('Volley', 7, 'Hits three at once', {n: 3, mult: 1.3}), hit('Snare', 10, 'Holds one still', {mult: .5, stun: 4}), hit('Eagle shot', 11, 'One very big hit', {mult: 3.2})],
  cleric: [heal('Mend', 6, 'Heals whoever needs it most', {amount: 45}), heal('Blessing', 14, 'Heals everybody', {all: true, amount: 28}), blast('Bright light', 10, 'Stuns all around you', {self: true, r: 5, mult: 1.4, stun: 1.6})],
  warrior: [blast('Cleave', 6, 'Hits all around you', {self: true, r: 3.8, mult: 1.6}), hit('Charge', 9, 'Rushes in and stuns', {dash: true, mult: 1.8, stun: 1.5}), guard('Shout', 13, 'Draws them to you, and toughens you up', {taunt: true, amount: 40})],
  wizard: [blast('Fireball', 7, 'Burns a whole group', {mult: 2.1}), blast('Frost', 12, 'Freezes a whole group', {mult: .5, stun: 3, r: 4}), hit('Lightning', 9, 'Jumps between three', {n: 3, mult: 1.6})],
  paladin: [hit('Smite', 6, 'A heavy, shining hit', {mult: 2.3}), guard('Shield wall', 14, 'Shields everybody', {all: true, amount: 28}), heal('Kind hands', 12, 'Heals whoever needs it most', {amount: 40})],
  rogue: [hit('Backstab', 7, 'A very big hit from close by', {mult: 3.4}), hit('Flurry', 9, 'Four quick hits', {mult: .9, times: 4}), guard('Smoke', 13, 'They lose sight of you', {hide: true, amount: 0, secs: 4})],
};
// From level 10 on everybody has one big spell more. It takes minutes to come back, also between fights
export const HEROIC = 10, HERO = {
  ranger: {name: 'Call pet glitch', cd: 150, does: 'A tame glitch fights for you for 15 seconds', kind: 'pet', secs: 15, mult: 1.25},
  cleric: {name: 'Resurrect all', cd: 300, does: 'Everybody who has fallen gets up with 75% health', kind: 'raise', part: .75},
  warrior: {name: 'Unbreakable', cd: 180, does: 'Nothing hurts you for 15 seconds, and they all go for you', kind: 'iron', secs: 15},
  wizard: {name: 'Meteor shower', cd: 120, does: 'Five meteors hit every glitch in the area', kind: 'rain', n: 5, every: .7, mult: 1.5, r: 7},
  paladin: {name: 'Mass regeneration', cd: 180, does: 'Heals your whole group for 12 seconds', kind: 'regen', secs: 12, part: .045},
  rogue: {name: 'Poison cloud', cd: 180, does: 'Blinds and poisons them all. For 15 seconds they can’t attack you', kind: 'cloud', secs: 15, r: 12, mult: .4, miss: .3},
}; for (const k in HERO) HERO[k].hero = true;
export const skill = (f, i) => i < 3 ? SKILLS[f.cls][i] : f.lvl >= HEROIC ? HERO[f.cls] : null;
export const FOES = { // hp, damage, seconds between hits, reach, speed, experience, coins
  flicker: ['Flicker', 88, 12, 1.1, 1.9, 3.3, 5, 1], shard: ['Shard', 116, 14, 1.8, 8, 2.2, 8, 2], lump: ['Lump', 323, 35, 2.1, 2.4, 1.6, 14, 4],
  stalker: ['Stalker', 118, 14, 1.05, 2.1, 4.3, 9, 3], thorn: ['Thorn', 104, 13, 1.9, 8.5, 2.3, 9, 3], antler: ['Great Antler', 390, 34, 2.2, 2.7, 2.7, 22, 7], // these live on the forest island
  tangle: ['The Tangle', 1554, 29, 1.9, 3.2, 2, 90, 30], echo: ['The Echo', 1406, 20.3, 1.6, 9, 2.4, 90, 30], freeze: ['The Big Freeze', 1739, 34.8, 2.6, 3.4, 1.5, 110, 40],
  warden: ['The Root Warden', 2350, 33, 2.2, 3.4, 1.5, 150, 60], choir: ['The Choir', 2050, 19, 1.6, 9, 2.1, 150, 60], horned: ['The Horned King', 2200, 34, 2.3, 3.4, 2.6, 160, 60], // under the ruin
  reactor: ['The Runaway Core', 2050, 33, 2.1, 3.4, 1.7, 150, 60], // under the ship's engine room
  mother: ['The Mother of all Glitches', 2700, 32, 2.2, 3.8, 1.9, 320, 150], // in the server room of the Storage Ship: the last one
  turret: ['Ball cannon', 700, 30, 2, 0, 0, 14, 4], goalie: ['The Last Goalie', 2600, 32, 2, 0, 0, 170, 60], // under the holoball court: they only shoot balls, see pit.js
  keeper: ['The Gatekeeper', 2300, 34, 2.2, 3.6, 2.2, 170, 60], // comes out of the old ring
};
export const BOSSES = ['tangle', 'echo', 'freeze'], LORDS = ['warden', 'choir', 'horned'], GREAT = [...LORDS, 'keeper', 'reactor', 'mother', 'goalie'], up = (v, lvl, k) => v * (1 + k * (lvl - 1));
const reach4 = f => STATS[f.cls][3];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export function fighter(name, cls, lvl, me = false) { const [hp] = STATS[cls], max = Math.round(up(hp, lvl, .1)); return {name, cls, lvl, me, x: 0, z: 0, max, hp: max, shield: 0, shieldT: 0, hidden: 0, taunt: 0, t: .3, cd: [0, 0, 0, 0], iron: 0, regen: 0, down: false, hurtAt: -99, focus: null}; }
let ids = 1; export function foe(kind, lvl, x, z, pack = 0) { const [name, hp, dmg, , , speed] = FOES[kind], max = Math.round(up(hp, lvl, .16)); return {id: ids++, kind, name, lvl, pack, boss: BOSSES.includes(kind) || GREAT.includes(kind), x, z, home: [x, z], max, hp: max, dmg: up(dmg, lvl, .12), speed, t: .6 + Math.random(), stun: 0, awake: false, a: Math.random() * 6.28, wander: Math.random() * 4, special: 6}; }
// Hard Mode, for a dungeon somebody has beaten: how much more health its glitches have, and how much harder they hit. Measured with full groups: rare gear and charms win about every second time, all legendary nearly always
export const SOON = .4; // in the chain under the holoball court healing comes back this much sooner
export const HARDER = {cave: [1.75, 1.7], ruin: [1.55, 1.55], engine: [1.4, 1.4], server: [1.3, 1.25], pit: [1.7, 2.4]}, harden = (f, [hp, dmg]) => { f.hard = true; f.max = Math.round(f.max * hp); f.hp = Math.round(f.hp * hp); f.dmg *= dmg; return f; };
export class Battle { // out: what happened since it was last read, for the pictures and the sounds
  constructor({free = () => true, rand = Math.random, leash = 24, sight = 8.5, rest = .07} = {}) { Object.assign(this, {free, rand, leash, sight, rest, fighters: [], foes: [], shots: [], marks: [], pets: [], rains: [], out: [], time: 0, quiet: 99}); }
  get on() { return this.foes.some(f => f.awake); }
  say(e) { this.out.push(e); }
  up() { return this.fighters.filter(f => !f.down); }
  strike(by, f, amount) { // somebody hits a foe
    if (f.hp <= 0) return; if (!by.ball) { if (f.safe) return; if (f.shell) amount *= f.shell; } /* under the holoball court only the balls really hurt them */ const crit = this.rand() < (by.cls === 'rogue' ? .2 : .08), d = Math.max(1, Math.round(amount * (crit ? 1.7 : 1) * (.9 + .2 * this.rand()))), n = Math.min(d, f.hp); by.dealt = (by.dealt || 0) + n; f.hp -= d; this.wake(f); this.say({what: 'hit', by, f, d, n, crit}); if (f.hp <= 0) { this.foes.splice(this.foes.indexOf(f), 1); this.say({what: 'kill', by, f}); }
  }
  wake(f) { for (const o of this.foes) if (!o.awake && (o === f || o.pack === f.pack && dist(o, f) < 14)) { o.awake = true; this.say({what: 'wake', f: o}); } }
  wound(f, d, by) { if (f.down) return; f.hurtAt = this.time; if (f.dodge > 0 && this.rand() < f.dodge) return this.say({what: 'wound', f, d: 0, by, missed: true}); if (f.iron > 0) return this.say({what: 'wound', f, d: 0, by, blocked: Math.round(d), from: f}); d = Math.max(1, Math.round(d * (ARMOR[f.cls] || 1) * (f.mail || 1) * (.85 + .3 * this.rand()))); const s = Math.min(f.shield, d); f.shield -= s; d -= s; f.hp = Math.max(0, f.hp - d); this.say({what: 'wound', f, d, by, blocked: s, from: f.shieldBy}); if (!f.hp) { f.down = true; f.focus = null; this.say({what: 'down', f}); } }
  mend(by, f, amount) { const d = Math.min(f.max - f.hp, Math.round(amount * (by?.care || 1))); f.hp += d; this.say({what: 'heal', by, f, d}); }
  lift(by, f, amount) { f.down = false; f.hp = Math.min(f.max, Math.max(Math.round(f.max * .35), Math.round(amount * (by?.care || 1)))); f.t = .5; f.shield = 0; this.say({what: 'raise', by, f}); } // up again, with some health
  power(f) { return up(STATS[f.cls][1], f.lvl, .13) * (f.arm || 1); } // arm: a better weapon. mail, in wound: better armor
  near(f, r) { return this.foes.filter(o => !o.safe && dist(o, f) <= r).sort((a, b) => (b === f.focus) - (a === f.focus) || b.awake - a.awake || dist(a, f) - dist(b, f)); }
  hero(f, s, done) { // the big spells
    const foes = this.foes.filter(o => o.awake); if (s.kind === 'raise') { const l = this.lone ? [] : this.fighters.filter(o => o.down); if (!l.length) return false; done(); for (const o of l) { o.down = false; o.hp = Math.round(o.max * s.part); o.t = .5; o.shield = 0; this.say({what: 'raise', by: f, f: o}); } return true; }
    if (!foes.length) return false; if (s.kind === 'iron') { done(); f.iron = f.taunt = s.secs; f.hidden = 0; return true; } if (s.kind === 'regen') { const lost = this.chain ? this.fighters.filter(o => o.down) : []; if (!lost.length && !this.up().some(o => o.hp < o.max)) return false; done(); for (const o of lost) this.lift(f, o, 0); for (const o of this.up()) { o.regen = s.secs; o.regenT = 0; o.regenBy = f; } return true; }
    const o = this.near(f, 14).filter(o => o.awake)[0]; if (!o) return false; if (s.kind === 'cloud') { done(); f.hidden = s.secs; f.hurtAt = -99; f.taunt = 0; this.say({what: 'cloud', f, r: s.r}); for (const o of foes) if (dist(o, f) <= s.r + 2) { o.blind = s.secs; o.venom = {t: s.secs, by: f, d: this.power(f) * s.mult, next: 1}; } return true; }
    if (s.kind === 'rain') { done(); this.rains.push({by: f, s, o, x: o.x, z: o.z, n: s.n, t: .5}); return true; }
    if (s.kind === 'pet') { done(); const a = Math.atan2(o.x - f.x, o.z - f.z), p = foe('stalker', f.lvl, f.x + Math.sin(a), f.z + Math.cos(a)); Object.assign(p, {pet: true, awake: true, owner: f, life: s.secs, t: .4, a, mult: s.mult}); this.pets.push(p); this.say({what: 'pet', f, o: p}); return true; } return false;
  }
  spells(dt) { // what the big ones do while they last
    for (const f of this.fighters) { f.iron = Math.max(0, f.iron - dt); if (f.regen > 0) { f.regen -= dt; if (f.down) f.regen = 0; else if ((f.regenT -= dt) <= 0) { f.regenT += 1; this.mend(f.regenBy, f, f.max * HERO.paladin.part); } } }
    for (const o of [...this.foes]) { if (o.blind > 0) o.blind -= dt; const v = o.venom; if (v) { v.t -= dt; if ((v.next -= dt) <= 0) { v.next += 1; this.strike(v.by, o, v.d); } if (v.t <= 0) o.venom = null; } }
    for (const r of [...this.rains]) if ((r.t -= dt) <= 0) { if (r.o.hp > 0) { r.x = r.o.x; r.z = r.o.z; } r.t += r.s.every; const a = this.rand() * 6.28, q = this.rand() * 2.5; this.say({what: 'meteor', f: r.by, x: r.x + Math.cos(a) * q, z: r.z + Math.sin(a) * q, r: r.s.r}); for (const o of this.foes.filter(o => o.awake && dist(o, r) <= r.s.r)) this.strike(r.by, o, this.power(r.by) * r.s.mult); if (--r.n <= 0) this.rains.splice(this.rains.indexOf(r), 1); }
    for (const p of [...this.pets]) { p.life -= dt; if (p.life <= 0 || this.quiet > 2) { this.pets.splice(this.pets.indexOf(p), 1); this.say({what: 'bye', o: p}); continue; } p.t -= dt; const o = this.foes.filter(o => o.awake).sort((a, b) => dist(a, p) - dist(b, p))[0], to = o || p.owner, d = dist(to, p), r = o?.boss ? 3 : 2; if (d > r) this.step(p, to.x, to.z, 6, dt, r - .3); else p.a = Math.atan2(to.x - p.x, to.z - p.z); if (o && d <= r + .3 && p.t <= 0) { p.t = .8; this.strike(p.owner, o, this.power(p.owner) * p.mult); } }
  }
  wants(f, foes, low) { // when a companion spends the big one: in a hard fight, and when it helps
    if (f.lvl < HEROIC || f.cd[3] > 0) return false; const boss = foes.find(o => o.boss), hard = boss ? boss.hp > boss.max * .25 : foes.length > 3, l = this.up(), k = HERO[f.cls].kind; if (k === 'raise') return this.fighters.filter(o => o.down).length > (boss ? 0 : 1); if (k === 'iron') return hard && low < .5; if (k === 'regen') return hard && l.reduce((s, o) => s + o.hp / o.max, 0) / l.length < .65; return hard;
  }
  use(f, i) { // one of the three abilities, or the big one. False when it isn't ready or has nobody to work on
    const s = skill(f, i); if (f.down || !s || f.cd[i] > 0) return false; const reach = STATS[f.cls][3], p = this.power(f), done = () => { f.cd[i] = s.cd * (f.quick || 1) * (this.chain && ['heal', 'regen', 'raise'].includes(s.kind) ? SOON : 1); this.say({what: 'skill', f, s}); return true; }; if (s.hero) return this.hero(f, s, done);
    if (s.kind === 'heal') { const lost = this.chain ? this.fighters.filter(o => o.down) : []; if (lost.length) { done(); const n = up(s.amount, f.lvl, .12), was = this.up(); for (const o of s.all ? lost : [lost[0]]) this.lift(f, o, n); if (s.all) for (const o of was) this.mend(f, o, n); return true; } /* there every heal gets the fallen up again, and they come first */ const l = this.up().filter(o => o.hp < o.max && dist(o, f) < 16).sort((a, b) => a.hp / a.max - b.hp / b.max); if (!l.length) return false; done(); for (const o of s.all ? this.up().filter(o => dist(o, f) < 16) : [l[0]]) this.mend(f, o, up(s.amount, f.lvl, .12)); return true; }
    if (s.kind === 'guard') { if (!this.on) return false; done(); for (const o of s.all ? this.up() : [f]) if (s.amount) { const k = Math.round(up(s.amount, f.lvl, .12)); if (k >= o.shield) { o.shield = k; o.shieldBy = f; } o.shieldT = s.secs; } if (s.hide) { f.hidden = s.secs; f.hurtAt = -99; } if (s.taunt) f.taunt = s.secs; return true; }
    if (s.kind === 'blast') { const at = s.self ? f : this.near(f, reach + 1)[0]; if (!at) return false; const l = this.foes.filter(o => dist(o, at) <= s.r); if (!l.length) return false; done(); this.say({what: 'blast', f, x: at.x, z: at.z, r: s.r, cold: s.stun > 2}); for (const o of l) { this.strike(f, o, p * s.mult); this.stun(o, s.stun); } return true; }
    const l = this.near(f, s.dash ? 9 : reach + 1).slice(0, s.n); if (!l.length) return false; done(); if (s.dash) { const o = l[0], d = dist(o, f), k = Math.max(0, d - 2) / (d || 1); this.say({what: 'dash', f, x: f.x + (o.x - f.x) * k, z: f.z + (o.z - f.z) * k}); }
    for (const o of l) { this.say({what: 'shot', f, o, big: true}); for (let k = 0; k < s.times; k++) this.strike(f, o, p * s.mult); this.stun(o, s.stun); } return true;
  }
  stun(o, secs) { if (secs && o.hp > 0) o.stun = Math.max(o.stun, o.boss ? secs * .4 : secs); }
  hang(f, foes, low) { // somebody far below the rest stays out of reach, behind the others, and helps only from there
    const o = foes.sort((a, b) => dist(a, f) - dist(b, f))[0], d = dist(o, f) || 1, lead = this.up().filter(q => !q.green).sort((a, b) => dist(a, f) - dist(b, f))[0], i = SKILLS[f.cls].findIndex(s => s.kind === 'heal'); if (i >= 0 && low < .65 && !(f.cd[i] > 0)) this.use(f, i);
    if (d > 9.5 && !(lead && dist(lead, f) > 14)) return; const k = lead ? dist(lead, o) || 1 : 1, spots = [...(lead ? [7, 4.5].map(q => [lead.x + (lead.x - o.x) / k * q, lead.z + (lead.z - o.z) / k * q]) : []), [f.x + (f.x - o.x) / d * 4, f.z + (f.z - o.z) / d * 4]]; f.go = spots.find(s => this.free(...s)) || null;
  }
  inLine(f, S, foes, low) { // in the chain under the holoball court nobody walks off on their own: they heal, protect, and hit what comes close
    if ((f.think = (f.think || 0) - this.dt) > 0) return; f.think = .6 + this.rand() * .4; const fallen = this.fighters.some(o => o.down), k = f.lvl >= HEROIC && HERO[f.cls].kind; if (k === 'raise' ? fallen : k === 'regen' ? low < .5 || fallen : k === 'iron' ? low < .4 : foes.length > 2) if (this.use(f, 3)) return;
    for (let i = 0; i < 3; i++) { const s = S[i], o = foes.sort((a, b) => dist(a, f) - dist(b, f))[0], d = o ? dist(o, f) : 99; if (s.dash || s.hide) continue; if (s.kind === 'heal' ? fallen || low < (s.all ? .55 : .65) : s.kind === 'guard' ? low < .7 : s.self ? d < s.r - .3 : d < reach4(f)) if (this.use(f, i)) return; }
  }
  mindOf(f) { // what a companion does on their own: heal, protect, then hit. Sets f.go, where they want to be
    if (f.down) return; const m = this.marks.find(m => dist(m, f) < m.r + .5); if (m) { const d = dist(m, f) || 1; f.go = [m.x + (f.x - m.x) / d * (m.r + 1.6), m.z + (f.z - m.z) / d * (m.r + 1.6)]; return; } const S = SKILLS[f.cls], low = Math.min(...this.up().map(o => o.hp / o.max)), foes = this.foes.filter(o => o.awake && !(this.chain && o.gun)), reach = STATS[f.cls][3]; f.go = null; if (this.chain) return this.inLine(f, S, foes, low); if (!foes.length) return; if (f.green) return this.hang(f, foes, low); const o = foes.sort((a, b) => dist(a, f) - dist(b, f))[0], d = dist(o, f);
    if ((f.think = (f.think || 0) - this.dt) < 0) { f.think = .7 + this.rand() * .5; if (this.wants(f, foes, low) && this.use(f, 3)) return; for (let i = 0; i < 3; i++) { const s = S[i]; if (s.kind === 'heal' ? low < (s.all ? .55 : .65) : s.kind === 'guard' ? (s.hide ? f.hp < f.max * .4 : low < .75) : s.kind === 'blast' && s.self ? d < s.r - .3 : s.dash ? d > 3 && d < 9 : d < reach) if (this.use(f, i)) break; } }
    if (d > reach - .4) { const k = (d - reach + .8) / d; f.go = [f.x + (o.x - f.x) * k, f.z + (o.z - f.z) * k]; } else if (reach > 5 && d < 3.5) f.go = [f.x - (o.x - f.x) / d * 3, f.z - (o.z - f.z) / d * 3]; // archers and wizards keep their distance
  }
  tick(dt) {
    this.dt = dt; this.time += dt; if (this.hard) for (const f of this.foes) if (!f.hard) harden(f, this.hard); /* also whoever joins later */ const on = this.on; this.quiet = on ? 0 : this.quiet + dt; this.spells(dt);
    for (const f of this.fighters) { f.t -= dt; f.hidden = Math.max(0, f.hidden - dt); f.taunt = Math.max(0, f.taunt - dt); if ((f.shieldT -= dt) < 0) f.shield = 0; for (let i = 0; i < 4; i++) f.cd[i] = Math.max(0, f.cd[i] - dt); if (f.down) continue; if (this.quiet > 3) f.hp = Math.min(f.max, f.hp + f.max * this.rest * dt);
      if (!f.me) this.mindOf(f); if (f.t <= 0) { const o = this.near(f, STATS[f.cls][3]).filter(o => o.awake || f.focus === o)[0]; if (o) { f.t = STATS[f.cls][2] * (f.swift || 1); this.say({what: 'shot', f, o}); this.strike(f, o, this.power(f)); } } }
    for (const s of [...this.shots]) if ((s.t -= dt) <= 0) { this.shots.splice(this.shots.indexOf(s), 1); if (!s.to.down && s.to.hidden <= 0) this.wound(s.to, s.d, s.by); }
    for (const m of [...this.marks]) if ((m.t -= dt) <= 0) { this.marks.splice(this.marks.indexOf(m), 1); this.say({what: 'burst', x: m.x, z: m.z, r: m.r}); for (const f of this.up()) if (dist(f, m) < m.r && !(f.hidden > 0 && m.by.blind > 0)) this.wound(f, m.d, m.by); if (m.to && m.by.hp > 0 && this.free(m.x, m.z)) { m.by.x = m.x; m.by.z = m.z; } } // the red circles
    const seen = this.up().filter(f => f.hidden <= 0 && !f.young);
    for (const o of [...this.foes]) { const [, , , every, reach] = FOES[o.kind]; o.t -= dt; if (o.stun > 0) { o.stun -= dt; continue; } if (o.gun) continue; /* what these do is in pit.js */
      if (!o.awake && o.lurk) continue; if (!o.awake && o.still) { if (o.hp < o.max) o.hp = Math.min(o.max, o.hp + o.max * .2 * dt); continue; } /* still: waits until somebody starts it */ if (!o.awake) { if (seen.some(f => dist(f, o) < this.sight * (o.deep ? .95 : 1) * (!f.sneak ? 1 : f.cls === 'rogue' ? .3 : .55))) { this.wake(o); continue; } if (o.hp < o.max) o.hp = Math.min(o.max, o.hp + o.max * .2 * dt); if ((o.wander -= dt) < 0) { o.wander = 2 + this.rand() * 4; const a = this.rand() * 6.28, r = this.rand() * 3; o.to = [o.home[0] + Math.cos(a) * r, o.home[1] + Math.sin(a) * r]; } if (o.to) this.step(o, o.to[0], o.to[1], o.speed * .35, dt, .2); continue; }
      if (o.blind > 0 && !seen.length) { o.lost = 0; if ((o.wander -= dt) < 0) { o.wander = 1.2; const a = this.rand() * 6.28; o.to = [o.x + Math.cos(a) * 3, o.z + Math.sin(a) * 3]; } if (o.to) this.step(o, o.to[0], o.to[1], o.speed * .4, dt, .3); continue; } /* they stumble around, but they don't give up */ const iron = seen.filter(f => f.iron > 0), prey = iron.length ? iron : seen, loud = iron.length ? iron : seen.filter(f => f.taunt > 0), to = (loud.length ? loud : seen).sort((a, b) => dist(a, o) + (a.green ? 5 : 0) - dist(b, o) - (b.green ? 5 : 0))[0]; if (!to || Math.hypot(o.x - o.home[0], o.z - o.home[1]) > this.leash || dist(to, o) > 20) { o.lost = (o.lost || 0) + dt; if (o.lost > 1.5) { o.awake = false; o.lost = 0; o.to = o.home; } continue; } o.lost = 0;
      const d = dist(to, o); if (o.rush > 0) o.rush -= dt; if (d > reach * .85) this.step(o, to.x, to.z, o.speed * (o.rush > 0 ? 2.3 : 1), dt, reach * .8); else o.a = Math.atan2(to.x - o.x, to.z - o.z);
      if (GREAT.includes(o.kind)) { if ((o.special -= dt) < 0 && d < 16) this.lordly(o, to, prey); } else if (o.boss && (o.special -= dt) < 0 && d < 14) { o.special = o.kind === 'freeze' ? 8 : 12; if (o.kind === 'freeze') { this.say({what: 'ring', o, r: 6}); for (const f of seen) if (dist(f, o) < 6) this.wound(f, o.dmg * .8, o); } else { this.say({what: 'call', o}); for (let k = 0; k < 2; k++) { const a = this.rand() * 6.28, m = foe('flicker', o.lvl, o.x + Math.cos(a) * 2, o.z + Math.sin(a) * 2, o.pack); m.awake = true; m.max = m.hp = Math.round(m.max * .3); if (this.foes.length < 5) this.foes.push(m); } } }
      if (o.t <= 0 && d <= reach) { o.t = every * (.85 + this.rand() * .3); if (o.blind > 0 && this.rand() < HERO.rogue.miss) this.say({what: 'miss', o}); else if (reach > 5) { this.say({what: 'bolt', o, f: to, secs: d / 11}); this.shots.push({to, d: o.dmg, by: o, t: d / 11}); } else { this.say({what: 'bite', o, f: to}); this.wound(to, o.dmg, o); } } }
    if (!this.on) this.marks.length = 0; if (on && !this.on) this.say({what: 'over', won: !this.foes.some(f => f.hp < f.max)});
  }
  mark(o, x, z, r, t, d, to = false) { this.marks.push({x, z, r, t, of: t, d, by: o, to}); }
  lordly(o, to, seen) { // what the three under the ruin do. Every blow is shown on the floor first, so there's time to roll away
    const hard = o.hp < o.max * .5 ? .8 : 1; o.turn = (o.turn || 0) + 1;
    if (o.kind === 'warden') { o.special = 6.5 * hard; for (const f of seen) this.mark(o, f.x, f.z, 2.3, 1.5, o.dmg * .95); }
    else if (o.kind === 'horned') { o.special = 7 * hard; const d = dist(to, o) || 1, l = Math.min(13, d + 4); for (let q = 1.5; q <= l; q += 2.2) this.mark(o, o.x + (to.x - o.x) / d * q, o.z + (to.z - o.z) / d * q, 1.8, 1.15 + q * .03, o.dmg * 1.2, true); }
    else if (o.kind === 'mother') { // she calls her children, tears the floor, and gets angrier every time a third of her is gone
      const mad = o.hp > o.max * .66 ? 0 : o.hp > o.max * .33 ? 1 : 2, what = o.turn % 4; o.special = [6.2, 5.6, 5][mad]; const under = () => { for (const f of seen) this.mark(o, f.x, f.z, 2.2, 1.5, o.dmg * .9); };
      if (what === 1) under(); else if (what === 2) { const n = 6 + mad; for (let k = 0; k < n; k++) { const a = k / n * 6.283; this.mark(o, o.x + Math.sin(a) * 3.6, o.z + Math.cos(a) * 3.6, 1.7, 1.6, o.dmg); } }
      else if (what === 3 && this.foes.length < 4) { this.say({what: 'call', o}); for (const s of mad ? [1, -1, 0] : [1, -1]) { const m = foe(s ? 'flicker' : 'shard', o.lvl, o.x + s * 2.6, o.z + 1.4, o.pack); m.awake = true; m.max = m.hp = Math.round(m.max * .35); m.called = true; this.foes.push(m); } }
      else for (const t of [...seen].sort((a, b) => dist(b, o) - dist(a, o)).slice(0, 1 + (mad > 0))) { const d = dist(t, o) || 1, l = Math.min(13, d + 3); for (let q = 1.8; q <= l; q += 2.4) this.mark(o, o.x + (t.x - o.x) / d * q, o.z + (t.z - o.z) / d * q, 1.6, 1.25 + q * .04, o.dmg * 1.05); } }
    else if (o.kind === 'reactor') { // vents all around, then jets that turn, then a pulse under everybody
      const what = o.turn % 3; o.special = 4.8 * hard; if (what === 1) { this.mark(o, o.x, o.z, 2.6, 1.5, o.dmg * 1.1); for (let k = 0; k < 7; k++) { const a = k * .898; this.mark(o, o.x + Math.sin(a) * 4, o.z + Math.cos(a) * 4, 1.5, 1.7, o.dmg); } }
      else if (what === 2) { const a = Math.atan2(to.x - o.x, to.z - o.z); for (let j = 0; j < 4; j++) for (let q = 2; q < 11; q += 2.6) this.mark(o, o.x + Math.sin(a + j * 1.571) * q, o.z + Math.cos(a + j * 1.571) * q, 1.35, 1.2 + q * .07, o.dmg); }
      else for (const f of seen) this.mark(o, f.x, f.z, 2.2, 1.5, o.dmg * .95); }
    else if (o.kind === 'keeper') { // blows from above, then a run through the middle, then help from the other side of the ring
      const what = o.turn % 3; o.special = [6, 5.5, 5.5][what] * hard; if (what === 1) for (const f of seen) this.mark(o, f.x, f.z, 2.2, 1.5, o.dmg * .9);
      else if (what === 2) { const d = dist(to, o) || 1, l = Math.min(12, d + 3.5); for (let q = 1.5; q <= l; q += 2.2) this.mark(o, o.x + (to.x - o.x) / d * q, o.z + (to.z - o.z) / d * q, 1.8, 1.2 + q * .03, o.dmg * 1.1, true); }
      else if (this.foes.length < 4) { this.say({what: 'call', o}); for (const s of [1, -1]) { const m = foe(s > 0 ? 'flicker' : 'shard', o.lvl, o.x + s * 2.4, o.z + 1, o.pack); m.awake = true; m.max = m.hp = Math.round(m.max * .35); m.called = true; this.foes.push(m); } } else for (const f of seen) this.mark(o, f.x, f.z, 2.2, 1.5, o.dmg * .9); }
    else if (o.turn % 3 === 0 && this.foes.length < 5) { o.special = 6 * hard; this.say({what: 'call', o}); for (const s of [1, -1]) { const m = foe('shard', o.lvl, o.x + s * 2.4, o.z + 1, o.pack); m.awake = true; m.max = m.hp = Math.round(m.max * .4); m.veil = 0; this.foes.push(m); } }
    else { o.special = 5 * hard; for (const f of seen) for (let k = 0; k < 2; k++) { const a = this.rand() * 6.28, q = k * 3; this.mark(o, f.x + Math.cos(a) * q, f.z + Math.sin(a) * q, 1.9, 1.3 + k * .5, o.dmg * 1.25); } }
  }
  step(o, x, z, v, dt, stop) { let dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d < stop) return; if (this.route) { const [a, b] = this.route(o, x, z, dt); dx = a - o.x; dz = b - o.z; d = Math.hypot(dx, dz) || 1; } dx /= d; dz /= d; for (const q of this.foes) if (q !== o) { const w = dist(q, o), r = o.boss || q.boss ? 2.4 : 1.3; if (w < r && w > .01) { dx += (o.x - q.x) / w * (r - w); dz += (o.z - q.z) / w * (r - w); } } const nx = o.x + dx * v * dt, nz = o.z + dz * v * dt; if (this.free(nx, o.z)) o.x = nx; else if (this.free(o.x, o.z + Math.sign(dz || 1) * v * dt)) o.z += Math.sign(dz || 1) * v * dt; if (this.free(o.x, nz)) o.z = nz; o.a = Math.atan2(dx, dz); }
}
export const HARD = [1.12, 1.12], braced = (f, party) => { if (party >= HEROIC) { f.max = f.hp = Math.round(f.max * HARD[0]); f.dmg *= HARD[1]; } return f; }; // the last bosses hold out longer against a party that has its big spells
export function keeper(lvl, x, z) { // two levels above the strongest who came. Foes grow faster than people do, so it's evened out here: a good group of four wins about three times in four at any level
  const f = foe('keeper', lvl, x, z, 99), k = EVEN(lvl); f.max = f.hp = Math.round(f.max * k[0]); f.dmg *= k[1]; f.still = true; f.a = 0; return braced(f, lvl - 2);
}
export function mother(lvl, x, z, pack = 0) { const f = foe('mother', lvl, x, z, pack), k = EVEN(lvl); f.max = f.hp = Math.round(f.max * k[0] * 1.08); f.dmg *= k[1] * 1.04; return braced(f, lvl - 2); } // the hardest of all: the same group wins a little more than every second time
const STIFF = {1: [1.1, .8], 2: [1.6, .85], 3: [1.7, .85], 4: [1.8, .8]} /* more to beat, not harder blows: whoever stands in a doorway takes them all alone */;
export function stiffen(f, size) { const [h, d] = STIFF[Math.max(1, Math.min(4, size))]; f.max = f.hp = Math.round(f.max * h); f.dmg *= d; return f; } // the ship's glitches are tougher than the island's, and more so for a bigger group: whoever comes alone has it hard enough
const EVEN = l => [1, .93 + .0065 * l];
export function pack(size, lvl, rand = Math.random) { // who turns up, for so many adventurers
  const l = [], room = {1: 2, 2: 3.2, 3: 4.6, 4: 6.1}[size]; let left = room; while (left > .5 && l.length < 7) { const k = left >= 2.2 && rand() < .35 ? 'lump' : left >= 1.2 && rand() < .4 && l.filter(k => k === 'shard').length < 2 ? 'shard' : 'flicker'; l.push(k); left -= {flicker: 1, shard: 1.2, lump: 2.2}[k]; } return l;
}
