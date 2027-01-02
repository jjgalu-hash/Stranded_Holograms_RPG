// Character creator for BigBangBuilder. Shows a page in your own browser and passes its work to ComfyUI.
// It uses nothing but Node.js itself, listens only on this computer, and talks only to your ComfyUI.
import {createServer} from 'node:http';
import {readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync, rmSync, renameSync} from 'node:fs';
import {join, dirname, extname, basename} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
import {randomInt, randomUUID} from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url)), PORT = +process.env.CREATOR_PORT || 4848, ORIGIN = 'http://127.0.0.1:' + PORT;
const OWN = join(HERE, 'my-workflows'), OUT = join(HERE, 'characters'), THINGS = join(HERE, 'things'), GESTURES = join(HERE, 'gestures'), MOST = 120e6;
const told = (m, code = 400) => Object.assign(new Error(m), {told: true, code});

/* ---------- finding ComfyUI ---------- */
const setting = () => { try { return /^\s*COMFY_ADDRESS\s*=\s*(\S+)/m.exec(readFileSync(join(HERE, 'settings.txt'), 'utf8'))?.[1]?.replace(/\/+$/, '') || ''; } catch { return ''; } };
const GUESSES = ['http://127.0.0.1:8188', 'http://127.0.0.1:8000']; // the portable version, then the desktop app
let comfy = '';
const ask = async (path, o = {}, base = comfy) => { try { return await fetch(base + '/api' + path, {redirect: 'error', signal: AbortSignal.timeout(o.wait || 20000), ...o}); } catch (e) { throw told('ComfyUI stopped answering. Is it still running?', 502); } };
async function find() {
  const s = setting(); if (s && !/^https?:\/\/[^\s/@]+$/.test(s)) throw told('COMFY_ADDRESS in settings.txt should look like http://127.0.0.1:8188', 502);
  for (const base of s ? [s] : [...new Set([comfy, ...GUESSES].filter(Boolean))]) try { const r = await ask('/system_stats', {wait: 2500}, base), d = r.ok && await r.json(); if (d?.system) { if (comfy !== base) { comfy = base; listen(); } return d; } } catch { }
  comfy = ''; return null;
}

