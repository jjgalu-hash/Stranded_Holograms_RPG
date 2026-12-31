// The first eight are parts in the story, and anybody can play them. Everywhere in the game and in every save a part keeps the name it was written with
// ("Kira" is whoever is stranded here). What people read is the name of whoever was cast, with the right pronouns. Plain rules, no Claude.
// Two things need care. Somebody called Kira may be cast in Shizuka's part, so a name that has been translated carries an invisible mark and is never translated twice.
// And what comes from outside (typed by the player, or written by Claude) uses the names people read, so it is translated back before it's kept.
import {cart} from './story.js';
export const DRAWN = ['Kira', 'Lysandra', 'Julius', 'Shizuka', 'Jimbo', 'MaryAnn', 'Mike', 'Steven']; // the eight figures the game began with. In the first story the parts are called the same
export const SLOTS = cart ? cart.roles.map(r => r.id) : DRAWN, MARK = '\u034f', SEX = {Kira: 'w', Lysandra: 'w', Shizuka: 'w', MaryAnn: 'w', Julius: 'm', Jimbo: 'm', Mike: 'm', Steven: 'm'};
export const USUAL = Object.fromEntries(cart ? cart.roles.map(r => [r.id, {name: r.usual.name, from: r.usual.figure, sex: r.usual.sex}]) : DRAWN.map(n => [n, {name: n, from: n, sex: SEX[n]}])); // who plays a part when nobody chose
// What the others say about each part before anybody has it. {they} becomes she or he once somebody does, and {has/have} follows it
export const PARTS = cart ? Object.fromEntries(cart.roles.map(r => [r.id, [r.title, r.about]])) : {
  Kira: ['The stranded one', 'Stuck here and trying to find a way back to {their} ship. Some say {they} {is/are} crazy.'],
  Shizuka: ['The shipbuilder', 'Rumored to come from a ship building family. {They} {doesn’t/don’t} talk about it, or to you.'],
  Jimbo: ['The caretaker', 'Once looked after a very big light. {They} may have pressed something. Best not to ask {them}.'],
  Lysandra: ['The dreamer', 'Knows paths {they} {has/have} never walked. Took an arrow in the knee, and tells everybody.'],
  Julius: ['The star counter', 'Says the stars are going missing. People laughed, so now {they} {makes/make} soup.'],
  MaryAnn: ['The farmer', 'Comes from a village that isn’t on any map. Said to have held it for nine days with {their} pitchfork.'],
  Mike: ['The captain', 'Used to guard a gate. {They} closed it one night, and still {listens/listen} at the stones.'],
  Steven: ['The courier', 'Carried cargo and never asked what was in it. Something about that keeps {them} awake.'],
};
const WORDS = {w: {they: 'she', them: 'her', their: 'her', theirs: 'hers'}, m: {they: 'he', them: 'him', their: 'his', theirs: 'his'}, n: {they: 'they', them: 'them', their: 'their', theirs: 'theirs'}};
const word = (k, sex) => { const [one, many] = k.split('/'); if (many !== undefined) return WORDS[sex] ? one : many; const v = (WORDS[sex] || WORDS.n)[k.toLowerCase()]; return v === undefined ? null : k[0] === k[0].toUpperCase() ? v[0].toUpperCase() + v.slice(1) : v; };
export const say = (t, sex) => t.replace(/\{([^{}.]{1,30})\}/g, (m, k) => word(k, sex) ?? m);

