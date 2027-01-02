// The Sunken Court: a dungeon under the holoball court. Cannons in the walls shoot balls, and the group knocks them back. Plain rules only, the looks are in pitview.js.
// In a hall everybody hangs on one chain of light. The player leads from the front end, and the others swing behind like a pendulum, so every move ripples down to the last one. Where the chain is fast the ball flies harder. Whoever falls leaves it shorter. A ball that keeps being hit gets faster and stronger, and from BURN on it goes straight through bricks.
import {S, Tiles, spotOf, tileAt} from './rooms.js';
import {foe, pack} from './fight.js';
export const NAME = 'The Sunken Court', LOOKS = [[NAME, '#4fd8ff', '#46525c'], [NAME, '#ff9a3c', '#54483f'], [NAME, '#b78bff', '#494659']];
export const R = .3, LINK = .95, REACH = .72, HOT = 6, BURN = 4; // metres: the ball, one link of the chain, and how far its light goes. Two links from one person to the next. Then the most a ball can charge up, and when it goes through bricks
export const links = n => n > 1 ? (n - 1) * 2 + 1 : 3; // the last one always has a bit of light behind them, and somebody alone gets a tail of it
const TOUGH = {1: 1, 2: 1.35, 3: 1.1, 4: 1.6}, DEEP = 10, KIND = {1: .4, 2: .7, 3: .7, 4: .7}, tough = (c, B) => (B.fighters.some(f => f.cls === 'cleric') ? TOUGH[c.size] : Math.min(.55, TOUGH[c.size])) * (B.hard ? 1 : KIND[c.size]) /* Hard Mode is there for the rest */, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), len = (x, z) => Math.hypot(x, z) || 1e-6, key = (i, k) => i * 4096 + k;
export const GUNS = {1: [1, 2, 2], 2: [2, 2, 3], 3: [2, 3, 3], 4: [2, 3, 4]}, PORTS = {1: [[4], [3], [5]], 2: [[2, 6], [1, 7], [3, 7], [1, 5]], 3: [[1, 4, 7], [2, 4, 6], [0, 4, 8]], 4: [[0, 3, 5, 8], [1, 3, 5, 7]]};
export function build(rand = Math.random, size = 1, lvl = 1) {
  const c = {pit: true, look: LOOKS[Math.floor(rand() * LOOKS.length)], tiles: new Tiles(), rooms: [], foes: [], spots: [], lamps: [], gate: [], halls: [], bricks: new Map(), balls: [], events: [], open: false, won: false, boss: 'goalie', size, lvl, rally: 0, best: 0, you: {charge: -1, ready: 0, lash: 0, flip: [-1, -1]}, chain: null, held: null, t: 0, goals: 0}, T = c.tiles, any = l => l[Math.floor(rand() * l.length)];
  T.fill(-2, -2, 2, 0); T.fill(-1, -3, 1, -3); const [sx, sz] = spotOf(0, 0); c.start = [sx, sz - .6]; c.spots.push({do: 'out', x: sx, z: sz + .5}); c.lamps.push([sx - 4, sz + .4, 1], [sx + 4, sz + .4, 1]); let k = -4, id = 1; const n4 = Math.max(1, Math.min(4, size));
  for (let h = 0; h < 3; h++) { // three halls: open floor in front, a wall of bricks behind it, and the cannons in the wall
    const hall = {n: h, k, w: 4, d: DEEP, pack: id++, seal: [], done: false, on: false}, ports = any(PORTS[GUNS[n4][h]]); T.fill(-4, k - DEEP + 1, 4, k); for (let i = -4; i <= 4; i++) for (let r = 7; r < DEEP; r++) { const gun = ports.includes(i + 4); if (gun ? r === 9 : r > 7 || rand() < .6) { T.put(i, k - r, 'gate'); if (!gun) c.bricks.set(key(i, k - r), {i, k: k - r, hp: 3, max: 3, hall}); } }
    if (h) { const row = h === 1 ? [-2, 2] : [-3, 0, 3]; for (const i of row) { T.put(i, k - 4, 'gate'); c.bricks.set(key(i, k - 4), {i, k: k - 4, hp: 4, max: 4, hall}); } }
    for (const p of ports) { const [x, z] = spotOf(p - 4, k - 9), f = foe('turret', lvl, x, z, hall.pack); Object.assign(f, {gun: true, shell: .15, still: true, a: 0, next: 1 + rand() * 2, speed: 0}); c.foes.push(f); }
    const [hx, hz] = spotOf(0, k - 5); if (h || size > 1) (h === 2 ? pack(Math.max(1, n4 - 1), lvl, rand) : Array(Math.min(3, h + (size > 2 ? 1 : 0) + 1)).fill('flicker')).slice(0, 4).forEach((kind, q) => { const f = foe(kind, lvl, hx + (q - 1) * 3, hz + (q % 2) * 2, hall.pack); f.dmg *= .7; c.foes.push(f); });
    for (let i = -1; i <= 1; i++) { T.put(i, k - DEEP, 'gate'); hall.seal.push([i, k - DEEP]); } for (const s of [-1, 1]) c.lamps.push([sx + s * 8.4, spotOf(0, k)[1] + .4, .9], [sx + s * 8.4, spotOf(0, k - 5)[1], .7]); c.halls.push(hall); k -= DEEP + 1; }
  T.fill(-2, k - 2, 2, k); const [rx, rz] = spotOf(0, k - 1); c.spots.push({do: 'spring', x: rx, z: rz}); T.posts.push([rx, rz, 1.1]); k -= 3; for (const i of [0, 1]) { T.put(i, k, 'gate'); c.gate.push([i, k]); } T.put(-1, k, 'gate'); c.halls[2].after = [[-1, k], [0, k], [1, k]]; k -= 1;
  const hall = {n: 3, k, w: 5, d: 11, pack: id++, seal: [], done: false, on: false, boss: true, goal: []}; T.fill(-5, k - 10, 5, k); for (let i = -1; i <= 1; i++) { T.put(i, k - 11, 'gate'); hall.goal.push(key(i, k - 11)); } const [bx, bz] = spotOf(0, k - 9), g = foe('goalie', lvl, bx, bz, hall.pack); Object.assign(g, {gun: true, safe: true, still: true, a: 0, next: 2, speed: 0}); c.foes.push(g); c.keeper = g; for (const s of [-1, 1]) for (const r of [0, 5, 10]) c.lamps.push([sx + s * 10.4, spotOf(0, k - r)[1], 1]);
  for (const s of [-1, 1]) { T.put(s * 3, k - 6, 'gate'); c.bricks.set(key(s * 3, k - 6), {i: s * 3, k: k - 6, hp: 5, max: 5, hall}); } c.halls.push(hall); c.rooms.push({kind: 'boss', i: 0, k: k - 5}); return c;
}
export const hallAt = (c, z) => c.halls.find(h => { const [, k] = tileAt(0, z); return k <= h.k && k > h.k - h.d; });
export const busy = c => !!c.chain, guns = (c, h) => c.foes.filter(f => f.gun && f.pack === h.pack && f.hp > 0);
export const says = c => { if (c.won) return 'Open the chest, then take the ring out'; const h = c.halls.find(h => !h.done); return h.boss ? `Score past the Last Goalie (${c.goals} ${c.goals === 1 ? 'goal' : 'goals'})` : `Knock out the ball cannons in hall ${h.n + 1} (${guns(c, h).length} left)`; };
const say = (c, what, more = {}) => c.events.push({what, ...more}), speed = b => 6 + .7 * b.heat, shut = (c, x, z) => !c.tiles.open(...tileAt(x, z));
export function launch(c, x, z, dx, dz, dmg, fire, v = 6) { const d = len(dx, dz), b = {x, z, vx: dx / d * v, vz: dz / d * v, heat: 0, by: null, dmg, fire, power: 0, walls: 0, last: null}; c.balls.push(b); say(c, 'launch', {x, z, fire}); return b; }
const gone = (c, b) => { const i = c.balls.indexOf(b); if (i >= 0) c.balls.splice(i, 1); say(c, 'fizz', {x: b.x, z: b.z}); };
/* ---------- the chain ---------- */
export const slots = c => c.chain.l.map((f, i) => { const p = c.chain.p[Math.min(i * 2, c.chain.p.length - 1)]; return [p.x, p.z]; }); // where everybody hangs
export function link(c, B, h, me) { // the player in front, and everybody else behind
  const l = [me, ...B.up().filter(f => f !== me)], back = spotOf(0, h.k)[1] + 1.2, z = Math.min(me.z, back); c.chain = {h, l, vx: 0, vz: 0, p: Array.from({length: links(l.length) + 1}, (_, i) => ({x: me.x + i * .02, z: Math.min(back, z + i * .3), vx: 0, vz: 0}))}; say(c, 'start', {h});
}
function rows(c, h) { // how far up the front can go: to the first row that still has something in it
  if (h.boss) return spotOf(0, h.k - 4)[1]; for (let r = 0; r < h.d; r++) for (let i = -h.w; i <= h.w; i++) if (!c.tiles.open(i, h.k - r)) return spotOf(0, h.k - r)[1] + S + .1; return spotOf(0, h.k - h.d + 1)[1];
}
export const TURN = .95, FAST = .5, REST = 1.4, opens = n => Math.min(.84, .67 + .03 * n), LATE = n => Math.max(.1, .24 - .03 * n); // the tail whip: seconds for the first circle and for the fastest, the pause when it's over, from which part of a circle on the next tap counts, and how long after it still does. Both get tighter the longer it goes on
export const beat = c => { const s = c.chain?.spin; return !!s && !s.next && !s.miss && (s.u >= opens(s.n) || s.late > 0); }; // now is the moment
const turn = (x, z) => Math.atan2(x, z), TAU = Math.PI * 2;
export function whip(c) { // the tail goes once around the player, the way it's already swinging. A tap at the right moment sends it around again, faster
  const q = c.chain, y = c.you; if (!q) return false; const s = q.spin, P = q.p, f = P[0];
  if (s) { if (beat(c)) { s.next = true; say(c, 'beat', {n: s.n + 1}); return true; } if (!s.next && !s.miss && s.u > .2) { s.miss = true; say(c, 'early'); } return false; } if (y.lash > 0) return false;
  let a = 0; for (let i = 1; i < P.length; i++) { const r = len(P[i].x - f.x, P[i].z - f.z); a += (P[i].vx * (P[i].z - f.z) - P[i].vz * (P[i].x - f.x)) / r; } a /= P.length - 1; const e = P.at(-1), way = Math.abs(a) > .5 ? a : Math.abs(q.vx) > .5 ? q.vx : f.x - e.x || 1, th = turn(e.x - f.x, e.z - f.z);
  q.spin = {s: Math.sign(way), n: 1, u: 0, a: th, from: th, w: 2, late: 0, next: false, miss: false, open: false, hit: new Set()}; for (const p of P) p.ang = undefined; c.spun = Math.max(c.spun || 0, 1); say(c, 'lash', {x: e.x, z: e.z, n: 1}); return true;
}
function spinning(c, B, h, dt) { // one small step of it. The chain reaches as far as the walls let it
  const q = c.chain, s = q.spin, P = q.p, f = P[0], n = P.length, L = (n - 1) * LINK, most = Math.max(FAST, TURN * Math.pow(.86, s.n - 1)); s.w += (TAU / most * (s.late ? .6 : 1) - s.w) * Math.min(1, dt * 14); s.a += s.s * s.w * dt; s.u += s.w * dt / TAU;
  if (!s.open && beat(c)) { s.open = true; say(c, 'open'); } const over = () => { q.spin = null; c.you.lash = REST; for (const p of P) { p.vx *= .3; p.vz *= .3; p.ang = undefined; } say(c, 'calm', {n: s.n}); };
  if (s.next && (s.u >= 1 || s.late)) { s.n++; s.u = s.late ? 0 : s.u - 1; s.from = s.a; s.late = 0; s.next = s.open = false; s.hit.clear(); c.spun = Math.max(c.spun || 0, s.n); say(c, 'lash', {x: P.at(-1).x, z: P.at(-1).z, n: s.n}); } else if (s.late) { if ((s.late += dt) > LATE(s.n)) return over(); } else if (s.u >= 1) { if (s.miss) return over(); s.late = dt; }
  const side = (h.w + .5) * S - .5, [x0, z0] = spotOf(0, h.k), back = z0 + 1, front = Math.min(spotOf(0, h.k - 7)[1] + 1.4, f.z - .8), far = a => { const x = Math.sin(a), z = Math.cos(a); return Math.min(x > .01 ? (x0 + side - f.x) / x : x < -.01 ? (x0 - side - f.x) / x : 99, z > .01 ? Math.max(.8, back - f.z) / z : z < -.01 ? (front - f.z) / z : 99); };
  for (let i = 1; i < n; i++) { const p = P[i], ox = p.x, oz = p.z; if (p.ang === undefined) { const t = turn(p.x - f.x, p.z - f.z); p.ang = s.a + ((t - s.a + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; p.rad = len(p.x - f.x, p.z - f.z); } p.ang += (s.a + s.s * (1 - i / (n - 1)) * .55 - p.ang) * (1 - Math.exp(-dt * 24)); p.rad += (i * LINK * Math.min(1, far(p.ang) / L) - p.rad) * (1 - Math.exp(-dt * 30)); p.x = clamp(f.x + Math.sin(p.ang) * p.rad, x0 - side, x0 + side); p.z = clamp(f.z + Math.cos(p.ang) * p.rad, front, back); p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt;
    const [ti, tk] = tileAt(p.x, p.z), id = key(ti, tk), b = c.bricks.get(id); if (b && !s.hit.has(id)) { s.hit.add(id); b.hp -= 1; say(c, 'chip', {q: b, x: p.x, z: p.z}); if (b.hp <= 0) { c.bricks.delete(id); c.tiles.put(ti, tk); say(c, 'break', {q: b}); } } }
  for (const o of [...B.foes]) { if (o.gun || o.hp <= 0 || o.pack !== h.pack || s.hit.has(o)) continue; const t = touch(c, o.x, o.z); if (t.d > 1.1) continue; s.hit.add(o); o.stun = Math.max(o.stun, .8); B.strike(Object.assign(Object.create(t.f), {ball: true}), o, B.power(t.f) * 1.8); } // and whatever stands in the way gets hit
}
/* ---------- the flippers: one on each side of whoever leads, like in a pinball machine ---------- */
export const FLIP = {reach: 2.8, time: .2, rest: .5, power: [.75, .45], heat: [2, 1]}; // metres, seconds it strikes, seconds until it can strike again, and how hard, normally and in Hard Mode
export function flip(c, side) { // side: -1 left, 1 right
  const q = c.chain, l = c.you.flip, i = side > 0 ? 1 : 0; if (!q || q.spin || l[i] >= 0) return false; l[i] = 0; say(c, 'flip', {side: i ? 1 : -1, x: q.p[0].x, z: q.p[0].z}); return true;
}
function bat(c, B, b) { // a ball in front of a flipper that is striking goes back up, and across when it was hit near the tip
  const q = c.chain, f = q.p[0]; if (q.spin) return false; for (const i of [0, 1]) { const t = c.you.flip[i], s = i ? 1 : -1; if (t < 0 || t > FLIP.time) continue; const u = (b.x - f.x) * s, w = b.z - f.z; if (u < -.3 || u > FLIP.reach || w < -1.9 || w > .9) continue;
    const a = -s * (u / FLIP.reach - .4) * .9, [x, z] = pull(c, b, Math.sin(a), -Math.cos(a), .8), out = b.fire, k = B.hard ? 1 : 0, power = FLIP.power[k]; send(c, b, {f: q.l[0]}, x, z, power, FLIP.heat[k]); say(c, 'smack', {f: q.l[0], b, nice: true, power, out, flip: true}); return true; } return false;
}
const PULL = 26, SLOW = .55; // what draws the chain back, and how soon a swing dies down
function move(c, B, h, dt, drive, me) {
  const q = c.chain, up = B.up(), l = [me, ...q.l.filter(f => f !== me && up.includes(f))]; for (const f of up) if (!l.includes(f)) l.push(f); if (l.length !== q.l.length) say(c, 'chain', {n: l.length, more: l.length > q.l.length}); q.l = l; const n = links(l.length) + 1, P = q.p, side = (h.w + .5) * S - .5, [x0, z0] = spotOf(0, h.k), back = z0 + 1; while (P.length > n) P.pop(); while (P.length < n) { const e = P.at(-1); P.push({x: e.x, z: Math.min(back, e.z + .3), vx: e.vx, vz: e.vz}); }
  const k = 1 - Math.exp(-dt * 12), top = rows(c, h), low = Math.max(top, z0 - Math.min(5.4, (n - 1) * LINK * .75)), f = P[0]; q.vx += (drive[0] * 9.5 - q.vx) * k; q.vz += (drive[1] * 5 - q.vz) * k;
  for (let left = dt; left > 1e-5; left -= .01) { const s = Math.min(.01, left), was = P.map(p => [p.x, p.z]); f.x = clamp(f.x + q.vx * s, x0 - side, x0 + side); f.z += q.vz * s; if (f.z < top) f.z = Math.min(top, f.z + 6 * s); if (f.z > low) f.z = Math.max(low, f.z - 6 * s);
    if (q.spin) { spinning(c, B, h, s); continue; } for (let i = 1; i < n; i++) { const p = P[i], d = Math.exp(-SLOW * s); p.vx *= d; p.vz = p.vz * d + PULL * s; p.x += p.vx * s; p.z += p.vz * s; }
    for (let r = 0; r < 8; r++) for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dz = b.z - a.z, d = len(dx, dz), g = (d - LINK) / d; if (i === 1) { b.x -= dx * g; b.z -= dz * g; } else { a.x += dx * g / 2; a.z += dz * g / 2; b.x -= dx * g / 2; b.z -= dz * g / 2; } b.x = clamp(b.x, x0 - side, x0 + side); if (b.z > back) b.z = back; }
    P.forEach((p, i) => { p.vx = (p.x - was[i][0]) / s; p.vz = (p.z - was[i][1]) / s; }); }
}
function touch(c, x, z) { // the nearest place on the chain: how far away, whose it is, how fast it moves, and which way it faces
  const P = c.chain.p; let best = null; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1), px = a.x + dx * t, pz = a.z + dz * t, d = len(x - px, z - pz); if (!best || d < best.d) best = {d, at: i - 1 + t, x: px, z: pz, vx: a.vx + (b.vx - a.vx) * t, vz: a.vz + (b.vz - a.vz) * t}; } best.f = c.chain.l[Math.min(c.chain.l.length - 1, Math.round(best.at / 2))]; best.whip = clamp((len(best.vx, best.vz) - 3) / 11, 0, 1); return best;
}
export function press(c) { if (c.chain && c.you.charge < 0) c.you.charge = 0; }
export function release(c, B, aim = 0) { // a tap hits, a longer press hits harder. Too early, and the ball sticks to the chain until the next tap
  const y = c.you, t = y.charge; y.charge = -1; if (t < 0 || !c.chain) return null; const p = t < .22 ? 0 : clamp((t - .22) / .7, 0, 1); if (c.held) { const b = c.held; c.held = null; return smack(c, B, b, touch(c, b.x, b.z), p, 1, aim); }
  const l = c.balls.filter(b => !b.by || b.vz > 0).map(b => [b, touch(c, b.x, b.z)]).filter(([, t]) => t.d < 1.9).sort((a, b) => a[1].d - b[1].d)[0]; if (!l) { y.ready = .3; return null; } return smack(c, B, ...l, p, 2);
}
export function targets(c, h) { if (h.boss) { const [gx, gz] = spotOf(0, h.k - 11); return [...[-1, 0, 1].map(s => [gx + s * 1.9, gz + .4]).sort((a, b) => Math.abs(b[0] - c.keeper.x) - Math.abs(a[0] - c.keeper.x)).slice(0, 2), ...guns(c, h).filter(f => f !== c.keeper).map(f => [f.x, f.z])]; } return guns(c, h).map(f => [f.x, f.z + .8]); }
function pull(c, b, u, v, wide) { // a shot that is nearly right goes to something worth hitting
  let most = wide, x = u, z = v; for (const [tx, tz] of targets(c, c.chain.h)) { const n = len(tx - b.x, tz - b.z), k = ((tx - b.x) * u + (tz - b.z) * v) / n; if (k > most) { most = k; x = (tx - b.x) / n; z = (tz - b.z) / n; } } return [x, z];
}
function send(c, b, t, x, z, power, add) { b.fire = false; b.heat = Math.min(HOT, b.heat + add); b.by = t.f; b.power = power; b.last = null; b.walls = 0; b.free = c.t + .25; const v = speed(b) + 5 * power; b.vx = x * v; b.vz = z * v; c.rally++; c.best = Math.max(c.best, c.rally); }
function smack(c, B, b, t, power, add, aim = null) { const a = aim === null ? clamp((b.x - t.x) * .7 + t.vx * .05, -.95, .95) : aim * .85, [x, z] = pull(c, b, Math.sin(a), -Math.cos(a), .72), out = b.fire; send(c, b, t, x, z, Math.max(power, t.whip), add); say(c, 'smack', {f: t.f, b, nice: add > 1, power: b.power, out}); return b; }
function meet(c, B, b, h, t) { // a ball reaches the chain without a tap: it comes off like from a wall that moves
  const f = t.f; if (c.you.ready > 0) { c.you.ready = 0; b.fire = false; b.vx = b.vz = 0; b.by = f; c.held = b; b.hold = 1.8; b.at = Math.round(t.at); say(c, 'catch', {f}); return; }
  const whip = t.whip; if (b.fire && whip < .75) { const brave = c.chain.l.find(o => o.taunt > 0 || o.iron > 0) || f; b.fire = false; B.wound(brave, b.dmg * 1.7 * tough(c, B), guns(c, h)[0]); say(c, 'burn', {f: brave, x: b.x, z: b.z}); if (!B.up().length) return; }
  let nx = (b.x - t.x) / (t.d || 1), nz = (b.z - t.z) / (t.d || 1); const k = (b.vx - t.vx) * nx + (b.vz - t.vz) * nz; let x = b.vx - 2 * Math.min(0, k) * nx, z = b.vz - 2 * Math.min(0, k) * nz; const d = len(x, z); x /= d; z = -Math.max(.5, Math.abs(z / d)); const e = len(x, z); [x, z] = pull(c, b, x / e, z / e, whip > .3 ? .85 : .95); send(c, b, t, x, z, whip, whip > .45 ? 2 : 1); say(c, 'bump', {f, b, whip});
}
/* ---------- the balls ---------- */
const force = (B, b) => B.power(b.by) * (2.1 + .8 * b.heat + 1.8 * b.power);
function chip(c, b, i, k) { // a ball meets something nobody can walk on. True when it goes on through
  const q = c.bricks.get(key(i, k)); if (!q || !b.by) return false; const burning = b.heat >= BURN; q.hp -= 1 + b.heat * .5 + b.power * 2; say(c, 'chip', {q, x: b.x, z: b.z}); if (q.hp <= 0) { c.bricks.delete(key(i, k)); c.tiles.put(i, k); say(c, 'break', {q}); return burning; } return false;
}
export function clear(c, h) { // the hall is quiet: what is left of the wall comes down, and the next door opens
  h.done = true; for (const [id, q] of [...c.bricks]) if (q.hall === h) { c.bricks.delete(id); c.tiles.put(q.i, q.k); say(c, 'break', {q}); } for (let i = -h.w; i <= h.w; i++) for (let r = 7; r < h.d; r++) if (!h.boss && c.tiles.at(i, h.k - r) === 'gate') c.tiles.put(i, h.k - r); for (const [i, k] of h.seal) c.tiles.put(i, k); if (h.after) { for (const [i, k] of h.after) c.tiles.put(i, k); c.open = true; } still(c); say(c, 'clear', {h});
}
function still(c) { for (const b of [...c.balls]) gone(c, b); c.held = null; c.chain = null; c.rally = 0; c.you.charge = -1; c.you.flip = [-1, -1]; }
export function tick(c, B, dt, me, drive) { // drive: [x, z] the way the player pushes the chain
  c.t += dt; c.foes = B.foes; const y = c.you, h = me && !me.down && hallAt(c, me.z); if (!h || h.done) { if (c.chain && (h?.done || !B.up().length)) still(c); return; } y.ready -= dt; y.lash -= dt; y.flip.forEach((t, i) => { if (t >= 0) y.flip[i] = t + dt > FLIP.rest ? -1 : t + dt; }); if (y.charge >= 0) y.charge += dt;
  if (!c.chain) { link(c, B, h, me); for (const o of B.foes) if (o.pack === h.pack) { o.awake = true; if (o.gun) o.next = 1.4 + B.rand() * 1.6; } } const fast = c.chain.spin ? Math.ceil(dt / .01) : 1; move(c, B, h, dt / fast, drive, me); const n = c.chain.l.length, l = guns(c, h); if (!n) return;
  if (h.boss ? c.keeper.hp <= 0 : !l.length) { if (h.boss) { B.foes.splice(0, 99, ...B.foes.filter(f => f.pack !== h.pack)); } clear(c, h); return; }
  const most = 2 + Math.ceil(n / 2) + (h.n > 0 && n > 2 ? 1 : 0), odds = [.26, .36, .44, .4][h.n] + (B.hard ? .16 : 0), pick = () => { const p = c.chain.p[0], [x0] = spotOf(0, 0); return [clamp(p.x + (B.rand() - .5) * 9, x0 - 7.5, x0 + 7.5), p.z]; };
  for (const o of l) { if (o.stun > 0 || o.mute > 0 && o !== c.keeper) continue; if (o === c.keeper) { keep(c, B, o, h, dt, most, odds, pick); continue; } if ((o.next -= dt) > 0 || c.balls.length >= most) continue; o.next = 1.9 + B.rand() * 1.3 + (n < 3 ? .8 : 0); const [x, z] = pick(); launch(c, o.x, o.z + 1.4, x - o.x, z - o.z - 1.4, o.dmg, B.rand() < odds); }
  if (c.held) { const b = c.held, p = c.chain.p[Math.min(b.at, c.chain.p.length - 1)]; b.x = p.x; b.z = p.z - .85; if ((b.hold -= dt) <= 0) { c.held = null; smack(c, B, b, touch(c, b.x, b.z), 0, 1, drive[0]); } }
  for (let k = 0; k < fast && c.chain; k++) { if (k) move(c, B, h, dt / fast, drive, me); const dt1 = dt / fast; for (const b of [...c.balls]) { if (c.held === b) continue; const n = Math.max(1, Math.ceil(len(b.vx, b.vz) * dt1 / .15)); for (let i = 0; i < n && c.chain && c.balls.includes(b) && c.held !== b; i++) roll(c, B, b, h, dt1 / n); } }
}
function keep(c, B, o, h, dt, most, odds, pick) { // the Last Goalie: slides along its goal, holds what it can reach, and throws it back
  const [gx] = spotOf(0, h.k), mad = o.hp < o.max * .34 ? 2 : o.hp < o.max * .67 ? 1 : 0, b = c.balls.filter(b => b.by && b.vz < 0 && c.held !== b).sort((a, b) => a.z - b.z)[0]; let to = gx + Math.sin(c.t * .9) * 2.4; if (b) { const t = (o.z - b.z) / b.vz; to = clamp(b.x + b.vx * clamp(t, 0, .5), gx - 3.4, gx + 3.4); } const v = (2.7 + mad * .35) * dt; o.x += clamp(to - o.x, -v, v); o.a = 0;
  if (mad > (h.mad || 0)) { h.mad = mad; say(c, 'mad', {o, mad}); if (mad === 1 && c.size > 1) for (const s of [-1, 1]) { const [x, z] = spotOf(s * 4, h.k - 10), f = foe('turret', c.lvl, x, z, h.pack); Object.assign(f, {gun: true, shell: .15, still: true, awake: true, a: 0, next: 1.5 + (s > 0), speed: 0, called: true}); f.max = f.hp = Math.round(f.max * .5); B.foes.push(f); } }
  if (o.mute > 0 || (o.next -= dt) > 0 || c.balls.length >= most) return; o.turn = (o.turn || 0) + 1; o.next = [2.4, 2, 1.6][mad] + (c.size < 3 ? .5 : 0); const [x, z] = pick(), a = Math.atan2(x - o.x, z - o.z), fan = o.turn % 4 === 0 && c.size > 1; for (const s of fan ? [-.3, .3] : [0]) launch(c, o.x + Math.sin(a + s) * 1.9, o.z + 1.9, Math.sin(a + s), Math.cos(a + s), o.dmg, B.rand() < odds, 6.3 + mad * .5); say(c, 'throw', {o});
}
function roll(c, B, b, h, dt) {
  const nx = b.x + b.vx * dt, nz = b.z + b.vz * dt, X = nx + Math.sign(b.vx) * R, Z = nz + Math.sign(b.vz) * R; let hit = false; if (shut(c, X, b.z)) { if (!chip(c, b, ...tileAt(X, b.z))) { b.vx *= -1; hit = true; } } else b.x = nx;
  if (b.vz < 0 && shut(c, b.x, Z)) { const [i, k] = tileAt(b.x, Z); if (h.goal?.includes(key(i, k))) return goal(c, B, b, h); if (!chip(c, b, i, k)) { b.vz *= -1; hit = true; } } else if (b.vz > 0 && Z < spotOf(0, h.k)[1] + .9 && shut(c, b.x, Z)) { if (!chip(c, b, ...tileAt(b.x, Z))) { b.vz *= -1; hit = true; } } else b.z = nz;
  if (hit) { b.walls++; say(c, 'wall', {x: b.x, z: b.z}); if (b.walls > 14) return gone(c, b); } { const v = len(b.vx, b.vz), s = b.vz < 0 ? Math.max(v - dt * 3, speed(b)) : speed(b); if (Math.abs(b.vz) < s * .42) b.vz = s * .42 * (Math.sign(b.vz) || 1); const n = len(b.vx, b.vz); b.vx *= s / n; b.vz *= s / n; } // never sideways for long
  const q = c.chain; if (!(b.free > c.t) && (b.vz > 0 || !b.by)) { if (bat(c, B, b)) return; const t = touch(c, b.x, b.z); if (t.d < REACH + R * .5) return meet(c, B, b, h, t); } if (b.z > spotOf(0, h.k)[1] + .9) { c.rally = 0; if (b.fire) { say(c, 'burst', {x: b.x, z: b.z}); for (const f of [...q.l]) B.wound(f, b.dmg * .8 * tough(c, B), guns(c, h)[0]); } say(c, 'miss', {b}); return gone(c, b); }
  if (!b.by) return; for (const o of B.foes) { if (o.hp <= 0 || o.pack !== h.pack || b.last === o) continue; const r = o === c.keeper ? 1.45 : o.gun ? 1.15 : 1; if (Math.hypot(o.x - b.x, o.z - b.z) > r + R) continue; b.last = o;
    if (o === c.keeper) { if (b.vz > 0) continue; if (b.heat >= BURN || o.stun > 0) { o.stun = Math.max(o.stun, 1.1); say(c, 'stagger', {o}); b.vz = Math.abs(b.vz); b.heat = Math.max(0, b.heat - 2); return; } say(c, 'caught', {o}); c.balls.splice(c.balls.indexOf(b), 1); o.next = Math.min(o.next, .8); return; }
    B.strike(Object.assign(Object.create(b.by), {ball: true}), o, force(B, b)); if (!o.gun) { if (b.heat < BURN) b.vz *= -1; return; } if (o.hp > 0) { const dx = b.x - o.x, d = len(dx, b.z - o.z), v = speed(b); b.vx = dx / d * v; b.vz = Math.abs(b.vz); } return; }
}
function goal(c, B, b, h) { const o = c.keeper; c.goals++; o.stun = 2.2; say(c, 'goal', {b, f: b.by}); gone(c, b); for (const q of [...c.balls]) if (!q.by) gone(c, q); const by = Object.assign(Object.create(b.by), {ball: true}); B.strike(by, o, o.max * ((B.hard ? .08 : .09) + .012 * b.heat) / (o.hard ? 1.3 : 1)); }
