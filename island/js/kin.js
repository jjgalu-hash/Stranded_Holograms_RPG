// Families: who is friends, who is a couple, who is whose child, and how lives follow each other. Plain rules, no Claude.
// A life is called "Jimbo v00"; the next life of the same root name is "Jimbo v01". Time only passes while the game is open.
// One rule stands above the rest: romance is for grown-ups only, and never with somebody who was a child here while the other was already grown.
export const HOUR = 3600, SPARK = 150, KIDS = 3, WAIT = 240, WARM = 4 * HOUR; // WARM: how long somebody lives once they have woken in their own body // WAIT: how long a child is on the way
export const id = (root, v) => root + ' v' + String(v).padStart(2, '0');
export const split = s => { const m = typeof s === 'string' && /^(.{1,20}) v(\d{2,4})$/u.exec(s); return m ? [m[1], +m[2]] : null; };
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const fresh = () => ({time: 0, now: {}, lives: {}, bonds: {}, why: {}, kind: {}, slow: true, is: {}, stars: [], graves: []}); // is: who is a woman ('w') and who is a man ('m'), by root name
export const shown = (k, root) => id(root, own(k.now, root) ?? 0);
export const life = (k, root) => own(k.lives, shown(k, root));
export const alive = (k, s) => { const p = split(s), l = own(k.lives, s); return !!(p && l && !l.gone && k.now[p[0]] === p[1]); };
export const age = (k, l) => l.kid ? k.time - l.came : Infinity;
export const child = (k, root) => { const l = life(k, root); return !!l && l.kid && k.time - l.came < HOUR; };
export const isKidLife = (k, l) => l.kid && k.time - l.came < HOUR;
export const spark = (k, root) => { const l = life(k, root); return !!l && l.kid && l.woke === null && k.time - l.came < SPARK; };
export const flesh = (k, root) => { const l = life(k, root); return !!l && !l.gone && l.woke !== null; }; // awake in a body of their own, instead of a hologram
export function wake(k, root) { let l = life(k, root); if (!l) return null; if (l.gone) { if (!k.stars.includes(root)) return null; k.stars = k.stars.filter(s => s !== root); l = add(k, root, {}); } if (l.woke === null) l.woke = k.time; l.end = null; l.ageless = false; return l; } // from now on: one life
export function bury(k, root) { const l = life(k, root), s = shown(k, root); if (!l || l.woke === null || l.gone) return; const by = l.partner; part(k, root, false); k.graves.push({s, t: k.time, by}); } // no star, and nobody comes back
export const years = (k, root) => Math.min(18, Math.floor(age(k, life(k, root)) / 200));
const add = (k, root, o) => { const v = own(k.now, root) === undefined ? 0 : k.now[root] + 1; k.now[root] = v; return k.lives[id(root, v)] = {came: k.time, kid: false, parents: [], partner: null, since: 0, late: [], end: null, due: null, by: null, ageless: root === 'Kira', gone: false, woke: null, ...o}; };
export function arrive(k, root) { const l = life(k, root); return l && !l.gone ? l : add(k, root); } // a grown-up on the island: there from the start, newly created, or new in town