export const NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’-]{0,19}$/u; let roles = {}, out = null, back = null, to = {}, from = {}, sexOf = () => null; const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), any = l => new RegExp(`(?<![\\p{L}\\p{N}])(${[...l].sort((a, b) => b.length - a.length).map(esc).join('|')})(?![\\p{L}\\p{N}${MARK}])`, 'gu');
export function clean(o, hasArt, plain) { // {part: {name, from: a figure that comes with the game or a saved picture, sex, about}}, or null when nobody has chosen
  if (!o || typeof o !== 'object' || Array.isArray(o)) { if (!cart) return null; o = {}; } /* in a cartridge everybody has a name of their own from the start, so the list is always whole */ const l = {}, seen = new Set(); let odd = 0;
  for (const s of SLOTS) { const r = Object.hasOwn(o, s) ? o[s] : null, ok = r && typeof r === 'object' && typeof r.name === 'string' && NAME.test(r.name) && !(r.name in {}) && typeof r.from === 'string' && (DRAWN.includes(r.from) || hasArt(r.from)); const q = ok ? {name: r.name, from: r.from, sex: r.sex === 'w' || r.sex === 'm' ? r.sex : SEX[r.from] || null, about: plain(r.about, 400)} : {...USUAL[s], about: ''}; if (seen.has(q.name.toLowerCase())) { if (!cart) return {}; q.name = SLOTS.map(s => USUAL[s].name).find(n => !seen.has(n.toLowerCase())); } seen.add(q.name.toLowerCase()); if (q.name !== s || q.from !== s) { l[s] = q; odd++; } }
  return odd ? l : {}; // a part that isn't listed is played by whoever it was written for
}
export function cast(r, sex) { // from here on names are translated
  roles = r || {}; sexOf = sex; to = {}; from = {}; out = back = null; for (const s in roles) if (roles[s].name !== s) to[s] = roles[s].name; if (!Object.keys(to).length) return;
  for (const s of SLOTS) from[to[s] || s] = s; weave(); guard();
}
const others = new Set(), part = l => new RegExp(any(l).source, 'u'); // names of other people that have a part's name in them, like "Steven 2". They are one name and stay as they are
function weave() { const own = [...Object.keys(from), ...SLOTS], keep = [...others, ...Object.values(to)].filter(n => !SLOTS.includes(n) && !Object.hasOwn(to, n)); out = any(new Set([...Object.keys(to), ...keep])); back = any(new Set([...own, ...others])); }
export function knows(n) { if (SLOTS.includes(n) || others.has(n) || !part([...SLOTS, ...Object.keys(from)]).test(n)) return; others.add(n); if (out) weave(); }
export const usual = () => SLOTS.every(s => { const r = roles[s], u = USUAL[s]; return !r || r.name === u.name && r.from === u.from && r.sex === u.sex; }); // nobody was cast yet
export const sexIn = s => { const r = Object.hasOwn(roles, s) ? roles[s] : USUAL[s]; return r?.sex || null; }, // a woman or a man, for whoever plays this part. null: not a part, or nobody said
  role = s => Object.hasOwn(roles, s) ? roles[s] : null, look = s => role(s)?.from || s, names = () => Object.values(roles).flatMap(r => [r.name, r.from]).filter(n => !SLOTS.includes(n)), used = art => Object.values(roles).some(r => r.from === art);
