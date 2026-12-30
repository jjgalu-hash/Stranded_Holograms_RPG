// Faster holoballs, made at the workshop: 10% for the whole village, then 20% and 35% one person at a time.
// The second and third need a recipe, worked out from a rare glint. Plain rules. Nothing from a save is taken on trust.
import {FINDS} from './finds.js';
export const TIERS = [null, {name: 'Smooth bearings', up: .1, coins: 200, bag: {}, glint: 0}, {name: 'Gyro core', up: .2, coins: 120, bag: {wood: 6, crops: 4}, glint: 1, color: '#ffc93c'}, {name: 'Comet drive', up: .35, coins: 300, bag: {wood: 10, tools: 2}, glint: 3, color: '#ff4fc4'}]; // glint: the kind that goes in, 0 none, 1 a common one, 3 a rare one
export const RARE = 3, parts = r => Object.keys(FINDS).filter(id => FINDS[id][3] === 'shine' && (r === 3 ? FINDS[id][1] === 3 : FINDS[id][1] <= r + 1)).sort((a, b) => FINDS[a][2] - FINDS[b][2]); // only what glints on the ground will do
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const fresh = () => ({all: false, know: 1, who: {}});
export function clean(o, names) { const b = fresh(), k = own(o, 'know'); b.all = own(o, 'all') === true; if (b.all && (k === 2 || k === 3)) b.know = k; for (const n of names) { const t = own(own(o, 'who'), n); if (b.all && (t === 2 || t === 3) && t <= b.know) b.who[n] = t; } return b; }
export const tierOf = (b, n) => Math.max(b.all ? 1 : 0, own(b.who, n) || 0), boost = (b, n) => 1 + (TIERS[tierOf(b, n)]?.up || 0);
export const has = (f, r) => parts(r).filter(id => f.have[id] > 0); // the glints in the collection that would do
export const next = (b, n) => Math.min(3, tierOf(b, n) + 1);
export function lacks(b, t, bag, f) { const o = TIERS[t], l = []; if (bag.coins < o.coins) l.push('coins'); for (const g in o.bag) if (!(bag[g] >= o.bag[g])) l.push(g); if (o.glint && !has(f, o.glint).length) l.push('glint'); return l; } // what is still missing
function pay(t, bag, f) { const o = TIERS[t]; bag.coins -= o.coins; for (const g in o.bag) bag[g] -= o.bag[g]; if (o.glint) { const id = has(f, o.glint)[0]; if (!--f.have[id]) delete f.have[id]; } return o.coins; }
export function learn(b, id, f) { if (!b.all || b.know > 2 || !parts(RARE).includes(id) || !(f.have[id] > 0)) return 0; if (!--f.have[id]) delete f.have[id]; return ++b.know; } // a rare glint taken apart gives the next recipe
export function fit(b, n, t, bag, f) { // builds it. Returns what it cost in coins, 0 when it can't be done
  if (!(t === 1 ? !b.all : b.all && t <= b.know && tierOf(b, n) === t - 1) || lacks(b, t, bag, f).length) return 0; if (t === 1) b.all = true; else b.who[n] = t; return pay(t, bag, f);
}
