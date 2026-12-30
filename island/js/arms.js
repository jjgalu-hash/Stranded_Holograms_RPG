// The weapons the big glitches leave behind: which class, how good, and who carries them. Plain rules, no pictures.
import {IDS, CLASSES} from './heroes.js';
export const TIERS = [ // chance: of every hundred wins over a boss. up: how much harder every blow lands. pays: coins when sold, 0 for what nobody would sell
  {name: 'Common', chance: 75, up: .05, pays: 15, color: '#b9ccd1'}, {name: 'Rare', chance: 20, up: .12, pays: 60, color: '#6fc3ff'}, {name: 'Legendary', chance: 5, up: .25, pays: 0, color: '#ffc93c'}];
export const ARMS = { // per class: two common ones, two rare ones, one legendary one
  ranger: [['Driftwood Bow', 'Hunter’s Bow'], ['Bow of the Long Dusk', 'Whisperwind'], ['Last Light, the Sunset Bow']],
  cleric: [['Brass Bell', 'Lantern Staff'], ['Staff of Quiet Rain', 'The Kind Lantern'], ['Morning, the Staff That Waited']],
  warrior: [['Harbor Axe', 'Farmhand’s Hammer'], ['Tidebreaker', 'Hammer of the Ninth Day'], ['Mountain’s Answer']],
  wizard: [['Knotted Wand', 'Glass Rod'], ['Wand of Small Storms', 'The Humming Rod'], ['First Spark, the Old Wand']],
  paladin: [['Gatekeeper’s Mace', 'Plain Longsword'], ['Oathkeeper', 'Mace of the Watch'], ['Dawnkeeper, the Captain’s Sword']],
  rogue: [['Pocket Knife', 'Pair of Daggers'], ['Quickshadow', 'The Polite Knives'], ['Nobody, the Unseen Blade']],
};
export const MOST = 60; // as many as the chest holds. The oldest spare common one makes room
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, of = (l, r) => l[Math.min(l.length - 1, Math.floor(r * l.length))];
export const info = w => { const t = TIERS[w.tier]; return {name: ARMS[w.cls][w.tier][w.n], tier: t.name, color: t.color, pays: t.pays, up: Math.round(t.up * 100), cls: CLASSES[w.cls].name}; };
export const tierOf = r => { let k = 0, s = 0; for (; k < TIERS.length - 1; k++) if ((s += TIERS[k].chance / 100) > r) break; return k; };
export function drop(h, party, R = Math.random) { // a boss is beaten. party: the classes that were there. A better one always suits somebody who was
  const tier = tierOf(R()), cls = of(tier && party.length ? party : IDS, R()), w = {cls, tier, n: Math.floor(R() * ARMS[cls][tier].length), by: null}; if (h.arms.length >= MOST) { const i = h.arms.findIndex(o => !o.by && !o.tier); h.arms.splice(i < 0 ? Math.max(0, h.arms.findIndex(o => !o.by && o.tier < 2)) : i, 1); } h.arms.push(w); return w;
}
export const armOf = (h, n, cls) => h.arms.find(w => w.by === n && w.cls === cls) || null; // what somebody fights with. A weapon for another class stays on their back
export const boost = (h, n, cls) => { const w = armOf(h, n, cls); return w ? 1 + TIERS[w.tier].up : 1; };
export function give(h, w, n) { if (!h.arms.includes(w)) return false; for (const o of h.arms) if (o !== w && o.by === n && o.cls === w.cls) o.by = null; w.by = n; return true; } // one per class and person
export const free = (h, n) => { for (const w of h.arms) if (w.by === n) w.by = null; }; // somebody is gone: what they carried stays with the island
export function sell(h, w) { const pays = TIERS[w.tier].pays; if (!pays || w.by || !h.arms.includes(w)) return 0; h.arms.splice(h.arms.indexOf(w), 1); return pays; }
export const best = l => [...l].sort((a, b) => b.tier - a.tier || IDS.indexOf(a.cls) - IDS.indexOf(b.cls));
export function clean(l, names) { // from a save: only weapons that exist, and only in the hands of somebody who does
  const r = [], held = new Set(); for (const o of Array.isArray(l) ? l.slice(0, MOST) : []) { const cls = own(o, 'cls'), tier = own(o, 'tier'), n = own(o, 'n'); if (typeof cls !== 'string' || !Object.hasOwn(ARMS, cls) || !Number.isInteger(tier) || !own(ARMS[cls], tier) || !Number.isInteger(n) || n < 0 || n >= ARMS[cls][tier].length) continue; const by = own(o, 'by'), k = by + '|' + cls, ok = typeof by === 'string' && names.includes(by) && !held.has(k); if (ok) held.add(k); r.push({cls, tier, n, by: ok ? by : null}); } return r;
}
