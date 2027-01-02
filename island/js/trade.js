// The town's economy: goods, coins, jobs and hunger. Plain rules, no Claude. Time only passes while the game is open.
// Wood comes from trees that grow back, crops from the fields, eggs from the chickens. A cook turns crops into meals and a carpenter turns wood into
// tools and furniture. One town chest pays for work and takes in what people spend, so coins go round and round.
import {eggOf} from './finds.js';
export const DAY = 240, SHIFT = .6, REGROW = 260, RIPEN = 190, LAY = 150; // seconds: a day, the part of it people work, a tree, a crop, an egg
export const GOODS = {wood: ['Wood', 2, 14], crops: ['Vegetables', 2, 14], eggs: ['Eggs', 2, 6], meals: ['Meals', 4, 12], tools: ['Tools', 8, 4], furniture: ['Furniture', 14, 4], beer: ['Beer', 3, 4]}; // name, usual price, how many the town likes to have
export const many = (g, n) => n + ' ' + (n === 1 && {crops: 'vegetable', eggs: 'egg', meals: 'meal', tools: 'tool'}[g] || GOODS[g][0].toLowerCase());
export const JOBS = {farmer: 'Farmer', cook: 'Cook', forester: 'Forester', shopkeeper: 'Shopkeeper', carpenter: 'Carpenter', builder: 'Builder'};
const ORDER = ['farmer', 'cook', 'forester', 'shopkeeper', 'carpenter', 'builder', 'farmer', 'forester', 'farmer', 'cook', 'carpenter', 'farmer', 'forester', 'builder', 'farmer', 'forester', 'shopkeeper', 'farmer', 'cook', 'forester', 'builder', 'cook', 'farmer', 'carpenter', 'farmer', 'cook', 'forester', 'builder', 'farmer', 'shopkeeper', 'cook', 'forester', 'farmer', 'carpenter', 'farmer', 'cook'];
const LIKES = {farmer: /pebble|crop|garden|bread|patient|early|animal|chicken|earth/i, cook: /bak|cook|food|bread|hungry|toast|soup/i, forester: /tree|pine|wood|quiet|strong|map/i, shopkeeper: /talk|stor|count|list|joke|pun|chat|coin/i, carpenter: /careful|precise|build|corner|craft|tidy/i, builder: /tower|build|cube|corner|home|strong/i};
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or, whole = (v, hi, or = 0) => Math.floor(num(v, 0, hi, or));
export const TREES = 22, FIELDS = 12, NESTS = 5;
export const fresh = () => ({open: false, rule: null, t: 0, chest: 260, coins: {}, job: {}, kept: {}, was: {}, hunger: {}, stock: {wood: 8, crops: 8, eggs: 2, meals: 8, tools: 1, furniture: 1, beer: 0}, bag: {coins: 10, wood: 0, crops: 0, eggs: 0, meals: 0, tools: 0, furniture: 0, beer: 0}, trees: Array(TREES).fill(-9999), fields: Array.from({length: FIELDS}, (_, i) => -i * 40), nests: Array.from({length: NESTS}, (_, i) => -i * 40), rare: Array(NESTS).fill(null), due: {silver: wait7('silver'), golden: wait7('golden')}, did: {}});

// t.rule is the mayor's promise (see mayor.js): meals, pay, green, rest or party
export const perks = {lamps: false, greenhouse: false}; // village projects that stand, see works.js
export const working = t => t.t % DAY < DAY * ((t.rule === 'rest' ? .45 : SHIFT) + (perks.lamps ? .1 : 0));
const folk = t => Math.max(1, (t.folk || 0) / 45); // a big village keeps a bigger pantry and gets more out of every field. Up to 45 grown-ups nothing changes
const slow = r => (r === 'green' ? .7 : 1) * (perks.greenhouse ? .75 : 1);
export function govern(t, rule) { if ((t.rule || null) === (rule || null)) return; const k = slow(rule) / slow(t.rule), turn = (l, full) => l.map(v => t.t - Math.min(full * slow(t.rule), t.t - v) * k); t.trees = turn(t.trees, REGROW); t.fields = turn(t.fields, RIPEN); t.rule = rule || null; } // what is half grown stays half grown
export const treeAt = (t, i) => Math.min(1, (t.t - t.trees[i]) / (REGROW * slow(t.rule))), fieldAt = (t, i) => Math.min(1, (t.t - t.fields[i]) / (RIPEN * slow(t.rule))), laid = (t, i) => t.t - t.nests[i] >= LAY;
export const price = (t, g) => Math.max(1, Math.round(GOODS[g][1] * Math.min(2, Math.max(.6, 1.6 - .6 * t.stock[g] / GOODS[g][2])))); // scarce things cost more
export const offer = (t, g) => Math.max(1, Math.floor(price(t, g) * .75)); // what the store pays the player
export const mood = (t, n) => { const h = own(t.hunger, n) || 0; return h > 1.6 ? 'hungry and grumpy' : h > 1 ? 'getting hungry' : 'well fed'; };
export const pace = (t, n) => (own(t.hunger, n) || 0) > 1.6 ? .6 : 1; // nobody starves. They just get slow and cross
const pick = (n, j) => { let h = 11; for (const c of n + j) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h ^ h >>> 13) >>> 0) % 1000 / 1000; };

