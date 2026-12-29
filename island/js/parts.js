// Which part of a figure is hair, skin, top, trousers or shoes. Works on whole drawings, so a new color always covers the whole part, in every view.
export const PART = {hair: 1, skin: 2, top: 3, bottom: 4, shoes: 5};
const f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, lin = Array.from({length: 256}, (_, i) => { const v = i / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
export function lab(r, g, b) { r = lin[r]; g = lin[g]; b = lin[b]; const y = f(.2126 * r + .7152 * g + .0722 * b), x = f((.4124 * r + .3576 * g + .1805 * b) / .9505), z = f((.0193 * r + .1192 * g + .9505 * b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }
const mid = l => { l.sort((a, b) => a - b); return l[l.length >> 1] || 0; }, median = l => l.length ? [0, 1, 2].map(i => mid(l.map(p => p[i]))) : null;
const far = (a, b, w = .5) => Math.hypot((a[0] - b[0]) * w, a[1] - b[1], a[2] - b[2]); // brightness counts less than color, because of shadows
// tiles: [{d: rgba bytes, w, h, back}], the first one must be a front view. hint: what a drawing needs to be told, if anything
export function find(tiles, hint) {
  const auto = !hint; hint = {...hint};
  const T = tiles.map(t => { const n = t.w * t.h, L = new Float32Array(n * 3); let top = t.h, low = 0; for (let i = 0; i < n; i++) if (t.d[i * 4 + 3] > 100) { const y = i / t.w | 0; if (y < top) top = y; low = y; const c = lab(t.d[i * 4], t.d[i * 4 + 1], t.d[i * 4 + 2]); L[i * 3] = c[0]; L[i * 3 + 1] = c[1]; L[i * 3 + 2] = c[2]; } else L[i * 3] = -1; let s = 0, m = 0; for (let y = top; y < top + (low - top) * .12; y++) for (let x = 0; x < t.w; x++) if (L[(y * t.w + x) * 3] >= 0) { s++; m += x; } return {...t, L, top, H: Math.max(1, low - top), head: m / (s || 1)}; });
  const take = (t, y0, y1, half, ok = () => true) => { const out = []; for (let y = Math.round(t.top + y0 * t.H); y < t.top + y1 * t.H; y++) for (let x = Math.max(0, Math.round(t.head - half * t.H)); x < Math.min(t.w, t.head + half * t.H); x++) { const i = (y * t.w + x) * 3; if (t.L[i] >= 0) { const p = [t.L[i], t.L[i + 1], t.L[i + 2]]; if (ok(p)) out.push(p); } } return out; };
  const F = T[0], warm = p => p[1] > 4 && p[2] > 6 && p[0] > 22, skin = hint.skin || median(take(F, hint.face?.[0] ?? .07, hint.face?.[1] ?? .125, .03, warm)) || [65, 15, 20], hair = hint.hair || median(T.filter(t => t.back).concat(F).flatMap(t => take(t, .015, .05, .025))) || [20, 2, 2];
  const waist = hint.waist || .47, notSkin = p => far(p, skin, .35) > 14, upper = median(take(F, .24, waist - .08, .05, notSkin)) || [50, 0, 0], lower = median(take(F, waist + .09, .8, .06, notSkin)) || [30, 0, 0], differ = far(upper, lower, .6) > 12, foot = hint.foot || .925;
  const main = l => { const c = palette(l, 4), k = c.map(() => 0); for (const p of l) { let b = 0; for (let j = 1; j < c.length; j++) if (far(p, c[j], 1) < far(p, c[b], 1)) b = j; k[b]++; } return c[k.indexOf(Math.max(...k))]; }; // the color that covers most of it
  const some = (y0, y1, half) => [F, ...T.filter(t => t.back).slice(0, 2)].flatMap(t => take(t, y0, y1, half, notSkin)), palT = hint.top ? [hint.top] : palette(some(.2, waist - .1, .2), 4), palB = hint.bottom ? [hint.bottom] : palette(some(waist + .1, .85, .15), 3), near = (p, l) => l.reduce((m, q) => Math.min(m, far(p, q, .7)), 99);
  const soles = median(take(F, .95, .995, .15)) || lower, bare = far(soles, skin, .35) < 9;
  const angle = Math.atan2(skin[2], skin[1]), rich = Math.hypot(skin[1], skin[2]);
  const fleshy = p => Math.abs(Math.atan2(p[2], p[1]) - angle) < .42 && Math.hypot(p[1], p[2]) > rich * .42 && p[0] > skin[0] * .42 && p[0] < 97, share = (y0, y1, half) => { const l = take(F, y0, y1, half); return l.filter(fleshy).length / (l.length || 1); };
  if (auto) { // nobody has looked at this drawing, so guess what is special about it
    const spots = share(.22, .4, .06); if (spots > .06 && spots < .6) { hint.rich = .85; hint.print = .075; }
    const legs = share(.62, .88, .15); if (legs > .2) { hint.legs = .88; for (let y = .86; y > .5; y -= .02) if (share(y, y + .02, .15) > .12) hint.legs = y; }
    const B = T.find(t => t.back), wide = (a, b) => { let m = 0; for (let y = Math.round(B.top + a * B.H); y < B.top + b * B.H; y++) { let n = 0; for (let x = 0; x < B.w; x++) if (B.L[(y * B.w + x) * 3] >= 0) n++; m = Math.max(m, n); } return m; };
    if (B && far(hair, upper, .8) < 14 && wide(.125, .14) > wide(.05, .08) * .85) hint.long = [.17, .38, .28]; hint.wide ||= .075; if (far(upper, lower, .6) < 6) hint.one = 1;
  }
  const maps = T.map(t => { const {w, h, L, top, H} = t, n = w * h, out = new Uint8Array(n), long = hint.long ? (t.back ? hint.long[1] : t.side && hint.long[2] || hint.long[0]) : .2, lock = x => .5 * Math.sin(x * 31) + .3 * Math.sin(x * 73 + 1) + .2 * Math.sin(x * 131 + 2); // long hair ends in locks, not in a straight line
    for (let i = 0; i < n; i++) { if (L[i * 3] < 0) continue; const p = [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]], y = ((i / w | 0) - top) / H, c = Math.hypot(p[1], p[2]), turn = Math.abs(Math.atan2(Math.sin(Math.atan2(p[2], p[1]) - angle), Math.cos(Math.atan2(p[2], p[1]) - angle)));
      const flesh = turn < .42 && c > rich * (y > .2 && hint.rich || .42) && p[0] > skin[0] * .42 && p[0] < 97, dh = far(p, hair, .8), ds = far(p, skin, .8);
      if (y > (hint.brow || .055) && !(auto && y < .078 && dh < 10) && y < (hint.chin || .15) && !t.back && !t.side && Math.abs(i % w - t.head) < (hint.cheek || .034) * H) out[i] = flesh || ds < dh ? PART.skin : 0; // eyes, brows, glasses and beards stay as drawn
      else if (y < .125) out[i] = dh < ds * (hint.hairy || .9) || y < .03 ? PART.hair : flesh ? PART.skin : dh < 22 ? PART.hair : y < .1 ? 0 : PART.top;
      else if (hint.collar && y < hint.collar) out[i] = dh < ds ? PART.hair : PART.skin;
      else if (y < .17) { const du = near(p, palT); out[i] = flesh || ds < Math.min(dh, du) ? PART.skin : dh < du || y < long && dh < 12 ? PART.hair : PART.top; }
      else if (y < long + lock((i % w - t.head) / H * 2) * (hint.locks ?? .02) && dh < 16 && dh < ds && (t.back || t.side || Math.abs(i % w - t.head) > .03 * H) && (t.side && t.dir ? (i % w - t.head) * t.dir > (hint.behind ?? 0) * H && y < .16 + Math.abs(i % w - t.head) / H * 1.9 : Math.abs(i % w - t.head) < (hint.wide || .1) * H)) out[i] = PART.hair;
      else if (flesh && far(p, skin, .3) < 26 && !(y > foot && !bare)) out[i] = PART.skin;
      else if (y > foot) out[i] = auto && y < .972 && near(p, palB) + 4 < far(p, soles, .7) ? PART.bottom : PART.shoes;
      else if (y > .78 && !bare && !hint.one && far(p, soles, .7) + 6 < near(p, palB)) out[i] = PART.shoes; // a foot that is lifted in a step
      else if (y < waist - .12) out[i] = PART.top; else if (y > waist + .12) out[i] = PART.bottom;
      else out[i] = differ ? near(p, palT) + (y - waist) * 80 < near(p, palB) ? PART.top : PART.bottom : y < waist ? PART.top : PART.bottom; }
    if (hint.print && !t.side) for (let i = 0; i < n; i++) { const y = ((i / w | 0) - top) / H; if (out[i] === PART.skin && y > .22 && y < .46 && Math.abs(i % w - t.head) < hint.print * H) out[i] = PART.top; }
    if (hint.one) for (let i = 0; i < n; i++) if (out[i] === PART.bottom && ((i / w | 0) - top) / H < (hint.legs || 1)) out[i] = PART.top;
    if (hint.legs) for (let i = 0; i < n; i++) if (out[i] === PART.bottom && ((i / w | 0) - top) / H > hint.legs) out[i] = PART.skin;
    return islands(tidy(out, w, h, 3), t, bare); });
  return {maps, of: {hair, skin, top: hint.main || main(some(.2, waist - .1, .2)), bottom: hint.one ? null : hint.bottom || main(some(waist + .1, .85, .15)), shoes: median(take(F, .95, 1, .12)) || lower}};
}
function palette(l, k) { // the few colors that a piece of clothing really has
  if (!l.length) return [[50, 0, 0]]; let c = Array.from({length: k}, (_, i) => [...l[Math.floor((i + .5) / k * l.length)]]); for (let q = 0; q < 8; q++) { const g = c.map(() => [0, 0, 0, 0]); for (let i = 0; i < l.length; i += 3) { let b = 0; for (let j = 1; j < k; j++) if (far(l[i], c[j], 1) < far(l[i], c[b], 1)) b = j; for (let a = 0; a < 3; a++) g[b][a] += l[i][a]; g[b][3]++; } c = c.map((o, j) => g[j][3] ? g[j].slice(0, 3).map(v => v / g[j][3]) : o); } return c;
}
function islands(m, {w, h, top, H, head}, bare) { // prints on a shirt and brown shoes can look like skin: real skin reaches the outline or is large
  const seen = new Uint8Array(m.length), st = []; for (let s = 0; s < m.length; s++) if (m[s] === PART.skin && !seen[s]) { const l = []; let edge = 0, hi = h, lo = 0, near = {}; st.push(s); seen[s] = 1; while (st.length) { const i = st.pop(), y = i / w | 0; l.push(i); hi = Math.min(hi, y); lo = Math.max(lo, y); for (const o of [i - 1, i + 1, i - w, i + w]) if (m[o] === PART.skin) { if (!seen[o]) { seen[o] = 1; st.push(o); } } else if (!m[o]) edge++; else near[m[o]] = (near[m[o]] || 0) + 1; }
    const a = (hi - top) / H, b = (lo - top) / H, most = +Object.entries(near).sort((p, q) => q[1] - p[1])[0]?.[0]; let to = 0; if (a > .72 && !bare) to = PART.shoes; else if (a > .13 && b < .5 && most && (edge < 4 && l.length < H * H * .012 || l.length < H * H * .0012)) to = most; if (to) for (const i of l) m[i] = to; }
  // small patches of trousers inside a shirt, or of a shirt inside hair, belong to what is around them
  seen.fill(0); for (let s = 0; s < m.length; s++) if (m[s] && m[s] !== PART.skin && !seen[s]) { const k = m[s], l = [], by = {}; st.push(s); seen[s] = 1; while (st.length) { const i = st.pop(); l.push(i); for (const o of [i - 1, i + 1, i - w, i + w]) if (m[o] === k) { if (!seen[o]) { seen[o] = 1; st.push(o); } } else if (m[o]) by[m[o]] = (by[m[o]] || 0) + 1; }
    const most = Object.entries(by).sort((p, q) => q[1] - p[1])[0]; if (most && l.length < H * H * .0035 && +most[0] !== PART.skin && k !== PART.shoes) for (const i of l) m[i] = +most[0]; }
  return m;
}
export function tidy(m, w, h, times) { // every spot goes with most of its neighbors, so there are no specks
  for (let q = 0; q < times; q++) { const o = m.slice(), n = new Uint8Array(6); for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x; if (!m[i]) continue; n.fill(0); for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) n[m[i + a * w + b]]++; let k = m[i]; for (let j = 1; j < 6; j++) if (n[j] > n[k] + 1) k = j; o[i] = k; } m = o; } return m;
}

/* ---------- new colors for whole parts. The same sums as in the hologram's shader (people.js) ---------- */
const back = t => t > .20689 ? t ** 3 : (t - 16 / 116) / 7.787;
export function fromLab([L, a, b]) { const y = (L + 16) / 116, X = back(y + a / 500) * .9505, Y = back(y), Z = back(y - b / 200) * 1.089; return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map(v => Math.max(0, Math.min(1, v))); }
export const hex = h => [1, 3, 5].map(i => lin[parseInt(h.slice(i, i + 2), 16)]);
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
export function paint(c, part, from, to) { // all in linear light. from: the part's usual color, to: the new one
  if (part === PART.skin) return c.map((v, i) => { const k = Math.min(3, (to[i] + .004) / (from[i] + .004)); return Math.min(1, Math.min(v, from[i]) * k + Math.max(0, v - from[i]) * Math.min(k, .8)); });
  const L0 = Math.max(.006, lum(from)), L = lum(c), t = L / L0, g = .5 + .5 * Math.min(1, L0 / .15), s = t < 1 ? t ** g : 1 + .22 * Math.log(t), shine = Math.max(0, L - L0 * 3 - .02) * .7, out = to.map(v => Math.min(1, (v + .003) * s + shine)); if (part === PART.hair) return out;
  const q = c.map(Math.sqrt), p = from.map(v => Math.sqrt(v * t)), d = Math.hypot(q[0] - q[1] - p[0] + p[1], q[2] - q[1] - p[2] + p[1]), own = Math.hypot(p[0] - p[1], p[2] - p[1]), k = Math.max(0, Math.min(1, (d - .12 - own * .55) / .1)); return out.map((v, i) => v + (c[i] - v) * k); // prints and trims keep their own color
}
