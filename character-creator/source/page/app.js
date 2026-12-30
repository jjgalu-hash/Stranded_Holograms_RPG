const $ = id => document.getElementById(id), el = (t, o = {}, ...c) => { const e = Object.assign(document.createElement(t), o); e.append(...c); return e; };
const canvas = (w, h) => { const c = el('canvas', {width: w, height: h}); return [c, c.getContext('2d', {willReadFrequently: true})]; };
const W = 960, H = 1664, TALL = 1400, FOOT = 1552, GREEN = '#1ed72a'; // where the figure stands, the same as in the walk videos
const store = {get: k => { try { return JSON.parse(localStorage.getItem('creator-' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('creator-' + k, JSON.stringify(v)); } catch { } }};

/* ---------- what ComfyUI is told ---------- */
const LOOK = 'Stylized 3D animated-film look, realistic adult proportions, soft even studio light. Flat solid pure green background (#00FF00), no shadows, no floor, no text, no props, nothing in the hands, and nothing green on the character. Fully clothed and suitable for all ages.';
const POSE = 'Full body from the top of the head to the soles of the shoes, whole figure inside the picture with a small margin above and below, centered, standing in a relaxed pose with arms slightly away from the body, eye-level camera.';
const PICS = {front: ['Front', 'seen from directly in front, facing the camera'], side: ['Side', 'in exact side profile, the whole body and the face turned toward the right edge of the picture'], back: ['Back', 'seen from directly behind, facing away from the camera, so only the back of the head and body shows and no face'], front34: ['Front, turned', 'in a front three-quarter view, body and face turned halfway toward the right edge of the picture'], back34: ['Back, turned', 'in a back three-quarter view from behind, turned halfway toward the right edge of the picture, face mostly hidden']};
const WALKS = {front: ['Walking toward you', 'front', 'toward the camera, seen from directly in front'], back: ['Walking away', 'back', 'away from the camera, seen from directly behind, the face never visible'], side: ['Walking left to right', 'side', 'toward the right edge of the picture, seen in exact side profile']};
const tidy = t => t.trim().replace(/[.\s]+$/, '');
const drawing = (about, ref) => ref ? `One adult character: the same person as in image 1, with the same face, hair, skin tone, build and outfit${about ? `, but with this description: ${tidy(about)}` : ''}. Show the character ${PICS.front[1]}. ${POSE} ${LOOK}` : `One adult character: ${tidy(about)}. The character is ${PICS.front[1]}. ${POSE} ${LOOK}`;
const turning = v => `Turn the character in image 1 around: show exactly the same person ${PICS[v][1]}. Keep the same face, hairstyle, skin tone, build, height, clothes, colors and shoes. ${POSE} ${LOOK}`;
const walking = (v, about, moves) => moves ? `Character appearance description: ${tidy(about) || 'the character in the reference picture'}, stylized 3D animated-film look, full body ${WALKS[v][2]}.\nBackground description: a completely flat, evenly lit, solid pure green screen (#00FF00) that fills the picture, with no floor, shadows, props or text. The camera does not move.` : `The character walks ${WALKS[v][2]}, walking on the spot in a steady, natural, evenly paced walk with swinging arms.${now.flow ? ` ${tidy(now.flow)}.` : ''} The whole body stays centered and the same size from head to shoes. The camera is locked and does not move. Flat solid pure green background with no floor and no shadows.`;

/* ---------- pictures ---------- */
const dataUrl = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(b); });
function key(x, w, h) { // green out, and the green rim on hair and edges with it. Returns the figure's box, or null when the background isn't green
  const d = x.getImageData(0, 0, w, h), p = d.data, e = [[], [], []]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i += j < 4 ? 1 : i < 4 || i >= w - 4 ? 1 : w - 4 - i) for (let q = 0; q < 3; q++) e[q].push(p[(j * w + i) * 4 + q]);
  const [r, g, b] = e.map(l => l.sort((a, b) => a - b)[l.length >> 1]), spare = g - Math.max(r, b); if (spare < 50) return null;
  const col = new Int32Array(w), row = new Int32Array(h); for (let i = 0; i < p.length; i += 4) { const m = Math.max(p[i], p[i + 2]), over = p[i + 1] - m; p[i + 3] = 255 * (1 - Math.min(1, Math.max(0, (over / spare - .12) / .6))); p[i + 1] = Math.min(p[i + 1], m + 8); if (p[i + 3] > 128) { const k = i >> 2; col[k % w]++; row[k / w | 0]++; } }
  x.putImageData(d, 0, 0); const ends = (l, min) => { let a = 0, z = l.length; while (a < z && l[a] < min) a++; while (z > a && l[z - 1] < min) z--; return [a, z]; }, [l, rr] = ends(col, h * .004), [t, bb] = ends(row, w * .006); return rr - l < 10 || bb - t < h * .2 ? null : {l, t, w: rr - l, h: bb - t, cut: t < 2 || bb > h - 2};
}
function alone(x, w, h) { // keeps the one big figure and wipes stray bits beside it
  const d = x.getImageData(0, 0, w, h), p = d.data, lab = new Int32Array(w * h), size = [0], todo = new Int32Array(w * h); let n = 0;
  for (let s = 0; s < w * h; s++) if (!lab[s] && p[s * 4 + 3] > 60) { let t = 0, a = 0; todo[t++] = s; lab[s] = ++n; while (t) { const q = todo[--t], X = q % w; a++; for (const o of [X ? q - 1 : -1, X < w - 1 ? q + 1 : -1, q - w, q + w]) if (o >= 0 && o < w * h && !lab[o] && p[o * 4 + 3] > 60) { lab[o] = n; todo[t++] = o; } } size.push(a); }
  const big = Math.max(...size.slice(0, 5000), 1); for (let s = 0; s < w * h; s++) if (size[lab[s]] < big * .03) p[s * 4 + 3] = lab[s] ? 0 : Math.min(p[s * 4 + 3], [s - 1, s + 1, s - w, s + w].some(o => size[lab[o]] >= big * .03) ? 255 : 0); x.putImageData(d, 0, 0);
  let l = w, t = h, e = 0, b = 0; for (let s = 0; s < w * h; s++) if (p[s * 4 + 3] > 128) { const X = s % w, Y = s / w | 0; if (X < l) l = X; if (X >= e) e = X + 1; if (Y < t) t = Y; b = Y + 1; } return {l, t, w: e - l, h: b - t, cut: t < 2 || b > h - 2};
}
async function stand(blob) { // the figure on clean green, same size and place as in the walk videos
  const im = await createImageBitmap(blob), [c, x] = canvas(im.width, im.height); x.drawImage(im, 0, 0); const raw = canvas(im.width, im.height); raw[1].drawImage(im, 0, 0); const box = key(x, im.width, im.height) && alone(x, im.width, im.height), [o, y] = canvas(W, H); y.imageSmoothingQuality = 'high'; y.fillStyle = GREEN; y.fillRect(0, 0, W, H);
  if (!box) { const s = Math.min(W / im.width, H / im.height); y.drawImage(raw[0], (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s); return {c: o, green: false}; }
  const s = Math.min(TALL / box.h, (W - 40) / box.w); y.drawImage(c, box.l, box.t, box.w, box.h, (W - box.w * s) / 2, FOOT - box.h * s, box.w * s, box.h * s); return {c: o, green: true, cut: box.cut};
}
function sheet() { // five views in a row for the island's own creator, the turned ones looking left
  const [c, x] = canvas(1920, 1080), l = ['front', 'front34', 'side', 'back34', 'back'].map(v => { const [k, y] = canvas(W, H); y.drawImage(now.pics[v].c, 0, 0); return [v, k, key(y, W, H)]; }); x.fillStyle = GREEN; x.fillRect(0, 0, 1920, 1080); x.imageSmoothingQuality = 'high'; if (l.some(p => !p[2])) return null;
  const s = Math.min(1000 / Math.max(...l.map(p => p[2].h)), 340 / Math.max(...l.map(p => p[2].w))); l.forEach(([v, k, b], i) => { x.save(); x.translate(192 + i * 384, 1040); if (/34|side/.test(v)) x.scale(-1, 1); x.drawImage(k, b.l, b.t, b.w, b.h, -b.w * s / 2, -b.h * s, b.w * s, b.h * s); x.restore(); }); return c.toDataURL('image/png');
}

/* ---------- walks ---------- */
const FW = 300, FH = 520;
async function film(blob, alive) { // every frame cut out, then the stretch that repeats best
  const v = el('video', {muted: true, preload: 'auto', src: URL.createObjectURL(blob)}), until = (e, ms = 20000) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('slow')), ms); v.addEventListener(e, () => { clearTimeout(t); ok(); }, {once: true}); v.addEventListener('error', () => { clearTimeout(t); no(new Error('bad')); }, {once: true}); });
  try {
    await until('loadeddata'); const n = Math.max(1, Math.min(145, Math.round(v.duration * 24))), out = [], tiny = []; let green = true;
    for (let i = 0; i < n; i++) { if (!alive()) return null; const s = until('seeked'); v.currentTime = Math.min(v.duration - .001, (i + .5) / 24); await s; const [c, x] = canvas(FW, FH), k = Math.min(FW / v.videoWidth, FH / v.videoHeight); if (Math.abs(v.videoWidth / v.videoHeight - FW / FH) < .06) x.drawImage(v, 0, 0, FW, FH); else x.drawImage(v, (FW - v.videoWidth * k) / 2, FH - v.videoHeight * k, v.videoWidth * k, v.videoHeight * k); if (!key(x, FW, FH)) green = false; out.push(c); const [t, y] = canvas(50, 86); y.fillStyle = '#808080'; y.fillRect(0, 0, 50, 86); y.drawImage(c, 0, 0, 50, 86); tiny.push(y.getImageData(0, 0, 50, 86).data); }
    let best = null; for (let L = 20; L <= Math.min(48, n - 1); L++) for (let s = 0; s + L < n; s++) { let d = 0; for (const o of [0, 1]) if (s + L + o < n) { const a = tiny[s + o], b = tiny[s + L + o]; let q = 0; for (let i = 0; i < a.length; i += 4) q += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); d = Math.max(d, q); } if (!best || d < best[0]) best = [d, s, L]; }
    return {blob, frames: best ? out.slice(best[1], best[1] + best[2]) : out, loop: best ? [best[1] + 1, best[2]] : null, green};
  } finally { URL.revokeObjectURL(v.src); }
}