export const shut = new Set(); // jobs that nobody can do until their building is repaired, see repairs.js
export function employ(t, adults, about = () => '') { // everybody gets work they would like, as long as the town needs it. Jobs given by the player stay
  const want = {}, have = {}, order = ORDER.filter(j => !shut.has(j)); order.slice(0, adults.length).forEach(j => { want[j] = (want[j] || 0) + 1; }); for (const n of adults) if (t.job[n]) have[t.job[n]] = (have[t.job[n]] || 0) + 1;
  const like = (n, j) => pick(n, j) + (LIKES[j].test(about(n)) ? 1 : 0), short = j => (want[j] || 0) - (have[j] || 0);
  for (const n of adults) if (!t.job[n]) { const open = Object.keys(JOBS).filter(j => short(j) > 0); const j = (['farmer', 'cook'].find(j => open.includes(j) && !have[j])) || open.sort((a, b) => like(n, b) - like(n, a))[0] || 'farmer'; t.job[n] = j; have[j] = (have[j] || 0) + 1; }
  for (const j of ['farmer', 'cook', 'forester', 'carpenter', 'shopkeeper']) if (!have[j] && !shut.has(j) && adults.length >= order.indexOf(j) + 1) { const n = adults.filter(n => !t.kept[n] && (short(t.job[n]) < 0 || have[t.job[n]] > 1)).sort((a, b) => like(b, j) - like(a, j))[0]; if (n) { have[t.job[n]]--; t.job[n] = j; have[j] = 1; } } // somebody changes trade when nobody does a job that is needed
}
// While farmers and cooks travel with the player, the people at home do their work. t.was remembers what a stand-in does otherwise
export function back(t) { const l = {...t.was}; for (const n in l) if (!t.kept[n]) t.job[n] = l[n]; t.was = {}; return l; }
export function cover(t, home, out, about = () => '', before = {}) { // home: grown-ups who are here. out: those who aren't. Nobody leaves a job the player gave them
  const doing = j => home.filter(n => t.job[n] === j).length, rank = ['builder', 'shopkeeper', 'carpenter', 'forester'], like = (n, j) => (before[n] ? 4 : 0) + pick(n, j) + (LIKES[j].test(about(n)) ? 1 : 0);
  const step = (j, spare) => { const l = home.filter(n => !t.kept[n] && !t.was[n] && t.job[n] && t.job[n] !== j && (doing(t.job[n]) > 1 || t.job[n] === 'builder' || spare && rank.includes(t.job[n]))), cost = n => doing(t.job[n]) > 1 ? 0 : 1 + rank.indexOf(t.job[n]); const n = l.sort((a, b) => cost(a) - cost(b) || like(b, j) - like(a, j))[0]; if (n) { t.was[n] = t.job[n]; t.job[n] = j; } return !!n; };
  const gone = j => !shut.has(j) && out.some(n => t.job[n] === j), many = Math.ceil((home.length + out.length) / 5);
  for (const j of ['farmer', 'cook']) if (gone(j) && !doing(j)) step(j, true);
  for (const j of ['forester', 'carpenter', 'shopkeeper']) if (gone(j) && !doing(j)) step(j, false);
  const lost = out.filter(n => t.job[n] === 'farmer').length; for (let i = 1; gone('farmer') && i < lost && doing('farmer') < many; i++) if (!step('farmer', false)) break;
}
export const urgent = (t, n) => ['farmer', 'cook'].includes(t.job[n]) && t.stock.meals + t.stock.crops + t.stock.eggs < 8 * folk(t); // the pantry is empty: farmers and cooks work late and don't go off hunting
// what somebody does next in their job: {do, i, secs}, or null when there is nothing to do. busy: 'chop3' and so on, taken by others
export function task(t, n, busy) {
  const s = t.stock, j = t.job[n], first = (len, ok, k) => { for (let i = 0, a = Math.floor(pick(n, k) * len); i < len; i++) { const q = (a + i) % len; if (ok(q) && !busy.has(k + q)) return q; } return -1; };
  const chop = () => { const i = s.wood < 40 ? first(TREES, i => treeAt(t, i) >= 1, 'chop') : -1; return i < 0 ? null : {do: 'chop', i, secs: 9}; };
  if (j === 'forester') return chop();
  if (j === 'farmer') { let i = s.crops < 8 * folk(t) ? first(FIELDS, i => fieldAt(t, i) >= 1, 'pick') : -1; if (i >= 0) return {do: 'pick', i, secs: 7}; /* an armful of vegetables before one egg */ i = s.eggs < 14 ? first(NESTS, i => laid(t, i) && !kept7(t, i), 'egg') : -1; if (i >= 0) return {do: 'egg', i, secs: 3}; i = s.crops < 40 * folk(t) ? first(FIELDS, i => fieldAt(t, i) >= 1, 'pick') : -1; return i < 0 ? null : {do: 'pick', i, secs: 7}; }
  if (j === 'cook') return s.meals < 24 * folk(t) && s.crops + s.eggs >= 2 ? {do: 'cook', i: 0, secs: 10} : null;
  if (j === 'carpenter') return s.tools < 3 && s.wood >= 2 && !(s.furniture < 1 && s.tools > 0) ? {do: 'tool', i: 0, secs: 11} : s.furniture < 6 && s.wood >= 4 ? {do: 'chair', i: 0, secs: 14} : null;
  if (j === 'shopkeeper') return {do: 'mind', i: 0, secs: 22};
  if (j === 'builder') return s.wood < 24 ? chop() : null;
  return null;
}
const WAGE = {chop: 6, pick: 5, egg: 2, cook: 5, tool: 7, chair: 9, mind: 5, home: 15};
function pay(t, n, w) { const p = Math.min(t.chest, Math.max(1, Math.round(w * (t.rule === 'pay' ? 1.25 : 1) * Math.min(1.2, Math.max(.2, t.chest / 200))))); t.chest -= p; t.coins[n] = (t.coins[n] || 0) + p; return p; }
export function finish(t, n, k) { // the work is done: goods go to the town, coins to the worker. False when somebody else was first
  const s = t.stock;
  if (k.do === 'chop') { if (treeAt(t, k.i) < 1) return false; t.trees[k.i] = t.t; s.wood += s.tools > 0 ? 5 : 3; }
  else if (k.do === 'pick') { if (fieldAt(t, k.i) < 1) return false; t.fields[k.i] = t.t; s.crops += Math.round((s.tools > 1 ? 4 : 3) * folk(t)); }
  else if (k.do === 'egg') { if (!laid(t, k.i)) return false; emptied(t, k.i); s.eggs++; }
  else if (k.do === 'cook') { if (s.crops + s.eggs < 2) return false; const e = Math.min(1, s.eggs, 1); const c = Math.min(s.crops, 2 - e); s.crops -= c; s.eggs -= 2 - c; s.meals += Math.round((t.rule === 'meals' ? 6 : 4) * folk(t)); }
  else if (k.do === 'tool') { if (s.wood < 2) return false; s.wood -= 2; s.tools++; } else if (k.do === 'chair') { if (s.wood < 4) return false; s.wood -= 4; s.furniture++; }
  if ((k.do === 'chop' || k.do === 'pick') && s.tools > 0 && Math.floor(t.t) % 9 === 0) s.tools--; // tools wear out
  pay(t, n, WAGE[k.do] || 3); return true;
}
export function homeBuilt(t, n) { t.stock.wood = Math.max(0, t.stock.wood - 8); pay(t, n, WAGE.home); }
export const hungry = (t, n) => !(t.job[n] === 'cook' && t.stock.meals < 1 && t.stock.crops + t.stock.eggs >= 2) && !(t.job[n] === 'farmer' && urgent(t, n) && t.fields.some((_, i) => fieldAt(t, i) >= 1)) && (own(t.hunger, n) || 0) > (working(t) ? .95 : .55);
export function eat(t, n) { // a meal if there is one, raw vegetables if not. Returns what they had
  for (const [g, fills] of [['meals', 9], ['eggs', .5], ['crops', .5]]) if (t.stock[g] >= 1) { for (let i = 0; i < (g === 'meals' ? 1 : 4) && t.stock[g] >= 1 && (!i || t.hunger[n] > .3); i++) { const p = Math.min(t.coins[n] || 0, price(t, g)); t.stock[g]--; t.coins[n] = (t.coins[n] || 0) - p; t.chest += p; t.hunger[n] = Math.max(0, (t.hunger[n] || 0) - fills); } return g; } return null; // whoever is broke still gets fed
}
export const SPARE = 2; // the last ones in the store are for the player
export function shop(t, n) { const p = price(t, 'furniture'); if ((t.coins[n] || 0) < p + 12 || t.stock.furniture <= SPARE) return false; t.stock.furniture--; t.coins[n] -= p; t.chest += p; return true; }
const FULL = 1.5, WAGES = 60, RICH = 400; // from how many times the usual stock on the boat takes some, what the player can never take out of the chest, and when the town stops selling
function boat(t) { // once a day the evening boat buys what nobody here needs. That's where new coins come from
  let sum = 0; for (const g in t.stock) { const n = Math.min(14, Math.floor(t.stock[g] - GOODS[g][2] * FULL * (g === 'meals' || g === 'crops' ? folk(t) : 1))); if (n > 0 && t.chest + sum < RICH) { t.stock[g] -= n; sum += Math.ceil(n * GOODS[g][1] * .6); } } t.chest += sum; return sum;
}
export const buys = (t, g) => t.chest - offer(t, g) >= WAGES; // the store only spends what the villagers' pay can spare
/* Silver and golden eggs run on a clock of their own, counted in play time. They used to depend on how often somebody emptied a nest, and with a full pantry nobody did, so golden ones all but stopped.
   A golden one waits in the nest until the player takes it. A silver one waits eight minutes, then a farmer may have it. */
