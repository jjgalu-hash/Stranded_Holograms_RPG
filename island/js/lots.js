// Where homes go: streets with lots an even distance apart, facing each other across a path. All in little cubes.
export const PITCH = 28; // from the middle of one home to the middle of the next: fourteen metres, two of them between the roofs
// line: the path in front, from and to. lots: [x, z, which way the door faces]. The main street already has its road
export const STREETS = [
  {side: 'west', line: [[-40, 11], [42, 11]], lots: [[1, 28, 2], [29, 28, 2], [-27, -6, 0], [-27, 40, 2]]},
  {side: 'west', line: [[-18, -52], [8, -52]], lots: [[-5, -35, 2]]},
  {side: 'west', line: null, lots: [[-56, 56, 2]]},
  {side: 'east', line: null, lots: [[162, 41, 2], [188, 41, 2], [216, 41, 2], [244, 41, 2]]},
  {side: 'east', line: [[152, -40], [256, -40]], lots: [[162, -23, 2], [190, -23, 2], [218, -23, 2], [246, -23, 2], [218, -58, 0], [246, -58, 0]]}, // the last two face the others across the path
  {side: 'east', line: [[196, 110], [244, 110]], lots: [[206, 128, 2], [234, 128, 2]]}, // on the land behind the fields
  {side: 'east', line: [[148, -14], [148, 78]], lots: [[132, 40, 1], [132, -4, 1], [132, 68, 1]]},
];
export const LOTS = STREETS.flatMap((s, i) => s.lots.map(([x, z, r]) => ({x, z, r, side: s.side, street: i})));
export function order(at, side) { // the lots to try, best first: closest to a place somebody asked for, or street by street
  return at ? [...LOTS].sort((a, b) => Math.hypot(a.x - at[0], a.z - at[1]) - Math.hypot(b.x - at[0], b.z - at[1])) : [...LOTS.filter(l => l.side === side), ...LOTS.filter(l => l.side !== side)];
}
// where somebody new to the street would like to live. heart: the middle of the homes of the first eight, taken: every home that stands
export function settle(heart, taken, core) { // core: one of the eight, who like to live close together. Everybody else looks for room further out
  const gap = (l, [x, z]) => Math.hypot(l.x - x, l.z - z), want = l => core ? gap(l, heart) : -Math.min(90, ...taken.map(t => gap(l, t))) - .35 * Math.min(200, gap(l, heart)); return [...LOTS].sort((a, b) => want(a) - want(b));
}
/* ---------- zoning: what may stand where. A road is [from, to, half its width], a box [x0, z0, x1, z1], all in metres ---------- */
export const PATH = 1.5; // half the width of a street
export const onRoads = (roads, [x0, z0, x1, z1], room = 0) => roads.some(([[a, b], [c, d], w]) => { const n = Math.ceil(Math.hypot(c - a, d - b) * 4) || 1, m = w + room - .01; for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, z = b + (d - b) * i / n; if (Math.hypot(Math.max(0, x0 - x, x - x1), Math.max(0, z0 - z, z - z1)) < m) return true; } return false; });
export function around([[a, b], [c, d], w], boxes) { // the parts of a road that no home stands on, for a home that stays where it is
  const n = Math.ceil(Math.hypot(c - a, d - b) * 4) || 1, at = i => [a + (c - a) * i / n, b + (d - b) * i / n], l = []; let from = null; for (let i = 0; i <= n + 1; i++) { const p = at(i), free = i <= n && !boxes.some(([x0, z0, x1, z1]) => Math.hypot(Math.max(0, x0 - p[0], p[0] - x1), Math.max(0, z0 - p[1], p[1] - z1)) < w - .01); if (free) from ??= i; else if (from !== null) { if (i - 1 - from > 8) l.push([at(from), at(i - 1), w]); from = null; } } return l;
}
export const lotAt = (x, z) => LOTS.find(l => l.x === x && l.z === z) || null;
export function turn(k, w, d, x, z) { const c = [1, 0, -1, 0][k & 3], s = [0, 1, 0, -1][k & 3], a = c * (x + w / 2) + s * (z + d / 2), b = -s * (x + w / 2) + c * (z + d / 2), [p, q] = k & 1 ? [d, w] : [w, d]; return [a - p / 2, b - q / 2]; } // where a piece ends up when the home around (0, 0) turns by k quarters
