// 9x9 Go for the tables in the Cafeteria. The game itself chooses the moves: it plays thousands of quick games in its head and keeps what works. Black starts, White gets 5.5 points for going second.
export const N = 9, PASS = 81, KOMI = 5.5; const W = 11, S = W * W, D = [1, -1, W, -W], DIAG = [W + 1, W - 1, -W + 1, -W - 1];
const sq = m => W + 1 + (m / 9 | 0) * W + m % 9, mv = p => ((p / W | 0) - 1) * 9 + p % W - 1, ALL = Array.from({length: 81}, (_, m) => sq(m)); // inside, the board has a rim: 3 is the rim, 0 empty, 1 black, 2 white
export const fresh = () => { const b = new Uint8Array(S).fill(3); for (const p of ALL) b[p] = 0; return {b, turn: 1, ko: -1, passes: 0, took: [0, 0, 0], n: 0}; };
const copy = g => ({b: g.b.slice(), turn: g.turn, ko: g.ko, passes: g.passes, took: g.took.slice(), n: g.n});
const seen = new Int32Array(S), stack = new Int32Array(S); let tick = 0;
function free(b, p) { // has this group a liberty?
  const c = b[p]; tick++; let n = 1; stack[0] = p; seen[p] = tick; while (n) { const q = stack[--n]; for (let k = 0; k < 4; k++) { const r = q + D[k]; if (!b[r]) return true; if (b[r] === c && seen[r] !== tick) { seen[r] = tick; stack[n++] = r; } } } return false;
}
function libs(b, p, most = 3) { // how many, up to a few. Leaves the last one in `lone`
  const c = b[p]; tick++; let n = 1, l = 0; stack[0] = p; seen[p] = tick; while (n) { const q = stack[--n]; for (let k = 0; k < 4; k++) { const r = q + D[k]; if (seen[r] === tick) continue; if (!b[r]) { seen[r] = tick; lone = r; if (++l >= most) return l; } else if (b[r] === c) { seen[r] = tick; stack[n++] = r; } } } return l;
}
let lone = 0;
function lift(b, p) { const c = b[p]; let n = 1, k = 0; const l = [p]; b[p] = 0; while (n) { const q = l[--n]; k++; for (let i = 0; i < 4; i++) { const r = q + D[i]; if (b[r] === c) { b[r] = 0; l[n++] = r; } } } return k; }
function put(g, p) { // plays on square p. False, and nothing changed, when that's not allowed
  const b = g.b, me = g.turn, it = 3 - me; if (p < 0) { g.passes++; g.ko = -1; g.turn = it; g.n++; return true; } if (b[p] || p === g.ko) return false; b[p] = me; let took = 0, last = -1, air = false; for (let k = 0; k < 4; k++) { const r = p + D[k]; if (!b[r]) air = true; else if (b[r] === it && !free(b, r)) { const n = lift(b, r); took += n; last = r; } }
  if (!took && !air && !free(b, p)) { b[p] = 0; return false; } g.ko = -1; if (took === 1) { let alone = true; for (let k = 0; k < 4; k++) if (b[p + D[k]] === me) alone = false; if (alone && libs(b, p, 2) === 1) g.ko = last; } g.took[me] += took; g.turn = it; g.passes = 0; g.n++; return true;
}
const eye = (b, p, c) => { for (let k = 0; k < 4; k++) { const r = b[p + D[k]]; if (r !== c && r !== 3) return false; } let bad = 0, rim = 0; for (let k = 0; k < 4; k++) { const r = b[p + DIAG[k]]; if (r === 3) rim = 1; else if (r === 3 - c) bad++; } return bad + rim < 2; }; // filling your own eye is never a good idea
export function play(g, m) { const h = copy(g); return put(h, m === PASS ? -1 : sq(m)) ? h : null; } // the board after a move, or null
export function replay(l) { let g = fresh(); const was = new Set([g.b.join('')]); for (const m of l) { if (!Number.isInteger(m) || m < 0 || m > PASS || g.passes > 1) return null; const h = play(g, m); if (!h) return null; const k = h.b.join(''); if (m !== PASS && was.has(k)) return null; was.add(k); g = h; } return g; } // no position comes back
export const at = (g, m) => g.b[sq(m)];

