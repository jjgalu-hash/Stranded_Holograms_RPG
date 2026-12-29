// A place away from the islands made of floor tiles: where one can go, and the way there. The cave uses it now, and other places can.
export const S = 2, FLOOR = 2, OUT = [0, -600]; // the size of a tile in metres, the height of the floor, and where the first tile is
const key = (i, k) => i * 4096 + k;
export const tileAt = (x, z) => [Math.round((x - OUT[0]) / S), Math.round((z - OUT[1]) / S)], spotOf = (i, k) => [OUT[0] + i * S, OUT[1] + k * S];
export class Tiles {
  constructor() { this.map = new Map(); this.posts = []; } // posts: round things that stand in the way, [x, z, r]
  put(i, k, what = 'floor') { this.map.set(key(i, k), what); }
  at(i, k) { return this.map.get(key(i, k)); }
  fill(i0, k0, i1, k1, what) { for (let i = Math.min(i0, i1); i <= Math.max(i0, i1); i++) for (let k = Math.min(k0, k1); k <= Math.max(k0, k1); k++) if (!this.at(i, k)) this.put(i, k, what); }
  *all() { for (const [id, what] of this.map) { const k = ((id % 4096) + 4096 + 2048) % 4096 - 2048; yield [(id - k) / 4096, k, what]; } }
  open(i, k) { const t = this.at(i, k); return !!t && t !== 'gate'; }
  around() { return this.posts; } // the ones that could matter at (x, z)
  shut(x, z, r = .62) { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r], [r * .7, r * .7], [-r * .7, r * .7], [r * .7, -r * .7], [-r * .7, -r * .7]]) if (!this.open(...tileAt(x + a, z + b))) return true; return this.around(x, z).some(([a, b, q]) => Math.hypot(a - x, b - z) < q + r - .1); }
  clear(ax, az, bx, bz) { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .4); for (let i = 1; i <= n; i++) if (this.shut(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; }
  way(ax, az, bx, bz) { // the points to go through, or null when there's no way
    const tight = p => { const [u, v] = spotOf(...p); return this.around(u, v).some(([x, z, r]) => Math.hypot(x - u, z - v) < r + .5); }, s = tileAt(ax, az), e = tileAt(bx, bz), from = new Map([[key(...s), null]]), line = [s]; if (this.clear(ax, az, bx, bz)) return [[bx, bz]]; let hit = null;
    for (let n = 0; n < line.length && !hit; n++) { const [i, k] = line[n]; if (i === e[0] && k === e[1]) { hit = [i, k]; break; } for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = [i + a, k + b]; if (from.has(key(...p)) || !this.open(...p) || a && b && !(this.open(i + a, k) && this.open(i, k + b)) || !(p[0] === e[0] && p[1] === e[1]) && tight(p)) continue; from.set(key(...p), [i, k]); line.push(p); } }
    if (!hit) return null; const l = []; for (let p = hit; p; p = from.get(key(...p))) l.unshift(spotOf(...p)); if (l.length > 1 && tight(hit)) l.pop(); if (!this.shut(bx, bz)) l.push([bx, bz]); const out = []; let at = [ax, az], i = 0; while (i < l.length) { let j = l.length - 1; while (j > i && !this.clear(...at, ...l[j])) j--; out.push(l[j]); at = l[j]; i = j + 1; } return out; // cut the corners that can be cut
  }
}