/* ---------- workflows ---------- */
const title = n => String(n?._meta?.title || '').trim().toUpperCase();
const nodes = g => Object.entries(g).filter(([, n]) => n && typeof n === 'object' && typeof n.class_type === 'string');
const link = v => Array.isArray(v) && v.length === 2 && typeof v[0] === 'string';
const TEXT = ['text', 'prompt', 'value', 'string', 'text_g', 'clip_l', 't5xxl'], KEYS = {PROMPT: TEXT, ACTION: TEXT, SEED: ['noise_seed', 'seed', 'value'], PICTURE: ['image'], MOTION: ['file', 'video']};
function source(g, id, key, deep = 0) { // follow the wires back to the box where the words are typed
  const n = g[id], v = n?.inputs?.[key]; if (!n || deep > 40) return null; if (typeof v === 'string') return [id, key]; if (!link(v)) return null; const b = g[v[0]], i = b?.inputs || {}, on = i.switch;
  const next = 'on_false' in i || 'on_true' in i ? [(link(on) ? g[on[0]]?.inputs?.value : on) ? 'on_true' : 'on_false'] : [...TEXT, 'source', 'conditioning', 'conditioning_1', 'conditioning_to', 'positive']; for (const k of next) if (k in i) { const hit = source(g, v[0], k, deep + 1); if (hit) return hit; } return null;
}
export function slots(g) { // where each value goes: boxes with a capital title first, otherwise worked out from the wires
  const all = nodes(g), out = {}; for (const t in KEYS) out[t] = all.filter(([, n]) => title(n) === t).map(([id, n]) => [id, KEYS[t].find(k => k in (n.inputs || {}) && !link(n.inputs[k]))]).filter(s => s[1]);
  if (!out.PROMPT.length) for (const [id, n] of all) if (link(n.inputs?.positive)) { const s = source(g, id, 'positive'); if (s) { out.PROMPT = [s]; break; } }
  if (!out.PROMPT.length) { const l = all.filter(([, n]) => typeof n.inputs?.prompt === 'string'); if (l.length === 1) out.PROMPT = [[l[0][0], 'prompt']]; }
  if (!out.ACTION.length) for (const [id, n] of all) if (link(n.inputs?.positive_pose)) { const s = source(g, id, 'positive_pose'); if (s && s + '' !== out.PROMPT[0] + '') { out.ACTION = [s]; break; } } // Wan Animate 2 has a second box for the movement
  if (!out.SEED.length) for (const [id, n] of all) for (const k of ['noise_seed', 'seed']) if (typeof n.inputs?.[k] === 'number') out.SEED.push([id, k]);
  if (!out.PICTURE.length) out.PICTURE = all.filter(([, n]) => n.class_type === 'LoadImage').slice(0, 1).map(([id]) => [id, 'image']); if (!out.MOTION.length) out.MOTION = all.filter(([, n]) => /^(LoadVideo|VHS_LoadVideo)$/.test(n.class_type)).slice(0, 1).map(([id, n]) => [id, 'file' in n.inputs ? 'file' : 'video']);
  return out;
}
export function readOwn(id, g) { // a workflow saved from ComfyUI with "Export (API)"
  if (g?.nodes && g?.links) throw told('That is a normal ComfyUI save. In ComfyUI use File > Export (API) and add that file.');
  const all = g && typeof g === 'object' && !Array.isArray(g) ? nodes(g) : []; if (!all.length) throw told('That file is not a ComfyUI workflow.');
  const at = slots(g), has = t => at[t].length > 0; if (!has('PROMPT')) throw told('I can’t tell which box holds the prompt. In ComfyUI, rename it to PROMPT, export again, and add the file.');
  const walk = has('MOTION') || all.some(([, n]) => /^(SaveVideo|SaveWEBM|VHS_VideoCombine)$/.test(n.class_type));
  if (walk && !has('PICTURE')) throw told('A walking workflow needs a Load Image box for the character.');
  const base = {id: 'my-' + id, name: id, note: 'Yours', models: [], own: true}; return walk ? {...base, kind: 'walk', moves: has('MOTION'), walk: g} : {...base, kind: 'pictures', ...(has('PICTURE') ? {edit: g} : {draw: g})};
}
export function workflows() {
  const out = readdirSync(join(HERE, 'workflows')).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(HERE, 'workflows', f), 'utf8')));
  if (existsSync(OWN)) for (const f of readdirSync(OWN).filter(f => f.endsWith('.json'))) try { out.push(readOwn(basename(f, '.json'), JSON.parse(readFileSync(join(OWN, f), 'utf8')))); } catch (e) { console.log(f + ': ' + (e.told ? e.message : 'could not be read')); }
  const order = ['qwen', 'klein', 'animate', 'wan5b'], at = w => { const i = order.indexOf(w.id); return i < 0 ? 99 : i; }; return out.sort((a, b) => at(a) - at(b));
}
const choices = (info, type, input) => { const s = info?.[type]?.input, d = s?.required?.[input] ?? s?.optional?.[input]; return Array.isArray(d?.[0]) ? d[0] : Array.isArray(d?.[1]?.options) ? d[1].options.filter(o => typeof o === 'string') : []; };
const nice = p => String(p).replace(/\\/g, '/');
let info = null, infoAt = 0;
async function known(fresh) { if (!info || fresh || Date.now() - infoAt > 60000) { const r = await ask('/object_info', {wait: 60000}); if (!r.ok) throw told('ComfyUI did not answer properly.', 502); info = await r.json(); infoAt = Date.now(); } return info; }
async function state(fresh) {
  const d = await find(), list = workflows(); let i = null; if (d) try { i = await known(fresh); } catch { }
  return {comfy: d ? {address: comfy, version: d.system.comfyui_version || '', card: d.devices?.[0]?.name?.replace(/^cuda:\d+\s*/, '').replace(/\s*:.*$/, '') || '', vram: d.devices?.[0]?.type === 'cpu' ? 0 : Math.round((d.devices?.[0]?.vram_total || 0) / 2 ** 30)} : null,
    walks: [...new Set(readdirSync(join(HERE, 'walks')).map(f => /^(\w+)-front\.mp4$/.exec(f)?.[1]).filter(Boolean))],
    gestures: existsSync(GESTURES) ? [...new Set(readdirSync(GESTURES).filter(f => CLIP.test(f)).map(f => f.split('-')[0]))] : [],
    workflows: list.map(w => { const graphs = [w.draw, w.edit, w.walk].filter(Boolean); return {id: w.id, name: w.name, note: w.note, kind: w.kind, own: !!w.own, moves: !!w.moves, loose: !!w.walk && nodes(w.walk).some(([, n]) => n.class_type === 'WanAnimate2ToVideo'), draw: !!w.draw, edit: !!w.edit,
      old: i ? [...new Set(graphs.flatMap(g => nodes(g).map(([, n]) => n.class_type)))].filter(t => !i[t]) : [],
      models: (w.models || []).map(m => { const type = graphs[0][m.at[0]].class_type, all = choices(i, type, m.at[1]), hit = all.find(f => nice(f) === m.file) ?? all.find(f => nice(f).endsWith('/' + m.file)); return {folder: m.folder, file: m.file, url: m.url, size: m.size, have: hit || null, others: all}; })}; })};
}
const setAll = (g, at, v) => { for (const [id, k] of at) g[id].inputs[k] = v; return at.length; };

