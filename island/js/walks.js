// Walks for characters the player added: three short videos on green (front, back, side) become twelve steps each.
// The files can come from anybody, so sizes, lengths and counts are capped, and only finished pictures drawn here are kept.
// They live in a store of their own (IndexedDB) in this browser: a few dozen people would never fit next to the saved island.
import {find} from './parts.js';
export const FW = 150, FH = 260, STEPS = 12, CLIPS = ['front', 'side', 'back']; // one step, and the rows of the finished sheet
const K = FH / 416, TALL = 366 * K, FOOT = 400 * K, ID = /^[a-z0-9]{8,24}$/, PIC = /^data:image\/(webp|png);base64,[A-Za-z0-9+/]{64,}={0,2}$/, told = m => Object.assign(new Error(m), {told: true});
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', {willReadFrequently: true})]; };
export const okId = w => typeof w === 'string' && ID.test(w);

/* ---------- from a video to twelve steps ---------- */
function key(x, w, h) { // green out, specks out. Returns where the figure is, or null when there is none on green
  const d = x.getImageData(0, 0, w, h), p = d.data, e = [[], [], []]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i += j < 4 || i < 4 || i >= w - 4 ? 1 : w - 4 - i) for (let q = 0; q < 3; q++) e[q].push(p[(j * w + i) * 4 + q]);
  const [r, g, b] = e.map(l => l.sort((a, b) => a - b)[l.length >> 1]), spare = g - Math.max(r, b); if (spare < 50) return null;
  for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 2]), over = p[i + 1] - m; p[i + 3] = 255 * (1 - Math.min(1, Math.max(0, (over / spare - .12) / .6))); p[i + 1] = Math.min(p[i + 1], m + 8); }
  const lab = new Int32Array(w * h), size = [0], todo = new Int32Array(w * h); let n = 0; for (let s = 0; s < w * h; s++) if (!lab[s] && p[s * 4 + 3] > 60) { let t = 0, a = 0; todo[t++] = s; lab[s] = ++n; while (t) { const q = todo[--t], X = q % w; a++; for (const o of [X ? q - 1 : -1, X < w - 1 ? q + 1 : -1, q - w, q + w]) if (o >= 0 && o < w * h && !lab[o] && p[o * 4 + 3] > 60) { lab[o] = n; todo[t++] = o; } } size.push(a); }
  const big = size.reduce((a, b) => Math.max(a, b), 0) * .03; let top = h, low = 0; for (let s = 0; s < w * h; s++) { if (size[lab[s]] < big && (lab[s] || ![s - 1, s + 1, s - w, s + w].some(o => size[lab[o]] >= big))) p[s * 4 + 3] = 0; if (p[s * 4 + 3] > 90) { const y = s / w | 0; if (y < top) top = y; low = y + 1; } }
  if (low - top < h * .2) return null; let sum = 0, mid = 0; for (let y = Math.round(top + (low - top) * .2); y < top + (low - top) * .5; y++) for (let i = 0; i < w; i++) { const a = p[(y * w + i) * 4 + 3]; sum += a; mid += a * (i + .5); }
  x.putImageData(d, 0, 0); return sum ? {top, low, mid: mid / sum} : null;
}
const straight = l => { const n = l.length, mx = (n - 1) / 2, my = l.reduce((a, b) => a + b, 0) / n; let a = 0, b = 0; l.forEach((v, i) => { a += (i - mx) * (v - my); b += (i - mx) ** 2; }); return i => my + (b ? a / b : 0) * (i - mx); };
async function film(file, loop) { // twelve canvases of FW × FH. loop: {from, frames}, counted from 1 at 24 a second, or null to look for it
  if (file.size > 40e6) throw told('a walk video is over 40 MB'); const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const until = e => new Promise((ok, no) => { const end = f => { clearTimeout(t); v.removeEventListener(e, yes); v.removeEventListener('error', bad); f(); }, yes = () => end(ok), bad = () => end(() => no(told('a walk video could not be opened'))), late = () => document.hidden ? document.addEventListener('visibilitychange', () => { t = setTimeout(late, 15000); }, {once: true}) : bad(); let t = setTimeout(late, 15000); v.addEventListener(e, yes); v.addEventListener('error', bad); }), url = URL.createObjectURL(file);
  try {
    const open = until('loadeddata'); v.src = url; await open; const W = v.videoWidth, H = v.videoHeight; if (!(v.duration > .4 && v.duration < 30) || !(W >= 120 && H >= 200 && W <= 4096 && H <= 4096)) throw told('a walk video is too long, or has an odd size');
    const n = Math.max(1, Math.min(145, Math.round(v.duration * 24))), s = Math.min(1, 832 / H, 832 / W), w = Math.round(W * s), h = Math.round(H * s), see = async i => { const at = Math.min(v.duration - .001, (i + .5) / 24); if (Math.abs(v.currentTime - at) > 1e-4) { const there = until('seeked'); v.currentTime = at; await there; } };
    if (!loop || !Number.isInteger(loop.from) || !Number.isInteger(loop.frames) || loop.from < 1 || loop.frames < STEPS || loop.from - 1 + loop.frames > n) { // the stretch that repeats best
      const tiny = [], [, y] = canvas(50, 86); for (let i = 0; i < n; i++) { await see(i); y.drawImage(v, 0, 0, 50, 86); tiny.push(y.getImageData(0, 0, 50, 86).data); } let best = null;
      for (let L = 20; L <= Math.min(48, n - 1); L++) for (let a = 0; a + L < n; a++) { let d = 0; for (const o of [0, 1]) if (a + L + o < n) { const p = tiny[a + o], q = tiny[a + L + o]; let t = 0; for (let i = 0; i < p.length; i += 4) t += Math.abs(p[i] - q[i]) + Math.abs(p[i + 1] - q[i + 1]) + Math.abs(p[i + 2] - q[i + 2]); d = Math.max(d, t); } if (!best || d < best[0]) best = [d, a, L]; } if (!best) throw told('a walk video is too short'); loop = {from: best[1] + 1, frames: best[2]};
    }
    const cut = []; for (let k = 0; k < STEPS; k++) { await see(loop.from - 1 + Math.round(k * loop.frames / STEPS)); const [c, x] = canvas(w, h); x.drawImage(v, 0, 0, w, h); const at = key(x, w, h); if (!at) throw told('a walk video needs one figure on flat green'); cut.push([c, at]); await new Promise(r => setTimeout(r)); }
    const tall = straight(cut.map(([, a]) => a.low - a.top)), mid = straight(cut.map(([, a]) => a.mid)); // the walk across and towards the camera, without the bob and sway
    return cut.map(([c, a], i) => { const [t, x] = canvas(FW, FH); let q = TALL / tall(i), src = c, k = 1; x.imageSmoothingQuality = 'high'; while (q < .5) { const [z, y] = canvas(Math.max(1, src.width >> 1), Math.max(1, src.height >> 1)); y.imageSmoothingQuality = 'high'; y.drawImage(src, 0, 0, z.width, z.height); src = z; q *= 2; k /= 2; } x.drawImage(src, FW / 2 - mid(i) * k * q, FOOT - a.low * k * q, src.width * q, src.height * q); return t; });
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
function alike(steps, still) { // does the side walk look the same way as the side picture?
  const w = 30, h = 26, blur = (l, flip) => { const [, x] = canvas(w, h); if (flip) { x.translate(w, 0); x.scale(-1, 1); } x.globalAlpha = 1 / l.length; for (const c of l) x.drawImage(c, 0, 0, c.width, c.height / 2, 0, 0, w, h); return x.getImageData(0, 0, w, h).data; }, one = (c, flip) => { const d = blur([c], flip), o = new Float32Array(w * h * 4); for (let i = 0; i < o.length; i++) o[i] = i % 4 < 3 ? d[i] * d[i - i % 4 + 3] / 255 : d[i]; return o; };
  const sum = (a, b) => { let t = 0; for (let i = 0; i < a.length; i++) t += Math.abs(a[i] - b[i]); return t; }, A = one(still), B = one(still, true); let d = 0; for (const c of steps) { const s = one(c); d += sum(s, A) - sum(s, B); } return d <= 0;
}
export async function shoot(files, loops, tiles, say = () => { }) { // files: {front, side, back}. Whatever is missing stays out, but front and side are needed
  if (!files.front || !files.side) throw told('a walk needs at least walk-front and walk-side'); const rows = {}; for (const v of CLIPS) if (files[v]) { say(v); rows[v] = await film(files[v], loops?.[v]); }
  return {same: alike(rows.side, tiles[2]), s: CLIPS.map(v => { const [c, x] = canvas(FW * STEPS, FH); (rows[v] || Array(STEPS).fill(tiles[4])).forEach((t, i) => x.drawImage(t, 0, 0, t.width, t.height, i * FW, 0, FW, FH)); return c.toDataURL('image/webp', .86); })};
}

/* ---------- gestures: one short movement, 24 pictures each ---------- */
export const MOVES = {wave: 'Wave', cheer: 'Cheer', strike: 'Sword strike', yell: 'Yell', cry: 'Cry', sleep: 'Sleep', slam: 'Slam'}, AW = 6, AH = 4, SHOTS = AW * AH; // a picture sheet of six by four, one below the other for the front, the side and the back
const GID = /^[a-z0-9]{2,20}$/, MANY = 12, label = t => String(t || '').replace(/[^\p{L}\p{N} '’-]/gu, '').trim().slice(0, 24), zoomed = z => typeof z === 'number' && z >= .3 && z <= 1 ? z : 1;
async function act(file, {zoom, round}) { // the figure keeps the place it has in its video: arms, swords and jumps need the room around it
  if (file.size > 40e6) throw told('a gesture video is over 40 MB'); const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto';
  const until = e => new Promise((ok, no) => { const end = f => { clearTimeout(t); v.removeEventListener(e, yes); v.removeEventListener('error', bad); f(); }, yes = () => end(ok), bad = () => end(() => no(told('a gesture video could not be opened'))), late = () => document.hidden ? document.addEventListener('visibilitychange', () => { t = setTimeout(late, 15000); }, {once: true}) : bad(); let t = setTimeout(late, 15000); v.addEventListener(e, yes); v.addEventListener('error', bad); }), url = URL.createObjectURL(file);
  try {
    const open = until('loadeddata'); v.src = url; await open; const W = v.videoWidth, H = v.videoHeight; if (!(v.duration > .8 && v.duration < 12) || !(W >= 120 && H >= 200 && W <= 4096 && H <= 4096)) throw told('a gesture video is too long or too short, or has an odd size');
    const n = Math.max(2, Math.round(v.duration * 24)), h = Math.min(H, 624), w = Math.round(W * h / H), [o, y] = canvas(FW * AW, FH * AH), [c, x] = canvas(w, h); y.imageSmoothingQuality = 'high'; let k = FH / h, foot = h * 776 / 832;
    for (let i = 0; i < SHOTS; i++) { const at = Math.min(v.duration - .001, (Math.round(i * (n - 1) / (round ? SHOTS : SHOTS - 1)) + .5) / 24); if (Math.abs(v.currentTime - at) > 1e-4) { const there = until('seeked'); v.currentTime = at; await there; } x.clearRect(0, 0, w, h); x.drawImage(v, 0, 0, w, h); const b = key(x, w, h); if (!b) throw told('a gesture video needs one figure on flat green');
      if (!i && !round) { k *= Math.min(1.25, Math.max(.8, h * 700 / 832 * zoom / (b.low - b.top))); foot = b.low; } const X = i % AW * FW, Y = (i / AW | 0) * FH; y.save(); y.beginPath(); y.rect(X, Y, FW, FH); y.clip(); y.drawImage(c, X + FW / 2 - w / 2 * k, Y + FOOT - foot * k, w * k, h * k); y.restore(); await new Promise(r => setTimeout(r)); } return o.toDataURL('image/webp', .84);
  } finally { v.removeAttribute('src'); v.load(); URL.revokeObjectURL(url); }
}
export async function gestures(files, notes, tiles, say = () => { }) { // files: {wave: {front, side, back}}. Gives {g, missed}: whatever can't be read stays out
  const g = {}, missed = []; for (const id of Object.keys(files).filter(id => GID.test(id) && !(id in {}) && files[id].front).sort((a, b) => (b in MOVES) - (a in MOVES)).slice(0, MANY)) { const own = Object.hasOwn(MOVES, id), q = notes?.[id] || {}, name = own ? MOVES[id] : label(q.label) || id, how = {zoom: zoomed(q.zoom), round: q.round === true}; say(name);
    try { const s = []; for (const v of files[id].side && files[id].back ? CLIPS : ['front']) s.push(await act(await files[id][v](), how)); g[id] = {...how, label: name, s, parts: await partsOf(s, tiles)}; } catch (e) { if (!e?.told) console.error(e); missed.push(`${name}: ${e?.told ? e.message : 'could not be read'}`); } } return {g, missed};
}
const sheets = async s => Promise.all(s.map(async u => { const im = new Image(); im.src = u; await im.decode(); if (im.width !== FW * AW || im.height !== FH * AH) throw told('that gesture has the wrong size'); return im; }));
async function partsOf(s, tiles) { // where hair, skin and clothes are, as in mapped()
  try { const look = (c, w, h) => { const [, y] = canvas(w, h); y.drawImage(c, 0, 0, w, h); return y.getImageData(0, 0, w, h).data; }, all = tiles.slice(0, 5).map((t, v) => ({d: look(t, t.width, t.height), w: t.width, h: t.height, back: v > 2, side: v === 2, dir: 0})), W = FW * AW, H = FH * AH, m = new Uint8Array(W * H * s.length);
    (await sheets(s)).forEach((q, r) => { const [, x] = canvas(W, H); x.drawImage(q, 0, 0); for (let i = 0; i < SHOTS; i++) all.push({d: x.getImageData(i % AW * FW, (i / AW | 0) * FH, FW, FH).data, w: FW, h: FH, back: r === 2, side: r === 1, dir: 0}); });
    find(all).maps.slice(5).forEach((t, i) => { const r = i / SHOTS | 0, c = i % SHOTS, X = c % AW * FW, Y = (c / AW | 0) * FH + r * H; for (let y = 0; y < FH; y++) m.set(t.subarray(y * FW, y * FW + FW), (Y + y) * W + X); }); return await squeeze(m, 'in'); } catch (e) { console.error(e); return null; }
}
export const acts = new Map(); // the walk they belong to → its gestures, for everybody whose pictures are loaded
const fit = g => { const o = {}; if (g && typeof g === 'object' && !Array.isArray(g)) for (const id of Object.keys(g).slice(0, MANY)) { const q = g[id]; if (!GID.test(id) || id in {} || !Array.isArray(q?.s) || ![1, 3].includes(q.s.length) || !q.s.every(u => typeof u === 'string' && u.length < 4e6 && PIC.test(u))) continue; o[id] = {zoom: zoomed(q.zoom), round: q.round === true, label: Object.hasOwn(MOVES, id) ? MOVES[id] : label(q.label) || id, s: q.s, parts: q.parts instanceof Uint8Array ? q.parts : null}; } return o; };
export async function gain(id, g) { const o = await get(id), all = {...o.g, ...g}; await run('readwrite', s => s.put({...o, g: all})); acts.set(id, fit(all)); return Object.keys(g).length; } // new gestures for somebody who walks already
export async function stage(g) { // ready for the graphics card. TALL over the height the figure has in its video: how much bigger it is drawn
  const im = await sheets(g.s), W = FW * AW, h = FH * AH, H = h * im.length, [c, x] = canvas(W, H); im.forEach((q, r) => x.drawImage(q, 0, r * h)); let parts = null; if (g.parts) try { const m = await squeeze(g.parts, 'out'); if (m.length === W * H) parts = {m, w: W, h: H}; } catch (e) { } return {c, r: shine(c), parts, views: im.length, big: TALL / (FH * 700 / 832 * g.zoom)};
}

/* ---------- keeping them ---------- */
let db = null; const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }), ready = (async () => { try { const r = indexedDB.open('bigbangbuilder-walks', 1); r.onupgradeneeded = () => r.result.createObjectStore('walks', {keyPath: 'id'}); db = await done(r); db.onversionchange = () => db.close(); } catch (e) { console.info('No place for walks here:', e?.message); } })();
const run = async (mode, f) => { await ready; if (!db) throw told('this browser can’t keep walks'); return new Promise((ok, no) => { const t = db.transaction('walks', mode), r = f(t.objectStore('walks')); t.oncomplete = () => ok(r?.result); t.onabort = t.onerror = () => no(t.error || new Error('The walk could not be saved.')); }); };
const strips = async s => Promise.all(s.map(async u => { const im = new Image(); im.src = u; await im.decode(); if (im.width !== FW * STEPS || im.height !== FH) throw told('that walk has the wrong size'); return im; }));
export const squeeze = async (a, how) => new Uint8Array(await new Response(new Blob([a]).stream().pipeThrough(new (how === 'in' ? CompressionStream : DecompressionStream)('deflate-raw'))).arrayBuffer());
export async function mapped(walk, tiles) { // where hair, skin and clothes are in every step, packed small. Null when that can't be told
  const im = await strips(walk.s), [, x] = canvas(FW * STEPS, FH), look = (c, w, h) => { const [, y] = canvas(w, h); y.drawImage(c, 0, 0, w, h); return y.getImageData(0, 0, w, h).data; }, all = []; for (const [v, m] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]) all.push({d: look(tiles[v], tiles[v].width, tiles[v].height), w: tiles[v].width, h: tiles[v].height, back: v > 2, side: v === 2, dir: 0});
  im.forEach((q, r) => { x.clearRect(0, 0, FW * STEPS, FH); x.drawImage(q, 0, 0); for (let i = 0; i < STEPS; i++) all.push({d: x.getImageData(i * FW, 0, FW, FH).data, w: FW, h: FH, back: r === 2, side: r === 1, dir: 0}); });
  let parts = null; try { const g = find(all), m = new Uint8Array(FW * STEPS * FH * 3); g.maps.slice(5).forEach((t, i) => { const r = i / STEPS | 0, c = i % STEPS; for (let y = 0; y < FH; y++) m.set(t.subarray(y * FW, y * FW + FW), (r * FH + y) * FW * STEPS + c * FW); }); parts = await squeeze(m, 'in'); } catch (e) { console.error(e); } return parts;
}
export async function put(walk, tiles) { // walk: {same, s}. Gives back the name it is kept under. The parts are worked out now, so that nobody waits for them later
  const parts = await mapped(walk, tiles), id = [...crypto.getRandomValues(new Uint8Array(10))].map(b => (b % 36).toString(36)).join(''); await run('readwrite', s => s.put({id, at: Date.now(), same: !!walk.same, s: walk.s, parts, ...(Object.keys(fit(walk.g)).length ? {g: fit(walk.g)} : {})})); return id;
}
export async function get(id) { const o = okId(id) ? await run('readonly', s => s.get(id)) : null; if (!o || !Array.isArray(o.s) || o.s.length !== 3 || !o.s.every(u => PIC.test(u))) throw new Error('No walk called ' + id); return o; }
export const load = async id => lay(await get(id)), bytes = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export async function lay(o) { // ready for the graphics card: the steps, their glow, and where the parts are
  const im = await strips(o.s), W = FW * STEPS, H = FH * 3, [c, x] = canvas(W, H); im.forEach((q, r) => x.drawImage(q, 0, r * FH));
  const g = shine(c); if (o.id && o.g) acts.set(o.id, fit(o.g));
  let parts = null; if (o.parts) { try { const m = await squeeze(o.parts, 'out'); if (m.length === W * H) parts = {m, w: W, h: H}; } catch (e) { } } return {c, r: g, parts, same: o.same === true, id: o.id};
}
function shine(c) { // glow from the outline inwards
  const w = c.width / 2, h = c.height / 2, [g, y] = canvas(w, h), [, z] = canvas(w, h), [s, q] = canvas(w / 3, h / 3); z.drawImage(c, 0, 0, w, h); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, s.width, s.height); y.drawImage(s, 0, 0, w, h); const a = z.getImageData(0, 0, w, h), b = y.getImageData(0, 0, w, h).data; for (let i = 0; i < a.data.length; i += 4) { const v = Math.min(1, Math.max(0, (1 - b[i + 3] / 255) * 1.7)) * a.data[i + 3]; a.data[i] = a.data[i + 1] = a.data[i + 2] = v; a.data[i + 3] = 255; } y.putImageData(a, 0, 0); return g;
}
export async function pack(art) { // for the island file: the walk itself in place of its name
  if (!art?.w) return art; const {w, ...rest} = art; try { const o = await get(w); const g = fit(o.g); for (const k in g) delete g[k].parts; return {...rest, walk: {same: o.same, s: o.s, ...(Object.keys(g).length ? {g} : {})}}; } catch (e) { return rest; }
}
export async function unpack(art) { // and back
  if (!art?.walk) return art; const {walk, ...rest} = art; try { const tiles = await Promise.all(art.s.map(async u => { const im = new Image(); im.src = u; await im.decode(); const [c, x] = canvas(240, 416); x.drawImage(im, 0, 0, 240, 416); return c; })); const g = fit(walk.g); for (const k in g) g[k].parts = await partsOf(g[k].s, tiles); return {...rest, w: await put({...walk, g}, tiles)}; } catch (e) { console.error(e); return rest; }
}
export async function sweep(used) { // walks nobody uses any more go after a day
  try { const all = await run('readonly', s => s.getAllKeys()); for (const id of all) if (!used.has(id)) { const o = await run('readonly', s => s.get(id)); if (!(Date.now() - o?.at < 864e5)) await run('readwrite', s => s.delete(id)); } } catch (e) { }
}

