// Which story this page plays, and what that story brings along.
// Path A is the first story, the one the game was written with. Its scenes stay in the code, its people and their words are in cartridges/island/story.json (see tale.js), its save keeps every name it ever had, and nothing here changes it.
// Path B is a cartridge: a folder in cartridges/ with one cartridge.json. That file is only ever read as data. It names its people, its words and the systems it wants, and everything else in the game is shared.
// A cartridge can't bring code, addresses, keys, spending or a choice of model, and it can't change the rules that keep children safe. Whatever isn't on the lists below is dropped.
export const FIRST = 'island', LIST = [ // every story that comes with the game. ready: false hides it from the usual list until it can be played
  {id: FIRST, name: 'Stranded Holograms', about: 'Holograms on an island at sunset. Build a village, raise families, and find out where they really are.', ready: true},
  {id: 'shipwreck', name: 'Shipwrecked', about: 'Eight people, one wreck and an empty beach.', ready: false},
];
// The systems of the first story that a cartridge can switch on. Off unless it asks for them
export const SYSTEMS = ['guide', 'builder', 'town', 'glitches', 'cave', 'ring', 'boat', 'finds', 'quests', 'robots', 'party'];

// Old age. A story without a word about it inherits the first story's rule (AGING in kin.js), "never" switches it off, and a list like this one changes the numbers it names:
// {"generations": 2, "late": 2, "lifetimes": [[70, 1, 2], [30, 2, 4]]}. What can't be used is inherited. Children are never touched by it, whatever a story says
export const AGE = {generations: [1, 6], late: [1, 48], rows: 8, share: [.1, 1000], hours: [.25, 200]};
export function oldAge(v) { if (v === 'never' || v === false) return {on: false}; if (!v || typeof v !== 'object' || Array.isArray(v)) return null; const ok = (n, [lo, hi]) => typeof n === 'number' && n >= lo && n <= hi, o = {}, g = own(v, 'generations'), l = own(v, 'late'), t = own(v, 'lifetimes'); // null: inherited
  if (ok(g, AGE.generations) && Number.isInteger(g)) o.rings = g; if (ok(l, AGE.late)) o.late = l; if (Array.isArray(t) && t.length && t.length <= AGE.rows && t.every(r => Array.isArray(r) && r.length === 3 && ok(r[0], AGE.share) && ok(r[1], AGE.hours) && ok(r[2], AGE.hours) && r[1] <= r[2])) o.odds = t.map(r => [...r]); return Object.keys(o).length ? o : null; }

