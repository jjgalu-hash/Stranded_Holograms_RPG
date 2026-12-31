// The rules of a camp: what lies around, what people carry home, what can be made of it, and how people fare. Only for cartridges that bring a camp.
// Nothing here draws or asks Claude. Whatever somebody does is one small request to act(), which says yes or no, so that later a server could be the one to answer.
// Nobody dies here. Whoever goes without for days slows down, then lies down, and somebody comes to look after them.
export const DAY = 240, NIGHT = .68, NEEDS = ['food', 'water', 'warmth'], SLOW = 1, WEAK = 2, OUT = 3; // seconds in a day, when night falls, and after how many days without something people feel it
export const GIFTS = {lead: 'Everybody nearby works faster', rope: 'Catches fish and gathers grass faster', care: 'Brings people back on their feet fastest', build: 'Builds faster', plants: 'Finds more to eat', cook: 'One catch or basket feeds more', tools: 'Works faster with tools', find: 'Brings back more water, and more from the wreck'};
export const LOOKS = {palm: 'palm', drift: 'drift', reed: 'reed', bush: 'bush', spring: 'spring', fish: 'fish', wreck: 'wreck'}, BUILDS = ['fire', 'leanto', 'bench'];
const own = (o, k) => o && typeof o === 'object' && !Array.isArray(o) && Object.hasOwn(o, k) ? o[k] : undefined, num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or, ID = /^[a-z]{2,12}$/;
const words = (v, n) => typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').trim().slice(0, n) : '', list = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const amounts = (o, goods) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 12)) if (Object.hasOwn(goods, k) && Number.isInteger(o[k]) && o[k] > 0) r[k] = Math.min(99, o[k]); return r; };
export function plan(o) { // the camp part of a cartridge, cleaned. Null when it has none, an error when it can't work
  if (!o || typeof o !== 'object') return null; const bad = m => { throw new Error('Cartridge, camp: ' + m); }, goods = {}, sources = {}, builds = {};
  for (const g of list(own(o, 'goods'), 16)) { const id = own(g, 'id'); if (!ID.test(id || '') || Object.hasOwn(goods, id)) bad('a good needs an id of its own'); goods[id] = {name: words(own(g, 'name'), 24) || id, food: num(own(g, 'food'), 0, 3, 0), water: num(own(g, 'water'), 0, 3, 0), burns: num(own(g, 'burns'), 0, 600, 0)}; }
  for (const b of list(own(o, 'builds'), 12)) { const id = own(b, 'id'); if (!ID.test(id || '') || Object.hasOwn(builds, id)) bad('a building needs an id of its own'); const look = own(b, 'look'); if (look !== undefined && !BUILDS.includes(look)) bad(id + ' needs a known look'); builds[id] = {name: words(own(b, 'name'), 24) || id, about: words(own(b, 'about'), 160), look: look || null, cost: amounts(own(b, 'cost'), goods), gives: amounts(own(b, 'gives'), goods), secs: num(own(b, 'secs'), .5, 60, 4), needs: own(b, 'needs'), tool: own(b, 'tool') === true, most: num(own(b, 'most'), 1, 20, 20)}; }
  for (const id in builds) { const n = builds[id].needs; builds[id].needs = typeof n === 'string' && Object.hasOwn(builds, n) && n !== id ? n : null; }
  for (const s of list(own(o, 'sources'), 12)) { const id = own(s, 'id'); if (!ID.test(id || '') || Object.hasOwn(sources, id) || !Object.hasOwn(LOOKS, own(s, 'look'))) bad('a place to gather needs an id and a known look'); const needs = own(s, 'needs'); sources[id] = {look: s.look, does: words(own(s, 'does'), 40) || 'Gather', gives: amounts(own(s, 'gives'), goods), secs: num(own(s, 'secs'), .5, 30, 3), again: num(own(s, 'again'), 0, 20, 1), many: Math.round(num(own(s, 'many'), 1, 40, 6)), needs: typeof needs === 'string' && Object.hasOwn(builds, needs) ? needs : null}; }
  if (!Object.keys(sources).length || !Object.values(builds).some(b => b.look === 'fire')) bad('it needs something to gather and a fire');
  const goals = list(own(o, 'goals'), 20).map(g => { const w = own(g, 'when'); return {say: words(own(g, 'say'), 200), have: amounts(own(w, 'have'), goods), built: Object.fromEntries(Object.entries(own(w, 'built') || {}).slice(0, 8).filter(([k, n]) => Object.hasOwn(builds, k) && Number.isInteger(n) && n > 0)), days: num(own(w, 'days'), 0, 99, 0)}; }).filter(g => g.say);
  return {goods, sources, builds, goals, start: amounts(own(o, 'start'), goods), done: words(own(o, 'done'), 300)};
}

