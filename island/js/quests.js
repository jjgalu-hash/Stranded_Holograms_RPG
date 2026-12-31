// Quests: everybody has one that grows out of their past, and at the end they tell you their secret. Plain rules, no Claude.
// A step is one of: bring goods, look at glints, build things, go somewhere, ask somebody. say: what the log shows, then: what the giver thinks of it
import {born, secret} from './heroes.js';
import {tale, role} from './tale.js';
export const PLACES = Object.fromEntries(Object.entries(tale.places).map(([k, p]) => [k, [p.name, ...p.at]]));
export const questOf = n => role(n)?.quest || tale.others.quests[born(n)]; // the eight have their own, everybody else gets one that suits what they are
export const PAY = 25, XP = 60, MOST = 3; // coins and experience for a quest, and how many at a time
export const fresh = () => ({log: [], done: [], count: 0, tales: 3}); // count: quests ever finished. tales: 3 since the first eight have new stories
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const running = (q, n) => q.log.find(e => e.who === n) || null, stepOf = e => questOf(e.who).steps[e.step] || null;
export const LEAD = tale.main.lead, taken = q => q.log.filter(e => e.who !== LEAD).length; // the main quest starts with this one, so it takes none of the places
export const open = (q, n) => !q.done.includes(n) && !running(q, n) && (n === LEAD || taken(q) < MOST);
// ctx: {counts: {glint, build}, folk: grown-ups who are here, me}
function begin(e, ctx) { const s = stepOf(e); e.base = s && ctx.counts[s.do] || 0; e.to = null; if (s?.do === 'ask') { const l = ctx.folk.filter(n => n !== e.who && n !== ctx.me); e.to = l.includes(s.who) ? s.who : l[0] || null; } }
export function accept(q, n, ctx) { if (!open(q, n)) return null; const e = {who: n, step: 0, base: 0, to: null}; begin(e, ctx); q.log.push(e); return e; }
export function got(e, ctx) { const s = stepOf(e); return !s ? 0 : s.do === 'bring' ? Math.min(s.n, ctx.bag[s.good] || 0) : s.do === 'go' || s.do === 'ask' ? 0 : Math.max(0, Math.min(s.n, (ctx.counts[s.do] || 0) - e.base)); }
export const ready = (e, ctx) => { const s = stepOf(e); return !!s && s.n > 0 && got(e, ctx) >= s.n; };
export function next(q, e, ctx) { const now = stepOf(e), s = {...now, then: now.then.replaceAll('{to.', `{${e.to || 'nobody'}.`)}; e.step++; if (stepOf(e)) { begin(e, ctx); return {then: s.then, end: false}; } q.log.splice(q.log.indexOf(e), 1); q.done.push(e.who); q.count++; return {then: s.then, end: true}; } // true at the end: time for the secret
export function gone(q, n, ctx) { q.log = q.log.filter(e => e.who !== n || n === LEAD); /* the main quest waits for the next life, right where it was */ if (n !== LEAD) q.done = q.done.filter(o => o !== n); for (const e of q.log) if (e.to === n) begin(e, {...ctx, folk: ctx.folk.filter(o => o !== n)}); } // left, or a star: in the next life there's a new chance
export function clean(o, names) {
  const q = fresh(); if (!o || typeof o !== 'object') return q; const who = v => typeof v === 'string' && names.includes(v); q.done = [...new Set(Array.isArray(o.done) ? o.done.slice(0, 60) : [])].filter(n => n === LEAD || who(n)); q.count = Number.isInteger(o.count) && o.count >= q.done.length ? Math.min(1e6, o.count) : q.done.length; if (o.tales !== 3) q.done = q.done.filter(n => !role(n)); // the new stories are for everybody
  for (const e of Array.isArray(o.log) ? o.log.slice(0, 9) : []) if (e && (e.who === LEAD || who(e.who)) && !q.done.includes(e.who) && !running(q, e.who) && (e.who === LEAD || taken(q) < MOST) && Number.isInteger(e.step) && e.step >= 0 && e.step < questOf(e.who).steps.length) q.log.push({who: e.who, step: e.step, base: Number.isInteger(e.base) && e.base >= 0 ? Math.min(1e6, e.base) : 0, to: who(e.to) && e.to !== e.who ? e.to : null}); return q;
}
export {secret};
