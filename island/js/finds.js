// Things to find on the island. Plain rules, no Claude. How they look is in treasure.js.
// Each: name, how rare (1 common, 2 nice, 3 rare, 4 treasure), what the store pays, where it turns up, a line about it, and [model, color, metal].
import {tale} from './tale.js';
export const FINDS = {
  shell: ['Pink seashell', 1, 3, 'shine', 'Hold it to your ear and you can hear the frame rate.', ['shell', '#f2a9a0', 0]],
  glass: ['Sea glass', 1, 3, 'shine', 'A bottle once. The sea has been working on it.', ['shard', '#4cc7a6', .1]],
  pebble: ['Perfect pebble', 1, 2, 'shine', 'Smooth all over. Somebody here would trade a tower for it.', ['pebble', '#a9b4bd', .1]],
  button: ['Brass button', 1, 4, 'shine', 'From a very big coat. Nobody has seen the coat.', ['button', '#c9833f', .8]],
  marble: ['Glass marble', 1, 4, 'shine', 'There’s a tiny swirl inside. Or a tiny island.', ['ball', '#5aa7ff', .2]],
  key: ['Rusty key', 1, 5, 'shine', 'Opens something. Nothing on this island has a lock.', ['key', '#a8653f', .5]],
  spoon: ['Silver spoon', 2, 9, 'shine', `Slightly bent. ${tale.blame.role} says it was like that already.`, ['spoon', '#d5dde4', .9]],
  bottle: ['Message in a bottle', 2, 10, 'shine', 'It says: “Is this thing on?”', ['bottle', '#8fd9a8', .1]],
  compass: ['Old compass', 2, 14, 'shine', 'It doesn’t point north. It points at lunch.', ['compass', '#e0b45a', .9]],
  pearl: ['Sea pearl', 3, 28, 'shine', 'Made by an oyster with a lot of patience.', ['ball', '#f7ece4', .35]],
  ring: ['Lost ring', 3, 32, 'shine', 'Engraved on the inside: “To me, from me.”', ['ring', '#f2c14e', 1]],
  gear: ['Clockwork heart', 3, 36, 'shine', 'Still ticking, a little off the beat.', ['gear', '#d99a5b', .9]],
  crown: ['Sunken crown', 4, 120, 'shine', 'Somebody was king of this island. They lost the crown and then the island.', ['crown', '#ffc93c', 1]],
  star: ['Fallen star piece', 4, 140, 'shine', 'Warm to the touch. It hums when the others are out.', ['star', '#ffe28a', .4]],
  gem: ['Sunset ruby', 4, 160, 'shine', 'It holds exactly one evening.', ['gem', '#ff4f5e', .3]],
  feather: ['Blue feather', 2, 8, 'tree', 'From a bird nobody has drawn yet.', ['feather', '#4f9bff', 0]],
  amber: ['Drop of amber', 3, 26, 'tree', 'There’s a very old mosquito in it, looking embarrassed.', ['drop', '#f2891f', .15]],
  acorn: ['Golden acorn', 4, 110, 'tree', 'Don’t plant it. Or do. Nobody knows.', ['acorn', '#ffc93c', 1]],
  clover: ['Four-leaf clover', 2, 8, 'crop', 'Lucky. You found it, didn’t you?', ['clover', '#58b05a', 0]],
  coin: ['Ancient coin', 3, 30, 'crop', 'The face on it looks a lot like a chicken.', ['coin', '#d8a93a', 1]],
  pumpkin: ['Tiny golden pumpkin', 4, 110, 'crop', 'Too small for soup. Too good for soup.', ['pumpkin', '#ffc13a', 1]],
  hops: ['Wild hops', 3, 30, 'crop', 'It smells like a good evening that hasn’t happened yet.', ['drop', '#a8d65a', 0]],
  lamp: ['Miner’s lamp', 2, 16, 'cave', 'Still lit. Nobody remembers lighting it.', ['lamp', '#e8b04a', .7]],
  geode: ['Humming geode', 3, 38, 'cave', 'It knows one song, and it is all bass.', ['gem', '#8f7bff', .3]],
  tooth: ['Stone tooth', 3, 34, 'cave', 'From something large. Hopefully a statue.', ['drop', '#d9d2c0', .1]],
  knot: ['Heart of the Tangle', 4, 170, 'cave', 'Pull either end and the other end pulls back.', ['knot', '#ff5a86', .5]],
  mask: ['The Echo’s last word', 4, 170, 'cave', 'Whisper to it. It gets the final say, and it’s usually “say”.', ['shell', '#8fc4ff', .5]],
  frost: ['Never-melting snowflake', 4, 170, 'cave', 'A tiny part of a Big Freeze. Please don’t restart it.', ['flake', '#bdf0ff', .3]],
  toadstool: ['Glowing toadstool', 1, 8, 'wood', 'Do not eat it. Do not lick it either. Somebody asked.', ['mushroom', '#58e0c4', .1]],
  claw: ['Stalker’s claw', 2, 18, 'wood', 'It was reaching for you. It’s a little awkward now.', ['drop', '#a8e06a', .2]],
  moonmoth: ['Moon moth wing', 2, 20, 'wood', 'It only shines when nobody is looking. Stop looking.', ['feather', '#cfe4ff', .2]],
  antler: ['Glass antler', 3, 48, 'wood', 'Shed in spring. The forest island has no spring. Hm.', ['antler', '#bff5d8', .3]],
  heartwood: ['Heartwood', 4, 190, 'wood', 'A piece of the very first tree. It’s still growing, very politely.', ['acorn', '#7dea6a', .4]],
  bloom: ['Heart of the Warden', 4, 210, 'ruin', 'A seed the size of a fist. It has been waiting for you to stop shouting.', ['gem', '#6fe08a', .4]],
  bell: ['The Choir’s bell', 4, 210, 'ruin', 'It rings in three voices, and one of them is yours.', ['bell', '#ffd98a', .9]],
  horn: ['Crown of the Horned King', 4, 210, 'ruin', 'Too heavy to wear. He managed, but look where that got him.', ['crown', '#a8f0c8', .8]],
  ember: ['Heart of the Runaway Core', 4, 210, 'deck', 'Still warm. It would like to be plugged in again. Don’t.', ['gem', '#ff9a4f', .5]],
  lullaby: ['Lullaby chip', 4, 320, 'hall', 'It plays one song, very quietly. She only wanted somebody to stay.', ['gem', '#ff8fd0', .4]],
  band: ['Humming band', 3, 25, 'odd', 'A plain ring that counts under its breath whenever something gets hit.', ['ring', '#4fe0d0', .9]],
  silver: ['Silver egg', 3, 40, 'nest', 'The hen is acting as if nothing happened.', ['egg', '#dfe8ee', 1]],
  golden: ['Golden egg', 4, 200, 'nest', 'The hen would like to talk about her contract.', ['egg', '#ffc628', 1]],
};
export const RARE = {1: 'Common', 2: 'Nice', 3: 'Rare', 4: 'Treasure'}, WHERE = {shine: 'Something shiny on the ground', tree: 'Hidden in a tree', crop: 'Dug up in a field', nest: 'Laid by a chicken', cave: 'Deep in the cave', wood: 'On the forest island', ruin: 'Under the ruin in the forest', deck: 'Under the floor of the ship', hall: 'In the server room of the Storage Ship', odd: 'In a glint on the ground, with some luck'};
export const DUDS = ['A bottle cap. Very shiny, no other qualities.', 'Just a wet leaf in good light.', 'Your own reflection. Looking good, though.', 'A sunbeam. It left when you got there.', 'A tiny sign that says “Nothing here”.', 'A pixel somebody dropped.'];
export const SPOTS = 9, SHOWN = 30, AGAIN = 50; // shiny spots at a time, things on show, seconds until a new spot appears
export const NAMES = Object.keys(FINDS), info = id => { const [name, rare, worth, from, note, look] = FINDS[id]; return {id, name, rare, worth, from, note, look}; };
const ODDS = {1: 62, 2: 25, 3: 10, 4: 3}, own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, num = v => typeof v === 'number' && Number.isFinite(v);
export const fresh = () => ({have: {}, seen: {}, spots: [], shown: [], dry: 0, looked: 0, next: 0, hull: {l: [], t: 0}});
export function draw(from, rand = Math.random, best = false, luck = 0) { const l = NAMES.filter(n => FINDS[n][3] === from), all = best ? l.filter(n => FINDS[n][1] === 4) : l, odds = n => ODDS[FINDS[n][1]] * (FINDS[n][1] > 2 ? 1 + luck : 1), sum = all.reduce((s, n) => s + odds(n), 0); let r = rand() * sum; for (const n of all) if ((r -= odds(n)) < 0) return n; return all.at(-1); }
export function examine(f, rand = Math.random, luck = 0) { f.looked++; // a shiny thing, up close. Null when it was nothing. After 30 without a treasure the next one is
  if (f.dry < 30 && rand() < .2) { f.dry++; return null; } const id = draw('shine', rand, f.dry >= 30, luck); f.dry = FINDS[id][1] === 4 ? 0 : f.dry + 1; return id;
}
export const ABOARD = {spots: 2, again: 240}; // on the player's ship: far fewer glints, never a dud, and four times the chance of something rare
const AFT = {1: 28, 2: 42, 3: 25, 4: 5};
export function aboard(rand = Math.random, luck = 0) { const odds = n => AFT[n] * (n > 2 ? 1 + luck : 1); let r = rand() * [1, 2, 3, 4].reduce((s, n) => s + odds(n), 0), k = 1; for (const n in AFT) { k = +n; if ((r -= odds(n)) < 0) break; } const l = NAMES.filter(n => FINDS[n][3] === 'shine' && FINDS[n][1] === k); return l[Math.min(l.length - 1, Math.floor(rand() * l.length))]; }
export const luck = {tree: .08, crop: .08}; // how often a tree or a field has something extra, for the player
export function take(f, id) { const first = !own(f.seen, id); f.have[id] = (own(f.have, id) || 0) + 1; f.seen[id] = true; return first; }
export function lose(f, id) { if (!(own(f.have, id) > 0)) return false; if (!--f.have[id]) delete f.have[id]; return true; }
const hash = s => { let h = 77; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return (h >>> 0) % 10000 / 10000; };
export const eggOf = (i, since) => { const h = hash(i + ':' + Math.floor(since)); return since <= 0 ? null : h < .0012 ? 'golden' : h < .021 ? 'silver' : null; }; // five nests lay about 110 eggs an hour: silver about twice an hour, golden about once in 8 hours. which egg a hen is laying this time
export const adores = (n, id) => hash(n + '/' + id) < .22; // everybody has a few things they're mad about
export const delight = (n, id) => ({1: 8, 2: 14, 3: 24, 4: 40})[FINDS[id][1]] * (adores(n, id) ? 1.6 : 1); // how much a present is liked
export function clean(o) { // from the save, with nothing taken on trust
  const f = fresh(); if (!o || typeof o !== 'object') return f; for (const id of NAMES) { const n = own(own(o, 'have'), id); if (Number.isInteger(n) && n > 0) f.have[id] = Math.min(999, n); if (own(own(o, 'seen'), id) === true || f.have[id]) f.seen[id] = true; }
  const at = v => num(v) && Math.abs(v) < 200; for (const s of Array.isArray(o.spots) ? o.spots.slice(0, SPOTS) : []) if (Array.isArray(s) && at(s[0]) && at(s[1])) f.spots.push([s[0], s[1]]);
  const u = own(o, 'hull'), far = v => num(v) && Math.abs(v) < 1e4; if (u && typeof u === 'object') { for (const s of Array.isArray(u.l) ? u.l.slice(0, ABOARD.spots) : []) if (Array.isArray(s) && far(s[0]) && far(s[1])) f.hull.l.push([s[0], s[1]]); if (num(u.t)) f.hull.t = Math.max(0, Math.min(ABOARD.again, u.t)); }
  for (const s of Array.isArray(o.shown) ? o.shown.slice(0, SHOWN) : []) if (s && typeof s.id === 'string' && Object.hasOwn(FINDS, s.id) && at(s.x) && at(s.y) && at(s.z)) { f.shown.push({id: s.id, x: s.x, y: s.y, z: s.z}); f.seen[s.id] = true; } f.looked = Number.isInteger(o.looked) && o.looked >= 0 ? Math.min(1e6, o.looked) : 0; f.dry = Number.isInteger(o.dry) && o.dry >= 0 ? Math.min(30, o.dry) : 0; return f;
}
