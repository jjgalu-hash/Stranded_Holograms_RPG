// Making a new person: a picture of five views on green goes in, a hologram comes out. It all happens in the player's own browser.
export const TW = 240, TH = 416, TALL = 366, FOOT = 400; // tile size, figure height, row the feet stand on
const VIEWS = ['Front', 'Front, turned', 'Side', 'Back, turned', 'Back'];
const ROWS = [[0, 0], [1, 1], [2, 1], [3, 1], [4, 0], [3, 0], [2, 0], [1, 0]]; // game view → [picture, mirrored] when the turned views look right
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', {willReadFrequently: true})]; };

export const okName = (n, taken) => !/^[\p{L}\p{N}][\p{L}\p{N} '’-]{0,19}$/u.test(n) ? 'Use letters, numbers, spaces or dashes, up to 20 of them' : n in {} || /^newcomer$/i.test(n) || taken.some(t => t.toLowerCase() === n.toLowerCase()) ? 'That name is taken' : null;
const SHEET = `One adult character, full body from head to shoes, shown five times in a single row, all the same height: 1. front view, 2. front three-quarter view, 3. side view, 4. back three-quarter view, 5. back view. Views 2, 3 and 4 are all turned toward the left side of the picture. Relaxed standing pose, arms slightly away from the body, feet on the same line, clear empty gaps between the figures. Stylized 3D animated-film look, soft even studio light, exactly the same face, outfit and proportions in every view. Flat solid pure green background (#00FF00), no shadows, no floor, no text, no props, and nothing green on the character. Fully clothed and suitable for all ages. Wide 16:9 image.`;
const tidy = t => t.replace(/[.\s]+$/, ''); // what a picture maker is told. kind: new, mix (two people from the saved picture) or change (one of them)
export const prompt = (name, about, kind = 'new', a = '', b = '') => (kind === 'mix' ? `The attached picture shows two people: ${a} in the top row and ${b} in the bottom row, each from five sides. Draw a character turnaround sheet of a new, unique person, ${name || 'a new character'}, who looks like the grown-up child of these two: blend their faces, hair, skin and build, and give them their own outfit that borrows from both${about ? ': ' + tidy(about) : ''}. ` : kind === 'change' ? `The attached picture shows ${a} from five sides. Draw a new character turnaround sheet of the same person with the same face and build, but with these changes: ${tidy(about) || 'a new hairstyle and new clothes'}. ` : `Character turnaround sheet of ${name || 'a new character'}${about ? ': ' + tidy(about) : ''}. `) + SHEET;

/* ---------- from a picture to five cut-out figures ---------- */
export async function cut(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPG or WebP picture.'); if (file.size > 25e6) throw new Error('That picture is too big. Keep it under 25 MB.');
  let im; try { im = await createImageBitmap(file); } catch (e) { throw new Error('That picture could not be opened.'); }
  if (im.width < 500 || im.height < 200) throw new Error('That picture is too small. It needs all five figures, at least 500 pixels wide.');
  const k = Math.min(1, 2400 / im.width, 1600 / im.height), W = Math.round(im.width * k), H = Math.round(im.height * k), [c, x] = canvas(W, H); x.drawImage(im, 0, 0, W, H); im.close();
  const d = x.getImageData(0, 0, W, H), p = d.data, edge = [[], [], []];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i += j < 4 || j >= H - 4 || i < 3 || i >= W - 4 ? 1 : W - 4 - i) for (let q = 0; q < 3; q++) edge[q].push(p[(j * W + i) * 4 + q]);
  const [r, g, b] = edge.map(e => e.sort((a, b) => a - b)[e.length >> 1]), spare = g - Math.max(r, b); if (spare < 60) throw new Error('The background needs to be flat green. Ask Grok for a “flat solid pure green background”.');
  for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 2]), over = p[i + 1] - m; p[i + 3] = 255 * (1 - Math.min(1, Math.max(0, (over / spare - .12) / .6))); p[i + 1] = Math.min(p[i + 1], m + 8); }
  // keep only real figures: drop specks
  const lab = new Int32Array(W * H), size = [0], stack = new Int32Array(W * H); let n = 0;
  for (let s = 0; s < W * H; s++) if (!lab[s] && p[s * 4 + 3] > 76) { let t = 0, a = 0; stack[t++] = s; lab[s] = ++n; while (t) { const q = stack[--t], X = q % W; a++; for (const o of [X ? q - 1 : -1, X < W - 1 ? q + 1 : -1, q - W, q + W]) if (o >= 0 && o < W * H && !lab[o] && p[o * 4 + 3] > 76) { lab[o] = n; stack[t++] = o; } } size.push(a); }
  const big = size.reduce((a, b) => Math.max(a, b), 0) * .004; for (let s = 0; s < W * H; s++) { const l = lab[s]; if (l ? size[l] <= big : ![s - 1, s + 1, s - W, s + W, s - 2, s + 2, s - 2 * W, s + 2 * W].some(o => size[lab[o]] > big)) p[s * 4 + 3] = 0; }
  x.putImageData(d, 0, 0);
  // find the five figures by the gaps between them
  const col = new Float64Array(W), on = []; for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) if (p[(j * W + i) * 4 + 3] > 90) col[i]++;
  for (let i = 0, s = -1; i <= W; i++) { if (i < W && col[i]) { if (s < 0) s = i; } else if (s >= 0) { on.push([s, i]); s = -1; } }
  let touching = false; while (on.length > 5) { let q = 0; for (let i = 1; i < on.length - 1; i++) if (on[i + 1][0] - on[i][1] < on[q + 1][0] - on[q][1]) q = i; on[q][1] = on.splice(q + 1, 1)[0][1]; }
  while (on.length && on.length < 5) { let q = 0; on.forEach(([l, r], i) => { if (r - l > on[q][1] - on[q][0]) q = i; }); const [l, r] = on[q], w = r - l; if (w < 40) break; let m = l + (w >> 2); for (let i = m; i < r - (w >> 2); i++) if (col[i] < col[m]) m = i; on.splice(q, 1, [l, m], [m, r]); touching = true; }
  if (on.length !== 5) throw new Error('I need five figures side by side in one picture.');
  const tiles = on.map(([l, r]) => { // feet on the platform, body over the middle
    let top = H, low = 0, sum = 0, mid = 0; for (let j = 0; j < H; j++) for (let i = l; i < r; i++) if (p[(j * W + i) * 4 + 3] > 90) { top = Math.min(top, j); low = Math.max(low, j + 1); }
    for (let j = top; j < top + (low - top) * .55; j++) for (let i = l; i < r; i++) { const a = p[(j * W + i) * 4 + 3]; sum += a; mid += a * (i + .5 - l); }
    const s = TALL / (low - top), [t, y] = canvas(TW, TH); let src = c, sx = l, sy = top, sw = r - l, sh = low - top, now = s; y.imageSmoothingQuality = 'high';
    while (now < .5) { const [h, z] = canvas(Math.max(1, sw >> 1), Math.max(1, sh >> 1)); z.imageSmoothingQuality = 'high'; z.drawImage(src, sx, sy, sw, sh, 0, 0, h.width, h.height); src = h; sx = sy = 0; sw = h.width; sh = h.height; now *= 2; } // halve in steps, so fine detail doesn't sparkle
    y.drawImage(src, sx, sy, sw, sh, TW / 2 - mid / sum * s, FOOT - TALL, (r - l) * s, TALL); return t;
  });
  const wide = Math.max(...on.map(([l, r]) => r - l)), tall = on.map(([l, r]) => r - l); return {tiles, warn: touching ? 'Some figures touch each other, so check the edges.' : wide > 3.2 * Math.min(...tall) ? 'One figure is much wider than the others. Check that these are five separate views.' : ''};
}

