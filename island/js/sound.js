// Music that goes with the place, and the sound effects. Nothing makes a sound before the first click, tap or key: browsers don't allow it.
import {RPGAudioFX} from './effects.js';
const TRACKS = {village: ['village-1', 'village-2', 'village-3'], forest: ['forest-1'], dungeon: ['dungeon-1'], ship: ['ship-1', 'ship-2']};
const KEY = 'bigbangbuilder-sound', FADE = 2.5, GAP = 4; // seconds: one track into another, and the quiet between two
export const level = {music: 20, effects: 50}; // what the sliders say, 0 to 100. It belongs to this browser, not to the island
try { const o = JSON.parse(localStorage.getItem(KEY)); for (const k in level) if (Number.isFinite(o?.[k])) level[k] = Math.min(100, Math.max(0, o[k])); if (o && !o.v && o.music === 35) level.music = 20; /* 35 was the default before: whoever never moved it gets the new one */ } catch (e) { }
const loud = v => (v / 100) ** 2; // ears hear steps, not amounts, so the quiet half of the slider really is quiet
let ctx = null, fx = null, bus = {}, decks = [], on = null, place = 'village', rest = 0, turn = {}, files = new Map(), wish = 0;
export function set(kind, v) { const was = level[kind]; level[kind] = Math.min(100, Math.max(0, Math.round(v))); if (ctx) bus[kind].gain.setTargetAtTime(loud(level[kind]), ctx.currentTime, .05); if (kind === 'music' && !was && level.music) rest = 0; try { localStorage.setItem(KEY, JSON.stringify({...level, v: 2})); } catch (e) { } }

const HUSH = () => { const b = new Uint8Array(44 + 800).fill(128), d = new DataView(b.buffer), w = (at, s) => { for (let i = 0; i < s.length; i++) b[at + i] = s.charCodeAt(i); }; w(0, 'RIFF'); d.setUint32(4, 836, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, 800, true); return URL.createObjectURL(new Blob([b], {type: 'audio/wav'})); }; // a tenth of a second of nothing
function wake() { // the first touch. Both players start inside it, because phones only let those play later
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => { }); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { ctx = new C(); } catch (e) { return; }
  for (const k in level) { bus[k] = ctx.createGain(); bus[k].gain.value = loud(level[k]); bus[k].connect(ctx.destination); } fx = new RPGAudioFX(ctx, bus.effects); const hush = HUSH();
  decks = [0, 1].map(() => { const a = new Audio(), g = ctx.createGain(); a.src = hush; g.gain.value = 0; ctx.createMediaElementSource(a).connect(g).connect(bus.music); a.play().catch(() => { }); return {a, g}; }); ctx.resume().catch(() => { });
}
for (const e of ['pointerup', 'touchend', 'keydown', 'click']) addEventListener(e, wake, true);
document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) { decks.forEach(d => d.a.pause()); ctx.suspend().catch(() => { }); } else { ctx.resume().catch(() => { }); if (on) on.a.play().catch(() => { }); } }); // silent while nobody is looking

const load = n => { if (!files.has(n)) files.set(n, fetch(new URL(`../music/${n}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw Error(r.status); return r.blob(); }).then(b => URL.createObjectURL(new Blob([b], {type: 'audio/mpeg'})))); return files.get(n).catch(e => { files.delete(n); throw e; }); };
const quiet = d => { d.g.gain.cancelScheduledValues(ctx.currentTime); d.g.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4); clearTimeout(d.stop); d.stop = setTimeout(() => { if (on !== d) d.a.pause(); }, FADE * 1000); };
async function next() { // the next track for this place. A file is only fetched when its turn comes
  const my = ++wish, l = TRACKS[place], i = turn[place] = place in turn ? (turn[place] + 1) % l.length : place === 'village' ? 0 : Math.floor(Math.random() * l.length); if (on) quiet(on); on = null; rest = 1e9;
  try { const url = await load(l[i]); if (my !== wish) return; const d = decks.find(d => d.a.paused || d.a.ended) || decks[0]; clearTimeout(d.stop); d.a.src = url; d.name = l[i]; d.a.currentTime = 0; d.a.onended = () => { if (on === d) { on = null; rest = GAP; } }; on = d; if (!document.hidden) await d.a.play(); d.g.gain.cancelScheduledValues(ctx.currentTime); d.g.gain.setTargetAtTime(1, ctx.currentTime, FADE / 4); }
  catch (e) { if (my === wish) { on = null; rest = 30; } } // no music is fine too
}
let bird = 6;
export function tick(dt, where, outside) { // where: village, forest, dungeon or ship
  if (!ctx) { place = where; return; } if (where !== place) { place = where; rest = 0; if (level.music) next(); else if (on) { quiet(on); on = null; } }
  if (!on && level.music > 0 && (rest -= dt) <= 0) next();
  if (outside && (bird -= dt) < 0) { bird = (where === 'forest' ? 4 : 9) + Math.random() * 14; play('birdCall', .15 + Math.random() * .3); }
}
export function note(freq, secs, vol = .5) { // one sung note, for the karaoke
  if (!ctx || ctx.state !== 'running' || !level.effects) return; const t = ctx.currentTime, g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * .5, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + secs + .12); g.connect(bus.effects); for (const [k, type, v] of [[1, 'triangle', 1], [2, 'sine', .35]]) { const o = ctx.createOscillator(), q = ctx.createGain(); o.type = type; o.frequency.value = freq * k; q.gain.value = v; o.connect(q).connect(g); o.start(t); o.stop(t + secs + .15); } setTimeout(() => g.disconnect(), (secs + 1) * 1000);
}
export function pop(high = 0, vol = .5) { // a soap bubble, the other way round: somebody new is here. high: 0 to 1
  if (!ctx || ctx.state !== 'running' || !level.effects) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = 300 + 260 * high; o.type = 'sine'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.6, t + .07); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + .13); o.connect(g).connect(bus.effects); o.start(t); o.stop(t + .15); setTimeout(() => g.disconnect(), 400);
}
export const chord = (l, gap = .11, secs = .22, vol = .3) => l.forEach((f, i) => setTimeout(() => note(f, secs, vol), i * gap * 1000)); // a few notes, one after the other
const last = {};
export function play(name, vol = 1, ...args) { // one of Gemini's effects, near (1) or far away (0)
  if (!ctx || ctx.state !== 'running' || !level.effects || vol < .02) return; const t = ctx.currentTime; if (t - (last[name] ?? -9) < .05) return; last[name] = t;
  const g = ctx.createGain(); g.gain.value = Math.min(1, vol); g.connect(bus.effects); fx.master = g; try { fx[name](...args); } catch (e) { } fx.master = bus.effects; setTimeout(() => g.disconnect(), 3000);
}
export const state = () => ({ctx: ctx?.state, place, playing: on?.name || '', at: on?.a.currentTime || 0, music: ctx ? bus.music.gain.value : 0, last: Object.keys(last)});