export const RARE = {silver: [1200, 3000], golden: [7200, 14400]}; // seconds of play until the next one: silver 20 to 50 minutes, golden 2 to 4 hours
const wait7 = (k, r = Math.random) => RARE[k][0] + r() * (RARE[k][1] - RARE[k][0]);
const kept7 = (t, i) => { const e = eggOf(t, i); return e === 'golden' || e === 'silver' && t.t - t.nests[i] < LAY + 480; };
function emptied(t, i) { const e = t.rare[i]; t.nests[i] = t.t; t.rare[i] = null; if (e) t.due[e] = t.t + wait7(e); } // the clock starts again once it's taken, so they never pile up
function special(t) {
  for (const k of ['golden', 'silver']) { if (t.t < t.due[k] || t.rare.includes(k)) continue; const free = t.nests.map((v, i) => i).filter(i => !t.rare[i]), i = free.find(i => !laid(t, i)) ?? free.sort((a, b) => t.nests[a] - t.nests[b])[0]; if (i === undefined) continue; if (laid(t, i)) t.nests[i] = t.t; t.rare[i] = k; } // a hen with an old plain egg lays again
}
export function tick(t, dt, adults) { const day = Math.floor(t.t / DAY); t.t += dt; if (Math.floor(t.t / DAY) > day) boat(t); special(t); t.folk = adults.length; for (const n of adults) t.hunger[n] = Math.min(2.5, (t.hunger[n] || 0) + dt / DAY); }
export function leave(t, n) { t.chest += t.coins[n] || 0; for (const k of ['coins', 'job', 'kept', 'was', 'hunger']) delete t[k][n]; }

