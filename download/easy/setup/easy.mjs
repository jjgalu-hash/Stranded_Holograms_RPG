// The easy start: checks Ollama and its models, keeps run-log.txt, and then starts the game like start.mjs does.
import {appendFileSync, existsSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import os from 'node:os';
import {notes, begin, readFolder} from '../start.mjs';

const HERE = join(dirname(fileURLToPath(import.meta.url)), '..'), LOG = join(HERE, 'run-log.txt'), AT = 'http://127.0.0.1:11434', SMALL = 'gemma4:e2b', PAGE = 'https://ollama.com/download/windows', test = process.env.BBB_TEST;
/* ---------- the log ---------- */
// It is made to be sent to somebody: no keys, no names of people, computers or folders, and nothing anybody said in the game
const quiet = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), user = (() => { try { return os.userInfo().username; } catch (e) { return ''; } })();
const hide = [[HERE, '[game folder]'], [os.homedir(), '[home]'], [os.hostname(), '[computer]'], [user, '[name]']].filter(([v]) => v?.length > 2).flatMap(([v, n]) => [...new Set([v, v.replaceAll('\\', '/'), v.replaceAll('\\', '\\\\'), encodeURI(v.replaceAll('\\', '/'))])].map(v => [new RegExp(quiet(v), 'gi'), n]));
const secrets = () => { try { const v = readFolder(HERE).values; return Object.keys(v).filter(k => k.endsWith('_KEY')).map(k => v[k]); } catch (e) { return []; } };
export const clean = t => { let s = String(t); for (const k of secrets()) s = s.replaceAll(k, '[key]'); s = s.replace(/\b(sk-|xai-|AIza)[\w-]{8,}/g, '[key]'); for (const [re, n] of hide) s = s.replace(re, n); return s.replace(/[^\S\n]+/g, ' ').replace(/[\x00-\x09\x0b-\x1f\x7f]/g, ''); };
const note = t => { const time = new Date().toTimeString().slice(0, 8), s = clean(t).split('\n').filter(l => l.trim()).map(l => `${time}  ${l}\r\n`).join(''); try { appendFileSync(LOG, s); } catch (e) { } }, say = t => { console.log(t); note(t); };
notes.write = note; for (const k of ['uncaughtException', 'unhandledRejection']) process.on(k, e => { say('Something broke: ' + (e?.stack || e)); process.exit(1); });