const PORTRAIT = [768, 1344];
export function upright(g) { // a standing person needs a tall picture, so workflows of your own get one where their size can be set
  const all = nodes(g); for (const [id, n] of all) { if (!('latent_image' in (n.inputs || {}))) continue; let v = n.inputs.latent_image;
    for (let i = 0; i < 20 && link(v); i++) { const b = g[v[0]], w = b?.inputs || {};
      if ('on_false' in w || 'on_true' in w) { const on = link(w.switch) ? !!g[w.switch[0]]?.inputs?.value : !!w.switch, empty = k => link(w[k]) && /^Empty.*Latent/.test(g[w[k][0]]?.class_type || ''), k = empty('on_false') ? 'on_false' : empty('on_true') ? 'on_true' : on ? 'on_true' : 'on_false'; if (empty(k)) w.switch = k === 'on_true'; v = w[k]; continue; } // "custom size" in ComfyUI's own edit workflow
      if (/^Empty.*Latent/.test(b?.class_type || '') && 'width' in w && 'height' in w) { [w.width, w.height] = PORTRAIT; } break; } }
  return g;
}

const FRAMES = 49, SAVES = /^(SaveVideo|SaveWEBM|VHS_VideoCombine|SaveImage|SaveImageAdvanced)$/;
export function fitWalk(g) { // sizes and length of the walks that come with this program, and no side-by-side video
  for (const [, n] of nodes(g)) if (n.class_type === 'WanAnimate2ToVideo') { const i = n.inputs; if (typeof i.length === 'number') i.length = FRAMES; let r = i;
    if (link(i.width)) { const size = g[i.width[0]]; r = link(size?.inputs?.image) ? g[size.inputs.image[0]]?.inputs : null; } const w = r && ('resize_type.width' in r ? 'resize_type.width' : 'width'), h = r && ('resize_type.height' in r ? 'resize_type.height' : 'height'); if (r && typeof r[w] === 'number' && typeof r[h] === 'number') { r[w] = 480; r[h] = 832; } }
  const from = (id, seen = new Set()) => { for (const v of Object.values(g[id]?.inputs || {})) if (link(v) && !seen.has(v[0])) { seen.add(v[0]); from(v[0], seen); } return seen; };
  const saves = nodes(g).filter(([, n]) => SAVES.test(n.class_type)).map(([id]) => id), extra = saves.filter(id => title(g[id]) !== 'RESULT' && saves.some(o => o !== id && from(id).has(o))); for (const id of extra) delete g[id]; // made from a video that is saved already: a comparison
  return g;
}