/* ---------- what the player does ---------- */
export function gather(t, k, i) { // chop, pick or egg, into the player's own bag
  if (k === 'chop') { if (treeAt(t, i) < 1) return null; t.trees[i] = t.t; const n = t.bag.tools ? 5 : 3; t.bag.wood += n; return ['wood', n]; }
  if (k === 'pick') { if (fieldAt(t, i) < 1) return null; t.fields[i] = t.t; const n = t.bag.tools ? 4 : 3; t.bag.crops += n; return ['crops', n]; }
  if (!laid(t, i)) return null; emptied(t, i); t.bag.eggs++; return ['eggs', 1];
}
export const RECIPES = [{id: 'tools', name: 'Tools', at: 'workshop', needs: {wood: 2}, about: 'One in your bag means more from every tree and field'}, {id: 'furniture', name: 'Furniture', at: 'workshop', needs: {wood: 4}, about: 'For rooms on the ship, or to sell'}, {id: 'meals', name: 'A meal', at: 'kitchen', needs: {crops: 2}, about: 'Sell it, or give it to somebody'}, {id: 'omelet', name: 'An omelet', at: 'kitchen', needs: {eggs: 2}, about: 'Also counts as a meal'}, {id: 'beer', name: 'Three beers', at: 'kitchen', needs: {crops: 3, wood: 1}, gives: 3, about: 'For a round in the ship’s Cafeteria. Grown-ups only', secret: true},
  ...[['sign', 'Home sign', 3, 'Put it next to the door of a building you made, and people can live there'], ['bed', 'Single bed', 5], ['double', 'Double bed', 8], ['table', 'Table and stools', 6], ['sofa', 'Sofa', 6], ['shelf', 'Shelf', 7]].map(([id, name, wood, about]) => ({id, name, at: 'workshop', needs: {wood}, piece: name, about: about || 'Goes in your 3D Library, to place as often as you like'}))];
