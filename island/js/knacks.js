// What every class can do for the group outside a fight. Plain rules, no Claude. The windows are at the bottom, main.js lends them what they need.
// A boost is for the whole group and lasts 15 minutes of play. It never runs out in the middle of a fight. Casting it again only starts the time over, nothing adds up with itself.
export const LEVEL = 5, LASTS = 900;
export const KNACKS = { // one for each class. null would mean: not decided yet, and the windows say so
  wizard: {id: 'portal', name: 'Open a Portal', does: 'Takes the whole group to a dungeon entrance or a portal you’ve already found', color: '#b79bff'},
  cleric: {id: 'life', name: 'Warm Light', does: 'Everybody in the group has 15% more health', up: .15, color: '#ffe9a8'},
  paladin: {id: 'guard', name: 'Shield of Dawn', does: 'Every hit on the group does 12% less damage', up: .12, color: '#8fc7ff'},
  ranger: {id: 'pace', name: 'Tailwind', does: 'The whole group rolls 25% faster, on top of better balls and paved roads', up: .25, color: '#8fdc7a'},
  rogue: {id: 'haste', name: 'Quick Hands', does: 'The whole group attacks 5% faster, and every spell is ready again 10% sooner, on top of rings and amulets', up: .05, cool: .1, color: '#ffd35c'},
  druid: {id: 'wild', name: 'Breath of the Forest', does: 'The whole group rolls 15% faster, on top of better balls, paved roads and a ranger’s Tailwind, and everybody heals a little all through a fight', up: .15, sap: .004, color: '#7fd6a0'},
  warrior: {id: 'mentor', name: 'Mentor', does: 'All experience from fights goes to the lowest levels in the group. Once everybody has the same level, everybody earns 15% more', up: .15, color: '#ff8a6b'},
};
const BOONS = Object.fromEntries(Object.entries(KNACKS).filter(([, k]) => k?.up).map(([c, k]) => [k.id, {...k, cls: c}]));
export const PLACES = ['cave', 'pit', 'boat', 'ruin', 'ring', 'engine', 'elves']; // what the player can find, in the order of the list
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const cleanBoons = o => { const b = {}; for (const k in BOONS) { const t = own(o, k); if (Number.isFinite(t) && t > 0) b[k] = t; } return b; }, cleanSeen = l => PLACES.filter(k => Array.isArray(l) && l.includes(k));
export const boost = (h, k) => Object.hasOwn(h.boons, k) ? BOONS[k].up : 0; // what a boost is worth right now
export const sooner = h => Object.hasOwn(h.boons, 'haste') ? BOONS.haste.cool : 0; // how much earlier every spell in a fight is ready again
export const sap = h => Object.hasOwn(h.boons, 'wild') ? BOONS.wild.sap : 0; // the part of their health everybody gets back each second of a fight
export function teach(levels, gains) { // Mentor: what everybody would have learned goes to whoever is lowest, in equal parts, until all are on one level
  const low = Math.min(...levels), n = levels.filter(l => l === low).length; if (n === levels.length) return gains.map(g => g * (1 + BOONS.mentor.up)); const all = gains.reduce((a, b) => a + b, 0); return levels.map(l => l === low ? all / n : 0);
}
export const left = (h, k, now) => Math.max(1, Math.ceil((h.boons[k] - now) / 60)), running = (h, now) => Object.keys(BOONS).filter(k => Object.hasOwn(h.boons, k)).map(k => `${BOONS[k].name}, ${left(h, k, now)} min`);
export const cast = (h, k, now) => { h.boons[k] = now + LASTS; };
export function fade(h, now) { const gone = []; for (const k in h.boons) { if (h.boons[k] > now + LASTS) h.boons[k] = now + LASTS; if (h.boons[k] <= now) { delete h.boons[k]; gone.push(BOONS[k].name); } } return gone; } // only asked when nobody is fighting
export const known = (h, k) => h.seen.includes(k) || k === 'cave' && h.caves > 0 || k === 'pit' && h.pits > 0 || k === 'ruin' && h.ruins > 0 || k === 'boat' && h.ruins > 0; // islands from before this was written down
export const notice = (h, k) => !known(h, k) && PLACES.includes(k) && !!h.seen.push(k);