/* ---------- running ---------- */
const jobs = new Map(), client = randomUUID(); let socket = null;
function listen() { // how far along it is. Only a nicety: finishing is always read from ComfyUI's history
  try { socket?.close(); } catch { } socket = null; if (typeof WebSocket !== 'function') return;
  const s = socket = new WebSocket(comfy.replace(/^http/, 'ws') + '/ws?clientId=' + client);
  s.onmessage = e => { if (typeof e.data !== 'string') return; try { const {type, data} = JSON.parse(e.data), j = jobs.get(data?.prompt_id); if (!j) return; if (type === 'execution_start') j.at = 0; if (type === 'progress') j.at = data.value / (data.max || 1); if (type === 'executing' && data.node) { j.at = 0; j.doing = j.graph[data.node]?.class_type || ''; } } catch { } };
  s.onerror = () => { }; s.onclose = () => { if (socket === s) socket = null; };
}
async function upload(bytes, name, type) { const f = new FormData(); f.append('image', new Blob([bytes], {type}), name); f.append('overwrite', 'true'); const r = await ask('/upload/image', {method: 'POST', body: f, wait: 60000}); if (!r.ok) throw told('ComfyUI would not take the file ' + name, 502); const d = await r.json(); return d.subfolder ? d.subfolder + '/' + d.name : d.name; }
const why = d => { const n = Object.values(d?.node_errors || {}).flatMap(n => (n.errors || []).map(e => `${n.class_type}: ${e.details || e.message}`)); const gone = Object.values(d?.node_errors || {}).flatMap(n => n.errors || []).map(e => /'([^']+)' not in/.exec(e.details || '')?.[1]).filter(Boolean); if (gone.length) return 'It does not have ' + [...new Set(gone)].join(', ') + '.'; return (n[0] || d?.error?.message || 'unknown reason').slice(0, 400); };
export function fill(w, step, o) { // put the page's values into the boxes with capital titles
  const g = structuredClone(w[step]); if (!g) throw told(step === 'draw' ? 'This workflow only changes pictures. Add a reference picture, or choose another one.' : 'This workflow can’t do that step. Choose another one.');
  const at = slots(g), old = at.PROMPT[0] && g[at.PROMPT[0][0]].inputs[at.PROMPT[0][1]]; if (step === 'walk' && o.free) for (const [, n] of nodes(g)) if (n.class_type === 'WanAnimate2ToVideo' && typeof n.inputs.pose_end_percent === 'number') n.inputs.pose_end_percent = .7; /* the last steps no longer copy the walk video, so hair and cloth can go their own way */ if (w.own) step === 'walk' ? w.moves && fitWalk(g) : upright(g); if (old) for (const [, n] of nodes(g)) for (const k in n.inputs) if (n.inputs[k] === old) n.inputs[k] = o.prompt; /* the same words can sit in a second box */ if (!setAll(g, at.PROMPT, o.prompt)) throw told('The PROMPT box in that workflow has no text to fill in.');
  setAll(g, at.ACTION, o.action || ''); setAll(g, at.SEED, o.seed);
  if (o.picture) setAll(g, at.PICTURE, o.picture); if (o.motion) setAll(g, at.MOTION, o.motion);
  (w.models || []).forEach((m, i) => { const f = o.files?.[i]; if (typeof f === 'string' && g[m.at[0]]) g[m.at[0]].inputs[m.at[1]] = f; }); return g;
}
const PIC = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;
async function run(b) {
  if (!comfy && !await find()) throw told('ComfyUI is not running. Start it, then try again.', 502); if (!socket) listen();
  const w = workflows().find(w => w.id === b.workflow), step = ['draw', 'edit', 'walk'].includes(b.step) ? b.step : ''; if (!w || !step) throw told('Choose a workflow first.');
  const o = {prompt: String(b.prompt || '').slice(0, 6000), action: String(b.action || '').slice(0, 1000), free: b.free === true, files: Array.isArray(b.files) ? b.files : [], seed: Number.isSafeInteger(b.seed) && b.seed >= 0 ? b.seed : randomInt(2 ** 40)};
  if (step !== 'draw') { const m = PIC.exec(b.picture || ''); if (!m) throw told('That picture could not be read.'); o.picture = await upload(Buffer.from(m[2], 'base64'), `creator-${randomUUID().slice(0, 8)}.${m[1].slice(6)}`, m[1]); }
  if (step === 'walk' && w.moves && b.clip) { const m = /^data:(video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=]+)$/.exec(b.clip); if (!m) throw told('That video could not be read. Use an MP4, MOV or WebM file.'); o.motion = await upload(Buffer.from(m[2], 'base64'), `creator-${randomUUID().slice(0, 8)}.${{'video/mp4': 'mp4', 'video/webm': 'webm'}[m[1]] || 'mov'}`, m[1]); }
  else if (step === 'walk' && w.moves && b.gesture) { const f = `${b.gesture}-${b.view}.mp4`; if (!CLIP.test(f) || !existsSync(join(GESTURES, f))) throw told('Choose a gesture first.'); o.motion = await upload(readFileSync(join(GESTURES, f)), 'creator-gesture-' + f, 'video/mp4'); }
  else if (step === 'walk' && w.moves) { const f = `${b.move}-${b.view}.mp4`; if (!/^\w+-(front|back|side)\.mp4$/.test(f) || !existsSync(join(HERE, 'walks', f))) throw told('Choose a walk first.'); o.motion = await upload(readFileSync(join(HERE, 'walks', f)), 'creator-' + f, 'video/mp4'); }
  const graph = fill(w, step, o), r = await ask('/prompt', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt: graph, client_id: client}), wait: 60000}), d = await r.json().catch(() => null);
  if (!r.ok || !d?.prompt_id) throw told('ComfyUI refused the workflow. ' + why(d)); jobs.set(d.prompt_id, {graph, at: null, doing: ''}); while (jobs.size > 200) jobs.delete(jobs.keys().next().value); return {id: d.prompt_id, seed: o.seed};
}
const CLIP = /^[a-z0-9]{2,20}-(front|back|side)\.mp4$/;
const FILM = /\.(mp4|webm|mov)$/i, STILL = /\.(png|jpe?g|webp)$/i;
export function result(graph, outputs) { // the RESULT box if there is one, otherwise whatever was saved last
  const all = Object.entries(outputs || {}).flatMap(([id, o]) => Object.values(o || {}).flat().filter(f => f && typeof f === 'object' && typeof f.filename === 'string' && (FILM.test(f.filename) || STILL.test(f.filename))).map(f => ({f, mine: title(graph[id]) === 'RESULT', saved: f.type === 'output'})));
  return (all.filter(x => x.mine).at(-1) || all.filter(x => x.saved).at(-1) || all.at(-1))?.f || null;
}
const clue = m => /out of memory|OutOfMemory|allocat/i.test(m) ? 'Your graphics card ran out of memory. Close other programs, or choose the lighter workflow. ' : '';
async function job(id) {
  const j = jobs.get(id); if (!j) throw told('That job is no longer known. Start it again.', 404);
  const r = await ask('/history/' + id), h = r.ok ? (await r.json())[id] : null;
  if (!h) { if (j.gone > 5) return {state: 'failed', why: 'It was stopped.'}; const q = await (await ask('/queue')).json().catch(() => null), has = l => (l || []).some(x => x?.[1] === id); if (q && !has(q.queue_running) && !has(q.queue_pending)) j.gone = (j.gone || 0) + 1; else j.gone = 0; return {state: q && has(q.queue_pending) ? 'waiting' : 'working', at: j.at, doing: j.doing}; }
  if (h.status?.status_str === 'error') { const m = (h.status.messages || []).find(m => m[0] === 'execution_error')?.[1]; return {state: 'failed', why: m ? clue(String(m.exception_type) + m.exception_message) + `ComfyUI stopped at ${m.node_type}: ${String(m.exception_message).trim().slice(0, 300)}` : 'It was stopped.'}; }
  const f = result(j.graph, h.outputs); if (!f) return {state: 'failed', why: 'The workflow finished but saved no picture or video.'}; j.file = f; return {state: 'done', video: FILM.test(f.filename)};
}
async function stop() { for (const id of jobs.keys()) { const j = jobs.get(id); if (j.file) continue; await ask('/queue', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({delete: [id]})}).catch(() => { }); await ask('/interrupt', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({prompt_id: id})}).catch(() => { }); } return {}; }