/* ---------- a camp in a save ---------- */
export const fresh = P => ({t: DAY * .12, bag: {...P.start}, people: {}, built: [], used: {}, tools: [], goal: 0, next: 1, told: {}});
const newcomer = () => ({food: .1, water: .15, warmth: 0, job: 'auto', out: 0});
export function clean(o, P, names) {
  const c = fresh(P); if (!o || typeof o !== 'object') { for (const n of names) c.people[n] = newcomer(); return c; }
  c.t = num(own(o, 't'), 0, 1e8, c.t); c.bag = amounts(own(o, 'bag'), P.goods); c.goal = Math.round(num(own(o, 'goal'), 0, P.goals.length, 0)); c.tools = list(own(o, 'tools'), 12).filter((k, i, l) => typeof k === 'string' && Object.hasOwn(P.builds, k) && P.builds[k].tool && l.indexOf(k) === i);
  for (const n of names) { const p = own(own(o, 'people'), n), q = c.people[n] = newcomer(); if (!p) continue; for (const k of NEEDS) q[k] = num(own(p, k), 0, OUT, q[k]); q.job = Object.hasOwn(JOBS, own(p, 'job')) ? p.job : 'auto'; q.out = num(own(p, 'out'), 0, 1e6, 0); }
  for (const b of list(own(o, 'built'), 60)) { const k = own(b, 'kind'), x = own(b, 'x'), z = own(b, 'z'); if (typeof k !== 'string' || !Object.hasOwn(P.builds, k) || !P.builds[k].look || !Number.isFinite(x) || !Number.isFinite(z) || Math.abs(x) > 200 || Math.abs(z) > 200) continue; c.built.push({id: c.next++, kind: k, x, z, r: num(own(b, 'r'), -7, 7, 0), fuel: num(own(b, 'fuel'), 0, 2000, 0)}); }
  const u = own(o, 'used'); if (u && typeof u === 'object') for (const k of Object.keys(u).slice(0, 300)) if (/^[a-z]{2,12}\.\d{1,2}$/.test(k)) c.used[k] = num(u[k], 0, 1e9, 0); return c;
}
export const JOBS = {auto: 'Whatever is needed', food: 'Find food', water: 'Fetch water', wood: 'Gather wood', grass: 'Gather grass', rest: 'Stay by the fire'};

/* ---------- how things stand ---------- */
export const hour = c => c.t % DAY / DAY, day = c => Math.floor(c.t / DAY) + 1, dark = c => { const h = hour(c), s = (a, b) => { const x = Math.min(1, Math.max(0, (h - a) / (b - a))); return x * x * (3 - 2 * x); }; return h < .5 ? 1 - s(0, .05) : s(NIGHT - .06, NIGHT + .04); }, night = c => dark(c) > .5; // 0 by day, 1 at night
export const worst = q => NEEDS.reduce((a, k) => q[k] > q[a] ? k : a, 'food'), state = q => q.out > 0 ? 'out' : q[worst(q)] >= WEAK ? 'weak' : q[worst(q)] >= SLOW ? 'slow' : 'well';
export const speed = q => ({out: 0, weak: .4, slow: .65, well: 1})[state(q)];
export const have = (c, cost) => Object.entries(cost).every(([k, n]) => (c.bag[k] || 0) >= n), lit = (P, c) => c.built.filter(b => P.builds[b.kind].look === 'fire' && b.fuel > 0);
const near = (P, c, who, look, r) => c.built.some(b => P.builds[b.kind].look === look && (look !== 'fire' || b.fuel > 0) && Math.hypot(b.x - who.x, b.z - who.z) < r);
export const count = (P, c, kind) => P.builds[kind].tool ? +c.tools.includes(kind) : c.built.filter(b => b.kind === kind).length, ready = (c, s, i) => (c.used[s + '.' + i] || 0) <= c.t;
export const buildable = (P, c, kind) => { const b = P.builds[kind]; return b.needs && !count(P, c, b.needs) ? `Needs ${P.builds[b.needs].name.toLowerCase()} first` : count(P, c, kind) >= (b.tool ? 1 : b.most) ? 'You have this' : have(c, b.cost) ? '' : 'Not enough yet'; };
const pay = (c, cost) => { for (const k in cost) c.bag[k] -= cost[k]; }, add = (c, got) => { for (const k in got) c.bag[k] = Math.min(999, (c.bag[k] || 0) + got[k]); };
export const pace = (gift, what, led) => (led ? 1.25 : 1) * (gift === 'build' && what === 'build' ? 2 : gift === 'rope' && (what === 'fish' || what === 'reed') ? 1.8 : gift === 'care' && what === 'care' ? 2.5 : 1); // how much faster than usual