/* ---------- from five figures to a sheet the game can show ---------- */
export function bake(tiles, left) { // left: the turned views look left. One column, eight directions
  const [c, x] = canvas(TW, TH * 8), [r, y] = canvas(TW, TH * 8);
  ROWS.forEach(([v, m], i) => { x.save(); x.translate(0, i * TH); if ((v > 0 && v < 4) && (left ? !m : m)) { x.translate(TW, 0); x.scale(-1, 1); } x.drawImage(tiles[v], 0, 0, TW, TH); x.restore(); });
  const d = x.getImageData(0, 0, TW, TH * 8), N = TW * TH * 8; let a = new Float32Array(N), b = new Float32Array(N); for (let i = 0; i < N; i++) a[i] = d.data[i * 4 + 3] / 255;
  const flat = a.slice(), R = 4; for (let pass = 0; pass < 3; pass++) for (const [step, len, other] of [[1, TW, TH * 8], [TW, TH * 8, TW]]) { for (let o = 0; o < other; o++) { const s = o * (step === 1 ? TW : 1); let t = 0; for (let i = -R; i < len + R; i++) { if (i + R < len) t += a[s + (i + R) * step]; if (i - R - 1 >= 0) t -= a[s + (i - R - 1) * step]; if (i >= 0 && i < len) b[s + i * step] = t / (2 * R + 1); } } [a, b] = [b, a]; }
  for (let i = 0; i < N; i++) { const v = Math.min(1, Math.max(0, (1 - a[i]) * 1.7)) * flat[i] * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } y.putImageData(d, 0, 0); // glow from the outline inwards
  return {c, r};
}
export function face(tile) { const [c, x] = canvas(180, 216), d = tile.getContext('2d').getImageData(0, FOOT - TALL, TW, 70).data; let s = 0, m = 0; for (let i = 0; i < TW * 70; i++) { s += d[i * 4 + 3]; m += d[i * 4 + 3] * (i % TW); } const h = TALL * .44, w = h * 180 / 216; x.drawImage(tile, m / s - w / 2, FOOT - TALL - 4, w, h, 0, 0, 180, 216); return c.toDataURL('image/png'); }

