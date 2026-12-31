// The Stats Ring: who hits, who heals, and how much of it. Plain rules, no pictures. main.js feeds it the events of a fight.
// It is made at the workshop from a humming band, which now and then lies where something glints. Made once, it belongs to the whole island.
export const COST = {coins: 60}, BAND = 'band', PITY = 12; // after this many glints without one, the next glint is the band
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const fresh = () => ({have: false, off: false, dry: 0});
export function clean(o) { const s = fresh(), d = own(o, 'dry'); s.have = own(o, 'have') === true; s.off = s.have && own(o, 'off') === true; if (Number.isInteger(d) && d > 0) s.dry = Math.min(PITY, d); return s; }
export const worn = s => s.have && !s.off;
export function due(s, f, deck, rand = Math.random) { if (s.have || f.have[BAND] > 0 || f.shown.some(o => o.id === BAND)) return false; if (s.dry < PITY && rand() >= (deck ? .25 : .1)) { s.dry++; return false; } s.dry = 0; return true; } // whether this glint is the band
export function lacks(s, f, bag, lens) { return [...(f.have[BAND] > 0 ? [] : ['band']), ...(lens ? [] : ['lens']), ...(bag.coins >= COST.coins ? [] : ['coins'])]; }
export function make(s, f, bag, lens) { if (s.have || lacks(s, f, bag, lens).length) return 0; for (const id of [BAND, lens]) if (!--f.have[id]) delete f.have[id]; bag.coins -= COST.coins; s.have = true; s.off = false; return COST.coins; }

/* ---------- the meter. Nothing of it is saved ---------- */
const blank = () => ({t: 0, who: {}, foes: {}, boss: '', won: true}), row = () => ({dmg: 0, heal: 0, guard: 0, took: 0, downs: 0});
export const meter = () => ({fight: null, last: null, run: null});
export const enter = (m, name) => { m.fight = null; m.run = {name, fights: []}; };
export function note(m, e) { // one event of a fight. Healing between fights doesn't count
  if (!m.fight && e.what !== 'hit' && !(e.what === 'wound' && e.by)) return; const s = m.fight ||= blank(), of = n => s.who[n] ||= row();
  if (e.what === 'hit') of(e.by.name).dmg += e.n; else if (e.what === 'heal') { if (e.by && e.d > 0) of(e.by.name).heal += e.d; }
  else if (e.what === 'wound') { of(e.f.name).took += e.d; if (e.blocked && e.from) of(e.from.name).guard += e.blocked; }
  else if (e.what === 'down') of(e.f.name).downs++; else if (e.what === 'kill') { s.foes[e.f.name] = (s.foes[e.f.name] || 0) + 1; if (e.f.boss) s.boss = e.f.name; }
}
export function tick(m, dt, on, quiet, names) { if (!m.fight) return; if (on) { m.fight.t += dt; for (const n of names) m.fight.who[n] ||= row(); } else if (quiet > 1) end(m, true); }
export function end(m, won) { const s = m.fight; m.fight = null; if (!s || !Object.values(s.who).some(w => w.dmg)) return; s.won = won; m.last = s; if (m.run) m.run.fights.push(s); }
export function leave(m, won) { end(m, true); const r = m.run; m.run = null; return r?.fights.length ? {...r, won, all: sum(r.fights)} : null; } // the dungeon is over: its whole report
export function sum(l) { const a = blank(); for (const s of l) { a.t += s.t; for (const n in s.who) { const w = a.who[n] ||= row(); for (const k in w) w[k] += s.who[n][k]; } for (const n in s.foes) a.foes[n] = (a.foes[n] || 0) + s.foes[n]; } return a; }
export const per = (v, s) => Math.round(v / Math.max(1, s.t)); // a second