/* ---------- Ollama ---------- */
const nap = ms => new Promise(r => setTimeout(r, ms)), get = async (path, body, ms = 3000) => { const r = await fetch(AT + path, {...(body ? {method: 'POST', body: JSON.stringify(body)} : {}), redirect: 'error', signal: AbortSignal.timeout(ms)}); if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`); return r; };
const running = async () => { try { return (await (await get('/api/version')).json()).version || 'unknown'; } catch (e) { return null; } };
const program = () => { const E = process.env, w = process.platform === 'win32', name = w ? 'ollama.exe' : 'ollama'; return [...(E.PATH || E.Path || '').split(w ? ';' : ':').filter(Boolean).map(d => join(d.replace(/"/g, ''), name)), ...(w ? [E.LOCALAPPDATA && join(E.LOCALAPPDATA, 'Programs', 'Ollama', name), E.ProgramFiles && join(E.ProgramFiles, 'Ollama', name)] : [])].find(p => p && existsSync(p)); };
const open = url => { if (test) return note('would open ' + url); const [c, l] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; try { const p = spawn(c, l, {stdio: 'ignore', detached: true}); p.on('error', () => { }); p.unref(); } catch (e) { } };
let lines = null, shut = false; const ask = text => { console.log(text); if (!lines) { lines = createInterface({input: process.stdin}); lines.once('close', () => { shut = true; }); } if (shut) return Promise.resolve(''); return new Promise(r => { lines.once('line', l => r(l.trim().toLowerCase())); lines.once('close', () => r('')); }); };
async function wake(exe) { // starts Ollama and waits for it. It stops again when this window closes
  say('Ollama is installed but not running. Starting it...'); let died = ''; const p = spawn(exe, ['serve'], {stdio: 'ignore'}); p.on('error', e => { died = e.code || 'error'; }); p.on('exit', c => { died ||= 'code ' + c; }); p.unref();
  for (let i = 0; i < 40; i++) { const v = await running(); if (v) return v; if (died) break; await nap(1000); } note(`Ollama did not start (${died || 'no answer after 40 seconds'})`); return null;
}
async function ollama() { // → its version, or null to play without it
  let v = await running(); if (v) return v; let exe = program(); if (exe && (v = await wake(exe))) return v;
  if (exe) { say('Ollama is installed but doesn’t answer. Open Ollama from the Start menu.'); } else { say(`Ollama isn’t installed yet. Its official page opens in your browser now: ${PAGE}\nDownload it there and run the installer. It’s free.`); open(PAGE); }
  let skip = false; ask('This window goes on by itself as soon as Ollama runs. To play without it, press Enter.').then(() => { skip = true; });
  for (let i = 1; !skip; i++) { await nap(2000); if (v = await running()) return v; if (!exe && (exe = program()) && i > 2) { await nap(5000); if (v = await running() || await wake(exe)) return v; } } note('Playing without Ollama was chosen.'); return null;
}
const sizeOf = m => m.details?.parameter_size || '?', cloudy = m => /[:-]cloud$/i.test(m.name) || m.remote_host || m.remote_model, usable = m => !cloudy(m) && !/embed/i.test(m.name) && (!Array.isArray(m.capabilities) || m.capabilities.includes('completion'));
const list = async () => { const l = (await (await get('/api/tags')).json()).models || []; return {all: l, good: l.filter(usable)}; };
async function fetchModel(name) {
  say(`Getting ${name}. You can leave this window alone.`); const r = await get('/api/pull', {model: name}, 6 * 3600e3), d = new TextDecoder(); let rest = '', shown = -1, bad = '', done = false;
  for await (const b of r.body) { rest += d.decode(b, {stream: true}); const l = rest.split('\n'); rest = l.at(-1).endsWith('}') ? '' : l.pop(); for (const t of l) { let o; try { o = JSON.parse(t); } catch (e) { continue; } if (o.error) bad = o.error; if (o.status === 'success') done = true; if (o.total > 1e8 && o.completed) { const n = Math.floor(o.completed / o.total * 100); if (n !== shown) { shown = n; process.stdout.write(`\r  ${n}% of ${(o.total / 1e9).toFixed(1)} GB   `); } } } }
  console.log(''); if (bad || !done) throw new Error(bad || 'It stopped halfway.'); say(`${name} is here.`);
}
async function models() {
  let {all, good} = await list(); note(`Ollama has ${all.length} model${all.length === 1 ? '' : 's'}`);
  while (!good.length) {
    say(all.length ? 'The models in Ollama can’t be used here: they run on Ollama’s own servers, or can’t talk.' : 'Ollama has no model yet. A model is the mind the villagers think with.');
    const a = await ask(`Type Y and press Enter to get ${SMALL}, a small one that talks and builds (a few GB).\nPress only Enter to play without a model.`); if (!['y', 'yes'].includes(a)) { note('No model was chosen.'); return good; }
    try { await fetchModel(SMALL); } catch (e) { say(`That didn’t work: ${e.message}`); } ({all, good} = await list());
  }
  say('Your Ollama models:\n' + good.map(m => `  ${m.name}  (${sizeOf(m)}, ${(m.size / 1e9).toFixed(1)} GB)`).join('\n')); for (const m of all.filter(m => !good.includes(m))) note(`  not used: ${m.name}${cloudy(m) ? ', runs on Ollama’s servers' : ''}`); return good;
}
async function warm(l) { // loads the model the game starts with, so the first answer comes sooner, and notes whether the graphics card does the work
  const n = m => { const p = /^([\d.]+)\s*([BM])$/i.exec(sizeOf(m)); return p ? p[1] / (/m/i.test(p[2]) ? 1000 : 1) : 99; }, fits = l.filter(m => n(m) <= 5).sort((a, b) => n(b) - n(a)), m = fits[0] || [...l].sort((a, b) => n(a) - n(b))[0], t = Date.now();
  try { await get('/api/generate', {model: m.name, keep_alive: '15m', options: {num_ctx: 8192}, stream: false}, 290000); const p = (await (await get('/api/ps')).json()).models?.find(x => x.name === m.name); note(`${m.name} loaded in ${Math.round((Date.now() - t) / 1000)} seconds${p?.size ? `, ${Math.round((p.size_vram || 0) / p.size * 100)}% of it in graphics memory according to Ollama, ${(p.size / 1e9).toFixed(1)} GB` : ''}`); }
  catch (e) { say(`${m.name} could not be loaded: ${e.message}`); }
}

note(`Node.js ${process.version}, ${os.type()} ${os.release()} ${process.arch}, ${os.cpus()[0]?.model.trim()}, ${Math.round(os.totalmem() / 1e9)} GB memory, ${Math.round(os.freemem() / 1e9)} GB free`);
if (+process.versions.node.split('.')[0] >= 22) {
  const v = await ollama(); if (v) say(`Ollama ${v} is running.`); let l = []; if (v) try { l = await models(); } catch (e) { say('Ollama’s models could not be read: ' + e.message); } lines?.close(); process.stdin.pause?.();
  await begin(); if (l.length) warm(l);
} else say('This needs Node.js 22 or newer.');
