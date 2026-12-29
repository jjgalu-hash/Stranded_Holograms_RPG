// Where homes go: streets with lots an even distance apart, facing each other across a path. All in little cubes.
export const PITCH = 28; // from the middle of one home to the middle of the next: fourteen metres, two of them between the roofs
// line: the path in front, from and to. lots: [x, z, which way the door faces]. The main street already has its road
export const STREETS = [
  {side: 'west', line: [[-40, 11], [42, 11]], lots: [[1, 28, 2], [29, 28, 2], [-27, -6, 0], [-27, 40, 2]]},
  {side: 'west', line: [[-18, -52], [8, -52]], lots: [[-5, -35, 2]]},
  {side: 'east', line: null, lots: [[160, 41, 2], [188, 41, 2], [216, 41, 2], [244, 41, 2]]},
  {side: 'east', line: [[152, -40], [256, -40]], lots: [[162, -23, 2], [190, -23, 2], [218, -23, 2], [246, -23, 2]]},
  {side: 'east', line: [[149, -14], [149, 78]], lots: [[132, 40, 1], [132, -4, 1], [132, 68, 1]]},
];
export const LOTS = STREETS.flatMap((s, i) => s.lots.map(([x, z, r]) => ({x, z, r, side: s.side, street: i})));
export function order(at, side) { // the lots to try, best first: closest to a place somebody asked for, or street by street
  return at ? [...LOTS].sort((a, b) => Math.hypot(a.x - at[0], a.z - at[1]) - Math.hypot(b.x - at[0], b.z - at[1])) : [...LOTS.filter(l => l.side === side), ...LOTS.filter(l => l.side !== side)];
}
export const lotAt = (x, z) => LOTS.find(l => l.x === x && l.z === z) || null;
export function turn(k, w, d, x, z) { const c = [1, 0, -1, 0][k & 3], s = [0, 1, 0, -1][k & 3], a = c * (x + w / 2) + s * (z + d / 2), b = -s * (x + w / 2) + c * (z + d / 2), [p, q] = k & 1 ? [d, w] : [w, d]; return [a - p / 2, b - q / 2]; } // where a piece ends up when the home around (0, 0) turns by k quarters