/* ---------- the page ---------- */
const how = () => JSON.stringify([$('move').value, $('walks').value, $('flow').value.trim(), $('free').checked]); // what a walk is made with
let S = null, now = {pics: {}, walks: {}, seeds: {}}, turn = 0, busy = false, saved = true, ref = null, flip = false, sure = false;
const box = (v, label, where, redo) => { const c = el('canvas'), say = el('div', {className: 'say'}), b = el('button', {type: 'button', textContent: 'Redo', hidden: true, onclick: redo}), f = el('figure', {}, el('div', {className: 'stage'}, c, say), el('figcaption', {}, el('span', {textContent: label}), b)); f.b = b; f.c = c; f.say = say; b.ariaLabel = 'Redo: ' + label; $(where).append(f); return f; };
const picBox = {}, walkBox = {}; for (const v of ['front', 'front34', 'side', 'back34', 'back']) picBox[v] = box(v, PICS[v][0], 'five', () => redoPic(v)); for (const v in WALKS) walkBox[v] = box(v, WALKS[v][0], 'three', () => begin(async a => { await need($('walks').value); await walk(v, a); }));
const turner = el('button', {type: 'button', textContent: 'Flip', title: 'Show it walking the other way', onclick: () => { flip = !flip; store.set('flip', flip); caption(); }}); walkBox.side.b.before(turner); flip = !!store.get('flip'); const caption = () => walkBox.side.querySelector('span').textContent = flip ? 'Walking right to left' : 'Walking left to right'; caption();
const note = (f, t, at) => { f.say.replaceChildren(t); if (at != null) f.say.append(el('div', {className: 'bar'}, el('b', {style: `width:${Math.round(at * 100)}%`}))); f.say.classList.toggle('bad', t instanceof Node); };
const tell = (t, bad) => { $('msg').textContent = t; $('msg').classList.toggle('bad', !!bad); };
const api = async (path, body) => { let r; try { r = await fetch(path, body ? {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body)} : {}); } catch { throw new Error('The creator’s black window was closed. Start it again.'); } const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.why || 'Something went wrong.'); return d; };
const nap = ms => new Promise(r => setTimeout(r, ms)), STOPPED = Symbol();

