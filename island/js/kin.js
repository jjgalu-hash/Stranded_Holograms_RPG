// Families: who is friends, who is a couple, who is whose child, and how lives follow each other. Plain rules, no Claude.
// A life is called "Jimbo v00"; the next life of the same root name is "Jimbo v01". That's how it is written down everywhere; people only ever read "Jimbo" and "Jimbo v2" (plain, below). Time only passes while the game is open.
// One rule stands above the rest: romance is for grown-ups only. Two adults of the same generation may pair whatever their ages. Across generations it also takes about the same age.
// Nothing somebody felt for a child counts: when the younger one has grown up, those two start over as acquaintances, and anything more has to grow between two adults.
import {role} from './tale.js';
export const HOUR = 3600, SPARK = 150, KIDS = 3, WAIT = 240, WARM = 4 * HOUR, MOURN = 600; // MOURN: how long somebody who lost a partner wants to be alone first
export const lasts = l => WARM * (1 + 9 * (l?.elf || 0)); // woodelves live ten times as long as a woken person, their children with people something in between. elf: how much of a woodelf somebody is, 0 to 1
let kept = null; export const keep = r => { kept = r; }; // somebody who has said yes to Prinly doesn't marry anybody else before the wedding
// // WARM: how long somebody lives once they have woken in their own body // WAIT: how long a child is on the way
export const id = (root, v) => root + ' v' + String(v).padStart(2, '0');
export const split = s => { const m = typeof s === 'string' && /^(.{1,20}) v(\d{2,4})$/u.exec(s); return m ? [m[1], +m[2]] : null; };
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const fresh = () => ({time: 0, now: {}, lives: {}, bonds: {}, why: {}, kind: {}, slow: true, is: {}, stars: [], graves: []}); // is: who is a woman ('w') and who is a man ('m'), by root name
export const plain = (s, k) => typeof s === 'string' && s.includes(' v') ? s.replace(/ v(\d{2,4})(?!\d)/g, (m, d, i) => { const was = s.slice(0, i); return Object.keys(k.now).some(r => was.endsWith(r)) ? +d ? ' v' + (+d + 1) : '' : m; }) : s; // names as people read them: a first life has no number, the second is v2
export const shown = (k, root) => id(root, own(k.now, root) ?? 0);
export const life = (k, root) => own(k.lives, shown(k, root));
export const alive = (k, s) => { const p = split(s), l = own(k.lives, s); return !!(p && l && !l.gone && k.now[p[0]] === p[1]); };
export const age = (k, l) => l.kid ? k.time - l.came : Infinity;
export const child = (k, root) => { const l = life(k, root); return !!l && l.kid && k.time - l.came < HOUR; };
export const isKidLife = (k, l) => l.kid && k.time - l.came < HOUR;
export const spark = (k, root) => { const l = life(k, root); return !!l && l.kid && l.woke === null && k.time - l.came < SPARK; };
export const flesh = (k, root) => { const l = life(k, root); return !!l && !l.gone && l.woke !== null; }; // awake in a body of their own, instead of a hologram
export function wake(k, root) { let l = life(k, root); if (!l) return null; if (l.gone) { if (!k.stars.includes(root)) return null; k.stars = k.stars.filter(s => s !== root); l.gone = false; l.due = l.by = null; delete l.lost; delete l.died; } if (l.woke === null) l.woke = k.time; l.end = null; l.ageless = false; again(k, root); return l; } // from now on: one life. A star who wakes goes on with the life they had: it's the same body that was asleep all along
export const love = (k, root) => { const l = life(k, root), s = l && !l.partner && l.late.at(-1), m = s && alive(k, s) ? k.lives[s] : null; return m && !m.partner && m.late.includes(shown(k, root)) ? split(s)[0] : null; }; // whom somebody lost, if they are still there (or there again) and with nobody new
export function again(k, root) { // two who were parted find each other again, but only light with light and flesh with flesh
  const b = love(k, root); if (!b || flesh(k, b) !== flesh(k, root) || !mayPair(k, root, b)) return null; const x = life(k, root), y = life(k, b), s = shown(k, root), t = shown(k, b); x.late = x.late.filter(o => o !== t); y.late = y.late.filter(o => o !== s); delete x.lost; delete y.lost; x.partner = t; y.partner = s; x.since = y.since = k.time; vow(x, t, k.time); vow(y, s, k.time); return b;
}
export function rejoin(k, roots) { // islands from before: a star who woke used to get a life of their own (v01). It belongs to the one before it. Returns [[from, to], ...]
  const out = []; for (const r of roots) { const v = own(k.now, r), s = v ? id(r, v) : '', l = own(k.lives, s), t = v ? id(r, v - 1) : '', o = own(k.lives, t); if (!l || !o || l.kid || l.parents.length || l.woke === null || l.woke !== l.came) continue;
    const swap = x => x === s ? t : x, all = a => a.map(swap).filter((x, i, a) => a.indexOf(x) === i); Object.assign(o, {gone: l.gone, woke: l.woke, partner: l.partner, since: l.since, late: [...o.late.filter(x => x !== l.partner && !l.late.includes(x)), ...l.late], due: l.due, by: l.by, end: null, ageless: false}); delete o.lost; if (l.lost !== undefined) o.lost = l.lost; delete o.died; if (l.died !== undefined) o.died = l.died; if (l.vows) o.vows = {...l.vows, ...o.vows}; delete k.lives[s]; k.now[r] = v - 1;
    for (const q of Object.values(k.lives)) { q.parents = all(q.parents); q.late = all(q.late); q.partner = swap(q.partner); q.by = swap(q.by); if (q.vows) q.vows = Object.fromEntries(Object.entries(q.vows).map(([x, t]) => [swap(x), t])); } for (const g of k.graves) { g.s = swap(g.s); g.by = swap(g.by); } out.push([s, t]); if (!o.gone) again(k, r); }
  return out;
}
export function bury(k, root, fell = false) { const l = life(k, root), s = shown(k, root); if (!l || l.woke === null || l.gone) return; const by = l.partner || fell && l.late.at(-1) || null; part(k, root, false); k.graves.push({s, t: k.time, by, ...(fell ? {fell} : {})}); } // no star, and nobody comes back
export const loved = (k, s, by = null) => { const l = own(k.lives, s); return [...new Set([...children(k, s).flatMap(c => k.lives[c].parents).filter(p => !l?.late.includes(p) && p !== l?.partner && p !== by), ...(l?.late || []), l?.partner, by])].filter(x => x && x !== s && own(k.lives, x)); }; // everybody somebody was ever married to, in order. Whoever they had children with counts, even if an old save forgot the wedding
export const years = (k, root) => Math.min(18, Math.floor(age(k, life(k, root)) / 200));
const add = (k, root, o) => { const v = own(k.now, root) === undefined ? 0 : k.now[root] + 1; k.now[root] = v; return k.lives[id(root, v)] = {came: k.time, kid: false, parents: [], partner: null, since: 0, late: [], end: null, due: null, by: null, ageless: false, gone: false, woke: null, ...o}; };
export function arrive(k, root) { const l = life(k, root); return l && !l.gone ? l : add(k, root); } // a grown-up on the island: there from the start, newly created, or new in town

