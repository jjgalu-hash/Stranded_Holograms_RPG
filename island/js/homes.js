// Homes: what one is made of, and how its parts sit together. A home is ordinary pieces, so players can move, copy or remove them.
export const ROOFS = ['pointed', 'gable', 'flat'], WALL = 10, HALF = 11, SMALL = 6; // wall height with the floor, and half the width, in little cubes. Homes built before there were rooms are SMALL and stay as they are
const cubes = ([w, h, d], f) => { const n = Math.max(w, h, d), ox = (n - w) >> 1, oz = (n - d) >> 1, bits = new Uint8Array(n ** 3); let c = 0; for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (f(x, y, z)) { bits[x + ox + n * (y + n * (z + oz))] = 1; c++; } return {n, bits, cubes: c, kind: 'box', dims: [w, h, d], ...(c < w * h * d ? {cut: true} : {})}; };
const door = (x, y) => { const a = Math.abs(x - 10.5); return y > 0 && y < 9 && a < 3 && a * a + Math.max(0, y - 5.5) ** 2 < 9.4; }; // round-topped, 6 wide and 8 tall
const pane = v => v > 2 && v < 6 || v > 14 && v < 18, W = HALF * 2, BACK = 9, MID = 10; // BACK: the wall between the living room in front and the two bedrooms; MID: the wall between those
export const walls = () => cubes([W, WALL, W], (x, y, z) => {
  if (!y) return true; const glass = y > 3 && y < 7;
  if (z === W - 1) return !door(x, y) && !(glass && (x > 1 && x < 5 || x > 16 && x < 20)); if (!z) return !(glass && pane(x)); if (x === 0 || x === W - 1) return !(glass && pane(z));
  if (z === BACK) return y === 9 || !(x > 1 && x < 8 || x > 12 && x < 19); return z < BACK && x === MID; // each bedroom has a doorway as wide as the front door
});
export const roof = kind => kind === 'gable' ? cubes([24, 12, 24], (x, y) => Math.abs(x - 11.5) < 12 - y) : kind === 'flat' ? cubes([24, 2, 24], (x, y, z) => !y || x === 0 || z === 0 || x === 23 || z === 23) : {n: 24, kind: 'pyramid', dims: [24, 11, 24]};
// Furniture: ordinary pieces too. [name, material, shape, x, z, more], where x and z count from the back left corner of the home. bed: how many people it sleeps
const bed = (w, l) => cubes([w, 1, l], () => true), board = w => cubes([w, 2, 1], (x, y) => !y || x > 0 && x < w - 1);
const table = () => cubes([4, 2, 6], (x, y, z) => z < 2 ? !y && x > 0 && x < 3 : y || (x === 0 || x === 3) && (z === 2 || z === 5));
const sofa = () => cubes([3, 3, 7], (x, y) => !y || x === 2), shelf = () => cubes([5, 6, 2], (x, y, z) => !z || x === 0 || x === 4 || y === 0 || y === 3 || y === 5);
export const EXTRA = [['Home sign', 2, () => sign(), 0, 0, {sign: true}]]; // from the workshop, but not part of a ready-made home
export const FURNITURE = [
  ['Double bed', 1, () => bed(6, 7), 3, 1, {bed: 2}], ['Single bed', 1, () => bed(4, 7), 11, 1, {bed: 1}], ['Single bed', 1, () => bed(4, 7), 17, 1, {bed: 1}],
  ['Wide headboard', 2, () => board(6), 3, 1, {on: 1}], ['Headboard', 2, () => board(4), 11, 1, {on: 1}], ['Headboard', 2, () => board(4), 17, 1, {on: 1}],
  ['Table and stools', 2, table, 2, 15], ['Sofa', 3, sofa, 18, 12], ['Shelf', 2, shelf, 8, 10], ['Home lamp', 5, () => lamp(), 1, 1], ['Home lamp', 5, () => lamp(), 15, 1], ['Home lamp', 5, () => lamp(), 20, 20],
];
export function corner(h, x, z, w, d) { for (let i = 0; i < h.r; i++) [x, z, w, d] = [z, W - x - w, d, w]; return [h.x - HALF + x, h.z - HALF + z]; } // where a piece at (x, z) inside a home goes in the world, once turned with the home
export const heart = h => point(h, 0, h.half === HALF ? 4 : 0); // the open floor of the living room
// where people lie on a bed that stands at it: one place, or two side by side
export const places = (it, w, d, n) => n < 2 ? [[it.x + w / 2, it.z + d / 2]] : [-1, 1].map(s => it.r & 1 ? [it.x + w / 2, it.z + d / 2 + s * 1.5] : [it.x + w / 2 + s * 1.5, it.z + d / 2]);
export const base = (n = 1) => cubes([W, n, W], () => true);
export const step = () => cubes([6, 1, 3], () => true);
export const lamp = () => cubes([1, 4, 1], () => true);
// A home is {x, y, z, r, half}: its middle, the height of its floor cell, and which way the door faces. side: cells to the side of the door, out: cells out from the wall
export const cellAt = (h, side, out) => [[h.x + side, h.z + h.half + out], [h.x + h.half + out, h.z - 1 - side], [h.x - 1 - side, h.z - 1 - h.half - out], [h.x - 1 - h.half - out, h.z + side]][h.r];
export const point = (h, side, out) => { const a = h.r * Math.PI / 2, s = Math.round(Math.sin(a)), c = Math.round(Math.cos(a)); return [h.x + s * out + c * side, h.z + c * out - s * side]; }; // from the middle
export const local = (h, x, z) => { const a = h.r * Math.PI / 2, s = Math.round(Math.sin(a)), c = Math.round(Math.cos(a)); return [(x - h.x) * c - (z - h.z) * s, (x - h.x) * s + (z - h.z) * c]; }; // [side, out]
export const inside = (h, x, z, room = h.half) => Math.abs(x - h.x) < Math.min(room, h.hw ?? room) && Math.abs(z - h.z) < Math.min(room, h.hd ?? room);
export const sign = () => cubes([6, 6, 1], (x, y) => y > 1 && (y < 5 || x > 0 && x < 5) || x === 2 || x === 3); // the Home sign: it makes a home of a building somebody made themselves
