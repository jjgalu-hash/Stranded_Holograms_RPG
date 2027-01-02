// The weapons and armor the big glitches leave behind: which class, how good, and who has them. Armor is marked with mail. Plain rules, no pictures.
import {ALL, IDS, CLASSES} from './heroes.js';
export const TIERS = [ // chance: of every hundred wins over a boss. up: how much harder every blow lands, or for armor, how much of every hit it takes away. pays: coins when sold, 0 for what nobody would sell
  {name: 'Common', chance: 75, up: .05, pays: 15, color: '#b9ccd1'}, {name: 'Rare', chance: 20, up: .12, pays: 60, color: '#6fc3ff'}, {name: 'Legendary', chance: 5, up: .25, pays: 0, color: '#ffc93c'}];
export const ARMS = { // per class: two common ones, two rare ones, one legendary one
  ranger: [['Driftwood Bow', 'Hunter’s Bow'], ['Bow of the Long Dusk', 'Whisperwind'], ['Last Light, the Sunset Bow']],
  cleric: [['Brass Bell', 'Lantern Staff'], ['Staff of Quiet Rain', 'The Kind Lantern'], ['Morning, the Staff That Waited']],
  warrior: [['Harbor Axe', 'Farmhand’s Hammer'], ['Tidebreaker', 'Hammer of the Ninth Day'], ['Mountain’s Answer']],
  wizard: [['Knotted Wand', 'Glass Rod'], ['Wand of Small Storms', 'The Humming Rod'], ['First Spark, the Old Wand']],
  paladin: [['Gatekeeper’s Mace', 'Plain Longsword'], ['Oathkeeper', 'Mace of the Watch'], ['Dawnkeeper, the Captain’s Sword']],
  rogue: [['Pocket Knife', 'Pair of Daggers'], ['Quickshadow', 'The Polite Knives'], ['Nobody, the Unseen Blade']],
  druid: [['Crooked Branch', 'Hazel Staff'], ['Staff of Small Wings', 'The Humming Bough'], ['Elderroot, the Staff That Flowers']],
};
export const MAIL = { // the same for armor
  ranger: [['Bark Vest', 'Mossy Cloak'], ['Cloak of Long Shadows', 'Fernweave'], ['Evergreen, the Cloak That Grew']],
  cleric: [['Quilted Robe', 'Choir Vestment'], ['Robe of Soft Rain', 'Candlelight Mantle'], ['Hush, the Robe Nothing Reaches']],
  warrior: [['Driftwood Plate', 'Dented Breastplate'], ['Ironbark Plate', 'Harness of the Long Stand'], ['Old Oak, the Unmoved']],
  wizard: [['Patched Robe', 'Ink-Stained Coat'], ['Robe of Folded Air', 'Coat of Many Notes'], ['Stillwater, the Robe Between']],
  paladin: [['Watchman’s Mail', 'Village Breastplate'], ['Oathbound Mail', 'Plate of the Kept Gate'], ['Daybreak, the Shining Mail']],
  rogue: [['Dusty Jacket', 'Soft Boots'], ['Jacket of Second Chances', 'The Quiet Coat'], ['Nowhere, the Coat Nobody Saw']],
  druid: [['Leaf Mantle', 'Bramble Vest'], ['Mantle of Nine Thorns', 'Beekeeper’s Veil'], ['Springtide, the Living Mantle']],
};
export const MOST = 90; // as many as the chest holds. The oldest spare common one makes room
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, of = (l, r) => l[Math.min(l.length - 1, Math.floor(r * l.length))];
const names = w => (w.mail ? MAIL : ARMS)[w.cls][w.tier], same = (a, b) => !a.mail === !b.mail;
export const info = w => { const t = TIERS[w.tier]; return {name: names(w)[w.n], kind: w.mail ? 'armor' : 'weapon', does: w.mail ? `takes ${Math.round(t.up * 100)}% off every hit` : `hits ${Math.round(t.up * 100)}% harder`, tier: t.name, color: t.color, pays: t.pays, up: Math.round(t.up * 100), cls: CLASSES[w.cls].name}; };
export const tierOf = (r, luck = 0) => { let k = TIERS.length - 1, s = 1; for (; k; k--) if ((s -= TIERS[k].chance * (1 + luck) / 100) <= r) break; return k; }; // luck: from a ring, 0 to .4
export function drop(h, party, mail = false, R = Math.random, luck = 0) { // a boss is beaten. party: the classes that were there. A better one always suits somebody who was
  const tier = tierOf(R(), luck), cls = of(tier && party.length ? party : ALL.filter(c => IDS.includes(c) || party.includes(c)), R()), w = {cls, tier, n: Math.floor(R() * ARMS[cls][tier].length), by: null, ...(mail ? {mail: true} : {})}; return put(h, w);
}
function put(h, w) { if (h.arms.length >= MOST) { const i = h.arms.findIndex(o => !o.by && !o.tier); h.arms.splice(i < 0 ? Math.max(0, h.arms.findIndex(o => !o.by && o.tier < 2)) : i, 1); } h.arms.push(w); return w;
}
export const first = (h, cls) => [false, true].map(mail => put(h, {cls, tier: 0, n: 0, by: null, ...(mail ? {mail} : {})})); // a common weapon and common armor to begin with
export const set = (cls, mail) => TIERS.map((t, k) => [t, (mail ? MAIL : ARMS)[cls][k]]); // everything there is for one class
export const armOf = (h, n, cls) => h.arms.find(w => !w.mail && w.by === n && w.cls === cls) || null; // what somebody fights with. A weapon for another class stays on their back
export const mailOf = (h, n, cls) => h.arms.find(w => w.mail && w.by === n && w.cls === cls) || null; // and what they wear
export const soak = (h, n, cls) => { const w = mailOf(h, n, cls); return w ? 1 - TIERS[w.tier].up : 1; }; // how much of every hit is left
export const boost = (h, n, cls) => { const w = armOf(h, n, cls); return w ? 1 + TIERS[w.tier].up : 1; };
export function give(h, w, n) { if (!h.arms.includes(w)) return false; for (const o of h.arms) if (o !== w && o.by === n && o.cls === w.cls && same(o, w)) o.by = null; w.by = n; return true; } // one weapon and one piece of armor per class and person
export const free = (h, n) => { for (const w of [...h.arms, ...h.charms]) if (w.by === n) w.by = null; }; // somebody is gone: what they carried stays with the island
export function sell(h, w) { const pays = TIERS[w.tier].pays; if (!pays || w.by || !h.arms.includes(w)) return 0; h.arms.splice(h.arms.indexOf(w), 1); return pays; }
export const FORGE = [120, 500], NEED = 3; // coins for turning three spare pieces of one tier into one of the next
export function spares(h, mail, tier, party = []) { return h.arms.filter(w => !w.by && !w.mail === !mail && w.tier === tier).sort((a, b) => party.includes(a.cls) - party.includes(b.cls)); } // what nobody carries, first the ones nobody in the party could use
export function forge(h, mail, tier, cls, party = [], R = Math.random) { // the new piece, or null when it can't be made. Legendary ones are never used up
  if (!(tier in FORGE) || !Object.hasOwn(ARMS, cls)) return null; const l = spares(h, mail, tier, party).slice(0, NEED); if (l.length < NEED) return null; h.arms = h.arms.filter(w => !l.includes(w));
  const w = {cls, tier: tier + 1, n: Math.floor(R() * ARMS[cls][tier + 1].length), by: null, ...(mail ? {mail: true} : {})}; h.arms.push(w); return w;
}
export const best = l => [...l].sort((a, b) => b.tier - a.tier || !!a.mail - !!b.mail || ALL.indexOf(a.cls) - ALL.indexOf(b.cls));
export function clean(l, names) { // from a save: only weapons and armor that exist, and only in the hands of somebody who does
  const r = [], held = new Set(); for (const o of Array.isArray(l) ? l.slice(0, MOST) : []) { const cls = own(o, 'cls'), tier = own(o, 'tier'), n = own(o, 'n'); if (typeof cls !== 'string' || !Object.hasOwn(ARMS, cls) || !Number.isInteger(tier) || !own(ARMS[cls], tier) || !Number.isInteger(n) || n < 0 || n >= ARMS[cls][tier].length) continue; const by = own(o, 'by'), mail = own(o, 'mail') === true, k = by + '|' + cls + '|' + mail, ok = typeof by === 'string' && names.includes(by) && !held.has(k); if (ok) held.add(k); r.push({cls, tier, n, by: ok ? by : null, ...(mail ? {mail} : {})}); } return r;
}