/* ---------- who may be a couple ---------- */
const above = (k, s, n, out = new Set()) => { if (n && own(k.lives, s)) for (const p of k.lives[s].parents) { out.add(p); above(k, p, n - 1, out); } return out; };
// Close family never pairs: nobody with their own ancestors, siblings, aunts, uncles or first cousins. With eight founders everybody is a distant cousin sooner or later
export function related(k, a, b) { if (a === b || above(k, a, 40).has(b) || above(k, b, 40).has(a)) return true; const A = above(k, a, 2), B = above(k, b, 2); for (const x of A) if (B.has(x)) return true; return false; }
export const generation = (k, s, seen = new Set()) => { const l = own(k.lives, s); if (!l || seen.has(s)) return 0; seen.add(s); return l.parents.length ? 1 + Math.max(...l.parents.map(p => generation(k, p, seen))) : l.of ? 1 : 0; }; // the same rings as on the family tree. Whoever was reborn counts by their parents in this life
const peers = (k, a, b) => generation(k, shown(k, a)) === generation(k, shown(k, b)), near = (x, y) => apart(x, y) && apart(y, x);
const apart = (x, y) => !x.kid || (y.kid && Math.abs(x.came - y.came) <= 1200) || y.came >= x.came + HOUR; // y was never a grown-up here while x was a child
export function mayPair(k, a, b) { const x = life(k, a), y = life(k, b); return a !== b && !!x && !!y && !x.gone && !y.gone && !child(k, a) && !child(k, b) && !related(k, shown(k, a), shown(k, b)) && (near(x, y) || peers(k, a, b)); }
export function whyNot(k, a, b) { // for the player: what keeps two single grown-ups of the other sex from pairing, or ''
  return related(k, shown(k, a), shown(k, b)) ? 'Close family' : a === kept || b === kept ? 'Nice, but a bit odd' : flesh(k, a) !== flesh(k, b) ? 'One is mortal, one is light' : !near(life(k, a), life(k, b)) && !peers(k, a, b) ? 'Another generation, and another age' : mourning(k, a) || mourning(k, b) ? 'In mourning for a little while' : '';
}
const START = 25; function anew(k, r, roots) { // somebody has just grown up. With those who were grown already and could now become a partner, it starts over
  const l = life(k, r); for (const o of roots) { const m = life(k, o); if (o === r || !m || m.gone || near(l, m) || !suits(k, r, o) || !mayPair(k, r, o)) continue; for (const q of [to(r, o), to(o, r)]) if (k.bonds[q] > START) k.bonds[q] = START; }
}
// The marriage rule, all in one place: one man and one woman, one spouse at a time. Couples from before this rule stay together.
export const sexOf = (k, root) => own(k.is, root) || null;
export const suits = (k, a, b) => !!sexOf(k, a) && !!sexOf(k, b) && sexOf(k, a) !== sexOf(k, b);
export const widowed = (k, r) => { const l = life(k, r); return !!l && !l.partner && l.late.length > 0; }, mourning = (k, r) => widowed(k, r) && k.time - (life(k, r).lost ?? -MOURN) < MOURN;
export const mayMarry = (k, a, b) => suits(k, a, b) && mayPair(k, a, b) && a !== kept && b !== kept && !mourning(k, a) && !mourning(k, b) && flesh(k, a) === flesh(k, b) && !life(k, a).partner && !life(k, b).partner;
export const SURE = 85, says = (k, a, b) => bond(k, a, b) >= SURE; // when the player asks: does a say yes to b? Only when a likes them about as much as anybody can
const OPEN = [['We hardly know each other. Can we start with a walk?', 'That’s sweet, but no. Not like this.'], ['I like you a lot. I’m just not quite there yet.', 'Ask me again soon? I think I know what I’ll say.']], SHY = [['No. And please don’t ask in front of people.', 'I’d rather not.'], ['Maybe. That’s all you get today.', 'I’m thinking about it. Quietly.']];
export function refusal(k, a, b, R = Math.random) { const v = bond(k, a, b), n = v >= 55 ? 1 : 0, l = (guarded(a) ? SHY : OPEN)[n]; return v <= -10 ? (guarded(a) ? 'I would sooner marry a cube.' : 'Us two? We can’t even share a sunset without arguing.') : role(a)?.refuses[n] || l[Math.floor(R() * l.length)]; }
const vow = (l, s, t) => { if (!own(l.vows, s)) l.vows = {...l.vows, [s]: t}; }; // when two people first became a couple, for the history of the family tree
export function wed(k, a, b) { // two people become a couple, on their own or because the player says so. False when the rules don't allow it
  if (!mayMarry(k, a, b)) return false; const x = life(k, a), y = life(k, b); x.partner = shown(k, b); y.partner = shown(k, a); x.since = y.since = k.time; vow(x, x.partner, k.time); vow(y, y.partner, k.time); return true;
}
export const partnerOf = (k, root) => { const p = split(life(k, root)?.partner); return p && alive(k, life(k, root).partner) ? p[0] : null; };

