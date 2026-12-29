// Tasks: what a recruited person may do. Claude only ever suggests a plan. It is cut down here to a fixed list of steps
// with limits on size, distance and number, and the game's own code does the walking and building.
import {plain} from './minds.js';
import {ROOFS} from './homes.js';
export const LIMIT = {pieces: 24, homes: 8, shapes: 6, items: 900, reach: 340};
const MADE = ['cube', 'box', 'arch', 'pyramid', 'sphere', 'ovoid', 'donut', 'tree'], START = {cube: [4, 4, 4], box: [8, 3, 4], arch: [10, 10, 3], pyramid: [10, 6, 10], sphere: [8, 8, 8], ovoid: [6, 10, 6], donut: [12, 3, 12], tree: [10, 14, 10]}, TREES = ['leafy', 'pine', 'palm', 'blossom'];
const own = (o, k) => o && typeof o === 'object' && !Array.isArray(o) && Object.hasOwn(o, k) ? o[k] : undefined;
const int = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : or;
const spot = (v, r) => Array.isArray(v) && Number.isFinite(v[0]) && Number.isFinite(v[1]) ? [int(v[0], -r, r), int(v[1], -r, r)] : null;

export const kinds = can => MADE.filter(k => k === 'cube' || can.shape && (k !== 'arch' || can.carve));
function spec(o, can, mats) { // a new shape, inside the same limits as the Builder and what this player has unlocked
  const kind = own(o, 'kind'); if (!kinds(can).includes(kind)) return null;
  const s = Array.isArray(own(o, 'size')) ? o.size : [], f = START[kind], big = can.top; let d = f.map((v, i) => int(s[i], 1, big, Math.min(v, big)));
  if (kind === 'cube' || kind === 'sphere') d = [d[0], d[0], d[0]];
  if (kind === 'tree') { const w = int(s[0], 4, 18, f[0]); d = [w, int(s[1], 6, 24, f[1]), w]; }
  if (kind === 'arch') d = [Math.max(3, d[0]), Math.max(2, d[1]), d[2]];
  if (kind === 'donut') { const flat = d[1] <= d[2], a = Math.max(4, d[0]), t = Math.min(flat ? d[1] : d[2], (a - 1) >> 1); d = flat ? [a, t, a] : [a, a, t]; }
  const mat = mats.findIndex(m => m.toLowerCase() === plain(own(o, 'material'), 20).toLowerCase()), hole = Array.isArray(own(o, 'opening')) ? o.opening : [];
  return {kind, dims: d, mat: kind === 'tree' ? 0 : Math.max(0, mat), name: plain(own(o, 'name'), 40),
    ...(kind === 'tree' ? {style: Math.max(0, TREES.indexOf(own(o, 'style'))), seed: int(own(o, 'seed'), 1, 999999, 1)} : {}),
    ...(kind === 'arch' ? {hole: [int(hole[0], 1, d[0] - 2, Math.max(1, d[0] - 4)), int(hole[1], 1, d[1] - 1, Math.max(1, d[1] - 2))]} : {})};
}
// can: {top, carve, shape, ids: Set of Library ids, mats: names}. Returns {joins, steps, done, cut: something was left out} or null when there is no usable plan
export function cleanPlan(text, can) {
  const parts = String(text).split(/@@(DO|SELF)/), i = parts.indexOf('DO'); if (i < 0) return null; let o;
  try { const s = parts[i + 1]; o = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); } catch (e) { return null; }
  const steps = [], fresh = new Set(), raw = Array.isArray(own(o, 'steps')) ? o.steps : []; let pieces = 0, homes = 0, cut = raw.length > 60;
  for (const r of raw.slice(0, 60)) {
    const act = own(r, 'do'), at = spot(own(r, 'at'), LIMIT.reach);
    const who = own(r, 'for') === 'newcomer' || can.names?.includes(own(r, 'for')) ? r.for : null, visit = can.names?.includes(own(r, 'home')) ? r.home : null, mat = v => { const i = can.mats.findIndex(m => m.toLowerCase() === plain(v, 20).toLowerCase()); return i < 0 ? null : i; };
    if (act === 'go' && visit) steps.push({act: 'visit', who: visit});
    else if (act === 'home' && who && can.shape && can.carve) { if (homes >= LIMIT.homes || who !== 'newcomer' && steps.some(s => s.act === 'home' && s.who === who)) { cut = true; continue; } homes++; steps.push({act, who, at, walls: mat(own(r, 'walls')), roof: mat(own(r, 'roof')), top: ROOFS.includes(own(r, 'roof_shape')) ? r.roof_shape : null}); }
    else if (act === 'enlarge' && visit && can.shape && can.carve) { if (homes >= LIMIT.homes || steps.some(s => s.whose === visit)) { cut = true; continue; } homes++; steps.push({act: 'home', whose: visit, at: null, walls: null, roof: null, top: null}); }
    else if (act === 'go' && at) steps.push({act, at});
    else if (act === 'follow' || act === 'stop') steps.push({act});
    else if (act === 'build' && at) {
      const what = own(r, 'shape'), old = can.ids.has(what) ? {id: what} : null, s = old || spec(what, can, can.mats); if (!s) { cut = true; continue; }
      if (!old) { const k = JSON.stringify({...s, name: ''}); if (!fresh.has(k) && fresh.size >= LIMIT.shapes) { cut = true; continue; } fresh.add(k); }
      const n = int(own(r, 'count'), 1, LIMIT.pieces, 1), gap = spot(own(r, 'gap'), 40) || [0, 0], turn = int(own(r, 'turn'), 0, 3, 0), stack = own(r, 'stack') === true;
      for (let k = 0; k < n; k++) { if (pieces >= LIMIT.pieces) { cut = true; break; } pieces++; steps.push({act, shape: s, at: [int(at[0] + gap[0] * k, -LIMIT.reach, LIMIT.reach), int(at[1] + gap[1] * k, -LIMIT.reach, LIMIT.reach)], turn, stack}); }
    } else cut = true;
  }
  return {joins: own(o, 'joins'), come: own(o, 'come') === true, party: own(o, 'party') === true, steps, pieces: pieces + homes, done: plain(own(o, 'done'), 200), cut};
}
// a spec as the Library stores it
export function cast(s, fill, pack) {
  const {name, hole, kind, dims, ...rest} = s; if (kind === 'tree') return {n: 1, bits: pack(new Uint8Array([1])), cubes: 1, kind, dims, ...rest};
  const {n, bits} = fill(kind === 'cube' || kind === 'arch' ? 'box' : kind, dims);
  if (hole) { const [w, h, d] = dims, [a, b] = hole, r = a / 2, spring = Math.max(0, b - r), ox = (n - w) >> 1; // round at the top, like a real arch
    for (let y = 0; y < b; y++) for (let x = 0; x < w; x++) { const dx = x + .5 - w / 2, dy = Math.max(0, y + .5 - spring); if (Math.abs(dx) < r && dx * dx + dy * dy < r * r + .3) for (let z = 0; z < n; z++) bits[x + ox + n * (y + n * z)] = 0; } }
  return {n, bits: pack(bits), cubes: bits.reduce((t, v) => t + v, 0), ...rest, ...(kind === 'cube' ? {} : {kind: kind === 'arch' ? 'box' : kind, dims}), ...(hole ? {cut: true} : {})};
}
export function rules(name, me, can, map, asking) { // the part of the prompt about working for the player
  if (asking) return `- ${me} is asking ${name} to join and help out around the island. Answer in character. Usually say yes, in your own way. Say no only if your self-model gives you a real reason, and then hint at what would change your mind.
- After the spoken words, add a line with @@DO and {"joins": true} or {"joins": false}.`;
  return `- ${name} has joined ${me} and can do jobs on the island. When ${me} asks for something to be built, planted or placed, or to go somewhere, follow or stop, add a line after the spoken words with @@DO and one JSON object: {"steps": [...], "done": "one short line ${name} says when finished"}. Leave the @@DO line out when it is just conversation. Say what you're about to do, not that it's already done.
- The only steps are:
  {"do":"build","shape":<a Library id from below, or a new shape>,"at":[x,z],"turn":0 to 3,"count":n,"gap":[dx,dz],"stack":true or false}
  {"do":"go","at":[x,z]}   {"do":"follow"}   {"do":"stop"}   {"do":"go","home":<name>} goes inside that person's home${can.shape && can.carve ? `
  {"do":"home","for":<name of a person, or "newcomer">,"walls":<material>,"roof":<material>,"roof_shape":one of ${JSON.stringify(ROOFS)}} builds a whole home with a living room, two bedrooms, furniture and beds for four. The game finds a good spot; add "at":[x,z] only if ${me} asked for a place. Each person can have one home, ${me} included. A home for a "newcomer" stands empty until a grown child or a new couple of the island needs one. Nobody arrives from elsewhere: new people are only born here. A village is a home for everyone who has none, up to ${LIMIT.homes}, in varied materials, and maybe a few trees after the homes.
  {"do":"enlarge","home":<name>} swaps that person's old one-room home for one with rooms and beds. Only when ${me} asks for it.` : `
  Homes, arches and trees aren't unlocked yet. ${me} unlocks them by following the goals, or all at once under Options.`}
- A new shape is {"kind":one of ${JSON.stringify(kinds(can))},"size":[width,height,depth],"material":one of ${JSON.stringify(can.mats)},"name":"short name"}. Sizes go from 1 to ${can.top}. Trees take "style" (${TREES.join(', ')}), are 6 to 24 tall and 4 to 18 wide. An arch also takes "opening":[width,height]; people need at least 6 wide and 8 tall to roll through.
- One unit is one little cube, half a meter. People are about 6 units tall. "at" is the middle of the piece, and the game sets its height on the ground. "count" and "gap" repeat a piece in a line. With "stack" true a piece goes on top of whatever is there; otherwise it is moved to the nearest free spot. "turn" is in quarter turns; width runs along x when turn is 0.
- Leave room between pieces, and don't build right on top of ${me}. At most ${LIMIT.pieces} pieces and ${LIMIT.shapes} new shapes in one job. Prefer Library shapes when they fit.
- You can't remove, move or recolor things that are already there, or do anything else. If asked, or if a shape isn't in the list yet because ${me} hasn't unlocked it, say so in character.

The map, as [x,z]:
${JSON.stringify(map)}`;
}