async function make(f, body, alive) { // one job, from asking to the finished file
  note(f, 'Sending…', 0); const w = S.workflows.find(w => w.id === body.workflow), {id, seed} = await api('/run', {...body, files: chosen(w)}); let t0 = Date.now(), miss = 0;
  for (; ;) { if (!alive()) throw STOPPED; let j; try { j = await api('/job/' + id); miss = 0; } catch (e) { if (++miss > 4) throw e; await nap(2000); continue; } if (j.state === 'failed') throw new Error(j.why); if (j.state === 'done') { const r = await fetch('/file/' + id); if (!r.ok) throw new Error('The result could not be fetched.'); if (!alive()) throw STOPPED; note(f, 'Finishing…', 1); return {blob: await r.blob(), seed, video: j.video}; }
    const s = Math.round((Date.now() - t0) / 1000); note(f, `${j.state === 'waiting' ? 'Waiting in line' : /Loader/.test(j.doing || '') ? 'Loading the model' : 'Working'}, ${s < 90 ? s + ' s' : Math.round(s / 60) + ' min'}`, j.at || 0); await nap(900); }
}
const chosen = w => { const p = store.get('files') || {}; return w.models.map(m => p[m.file] && m.others.includes(p[m.file]) ? p[m.file] : m.have || m.file); };
const small = c => { const [k, x] = canvas(768, 1344); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, 768, 1344); return k.toDataURL('image/png'); }; // the size the next view is drawn at, so it lines up
async function picture(v, alive) {
  const f = picBox[v], w = able(v === 'front' && !ref ? 'draw' : 'edit')?.id; f.b.hidden = true; delete now.pics[v]; show();
  const first = v === 'front', pic = first ? ref : small(now.pics.front.c), body = {workflow: w, step: first && !ref ? 'draw' : 'edit', prompt: first ? drawing(now.about, !!ref) : turning(v), picture: pic};
  try { for (let go = 0; ; go++) { const r = await make(f, body, alive); if (r.video) throw new Error('That workflow makes videos. Choose one that makes pictures.'); const p = await stand(r.blob); if (!alive()) throw STOPPED; if ((!p.green || p.cut) && !go) continue; now.pics[v] = p; now.seeds[v] = r.seed; saved = false; note(f, p.green ? p.cut ? 'Cut off at the edge. Try Redo.' : '' : 'Not on green. Try Redo.'); break; } show(); } catch (e) { fail(f, e); throw e; } // a figure that is cut off or not on green gets one more try by itself
}
async function walk(v, alive) {
  const f = walkBox[v], w = S.workflows.find(w => w.id === $('walks').value), made = how(); now.flow = $('flow').value.trim(); now.free = $('free').checked; f.b.hidden = true; delete now.walks[v]; show();
  try { if (!w) throw new Error('Choose a walking workflow.'); const r = await make(f, {workflow: w.id, step: 'walk', view: WALKS[v][1], move: $('move').value, prompt: walking(v, now.about, w.moves), action: `A person walking ${WALKS[v][2]}.${now.flow ? ` ${tidy(now.flow)}.` : ''}`, free: now.free, picture: now.pics[v].c.toDataURL('image/png')}, alive); if (!r.video) throw new Error('That workflow makes pictures. Choose one that makes videos.'); let m; try { m = await film(r.blob, alive); } catch { throw new Error('This browser could not play the video that came back.'); } if (!m) throw STOPPED; m.how = made; now.walks[v] = m; now.seeds['walk-' + v] = r.seed; saved = false; note(f, m.green ? '' : 'The background is not green all the way through. Try Redo.'); show(); } catch (e) { fail(f, e); throw e; }
}
const fail = (f, e) => { note(f, e === STOPPED ? 'Stopped' : el('span', {textContent: e.message || 'Something went wrong.'})); show(); };
async function begin(work) { // one thing at a time, and Stop ends it
  if (busy) return; const me = ++turn, alive = () => me === turn; busy = true; show(); tell(''); try { await work(alive); } catch (e) { if (e !== STOPPED) tell(e.message || 'Something went wrong.', true); } if (alive()) { busy = false; show(); }
}
const redoPic = v => begin(async a => { await need(able(v === 'front' && !ref ? 'draw' : 'edit').id); await picture(v, a); if (v === 'front') tell('The other pictures still show the earlier front. Redo them too.'); else if (now.walks[v]) tell('Redo the walk too, so it matches the new picture.'); });
const allPics = async a => { for (const v of ['front', 'side', 'back', 'front34', 'back34']) if (!now.pics[v]) await picture(v, a); };
const allWalks = async a => { let bad = null; for (const v in WALKS) if (!now.walks[v]) try { await walk(v, a); } catch (e) { if (e === STOPPED) throw e; bad = e; } if (bad) throw bad; tell('Finished. Give the character a name and save it.'); };
// your own workflow may only draw or only change pictures: another one that is ready then does the other half
const able = step => { const l = S.workflows.filter(w => w.kind === 'pictures' && w[step]), w = l.find(w => w.id === $('pics').value); const mine = S.workflows.find(w => w.id === $('pics').value)?.own; return w || mine && l.find(w => w.own && !missing(w.id)) || l.find(w => !missing(w.id)) || l[0]; };
const stale = () => Object.values(now.walks).some(m => m.how !== how());
const lacking = id => { const w = S?.workflows.find(w => w.id === id); if (!w) return 'Choose a workflow first.'; if (w.old.length) return `Your ComfyUI is too old for ${w.name}, or misses a box it needs: ${w.old.join(', ')}. Update ComfyUI, or choose another workflow.`; const l = w.models.filter((m, i) => !m.others.includes(chosen(w)[i])), n = l.length, left = S.workflows.find(o => o.kind === w.kind && o.id !== w.id && !missing(o.id)); return n ? `${w.name} is not ready: ${n} of its ${w.models.length} files ${n === 1 ? 'is' : 'are'} not in ComfyUI yet (${l.map(m => m.file).join(', ')}, ${Math.round(l.reduce((s, m) => s + m.size, 0) * 10) / 10} GB). “ComfyUI is connected” at the top has the download${n === 1 ? '' : 's'}.${left ? ` Or choose ${left.name}, which is ready.` : ''}` : ''; };
const need = async id => { if (missing(id)) await look(true); const t = lacking(id); if (t) throw new Error(t); }; // looks again first, in case it has just been downloaded
const missing = id => { const w = S?.workflows.find(w => w.id === id); return w ? w.old.length || w.models.some((m, i) => !m.others.includes(chosen(w)[i])) : true; };
$('ask').onsubmit = e => {
  e.preventDefault(); if (busy) return; const about = $('about').value.trim(), some = Object.keys(now.pics).length, whole = some === 5 && Object.keys(now.walks).length === 3, same = now.about === about && now.ref === ref, again = whole && same && stale(), resume = some && same && now.pics.front && (!whole || again);
  if (!about && !ref && !resume) { tell('Describe the character, or add a reference picture.', true); return $('about').focus(); } if (!S?.comfy) { tell('ComfyUI is not running yet. Start it, then try again.', true); return; }
  if (!(again || some === 5 && resume) && (missing(able('edit').id) || !ref && missing(able('draw').id)) || (again || !$('wait').checked) && missing($('walks').value)) { const ids = [...again || some === 5 && resume ? [] : [able('edit').id, ...ref ? [] : [able('draw').id]], ...again || !$('wait').checked ? [$('walks').value] : []]; tell(lacking(ids.find(missing)), true); look(true); return; }
  if (!resume && !saved && !sure) { sure = true; tell('This character isn’t saved. Press again to replace it.', true); show(); return; } sure = false;
  if (!resume) { now = {pics: {}, walks: {}, seeds: {}, about, ref}; for (const f of [...Object.values(picBox), ...Object.values(walkBox)]) note(f, ''); saved = true; $('kept').textContent = 'Add the parents in brackets if it is a child for the island.'; }
  if (again) now.walks = {};
  begin(async a => { await allPics(a); if ($('wait').checked && !resume) { tell('Check the pictures. Redo any you don’t like, then press the button to make them walk.'); return; } await need($('walks').value); await allWalks(a); });
};
$('halt').onclick = () => { turn++; busy = false; api('/stop', {}).catch(() => { }); tell('Stopped. What is finished stays here.'); show(); };
function show() {
  const p = Object.keys(now.pics).length, w = Object.keys(now.walks).length, same = now.about === $('about').value.trim() && now.ref === ref; $('go').hidden = busy; $('halt').hidden = !busy; $('go').textContent = sure ? 'Replace the unsaved character' : now.pics.front && same && (p < 5 || w < 3) ? p < 5 ? 'Carry on' : 'Make them walk' : w && same && stale() ? 'Walk again with these changes' : w ? 'Create another' : 'Create character';
  for (const v in picBox) { const f = picBox[v], k = now.pics[v]; f.b.hidden = busy || !now.pics.front && v !== 'front' || (now.opened ? v === 'front' : !now.about && !now.ref); /* an opened character keeps its front: a new one would be somebody else */ f.c.width = 240; f.c.height = 416; if (k) f.c.getContext('2d').drawImage(k.c, 0, 0, 240, 416); }
  for (const v in walkBox) walkBox[v].b.hidden = busy || !now.pics[v]; turner.hidden = !now.walks.side; $('save').disabled = busy || p < 5;
}
let last = 0; const slow = matchMedia('(prefers-reduced-motion:reduce)');
function tick(t) {
  requestAnimationFrame(tick); const f = Math.floor(t / (slow.matches ? 96 : 1000 / 24)); if (f === last) return; last = f;
  for (const v in walkBox) { const c = walkBox[v].c, x = c.getContext('2d'); if (c.width !== 480) { c.width = 480; c.height = 660; } x.clearRect(0, 0, 480, 660); const m = now.walks[v];
    const lit = m ? 1 : .35; x.globalAlpha = lit; const g = x.createRadialGradient(0, 0, 4, 0, 0, 150); g.addColorStop(0, '#8ff5f0cc'); g.addColorStop(1, '#4fd0d000'); x.save(); x.translate(240, 606); x.scale(1, .22); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 150, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#8ff5f0'; x.beginPath(); x.arc(0, 0, 120, 0, 7); x.stroke(); x.restore(); x.globalAlpha = 1;
    if (m) { x.save(); x.translate(240, 0); if (v === 'side' && flip) x.scale(-1, 1); x.drawImage(m.frames[f % m.frames.length], -190, 606 - 660 * FOOT / H, 380, 660); x.restore(); } }
}
requestAnimationFrame(tick);

