// Holoball: foosball meets air hockey. Two teams of three, first to five, or Multiball: three balls at once, first to nine. Only the rules are here, in the court's own directions: x from goal to goal, z across. What it looks like and the keys are in arena.js.
export const L = 12, W = 7, GOAL = 1.45, TO = 5, MULTI = {balls: 3, to: 9, fast: 7.4, back: 1.1, ease: .84}, BALL = .27, BODY = .6, REACH = 1.45, BOX = [1.4, 2.05]; // metres: the court, half a goal, the ball, a person, how far an arm of light goes, and the goalie box: how deep, and half as wide. Nobody from the other team may roll into it
export const LEVELS = {easy: {name: 'Easy', skill: .1, coins: 20}, even: {name: 'Even', skill: .5, coins: 35}, hard: {name: 'Hard', skill: 1.22, coins: 60}};
export const TRICKS = { // once per match for everybody. arm: it waits for their next shot
  wizard: {name: 'Curveball', does: 'Your next shot bends toward the goal', arm: true}, warrior: {name: 'Smash', does: 'Your next shot goes straight through a blocker', arm: true}, ranger: {name: 'Bank shot', does: 'Your next shot bounces off the wall and into the corner', arm: true},
  rogue: {name: 'Steal', does: 'The ball jumps over to you from up to 5 meters away'}, paladin: {name: 'Shield', does: 'A wall of light closes your goal for 3 seconds'}, cleric: {name: 'Tailwind', does: 'Your whole team is much faster for 6 seconds'}, druid: {name: 'Swarm', does: 'The ball is covered in bees and slows right down'},
};
const HANDY = 6.2, HELP = .5; // a person in the goal: quicker than the others are there, and their two friends do more, because nobody in the goal can score
export const COINS_AGAIN = 600; // seconds until a win pays coins again
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), len = (x, z) => Math.hypot(x, z) || 1e-6;
export const fresh = () => ({won: 0, lost: 0, row: 0, best: 0, paid: null, level: 'even', roam: false, side: false, multi: false, found: false}); // found: the Holoball and the Manual are out of the Sunken Court, so people can play. roam: the player starts on the court and not in the goal. side: they look on from the side
export function clean(o, now) { const s = fresh(), int = k => { const v = own(o, k); return Number.isInteger(v) && v > 0 ? Math.min(1e6, v) : 0; }; for (const k of ['won', 'lost', 'row', 'best']) s[k] = int(k); const p = own(o, 'paid'); if (typeof p === 'number' && Number.isFinite(p)) s.paid = Math.min(now, p); const l = own(o, 'level'); if (typeof l === 'string' && Object.hasOwn(LEVELS, l)) s.level = l; for (const k of ['roam', 'side', 'multi', 'found']) s[k] = own(o, k) === true; return s; }
export class Match { // people: six of {name, cls}, the first three play to the right. In each team the last one keeps the goal
  // Every ball has its own story: who holds it, who touched it last, how fast it has become. this.ball is the one that matters right now: while somebody thinks, the one they're after
  constructor(people, skill = .62, you = 0, R = Math.random, multi = false) {
    this.multi = multi; this.to = multi ? MULTI.to : TO; this.balls = Array.from({length: multi ? MULTI.balls : 1}, (_, i) => ({i, x: 0, z: 0, vx: 0, vz: 0, held: null, keep: 0, curve: null, through: 0, last: null, hits: 0, wait: 0, first: 0})); this.ball = this.balls[0];
    this.R = R; this.skill = [.62, multi ? skill * MULTI.ease : skill]; this.help = HELP; this.score = [0, 0]; this.t = 0; this.over = false; this.events = []; this.shield = [0, 0]; this.wind = [0, 0]; this.you = you; this.drive = {x: 0, z: 0};
    this.l = people.map((p, i) => ({...p, i, team: i < 3 ? 0 : 1, keeper: i % 3 === 2, x: 0, z: 0, vx: 0, vz: 0, face: 0, cool: 0, slow: 0, charge: -1, ready: 0, armed: false, used: !TRICKS[p.cls], down: 0, plan: 0, tz: 0, off: 0})); this.kick(R() < .5 ? 0 : 1);
  }
  get held() { return this.ball.held; } set held(v) { this.ball.held = v; } get keep() { return this.ball.keep; } set keep(v) { this.ball.keep = v; } get curve() { return this.ball.curve; } set curve(v) { this.ball.curve = v; } get through() { return this.ball.through; } set through(v) { this.ball.through = v; } get last() { return this.ball.last; } set last(v) { this.ball.last = v; } get hits() { return this.ball.hits; } set hits(v) { this.ball.hits = v; }
  holds(p) { return this.balls.some(b => b.held === p); }
  after(p) { // which ball somebody is after: their own, for a goalie the one that gets there first, and two friends don't run for the same one
    if (!this.multi) return this.ball; const own = this.balls.find(b => b.held === p); if (own) return own; const l = this.balls.filter(b => !(b.wait > 0) && b.held?.team !== p.team); if (!l.length) return this.balls[0]; const s = this.side(p), far = (b, o) => len(b.x - o.x, b.z - o.z), best = f => l.reduce((a, b) => f(b) < f(a) ? b : a);
    if (p.keeper) return best(b => far(b, p) < 1.3 ? -1 : b.vx * -s > .5 ? Math.abs(b.x - p.x) / Math.abs(b.vx) : 9 + Math.abs(b.x - p.x)); const one = best(b => far(b, p)), mate = this.l.find(o => o !== p && o.team === p.team && !o.keeper); if (l.length < 2 || far(one, mate) >= far(one, p)) return one; return l.filter(b => b !== one).reduce((a, b) => far(b, p) < far(a, p) ? b : a);
  }
  reach(p) { // the ball a shot would be for
    if (!this.multi) return this.ball; return this.balls.find(b => b.held === p) || this.balls.filter(b => !(b.wait > 0) && !b.held).sort((a, b) => len(a.x - p.x, a.z - p.z) - len(b.x - p.x, b.z - p.z))[0] || this.ball;
  }
  serve(b) { const a = (this.R() - .5) * 1.6; b.vx = (b.first ? 1 : -1) * Math.cos(a) * 4.2; b.vz = Math.sin(a) * 4.2; b.wait = 0; this.ball = b; this.say('go'); }
  say(what, p, more = {}) { this.events.push({what, p, b: this.ball, ...more}); }
  side(p) { return p.team ? -1 : 1; } // which way they play
  kick(to) { // everybody back in place, and the ball rolls toward one side
    this.pause = 1.6; for (const b of this.balls) Object.assign(b, {x: 0, z: this.multi ? (b.i - 1) * 1.1 : 0, vx: 0, vz: 0, held: null, hits: 0, last: null, curve: null, through: 0, wait: 0, first: b.i % 2 ? 1 - to : to}); for (const p of this.l) { const s = this.side(p); p.x = -s * (p.keeper ? L / 2 - .75 : 2.6); p.z = p.keeper ? 0 : p.i % 3 ? 1.7 : -1.7; p.vx = p.vz = 0; p.charge = -1; p.slow = p.cool = p.ready = p.down = 0; p.face = Math.atan2(s, 0); }
  }
  base() { return Math.min(this.multi ? MULTI.fast : 10.5, 4.6 + .42 * this.hits); } // every hit makes it faster
  dist(p) { return len(this.ball.x - p.x, this.ball.z - p.z); }
  // ---- what somebody can do ----
  press(p = this.l[this.you]) { if (this.pause > 0 || this.over || p.down > 0) return; p.charge = 0; }
  release(p = this.l[this.you]) { // a tap hits, a longer press hits harder
    if (p.charge < 0) return; const c = p.charge < .2 ? 0 : clamp((p.charge - .2) / .75, 0, 1); p.charge = -1; if (this.pause > 0 || this.over || p.down > 0) return; this.ball = this.reach(p); if (this.ball.wait > 0) return; if (this.held === p || this.dist(p) < REACH && !this.held) return this.hit(p, c); p.ready = .3; // too early: for a moment the ball sticks to whoever is waiting for it
  }
  aim(p, dx, dz) { // where a shot goes: the way you steer, pulled a little toward the goal or a friend that's nearly in line
    const s = this.side(p), b = this.ball, k = this.l.find(o => o.keeper && o.team !== p.team), corner = z => [s * L / 2 - b.x, z - b.z], far = k.z > 0 ? -GOAL * .68 : GOAL * .68; if (!dx && !dz) { const [x, z] = corner(far); return {x: x / len(x, z), z: z / len(x, z)}; }
    const d = len(dx, dz); dx /= d; dz /= d; let best = null, most = .9; for (const [x, z, mate] of [[...corner(far)], [...corner(0)], [...corner(-far)], ...this.l.filter(o => o !== p && o.team === p.team).map(o => [o.x + o.vx * .25 - b.x, o.z + o.vz * .25 - b.z, o])]) { const n = len(x, z), c = (x * dx + z * dz) / n; if (c > most) { most = c; best = {x: x / n, z: z / n, mate}; } } return best || {x: dx, z: dz};
  }
  hit(p, c = 0, to = null) {
    const b = this.ball, a = to || this.aim(p, p === this.l[this.you] ? this.drive.x : 0, p === this.l[this.you] ? this.drive.z : 0); this.hits++; this.held = null; let v = a.mate ? Math.max(6.5, this.base() * .9) : this.base() + 1.6 + 5.5 * c, x = a.x, z = a.z; this.curve = null; this.through = 0;
    if (p.armed) { p.armed = false; const s = this.side(p); if (p.cls === 'wizard') { v = Math.max(v, 9.5); this.curve = {team: p.team, t: 1.6}; } if (p.cls === 'warrior') { v = 15; this.through = 1; const k = s * L / 2 - b.x, w = clamp(b.z, -GOAL * .6, GOAL * .6) - b.z; x = k / len(k, w); z = w / len(k, w); } if (p.cls === 'ranger') { v = Math.max(v, 12); const k = this.l.find(o => o.keeper && o.team !== p.team), up = b.z > 0 ? -1 : 1, wall = up * (W / 2 - BALL), goal = (k.z > 0 ? -1 : 1) * GOAL * .7, w = 2 * wall - goal - b.z, q = s * L / 2 - b.x; x = q / len(q, w); z = w / len(q, w); } this.say('shot', p, {trick: p.cls}); }
    b.vx = x * v; b.vz = z * v; b.x = clamp(p.x + x * (BODY + BALL + .05), -L / 2 + BALL, L / 2 - BALL); b.z = clamp(p.z + z * (BODY + BALL + .05), -W / 2 + BALL, W / 2 - BALL); p.cool = .35; if (c > .35) p.slow = .55 + .55 * c; p.face = Math.atan2(x, z); this.last = p; this.say('hit', p, {hard: c, pass: a.mate});
  }
  trick(p = this.l[this.you]) { // once per match
    if (p.used || this.pause > 0 || this.over || p.down > 0) return false; this.ball = this.reach(p); const t = TRICKS[p.cls]; if (p.cls === 'rogue') { if (this.held === p || this.dist(p) > 5 || this.ball.wait > 0) return false; this.take(p); } if (p.cls === 'paladin') { this.shield[p.team] = 3; this.wall = [p, 0]; } if (p.cls === 'cleric') this.wind[p.team] = 6; if (p.cls === 'druid') { if (this.held || this.ball.wait > 0) return false; this.ball.vx *= .3; this.ball.vz *= .3; } if (t.arm) p.armed = true; p.used = true; this.say('trick', p); return true;
  }
  take(p) { this.held = p; this.keep = 1.5; this.curve = null; this.through = 0; this.last = p; this.ball.vx = this.ball.vz = 0; }
  // ---- thinking for everybody the player doesn't steer ----
  want(p, dt) {
    const b = this.ball, s = this.side(p), k = this.skill[p.team] + (!p.team && this.l[this.you]?.keeper ? this.help : 0), top = this.speed(p); if (p.keeper) return this.guard(p, k, top, dt);
    const mates = this.l.filter(o => o.team === p.team && !o.keeper && o !== p), lead = clamp(this.dist(p) / 7, 0, .7), bx = clamp(b.x + b.vx * lead * k, -L / 2 + .6, L / 2 - .6), bz = clamp(b.z + b.vz * lead * k, -W / 2 + .6, W / 2 - .6), me = this.dist(p) - (b.x - p.x) * s * .25, chase = this.held ? this.held.team !== p.team && this.near(p) : mates.every(o => me <= this.dist(o) - (b.x - o.x) * s * .25 + (o === this.l[this.you] ? 1.2 : 0)); let x, z;
    if (this.held === p) { x = p.x + s * 1.5; z = p.z + (p.z > 0 ? -1 : 1) * .6; } else if (chase) { const g = Math.abs(b.x - p.x) < .5 && Math.abs(b.z - p.z) < 1; x = bx - s * .55; z = bz; if ((p.x - b.x) * s > .2 && g) z = b.z + (p.z > b.z ? 1.1 : -1.1); } // get behind it, not in front of it
    else { p.off -= dt; if (p.off < 0) { p.off = .8 + this.R(); p.tz = (this.R() - .5) * W * .7; } const at = (b.x * s > 0 ? b.x + s * 1.2 : b.x - s * 2.2); x = clamp(at, -L / 2 + 1.9, L / 2 - 1.6); z = Math.abs(p.tz - b.z) < 1.4 ? p.tz + (b.z > 0 ? -2 : 2) : p.tz; }
    if (Math.abs(z) < BOX[1] + BODY) x = s * Math.min(x * s, L / 2 - BOX[0] - BODY); this.go(p, x, z, top); this.think(p, k, dt);
  }
  near(p) { return this.l.filter(o => o.team === p.team && !o.keeper).sort((a, c) => this.dist(a) - this.dist(c))[0] === p; }
  guard(p, k, top, dt) { // the goalie only slides from post to post
    const b = this.ball, gx = p.x, coming = b.vx * -this.side(p) > .5; let z = b.z * .45; if (coming) { const t = (gx - b.x) / (b.vx || 1e-6); let q = b.z + b.vz * clamp(t, 0, 1.1) * (.45 + .5 * k); const m = W / 2 - BALL; if (q > m) q = 2 * m - q; if (q < -m) q = -2 * m - q; z = q; } z = clamp(z + p.tz * (1.15 - k), -GOAL + .25, GOAL - .25); this.go(p, gx, z, top * (.5 + .22 * k)); this.think(p, k, dt, true);
  }
  think(p, k, dt, keeper) { // hit it, sooner or later, better or worse. Everything here counts in seconds: a fast screen must not make anybody quicker
    if (p.cool > 0 || this.ball.wait > 0) return; const b = this.ball, s = this.side(p), R = this.R; if (!p.used && R() < .3 * dt * (.4 + k)) { const up = b.x * s > .5, danger = b.x * s < -3 && b.vx * s < -2; if (p.cls === 'rogue' ? this.held?.team !== p.team && this.dist(p) < 4 && danger : p.cls === 'paladin' ? danger && !this.l.some(o => o !== p && o.team === p.team && o.cls === 'paladin' && o.used) : p.cls === 'cleric' ? up : p.cls === 'druid' ? danger : this.dist(p) < 2.5 && up) this.trick(p); }
    if (this.held === p) { p.plan -= dt; if (p.plan > 0) return; } else if (this.held || this.dist(p) > REACH - .15) { p.plan = 0; return; } else if (!p.plan) { p.plan = .05 + (1 - k) * .16 + R() * .1; return; } else if ((p.plan -= dt) > 0) return; p.plan = 0; p.tz = (R() - .5) * 1.2;
    const free = this.l.filter(o => o.team === p.team && !o.keeper && o !== p), m = free[Math.floor(R() * free.length)], far = (L / 2 - b.x * s) , pass = m && R() < (keeper ? .65 : far > 5 ? .4 : .14), foe = this.l.find(o => o.keeper && o.team !== p.team), err = (R() - .5) * (1.5 - k * 1.0); let tx, tz; if (pass) { tx = m.x + m.vx * .2; tz = m.z + m.vz * .2; } else { tx = s * L / 2; tz = (R() < .35 + .5 * k ? (foe.z > 0 ? -1 : 1) : R() < .5 ? 1 : -1) * GOAL * (.35 + .4 * k); }
    const x = tx - b.x, z = tz - b.z, a = Math.atan2(z, x) + err * .45, c = pass || keeper || far > 6 ? 0 : R() < .22 + .22 * k ? R() * (.5 + .5 * k) : 0; this.hit(p, c, {x: Math.cos(a), z: Math.sin(a), mate: pass ? m : null});
  }
  speed(p) { return (p.keeper ? (p.i === this.you ? HANDY : 4.6) : 4.5) * (this.wind[p.team] > 0 ? 1.5 : 1) * (p.slow > 0 ? .35 : p.charge > .2 ? .6 : 1) * (this.holds(p) ? .7 : 1) * (p.i !== this.you && p.team ? .76 + .36 * this.skill[1] : 1); }
  go(p, x, z, top) { const dx = x - p.x, dz = z - p.z, d = len(dx, dz); p.wx = dx / d * Math.min(top, d * 5); p.wz = dz / d * Math.min(top, d * 5); }
  // ---- one step ----
  step(dt) {
    this.events = []; if (this.over) return this.events; if (this.pause > 0) { this.pause -= dt; if (this.pause <= 0) { this.serve(this.balls[0]); this.balls.forEach((b, i) => { b.wait = i * .9; }); } }
    else this.t += dt; const you = this.l[this.you]; for (const t of [0, 1]) { this.shield[t] = Math.max(0, this.shield[t] - dt); this.wind[t] = Math.max(0, this.wind[t] - dt); }
    for (const p of this.l) { this.ball = this.after(p); const b = this.ball; p.cool -= dt; p.slow -= dt; p.ready -= dt; p.down -= dt; if (p.charge >= 0) p.charge += dt; p.wx = p.wz = 0; if (this.pause > 0) { p.vx *= .8; p.vz *= .8; continue; } if (p.down > 0) ; else if (p === you) { const v = this.speed(p), n = Math.max(1, len(this.drive.x, this.drive.z)); p.wx = this.drive.x / n * v; p.wz = this.drive.z / n * v; if (p.keeper) p.wx = 0; } else this.want(p, dt);
      const q = 1 - Math.exp(-dt * (p === you ? 7 : 5)); p.vx += (p.wx - p.vx) * q; p.vz += (p.wz - p.vz) * q; p.x += p.vx * dt; p.z += p.vz * dt; const h = L / 2 - BODY; if (p.keeper) { p.x = -this.side(p) * (L / 2 - .75); p.vx = 0; p.z = clamp(p.z, -GOAL, GOAL); } else { p.x = clamp(p.x, -h + .95, h - .95); p.z = clamp(p.z, -W / 2 + BODY, W / 2 - BODY); }
      const f = len(p.vx, p.vz) > 1 && p === you ? Math.atan2(p.vx, p.vz) : Math.atan2(b.x - p.x, b.z - p.z); p.face += Math.atan2(Math.sin(f - p.face), Math.cos(f - p.face)) * (1 - Math.exp(-dt * 8)); }
    for (const p of this.l) for (const o of this.l) if (p.i < o.i) { const dx = o.x - p.x, dz = o.z - p.z, d = len(dx, dz), m = BODY * 2; if (d < m) { const k = (m - d) / d / (p.keeper || o.keeper ? 1 : 2); if (!p.keeper) { p.x -= dx * k; p.z -= dz * k; } if (!o.keeper) { o.x += dx * k; o.z += dz * k; } } }
    for (const p of this.l) this.keepOut(p); if (this.pause > 0) return this.events; if (this.multi) this.knock(); for (const b of this.balls) { if (this.over || this.pause > 0) break; this.ball = b; if (b.wait > 0) { if ((b.wait -= dt) <= 0) this.serve(b); continue; } this.fly(dt); } return this.events;
  }
  keepOut(p) { // the other team's goalie box is closed, for both teams alike: out again by the shortest way, and along its edge
    const s = this.side(p), x = L / 2 - BOX[0] - BODY, z = BOX[1] + BODY, dx = p.x * s - x, dz = z - Math.abs(p.z); if (p.keeper || dx <= 0 || dz <= 0) return; if (dx <= dz) { p.x = s * x; if (p.vx * s > 0) p.vx = 0; } else { const u = p.z < 0 ? -1 : 1; p.z = u * z; if (p.vz * u < 0) p.vz = 0; }
  }
  knock() { // balls come off each other
    for (const a of this.balls) for (const b of this.balls) { if (a.i >= b.i || a.held || b.held || a.wait > 0 || b.wait > 0) continue; const dx = b.x - a.x, dz = b.z - a.z, d = len(dx, dz); if (d >= BALL * 2) continue; const nx = dx / d, nz = dz / d, k = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (k <= 0) continue; a.vx -= k * nx; a.vz -= k * nz; b.vx += k * nx; b.vz += k * nz; for (const q of [a, b]) { const v = len(q.vx, q.vz); if (v < 3) { q.vx *= 3 / v; q.vz *= 3 / v; } } this.ball = a; this.say('wall'); }
  }
  fly(dt) { // one ball, one step
    const b = this.ball; if (this.held) { const p = this.held, a = p.face; b.x = clamp(p.x + Math.sin(a) * (BODY + BALL), -L / 2 + BALL, L / 2 - BALL); b.z = clamp(p.z + Math.cos(a) * (BODY + BALL), -W / 2 + BALL, W / 2 - BALL); if ((this.keep -= dt) <= 0) this.hit(p, 0); return; }
    if (this.curve && (this.curve.t -= dt) > 0) { const s = this.curve.team ? -1 : 1, k = this.l.find(o => o.keeper && o.team !== this.curve.team), v = len(b.vx, b.vz), x = s * L / 2 - b.x, z = (k.z > 0 ? -1 : 1) * GOAL * .6 - b.z, d = len(x, z), q = Math.min(1, dt * 4.5); b.vx += (x / d * v - b.vx) * q; b.vz += (z / d * v - b.vz) * q; const n = len(b.vx, b.vz); b.vx *= v / n; b.vz *= v / n; } else this.curve = null;
    const n = Math.max(1, Math.ceil(len(b.vx, b.vz) * dt / .12)); for (let i = 0; i < n && !this.held && this.pause <= 0 && !this.over && !(b.wait > 0); i++) this.roll(dt / n); if (this.pause > 0 || this.over || b.wait > 0) return;
    const v = len(b.vx, b.vz), to = this.base(), w = v + (to - v) * (1 - Math.exp(-dt * .7)); if (!this.held) { b.vx *= w / v; b.vz *= w / v; if (Math.abs(b.vx) < .5) b.vx += (b.vx < 0 || !b.vx && b.x < 0 ? -1 : 1) * dt * 1.4; /* never up and down in one place forever */ const deep = Math.sign(b.x); if (Math.abs(b.x) > L / 2 - BOX[0] && Math.abs(b.z) > GOAL && b.vx * deep > -2 && Math.abs(b.vz) > Math.abs(b.vx) * 2) b.vx -= deep * dt * 5; /* nor beside a goal, where only the goalie is */ } return;
  }
  roll(dt) {
    const b = this.ball; b.x += b.vx * dt; b.z += b.vz * dt; const zw = W / 2 - BALL, xw = L / 2 - BALL; if (Math.abs(b.z) > zw) { b.z = Math.sign(b.z) * zw * 2 - b.z; b.vz *= -1; this.say('wall'); }
    if (Math.abs(b.x) > xw) { const t = b.x > 0 ? 1 : 0; const mouth = Math.abs(b.z) < GOAL; if (mouth && this.shield[t] <= 0) { if (Math.abs(b.x) > L / 2 + BALL) this.goal(1 - t); return; } b.x = Math.sign(b.x) * xw * 2 - b.x; b.vx *= -1; if (mouth) this.say('shield', this.wall?.[0], {first: this.wall && !this.wall[1]++}); else this.say(Math.abs(b.z) < GOAL + BALL ? 'post' : 'wall'); }
    for (const p of this.l) { const dx = b.x - p.x, dz = b.z - p.z, d = len(dx, dz), m = BODY + BALL; if (d > m || p.down > 0) { if (p.ready > 0 && d < m + .35 && b.vx * dx + b.vz * dz < 0) { p.ready = 0; this.take(p); this.say('catch', p); return; } continue; } if (p.ready > 0) { p.ready = 0; this.take(p); this.say('catch', p); return; }
      if (this.through && p !== this.last) { this.through = 0; p.down = .9; p.vx = b.vx * .35; p.vz = b.vz * .35; this.say('knock', p); continue; } if (p === this.last && p.cool > .15) continue; const nx = dx / d, nz = dz / d, k = (b.vx - p.vx) * nx + (b.vz - p.vz) * nz; b.x = p.x + nx * m; b.z = p.z + nz * m; if (k < 0) { const v = len(b.vx, b.vz); b.vx -= 2 * k * nx; b.vz -= 2 * k * nz; const n = len(b.vx, b.vz), w = clamp(n, 3.5, Math.max(v, this.base())); b.vx *= w / n; b.vz *= w / n; this.curve = null; this.say('bump', p); } }
  }
  goal(team) { const b = this.ball; this.score[team]++; const by = this.last?.team === team ? this.last : null; this.say('goal', by, {team, own: !by}); if (this.score[team] >= this.to) { this.over = true; this.winner = team; this.say('end', by, {team}); } else if (this.multi) Object.assign(b, {x: 0, z: 0, vx: 0, vz: 0, held: null, hits: 0, last: null, curve: null, through: 0, wait: MULTI.back, first: team ? 0 : 1}); /* the others stay in play */ else this.kick(team ? 0 : 1); }
}
