// The old town: on a new island its buildings and its square lie in ruins, and people repair them with what the land gives. No fights. Plain rules, no Claude.
// Everything here can be gathered by hand, so nothing ever waits for something that only another building makes. They can be done in any order.
export const ORDER = ['kitchen', 'workshop', 'store', 'hall', 'square'];
export const SITES = { // needs: what it takes, does: what it's good for once it stands, now: what is said on that day, jobs: the work that needs it
  kitchen: {name: 'Kitchen', needs: {wood: 9, crops: 6}, does: 'Cooks make hot meals here, and so can you', now: 'The kitchen is warm again. Hot meals for everybody', jobs: ['cook']},
  workshop: {name: 'Workshop', needs: {wood: 15}, does: 'Tools, furniture and better holoballs', now: 'The workshop is open again. Time to make some tools', jobs: ['carpenter']},
  store: {name: 'Store', needs: {wood: 12, crops: 9}, does: 'Buy and sell. A peddler may hear of it, too', now: 'The store is open again. You can buy and sell there', jobs: ['shopkeeper']},
  hall: {name: 'Town hall', needs: {wood: 21, eggs: 4}, does: 'A mayor, village projects and an art contest', now: 'The town hall stands again. People will want a mayor soon', jobs: []},
  square: {name: 'Town square', needs: {wood: 24, crops: 12}, does: 'Feasts at the long tables, and a bar', now: 'The town square is lit again. People have somewhere to meet', jobs: []},
};
const HALF = .5; // how much of each thing the villagers bring at most
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const fresh = () => ({paid: {}, help: {}, at: null}); // paid: everything brought so far, help: how much of that came from villagers, at: what is being worked on
export const done = () => ({paid: Object.fromEntries(ORDER.map(k => [k, {...SITES[k].needs}])), help: {}, at: null});
export function clean(o, played) { // played: an island from before there were ruins. There everything stands
  if (!o || typeof o !== 'object') return played ? done() : fresh(); const r = fresh();
  for (const id of ORDER) for (const g in SITES[id].needs) { const n = own(own(own(o, 'paid'), id), g), h = own(own(own(o, 'help'), id), g); if (Number.isInteger(n) && n > 0) (r.paid[id] ||= {})[g] = Math.min(SITES[id].needs[g], n); if (Number.isInteger(h) && h > 0) (r.help[id] ||= {})[g] = Math.min(h, r.paid[id]?.[g] || 0); }
  const at = own(o, 'at'); if (typeof at === 'string' && Object.hasOwn(SITES, at) && !whole(r, at)) r.at = at; return r;
}
export const left = (r, id) => Object.entries(SITES[id].needs).map(([g, n]) => [g, n - (r.paid[id]?.[g] || 0)]).filter(e => e[1] > 0); // what is still missing
export const whole = (r, id) => !left(r, id).length, begun = (r, id) => !whole(r, id) && Object.values(r.paid[id] || {}).some(n => n > 0), all = r => ORDER.every(id => whole(r, id));
export const share = (r, id) => { const n = Object.values(SITES[id].needs).reduce((a, b) => a + b, 0); return 1 - left(r, id).reduce((a, e) => a + e[1], 0) / n; };
export const look = (r, id) => whole(r, id) ? 2 : share(r, id) >= .5 ? 1 : 0; // 0: a ruin, 1: half done, 2: as good as new
export const next = r => r.at && !whole(r, r.at) ? r.at : ORDER.find(id => !whole(r, id)) || null;
export const helped = (r, id) => Object.values(r.help[id] || {}).reduce((a, b) => a + b, 0);
export function give(r, id, bag) { // everything the player has with them that is needed here
  const out = []; for (const [g, n] of left(r, id)) { const q = Math.min(n, Math.max(0, Math.floor(bag[g] || 0))); if (!q) continue; bag[g] -= q; (r.paid[id] ||= {})[g] = (r.paid[id][g] || 0) + q; out.push([g, q]); } if (out.length) r.at = id; if (whole(r, id)) r.at = null; return out;
}
export function help(r, g) { // a villager has just gathered some. One of it goes to what the player has started. True when it was needed. The last bit is always the player's
  const id = r.at; if (!id || !begun(r, id)) return false; const need = SITES[id].needs[g] || 0, h = r.help[id]?.[g] || 0, miss = left(r, id); if (h >= Math.floor(need * HALF) || !miss.some(e => e[0] === g) || miss.reduce((a, e) => a + e[1], 0) < 2) return false;
  (r.paid[id] ||= {})[g] = (r.paid[id][g] || 0) + 1; (r.help[id] ||= {})[g] = h + 1; return true;
}
export const shut = r => new Set(ORDER.filter(id => !whole(r, id)).flatMap(id => SITES[id].jobs)); // the jobs nobody can do yet