/* ---------- bonds ---------- */
// Everybody keeps their own tab on everybody else, from -100 to 100, and what last changed it. It needn't be mutual.
const key = (a, b) => a < b ? a + '|' + b : b + '|' + a, to = (a, b) => a + '>' + b;
export const bond = (k, a, b) => own(k.bonds, to(a, b)) || 0;
export const why = (k, a, b) => WHY[own(k.why, to(a, b))] || '';
// Friendship is slow, and always possible. Kind acts count up to an allowance that fills up again with time, so ten presents in a row are worth
// about as much as one, and steady kindness wins in the end. Guarded people warm up at a third of the pace, and one of them (ice) dismisses everybody and takes hours, but they do warm up.
const GUARDED = /tsundere|guarded|aloof|distant|prickly|icy|cold[- ]?(hearted|front|shoulder)?\b|reserved|standoffish|hard to (impress|please|read)|keeps? (people|everyone) at/i, FILL = {open: [.0105, 5], shy: [.0042, 3], ice: [.0028, 2.4]}, SOAK = {shy: .4, ice: .12}, KIND = ['chat', 'fed', 'gift', 'asked', 'home', 'bigger', 'sold', 'talk', 'song', 'night'];
export const seemsGuarded = t => GUARDED.test(t); let shy = () => false; export const whoIsGuarded = f => { shy = f; }; export const guarded = root => !!shy(root), icy = root => shy(root) === 'ice'; const coat = root => icy(root) ? 'ice' : guarded(root) ? 'shy' : 'open';
export const lately = (k, a, b) => (own(k.kind, to(a, b)) ?? -1e9) > k.time - 600; // was b kind to a in the last ten minutes?
export function feel(k, a, b, by, code, soft = 0) { // soft: how far a guarded heart opens all the same
  const q = to(a, b), was = bond(k, a, b), g = guarded(a), c = was < 0 && g ? 'shy' : coat(a); if (a === b) return was; if (code) k.why[q] = code;
  if (by > 0 && KIND.includes(code)) { const [rate, cap] = FILL[c], from = Math.max(own(k.kind, q) ?? -1e9, k.time - cap / rate); by = Math.min(by, (k.time - from) * rate); k.kind[q] = from + by / rate; } else if (by > 0 && g) by *= code ? SOAK[c] : Math.max(SOAK[c], soft); else if (g) by *= .6;
  return k.bonds[q] = Math.max(-100, Math.min(100, was + by));
}
// Just being around each other: family and good matches grow closer, bad matches rub each other the wrong way, but only down to a point, and not while somebody is being kind
const drift = (k, a, b, c, kin, me) => { const v = bond(k, a, b), slow = a === me || b === me ? .15 : 1; return slow * (kin ? 1 : c > -.35 ? .4 + .5 * Math.max(0, c) : lately(k, a, b) ? .3 : v > -35 ? -.2 : 0); };
const WHY = {song: 'sang for all of us', night: 'shared a good evening with me', art: 'won the art contest', laugh: 'laughed at my joke', carry: 'helped me carry a cube', pebble: 'gave me a nice pebble', listen: 'listened to my long story', wave: 'waved first', bump: 'bumped into me and didn’t say sorry', lopsided: 'called my home lopsided', yawn: 'yawned during my story', puns: 'would not stop with the puns', shade: 'parked in my sunlight', home: 'built me a home', bigger: 'made my home bigger', asked: 'asked for my home to be built', chat: 'came over for a chat', talk: 'stopped to talk', gift: 'gave me a present', quest: 'helped me with my story', fed: 'cooked for me', sold: 'gave me a fair price'};
const GOOD = ['laugh', 'carry', 'pebble', 'listen', 'wave'], BAD = ['bump', 'lopsided', 'yawn', 'puns', 'shade'];
const HIDES = v => v >= 60 ? 'Would do anything for, and would never admit it to,' : v >= 30 ? 'Secretly likes' : v >= 10 ? 'Pretends not to care about' : null; // how a guarded person shows it
const SCOFFS = v => v >= 60 ? 'Would never admit to adoring' : v >= 30 ? 'Grudgingly respects' : v >= 10 ? 'Barely tolerates' : v > -30 ? 'Dismisses' : null;
export const word = (k, a, b) => { const v = bond(k, a, b), h = guarded(a) && partnerOf(k, a) !== b && (icy(a) ? SCOFFS : HIDES)(v); return h ? h : partnerOf(k, a) === b ? (v > -30 ? 'Loves' : 'Is cross with') : v >= 45 && bond(k, b, a) >= 20 && mayMarry(k, a, b) ? 'Is sweet on' : v >= 75 ? 'Treasures' : v >= 50 ? 'Is very fond of' : v >= 30 ? 'Likes' : v >= 10 ? 'Is warming to' : v > -10 ? 'Is neutral about' : v > -30 ? 'Is wary of' : v > -60 ? 'Dislikes' : 'Can’t stand'; };
const click = (k, a, b) => { let h = 7; for (const c of key(shown(k, a), shown(k, b))) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 1000) / 500 - 1; }; // how well two people suit each other, fixed for life
export const friends = (k, root, all) => all.filter(o => o !== root && bond(k, root, o) >= 30), rivals = (k, root, all) => all.filter(o => o !== root && bond(k, root, o) <= -30);

