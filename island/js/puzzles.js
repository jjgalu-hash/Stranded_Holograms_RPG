// Puzzles: some glints are a piece of something old. Six pieces make one, and the player puts them together. Plain rules, no pictures.
import {PERKS, IDS} from './charms.js';
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const W = 3, H = 2, SIZE = W * H, SWAP = 3, MANY = 99; // the shape of a puzzle, and how many spare pieces buy the one that is missing
// name, what it makes (a rare ring or amulet, again and again, or tech that is made once and belongs to everybody), what it's good for, the look: [a find's model, two colors]
export const SETS = {
  ring: {name: 'Tide ring', makes: 'ring', does: 'Makes a rare ring, and you pick what it does', look: ['ring', '#1c5f6b', '#ffb27a']},
  necklace: {name: 'Sun necklace', makes: 'amulet', does: 'Makes a rare amulet, and you pick what it does', look: ['amber', '#5a3a6e', '#ffd36b']},
  lantern: {name: 'Glint lantern', does: 'Every glint on the island sends up a beam of light, so you see it from far away', look: ['lamp', '#17405a', '#8fe0c0']},
  kettle: {name: 'Bottomless kettle', does: 'Your group recovers its health much faster between fights', look: ['bell', '#6b3030', '#ffc48a']},
  magnet: {name: 'Junk magnet', does: 'Glitches drop finds, rings and amulets more often', look: ['gear', '#2f4a2f', '#cfe07a']},
};
export const NAMES = Object.keys(SETS), CHANCE = {island: .28, ship: .4};
export const fresh = () => ({got: Object.fromEntries(NAMES.map(n => [n, Array(SIZE).fill(0)])), made: {}});
export const has = (p, n) => p.made[n] > 0, tech = n => !SETS[n].makes, open = p => NAMES.filter(n => !(tech(n) && has(p, n))); // the ones that can still turn up
export const count = (p, n) => p.got[n].filter(v => v > 0).length, whole = (p, n) => count(p, n) === SIZE;
export const spares = p => NAMES.reduce((s, n) => s + p.got[n].reduce((a, v) => a + (tech(n) && has(p, n) ? v : Math.max(0, v - 1)), 0), 0); // more than one of the same, or left over from something that is made only once
export function draw(p, R = Math.random) { // mostly a piece that is still missing from something already begun, so that puzzles get finished
  const l = open(p), begun = l.filter(n => count(p, n) && !whole(p, n)), pick = a => a[Math.min(a.length - 1, Math.floor(R() * a.length))]; const q = R(); let n = q < .5 && begun.length ? begun.sort((a, b) => count(p, b) - count(p, a))[0] : pick(q < .8 && begun.length ? begun : l), i = Math.floor(R() * SIZE); if (p.got[n][i] && R() < .75) { const gaps = p.got[n].map((v, i) => v ? -1 : i).filter(i => i >= 0); if (gaps.length) i = pick(gaps); }
  const first = !p.got[n][i]; p.got[n][i] = Math.min(MANY, p.got[n][i] + 1); return {set: n, i, first};
}
export function swap(p, n, i) { // three spare ones for a missing one
  if (!open(p).includes(n) || p.got[n][i] !== 0 || spares(p) < SWAP) return false; for (let k = 0; k < SWAP; k++) { let best = null; for (const m of NAMES) p.got[m].forEach((v, j) => { const extra = tech(m) && has(p, m) ? v : v - 1; if (extra > 0 && (!best || extra > best[2])) best = [m, j, extra]; }); p.got[best[0]][best[1]]--; } p.got[n][i] = 1; return true;
}
export function finish(p, n) { if (!open(p).includes(n) || !whole(p, n)) return false; p.got[n] = p.got[n].map(v => v - 1); p.made[n] = Math.min(9999, (p.made[n] || 0) + 1); return true; }
export const perks = n => IDS.filter(q => PERKS[q][0] === SETS[n].makes);
/* ---------- the pieces on the table: where each one lies, and how it is turned ---------- */
export function shuffled(R = Math.random) { const at = Array.from({length: SIZE}, (_, i) => i); for (let i = SIZE - 1; i; i--) { const j = Math.floor(R() * (i + 1)); [at[i], at[j]] = [at[j], at[i]]; } const l = at.map(i => ({i, turn: Math.floor(R() * 4)})); if (solved(l)) l[0].turn = 2; return l; }
export const solved = l => l.every((q, k) => q.i === k && q.turn % 4 === 0);
export function clean(o) { const p = fresh(); for (const n of NAMES) { const l = own(own(o, 'got'), n), m = own(own(o, 'made'), n); if (Array.isArray(l)) for (let i = 0; i < SIZE; i++) if (Number.isInteger(l[i]) && l[i] > 0) p.got[n][i] = Math.min(MANY, l[i]); if (Number.isInteger(m) && m > 0) p.made[n] = Math.min(9999, m); } return p; }