/* ---------- saving ---------- */
export const tidyName = n => String(n || '').normalize('NFC').replace(/[^\p{L}\p{N} '’()+&_-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).trim();
function save(b) {
  const name = tidyName(b.name); if (!name || !/^[\p{L}\p{N}]/u.test(name) || /^(con|prn|aux|nul|com\d|lpt\d)$/i.test(name)) throw told('Give the character a name first. Use letters and numbers.');
  const files = Object.entries(b.files || {}).map(([k, v]) => { if (!/^(sheet|front|front34|side|back34|back|walk-front|walk-back|walk-side|cutout|gesture-[a-z0-9]{2,20}-(front|side|back))$/.test(k)) throw told('Unknown file.'); const m = /^data:(image\/png|video\/mp4|video\/webm);base64,([A-Za-z0-9+/=]+)$/.exec(v); if (!m) throw told('A file could not be read.'); return [k, m[1].split('/')[1], Buffer.from(m[2], 'base64')]; });
  if (b.into != null) { // new gestures for a character that is saved already go into its own folder. Nothing else there is touched
    const dir = kept().includes(b.into) && inside(b.into); if (!dir) throw told('That character is not in the folder “characters” any more.', 404); if (!files.length || files.some(f => !f[0].startsWith('gesture-'))) throw told('There is nothing to add.'); let recipe = {}; try { recipe = JSON.parse(readFileSync(join(dir, 'recipe.json'), 'utf8')); } catch { }
    for (const [k, ext, data] of files) { for (const x of ['mp4', 'webm']) if (x !== ext) rmSync(join(dir, `${k}.${x}`), {force: true}); writeFileSync(join(dir, `${k}.${ext}`), data); } recipe.gestures = {...recipe.gestures, ...b.recipe?.gestures}; writeFileSync(join(dir, 'recipe.json'), JSON.stringify(recipe, null, 1).slice(0, 50000)); return {folder: dir, added: true};
  }
  const thing = b.recipe?.kind === 'thing', out = thing ? THINGS : OUT; if (!files.some(f => f[0] === 'sheet')) throw told('There is nothing to save yet.'); mkdirSync(out, {recursive: true}); let dir = join(out, name); for (let i = 2; existsSync(dir); i++) dir = join(out, `${name}, try ${i}`); mkdirSync(dir); if (!thing) mkdirSync(join(dir, 'views')); // never writes over an earlier one
  for (const [k, ext, data] of files) writeFileSync(k === 'sheet' ? join(dir, name + '.png') : /^(walk|gesture)-/.test(k) ? join(dir, `${k}.${ext}`) : k === 'cutout' ? join(dir, name + ', cut out.png') : join(dir, 'views', `${k}.${ext}`), data);
  writeFileSync(join(dir, 'recipe.json'), JSON.stringify(b.recipe || {}, null, 1).slice(0, 50000)); return {folder: dir, name: basename(dir)};
}

const FILES = ['front', 'front34', 'side', 'back34', 'back'], inside = n => typeof n === 'string' && n === basename(n) && !n.startsWith('.') && existsSync(join(OUT, n, 'views')) ? join(OUT, n) : null;
function kept() { return existsSync(OUT) ? readdirSync(OUT, {withFileTypes: true}).filter(d => d.isDirectory() && inside(d.name) && FILES.every(f => existsSync(join(OUT, d.name, 'views', f + '.png')))).map(d => d.name).sort((a, b) => a.localeCompare(b)) : []; }
function open(n) { // a saved character, back onto the page
  const dir = kept().includes(n) && inside(n); if (!dir) throw told('That character is not in the folder “characters” any more.', 404); let recipe = {}; try { recipe = JSON.parse(readFileSync(join(dir, 'recipe.json'), 'utf8')); } catch { }
  const files = {}; for (const f of FILES) files[f] = 'data:image/png;base64,' + readFileSync(join(dir, 'views', f + '.png')).toString('base64'); for (const v of ['front', 'back', 'side']) for (const x of ['mp4', 'webm']) { const f = join(dir, `walk-${v}.${x}`); if (existsSync(f) && !files['walk-' + v]) files['walk-' + v] = `data:video/${x};base64,` + readFileSync(f).toString('base64'); }
  for (const f of readdirSync(dir)) { const m = /^(gesture-[a-z0-9]{2,20}-(?:front|side|back))\.(mp4|webm)$/.exec(f); if (m) files[m[1]] = `data:video/${m[2]};base64,` + readFileSync(join(dir, f)).toString('base64'); }
  const tops = readdirSync(dir).filter(f => f.toLowerCase().endsWith('.png') && !f.endsWith(', cut out.png')), sheet = tops.find(f => f === tidyName(recipe.name) + '.png') || tops[0]; if (sheet) files.sheet = 'data:image/png;base64,' + readFileSync(join(dir, sheet)).toString('base64'); // the game asks for the big sheet
  return {recipe, files, name: sheet ? sheet.slice(0, -4) : n};
}

/* ---------- the people who are in the game already: all of them get gestures with one button ---------- */
const CAST = join(HERE, 'game people'), DONE = join(HERE, 'finished gestures'), SIDE = ['front', 'side', 'back'], PARTS = {strike: SIDE, wave: ['front'], cheer: ['front'], yell: ['front'], cry: ['front'], sleep: ['front']}; // the strike is drawn first: it needs the other model
const castList = () => { let l = []; try { l = JSON.parse(readFileSync(join(CAST, 'people.json'), 'utf8')); } catch { } return l.filter(p => /^[A-Za-z]{2,20}$/.test(p?.name) && SIDE.every(v => existsSync(join(CAST, `${p.name}-${v}.webp`)))); };
function cast() { const people = castList().map(({name, about}) => ({name, about: String(about || ''), left: Object.entries(PARTS).flatMap(([id, l]) => existsSync(join(GESTURES, id + '-front.mp4')) ? l.filter(v => !['mp4', 'webm'].some(x => existsSync(join(DONE, name, `gesture-${id}-${v}.${x}`)))).map(v => [id, v]) : [])})); return {people, each: Object.values(PARTS).flat().length, folder: DONE}; }
function castOne(name) { const p = castList().find(p => p.name === name); if (!p) throw told('That person is not in the folder “game people”.', 404); const files = {}; for (const v of SIDE) files[v] = 'data:image/webp;base64,' + readFileSync(join(CAST, `${name}-${v}.webp`)).toString('base64');
  for (const [id, l] of Object.entries(PARTS)) for (const v of l) for (const x of ['mp4', 'webm']) { const f = join(DONE, name, `gesture-${id}-${v}.${x}`); if (existsSync(f)) files[`gesture-${id}-${v}`] = `data:video/${x};base64,` + readFileSync(f).toString('base64'); } return {about: String(p.about || ''), files}; }
function castSave(b) { // one finished film, straight away
  if (!castList().some(p => p.name === b.name) || !PARTS[b.id]?.includes(b.view)) throw told('Unknown person or gesture.'); const m = /^data:video\/(mp4|webm);base64,([A-Za-z0-9+/=]+)$/.exec(b.film); if (!m) throw told('The film could not be read.'); const dir = join(DONE, b.name), at = join(dir, `gesture-${b.id}-${b.view}`), note = join(dir, 'recipe.json'); mkdirSync(dir, {recursive: true});
  writeFileSync(at + '.part', Buffer.from(m[2], 'base64')); for (const x of ['mp4', 'webm']) rmSync(`${at}.${x}`, {force: true}); renameSync(at + '.part', `${at}.${m[1]}`); let q = {}; try { q = JSON.parse(readFileSync(note, 'utf8')); } catch { }
  const g = b.about || {}; writeFileSync(note, JSON.stringify({...q, name: b.name, gestures: {...q.gestures, [b.id]: {label: String(g.label || '').slice(0, 24), zoom: Number(g.zoom) || 1, round: g.round === true}}, seeds: {...q.seeds, [`${b.id}-${b.view}`]: Number(b.seed) || 0}, ...(b.id === 'strike' ? {weapon: String(b.weapon || '').slice(0, 120)} : {}), notGreen: [...(q.notGreen || []).filter(k => k !== `${b.id}-${b.view}`), ...(b.green === false ? [`${b.id}-${b.view}`] : [])]}, null, 1)); return {saved: true};
}

/* ---------- the page ---------- */
const TYPE = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.mp4': 'video/mp4'};
const SAFE = {'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' data: blob:; connect-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'cache-control': 'no-store'};
const read = async q => { const l = []; let n = 0; for await (const c of q) { n += c.length; if (n > MOST) throw told('That is too big.', 413); l.push(c); } try { return JSON.parse(Buffer.concat(l).toString('utf8')); } catch { throw told('That could not be read.'); } };
export const server = createServer(async (q, s) => {
  const json = (d, code = 200) => { s.writeHead(code, {...SAFE, 'content-type': 'application/json'}); s.end(JSON.stringify(d)); };
  try {
    if (![`127.0.0.1:${PORT}`, `localhost:${PORT}`].includes(q.headers.host)) return json({why: 'Not here.'}, 403); // other websites can't reach in
    const u = new URL(q.url, ORIGIN), p = u.pathname;
    if (q.method === 'POST') {
      if (q.headers.origin !== 'http://' + q.headers.host || !/^application\/json/.test(q.headers['content-type'] || '')) return json({why: 'Not here.'}, 403); const b = await read(q);
      if (p === '/run') return json(await run(b)); if (p === '/stop') return json(await stop()); if (p === '/save') return json(save(b)); if (p === '/cast-save') return json(castSave(b));
      if (p === '/add') { const id = tidyName(basename(String(b.name || ''), '.json')).replace(/[()+&]/g, '') || 'workflow'; readOwn(id, b.graph); mkdirSync(OWN, {recursive: true}); writeFileSync(join(OWN, id + '.json'), JSON.stringify(b.graph, null, 1)); return json({id: 'my-' + id}); }
      return json({why: 'Not here.'}, 404);
    }
    if (q.method !== 'GET') return json({why: 'Not here.'}, 405);
    if (p === '/kept') return json(kept()); if (p === '/cast') return json(cast()); if (p === '/cast-one') return json(castOne(u.searchParams.get('name'))); if (p === '/pause') { await new Promise(r => setTimeout(r, 1000)); return json({}); } if (p === '/open') return json(open(u.searchParams.get('name'))); if (p === '/state') return json(await state(u.searchParams.has('fresh'))); if (p.startsWith('/job/')) return json(await job(p.slice(5)));
    if (p.startsWith('/file/')) { const f = jobs.get(p.slice(6))?.file; if (!f) return json({why: 'Not here.'}, 404); const r = await ask('/view?' + new URLSearchParams({filename: f.filename, subfolder: f.subfolder || '', type: f.type || 'output'}), {wait: 120000}); if (!r.ok) throw told('ComfyUI could not hand over the result.', 502); const kind = FILM.test(f.filename) ? {webm: 'video/webm'}[f.filename.split('.').pop().toLowerCase()] || 'video/mp4' : {png: 'image/png', webp: 'image/webp'}[f.filename.split('.').pop().toLowerCase()] || 'image/jpeg'; s.writeHead(200, {...SAFE, 'content-type': kind}); return s.end(Buffer.from(await r.arrayBuffer())); }
    const name = p === '/' ? 'index.html' : p.slice(1), g = /^gesture-([a-z0-9]{2,20}-(?:front|back|side|look)\.mp4)$/.exec(name); if (g && existsSync(join(GESTURES, g[1]))) { s.writeHead(200, {...SAFE, 'content-type': 'video/mp4'}); return s.end(readFileSync(join(GESTURES, g[1]))); } const dir = /^\w+-(front|back|side)\.mp4$/.test(name) ? 'walks' : 'page'; if (!/^[\w-]+\.(html|js|css|mp4)$/.test(name) || !existsSync(join(HERE, dir, name))) return json({why: 'Not here.'}, 404);
    s.writeHead(200, {...SAFE, 'content-type': TYPE[extname(name)]}); s.end(readFileSync(join(HERE, dir, name)));
  } catch (e) { if (!e.told) console.error(e); if (!s.headersSent) json({why: e.told ? e.message : 'Something went wrong here. The black window has the details.'}, e.code > 0 ? e.code : 500); else s.end(); }
});
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  server.on('error', e => { console.log(e.code === 'EADDRINUSE' ? `\nThe creator is already running. Open ${ORIGIN}\n` : e.message); process.exitCode = 1; });
  server.listen(PORT, '127.0.0.1', async () => {
    console.log(`\nCharacter creator: ${ORIGIN}\nKeep this window open. Close it to stop.\n`); const d = await find().catch(e => (console.log(e.message), null)); console.log(d ? `Found ComfyUI at ${comfy}` : 'ComfyUI is not running yet. Start it and the page will notice.');
    if (!process.env.NO_BROWSER) { const [c, ...a] = process.platform === 'win32' ? ['cmd', '/c', 'start', '', ORIGIN] : [process.platform === 'darwin' ? 'open' : 'xdg-open', ORIGIN]; spawn(c, a, {stdio: 'ignore', detached: true}).on('error', () => { }).unref(); }
  });
}