export const can = (t, r) => Object.entries(r.needs).every(([g, n]) => t.bag[g] >= n);
export function craft(t, r) { if (!can(t, r)) return false; for (const g in r.needs) t.bag[g] -= r.needs[g]; if (!r.piece) t.bag[r.id === 'omelet' ? 'meals' : r.id] += r.gives || 1; return true; }
export function sell(t, g) { const p = offer(t, g); if (t.bag[g] < 1 || !buys(t, g)) return 0; t.bag[g]--; t.stock[g]++; t.chest -= p; t.bag.coins += p; return p; }
export function buy(t, g) { const p = price(t, g); if (t.stock[g] < 1 || t.bag.coins < p) return 0; t.stock[g]--; t.bag[g]++; t.chest += p; t.bag.coins -= p; return p; }

/* ---------- from the save, with nothing taken on trust ---------- */
export function clean(o, names) {
  const t = fresh(); if (!o || typeof o !== 'object') return t; t.open = own(o, 'open') === true; t.t = num(own(o, 't'), 0, 1e9, 0); t.chest = whole(own(o, 'chest'), 1e5, 260);
  for (const n of names) { t.coins[n] = whole(own(own(o, 'coins'), n), 1e5); const j = own(own(o, 'job'), n); if (typeof j === 'string' && Object.hasOwn(JOBS, j)) { t.job[n] = j; if (own(own(o, 'kept'), n) === true) t.kept[n] = true; else { const w = own(own(o, 'was'), n); if (typeof w === 'string' && Object.hasOwn(JOBS, w)) t.was[n] = w; } } t.hunger[n] = num(own(own(o, 'hunger'), n), 0, 2.5, 0); }
  for (const g in t.stock) t.stock[g] = whole(own(own(o, 'stock'), g), 9999, t.stock[g]); for (const g in t.bag) t.bag[g] = whole(own(own(o, 'bag'), g), 99999, t.bag[g]);
  for (const k of ['trees', 'fields', 'nests']) t[k] = t[k].map((v, i) => num(own(own(o, k), i), -9999, t.t, v)); t.rare = t.rare.map((_, i) => ['silver', 'golden'].find(k => own(own(o, 'rare'), i) === k) || null); for (const k in RARE) t.due[k] = num(own(own(o, 'due'), k), 0, t.t + RARE[k][1], t.t + (t.t > 3600 ? .15 : 1) * wait7(k)); /* an island from before this clock has waited long enough */ for (const k of ['chop', 'pick', 'craft', 'sell']) if (own(own(o, 'did'), k) === true) t.did[k] = true; return t;
}