export async function dyed(src, hue, dye) { // the same change of colors as in the game, for the small portrait
  const im = new Image(); im.src = src; await im.decode(); const [c, x] = canvas(180, 216); x.drawImage(im, 0, 0, 180, 216); const d = x.getImageData(0, 0, 180, 216), p = d.data, s = Math.sin(hue), k = Math.cos(hue), n = .57735, t = dye ? [1, 3, 5].map(i => parseInt(dye.slice(i, i + 2), 16) / 255) : [1, 1, 1];
  for (let i = 0; i < p.length; i += 4) { const [r, g, b] = [p[i], p[i + 1], p[i + 2]], hi = Math.max(r, g, b), sat = (hi - Math.min(r, g, b)) / (hi || 1), y = (i >> 2) / 180 / 216; if (r >= g && g >= b && sat > .2) continue; const w = y > .48 ? Math.min(1, Math.max(0, (.5 - sat) / .2)) : 0, m = n * n * (r + g + b) * (1 - k), v = [r * k + n * (b - g) * s + m, g * k + n * (r - b) * s + m, b * k + n * (g - r) * s + m]; for (let q = 0; q < 3; q++) p[i + q] = Math.max(0, v[q]) * (1 + (t[q] - 1) * w) + w * t[q] * 60 * Math.max(0, 1 - hi / 120); }
  x.putImageData(d, 0, 0); return c.toDataURL('image/png');
}

/* ---------- keeping the pictures: in this browser only ---------- */
const KEY = n => 'bigbangbuilder-art-' + n;
export const pack = tiles => tiles.map(t => t.toDataURL('image/webp', .88));
export function keepArt(name, tiles, left) { localStorage.setItem(KEY(name), JSON.stringify({v: 1, left: !!left, s: typeof tiles[0] === 'string' ? tiles : pack(tiles)})); }
export async function readArt(name) {
  const o = JSON.parse(localStorage.getItem(KEY(name))); if (o?.v !== 1 || !Array.isArray(o.s) || o.s.length !== 5 || !o.s.every(s => typeof s === 'string' && /^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(s))) throw new Error('No picture for ' + name);
  return {left: o.left === true, tiles: await Promise.all(o.s.map(async s => { const im = new Image(); im.src = s; await im.decode(); const [c, x] = canvas(TW, TH); x.drawImage(im, 0, 0, TW, TH); return c; }))};
}
export const hasArt = n => { try { return typeof n === 'string' && !!localStorage.getItem(KEY(n)); } catch (e) { return false; } };
export function allArt() { const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(KEY(''))) try { o[k.slice(KEY('').length)] = JSON.parse(localStorage.getItem(k)); } catch (e) { } } } catch (e) { } return o; }
export function setArt(art) { for (const n in allArt()) dropArt(n); for (const n in art) localStorage.setItem(KEY(n), JSON.stringify(art[n])); } // all the pictures at once. Throws when they don't fit
export const dropArt = name => { try { localStorage.removeItem(KEY(name)); } catch (e) { } };