/* ---------- the windows ---------- */
// g: {hero(), now(), group(), cls(n), level(n), kid(n), up(p), full, el, board, shut, toast, why(), why2(), places(), go(id), glow(color), classes, save, sheet}
export function windows(g) {
  const who = c => g.group().filter(p => g.cls(p.name) === c && g.level(p.name) >= LEVEL && !g.kid(p.name)), {el} = g;
  function start(c, back) { // somebody in the group casts the spell of class c
    const k = KNACKS[c], p = who(c).find(g.up), no = g.why(); if (!k) return false; if (!p) { g.toast('Nobody in your group can cast that right now'); return false; } if (no) { g.toast(no); return false; } if (!k.up) { doors(back); return true; }
    const again = Object.hasOwn(g.hero().boons, k.id); cast(g.hero(), k.id, g.now()); g.save(); g.glow(k.color); g.toast(`${g.full(p.name)} casts ${k.name}. ${again ? 'The 15 minutes start over' : 'It lasts 15 minutes'}`); back(); return true;
  }
  const button = (c, back) => { const k = KNACKS[c], b = el('button', {className: 'go', textContent: k.up ? (Object.hasOwn(g.hero().boons, k.id) ? 'Cast again' : 'Cast') : 'Choose where', onclick: () => start(c, back)}); b.setAttribute('aria-label', `${b.textContent}: ${k.name}`); b.disabled = !who(c).some(g.up); return b; };
  function open() {
    const h = g.hero(), row = c => { const k = KNACKS[c], l = who(c), any = g.group().filter(p => g.cls(p.name) === c && !g.kid(p.name)), on = k.up && Object.hasOwn(h.boons, k.id), say = l.length ? `${g.full((l.find(g.up) || l[0]).name)} can cast it` : any.length ? `${g.full(any[0].name)} learns it at level ${LEVEL}` : `Needs a ${g.classes[c].name.toLowerCase()} of level ${LEVEL} in your group`; const e = el('div', {className: 'stand spell'}, el('div', {}, el('b', {textContent: `${k.name} (${g.classes[c].name})`}), el('p', {textContent: k.does}), el('p', {className: on ? 'good' : 'quiet', textContent: on ? `Working, about ${left(h, k.id, g.now())} more minutes` : say})), ...(l.length ? [button(c, open)] : [])); e.style.setProperty('--mark', k.color); return e; };
    const l = Object.keys(KNACKS), none = l.filter(c => !KNACKS[c] && g.group().some(p => g.cls(p.name) === c)).map(c => g.classes[c].name + 's'); g.board('Group spells', [el('p', {textContent: `From level ${LEVEL}, a class has a spell for outside a fight. It works for your whole group, whoever casts it. Boosts last 15 minutes.`}), ...l.filter(c => KNACKS[c]).sort((a, b) => !!who(b).length - !!who(a).length).map(row), ...(none.length ? [el('p', {className: 'quiet', textContent: `${none.join(' and ')} are still working on theirs.`})] : [])], [['Your party', g.party]]);
  }
  function doors(back = open) { // where the portal can lead
    const l = g.places(); g.board('Open a Portal', [el('p', {textContent: l.length ? 'Your whole group steps through together. Where to?' : 'A portal needs a place somebody has seen. Find a dungeon entrance first, and it will be on this list.'}), el('div', {className: 'plans'}, ...l.map(([id, name, about]) => el('button', {onclick: () => { if (g.stop?.()) return; const no = g.why() || g.why2(); if (no) return g.toast(no); g.shut(); g.go(id); }}, el('b', {textContent: name}), el('small', {textContent: about})))), ...(l.length ? [el('p', {className: 'quiet', textContent: 'Places join this list once you’ve been near them.'})] : [])], [['Back', back]]);
  }
  const page = (n, back) => { const c = g.cls(n), k = KNACKS[c], ok = g.level(n) >= LEVEL; return [el('h3', {textContent: ok || !k ? 'Spell outside a fight' : `Spell outside a fight, from level ${LEVEL}`}), el('div', {className: 'fact'}, el('span', {textContent: k ? k.name : 'None yet'}), el('b', {textContent: k ? k.does + (k.up ? ', for 15 minutes' : '') : `${g.classes[c].name}s are still working on theirs`})), ...(k && ok ? [button(c, back)] : [])]; }; // for the character sheet
  return {open, doors, page, ready: () => Object.keys(KNACKS).some(c => KNACKS[c] && who(c).length)};
}
