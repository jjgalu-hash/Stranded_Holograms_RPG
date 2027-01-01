// The one story that ties everybody together. The eight who were here first each remember a piece of an old course. Plain rules and words, no Claude.
// The words are in cartridges/island/story.json. tell: a grown-up, in their own words. kid: the same soul as a child. fact: what the chart keeps
import {tale, role} from './tale.js';
const M = tale.main, each = k => Object.fromEntries(M.order.map(n => [n, role(n)[k]]));
export const EIGHT = each('course');
// The Great Storage: what each of the eight says there. yes: ready to wake and steer. no: not ready. turn: how they turn the wheel. wake, stay: their choice once everybody is safe
export const CHOICE = each('choice');
export const NAMES8 = Object.keys(EIGHT);
export const fresh = () => ({on: false, got: [], there: false, calm: false, hushed: false, saved: null, ended: false}); // calm: the server room of the Storage Ship has been quieted and mended
// on: the bridge has asked for the course. there: they have seen the Great Storage. saved: who turned the wheel
export function clean(o) { const s = fresh(); if (!o || typeof o !== 'object') return s; s.on = o.on === true; if (s.on) s.got = [...new Set(Array.isArray(o.got) ? o.got.slice(0, 20) : [])].filter(n => typeof n === 'string' && NAMES8.includes(n)); if (whole(s)) { s.there = o.there === true; if (s.there && typeof o.saved === 'string' && o.saved.length <= 26) s.saved = o.saved; s.ended = !!s.saved && o.ended === true; s.calm = o.calm === true || !!s.saved; s.hushed = !s.calm && o.hushed === true; /* the Mother is beaten, and nobody has mended the room yet */ } return s; }
export const whole = s => s.got.length === NAMES8.length;
export const wants = (s, n) => s.on && NAMES8.includes(n) && !s.got.includes(n);
export const LATER = M.later;
const luck = t => { let h = 23; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 2246822519); return ((h ^ h >>> 16) >>> 0) % 100; };
export function chooses(n, {life, like, me, mate, light}) { // once everybody is safe: what somebody wants for themselves. like: how they feel about the player. me: is the player awake? mate: awake, light or null. light: children of light they'd leave behind
  if (mate) return mate === 'awake'; if (light) return false; if (like >= 50) return me; return luck(n + life) < 50; // love first, then children, then friendship, then who they are
}
export const swell = s => s.saved ? -.35 : s.got.length / NAMES8.length; // how far the sun has grown, 0 to 1. It follows the story, never the clock

// The main quest: the stranded one's story from the first question to the end. It's worked out from what has really happened, so every save is in the right place. It never says what comes next
export const MAIN = M.title, PARTS = M.parts.map(p => p.name);
export const part = ({done, keys, ship, saga}) => saga.ended ? 6 : saga.saved ? 5 : whole(saga) ? 4 : ship.on ? 3 : ship.seen || keys.open ? 2 : done ? 1 : 0;
export function tells(i, k, s, again) { // k: what the lead is right now, me, kid, star or here. again: in another life than the first
  if (i > 5) return M.ended; const t = M.parts[i].says, is = [k, k === 'me' ? 'me' : again ? 'again' : '', k, s.on ? 'asked' : '', s.calm ? 'calm' : s.there ? 'there' : '', s.saved ? 'saved' : ''][i];
  return (Object.hasOwn(t, is) ? t[is] : t.other).replace('{saved}', () => s.saved);
}
