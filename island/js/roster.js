// The waiting list: characters the player has added but who aren't on the island yet. Many sheets go in at once, as separate pictures or in one zip.
// It has its own store in this browser (IndexedDB), because a few dozen people wouldn't fit next to the saved island. Nothing leaves the browser.
import {plain} from './minds.js';
import {okId} from './walks.js';
export const MOST = 80; // people on the list
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’-]{0,19}$/u, FACE = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/, low = n => n.toLowerCase();
export const pairOf = l => (Array.isArray(l) ? l : []).filter((n, i, a) => typeof n === 'string' && NAME.test(n) && !(n in {}) && a.indexOf(n) === i).slice(0, 2);
let db = null; export const list = []; // {name, sex: 'w' | 'm' | null, of: names of the parents they are meant for, about, face, warn}, without the big pictures
const done = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = (mode, f) => new Promise((ok, no) => { if (!db) return no(Object.assign(new Error('This browser doesn’t let the game keep a list.'), {told: true})); const t = db.transaction(['people', 'art'], mode); let out; t.oncomplete = () => ok(out); t.onabort = t.onerror = () => no(t.error || new Error('The list could not be saved.')); out = f(t.objectStore('people'), t.objectStore('art')); });
export const ready = (async () => {
  try { const r = indexedDB.open('bigbangbuilder-waiting', 1); r.onupgradeneeded = () => { r.result.createObjectStore('people', {keyPath: 'name'}); r.result.createObjectStore('art', {keyPath: 'name'}); }; db = await done(r); db.onversionchange = () => db.close();
    const l = await done(db.transaction('people').objectStore('people').getAll()); for (const p of l) if (NAME.test(p?.name) && !(p.name in {}) && FACE.test(p.face)) list.push({name: p.name, of: pairOf(p.of), about: plain(p.about, 400), sex: ['w', 'm'].includes(p.sex) ? p.sex : null, face: p.face, warn: plain(p.warn, 160), ...(okId(p.w) ? {w: p.w} : {}), at: Number.isFinite(p.at) ? p.at : 0}); list.sort((a, b) => a.at - b.at);
  } catch (e) { db = null; console.info('No waiting list here:', e?.message); } })();
export const works = () => !!db, find = n => list.find(p => low(p.name) === low(n));
export async function add(p, art) { // art: {left, s: five pictures, w: their walk, if they have one}
  if (list.length >= MOST) throw Object.assign(new Error(`The list is full with ${MOST} people.`), {told: true}); const q = {name: p.name, of: pairOf(p.of), about: plain(p.about, 400), sex: p.sex || null, face: p.face, warn: p.warn || '', ...(okId(art.w) ? {w: art.w} : {}), at: Date.now() + list.length / 1000};
  try { await run('readwrite', (a, b) => { a.put(q); b.put({name: p.name, left: !!art.left, s: art.s, ...(okId(art.w) ? {w: art.w} : {})}); }); } catch (e) { throw e?.told ? e : Object.assign(new Error('This browser has no room for more characters.'), {told: true}); } list.push(q); return q;
}
export async function art(name) { let r; await run('readonly', (a, b) => { r = b.get(name); }); const o = r.result; if (!o || !Array.isArray(o.s) || o.s.length !== 5) throw new Error('No picture for ' + name); return {left: o.left === true, s: o.s, ...(okId(o.w) ? {w: o.w} : {})}; }
export async function set(p, sex) { p.sex = sex; await run('readwrite', a => { a.put(p); }); }
export async function meant(p, of) { p.of = pairOf(of); await run('readwrite', a => { a.put(p); }); }
export async function flip(p) { const o = await art(p.name); await run('readwrite', (a, b) => { b.put({name: p.name, ...o, left: !o.left}); }); return !o.left; }
export async function rename(p, name) { const o = await art(p.name), was = p.name; await run('readwrite', (a, b) => { a.delete(was); b.delete(was); a.put({...p, name}); b.put({name, ...o}); }); p.name = name; }
export async function drop(p) { await run('readwrite', (a, b) => { a.delete(p.name); b.delete(p.name); }); const i = list.indexOf(p); if (i >= 0) list.splice(i, 1); }
export async function everybody() { const out = []; for (const p of list) try { out.push({name: p.name, sex: p.sex, of: p.of, about: p.about, art: {v: 1, ...await art(p.name)}}); } catch (e) { console.error(e); } return out; } // for the island file