/* ---------- who may be a couple ---------- */
const above = (k, s, n, out = new Set()) => { if (n && own(k.lives, s)) for (const p of k.lives[s].parents) { out.add(p); above(k, p, n - 1, out); } return out; };
// Close family never pairs: nobody with their own ancestors, siblings, aunts, uncles or first cousins. With eight founders everybody is a distant cousin sooner or later
export function related(k, a, b) { if (a === b || above(k, a, 40).has(b) || above(k, b, 40).has(a)) return true; const A = above(k, a, 2), B = above(k, b, 2); for (const x of A) if (B.has(x)) return true; return false; }
const apart = (x, y) => !x.kid || (y.kid && Math.abs(x.came - y.came) <= 1200) || y.came >= x.came + HOUR; // y was never a grown-up here while x was a child
export function mayPair(k, a, b) { const x = life(k, a), y = life(k, b); return a !== b && !!x && !!y && !x.gone && !y.gone && !child(k, a) && !child(k, b) && !related(k, shown(k, a), shown(k, b)) && apart(x, y) && apart(y, x); }
// The marriage rule, all in one place: one man and one woman, one spouse at a time. Couples from before this rule stay together.
export const sexOf = (k, root) => own(k.is, root) || null;
export const suits = (k, a, b) => !!sexOf(k, a) && !!sexOf(k, b) && sexOf(k, a) !== sexOf(k, b);
export const mayMarry = (k, a, b) => suits(k, a, b) && mayPair(k, a, b) && flesh(k, a) === flesh(k, b) && !life(k, a).partner && !life(k, b).partner;
export const SURE = 85, says = (k, a, b) => bond(k, a, b) >= SURE; // when the player asks: does a say yes to b? Only when a likes them about as much as anybody can
const NO = { // [not for a long while, nearly there]
  Kira: ['I came here for spare parts, not for a heart. Let’s fly a few more laps first.', 'My heading keeps drifting that way. Give me a little more time to trust the instruments.'],
  Lysandra: ['The lights in the temple say nothing about this. I took that as a no.', 'I have a feeling about us. I’d like it to finish arriving.'],
  Julius: ['By my calculations we have barely met. I can show you the chart.', 'We are in a very promising orbit. Another turn or two.'],
  Shizuka: ['No. Was there anything else?', 'D-don’t be ridiculous. Ask me again some other day. Or don’t. But do.'],
  Jimbo: ['Me? Oh no. I press the wrong button on toasters. This is a big button.', 'I nearly said yes and then I panicked. Can we ask me again later?'],
  MaryAnn: ['You don’t pull up a carrot the day you plant it, dear.', 'It’s growing nicely. A little more sun and I’ll say yes.'],
  Mike: ['I took an arrow in the knee once. I’m not kneeling for just anybody.', 'My guard is almost down. Almost.'],
  Steven: ['I never sign on the first offer. Bad business.', 'You drive a hard bargain, and I’m very close to taking it.'],
}, OPEN = [['We hardly know each other. Can we start with a walk?', 'That’s sweet, but no. Not like this.'], ['I like you a lot. I’m just not quite there yet.', 'Ask me again soon? I think I know what I’ll say.']], SHY = [['No. And please don’t ask in front of people.', 'I’d rather not.'], ['Maybe. That’s all you get today.', 'I’m thinking about it. Quietly.']];
export function refusal(k, a, b, R = Math.random) { const v = bond(k, a, b), n = v >= 55 ? 1 : 0, l = (guarded(a) ? SHY : OPEN)[n]; return v <= -10 ? (guarded(a) ? 'I would sooner marry a cube.' : 'Us two? We can’t even share a sunset without arguing.') : own(NO, a)?.[n] || l[Math.floor(R() * l.length)]; }
export function wed(k, a, b) { // two people become a couple, on their own or because the player says so. False when the rules don't allow it
  if (!mayMarry(k, a, b)) return false; const x = life(k, a), y = life(k, b); x.partner = shown(k, b); y.partner = shown(k, a); x.since = y.since = k.time; return true;
}
export const partnerOf = (k, root) => { const p = split(life(k, root)?.partner); return p && alive(k, life(k, root).partner) ? p[0] : null; };

