// Elections. Everybody grown up votes, by how they feel about the candidates and by what is promised. Plain rules, no Claude.
export const TERM = 1200, RACE = 240, FIRST = 90; // seconds with the town open: a mayor's term (five island days), a campaign (one day), and the wait before the first one
// Every promise is kept: while the mayor is in office the town really works that way (see the rule in trade.js).
export const PLANS = {
  meals: {name: 'Bigger pots', does: 'Cooks make more meals from the same food', line: 'Vote for me, and nobody sees the bottom of the pot again.', wise: /cook|bak|food|bread|soup|toast/i},
  pay: {name: 'Better pay', does: 'Everyone earns a quarter more for their work', line: 'Vote for me. Work should pay, and I’ve counted: it doesn’t yet.', wise: /count|list|coin|precise|stor/i},
  green: {name: 'Greener land', does: 'Trees and crops grow back faster', line: 'Vote for me, and I’ll be nice to the trees. They remember.', wise: /tree|pine|garden|earth|pebble|animal/i},
  rest: {name: 'Shorter days', does: 'People work less and have more time for each other', line: 'Vote for me. Short days, long evenings. Well, one long evening. It’s always sunset.', wise: /quiet|patient|nap|slow|wave|cloud/i},
  party: {name: 'A feast every day', does: 'Once a day everyone gets along a little better', line: 'Vote for me, and there’s a party every day. Bring your own ball.', wise: /laugh|joke|pun|sing|chat|danc|stor/i},
};
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
const hash = s => { let h = 23; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 13) >>> 0) % 1000 / 1000; };
export const fresh = () => ({who: null, plan: null, next: null, party: 0, race: null, last: null}); // last: how the last election went

// how much somebody likes a promise, from 0 to 1. ctx.town is the economy, ctx.about what is known of a person
export function wish(n, plan, {town, about}) {
  let v = hash(n + plan) * .5; if (PLANS[plan].wise.test(about(n))) v += .35; const job = own(town.job, n), coins = own(town.coins, n) || 0;
  if (plan === 'meals') v += (own(town.hunger, n) || 0) > 1.2 ? .4 : job === 'cook' ? .2 : 0; if (plan === 'pay') v += coins < 8 ? .35 : 0; if (plan === 'green') v += job === 'farmer' || job === 'forester' ? .3 : 0; if (plan === 'rest') v += coins > 25 ? .3 : 0; if (plan === 'party') v += .2; return Math.min(1, v);
}
// who a voter picks, and the main reason. Liking somebody counts most, a good promise can still win a stranger over
export function choose(v, stand, ctx) {
  const all = stand.map(c => { const like = ctx.bond(v, c.who) / 100, want = wish(v, c.plan, ctx), love = ctx.partner(v) === c.who; return {who: c.who, score: like * 1.1 + want + (love ? .5 : 0), why: love ? 'love' : like * 1.1 > want ? 'like' : like < -.1 ? 'despite' : 'plan'}; }).sort((a, b) => b.score - a.score); return all[0];
}
export const WHY = {love: 'voted for their other half', like: 'likes them', plan: 'likes the promise', despite: 'likes the promise, not the person', you: 'your vote'};
export function call(m, t, adults, ctx, rand = Math.random) { // a new campaign: the three best liked, give or take, each with a promise that suits them. The mayor may run again
  if (adults.length < 2) return false; const fame = n => adults.reduce((s, o) => s + (o === n ? 0 : ctx.bond(o, n)), 0) / adults.length + rand() * 40, l = [...adults].map(n => [n, fame(n)]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(e => e[0]), left = Object.keys(PLANS); if (l.includes(m.who)) l.sort((a, b) => (b === m.who) - (a === m.who)); // the mayor keeps their promise
  m.race = {ends: t + RACE, vote: null, stand: l.map(who => { const plan = who === m.who && left.includes(m.plan) ? m.plan : left.sort((a, b) => wish(who, b, ctx) - wish(who, a, ctx))[0]; left.splice(left.indexOf(plan), 1); return {who, plan}; })}; return true;
}
export function count(m, t, voters, me, ctx) { // the votes are in
  const stand = m.race.stand, votes = voters.filter(v => !stand.some(c => c.who === v)).map(v => { /* candidates sit it out, or half the votes would be for themselves */ if (v === me) return m.race.vote ? {v, who: m.race.vote, why: 'you'} : null; const c = choose(v, stand, ctx); return {v, who: c.who, why: c.why}; }).filter(Boolean);
  const got = who => votes.filter(x => x.who === who).length, warm = who => voters.reduce((s, v) => s + (v === who ? 0 : ctx.bond(v, who)), 0), won = [...stand].sort((a, b) => got(b.who) - got(a.who) || warm(b.who) - warm(a.who))[0]; // a tie goes to whoever is better liked
  m.last = {stand: stand.map(c => ({...c, n: got(c.who)})).sort((a, b) => b.n - a.n || (b.who === won.who) - (a.who === won.who)), votes, won: won.who}; m.who = won.who; m.plan = won.plan; m.next = t + TERM; m.party = t; m.race = null; return won;
}
export function gone(m, n, t) { // somebody left the island, or became a star
  if (m.who === n) { m.who = m.plan = null; m.next = t + 60; } if (m.race) { m.race.stand = m.race.stand.filter(c => c.who !== n); if (m.race.vote === n) m.race.vote = null; if (m.race.stand.length < 2) { m.race = null; m.next = t + 30; } } if (m.last && (m.last.won === n || m.last.stand.some(c => c.who === n) || m.last.votes.some(x => x.v === n))) m.last = null;
}
export function clean(o, names, t) { // from the save, with nothing taken on trust
  const m = fresh(), who = v => typeof v === 'string' && names.includes(v) ? v : null, plan = v => typeof v === 'string' && Object.hasOwn(PLANS, v) ? v : null; if (!o || typeof o !== 'object') return m; if (who(own(o, 'who')) && plan(own(o, 'plan'))) { m.who = o.who; m.plan = o.plan; }
  m.next = num(own(o, 'next'), 0, t + TERM, null); m.party = num(own(o, 'party'), 0, t, t); const list = v => { const seen = new Set(); return (Array.isArray(v) ? v.slice(0, 5) : []).filter(c => c && who(c.who) && plan(c.plan) && !seen.has(c.who) && seen.add(c.who)); };
  const r = own(o, 'race'); if (r && list(r.stand).length >= 2) { const stand = list(r.stand).map(c => ({who: c.who, plan: c.plan})); m.race = {ends: num(r.ends, 0, t + RACE, t + RACE), stand, vote: stand.some(c => c.who === r.vote) ? r.vote : null}; }
  const l = own(o, 'last'); if (l && list(l.stand).length >= 2 && who(l.won)) m.last = {won: l.won, stand: list(l.stand).map(c => ({who: c.who, plan: c.plan, n: Math.floor(num(c.n, 0, 200, 0))})), votes: (Array.isArray(l.votes) ? l.votes.slice(0, 200) : []).filter(x => x && who(x.v) && who(x.who) && typeof x.why === 'string' && Object.hasOwn(WHY, x.why)).map(x => ({v: x.v, who: x.who, why: x.why}))}; return m;
}