const area = (b, own) => { let s = 0; for (const p of ALL) { let c = b[p]; if (!c) { let x = 0; for (let k = 0; k < 4; k++) if (b[p + D[k]] < 3) x |= b[p + D[k]]; c = x === 1 || x === 2 ? x : 0; } if (c === 1) s++; else if (c === 2) s--; if (own) own[p] += c === 1 ? 1 : c === 2 ? -1 : 0; } return s; };
const buf = new Int32Array(81);
function rollout(g, R, first) { // a quick game to the end. first: who played where first, for learning from every move and not only from the opening one
  const b = g.b; let last = -1; while (g.passes < 2 && g.n < 260) {
    const me = g.turn, it = 3 - me; let p = -1; if (last > 0 && R() < .85) { for (let k = 0; k < 4 && p < 0; k++) { const r = last + D[k]; if (b[r] === me && libs(b, r, 2) === 1) { const q = lone; if (q !== g.ko) { b[q] = me; const ok = libs(b, q, 2) > 1; b[q] = 0; if (ok) p = q; } } } if (p < 0 && b[last] === it && libs(b, last, 2) === 1 && lone !== g.ko) p = lone; if (p >= 0 && !put(g, p)) p = -1; }
    if (p < 0) { let n = 0; for (const q of ALL) if (!b[q] && q !== g.ko) buf[n++] = q; while (n) { const i = R() * n | 0, q = buf[i]; if (!eye(b, q, me) && put(g, q)) { p = q; break; } buf[i] = buf[--n]; } if (p < 0) put(g, -1); }
    last = p; if (first && p > 0 && !first[p]) first[p] = me;
  } return area(b);
}
class Node { constructor(g) { this.n = 0; this.kids = null; this.g = g; } open(R) { const g = this.g, l = []; for (const p of ALL) if (!g.b[p] && p !== g.ko && !eye(g.b, p, g.turn)) { const h = copy(g); if (put(h, p)) { const m = mv(p), x = m % 9, y = m / 9 | 0, e = Math.min(x, y, 8 - x, 8 - y); let near = false; for (let k = 0; k < 4 && !near; k++) near = g.b[p + D[k]] > 0 && g.b[p + D[k]] < 3; let v = e === 0 ? (near ? .42 : .3) : e === 1 ? .48 : .54; if (h.took[g.turn] > g.took[g.turn]) v += .2; if (libs(h.b, p, 2) === 1) v -= .25; l.push({p, w: 0, n: 0, rw: v * 12, rn: 12, node: null, h}); } } this.kids = l.sort(() => R() - .5); } }
export class Thinker { // looks ahead a little at a time, so the page never stops
  constructor(g, R = Math.random) { this.R = R; this.root = new Node(copy(g)); this.root.open(R); this.done = 0; }
  think(times) { for (let i = 0; i < times; i++) this.once(); this.done += times; }
  once() {
    const path = [], first = new Uint8Array(S); let node = this.root; for (;;) { if (!node.kids) { if (node.n < 3 && node !== this.root) break; node.open(this.R); } if (!node.kids.length) break; let best = null, top = -1; for (const k of node.kids) { const beta = Math.sqrt(300 / (3 * k.n + 300)), v = (1 - beta) * (k.n ? k.w / k.n : 0) + beta * k.rw / k.rn + .35 * Math.sqrt(Math.log(node.n + 1) / (k.n + 1)) * .5; if (v > top) { top = v; best = k; } } path.push([node, best]); if (!best.node) { best.node = new Node(best.h); best.h = null; node = best.node; break; } node = best.node; }
    const g = copy(node.g), s = rollout(g, this.R, first), won = s > KOMI ? 1 : 2; for (let i = path.length - 1; i >= 0; i--) { const [nd, k] = path[i], me = nd.g.turn; if (!first[k.p] || i) first[k.p] = me; nd.n++; k.n++; if (won === me) k.w++; for (const q of nd.kids) if (first[q.p] === me) { q.rn++; if (won === me) q.rw++; } } node.n++;
  }
  best() { const l = this.root.kids; if (!l.length) return {m: PASS, win: .5}; const k = l.reduce((a, b) => b.n > a.n ? b : a); return {m: mv(k.p), win: k.n ? k.w / k.n : .5}; }
}
export function judge(g, R = Math.random, times = 240) { // who owns what, with the dead stones taken off: {own: 81 values from -1 (white) to 1, black, white, dead}
  const own = new Float64Array(S); for (let i = 0; i < times; i++) { const h = copy(g); h.passes = 0; h.turn = i & 1 ? 1 : 2; rollout(h, R, null); area(h.b, own); } const b = g.b.slice(), dead = []; for (const p of ALL) { const o = own[p] / times; if (b[p] === 1 && o < -.4 || b[p] === 2 && o > .4) { dead.push(mv(p)); } } for (const m of dead) b[sq(m)] = 0;
  let black = 0, white = KOMI; const done = new Set(); for (const p of ALL) { if (b[p] === 1) black++; else if (b[p] === 2) white++; else if (!done.has(p)) { const l = [p]; let x = 0, n = 0; done.add(p); while (l.length) { const q = l.pop(); n++; for (const d of D) { const r = q + d; if (b[r] === 3) continue; if (b[r]) x |= b[r]; else if (!done.has(r)) { done.add(r); l.push(r); } } } if (x === 1) black += n; else if (x === 2) white += n; } }
  return {own: ALL.map(p => own[p] / times), black, white, dead};
}
export function settled(j) { return j.own.every(o => Math.abs(o) > .72); } // nothing left to fight about
export const SKILL = {wizard: [2600, 'Plays to win'], cleric: [900, 'Plays well'], paladin: [700, 'Plays a solid game'], ranger: [900, 'Plays well'], druid: [800, 'Plays like water'], rogue: [350, 'Plays tricks, not plans'], warrior: [160, 'Plays with enthusiasm']}, CHILD = [60, 'Has just learned the rules'];