/* ---------- what somebody does. who: {name, gift, x, z}. Returns {ok, got, …} or {no: why not} ---------- */
export function act(P, c, who, q) {
  const me = own(c.people, who.name); if (!me) return {no: 'They don’t live here'}; if (me.out > 0) return {no: 'They can’t get up'}; const gift = who.gift;
  if (q.do === 'gather') {
    const s = own(P.sources, q.what), key = q.what + '.' + q.i; if (!s || !Number.isInteger(q.i) || q.i < 0 || q.i >= s.many) return {no: 'There is nothing there'}; if (s.needs && !count(P, c, s.needs)) return {no: `That takes ${/^[aeiou]/i.test(P.builds[s.needs].name) ? 'an' : 'a'} ${P.builds[s.needs].name.toLowerCase()}`}; if (!ready(c, q.what, q.i)) return {no: 'Nothing left here for now'};
    const got = {...s.gives}; for (const k in got) if (gift === 'plants' && P.goods[k].food && s.look !== 'fish' || gift === 'find' && (P.goods[k].water || s.look === 'wreck') || gift === 'cook' && P.goods[k].food && got[k] < 2) got[k]++; if (s.look !== 'spring') c.used[key] = c.t + s.again * DAY; add(c, got); return {ok: true, got};
  }
  if (q.do === 'eat' || q.do === 'drink') { const need = q.do === 'eat' ? 'food' : 'water', k = Object.keys(P.goods).filter(k => P.goods[k][need] && c.bag[k] > 0).sort((a, b) => P.goods[a][need] - P.goods[b][need])[0]; if (!k) return {no: q.do === 'eat' ? 'There is nothing to eat' : 'There is no water in the camp'}; if (me[need] < .15) return {no: q.do === 'eat' ? 'Not hungry' : 'Not thirsty'}; c.bag[k]--; const warm = need === 'food' && near(P, c, who, 'fire', 6) ? 1.5 : 1; me[need] = Math.max(0, me[need] - P.goods[k][need] * warm); return {ok: true, used: k, warm: warm > 1}; } // food by the fire does twice the good, nearly
  if (q.do === 'sip') { me.water = 0; return {ok: true}; } // straight from the spring
  if (q.do === 'build') { const b = own(P.builds, q.what); if (!b) return {no: 'Nobody knows how to make that'}; const no = buildable(P, c, q.what); if (no) return {no}; if (b.look && !(Number.isFinite(q.x) && Number.isFinite(q.z))) return {no: 'Where?'}; pay(c, b.cost); add(c, b.gives); if (b.tool) c.tools.push(q.what); else if (b.look) c.built.push({id: c.next++, kind: q.what, x: q.x, z: q.z, r: q.r || 0, fuel: b.look === 'fire' ? DAY * .5 : 0}); return {ok: true, made: b}; }
  if (q.do === 'feed') { const f = c.built.find(b => b.id === q.id), k = Object.keys(P.goods).filter(k => P.goods[k].burns && c.bag[k] > 0).sort((a, b) => P.goods[b].burns - P.goods[a].burns)[0]; if (!f || P.builds[f.kind].look !== 'fire') return {no: 'There is no fire here'}; if (f.fuel > DAY * 1.5) return {no: 'It’s burning well'}; if (!k) return {no: 'There is no wood to burn'}; c.bag[k]--; f.fuel += P.goods[k].burns; return {ok: true}; }
  if (q.do === 'care') { const p = own(c.people, q.who); if (!p || !(p.out > 0)) return {no: 'They’re up already'}; for (const n of ['water', 'food']) { const k = Object.keys(P.goods).find(k => P.goods[k][n] && c.bag[k] > 0); if (k && p[n] > SLOW) c.bag[k]--; } for (const n of NEEDS) p[n] = Math.min(p[n], .9); p.out = 0; return {ok: true}; } // kindness is enough: with an empty camp it still works
  if (q.do === 'job') { if (!Object.hasOwn(JOBS, q.job) || !Object.hasOwn(c.people, q.who)) return {no: 'No such job'}; c.people[q.who].job = q.job; return {ok: true}; } return {no: 'Nobody knows how to do that'};
}