/* ---------- names and files ---------- */
const bare = path => path.split(/[\\/]/).pop().replace(/\.[a-z0-9]{1,5}$/i, '').replace(/[_.]+/g, ' ');
export function parentsOf(path) { // "Rosa (Kira + Steven).png" is meant for a child of Kira and Steven, or of their family
  const m = [...bare(path).matchAll(/[([]([^)\]]*\p{L}[^)\]]*)[)\]]/gu)].at(-1); return m ? pairOf(m[1].normalize('NFC').split(/\s*(?:\+|&|,|\bx\b|\band\b)\s*/iu).map(t => t.replace(/\s+v\s?\d+$/i, '').trim())) : [];
}
export function nameOf(path) { // "women/Captain_Reyes-sheet (1).png" is Captain Reyes
  const n = bare(path).replace(/[([][^)\]]*\p{L}[^)\]]*[)\]]/gu, ' ').replace(/\s*\(\d+\)\s*$/, '').replace(/[\s-]+(character|turnaround|sheet|final|copy)\b.*$/i, '').normalize('NFC').replace(/[^\p{L}\p{N} '’-]+/gu, ' ').replace(/\s+/g, ' ').replace(/^[^\p{L}\p{N}]+/u, ''); const c = [...n], cut = c.slice(0, 20).join(''); return (c.length > 20 && c[20] !== ' ' && /\s\S*$/.test(cut) ? cut.replace(/\s\S*$/, '') : cut).trim().replace(/^[\p{Ll} '’-]+$/u, t => t.replace(/(^|[ -])\p{L}/gu, c => c.toUpperCase())); // all in small letters: rosa vidal is Rosa Vidal
}
export const sexOf = path => { const f = path.split(/[\\/]/).slice(0, -1).pop() || ''; return /^(women|woman|female)$/i.test(f) ? 'w' : /^(men|man|male)$/i.test(f) ? 'm' : null; }; // only when the folder says so
const KIND = {mp4: 'video/mp4', webm: 'video/webm', json: 'application/json', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp'}, told = m => Object.assign(new Error(m), {told: true});
export const isZip = f => /\.zip$/i.test(f.name) || /zip/.test(f.type);
export async function* pictures(files) { // [path, how to get the file], from pictures and zips alike
  for (const f of files) if (!isZip(f)) yield [f.path8 || f.webkitRelativePath || f.name, async () => f]; else yield* (async function* () { for await (const [p, get] of unzip(f)) yield [f.name + '/' + p, get]; })();
}
async function* unzip(file) { // just enough of the format to read pictures out of it. Every number in it is checked, and nothing may grow past 40 MB
  if (file.size > 600e6) throw told('That zip is too big. Split it in two.'); const part = async (a, b) => { if (a < 0 || b > file.size || a > b) throw told('That zip is damaged.'); return new DataView(await file.slice(a, b).arrayBuffer()); };
  const from = Math.max(0, file.size - 65557), tail = await part(from, file.size); let e = tail.byteLength - 22; while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw told('That zip could not be read.');
  const count = tail.getUint16(e + 10, true), size = tail.getUint32(e + 12, true), at = tail.getUint32(e + 16, true); if (size > 8e6) throw told('That zip has too many files in it.'); const dir = await part(at, at + size); let o = 0, got = 0;
  for (let i = 0; i < count && o + 46 <= size; i++) {
    if (dir.getUint32(o, true) !== 0x02014b50) break; const flags = dir.getUint16(o + 8, true), how = dir.getUint16(o + 10, true), packed = dir.getUint32(o + 20, true), full = dir.getUint32(o + 24, true), n = dir.getUint16(o + 28, true), skip = n + dir.getUint16(o + 30, true) + dir.getUint16(o + 32, true), head = dir.getUint32(o + 42, true); if (o + 46 + n > size) break;
    const path = new TextDecoder().decode(new Uint8Array(dir.buffer, o + 46, n)), type = KIND[path.split('.').pop().toLowerCase()]; o += 46 + skip; if (!type || /(^|\/)(__MACOSX|\.)/.test(path)) continue; if (type === KIND.json && !/(^|\/)recipe\.json$/i.test(path)) continue; if (++got > 1200) return;
    yield [path, async () => { if (flags & 1) throw told('It is locked with a password.'); if (full > 40e6 || ![0, 8].includes(how)) throw told('It is too big, or packed in a way I can’t open.'); const h = await part(head, head + 30); if (h.getUint32(0, true) !== 0x04034b50) throw told('That zip is damaged.'); const a = head + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = file.slice(a, a + packed); if (!how) return new File([raw], path, {type});
      const r = raw.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), out = []; let sum = 0; for (;;) { const {done, value} = await r.read(); if (done) break; if ((sum += value.length) > 40e6) { r.cancel(); throw told('It is too big.'); } out.push(value); } return new File(out, path, {type}); }];
  }
}
