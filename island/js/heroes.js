// Who people were before the island, what they're good at, and who comes along with the player. Plain rules, no Claude.
import {part} from './story.js';
import {tale, role} from './tale.js';
import {clean as cleanArms} from './arms.js';
import {clean as cleanCharms} from './charms.js';
import {cleanBoons, cleanSeen} from './knacks.js';
export const CLASSES = {
  ranger: {name: 'Ranger', about: 'Hits from far away and never stands still', hp: 90, color: '#8fdc7a'},
  cleric: {name: 'Cleric', about: 'Keeps everybody on their ball', hp: 100, color: '#ffe9a8'},
  warrior: {name: 'Warrior', about: 'Goes first, hits hard, takes the knocks', hp: 140, color: '#ff8a6b'},
  wizard: {name: 'Wizard', about: 'Big magic, thin glass', hp: 75, color: '#b79bff'},
  paladin: {name: 'Paladin', about: 'A shield for the others, with a little healing', hp: 125, color: '#8fc7ff'},
  rogue: {name: 'Rogue', about: 'Quick, good at finding treasure, and the best at sneaking past glitches', hp: 85, color: '#ffd35c'},
  druid: {name: 'Druid', about: 'Heals, sends swarms, and makes whoever hits you sorry', hp: 95, color: '#7fd6a0'},
};
export const ALL = Object.keys(CLASSES), LATE = ['druid'], IDS = ALL.filter(c => !LATE.includes(c)); // LATE: classes somebody has to learn first. Nobody is born with one, so everybody keeps the class they always had
// Who the eight of the first story were, and what everybody else may have been, is in cartridges/island/story.json. past: what everybody may know. secret: what they tell once you've helped them (see quests)
const {pasts: FROM, turns: TURN, secrets: SECRET} = tale.others;
const hash = s => { let h = 41; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return h >>> 0; }, of = (l, s) => l[hash(s) % l.length];
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;

export const MATES = 3; // how many may come along
export const fresh = () => ({cls: {}, party: [], xps: {}, beaten: 0, caves: 0, ruins: 0, pits: 0, hard: {}, hunt: null, arms: [], charms: [], warned: false, big: {}, boons: {}, seen: []}); // boons, seen: see knacks.js
export const TOP = 20, FULL = 60 * (TOP - 1) ** 2; // the highest level, and the experience it takes: 60, 240, 540… Everybody has their own
export const xpOf = (h, n) => own(h.xps, n) || 0, levelOf = (h, n) => Math.min(TOP, 1 + Math.floor(Math.sqrt(xpOf(h, n) / 60)));
export const next = (h, n) => { const l = levelOf(h, n); return l >= TOP ? `${l}, the highest there is` : `${l}, next at ${60 * l * l - xpOf(h, n)} more experience`; };
export function learn(h, n, xp) { const was = levelOf(h, n); h.xps[n] = Math.min(FULL, xpOf(h, n) + Math.max(0, Math.round(xp))); return levelOf(h, n) > was; } // true when it's enough for a new level
export const share = (foe, l) => Math.min(4, Math.max(.5, 1 + .25 * (foe - l))); // there's more to learn from somebody stronger, so a newcomer catches up
export const rankOf = l => { const [a = 1, b = a] = [...l].sort((x, y) => y - x); return Math.round((a + b) / 2); }; // how strong a party is: its two best, so a beginner doesn't drag it down
export const green = (l, rank) => rank - l >= 3 && l < rank * .45; // far below the rest: hangs back and learns
export const born = n => role(n)?.class || of(IDS, n + ' trade'); // what somebody is unless the player says otherwise
export const classOf = (h, n) => own(h.cls, n) || born(n);
// about: what the player wrote when making somebody. parents: for those born here. life: 1 for a first life
export function past(n, {about = '', parents = [], elders = [], life = 0, trust = 100} = {}) { const c = born(n), again = life > 0 ? ' That was another life, though. I only remember it in pieces.' : ''; { const own = part(n)?.past; if (own) return own + again; } { const r = role(n); if (r) return again ? r.past + again + ' ' + r.later : r.guarded.find(g => trust < g.below)?.says || r.past; } if (parents.length) return `I was born right here, under this same sunset. ${parents.join(' and ')} raised me on soup and stories about before.${elders.length ? ` My grandparents are ${elders.join(', ').replace(/, ([^,]*)$/, ' and $1')}.` : ''}${again}`; if (about) return about + again; return `${of(FROM[c], n)}. ${of(TURN, n + ' turn')}${again}`; }
export const secret = (n, {parents = []} = {}) => part(n)?.secret || role(n)?.secret || (parents.length ? 'I’ve never been anywhere else. Some days I look at the sea for a very long time.' : of(SECRET, n + ' secret'));
export function clean(o, names, veterans = [], all = names) { // all: also children and stars, who keep what they half remember
  const h = fresh(); /* veterans: who had been adventuring when a party still shared one level */ if (!o || typeof o !== 'object') return h; h.warned = own(o, 'warned') === true; h.boons = cleanBoons(own(o, 'boons')); h.seen = cleanSeen(own(o, 'seen')); h.arms = cleanArms(own(o, 'arms'), names); h.charms = cleanCharms(own(o, 'charms'), names); for (const n of names) { const t = own(own(o, 'big'), n); if (Number.isFinite(t) && t > 0) h.big[n] = t; } /* when somebody's big spell is ready again */ for (const n of all) { const c = own(own(o, 'cls'), n); if (typeof c === 'string' && Object.hasOwn(CLASSES, c)) h.cls[n] = c; } { const x = own(o, 'xps'), good = v => Number.isFinite(v) && v > 0 ? Math.min(FULL, Math.floor(v)) : 0; for (const n of all) { const v = good(x && typeof x === 'object' ? own(x, n) : veterans.includes(n) ? o.xp : 0); if (v) h.xps[n] = v; } } h.caves = Number.isInteger(o.caves) && o.caves > 0 ? Math.min(1e6, o.caves) : 0; h.ruins = Number.isInteger(o.ruins) && o.ruins > 0 ? Math.min(1e6, o.ruins) : 0; h.pits = Number.isInteger(o.pits) && o.pits > 0 ? Math.min(1e6, o.pits) : 0; for (const k of ['cave', 'ruin', 'engine', 'server', 'pit']) { const v = own(own(o, 'hard'), k); if (Number.isInteger(v) && v > 0) h.hard[k] = Math.min(1e6, v); } h.beaten = Number.isInteger(o.beaten) && o.beaten > 0 ? Math.min(1e6, o.beaten) : 0; const q = own(o, 'hunt'); if (q && [6, 10, 15].includes(q.n) && Number.isInteger(q.base) && q.base >= 0) h.hunt = {n: q.n, base: Math.min(h.beaten, q.base)}; h.party = [...new Set(Array.isArray(o.party) ? o.party.slice(0, 9) : [])].filter(n => typeof n === 'string' && names.includes(n)).slice(0, MATES); return h; }
