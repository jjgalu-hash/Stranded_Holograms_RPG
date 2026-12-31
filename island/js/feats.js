// What people did with their lives, written down as it happens, so that a gravestone can still tell it long after the island's story has moved on. Rules only.
// {from: when somebody began to write it down, by: {"Jimbo v00": {boss: {Name: 2}, hunts: 3, ...}}}
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, CAP = 1e6;
const COUNTS = ['beat', 'hunts', 'chased', 'wild', 'art', 'mayor', 'homes', 'helped', 'errands', 'go'], ONCE = ['mother', 'ring', 'ship', 'storage', 'room', 'wreck', 'hops', 'tale'], LISTS = ['pieces', 'songs', 'finds'], WORDS = ['cls', 'job', 'spell'];
export const fresh = (from = 0) => ({from, by: {}});
const of = (f, s) => f.by[s] ||= {}, more = (o, k, n = 1) => { o[k] = Math.min(CAP, (o[k] || 0) + n); }, put = (o, k, v) => { const l = o[k] ||= []; if (!l.includes(v) && l.length < 12) l.push(v); };
export const count = (f, s, k, n) => more(of(f, s), k, n);
export function mark(f, s, o) { const q = of(f, s); if (o.lvl > (q.lvl || 0)) q.lvl = o.lvl; for (const k of WORDS) if (o[k]) q[k] = o[k]; }
const RULES = [ // how each kind of news begins or ends, and what it means for the people it names
  [/^(.+?) calmed (?:the |an? )?(.+?) (?:under the|on the|in the) .+\.$/i, (o, m) => { if (/^mother of all/i.test(m[2])) return; o.boss ||= {}; if (own(o.boss, m[2]) || Object.keys(o.boss).length < 20) more(o.boss, m[2]); }],
  [/^(.+?) beat the (Gatekeeper) at the old ring\.$/, (o, m) => { o.boss ||= {}; more(o.boss, m[2]); }],
  [/^(.+?) quieted the Mother of all Glitches/, o => { o.mother = true; }],
  [/^(.+?) went hunting and chased off (a glitch|\d+ glitches)/, (o, m) => { more(o, 'hunts'); more(o, 'chased', parseInt(m[2]) || 1); }],
  [/^(.+?) cleared (\d+) glitches from the wild\.$/, (o, m) => more(o, 'wild', +m[2])],
  [/^(.+?) reached level (\d+) and learned a hero spell: (.+)\.$/, (o, m) => { o.lvl = Math.max(o.lvl || 0, +m[2]); o.spell = m[3]; }],
  [/^“(.+)” by (.+) won the art contest\.$/, (o, m) => { more(o, 'art'); put(o, 'pieces', m[1]); }, 2],
  [/^(.+?) (?:became|stayed) mayor with /, o => more(o, 'mayor')],
  [/^(.+?) built a new home\.$/, o => more(o, 'homes')],
  [/^(.+?) helped .+: .+\.$/, o => more(o, 'helped')],
  [/^(.+?) finished an old story: .+\.$/, o => { o.tale = true; }],
  [/^(.+?) ran an errand for GPT\.$/, o => more(o, 'errands')],
  [/^(.+?) beat .+ at Go\.$/, o => more(o, 'go')],
  [/^(.+?) sang “(.+)” in the Cafeteria/, (o, m) => put(o, 'songs', m[2])],
  [/^(.+?) opened the old ring/, o => { o.ring = true; }],
  [/^(.+?) brought the old ship back to life\.$/, o => { o.ship = true; }],
  [/^(.+?) found the Great Storage/, o => { o.storage = true; }],
  [/^(.+?) built the first new room on the old ship\.$/, o => { o.room = true; }],
  [/^(.+?) cleared the first room of the old wreck\.$/, o => { o.wreck = true; }],
  [/^(.+?) found wild hops/, o => { o.hops = true; }],
  [/^(.+?) found (?:an? |the )(.+)\.$/, (o, m) => put(o, 'finds', m[2])],
];
export function read(f, line, alive) { // one line of news. alive(s): is that somebody's full name
  for (const [re, go, at = 1] of RULES) { const m = re.exec(line); if (!m) continue; const l = m[at].split(/, | and /).filter(alive); for (const s of new Set(l)) go(of(f, s), m); break; }
  for (const m of line.matchAll(/([^,.]+? v\d+) (?:reached )?level (\d+)/g)) { const s = m[1].replace(/^ ?and /, '').trim(); if (alive(s)) mark(f, s, {lvl: +m[2]}); }
}
const text = (v, n) => typeof v === 'string' ? v.replace(/[^\p{L}\p{N}\p{P}\p{Zs}]/gu, '').slice(0, n) : '', whole = (v, hi = CAP) => Number.isInteger(v) && v > 0 ? Math.min(hi, v) : 0;
export function clean(o, now, alive) { // from the save, with nothing taken on trust. Null when there is none yet
  const by = own(o, 'by'); if (!by || typeof by !== 'object' || !Number.isFinite(own(o, 'from'))) return null; const f = fresh(Math.max(0, Math.min(now, o.from)));
  for (const s of Object.keys(by).slice(0, 4000)) { if (!alive(s)) continue; const v = by[s], q = {}; for (const k of COUNTS) { const n = whole(own(v, k)); if (n) q[k] = n; } for (const k of ONCE) if (own(v, k) === true) q[k] = true; for (const k of LISTS) { const l = (Array.isArray(own(v, k)) ? v[k].slice(0, 12) : []).map(x => text(x, 60)).filter(Boolean); if (l.length) q[k] = l; } for (const k of WORDS) { const t = text(own(v, k), 40); if (t) q[k] = t; } const lvl = whole(own(v, 'lvl'), 20); if (lvl) q.lvl = lvl;
    const b = own(v, 'boss'); if (b && typeof b === 'object') for (const k of Object.keys(b).slice(0, 20)) { const n = whole(b[k]), t = text(k, 40); if (n && t && !(t in {})) (q.boss ||= {})[t] = n; } if (Object.keys(q).length) f.by[s] = q; }
  return f;
}
const list = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || '', n8 = (n, one, many) => n === 1 ? one : `${n} ${many}`, times = n => n === 1 ? '' : n === 2 ? ' twice' : ` ${n} times`;
export function tell(f, s) { // everything worth telling, the biggest first
  const o = f.by[s] || {}, l = [], add = (on, t) => { if (on) l.push(t); }; add(o.mother, 'Quieted the Mother of all Glitches and mended the server room'); add(o.storage, 'Found the Great Storage'); add(o.ring, 'Opened the old ring and stepped onto the ship'); add(o.ship, 'Brought the old ship back to life'); add(o.wreck, 'Cleared the first room of the old wreck'); add(o.room, 'Built the first new room on the old ship');
  for (const [k, n] of Object.entries(o.boss || {}).sort((a, b) => b[1] - a[1])) add(true, `Beat the ${k}${times(n)}`);
  add(o.lvl > 1 || o.cls, [o.lvl > 1 ? `Reached level ${o.lvl}${o.cls ? ' as a ' + o.cls.toLowerCase() : ''}` : `Was a ${(o.cls || '').toLowerCase()}`, o.spell ? `learned the hero spell ${o.spell}` : ''].filter(Boolean).join(', and ')); add(o.beat, `Helped beat ${n8(o.beat, 'a glitch', 'glitches')} in the party`); add(o.hunts, `Went on ${n8(o.hunts, 'a hunt', 'hunts')} with friends, who chased off ${n8(o.chased || 1, 'a glitch', 'glitches')} together`); add(o.wild, `Cleared ${o.wild} glitches from the wild`);
  add(o.mayor, `Was elected mayor${times(o.mayor || 1)}`); add(o.art, `Won ${n8(o.art, 'an art contest', 'art contests')}${o.pieces ? ' with ' + list(o.pieces.map(p => `“${p}”`)) : ''}`); add(o.homes, `Built ${n8(o.homes, 'a home', 'homes')} in the village`); add(o.helped, `Finished ${n8(o.helped, 'a quest', 'quests')} for others`); add(o.tale, 'Finished an old story of their own'); add(o.errands, `Ran ${n8(o.errands, 'an errand', 'errands')} for GPT`);
  add(o.hops, 'Found the wild hops, and brought beer to the island'); add(o.finds, `Found ${list((o.finds || []).map(x => 'the ' + x.replace(/^the /i, '')))}`); add(o.songs, `Sang ${list((o.songs || []).map(x => `“${x}”`))} in the Cafeteria`); add(o.go, `Won ${n8(o.go, 'a hard game', 'hard games')} of Go`); add(o.job, `Worked as ${/^[AEIOU]/.test(o.job) ? "an" : "a"} ${(o.job || "").toLowerCase()}`); return l;
}
