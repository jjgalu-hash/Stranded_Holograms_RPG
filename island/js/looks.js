// Looks: whole drawings with new colors for hair, skin and clothes. Figures are never cut up and joined, so nothing can mismatch.
import {FOLK} from './folk.js';
import {PART, find, paint, hex, lab, fromLab} from './parts.js';
// the colors each figure was drawn with (measured by parts.js)
export const DRAWN = {...Object.fromEntries(Object.entries(FOLK).map(([k, f]) => [k, f.drawn])),
  '*Prinly': {hair: '#d9c08c',skin: '#e0ab8a',top: '#3c5a34',bottom: '#4b4230',shoes: '#4a3526'},
  Kira: {hair: '#130f10',skin: '#b57a57',top: '#161317',shoes: '#16191c'},
  Lysandra: {hair: '#928d8c',skin: '#b17a56',top: '#1e3c47',bottom: '#0d1920',shoes: '#263335'},
  Julius: {hair: '#603e2c',skin: '#b16f4c',top: '#0044af',bottom: '#334761',shoes: '#775f45'},
  Shizuka: {hair: '#131416',skin: '#bd805d',top: '#1b1c1d',shoes: '#25221e'},
  Jimbo: {hair: '#2a1806',skin: '#b97e5a',top: '#8b2904',bottom: '#3d3014',shoes: '#302110'},
  MaryAnn: {hair: '#3b2d24',skin: '#be8261',top: '#87a7c9',bottom: '#272928'},
  Mike: {hair: '#402718',skin: '#c98658',top: '#e5dcd8',bottom: '#172633',shoes: '#d5ccbf'},
  Steven: {hair: '#382821',skin: '#be7951',top: '#e8ddd6',bottom: '#2b3a4f',shoes: '#6d5439'}};
export const KEYS = ['hair', 'skin', 'top', 'bottom', 'shoes'], LABEL = {hair: 'Hair', skin: 'Skin', top: 'Top', bottom: 'Trousers', shoes: 'Shoes'};
export const HAIR = ['#1c1613', '#3b2417', '#6b3f22', '#a5602f', '#d0a058', '#e6cc93', '#b3462a', '#8d8f94', '#e9e6df', '#5a3b8f', '#2f7f86', '#d67aa6'], SKIN = ['#efc6a6', '#e2b08c', '#cf9468', '#b07a50', '#8c5a3a', '#6b4027', '#4a2c1c'], CLOTH = ['#23262b', '#e9e4d8', '#3a4a6b', '#3f7fbf', '#2f7f86', '#4f9a68', '#8a9a4a', '#e0b040', '#cf7a3a', '#b8433a', '#c86a90', '#6a4a8a', '#7a5a40', '#8d9096'];
const HEX = /^#[0-9a-f]{6}$/;
export function coat(v) { const o = {}; if (v && typeof v === 'object') for (const k of KEYS) if (Object.hasOwn(v, k) && typeof v[k] === 'string' && HEX.test(v[k])) o[k] = v[k]; return Object.keys(o).length ? o : null; } // from a save: only plain colors come through
const any = l => l[Math.floor(Math.random() * l.length)], enc = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)), dec = v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
export const light = h => lab(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)))[0]; // how light a color is, 0 to 100
export const toHex = c => '#' + c.map(v => enc(v).toString(16).padStart(2, '0')).join('');
export const blend = (a, b, t) => { const q = h => lab(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))), A = q(a), B = q(b); return toHex(fromLab(A.map((v, i) => v + (B[i] - v) * t))); };
const shade = (h, by) => { const [L, a, b] = lab(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))); return toHex(fromLab([Math.max(12, Math.min(92, L + by)), a, b])); };
export function random() { return {hair: any(HAIR.slice(0, 9)), skin: any(SKIN), top: any(CLOTH), bottom: any(CLOTH), shoes: any([CLOTH[0], CLOTH[1], CLOTH[12], CLOTH[13]])}; }
// a and b: the colors two people really have. The mix has hair from one or in between, skin in between, and clothes both would like
export function mix(a, b) {
  const o = {}, either = k => (Math.random() < .5 ? a[k] || b[k] : b[k] || a[k]); if (a.hair && b.hair) o.hair = Math.random() < .3 ? blend(a.hair, b.hair, .5) : either('hair'); else if (either('hair')) o.hair = either('hair');
  if (a.skin && b.skin) o.skin = shade(blend(a.skin, b.skin, .3 + Math.random() * .4), (Math.random() - .5) * 5); /* between the parents, and a little different for every child */ else if (either('skin')) o.skin = either('skin');
  const loved = [a.top, b.top, a.bottom, b.bottom].filter(Boolean); if (loved.length) { o.top = any(loved); o.bottom = any(loved.filter(c => c !== o.top).concat(o.top).slice(0, 3)); } if (either('shoes')) o.shoes = either('shoes'); return o;
}
export const worn = (drawn, c) => ({...drawn, ...c}); // what somebody looks like now

/* ---------- where the parts are in a sheet ---------- */
const box = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', {willReadFrequently: true})]; };
export async function read(src) { const im = new Image(); im.src = src; await im.decode(); const [, x] = box(im.width, im.height); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, im.width, im.height).data, m = new Uint8Array(im.width * im.height); for (let i = 0; i < m.length; i++) m[i] = Math.round(d[i * 4] / 40); return {m, w: im.width, h: im.height}; }
export function measure(sheet) { // a sheet made in this browser: one column of eight views
  const w = sheet.width, h = sheet.height / 8, x = sheet.getContext('2d'), tiles = Array.from({length: 8}, (_, r) => ({d: x.getImageData(0, r * h, w, h).data, w, h, back: r >= 3 && r <= 5, side: r === 2 || r === 6, dir: r < 4 ? 1 : -1})), g = find(tiles), m = new Uint8Array(w * h * 8), of = {};
  g.maps.forEach((t, r) => m.set(t, r * w * h)); for (const k in g.of) if (g.of[k]) of[k] = toHex(fromLab(g.of[k])); return {parts: {m, w, h: h * 8}, of};
}
// one figure from a sheet, in its new colors
export function figure(image, cols, view, col, parts, drawn, coat) {
  const w = Math.round(image.width / cols), h = Math.round(image.height / 8), [c, x] = box(w, h); x.drawImage(image, col * image.width / cols, view * image.height / 8, image.width / cols, image.height / 8, 0, 0, w, h); if (!coat || !parts) return c;
  const from = [], to = []; for (const k of KEYS) if (coat[k] && drawn[k]) { from[PART[k]] = hex(drawn[k]); to[PART[k]] = hex(coat[k]); } const d = x.getImageData(0, 0, w, h), p = d.data, X = parts.w / cols, Y = parts.h / 8;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const q = (j * w + i) * 4; if (!p[q + 3]) continue; const k = parts.m[Math.floor(view * Y + (j + .5) / h * Y) * parts.w + Math.floor(col * X + (i + .5) / w * X)]; if (!k || !to[k]) continue; const v = paint([dec(p[q]), dec(p[q + 1]), dec(p[q + 2])], k, from[k], to[k]); p[q] = enc(v[0]); p[q + 1] = enc(v[1]); p[q + 2] = enc(v[2]); }
  x.putImageData(d, 0, 0); return c;
}