/* ---------- time ---------- */
// ctx: {roots: everybody here, near: [[a, b]], me: who the player is, bed: root => is there a free bed at their home, full: no room on the island, matched: the player decides who becomes a couple, rand}
export function tick(k, dt, ctx) {
  const was = Math.floor(k.time / 6), t0 = k.time; k.time += dt; const out = [], R = ctx.rand || Math.random;
  for (const r of ctx.roots) { const l = life(k, r); if (l?.kid && t0 - l.came < HOUR && k.time - l.came >= HOUR) { anew(k, r, ctx.roots); out.push({what: 'grown', who: r}); } }
  if (Math.floor(k.time / 6) === was) return out;
  for (const [a, b] of ctx.near) { const c = suit(k, a, b, ctx), kin = related(k, shown(k, a), shown(k, b)), low = () => Math.min(bond(k, a, b), bond(k, b, a)), v = low(); const match = c > 0 && mayMarry(k, a, b), soft = match ? .4 : 0; for (const [x, y] of [[a, b], [b, a]]) feel(k, x, y, drift(k, x, y, c, kin, ctx.me) * (match ? 1.3 : 1) * (ctx.glad?.(x) ? 1.5 : 1), undefined, soft); // two singles who suit each other notice it, even when one of them would never admit it
    
    if (R() < .05) { const [x, y] = R() < .5 ? [a, b] : [b, a], nice = R() < (kin ? .85 : Math.max(lately(k, x, y) ? .75 : .35, .55 + .4 * c)), l = nice ? GOOD : BAD; feel(k, x, y, (nice ? 4 : -4) * (x === ctx.me || y === ctx.me ? .35 : 1), l[Math.floor(R() * l.length)]); } // something happens between them, and one of them remembers it
    const n = low(); if (v < 30 && n >= 30) out.push({what: 'friends', a, b}); if (v > -30 && n <= -30) out.push({what: 'rivals', a, b});
    const free = !ctx.matched && a !== ctx.me && b !== ctx.me && mayMarry(k, a, b), sure = c > 0 ? 60 : 72; // people who have come to like each other this much don't wait for a better match
    if (free && v < 45 && n >= 45) out.push({what: 'sweet', a, b});
    if (free && n >= sure && R() < .2 && wed(k, a, b)) out.push({what: 'couple', a, b}); }
  for (const a of ctx.roots) { const l = life(k, a); if (l && l.due !== null && k.time >= l.due) { const by = l.by, b = split(by)?.[0]; l.due = l.by = null; if (b) { out.push({what: 'birth', a, b, by}); return out; } } }
  families(k, ctx, R, out); aging(k, ctx.roots, R);
  for (const r of ctx.roots) { const l = life(k, r); if (AGING.on && l && l.end !== null && !l.ageless && r !== ctx.me && l.due === null && k.time >= l.end) { if (k.stars.length >= Math.max(AGING.sky[0], ctx.roots.length * AGING.sky[1])) { l.end = k.time + HOUR * (.1 + .3 * R()); continue; } /* not everybody at once: enough stars are waiting to be born again */ out.push({what: 'star', who: r}); break; } if (l && l.woke !== null && r !== ctx.me && l.due === null && k.time >= l.woke + lasts(l)) { out.push({what: 'laid', who: r}); break; } }
  return out;
}
const better = (k, a, b, ctx) => ctx.roots.some(o => o !== b && o !== ctx.me && click(k, a, o) > 0 && mayMarry(k, a, o)), suit = (k, a, b, ctx) => { let c = click(k, a, b); if (widowed(k, a) && widowed(k, b) && Math.min(bond(k, a, b), bond(k, b, a)) >= 10 && mayMarry(k, a, b)) c = Math.max(c, .7); /* two who have both lost somebody and like each other understand one another */ return c > 0 || a === ctx.me || b === ctx.me || !mayMarry(k, a, b) || better(k, a, b, ctx) || better(k, b, a, ctx) ? c : .15; }; // where nobody else is left to choose from, two people learn to get along
export const FEW = 30, MANY = 100; // how many people the island holds, stars and robots not counted: the player picks a number between these in the settings
const BATCH = 4, roomFor = (most = FEW) => [most, Math.round(most * .8), Math.round(most * .64)]; // BATCH: how many children may be small or on their way at once, so that the village fills up gently.
// a couple's first child always finds room. The second and third leave some for other families
function families(k, ctx, R, out) { // children tend to arrive around the same time in several homes, so that they grow up together and nobody is left without a match
  const due = ctx.roots.filter(r => (life(k, r)?.due ?? null) !== null).length, small = ctx.roots.filter(r => { const l = life(k, r); return l?.kid && k.time - l.came < HOUR; }), young = Math.min(...small.map(r => k.time - life(k, r).came), Infinity), boom = due > 0 || young < 900; const down = ctx.roots.filter(r => (life(k, r)?.due ?? null) !== null && !flesh(k, r)).length; let call = k.stars.length - down; /* stars nobody is expecting yet: they bring the next birth sooner */ if (!boom && young <= 1200 && call < 1) return; const ROOM = roomFor(ctx.most); let n = ctx.roots.length + due, fresh4 = due + small.filter(r => k.time - life(k, r).came < 900).length;
  for (const a of ctx.roots) { const b = partnerOf(k, a); if (!b || !ctx.roots.includes(b) || flesh(k, a) !== flesh(k, b) || sexOf(k, a) !== 'w' || !suits(k, a, b)) continue; /* the woman carries the child */ const l = life(k, a), kids = children(k, shown(k, a)), here = kids.filter(c => alive(k, c)).length;
    const star = call > 0 && !flesh(k, a); if (l.due !== null || k.time - l.since < (star ? 60 : 300) || kids.length >= (star ? 4 : 2) * KIDS || kids.some(c => k.time - k.lives[c].came < (star ? 420 : 1200 * (1 + 9 * Math.max(l.elf || 0, life(k, b).elf || 0)))) || n >= (star ? ROOM[0] : here < KIDS ? ROOM[here] : small.length ? 0 : ROOM[0] - 3) || !star && fresh4 >= BATCH || !ctx.bed(a) || R() > (star || boom ? .15 : .025)) continue; l.due = k.time + WAIT; l.by = shown(k, b); n++; fresh4++; if (star) call--; out.push({what: 'expecting', a, b, star}); }
}
export function waiting(k, ctx) { // what the stars over the island are waiting for, or null
  if (!k.stars.length) return null; const l = ctx.roots.filter(a => sexOf(k, a) === 'w' && !flesh(k, a)).map(a => [a, partnerOf(k, a)]).filter(([a, b]) => b && ctx.roots.includes(b) && !flesh(k, b) && suits(k, a, b)), on = l.find(([a]) => life(k, a).due !== null);
  if (on) return {why: 'soon', who: on}; if (!l.length) return {why: 'couple'}; if (ctx.roots.length >= roomFor(ctx.most)[0]) return {why: 'room'}; if (!l.some(([a]) => ctx.bed(a))) return {why: 'bed', who: l[0], all: l}; return {why: 'time', who: l.find(([a]) => ctx.bed(a))};
}
export function sexNext(k, roots, R = Math.random) { const l = roots.filter(r => { const q = life(k, r); return q?.kid && k.time - q.came < 1200; }), w = l.filter(r => sexOf(k, r) === 'w').length; return l.length === 2 * w ? (R() < .5 ? 'w' : 'm') : l.length > 2 * w ? 'w' : 'm'; } // boys and girls in turn, among those who grow up together
export const line = (k, root) => new Set([root, ...[...above(k, shown(k, root), 60)].map(s => split(s)[0])]); // somebody and everybody they come from, by root name
export const children = (k, s) => Object.keys(k.lives).filter(c => k.lives[c].parents.includes(s));
export const AGING = { // old age, all of it in one table, read anew every time, so that a story can put in its own numbers. Times are in hours of play
  on: true, // false: nobody dies of old age
  rings: 2, // a generation grows old once there is one this many after it: 2 is grandchildren
  late: 2, // whoever is born after that lives at least this long before their own time is drawn
  odds: [[.7, 1, 2], [.17, 2, 4], [.1, 4, 9], [.03, 9, 13]], // share of people, and between how many hours they still have. The few with a long time may meet their great-grandchildren
  sky: [4, .2], // while this many stars, or this share of the people, wait to be born again, the next one stays a little longer
};
export const span = (R = Math.random) => { let u = R() * AGING.odds.reduce((n, o) => n + o[0], 0); for (const [p, a, b] of AGING.odds) { if (u < p) return HOUR * (a + (b - a) * R()); u -= p; } return HOUR * (AGING.odds.at(-1)?.[2] ?? 2); };
const clock = (k, l, R) => { if (AGING.on && l && !l.gone && !l.ageless && l.woke === null && l.end === null) l.end = k.time + span(R); }; // hidden from everybody
function rings(k) { const m = new Map(), of = (s, d = 0) => { if (m.has(s)) return m.get(s); const l = own(k.lives, s); if (!l || d > 400) return 0; m.set(s, 0); const g = l.parents.length ? 1 + Math.max(...l.parents.map(p => of(p, d + 1))) : l.of ? 1 : 0; m.set(s, g); return g; }; for (const s in k.lives) of(s); return m; } // everybody's generation at once
export function aging(k, roots, R = Math.random) { // once a generation has grandchildren, everybody in it grows old, with or without children. Each draws their own time
  if (!AGING.on) return; const m = rings(k); let top = 0; for (const g of m.values()) if (g > top) top = g; if (top < AGING.rings) return; for (const n of roots) { const s = shown(k, n), l = life(k, n); if (l && l.end === null && m.get(s) <= top - AGING.rings && !(l.kid && k.time - l.came < AGING.late * HOUR)) clock(k, l, R); }
}
export function born(k, root, a, b, R = Math.random) { // a new soul, or a star coming back
  k.stars = k.stars.filter(s => s !== root); for (const q of Object.keys(k.bonds)) if (q.split('>').includes(root)) { delete k.bonds[q]; delete k.why[q]; delete k.kind[q]; } // nothing between people carries over from an earlier life
  const both = flesh(k, a) && !!own(k.lives, own(k.lives, b) ? b : shown(k, b)) && own(k.lives, own(k.lives, b) ? b : shown(k, b)).woke !== null, l = add(k, root, {woke: both ? k.time : null, kid: true, parents: [shown(k, a), own(k.lives, b) ? b : shown(k, b)]}); l.ageless = false; { const e = l.parents.reduce((n, p) => n + (own(k.lives, p)?.elf || 0) / 2, 0); if (e && both) l.elf = e; } aging(k, Object.keys(k.now), R); return l;
}
export function part(k, root, star) { // a life ends (star) or somebody leaves the island
  const l = life(k, root), s = shown(k, root); if (!l) return; l.gone = true; l.died = k.time; l.end = l.due = l.by = null; const p = own(k.lives, l.partner); if (p && p.partner === s) { p.partner = null; p.late.push(s); p.lost = k.time; } if (l.partner) l.late.push(l.partner); l.partner = null; if (star) k.stars.push(root);
}
export function setAgeless(k, root, on, R = Math.random) { const l = life(k, root); if (l.woke !== null) return; l.ageless = on; l.end = null; if (!on) aging(k, [root], R); }
export const grandchildren = (k, s) => children(k, s).flatMap(c => children(k, c)).filter((c, i, l) => l.indexOf(c) === i);
export function tree(k, root) { const s = shown(k, root), l = life(k, root), v = split(s)[1]; return {parents: l.parents, partner: l.partner ? [l.partner] : [], late: [...new Set(l.late)], children: children(k, s), grandchildren: grandchildren(k, s), elders: [...new Set(l.parents.flatMap(p => own(k.lives, p)?.parents || []))], past: Array.from({length: v}, (_, i) => id(root, i)).filter(x => own(k.lives, x))}; }