/* ---------- reference picture ---------- */
async function setRef(b) { if (!b) return; try { if (!/^image\/(png|jpeg|webp)$/.test(b.type)) throw 0; const im = await createImageBitmap(b), k = Math.min(1, 2048 / Math.max(im.width, im.height)), [c, x] = canvas(Math.round(im.width * k), Math.round(im.height * k)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); ref = c.toDataURL('image/png'); $('refimg').src = ref; $('refimg').hidden = $('refno').hidden = false; $('reftext').hidden = true; tell(''); show(); } catch { tell('Choose a PNG, JPG or WebP picture.', true); } }
$('file').onchange = e => { setRef(e.target.files[0]); e.target.value = ''; }; $('refno').onclick = () => { ref = null; $('refimg').hidden = $('refno').hidden = true; $('refimg').removeAttribute('src'); $('reftext').hidden = false; show(); };
$('ref').ondragover = e => { e.preventDefault(); $('ref').classList.add('over'); }; $('ref').ondragleave = () => $('ref').classList.remove('over'); $('ref').ondrop = e => { e.preventDefault(); $('ref').classList.remove('over'); setRef(e.dataTransfer.files[0]); }; addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => e.preventDefault());
addEventListener('paste', e => { const f = [...e.clipboardData.files].find(f => f.type.startsWith('image/')); if (f) { e.preventDefault(); setRef(f); } }); $('about').oninput = () => { sure = false; show(); };