/* ---------- bonds ---------- */
// Everybody keeps their own tab on everybody else, from -100 to 100, and what last changed it. It needn't be mutual.
const key = (a, b) => a < b ? a + '|' + b : b + '|' + a, to = (a, b) => a + '>' + b;
export const bond = (k, a, b) => own(k.bonds, to(a, b)) || 0;
export const why = (k, a, b) => WHY[own(k.why, to(a, b))] || '';
// Friendship is slow, and always possible. Kind acts count up to an allowance that fills up again with time, so ten presents in a row are worth
// about as much as one, and steady kindness wins in the end. Guarded people warm up at a third of the pace, and one of them (ice) dismisses everybody and takes hours, but they do warm up.
const GUARDED = /tsundere|guarded|aloof|distant|prickly|icy|cold[- ]?(hearted|front|shoulder)?\b|reserved|standoffish|hard to (impress|please|read)|keeps? (people|everyone) at/i, FILL = {open: [.0105, 5], shy: [.0042, 3], ice: [.0028, 2.4]}, SOAK = {shy: .4, ice: .12}, KIND = ['chat', 'fed', 'gift', 'asked', 'home', 'bigger', 'sold', 'talk'];
export const seemsGuarded = t => GUARDED.test(t); let shy = () => false; export const whoIsGuarded = f => { shy = f; }; export const guarded = root => !!shy(root), icy = root => shy(root) === 'ice'; const coat = root => icy(root) ? 'ice' : guarded(root) ? 'shy' : 'open';
export const lately = (k, a, b) => (own(k.kind, to(a, b)) ?? -1e9) > k.time - 600; // was b kind to a in the last ten minutes?
export function feel(k, a, b, by, code) {
  const q = to(a, b), was = bond(k, a, b), g = guarded(a), c = was < 0 && g ? 'shy' : coat(a); if (a === b) return was; if (code) k.why[q] = code;
  if (by > 0 && KIND.includes(code)) { const [rate, cap] = FILL[c], from = Math.max(own(k.kind, q) ?? -1e9, k.time - cap / rate); by = Math.min(by, (k.time - from) * rate); k.kind[q] = from + by / rate; } else if (by > 0 && g) by *= SOAK[c]; else if (g) by *= .6;
  return k.bonds[q] = Math.max(-100, Math.min(100, was + by));
}
// Just being around each other: family and good matches grow closer, bad matches rub each other the wrong way, but only down to a point, and not while somebody is being kind
const drift = (k, a, b, c, kin, me) => { const v = bond(k, a, b), slow = a === me || b === me ? .15 : 1; return slow * (kin ? 1 : c > -.35 ? .4 + .5 * Math.max(0, c) : lately(k, a, b) ? .3 : v > -35 ? -.2 : 0); };
const WHY = {laugh: 'laughed at my joke', carry: 'helped me carry a cube', pebble: 'gave me a nice pebble', listen: 'listened to my long story', wave: 'waved first', bump: 'bumped into me and didn’t say sorry', lopsided: 'called my home lopsided', yawn: 'yawned during my story', puns: 'would not stop with the puns', shade: 'parked in my sunlight', home: 'built me a home', bigger: 'made my home bigger', asked: 'asked for my home to be built', chat: 'came over for a chat', talk: 'stopped to talk', gift: 'gave me a present', quest: 'helped me with my story', fed: 'cooked for me', sold: 'gave me a fair price'};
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
  for (const r of ctx.roots) { const l = life(k, r); if (l?.kid && t0 - l.came < HOUR && k.time - l.came >= HOUR) out.push({what: 'grown', who: r}); }
  if (Math.floor(k.time / 6) === was) return out;
  for (const [a, b] of ctx.near) { const c = suit(k, a, b, ctx), kin = related(k, shown(k, a), shown(k, b)), low = () => Math.min(bond(k, a, b), bond(k, b, a)), v = low(); feel(k, a, b, drift(k, a, b, c, kin, ctx.me)); feel(k, b, a, drift(k, b, a, c, kin, ctx.me));
    if (R() < .05) { const [x, y] = R() < .5 ? [a, b] : [b, a], nice = R() < (kin ? .85 : Math.max(lately(k, x, y) ? .75 : .35, .55 + .4 * c)), l = nice ? GOOD : BAD; feel(k, x, y, (nice ? 4 : -4) * (x === ctx.me || y === ctx.me ? .35 : 1), l[Math.floor(R() * l.length)]); } // something happens between them, and one of them remembers it
    const n = low(); if (v < 30 && n >= 30) out.push({what: 'friends', a, b}); if (v > -30 && n <= -30) out.push({what: 'rivals', a, b});
    const free = !ctx.matched && a !== ctx.me && b !== ctx.me && c > 0 && mayMarry(k, a, b); if (free && v < 45 && n >= 45) out.push({what: 'sweet', a, b});
    if (free && n >= 60 && R() < .2 && wed(k, a, b)) out.push({what: 'couple', a, b}); }
  for (const a of ctx.roots) { const l = life(k, a); if (l && l.due !== null && k.time >= l.due && !ctx.full) { const by = l.by, b = split(by)?.[0]; l.due = l.by = null; if (b) { out.push({what: 'birth', a, b, by}); return out; } } }
  families(k, ctx, R, out);
  for (const r of ctx.roots) { const l = life(k, r); if (l && l.end !== null && !l.ageless && r !== ctx.me && l.due === null && k.time >= l.end) { out.push({what: 'star', who: r}); break; } if (l && l.woke !== null && r !== ctx.me && l.due === null && k.time >= l.woke + WARM) { out.push({what: 'laid', who: r}); break; } }
  return out;
}
const better = (k, a, b, ctx) => ctx.roots.some(o => o !== b && o !== ctx.me && click(k, a, o) > 0 && mayMarry(k, a, o)), suit = (k, a, b, ctx) => { const c = click(k, a, b); return c > 0 || a === ctx.me || b === ctx.me || !mayMarry(k, a, b) || better(k, a, b, ctx) || better(k, b, a, ctx) ? c : .15; }; // where nobody else is left to choose from, two people learn to get along
const ROOM = [20, 16, 13]; // a couple's first child always finds room. The second and third leave some for other families
function families(k, ctx, R, out) { // children tend to arrive around the same time in several homes, so that they grow up together and nobody is left without a match
  const due = ctx.roots.filter(r => (life(k, r)?.due ?? null) !== null).length, small = ctx.roots.filter(r => { const l = life(k, r); return l?.kid && k.time - l.came < HOUR; }), young = Math.min(...small.map(r => k.time - life(k, r).came), Infinity), boom = due > 0 || young < 900; if (!boom && young <= 1200) return; let n = ctx.roots.length + due;
  for (const a of ctx.roots) { const b = partnerOf(k, a); if (!b || !ctx.roots.includes(b) || flesh(k, a) !== flesh(k, b) || sexOf(k, a) !== 'w' || !suits(k, a, b)) continue; /* the woman carries the child */ const l = life(k, a), kids = children(k, shown(k, a)), here = kids.filter(c => alive(k, c)).length;
    if (l.due !== null || k.time - l.since < 300 || kids.length >= 2 * KIDS || kids.some(c => k.time - k.lives[c].came < 1200) || n >= (here < KIDS ? ROOM[here] : small.length ? 0 : 18) || !ctx.bed(a) || R() > (boom ? .15 : .025)) continue; l.due = k.time + WAIT; l.by = shown(k, b); n++; out.push({what: 'expecting', a, b}); }
}
export function sexNext(k, roots, R = Math.random) { const l = roots.filter(r => { const q = life(k, r); return q?.kid && k.time - q.came < 1200; }), w = l.filter(r => sexOf(k, r) === 'w').length; return l.length === 2 * w ? (R() < .5 ? 'w' : 'm') : l.length > 2 * w ? 'w' : 'm'; } // boys and girls in turn, among those who grow up together
export const line = (k, root) => new Set([root, ...[...above(k, shown(k, root), 60)].map(s => split(s)[0])]); // somebody and everybody they come from, by root name
export const children = (k, s) => Object.keys(k.lives).filter(c => k.lives[c].parents.includes(s));
const clock = (k, l, R) => { if (l && !l.gone && !l.ageless && l.woke === null && l.end === null) l.end = k.time + HOUR * (1 + R()); }; // hidden from everybody
export function born(k, root, a, b, R = Math.random) { // a new soul, or a star coming back
  k.stars = k.stars.filter(s => s !== root); for (const q of Object.keys(k.bonds)) if (q.split('>').includes(root)) { delete k.bonds[q]; delete k.why[q]; delete k.kind[q]; } // nothing between people carries over from an earlier life
  const both = flesh(k, a) && !!own(k.lives, own(k.lives, b) ? b : shown(k, b)) && own(k.lives, own(k.lives, b) ? b : shown(k, b)).woke !== null, l = add(k, root, {woke: both ? k.time : null, kid: true, parents: [shown(k, a), own(k.lives, b) ? b : shown(k, b)]}); l.ageless = false; for (const p of l.parents) for (const g of k.lives[p].parents) if (alive(k, g)) clock(k, k.lives[g], R); return l;
}
export function part(k, root, star) { // a life ends (star) or somebody leaves the island
  const l = life(k, root), s = shown(k, root); if (!l) return; l.gone = true; l.end = l.due = l.by = null; const p = own(k.lives, l.partner); if (p && p.partner === s) { p.partner = null; p.late.push(s); } if (l.partner) l.late.push(l.partner); l.partner = null; if (star) k.stars.push(root);
}
export function setAgeless(k, root, on, R = Math.random) { const l = life(k, root); if (l.woke !== null) return; l.ageless = on; l.end = null; if (!on && grandchildren(k, shown(k, root)).length) clock(k, l, R); }
export const grandchildren = (k, s) => children(k, s).flatMap(c => children(k, c)).filter((c, i, l) => l.indexOf(c) === i);
export function tree(k, root) { const s = shown(k, root), l = life(k, root), v = split(s)[1]; return {parents: l.parents, partner: l.partner ? [l.partner] : [], late: [...new Set(l.late)], children: children(k, s), grandchildren: grandchildren(k, s), past: Array.from({length: v}, (_, i) => id(root, i)).filter(x => own(k.lives, x))}; }