/* ---------- the panel ---------- */
const TINTS = ['#5fb4ff', '#4fe0d0', '#9ff08a', '#ffb84f', '#ff9468', '#ff9ec4', '#b79bff'];
// This is the one place where a description goes out and a picture comes back. A direct connection to a picture maker could later take over these two steps.
export function studio({$, el, toast, taken, add, mine, remove, close, looks, L, wait}) {
  let got = null, left = true, tint = TINTS[0], busy = false, sex = null, mode = 'look', kind = 'new', base = null, coat = {}, tall = 1, whom = null, drawing = 0, sexSet = false; const name = $('cname'), about = $('cabout'), err = t => { $('cerr').textContent = t || ''; };
  const check = (l, on) => l.forEach(([b, v]) => b.setAttribute('aria-checked', v === on)), pickSex = (s, by) => { sex = s; if (by) sexSet = true; check([[$('cwoman'), 'w'], [$('cman'), 'm']], s); if (by) err(); }; $('cwoman').onclick = () => pickSex('w', true); $('cman').onclick = () => pickSex('m', true);
  const artists = () => { const l = looks.makers?.() || [], box = $('cdraws'); box.hidden = !l.length; if (box.querySelectorAll('button').length !== l.length) box.replaceChildren(el('h3', {textContent: 'Have a robot draw it'}), ...l.map(m => el('button', {textContent: m.label, onclick: () => order(m)}))); for (const b of box.querySelectorAll('button')) b.disabled = busy; };
  const order = async m => { // the picture comes back and goes the same way as one the player chose
    if (busy || whom) return; const l = kind === 'mix' ? [$('ca').value, $('cb').value] : kind === 'change' ? [$('ca').value] : []; if (l.length > 1 && l[0] === l[1]) return err('Choose two different people to mix.'); if (kind !== 'mix' && !about.value.trim()) { err(kind === 'change' ? 'Write what should be different first.' : 'Describe them first.'); about.focus(); return; }
    busy = true; refresh(); err(m.name + ' is drawing. This can take a minute or two…'); let f; try { f = await m.draw({prompt: $('cprompt').textContent, image: l.length ? await looks.sheet(l) : null}); } catch (e) { if (!e?.say) console.error(e); busy = false; refresh(); return err(e?.say || 'The picture could not be made. Try again.'); } busy = false; if ($('create').hidden) toast(m.name + ' finished drawing. Open the creator to see it'); await take(f); };
  const refresh = () => { artists();
    const edit = !!whom, many = mode === 'many' && !edit, pic = mode === 'picture' || many, two = !pic || kind === 'mix', pair = !edit && (!pic || kind !== 'new'); $('ctitle').textContent = edit ? 'Change how ' + whom + ' looks' : 'Create a character'; check([[$('clook'), 'look'], [$('cpicture'), 'picture'], [$('cmany'), 'many']], mode); $('create').classList.toggle('many', many); $('cmany').textContent = wait.list().length ? `Waiting list (${wait.list().length})` : 'Add many at once'; check([[$('knew'), 'new'], [$('kmix'), 'mix'], [$('kchange'), 'change']], kind);
    $('create').classList.toggle('dressing', !pic); $('cmode').hidden = $('cwho').hidden = $('cmine').hidden = edit; $('cdress').hidden = pic; $('cshow').hidden = !pic; $('cbases').hidden = edit; $('cpair').hidden = !pair; $('cb').hidden = !two; $('cblend').hidden = pic; $('cref').hidden = !pic || kind === 'new'; $('cpairl').textContent = pic && kind === 'change' ? 'Who should change?' : 'Mix two people';
    $('caboutl').textContent = !pic ? 'What are they like?' : kind === 'change' ? 'What should be different?' : 'What are they like, and what do they wear?'; about.placeholder = !pic ? 'A cheerful baker who hums all day' : kind === 'change' ? 'Short curly hair, round glasses and a yellow raincoat' : 'A cheerful lighthouse keeper with a silver beard, navy coat and brown boots';
    $('cprompt').textContent = prompt(name.value.trim(), about.value.trim(), kind, $('ca').value, $('cb').value); $('cgo').disabled = busy || (pic ? !got : !base); $('cgo').textContent = edit ? 'Save this look' : pic && wait.works() ? 'Let ' + (name.value.trim() || 'them') + ' be born here' : 'Bring ' + (name.value.trim() || 'them') + ' to the island';
  };
  /* colors and figures from the game */
  const wear = async () => { const mineNow = ++drawing; if (!base) return; try { const known = !!looks.drawn(base), l = await looks.view(base, L.coat(coat)); if (mineNow !== drawing) return; $('cprev').replaceChildren(...l); if (!known) rows(); } catch (e) { console.error(e); err('That figure could not load. Check your connection and try again.'); } };
  const rows = () => { const d = looks.drawn(base) || {}; $('cparts').replaceChildren(...L.KEYS.filter(k => d[k] || !looks.drawn(base)).map(k => { const list = k === 'hair' ? L.HAIR : k === 'skin' ? L.SKIN : L.CLOTH, own = el('button', {textContent: 'As drawn', className: 'own', onclick: () => { delete coat[k]; rows(); wear(); }}); own.setAttribute('aria-pressed', !coat[k]); const free = el('input', {type: 'color', value: coat[k] || d[k] || '#808080', title: 'Any color', oninput: () => { coat[k] = free.value; wear(); }, onchange: () => rows()}); free.setAttribute('aria-label', L.LABEL[k] + ': any color');
    return el('div', {}, el('span', {textContent: L.LABEL[k]}), el('div', {}, own, ...list.map((c, i) => { const b = el('button', {onclick: () => { coat[k] = c; rows(); wear(); }}); b.style.backgroundColor = c; b.setAttribute('aria-label', L.LABEL[k] + ' color ' + (i + 1)); b.setAttribute('aria-pressed', coat[k] === c); return b; }), free)); })); };
  const pick = (b, c) => { base = b; coat = {...c}; [...$('cbases').children].forEach(q => q.setAttribute('aria-pressed', q.dataset.name === b)); if (!sexSet && !whom) pickSex(looks.sex(b)); rows(); wear(); refresh(); };
  const bases = () => $('cbases').replaceChildren(...looks.bases().map(([n, src]) => { const b = el('button', {onclick: () => pick(n, coat)}, el('img', {src, alt: n})); b.dataset.name = n; b.setAttribute('aria-pressed', n === base); return b; }));
  $('crandom').onclick = () => { if (!whom) base = looks.any(sexSet ? sex : null); pick(base, L.random()); };
  $('cblend').onclick = () => { const a = $('ca').value, b = $('cb').value; if (a === b) return err('Choose two different people to mix.'); err(); const m = looks.mix(a, b, sexSet ? sex : null); pick(m.base, m.coat); };
  $('ctall').oninput = () => { tall = +$('ctall').value; $('cprev').style.setProperty('--tall', tall); };
  $('clook').onclick = () => { mode = 'look'; err(); refresh(); }; $('cpicture').onclick = () => { mode = 'picture'; err(); refresh(); }; $('knew').onclick = () => { kind = 'new'; refresh(); }; $('kmix').onclick = () => { kind = 'mix'; refresh(); }; $('kchange').onclick = () => { kind = 'change'; refresh(); }; $('ca').onchange = $('cb').onchange = refresh;
  $('csave').onclick = async () => { const l = kind === 'mix' ? [$('ca').value, $('cb').value] : [$('ca').value]; if (kind === 'mix' && l[0] === l[1]) return err('Choose two different people to mix.'); err(); $('csave').disabled = true; try { await looks.save(l); } catch (e) { console.error(e); err('That picture could not be made. Try again.'); } $('csave').disabled = false; };
  /* many at once: the waiting list */
  let adding = false; const card = p => {
    const redo = f => async () => { try { await f(); err(); } catch (e) { if (!e?.told) console.error(e); err(e?.told ? e.message : 'That could not be saved. Try again.'); } cards(); refresh(); }, side = (s, t) => { const b = el('button', {textContent: t, onclick: redo(() => wait.set(p, s))}); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', p.sex === s); return b; };
    const n = el('input', {value: p.name, maxLength: 20, autocomplete: 'off'}); n.setAttribute('aria-label', 'Name of ' + p.name); n.onchange = () => { const v = n.value.trim(); if (v === p.name) return; const bad = okName(v, [...taken(), ...wait.all().filter(q => q !== p).map(q => q.name)]); if (bad) { err(bad); n.value = p.name; return; } redo(() => wait.rename(p, v))(); };
    let at = 0; const gone = el('button', {textContent: 'Remove', onclick: () => { if (Date.now() - at > 4000) { at = Date.now(); gone.textContent = 'Press again'; setTimeout(() => { gone.textContent = 'Remove'; }, 4000); return; } redo(() => wait.drop(p))(); }}), turn = el('button', {textContent: 'Turn around', title: 'If they roll sideways the wrong way round', onclick: async () => { await redo(() => wait.flip(p))(); toast(p.name + ' now looks the other way from the side'); }}), kin = [0, 1].map(i => { const names = wait.family(), o = p.of?.[i] || '', l = names.includes(o) || !o ? names : [o, ...names], s = el('select', {}, el('option', {value: '', textContent: 'anybody'}), ...l.map(n => el('option', {value: n, textContent: n}))); s.value = o; s.setAttribute('aria-label', `${i ? 'Second' : 'First'} parent of ${p.name}`); s.onchange = redo(() => { const v = [p.of?.[0] || '', p.of?.[1] || '']; v[i] = s.value; return wait.meant(p, v.filter(Boolean)); }); return s; });
    return el('div', {className: 'one'}, el('img', {src: p.face, alt: ''}), el('div', {}, n, el('div', {className: 'two'}, side('w', 'Woman'), side('m', 'Man')), ...(p.warn ? [el('p', {className: 'soft', textContent: p.warn})] : [])), el('div', {className: 'kin'}, el('span', {className: 'soft', textContent: 'Child of'}), ...kin), el('div', {className: 'acts'}, turn, gone));
  };
  const cards = () => { const l = wait.list(), open = l.filter(p => !p.sex).length; $('clist').replaceChildren(...(open > 1 ? [el('div', {className: 'all'}, el('p', {className: 'soft', textContent: `${open} still need “woman” or “man” before they can be born here.`}), el('div', {className: 'two'}, ...[['w', 'The rest are women'], ['m', 'The rest are men']].map(([s, t]) => el('button', {textContent: t, onclick: async () => { try { for (const p of l) if (!p.sex) await wait.set(p, s); } catch (e) { err('That could not be saved. Try again.'); } cards(); }}))))] : []), ...l.map(card)); };
  const batch = async files => {
    if (adding || whom) return; mode = 'many'; adding = true; refresh(); cards(); err(); const missed = [], say = t => { $('cmanynow').textContent = t; }; let n = 0;
    try { const all = []; for await (const q of wait.pictures(files)) all.push(q); if (!all.length) missed.push('There were no pictures in there.');
      for (const [i, [path, get]] of all.entries()) { say(`Cutting out ${i + 1} of ${all.length}…`); await new Promise(r => setTimeout(r, 30)); // the island keeps moving in between
        let nm = wait.nameOf(path) || 'Somebody'; try {
          const used = [...taken(), ...wait.all().map(q => q.name)]; let bad = okName(nm, used); for (let k = 2; bad && k < 99 && okName(nm, []) === null && nm === 'Somebody'; k++) if (!okName(`${nm.slice(0, 17)} ${k}`, used)) { nm = `${nm.slice(0, 17)} ${k}`; bad = null; } if (bad) throw Object.assign(new Error(/taken/.test(bad) ? 'somebody already has that name' : bad), {told: true});
          const c = await cut(await get()); await wait.add({name: nm, sex: wait.sexOf(path), of: wait.known(wait.parentsOf(path)), face: face(c.tiles[0]), warn: c.warn}, {left: true, s: pack(c.tiles)}); n++; } catch (e) { missed.push(`${nm}: ${e.message}`); if (/full|no room|keep a list/.test(e.message)) break; }
        if (i % 6 === 5) { cards(); refresh(); } } }
    catch (e) { if (!e?.told) console.error(e); missed.push(e?.told ? e.message : 'That zip could not be read.'); }
    adding = false; say(`${n} added to the waiting list.` + (missed.length ? ` ${missed.length} left out: ${missed.slice(0, 8).join(' ')}${missed.length > 8 ? ' …' : ''}` : '')); cards(); refresh(); if ($('create').hidden) toast(`${n} characters are on the waiting list`);
  };
  $('cmany').onclick = () => { mode = 'many'; err(); cards(); refresh(); }; $('cmanypick').onclick = () => $('cmanyfile').click(); $('cmanyfile').onchange = () => { const l = [...$('cmanyfile').files]; $('cmanyfile').value = ''; if (l.length) batch(l); }; $('cmanycopy').onclick = async () => { const t = prompt('[their name]', '[what they look like and what they wear]'); try { await navigator.clipboard.writeText(t); toast('Prompt copied. Fill in the two brackets for each character'); } catch (e) { mode = 'picture'; refresh(); toast('Copy the prompt from here'); } };
  const hand = l => { l = [...l]; if (l.length > 1 || mode === 'many' || l.some(wait.isZip)) l.length && batch(l); else take(l[0]); };
  /* pictures from outside */
  const show = () => { $('cviews').hidden = $('cway').hidden = !got; if (!got) return; $('cviews').replaceChildren(...got.tiles.map((t, i) => el('figure', {}, t, el('figcaption', {textContent: VIEWS[i]})))); $('cleft').setAttribute('aria-pressed', left); $('cright').setAttribute('aria-pressed', !left); };
  const take = async f => { if (!f || busy || whom) return; mode = 'picture'; busy = true; refresh(); err('Cutting out the figures…'); try { got = await cut(f); left = true; err(got.warn); } catch (e) { got = null; err(e.message); } busy = false; show(); refresh(); };
  $('ctints').replaceChildren(...TINTS.map((t, i) => { const b = el('button', {onclick: () => { tint = t; [...$('ctints').children].forEach(q => q.setAttribute('aria-checked', q === b)); }}); b.style.backgroundColor = t; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', !i); b.setAttribute('aria-label', 'Light color ' + (i + 1)); return b; }));
  name.oninput = about.oninput = refresh; $('cfile').onchange = () => { take($('cfile').files[0]); $('cfile').value = ''; }; $('cpick').onclick = () => $('cfile').click();
  $('create').ondragover = e => e.preventDefault(); $('create').ondrop = e => { e.preventDefault(); hand(e.dataTransfer.files); }; $('create').onpaste = e => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); take(f); } };
  $('cleft').onclick = () => { left = true; show(); }; $('cright').onclick = () => { left = false; show(); };
  $('ccopy').onclick = async () => { try { await navigator.clipboard.writeText($('cprompt').textContent); toast('Prompt copied. Paste it into Grok'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('cprompt')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Press Ctrl+C to copy the selected prompt'); } };
  $('cclose').onclick = () => close(!!whom);
  $('cgo').onclick = async () => {
    if (busy) return; if (whom) { busy = true; refresh(); try { await looks.change(whom, L.coat(coat), tall); close(true); } catch (e) { console.error(e); err('That look could not be saved. Try again.'); } busy = false; refresh(); return; }
    const n = name.value.trim(), bad = okName(n, taken()); if (bad) { err(bad); name.focus(); return; } if (!sex) { err('Choose whether they are a man or a woman.'); $('cwoman').focus(); return; } busy = true; refresh();
    try { const c = {name: n, tint, sex, about: about.value.trim()}; if (mode === 'picture' && wait.works()) { if (wait.find(n)) throw new Error('Somebody on the waiting list has that name.'); await wait.add({...c, face: face(got.tiles[0]), warn: got.warn, of: kind === 'mix' ? [$('ca').value, $('cb').value] : []}, {left, s: pack(got.tiles)}); toast(n + ' is on the waiting list, and will be born to a family here'); } else if (mode === 'picture') await add(c, got.tiles, left); else await add({...c, from: base, coat: L.coat(coat), tall}); got = null; name.value = about.value = ''; coat = {}; err(); show(); } catch (e) { err(e.message); } busy = false; refresh(); };
  const people = () => $('cmine').replaceChildren(...mine().map(n => { let at = 0; const b = el('button', {textContent: 'Remove ' + n, onclick: () => { if (Date.now() - at > 4000) { at = Date.now(); b.textContent = 'Press again to remove ' + n; setTimeout(() => { b.textContent = 'Remove ' + n; }, 4000); return; } remove(n); people(); }}); return b; }));
  return who => {
    whom = who || null; sexSet = false; if (!got && !(mode === 'many' && !whom)) mode = 'look'; cards(); err(); people(); show(); const l = looks.people(); for (const s of [$('ca'), $('cb')]) { const was = s.value; s.replaceChildren(...l.map(n => el('option', {value: n, textContent: n}))); s.value = l.includes(was) ? was : l[s === $('cb') ? 1 : 0]; }
    if (whom) { const o = looks.of(whom); mode = 'look'; tall = o.tall; pick(o.from, o.coat); } else { tall = 1; bases(); pick(looks.any(null), {}); } $('ctall').value = tall; $('cprev').style.setProperty('--tall', tall); refresh(); $('create').scrollTop = 0; (whom ? $('crandom') : $('cbases').querySelector('[aria-pressed=true]') || name).focus({preventScroll: true});
  };
}
