// Rings and amulets: small things with a perk, in the same three tiers as weapons and armor. Anybody grown can wear one ring and one amulet. Plain rules, no pictures.
import {TIERS, tierOf} from './arms.js';
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
// slot, how much per tier in percent, what it says, whether it works for the whole group (then only the best one counts), and the three names
export const PERKS = {
  swift: ['ring', [4, 8, 14], v => `Hits ${v}% more often`, false, ['Copper Ring of the Hurry', 'Ring of the Quick Hand', 'Heartbeat, the Restless Ring']],
  quick: ['ring', [5, 10, 18], v => `Abilities are ready ${v}% sooner`, false, ['Tin Ring of the Next Idea', 'Ring of the Short Wait', 'Again, the Ring That Can’t Sit Still']],
  loot: ['ring', [6, 12, 25], v => `${v}% more coins from glitches and chests, and a ${v}% chance that a boss leaves one more piece`, true, ['Ring of Deep Pockets', 'The Magpie’s Ring', 'Plenty, the Ring With No Bottom']],
  luck: ['ring', [10, 20, 40], v => `${v}% better odds of rare glints and rare gear`, true, ['Clover Ring', 'Ring of the Odd Chance', 'Seven, the Ring That Knew']],
  life: ['amulet', [4, 8, 15], v => `${v}% more health`, false, ['Oak Amulet', 'Amulet of the Long Breath', 'Bedrock, the Heavy Heart']],
  care: ['amulet', [5, 10, 20], v => `Heals others ${v}% better`, false, ['Chamomile Charm', 'Amulet of Warm Hands', 'Mercy, the Light That Stays']],
  learn: ['amulet', [5, 10, 20], v => `${v}% more experience from glitches`, false, ['Schoolbook Charm', 'The Scholar’s Amulet', 'Eureka, the Bright Idea']],
  dodge: ['amulet', [3, 6, 10], v => `${v}% chance to slip past a hit`, false, ['Feather Charm', 'Amulet of the Sidestep', 'Almost, the Charm Nothing Finds']],
};
export const IDS = Object.keys(PERKS), MOST = 60, NEED = 3, FORGE = [120, 500]; // room in the chest, and what three spare ones cost to become a better one
export const slot = w => PERKS[w.perk][0], group = p => PERKS[p][3], value = w => PERKS[w.perk][1][w.tier];
export const info = w => { const [kind, up, does, , names] = PERKS[w.perk], t = TIERS[w.tier]; return {name: names[w.tier], kind, does: does(up[w.tier]), tier: t.name, color: t.color, pays: t.pays, perk: w.perk}; };
export const BOSS = {island: .35, ship: .5}, SMALL = .008; // how often a boss leaves one, and an ordinary glitch. The small ones never drop a legendary one
export function drop(l, luck = 0, small = false, R = Math.random) { const w = {perk: IDS[Math.min(IDS.length - 1, Math.floor(R() * IDS.length))], tier: Math.min(small ? 1 : 2, tierOf(R(), luck)), by: null}; return put(l, w); }
function put(l, w) { if (l.length >= MOST) { let i = l.findIndex(o => !o.by && !o.tier); if (i < 0) i = l.findIndex(o => !o.by && o.tier < 2); if (i < 0) i = l.findIndex(o => !o.by); if (i < 0) return null; l.splice(i, 1); } l.push(w); return w; }
export const add = (l, perk, tier) => put(l, {perk, tier, by: null}); // one that was made
export const on = (l, n, kind) => l.find(w => w.by === n && slot(w) === kind) || null;
export const perk = (l, n, p) => { const w = on(l, n, PERKS[p][0]); return w && w.perk === p ? value(w) / 100 : 0; }; // what somebody's own ring or amulet does
export const best = (l, names, p) => Math.max(0, ...names.map(n => perk(l, n, p))); // for the whole group only the best one counts
export function give(l, w, n) { if (!l.includes(w)) return false; const o = on(l, n, slot(w)); if (o) o.by = null; w.by = n; return true; }
export function sell(l, w) { const pays = TIERS[w.tier].pays; if (!pays || w.by || !l.includes(w)) return 0; l.splice(l.indexOf(w), 1); return pays; }
export const spares = (l, kind, tier) => l.filter(w => !w.by && w.tier === tier && slot(w) === kind);
export function forge(l, kind, tier, p) { if (!(tier in FORGE) || !Object.hasOwn(PERKS, p) || PERKS[p][0] !== kind) return null; const s = spares(l, kind, tier).slice(0, NEED); if (s.length < NEED) return null; for (const w of s) l.splice(l.indexOf(w), 1); const w = {perk: p, tier: tier + 1, by: null}; l.push(w); return w; }
export const sorted = l => [...l].sort((a, b) => b.tier - a.tier || IDS.indexOf(a.perk) - IDS.indexOf(b.perk));
export function clean(l, names) { // from a save: only what exists, and at most one of a kind on somebody
  const r = [], held = new Set(); for (const o of Array.isArray(l) ? l.slice(0, MOST) : []) { const p = own(o, 'perk'), tier = own(o, 'tier'), by = own(o, 'by'); if (typeof p !== 'string' || !Object.hasOwn(PERKS, p) || ![0, 1, 2].includes(tier)) continue; const k = by + '|' + PERKS[p][0], ok = typeof by === 'string' && names.includes(by) && !held.has(k); if (ok) held.add(k); r.push({perk: p, tier, by: ok ? by : null}); } return r;
}
