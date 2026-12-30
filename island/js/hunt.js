// The villagers' own hunts: who goes, how often, and what they learn from it. Plain rules, no Claude, nobody dies.
import {TOP, FULL, xpOf, levelOf, share, learn} from './heroes.js';
const BRAVE = /\b(proud|bold|brave|fierce|daring|competitive|loyal|protective|restless|curious|adventurous|strong|stubborn)/i, TIMID = /\b(shy|timid|careful|cautious|nervous|anxious|gentle|quiet|fearful|clumsy|peaceful|worried)/i;
const KNOWN = {Kira: .7, Lysandra: .6, Julius: .3, Shizuka: .65, Jimbo: .15, MaryAnn: .9, Mike: .85, Steven: .5};
export function bold(name, self) { // 0.1 to 1: how gladly somebody goes
  let h = 11; for (const c of name) h = h * 33 + c.charCodeAt(0) >>> 0; const t = (self?.traits || []).join(' '), v = Object.hasOwn(KNOWN, name) ? KNOWN[name] : .25 + (h % 60) / 100; return Math.min(1, Math.max(.1, v + (BRAVE.test(t) ? .15 : 0) - (TIMID.test(t) ? .15 : 0)));
}
export const PLACE = [102, -51], MEET = [102, -41], PAUSE = [70, 130]; // on the cape behind the cave, between the two packs and far from every home. PAUSE: seconds between two hunts
export const capOf = top => Math.max(1, top - Math.min(3, Math.ceil(top / 3))); // villagers stay a few levels below the strongest one in the player's party
export function choose(l, bond, R = Math.random) { // l: [{name, lvl, bold}]. Two to four who get along, or nobody
  const lead = [...l].filter(a => R() < a.bold).sort((a, b) => b.bold * R() - a.bold * R())[0]; if (!lead) return null; const like = (a, b) => Math.min(bond(a.name, b.name), bond(b.name, a.name));
  const mates = l.filter(a => a !== lead && like(lead, a) >= 8 && R() < a.bold + .25).sort((a, b) => like(lead, b) + b.bold * 30 - like(lead, a) - a.bold * 30), out = [lead];
  for (const m of mates) if (out.length < 4 && out.every(o => like(o, m) > -10)) out.push(m); return out.length > 1 ? out.map(a => a.name) : null;
}
export function gain(h, n, xp, foe, cap) { // the further behind, the faster: they hear a lot from the player's party. True when it's enough for a new level
  const l = levelOf(h, n); if (l >= cap) return false; const most = Math.min(FULL, 60 * cap * cap - 1); return learn(h, n, Math.min(most - xpOf(h, n), xp * share(foe, l) * (1 + .8 * (cap - l))));
}
export const reborn = (h, n) => { const l = Math.floor(levelOf(h, n) / 2); return l > 1 ? 60 * (l - 1) ** 2 : 0; }; // what a new life still knows: half the level
const some = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
export function tells(names, beat, won, up) { // for the news. up: [[name, level]]
  return `${some(names)} went hunting ${won ? `and chased off ${beat === 1 ? 'a glitch' : beat + ' glitches'}.` : 'and came home early. The glitches were too strong this time.'}${up.length ? ' ' + some(up.slice(0, names.length > 2 ? 1 : 2).map(([n, l], i) => i ? `${n} level ${l}` : `${n} reached level ${l}`)) + '.' : ''}`;
}