const CHOSEN = 'bigbangbuilder-story', BIG = 200000, ID = /^[a-z][a-z0-9-]{1,29}$/, SLOT = /^X[a-z]{2,18}$/, NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’-]{0,19}$/u;
const own = (o, k) => o && typeof o === 'object' && !Array.isArray(o) && Object.hasOwn(o, k) ? o[k] : undefined, bad = m => { throw new Error('Cartridge: ' + m); };
const words = (v, n) => typeof v === 'string' ? v.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n) : '', lines = (v, many, n) => Array.isArray(v) ? v.slice(0, many).map(t => words(t, n)).filter(Boolean) : [], number = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or;
export function read(text, id) { // a cartridge, cleaned field by field. Throws when it can't be played
  if (typeof text !== 'string' || text.length > BIG) bad('too big'); const f = JSON.parse(text); if (own(f, 'format') !== 'bigbangbuilder-cartridge' || own(f, 'version') !== 1) bad('not a cartridge for this game'); if (own(f, 'id') !== id) bad('the id does not match its folder');
  const roles = [], seen = new Set(), names = new Set(); for (const r of Array.isArray(own(f, 'roles')) ? f.roles.slice(0, 8) : []) {
    const id = own(r, 'id'), u = own(r, 'usual'), name = words(own(u, 'name'), 20), figure = own(u, 'figure'), at = own(r, 'at'); if (typeof id !== 'string' || !SLOT.test(id) || seen.has(id)) bad('a role needs an id of its own, like Xcaptain'); if (!NAME.test(name) || names.has(name.toLowerCase()) || typeof figure !== 'string' || figure.length > 40 || !['w', 'm'].includes(own(u, 'sex'))) bad(id + ' needs somebody who usually plays it');
    seen.add(id); names.add(name.toLowerCase()); roles.push({id, title: words(own(r, 'title'), 40) || 'Somebody', about: words(own(r, 'about'), 240), past: words(own(r, 'past'), 600), secret: words(own(r, 'secret'), 400), skill: words(own(r, 'skill'), 80), lines: lines(own(r, 'lines'), 20, 240), tint: /^#[0-9a-f]{6}$/.test(own(r, 'tint')) ? r.tint : '#5fb4ff', at: Array.isArray(at) ? [number(at[0], -60, 190, 0), number(at[1], -146, 90, 0)] : [0, 0], usual: {name, figure, sex: u.sex}});
  }
  if (roles.length !== 8) bad('it needs exactly eight roles'); // the game counts on eight: the picker, the tree, the families
  const on = own(f, 'systems'), t = own(f, 'texts'), s = own(f, 'start');
  return {id, name: words(own(f, 'name'), 40) || id, real: own(f, 'people') === 'real', systems: Object.fromEntries(SYSTEMS.map(k => [k, own(on, k) === true])), start: Array.isArray(s) ? [number(s[0], -60, 190, 0), number(s[1], -146, 90, 0)] : [0, 0], aging: oldAge(own(f, 'aging')), world: words(own(f, 'world'), 2000), lines: lines(own(f, 'lines'), 60, 240),
    texts: Object.fromEntries(['rolesTitle', 'rolesAbout', 'rolesUsual', 'rolesBegin', 'pickNote'].map(k => [k, words(own(t, k), 400)])), roles};
}

/* ---------- which one is it? ---------- */
const chosen = () => { try { const v = localStorage.getItem(CHOSEN); return ID.test(v || '') && LIST.some(s => s.id === v) ? v : FIRST; } catch (e) { return FIRST; } };
export let cart = null, trouble = ''; // cart: the cartridge being played, or null for the first story. trouble: why the one that was chosen isn't
{ const want = chosen(); if (want !== FIRST) try { const r = await fetch(`cartridges/${want}/cartridge.json`); if (!r.ok) bad('not found'); cart = read(await r.text(), want); } catch (e) { console.error(e); trouble = LIST.find(s => s.id === want).name; } }
export const id = cart ? cart.id : FIRST, on = system => !cart || cart.systems[system] === true, real = !!cart?.real, part = n => cart?.roles.find(r => r.id === n) || null;
export function choose(to) { if (!LIST.some(s => s.id === to)) return false; try { if (to === FIRST) localStorage.removeItem(CHOSEN); else localStorage.setItem(CHOSEN, to); return true; } catch (e) { return false; } } // takes effect when the page starts again

/* ---------- where its things are kept. The first story keeps the names it always had; nothing of another story ever starts with them ---------- */
const mine = k => `bbb/${id}/${k}`, first = !cart;
export const KEYS = {save: first ? 'bigbangbuilder-island-1' : mine('save'), before: first ? 'bigbangbuilder-before' : mine('before'), trying: first ? 'bigbangbuilder-trying' : mine('trying'), art: first ? 'bigbangbuilder-art-' : mine('art/')};
export function elsewhere() { // the names of the walks that the other stories in this browser still use. Walks are kept in one place for all of them
  const l = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), theirs = first ? k.startsWith('bbb/') : k.startsWith('bigbangbuilder-art-') || k === 'bigbangbuilder-before' || k.startsWith('bbb/') && !k.startsWith(mine('')); if (theirs) for (const m of localStorage.getItem(k).matchAll(/"w":"([a-z0-9]+)"/g)) l.push(m[1]); } } catch (e) { return null; } return l; // null: can't tell, so nothing may be thrown away
}