/* ---------- saving ---------- */
$('save').onclick = async () => {
  const s = sheet(); if (!s) { $('kept').textContent = 'One of the pictures isn’t on green. Redo it first.'; return; } $('save').disabled = true;
  try { const files = {sheet: s}; for (const v in now.pics) files[v] = now.pics[v].c.toDataURL('image/png'); for (const v in now.walks) files['walk-' + v] = (await dataUrl(now.walks[v].blob)).replace(/^data:[^;]+(;[^,]*)?;base64/, m => /webm/.test(m) ? 'data:video/webm;base64' : 'data:video/mp4;base64');
    const w = id => S.workflows.find(w => w.id === $(id).value)?.name, r = await api('/save', {name: $('name').value, files, recipe: {name: $('name').value.trim(), description: now.about, reference: !!now.ref, ...now.opened, pictures: now.opened?.pictures || [...new Set([!now.ref && able('draw'), able('edit')].filter(Boolean).map(w => w.name))].join(' and '), walking: w('walks'), walk: $('move').value, flow: now.flow || '', loose: !!now.free, seeds: now.seeds, loops: Object.fromEntries(Object.entries(now.walks).map(([v, m]) => [v, m.loop && {from: m.loop[0], frames: m.loop[1]}]))}}); saved = true; $('kept').textContent = 'Saved in ' + r.folder; shelf(); } catch (e) { $('kept').textContent = e.message; } show();
}; addEventListener('beforeunload', e => { if (!saved || busy) e.preventDefault(); });