/* ---------- from the save, with nothing taken on trust ---------- */
export function clean(o, okRoot) {
  const k = fresh(), num = v => typeof v === 'number' && Number.isFinite(v) ? v : null, L = own(o, 'lives'), T = Math.max(0, num(own(o, 'time')) || 0); k.time = T; if (!L || typeof L !== 'object') return k;
  for (const s of Object.keys(L).slice(0, 4000)) { const p = split(s), l = L[s]; if (!p || !okRoot(p[0]) || !l || typeof l !== 'object') continue; k.lives[s] = {came: Math.max(0, Math.min(T, num(l.came) ?? 0)), kid: l.kid === true, parents: [], partner: null, since: num(l.since) || 0, late: [], end: num(l.end), due: num(l.due), by: null, ageless: l.ageless === true, gone: l.gone === true, ...(typeof l.of === 'string' && okRoot(l.of) && l.of !== p[0] ? {of: l.of} : {}), woke: num(l.woke) === null ? null : Math.max(0, Math.min(T, l.woke))}; if (k.lives[s].woke !== null) { k.lives[s].end = null; k.lives[s].ageless = false; } }
  const S = own(o, 'is'); if (S && typeof S === 'object') for (const r of Object.keys(S).slice(0, 600)) if (okRoot(r) && (S[r] === 'w' || S[r] === 'm')) k.is[r] = S[r];
  const ref = v => (Array.isArray(v) ? v : []).filter((s, i, a) => typeof s === 'string' && Object.hasOwn(k.lives, s) && a.indexOf(s) === i);
  for (const s in k.lives) { k.lives[s].parents = ref(L[s].parents).filter(p => p !== s).slice(0, 2); k.lives[s].late = ref(L[s].late).slice(0, 12); if (k.lives[s].parents.length || !own(k.lives, id(k.lives[s].of || '', 0))) delete k.lives[s].of; const [r, v] = split(s); if (own(k.now, r) === undefined || v > k.now[r]) k.now[r] = v; }
  for (const s in k.lives) { const [r, v] = split(s); if (v < k.now[r]) k.lives[s].gone = true; const l = k.lives[s], by = L[s].by; if (typeof by === 'string' && Object.hasOwn(k.lives, by) && l.due !== null && k.is[r] === 'w' && !(l.kid && k.time - l.came < HOUR)) { l.by = by; l.due = Math.min(l.due, k.time + WAIT); } else l.due = null; }
  for (const s in k.lives) { const q = L[s].partner, a = split(s), b = split(q); if (b && alive(k, s) && alive(k, q) && own(L[q], 'partner') === s && mayPair(k, a[0], b[0])) k.lives[s].partner = q; }
  k.stars = (Array.isArray(own(o, 'stars')) ? o.stars : []).filter((r, i, a) => typeof r === 'string' && own(k.now, r) !== undefined && life(k, r).gone && a.indexOf(r) === i);
  for (const g of (Array.isArray(own(o, 'graves')) ? o.graves : []).slice(-60)) { const s = own(g, 's'), p = split(s); if (p && own(k.lives, s) && k.lives[s].gone && k.lives[s].woke !== null && k.now[p[0]] === p[1] && !k.stars.includes(p[0]) && !k.graves.some(q => q.s === s)) k.graves.push({s, t: Math.max(0, Math.min(T, num(g.t) ?? T)), by: typeof g.by === 'string' && Object.hasOwn(k.lives, g.by) ? g.by : null}); }
  const B = own(o, 'bonds'); if (B && typeof B === 'object') for (const q of Object.keys(B).slice(0, 2000)) { const old = q.includes('|'), [a, b, c] = q.split(old ? '|' : '>'), v = num(B[q]); if (c !== undefined || v === null || a === b || own(k.now, a) === undefined || own(k.now, b) === undefined) continue; const n = Math.max(-100, Math.min(100, own(o, 'slow') === true || v > 0 ? v : v * .3)) /* saves from before feelings could mend: old grudges shrink, once */, h = num(own(own(o, 'kind'), q)); if (h !== null && !old) k.kind[q] = Math.min(T, h); if (old) { k.bonds[to(a, b)] ??= n; k.bonds[to(b, a)] ??= n; } else k.bonds[q] = n; const w = own(own(o, 'why'), q); if (typeof w === 'string' && Object.hasOwn(WHY, w)) k.why[q] = w; }
  return k;
}
