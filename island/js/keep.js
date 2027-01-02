// A whole island in one file: the saved game and the pictures of the people the player made.
// Whatever comes back in is treated as written by a stranger: only known fields get through, each checked, and the size of everything is capped.
// What is finer than that (families, jobs, quests, minds …) is cleaned again when the island starts, like every save.
import {plain} from './minds.js';
import {okId, FW, FH, STEPS} from './walks.js';
import {cart, id as STORY, FIRST, LIST} from './story.js';

const FORMAT = cart ? 'bigbangbuilder-story' : 'bigbangbuilder-island', BIG = 9.5e7, KIND = ['cube', 'box', 'pyramid', 'sphere', 'ovoid', 'donut', 'tree'], NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’-]{0,19}$/u;
const FIELDS = ['town', 'minds', 'homes', 'vacant', 'cast', 'kin', 'looks', 'echo', 'story', 'chat', 'errand', 'mayor', 'finds', 'hero', 'quests', 'keys', 'ship', 'saga', 'bots', 'roles', 'romance', 'works', 'peddler', 'balls', 'art', 'yours', 'fun', 'feats', 'stats', 'pieces', 'square', 'holo', 'rest', 'intro', 'repair', 'namesok', 'splash', 'zones'];
const bad = m => { throw Object.assign(new Error(m), {told: true}); }, own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, whole = (v, a, b) => Number.isInteger(v) && v >= a && v <= b, count = v => { let c = 0; for (; v; v &= v - 1) c++; return c; };
function scrub(v, left, deep = 0) { // plain data only: no odd keys, nothing endless
  if (--left.n < 0 || deep > 14) bad('That island file is too tangled to read.');
  if (typeof v === 'string') return v.slice(0, 4000); if (typeof v === 'number') return Number.isFinite(v) ? v : 0; if (typeof v === 'boolean' || v === null) return v;
  if (Array.isArray(v)) return v.slice(0, 3000).map(x => scrub(x, left, deep + 1));
  const o = {}; for (const k of Object.keys(v).slice(0, 40000) /* how everybody feels about everybody is a long list */) if (k.length <= 80 && !(k in {}) && k !== 'prototype') o[k] = scrub(v[k], left, deep + 1); return o;
}
function shape(s) { // one Library shape, or null. Also says how many little cubes it has
  const id = own(s, 'id'), n = own(s, 'n'), kind = own(s, 'kind') ?? 'cube', dims = own(s, 'dims'), bits = own(s, 'bits'); if (!whole(id, 1, 1e9) || !whole(n, 1, 40) || !KIND.includes(kind) || !whole(s.mat, 0, 5)) return null;
  if (dims !== undefined && !(Array.isArray(dims) && dims.length === 3 && dims.every(d => whole(d, 1, 40))) || kind !== 'cube' && !dims) return null;
  if (typeof bits !== 'string' || bits.length > 12000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(bits)) return null; let b; try { b = atob(bits); } catch (e) { return null; } if (kind !== 'tree' && b.length !== Math.ceil(n ** 3 / 8)) return null;
  let cubes = 0; if (kind === 'tree') cubes = dims[1] * 9; else { for (let i = 0; i < b.length; i++) cubes += count(b.charCodeAt(i)); if (!cubes) return null; if (dims) cubes = Math.max(cubes, ['cube', 'box'].includes(kind) ? 0 : dims[0] * dims[1] * dims[2]); }
  const o = {id, name: plain(own(s, 'name'), 40) || 'Shape', n, mat: s.mat, bits, cubes: whole(own(s, 'cubes'), 1, 64000) ? s.cubes : cubes}; if (own(s, 'kind')) o.kind = kind; if (dims) o.dims = [...dims]; for (const k of ['cut', 'part', 'gone', 'sign']) if (own(s, k) === true) o[k] = true; if (whole(own(s, 'bed'), 1, 2)) o.bed = s.bed; // beds stay beds in a loaded island
  if (kind === 'tree') { o.style = whole(own(s, 'style'), 0, 3) ? s.style : 0; o.seed = Number.isFinite(own(s, 'seed')) ? s.seed : 1; } return {o, cubes};
}
function size(src) { // how big a picture really is, read from its first bytes, so nobody hides a giant in a small file
  const png = src.startsWith('data:image/png'), d = atob(src.slice(src.indexOf(',') + 1, src.indexOf(',') + 65)), at = i => d.charCodeAt(i);
  if (png) return d.slice(1, 4) === 'PNG' ? [at(16) * 2 ** 24 + at(17) * 65536 + at(18) * 256 + at(19), at(20) * 2 ** 24 + at(21) * 65536 + at(22) * 256 + at(23)] : null; if (d.slice(0, 4) !== 'RIFF' || d.slice(8, 12) !== 'WEBP') return null; const k = d.slice(12, 16);
  if (k === 'VP8X') return [1 + at(24) + at(25) * 256 + at(26) * 65536, 1 + at(27) + at(28) * 256 + at(29) * 65536]; if (k === 'VP8 ') return [(at(26) + at(27) * 256) & 16383, (at(28) + at(29) * 256) & 16383];
  if (k === 'VP8L') return [1 + (at(21) + (at(22) & 63) * 256), 1 + ((at(22) >> 6) + at(23) * 4 + (at(24) & 15) * 1024)]; return null;
}
function walk(w) { // three rows of twelve steps
  const s = own(w, 's'); if (!Array.isArray(s) || s.length !== 3) return null; for (const p of s) { if (typeof p !== 'string' || p.length > 5e6 || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/]{64,}={0,2}$/.test(p)) return null; let z; try { z = size(p); } catch (e) { return null; } if (!z || z[0] !== FW * STEPS || z[1] !== FH) return null; } return {same: own(w, 'same') === true, s: [...s]};
}
function picture(a, mine) { // the five views of one person
  const s = own(a, 's'); if (own(a, 'v') !== 1 || !Array.isArray(s) || s.length !== 5) return null;
  for (const p of s) { if (typeof p !== 'string' || p.length > 6e5 || !/^data:image\/(webp|png);base64,[A-Za-z0-9+/]{64,}={0,2}$/.test(p)) return null; let z; try { z = size(p); } catch (e) { return null; } if (!z || z[0] !== 240 || z[1] !== 416) return null; }
  const w = walk(own(a, 'walk')); return {v: 1, left: own(a, 'left') === true, s: [...s], ...(w ? {walk: w} : mine && okId(own(a, 'w')) ? {w: a.w} : {})}; // the name of a walk only means something in the browser that keeps it
}
export const toFile = (game, art, waiting) => JSON.stringify({format: FORMAT, version: 1, ...(cart ? {cartridge: STORY} : {}), saved: new Date().toISOString(), game, art, ...(waiting?.length ? {waiting} : {})}); // waiting: the people who aren't on the island yet
export function fromFile(text, mine = false) { // {game, art, made, things}, or an error with words for the player
  if (text.length > BIG) bad('That file is too big to be an island.'); let f; try { f = JSON.parse(text); } catch (e) { bad('That file isn’t an island file.'); }
  { const kind = own(f, 'format'), of = kind === 'bigbangbuilder-story' ? own(f, 'cartridge') : kind === 'bigbangbuilder-island' ? FIRST : STORY; if (of !== STORY) { const s = LIST.find(s => s.id === of); bad(s ? `That file belongs to the story “${s.name}”. Open that story first, then load it there.` : 'That file belongs to a story this game doesn’t have.'); } } // a file from before there were stories is an island
  const g = own(f, 'game'); if (own(f, 'format') !== FORMAT || own(g, 'v') !== 1 || !Array.isArray(own(g, 'shapes')) || !Array.isArray(own(g, 'items'))) bad('That isn’t an island file from this game.');
  const left = {n: 250000}, game = {v: 1, draft: null, goal: whole(own(g, 'goal'), 0, 99) ? g.goal : 0}; for (const k of ['all', 'through']) game[k] = own(g, k) === true; game.selfbuild = own(g, 'selfbuild') !== false; if (typeof own(g, 'me') === 'string') game.me = plain(g.me, 20);
  for (const k of FIELDS) if (own(g, k) !== undefined) game[k] = scrub(g[k], left); if (own(g, 'land') === 2 || own(g, 'land') === 3) game.land = g.land; // which shape of the islands it was built on
  const cubes = new Map(), ids = new Set(); game.shapes = []; for (const s of g.shapes.slice(0, 3000)) { const c = shape(s); if (!c || ids.has(c.o.id)) continue; ids.add(c.o.id); cubes.set(c.o.id, c.cubes); game.shapes.push(c.o); }
  let sum = 0; game.items = []; for (const i of g.items.slice(0, 8000)) { const id = own(i, 'id'), sh = own(i, 'shape'); if (!whole(id, 1, 1e9) || ids.has(id) || !cubes.has(sh) || !whole(own(i, 'x'), -500, 500) || !whole(own(i, 'z'), -500, 500) || !whole(own(i, 'y'), -14, 200) || !whole(own(i, 'r'), 0, 3)) continue; if ((sum += cubes.get(sh)) > 3e6) bad('There is too much on that island for this game to hold.'); ids.add(id); game.items.push({id, shape: sh, x: i.x, y: i.y, z: i.z, r: i.r}); }
  let next = 1; for (const id of ids) next = Math.max(next, id + 1); game.next = Math.max(next, whole(own(g, 'next'), 1, 1e9) ? g.next : 1);
  if (!mine && game.minds) for (const n of Object.keys(game.minds)) { const m = game.minds[n]; if (m && typeof m === 'object' && m.level === 2) { m.level = 1; delete m.owe; } } // a file can't put anyone on the strongest model
  const art = {}, a = own(f, 'art'); if (a && typeof a === 'object') for (const n of Object.keys(a).slice(0, 160)) { if (!NAME.test(n) || n in {}) continue; const p = picture(a[n], mine); if (p) art[n] = p; }
  const waiting = [], w = own(f, 'waiting'); if (Array.isArray(w)) for (const o of w.slice(0, 80)) { const name = own(o, 'name'), p = typeof name === 'string' && NAME.test(name) && !(name in {}) ? picture(own(o, 'art')) : null; if (p) waiting.push({name, sex: ['w', 'm'].includes(own(o, 'sex')) ? o.sex : null, of: Array.isArray(own(o, 'of')) ? o.of.slice(0, 2).map(n => plain(n, 20)) : [], about: plain(own(o, 'about'), 400), art: p}); }
  return {game, art, waiting, made: Array.isArray(game.cast) ? game.cast.length : 0, things: game.items.length};
}