/* ---------- ComfyUI, models and workflows ---------- */
const setup = on => { $('setup').hidden = !on; $('link').ariaExpanded = on; if (on) $('shut').focus(); }; $('link').onclick = () => setup($('setup').hidden); $('shut').onclick = () => { setup(false); $('link').focus(); }; addEventListener('keydown', e => { if (e.key === 'Escape' && !$('setup').hidden) { setup(false); $('link').focus(); } });
const MOVES = {MaryAnn: 'Easy walk (MaryAnn)', Steven: 'Steady walk (Steven)', Shizuka: 'Heels, long hair blowing (Shizuka)', Braid: 'Long braid or ponytail swinging (MaryAnn)', Jimbo: 'Short and sturdy (Jimbo)'};
const fillSelect = (id, l, pick) => { const s = $(id), was = s.value || store.get(id); s.replaceChildren(...l.map(([v, t]) => el('option', {value: v, textContent: t}))); s.value = l.some(o => o[0] === (pick || was)) ? pick || was : l[0]?.[0]; };
async function look(fresh, pick) {
  try { S = await api('/state' + (fresh ? '?fresh' : '')); } catch (e) { S = S && {...S, comfy: null}; $('link').textContent = e.message; return; }
  $('link').textContent = S.comfy ? 'ComfyUI is connected' : 'ComfyUI is not running'; fillSelect('move', S.walks.map(w => [w, MOVES[w] || w]).sort((a, b) => Object.keys(MOVES).indexOf(a[0]) - Object.keys(MOVES).indexOf(b[0]))); for (const [id, kind] of [['pics', 'pictures'], ['walks', 'walk']]) fillSelect(id, S.workflows.filter(w => w.kind === kind).map(w => [w.id, `${w.name} (${S.comfy && missing(w.id) ? 'not installed yet' : w.note})`]), S.workflows.find(w => w.id === pick)?.kind === kind ? pick : null); models(); moveOn(); show();
}
const moveOn = () => { const w = S?.workflows.find(w => w.id === $('walks').value); $('move').disabled = !w?.moves; $('freebox').hidden = !w?.loose; };
function models() {
  const o = [el('p', {className: S.comfy ? '' : 'bad', textContent: S.comfy ? `Connected to ${S.comfy.address}${S.comfy.version ? ', version ' + S.comfy.version : ''}${S.comfy.vram ? `, ${S.comfy.card} with ${S.comfy.vram} GB` : ''}.` : 'ComfyUI is not running, or it is at another address. Start it, or put its address in settings.txt.'})]; const pickd = [$('pics').value, $('walks').value];
  for (const w of [...S.workflows].sort((a, b) => pickd.includes(b.id) - pickd.includes(a.id))) { o.push(el('h3', {textContent: w.name + (pickd.includes(w.id) ? ' (chosen)' : '')})); if (w.own) { o.push(el('p', {className: 'small', textContent: w.old.length ? 'ComfyUI is missing these boxes: ' + w.old.join(', ') : 'Your own workflow. It brings its own models.'})); continue; } if (w.old.length) o.push(el('p', {className: 'bad', textContent: 'Update ComfyUI first. It does not know this workflow yet.'}));
    const mine = chosen(w); o.push(el('ul', {}, ...w.models.map((m, i) => { const ok = m.others.includes(mine[i]), li = el('li', {}, (ok ? '✓ ' : '○ ') + (ok ? mine[i] : m.file)); if (!ok) li.append(' ', el('a', {href: m.url, target: '_blank', rel: 'noreferrer', textContent: `Download, ${m.size} GB`}), el('div', {className: 'small', textContent: `Put it in ComfyUI/models/${m.folder}`})); if (S.comfy && m.others.length && !m.have) { const s = el('select', {ariaLabel: 'Use another file for ' + m.file, onchange: () => { store.set('files', {...store.get('files'), [m.file]: s.value}); models(); }}, el('option', {value: '', textContent: 'Or use a file I already have…'}), ...m.others.map(f => el('option', {value: f, textContent: f}))); s.value = ok ? mine[i] : ''; li.append(s); } return li; }))); }
  $('setupin').replaceChildren(...o);
}
$('again').onclick = () => look(true); for (const id of ['pics', 'walks', 'move']) $(id).onchange = () => { store.set(id, $(id).value); if (S) models(); moveOn(); show(); }; $('flow').oninput = $('free').onchange = show;
async function shelf() { try { const l = await api('/kept'); $('openbox').hidden = !l.length; $('open').replaceChildren(el('option', {value: '', textContent: 'Choose…'}), ...l.map(n => el('option', {value: n, textContent: n}))); } catch { } }
$('open').onchange = async () => { // pictures and walks come back as they were saved, so only the walks need doing again
  const n = $('open').value; $('open').value = ''; if (!n || busy) return; if (!saved && !sure) { sure = true; tell('This character isn’t saved. Choose again to replace it.', true); show(); return; } sure = false;
  begin(async alive => { tell('Opening ' + n + '…'); const d = await api('/open?name=' + encodeURIComponent(n)), blob = async u => (await fetch(u)).blob(), q = d.recipe || {}, text = v => typeof v === 'string' ? v : ''; const next = {pics: {}, walks: {}, seeds: q.seeds || {}, about: text(q.description).trim(), ref: null, opened: {pictures: text(q.pictures), reference: q.reference === true}, flow: text(q.flow), free: q.loose === true};
    for (const v in PICS) { const im = await createImageBitmap(await blob(d.files[v])), [c, x] = canvas(W, H); x.drawImage(im, 0, 0, W, H); next.pics[v] = {c, green: true}; } if (!alive()) throw STOPPED;
    now = next; saved = true; $('refno').onclick(); $('about').value = now.about; $('flow').value = now.flow; $('free').checked = now.free; $('name').value = text(q.name) || n; if (S.walks.includes(q.walk)) $('move').value = q.walk; for (const f of [...Object.values(picBox), ...Object.values(walkBox)]) note(f, ''); $('kept').textContent = 'Saving again makes a new folder. The earlier one stays.'; moveOn(); show(); const made = how();
    for (const v in WALKS) if (d.files['walk-' + v]) { note(walkBox[v], 'Opening…'); const m = await film(await blob(d.files['walk-' + v]), alive); if (!m) throw STOPPED; m.how = made; now.walks[v] = m; note(walkBox[v], ''); show(); } tell('Opened. Change the walk or what should flow, then make it walk again.'); });
}; shelf();
$('own').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { let graph; try { graph = JSON.parse(await f.text()); } catch { throw new Error('That file is not a ComfyUI workflow.'); } const r = await api('/add', {name: f.name, graph}); await look(true, r.id); store.set(S.workflows.find(w => w.id === r.id).kind === 'walk' ? 'walks' : 'pics', r.id); tell('Added. It is chosen now.'); } catch (x) { $('setupin').prepend(el('p', {className: 'bad', textContent: x.message})); } };
show(); look(true); setInterval(() => { if (!busy && !document.hidden && !S?.comfy) look(); }, 5000);