// Everything that ever happened in the family, in order: [{t, what, s, b}], what: 'come' (from the start, or a friend of the family), 'born', 'pair', 'woke', 'gone'.
// Births were always written down. Weddings and deaths are since 2027, so for an older island the rest is worked out from what is known: the island's news, who was widowed when, who was born when.
export function history(k, news = []) {
  const L = k.lives, out = [], all = Object.keys(L), kids = s => children(k, s).map(c => L[c].came), said = new Map(); for (const e of Array.isArray(news) ? news : []) if (typeof e?.s === 'string' && Number.isFinite(e.t)) said.set(e.s, e.t); const told = s => said.get(s);
  const ends = {}; for (const s of all) { const l = L[s]; if (!l.gone) continue; const [r, v] = split(s), next = own(L, id(r, v + 1)); let t = l.died ?? k.graves.find(g => g.s === s)?.t ?? told(`${s} became a star over the island.`);
    if (t === undefined) for (const p of all) { const q = L[p]; if (q.lost !== undefined && q.late.at(!q.partner && q.since > q.lost ? -2 : -1) === s) t = q.lost; } // whoever lost them knows when
    if (t === undefined) { const from = Math.max(l.came + (l.kid ? HOUR : 0), l.since, l.woke ?? 0, ...kids(s)), to = Math.max(from, next ? next.came : k.time); t = from + (to - from) * .7; } ends[s] = Math.max(t, l.came + 1, ...kids(s).map(x => x + 1)); if (next) ends[s] = Math.min(ends[s], Math.max(l.came, next.came - 1)); }
  const pairs = new Set(), couple = (a, b) => { if (a !== b && own(L, a) && own(L, b)) pairs.add(a < b ? a + '|' + b : b + '|' + a); };
  for (const s of all) { const l = L[s], first = l.came; out.push({t: first, what: l.parents.length ? 'born' : 'come', s}); if (l.parents.length === 2) couple(...l.parents); for (const m of [l.partner, ...l.late]) if (m) couple(s, m); if (l.woke !== null && l.woke > l.came) out.push({t: l.woke, what: 'woke', s}); if (ends[s] !== undefined) out.push({t: ends[s], what: 'gone', s}); }
  for (const p of pairs) { const [a, b] = p.split('|'), x = L[a], y = L[b], kid = Math.min(...children(k, a).filter(c => L[c].parents.includes(b)).map(c => L[c].came)), last = (l, s) => (l.partner || l.late.at(-1)) === s && l.since > 0, lo = Math.max(x.came, y.came) + 1, hi = Math.min(kid, ends[a] ?? k.time, ends[b] ?? k.time) - 1;
    const t = own(x.vows, b) ?? own(y.vows, a) ?? told(`${a} and ${b} became a couple.`) ?? told(`${b} and ${a} became a couple.`) ?? (last(x, b) && last(y, a) ? x.since : Number.isFinite(kid) ? kid - 2 * WAIT : lo + (hi - lo) / 2); out.push({t: Math.max(lo, Math.min(hi, t)), what: 'pair', s: a, b}); }
  const order = {come: 0, born: 1, pair: 2, woke: 3, gone: 4}; return out.sort((a, b) => a.t - b.t || order[a.what] - order[b.what]);
}