/* ---------- time passes. where: {name: {x, z, kid}}. Returns what happened ---------- */
export function tick(P, c, dt, where) {
  const was = {day: day(c), night: night(c)}, out = []; c.t += dt; const d = dt / DAY, cold = night(c); if (day(c) !== was.day) out.push({what: 'morning', day: day(c)}); if (cold && !was.night) out.push({what: 'night'});
  for (const b of c.built) if (b.fuel > 0) { b.fuel = Math.max(0, b.fuel - dt); if (!b.fuel) out.push({what: 'cold', id: b.id}); }
  for (const n in where) { const q = c.people[n] ||= newcomer(), w = where[n], before = state(q); if (q.out > 0) { q.out += dt; continue; } if (w.kid) { for (const k of NEEDS) q[k] = Math.min(q[k], SLOW); }
    q.food = Math.min(OUT, q.food + d); q.water = Math.min(OUT, q.water + d); const fire = near(P, c, w, 'fire', 7), roof = near(P, c, w, 'leanto', 4); q.warmth = Math.min(OUT, Math.max(0, q.warmth + (fire ? -d * 8 : !cold ? -d * 2.5 : roof ? 0 : d * 3.4))); // one night in the open takes about a day's worth out of somebody
    if (q[worst(q)] >= OUT && !w.kid) { q.out = dt; out.push({what: 'faint', who: n, why: worst(q)}); } else if (state(q) !== before && state(q) !== 'well' && before !== 'weak') out.push({what: state(q), who: n, why: worst(q)}); }
  const l = Object.keys(where).map(n => c.people[n]); if (l.length && l.every(q => q.out > DAY * .15)) { const n = Object.keys(where).sort((a, b) => c.people[b].out - c.people[a].out)[0], q = c.people[n]; q.out = 0; for (const k of NEEDS) q[k] = Math.min(q[k], .9); out.push({what: 'tide', who: n}); for (const k in P.goods) if (P.goods[k].food || P.goods[k].water) c.bag[k] = Math.max(c.bag[k] || 0, 3); } // when nobody is left standing, the sea is kind once
  while (c.goal < P.goals.length && reached(P, c, P.goals[c.goal])) { c.goal++; out.push({what: 'goal', n: c.goal}); } return out;
}
export const reached = (P, c, g) => have(c, g.have) && Object.entries(g.built).every(([k, n]) => count(P, c, k) >= n) && day(c) > g.days;

/* ---------- what the others do by themselves: one plain choice at a time. busy: what is already being fetched ---------- */
export function choose(P, c, n, {busy = {}, tended = [], reach}) { // reach(what): the index of the nearest ready place, or -1
  const q = c.people[n], food = k => P.goods[k].food > 0, water = k => P.goods[k].water > 0, sum = f => Object.keys(P.goods).filter(f).reduce((s, k) => s + (c.bag[k] || 0), 0), many = Object.keys(c.people).length, fires = lit(P, c), any = c.built.filter(b => P.builds[b.kind].look === 'fire');
  const down = Object.keys(c.people).find(o => c.people[o].out > 0 && !tended.includes(o)); if (down && q.job !== 'none') return {do: 'care', who: down};
  if (q.water > .6 && sum(water)) return {do: 'drink'}; if (q.food > .7 && sum(food)) return {do: 'eat'}; if (q.water > .9) { const s = Object.keys(P.sources).find(s => P.sources[s].look === 'spring'), i = s ? reach(s) : -1; if (i >= 0) return {do: 'sip', what: s, i}; }
  if (any.length && (night(c) || hour(c) > NIGHT - .1)) { const low = any.find(b => b.fuel < DAY * .4); if (low && !busy.feed && sum(k => P.goods[k].burns > 0)) return {do: 'feed', id: low.id}; } if (fires.length && (state(q) !== 'well' && q.warmth > .5 || night(c) && dark(c) > .8 || q.job === 'rest')) return {do: 'rest', id: fires[0].id}; if (state(q) === 'weak' && q.food < WEAK && q.water < WEAK) return fires.length ? {do: 'rest', id: fires[0].id} : null; if (night(c) && !fires.length && q.warmth > .8) return null;
  const wants = Object.keys(P.goods).filter(k => !q.job || q.job === 'auto' ? true : q.job === 'food' ? food(k) : q.job === 'water' ? water(k) : k === q.job).map(k => { const full = food(k) || water(k) ? many * 1.5 : P.goods[k].burns ? 8 : 6, on = busy[k] || 0, stock = food(k) ? sum(food) : water(k) ? sum(water) : c.bag[k] || 0; return [k, (stock + on * 2) / full]; }).filter(([, f]) => f < (q.job === 'auto' ? 1 : 3)).sort((a, b) => a[1] - b[1]);
  for (const [k] of wants) for (const s in P.sources) { if (!P.sources[s].gives[k] || P.sources[s].needs && !count(P, c, P.sources[s].needs)) continue; const i = reach(s); if (i >= 0) return {do: 'gather', what: s, i, good: k}; } return null;
}