/* ---------- which files belong together ---------- */
const dir = p => p.replace(/\\/g, '/').split('/').slice(0, -1).join('/'), base = p => p.replace(/\\/g, '/').split('/').pop(), ACT = /^gesture-([a-z0-9]{2,20})-(front|side|back)\.(mp4|webm)$/i, WALK = /^walk[-_ ]?(front|side|back)\.(mp4|webm)$/i, VIEW = /^(front|side|back)(34)?\.(png|jpe?g|webp)$/i;
export function sort(files) { // [[path, get]] → {people: [{path, get, walk: {front, side, back}, recipe}], stray: n}
  const by = new Map(), at = d => by.get(d) || by.set(d, {pics: [], walk: {}, acts: {}, recipe: null}).get(d); for (const [path, get] of files) { const f = base(path), d = at(dir(path)), w = WALK.exec(f), a = ACT.exec(f); if (a) { const id = a[1].toLowerCase(); if (!(id in {})) (d.acts[id] ||= {})[a[2].toLowerCase()] = get; } else if (w) d.walk[w[1].toLowerCase()] = get; else if (/^recipe\.json$/i.test(f)) d.recipe = get; else if (/\.(png|jpe?g|webp)$/i.test(f)) d.pics.push([path, get]); }
  const people = []; let stray = 0; for (const [d, g] of by) {
    if (/(^|\/)views$/i.test(d) && [...by].some(([q, o]) => q === dir(d) && (o.recipe || Object.keys(o.walk).length))) continue; const moves = Object.keys(g.walk).length; if (!moves && !g.recipe) { for (const [path, get] of g.pics) people.push({path, get}); continue; }
    const own = g.pics.filter(([p]) => !VIEW.test(base(p))), pick = own.length === 1 ? own[0] : own.find(([p]) => base(p).replace(/\.\w+$/, '') === base(d)); if (!pick) { for (const [path, get] of own) people.push({path, get}); if (moves) stray++; continue; } people.push({path: pick[0], get: pick[1], walk: moves ? g.walk : null, acts: Object.keys(g.acts).length ? g.acts : null, recipe: g.recipe}); for (const [path, get] of own) if (path !== pick[0]) people.push({path, get});
  } return {people, stray};
}
export async function recipe(get) { // only the loops, the description and the name are read
  try { const f = await get(); if (f.size > 2e5) return null; const o = JSON.parse(await f.text()), own = (v, k) => v && typeof v === 'object' && Object.hasOwn(v, k) ? v[k] : undefined, loops = {}; for (const v of CLIPS) { const l = own(own(o, 'loops'), v), from = own(l, 'from'), frames = own(l, 'frames'); if (Number.isInteger(from) && Number.isInteger(frames)) loops[v] = {from, frames}; } const gestures = {}, q = own(o, 'gestures'); if (q && typeof q === 'object') for (const id of Object.keys(q).slice(0, 40)) if (GID.test(id) && !(id in {})) gestures[id] = {zoom: own(q[id], 'zoom'), round: own(q[id], 'round'), label: label(own(q[id], 'label'))}; const t = k => typeof own(o, k) === 'string' ? own(o, k) : ''; return {loops, gestures, about: t('description').slice(0, 2000), name: t('name').slice(0, 200), foe: ['enemy', 'boss'].includes(o.kind) ? o.kind : ''}; } catch (e) { return null; }
}
export async function dropped(data) { // files from a drop, with folders opened
  const roots = [...(data.items || [])].map(i => i.webkitGetAsEntry?.()).filter(Boolean); if (!roots.some(e => e.isDirectory)) return [...data.files]; const out = [], walk = async e => { if (out.length > 1500) return; if (e.isFile) { const f = await new Promise((ok, no) => e.file(ok, no)); Object.defineProperty(f, 'path8', {value: e.fullPath.replace(/^\//, '')}); out.push(f); } else { const r = e.createReader(); for (;;) { const l = await new Promise((ok, no) => r.readEntries(ok, no)); if (!l.length) break; for (const q of l) await walk(q); } } }; for (const e of roots) await walk(e); return out;
}