/* ---------- from the save, with nothing taken on trust ---------- */
export function clean(o, okRoot) {
  const k = fresh(), num = v => typeof v === 'number' && Number.isFinite(v) ? v : null, L = own(o, 'lives'), T = Math.max(0, num(own(o, 'time')) || 0); k.time = T; if (!L || typeof L !== 'object') return k;
  for (const s of Object.keys(L).slice(0, 4000)) { const p = split(s), l = L[s]; if (!p || !okRoot(p[0]) || !l || typeof l !== 'object') continue; k.lives[s] = {came: Math.max(0, Math.min(T, num(l.came) ?? 0)), kid: l.kid === true, parents: [], partner: null, since: num(l.since) || 0, ...(num(l.lost) === null ? {} : {lost: Math.min(T, l.lost)}), ...(num(l.died) === null ? {} : {died: Math.max(0, Math.min(T, l.died))}), late: [], ...(num(l.elf) > 0 ? {elf: Math.min(1, l.elf)} : {}), end: num(l.end), due: num(l.due), by: null, ageless: l.ageless === true, gone: l.gone === true, ...(typeof l.of === 'string' && okRoot(l.of) && l.of !== p[0] ? {of: l.of} : {}), woke: num(l.woke) === null ? null : Math.max(0, Math.min(T, l.woke))}; if (k.lives[s].woke !== null) { k.lives[s].end = null; k.lives[s].ageless = false; } }
  const S = own(o, 'is'); if (S && typeof S === 'object') for (const r of Object.keys(S).slice(0, 600)) if (okRoot(r) && (S[r] === 'w' || S[r] === 'm')) k.is[r] = S[r];
  const ref = v => (Array.isArray(v) ? v : []).filter((s, i, a) => typeof s === 'string' && Object.hasOwn(k.lives, s) && a.indexOf(s) === i);
  for (const s in k.lives) { k.lives[s].parents = ref(L[s].parents).filter(p => p !== s).slice(0, 2); k.lives[s].late = ref(L[s].late).slice(0, 12); { const w = own(L[s], 'vows'), l = w && typeof w === 'object' ? Object.keys(w).slice(0, 20).filter(x => x !== s && own(k.lives, x) && num(w[x]) !== null) : []; if (l.length) k.lives[s].vows = Object.fromEntries(l.map(x => [x, Math.max(0, Math.min(T, w[x]))])); } if (k.lives[s].parents.length || !own(k.lives, id(k.lives[s].of || '', 0))) delete k.lives[s].of; const [r, v] = split(s); if (own(k.now, r) === undefined || v > k.now[r]) k.now[r] = v; }
  for (const s in k.lives) { const [r, v] = split(s); if (v < k.now[r]) k.lives[s].gone = true; const l = k.lives[s], by = L[s].by; if (typeof by === 'string' && Object.hasOwn(k.lives, by) && l.due !== null && k.is[r] === 'w' && !(l.kid && k.time - l.came < HOUR)) { l.by = by; l.due = Math.min(l.due, k.time + WAIT); } else l.due = null; }
  for (const s in k.lives) { const q = L[s].partner, a = split(s), b = split(q); if (b && alive(k, s) && alive(k, q) && own(L[q], 'partner') === s && mayPair(k, a[0], b[0])) k.lives[s].partner = q; }
  k.stars = (Array.isArray(own(o, 'stars')) ? o.stars : []).filter((r, i, a) => typeof r === 'string' && own(k.now, r) !== undefined && life(k, r).gone && a.indexOf(r) === i);
  for (const g of (Array.isArray(own(o, 'graves')) ? o.graves : []).slice(-600)) { const s = own(g, 's'), p = split(s); if (p && own(k.lives, s) && k.lives[s].gone && k.lives[s].woke !== null && k.now[p[0]] === p[1] && !k.stars.includes(p[0]) && !k.graves.some(q => q.s === s)) k.graves.push({s, t: Math.max(0, Math.min(T, num(g.t) ?? T)), by: typeof g.by === 'string' && Object.hasOwn(k.lives, g.by) ? g.by : null, ...(g.fell === true ? {fell: true} : {})}); }
  const B = own(o, 'bonds'); if (B && typeof B === 'object') for (const q of Object.keys(B).slice(0, 40000)) { const old = q.includes('|'), [a, b, c] = q.split(old ? '|' : '>'), v = num(B[q]); if (c !== undefined || v === null || a === b || own(k.now, a) === undefined || own(k.now, b) === undefined) continue; const n = Math.max(-100, Math.min(100, own(o, 'slow') === true || v > 0 ? v : v * .3)) /* saves from before feelings could mend: old grudges shrink, once */, h = num(own(own(o, 'kind'), q)); if (h !== null && !old) k.kind[q] = Math.min(T, h); if (old) { k.bonds[to(a, b)] ??= n; k.bonds[to(b, a)] ??= n; } else k.bonds[q] = n; const w = own(own(o, 'why'), q); if (typeof w === 'string' && Object.hasOwn(WHY, w)) k.why[q] = w; }
  return k;
}