export const raw = n => out && SLOTS.includes(n) ? n + MARK : n, bare = s => s.replaceAll(MARK, ''); // raw: the name of a drawing, not of a person
export const outward = s => { if (typeof s !== 'string') return s; if (s.includes('{')) s = s.replace(/\{([\p{L}\p{N} '’-]{1,20})\.([\p{L}/’]{3,24})\}/gu, (m, n, k) => word(k, n === 'nobody' ? null : sexOf(n)) ?? m); return out ? s.replace(out, n => !Object.hasOwn(to, n) ? n : SLOTS.includes(to[n]) ? to[n] + MARK : to[n]) : s; };
export const inward = s => typeof s === 'string' && out ? bare(s).replace(back, n => Object.hasOwn(from, n) ? from[n] : others.has(n) ? n : n + MARK) : s;
export const mend = v => { // until 2026-12-31 words from the Chat window were translated twice, and then a part's own name stayed in the text as if it were somebody else. This puts the person back, in whatever was saved
  if (typeof v === 'string') return out && v.includes(MARK) ? v.replace(/([\p{L}\p{N}]+)\u034f/gu, (m, n) => Object.hasOwn(to, n) && !Object.hasOwn(from, n) ? n : m) : v; if (Array.isArray(v)) return v.map(mend); if (!v || typeof v !== 'object') return v; for (const k of Object.keys(v)) v[k] = mend(v[k]); return v;
};
export function forgive(m, id) { // whoever was called by the wrong name because of that has let it go: no grudge, no memory of it, and nobody keeps correcting it
  if (!out || !Object.hasOwn(to, id) || !m?.self) return false; const N = [...new Set([id, to[id]])].map(esc).join('|'), n = `(?<![\\p{L}\\p{N}])(?:${N})(?![\\p{L}\\p{N}])`, l = [`${n}[^.!?]{0,60}?\\bnot\\s+(?:a |the )?${n}`, `\\bnot\\s+${n}[^.!?]{0,60}?${n}`, `\\b(?:wrong|right|correct|proper|real|actual|my|own|his|her|their)\\s+names?\\b`, `\\bnames?\\b[^.!?]{0,30}\\b(?:wrong|right|correct|straight|mixed)`, `\\b(?:call(?:s|ed|ing)?|address\\w*|greet\\w*|named?|naming) (?:me|him|her|them)(?: as| by)? ${n}`, `\\b(?:mistak\\w*|mistook|confus\\w*|mix\\w*|correct\\w*|misname\\w*)\\b[^.!?]*${n}`, `\\b(?:be|being) called ${n}`].map(s => new RegExp(s, 'iu'));
  const bad = t => l.some(r => r.test(t)), s = m.self; let hit = false; const keep = (t, cut, glue) => { if (!bad(t)) return t; hit = true; return t.split(cut).filter(x => x.trim() && !bad(x)).join(glue).trim(); };
  s.memories = s.memories.filter(t => !bad(t) || !(hit = true)); s.traits = s.traits.filter(t => !bad(t) || !(hit = true)); s.identity = keep(s.identity, /(?<=[.!?])\s+/, ' ') || `I am ${id}.`; s.wants = keep(s.wants, /(?<=[.!?;,])\s+/, ' '); s.mood = keep(s.mood, /(?<=[,;])\s+/, ' '); for (const k of Object.keys(s.feelings)) if (!(s.feelings[k] = keep(s.feelings[k], /(?<=[.!?;,])\s+/, ' ').replace(/[,;]$/, ''))) delete s.feelings[k];
  m.recent = m.recent.filter(t => !bad(t.a) || !(hit = true)); if (hit) s.mood = ''; if (hit) s.memories = [...s.memories, 'For a while a glitch scrambled some names. It was nobody’s fault, it’s over, and there’s nothing left to say about it.'].slice(-14); return hit;
}
export const idOf = n => { if (!out) return n; const k = Object.keys(from).find(o => o.toLowerCase() === String(n).toLowerCase()); return k ? from[k] : SLOTS.includes(n) ? null : n; }, nameOf = s => to[s] || s; // null: somebody who isn't on this island
let guarded = false; function guard() { // the page itself makes sure that no part's name is ever shown in place of a person's. Only on islands with a cast of their own
  if (guarded || typeof Node === 'undefined') return; guarded = true; for (const [P, k] of [[Node, 'textContent'], [HTMLElement, 'title'], [HTMLInputElement, 'placeholder'], [HTMLTextAreaElement, 'placeholder'], [HTMLImageElement, 'alt']]) { const d = Object.getOwnPropertyDescriptor(P.prototype, k); if (d?.set) Object.defineProperty(P.prototype, k, {...d, set(v) { d.set.call(this, outward(v)); }}); }
  const f = Element.prototype.setAttribute; Element.prototype.setAttribute = function (k, v) { return f.call(this, k, k === 'aria-label' || k === 'title' ? outward(v) : v); };
}

/* ---------- the window where the parts are given out ---------- */
export function casting({$, el, start, people, okName}) { // people(): [{key, name, face, sex, about, from | art()}], start(list): {part: {name, sex, person}} or null for the usual eight
  let l = [], got = {}, at = null, busy = false; const err = t => { $('rolerr').textContent = t || ''; }, holder = p => SLOTS.find(s => got[s]?.p === p), full = () => SLOTS.every(s => got[s]);
  const give = (s, p) => { const was = holder(p); if (was) { if (got[s]) got[was] = got[s]; else delete got[was]; } if (was !== s) got[s] = {p, name: p.name, sex: p.sex}; };
  const next = () => { const i = SLOTS.indexOf(at), o = [...SLOTS.slice(i + 1), ...SLOTS.slice(0, i + 1)]; at = o.find(s => !got[s]) || null; };
  const trouble = () => { const n = SLOTS.filter(s => got[s]), seen = []; for (const s of n) { const bad = okName(got[s].name, seen); if (bad) return `${got[s].name || 'Somebody'}: ${bad.toLowerCase()}`; seen.push(got[s].name); } const open = n.find(s => !got[s].sex); return open ? `Is ${got[open].name} a woman or a man?` : ''; };
  function count() { const n = SLOTS.filter(s => got[s]).length, w = SLOTS.filter(s => got[s]?.sex === 'w').length, m = SLOTS.filter(s => got[s]?.sex === 'm').length, bad = trouble(); $('rolenow').textContent = n < 8 ? `${n} of 8 parts filled` : bad || (!w || !m ? `Only ${w ? 'women' : 'men'}, so no children can be born on this island. The story still works.` : `${w} ${w === 1 ? 'woman' : 'women'} and ${m} ${m === 1 ? 'man' : 'men'}. Everybody is ready.`); $('rolego').disabled = busy || !full() || !!bad; $('rolefill').disabled = busy || full(); }
  function draw(focus) {
    $('rolelist').replaceChildren(...SLOTS.map(s => { const g = got[s], [title, about] = PARTS[s], open = at === s, b = el('button', {className: 'part', onclick: () => { at = open ? null : s; draw(s); }}, g ? el('img', {src: g.p.face, alt: ''}) : el('i', {textContent: '?'}), el('span', {}, el('b', {textContent: g ? g.name + ', ' + title[0].toLowerCase() + title.slice(1) : title}), el('small', {textContent: say(about, g?.sex)}))); b.dataset.part = s; b.setAttribute('aria-expanded', open);
      const more = open ? [el('div', {className: 'who'}, ...l.map(p => { const h = holder(p), q = el('button', {title: h ? `${p.name} is ${PARTS[h][0].toLowerCase()} now` : p.name, onclick: () => { err(); give(s, p); if (got[s].sex && p.from) next(); draw(at || s); }}, el('img', {src: p.face, alt: ''}), el('span', {textContent: p.name})); q.dataset.who = p.key; q.setAttribute('aria-pressed', h === s); q.classList.toggle('used', !!h && h !== s); return q; })),
        ...(g ? [el('div', {className: 'fix'}, (() => { const i = el('input', {value: g.name, maxLength: 20, autocomplete: 'off', oninput: () => { g.name = i.value.trim(); count(); }, onchange: () => draw()}); i.setAttribute('aria-label', 'Name'); return i; })(), ...[['w', 'Woman'], ['m', 'Man']].map(([k, t]) => { const q = el('button', {textContent: t, onclick: () => { g.sex = k; draw(s); }}); q.setAttribute('aria-pressed', g.sex === k); return q; }))] : [])] : [];
      return el('div', {className: open ? 'open' : ''}, b, ...more); })); count(); if (focus) { const f = $('rolelist').querySelector(`[data-part=${focus}]`); f?.focus({preventScroll: true}); f?.parentElement.scrollIntoView({block: 'nearest'}); }
  }
  const usual = () => { $('roles').hidden = true; start(null); };
  $('roleclose').onclick = $('roleusual').onclick = () => { if (!busy) usual(); };
  $('rolefill').onclick = () => { const free = l.filter(p => !holder(p)); for (const s of SLOTS) if (!got[s]) { const own = free.find(p => p.key === 'here ' + USUAL[s].from), w = SLOTS.filter(q => got[q]?.sex === 'w').length, m = SLOTS.filter(q => got[q]?.sex === 'm').length, p = own || free.find(p => p.sex === (w < m ? 'w' : 'm')) || free[0]; if (!p) break; give(s, p); free.splice(free.indexOf(p), 1); } at = null; draw(); };
  $('rolego').onclick = async () => { if (busy || !full() || trouble()) return; if (SLOTS.every(s => got[s].p.key === 'here ' + USUAL[s].from && got[s].name === USUAL[s].name && got[s].sex === USUAL[s].sex)) return usual(); busy = true; count(); $('rolenow').textContent = 'Everybody is taking their place…'; try { await start(got); } catch (e) { if (!e?.told) console.error(e); busy = false; draw(); err(e?.told ? e.message : 'That didn’t work. Try again.'); } };
  return () => { l = people(); for (const s in got) { const p = l.find(p => p.key === got[s].p.key); if (p) got[s].p = p; else delete got[s]; } at = SLOTS.find(s => !got[s]) || null; busy = false; err(); $('roles').hidden = false; draw(); $('roles').scrollTop = 0; $('roleusual').focus({preventScroll: true}); };
}
