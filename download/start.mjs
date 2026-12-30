// BigBangBuilder, download version. This small program shows the game to your own browser and carries messages to the AI companies.
// It uses nothing but Node.js itself. Your keys are read from keys.env, stay in this program, and go only to the company each one belongs to.
import {createServer} from 'node:http';
import {readFileSync, writeFileSync, renameSync, readdirSync, statSync, lstatSync, existsSync, mkdirSync, chmodSync} from 'node:fs';
import {join, dirname, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';

const HERE = dirname(fileURLToPath(import.meta.url)), PORT = 4747, ORIGIN = 'http://127.0.0.1:' + PORT; // the browser keeps your island under this address, so it never changes
const say = t => console.log(t), stop = t => { say('\n' + t + '\n'); process.exitCode = 1; };
const own = (o, k) => Object.hasOwn(o, k) ? o[k] : undefined;

/* ---------- keys.env ---------- */
const FIELDS = ['GROK_API_KEY', 'GEMINI_API_KEY', 'OPENAI_API_KEY', 'ANTHROPIC_API_KEY', 'OLLAMA_MODEL', 'VILLAGERS', 'DAILY_LIMIT_USD'];
// Other programs call the same keys by other names, so a .env made for one of them works here too
const ALSO = {XAI_API_KEY: 'GROK_API_KEY', XAI_KEY: 'GROK_API_KEY', GROK_KEY: 'GROK_API_KEY', GOOGLE_API_KEY: 'GEMINI_API_KEY', GOOGLE_AI_API_KEY: 'GEMINI_API_KEY', GOOGLE_GEMINI_API_KEY: 'GEMINI_API_KEY', GOOGLE_GENERATIVE_AI_API_KEY: 'GEMINI_API_KEY', GEMINI_KEY: 'GEMINI_API_KEY', OPENAI_KEY: 'OPENAI_API_KEY', ANTHROPIC_KEY: 'ANTHROPIC_API_KEY', CLAUDE_API_KEY: 'ANTHROPIC_API_KEY', CLAUDE_KEY: 'ANTHROPIC_API_KEY'};
const CLOUDY = /[:-]cloud$/i;
export function readFolder(dir) { // keys.env, and a .env copied from another program fills in what is missing there
  const out = {values: {}, notes: [], found: []};
  for (const name of ['keys.env', '.env']) { const file = join(dir, name); if (!existsSync(file) || !statSync(file).isFile()) continue; if (process.platform !== 'win32' && !lstatSync(file).isSymbolicLink()) try { if (statSync(file).mode & 0o077) chmodSync(file, 0o600); } catch (e) { }
    const got = readKeys(readFileSync(file)); out.found.push(name); if (name === '.env') for (const k of FIELDS.slice(4)) delete got.values[k]; /* only keys: settings belong in keys.env */ out.values = {...got.values, ...out.values}; out.notes.push(...got.notes.map(n => `${name}: ${n}`)); }
  return out;
}
export function readKeys(buf) { // → {values, notes}. Notes never contain a value
  const text = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString('utf16le') : buf.toString('utf8'), values = {}, spare = {}, notes = []; let others = 0;
  for (const raw of text.replace(/^\ufeff/, '').split(/\r\n|\r|\n/)) {
    const line = raw.trim().replace(/^export\s+/, ''); if (!line || line.startsWith('#')) continue; const at = line.indexOf('='), k = line.slice(0, at).trim(), rest = line.slice(at + 1).trim(), v = (/^(["'])(.*?)\1\s*(?:#.*)?$/.exec(rest)?.[2] ?? rest.replace(/(^|\s+)#.*$/, '')).trim();
    if (at < 1 || !FIELDS.includes(k) && !own(ALSO, k)) { others++; continue; }
    if (v) { if (own(ALSO, k)) (spare[ALSO[k]] ||= []).push([k, v]); else values[k] = v; }
  }
  if (others) notes.push(`${others} line${others === 1 ? '' : 's'} in there ${others === 1 ? 'has' : 'have'} a name this game doesn’t use, and ${others === 1 ? 'was' : 'were'} left alone.`);
  const kind = v => v.startsWith('sk-ant-') ? 'ANTHROPIC_API_KEY' : v.startsWith('xai-') ? 'GROK_API_KEY' : v.startsWith('AIza') ? 'GEMINI_API_KEY' : v.startsWith('sk-') ? 'OPENAI_API_KEY' : null;
  for (const k of FIELDS.slice(0, 4)) for (const [name, v] of [[k, values[k]], ...(spare[k] || [])]) if (v && (name === k || !values[k])) { // the game's own name counts first
    values[k] = v; const looks = kind(v); let bad = '';
    if (!/^[\x21-\x7e]{8,400}$/.test(v)) bad = 'it has spaces or odd characters in it'; else if (looks && looks !== k) bad = `it looks like the key for ${looks}`;
    if (bad) { notes.push(`${name} was not used, because ${bad}.`); delete values[k]; } // never send one company's key to another
  }
  if (values.OLLAMA_MODEL && !/^[\w.:\/-]{1,100}$/.test(values.OLLAMA_MODEL)) { notes.push('OLLAMA_MODEL was not used, because it doesn’t look like a model name.'); delete values.OLLAMA_MODEL; }
  if (values.OLLAMA_MODEL && CLOUDY.test(values.OLLAMA_MODEL)) { notes.push('OLLAMA_MODEL was not used, because that model runs on Ollama’s own servers, not on this computer.'); delete values.OLLAMA_MODEL; }
  return {values, notes};
}

/* ---------- the companies ---------- */
// Prices are US dollars per million tokens, checked 2026-12-28. They are only used for the daily limit; the company's own bill is what counts.
const MODELS = {
  'claude-haiku-5-5': [.1, .5], 'claude-opus-5-6': [4, 20], 'grok-4.3': [1.25, 2.5], 'grok-4.7': [2, 6], 'gpt-6-luna': [.1, .5], 'gpt-6.2-sol': [2, 10], 'gemini-3.5-flash-lite': [.3, 2.5], 'gemini-3.8-flash': [1.5, 7.5],
};
const TICKS = 1e10, MOST = 6000; // MOST: tokens in one answer
const oops = code => Object.assign(new Error(code), {code}); // only these short codes ever reach the page or the window
const n0 = v => Number.isFinite(v) && v > 0 ? v : 0;
const merged = turns => turns.reduce((l, t) => { const e = l.at(-1); if (e?.role === t.role) e.content += '\n\n' + t.content; else l.push({...t}); return l; }, []);
const outText = r => { const c = (Array.isArray(r.output) ? r.output : []).filter(o => o?.type === 'message').flatMap(o => Array.isArray(o.content) ? o.content : []); if (c.some(p => p?.type === 'refusal')) throw oops('refused'); return c.filter(p => p?.type === 'output_text').map(p => p.text).join(''); };
const COMPANIES = {
  claude: {key: 'ANTHROPIC_API_KEY', name: 'Claude', at: 'https://api.anthropic.com', models: ['claude-haiku-5-5', 'claude-opus-5-6'], auth: k => ({'x-api-key': k, 'anthropic-version': '2026-10-21'}),
    talk: (model, turns) => ({path: '/v1/messages', head: model.includes('opus') ? {'anthropic-beta': 'server-side-fallback-2026-07-01'} : {}, body: {model, max_tokens: MOST, output_config: {effort: 'low'}, messages: turns, ...(model.includes('opus') ? {fallbacks: 'default'} : {})}}),
    read: r => { if (r.stop_reason === 'refusal') throw oops('refused'); return {text: (r.content || []).filter(p => p?.type === 'text').map(p => p.text).join(''), used: [n0(r.usage?.input_tokens), n0(r.usage?.output_tokens)], model: typeof r.model !== 'string' || /haiku|opus-5-6/.test(r.model)}; }}, // Claude can pass a question to an older model
  grok: {key: 'GROK_API_KEY', name: 'Grokbot', at: 'https://api.grok.com', models: ['grok-4.3', 'grok-4.7'], auth: k => ({authorization: 'Bearer ' + k}),
    talk: (model, turns) => ({path: '/v1/responses', body: {model, input: turns, max_output_tokens: MOST, store: false}}),
    read: r => ({text: outText(r), used: [n0(r.usage?.input_tokens), n0(r.usage?.output_tokens)], cost: n0(r.usage?.cost_in_usd_ticks) / TICKS}),
    draw: {label: 'Grokbot, about 4 cents', hold: .1, ask: (prompt, pic) => ({path: pic ? '/v1/images/edits' : '/v1/images/generations', body: {model: 'grok-imagine-image-2.0', prompt, aspect_ratio: '16:9', resolution: '1k', response_format: 'b64_json', n: 1, ...(pic ? {image: {url: 'data:image/png;base64,' + pic.toString('base64')}} : {})}}),
      read: r => ({data: r.data?.[0]?.b64_json, cost: n0(r.usage?.cost_in_usd_ticks) / TICKS || .04})}},
  gpt: {key: 'OPENAI_API_KEY', name: 'GPT', at: 'https://api.openai.com', models: ['gpt-6-luna', 'gpt-6.2-sol'], auth: k => ({authorization: 'Bearer ' + k}),
    talk: (model, turns) => ({path: '/v1/responses', body: {model, input: turns, max_output_tokens: MOST, reasoning: {effort: 'low'}, store: false}}),
    read: r => ({text: outText(r), used: [n0(r.usage?.input_tokens), n0(r.usage?.output_tokens)]}),
    draw: {label: 'GPT, price depends on the picture', hold: .25, ask: (prompt, pic) => { const o = {model: 'gpt-image-2.6-flare', prompt, size: '1536x864', quality: 'medium', output_format: 'png'}; if (!pic) return {path: '/v1/images/generations', body: o}; const form = new FormData(); for (const k in o) form.append(k, o[k]); form.append('image[]', new Blob([pic], {type: 'image/png'}), 'people.png'); return {path: '/v1/images/edits', form}; },
      read: r => { const u = r.usage || {}, i = n0(u.input_tokens_details?.image_tokens); return {data: r.data?.[0]?.b64_json, cost: ((n0(u.input_tokens) - i) * 5 + i * 8 + n0(u.output_tokens) * 30) / 1e6 || .25}; }}},
  gemini: {key: 'GEMINI_API_KEY', name: 'Gemini', at: 'https://generativelanguage.googleapis.com', models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash'], auth: k => ({'x-goog-api-key': k}),
    talk: (model, turns) => ({path: `/v1beta/models/${model}:generateContent`, body: {contents: turns.map(t => ({role: t.role === 'assistant' ? 'model' : 'user', parts: [{text: t.content}]})), generationConfig: {maxOutputTokens: MOST}}}),
    read: r => { const c = r.candidates?.[0]; if (r.promptFeedback?.blockReason || /SAFETY|PROHIBITED|BLOCKLIST/.test(c?.finishReason || '')) throw oops('refused'); return {text: (c?.content?.parts || []).filter(p => !p.thought).map(p => p.text || '').join(''), used: [n0(r.usageMetadata?.promptTokenCount), n0(r.usageMetadata?.candidatesTokenCount) + n0(r.usageMetadata?.thoughtsTokenCount)]}; },
    draw: {label: 'Gemini, about 7 cents', hold: .12, ask: (prompt, pic) => ({path: '/v1/models/gemini-3.1-flash-image:generateContent', body: {contents: [{role: 'user', parts: [{text: prompt}, ...(pic ? [{inline_data: {mime_type: 'image/png', data: pic.toString('base64')}}] : [])]}], generationConfig: {responseModalities: ['TEXT', 'IMAGE'], responseFormat: {image: {aspectRatio: '16:9', imageSize: '1K'}}}}}),
      read: r => { const p = (r.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.inlineData || p.inline_data).find(Boolean); return {data: p?.data, cost: .067}; }}},
  ollama: {free: true, name: 'Ollama', at: 'http://127.0.0.1:11434', auth: () => ({}), read: (r, turns) => ({text: unform(r.message?.content, turns), used: [0, 0]}),
    talk: (model, turns, m) => { // Small models forget the last part of the game's long instructions, so Ollama holds them to a form. Ollama's own default window (4096 tokens on most computers) can cut the start off, so the size is set here
      const form = m.plain ? null : formFor(turns), most = 2000, need = Buffer.byteLength(JSON.stringify(turns)) / 2.6 + most + 400;
      return {path: '/api/chat', body: {model, stream: false, keep_alive: '15m', messages: form ? [...turns.slice(0, -1), {role: 'user', content: turns.at(-1).content + '\n\n' + form.ask}] : turns, options: {num_ctx: need <= 8192 ? 8192 : need <= 16384 ? 16384 : 32768, num_predict: most}, ...(form ? {format: form.format} : {}), ...(m.thinks && !m.plain ? {think: false} : {})}}; }},
};
// The game expects spoken words, then @@DO and a plan, then @@SELF and who they are now. A local model fills in a form instead, and this turns it back
const text = n => ({type: 'string', maxLength: n}), TEXT = text(160), INT = {type: 'integer'}, one = v => ({type: 'string', enum: [v]}), some = l => ({type: 'array', items: INT, minItems: l, maxItems: l}), thing = (p, ...must) => ({type: 'object', properties: p, required: must});
const listIn = (all, start) => { const i = all.indexOf(start); if (i < 0) return null; try { const l = JSON.parse(/^\[[^\]]*\]/.exec(all.slice(i + start.length))[0]); return l.length && l.every(v => typeof v === 'string') ? {type: 'string', enum: l} : null; } catch (e) { return null; } }; // the choices the game gives in its instructions
const steps = all => { const kind = listIn(all, '{"kind":one of ') || text(20), stuff = listIn(all, '"material":one of ') || text(30), homes = all.includes('{"do":"home"'); let ids = []; try { ids = JSON.parse(/The map, as \[x,z\]:\n(.*)/.exec(all)[1]).library.map(s => s.id).filter(v => typeof v === 'string'); } catch (e) { }
  return {anyOf: [thing({do: one('build'), shape: {anyOf: [thing({kind, size: some(3), material: stuff, name: text(40), style: text(12), opening: some(2)}, 'kind', 'size', 'material', 'name'), ...(ids.length ? [{type: 'string', enum: ids}] : [])]}, at: some(2), turn: INT, count: INT, gap: some(2), stack: {type: 'boolean'}}, 'do', 'shape', 'at', 'count', 'gap'), thing({do: one('go'), at: some(2)}, 'do', 'at'), thing({do: one('go'), home: text(30)}, 'do', 'home'), thing({do: one('follow')}, 'do'), thing({do: one('stop')}, 'do'), ...(homes ? [thing({do: one('home'), for: text(30), walls: stuff, roof: stuff}, 'do', 'for', 'walls', 'roof'), thing({do: one('enlarge'), home: text(30)}, 'do', 'home')] : [])]}; };
const SELF = {type: 'object', properties: {identity: text(280), traits: {type: 'array', items: text(40), maxItems: 6}, mood: TEXT, wants: TEXT, memory: TEXT, feeling: TEXT}, required: ['identity', 'traits', 'mood', 'wants', 'memory', 'feeling']};
const selfIn = turns => { const m = /'s self-model now:\n(\{.*\})\n/.exec(turns.map(t => t.content).join('\n')); try { return JSON.parse(m[1]); } catch (e) { return null; } }; // who they were before this answer
function formFor(turns) {
  const all = turns.map(t => t.content).join('\n'); if (!all.includes('@@SELF') || !selfIn(turns)) return null; const has = w => all.includes(`{"${w}"`), jobs = has('steps'), plan = {}, ways = [];
  if (all.includes('"joins"')) { plan.joins = {type: 'boolean'}; ways.push('"joins" says whether they join'); } if (jobs) { plan.steps = {type: 'array', items: steps(all), maxItems: 12}; plan.done = TEXT; ways.push('"steps" is the list of jobs, empty for plain conversation; when asked to come along it is [{"do":"follow"}]; things in a row need a "gap" wider than one of them, such as [12, 0]'); }
  if (has('party')) plan.party = {type: 'boolean'}; if (all.includes('"come"')) plan.come = {type: 'boolean'}; if (plan.party || plan.come) ways.push('leave "party" and "come" false unless they really agree to it'); const acts = Object.keys(plan).length > 0;
  return {format: {type: 'object', properties: {say: text(500), ...(acts ? {do: {type: 'object', properties: plan, required: Object.keys(plan)}} : {}), self: SELF}, required: ['say', ...(acts ? ['do'] : []), 'self']},
    ask: `(This is only about the form of the answer, not part of the game. Answer with one JSON object and no @@ marks. "say" is the spoken words, one to three short sentences. ${acts ? `"do" is what would follow @@DO: ${ways.join('; ')}. ` : ''}"self" is what would follow @@SELF, but "memory" is only one new short fact from this conversation, in their own words, and instead of "feelings" there is only "feeling": a few words on how they feel about the one talking to them now. Change the rest little or not at all.)`};
}
function unform(s, turns) {
  if (typeof s !== 'string') return ''; const t = s.trim(); if (!t.startsWith('{')) return t; let o; try { o = JSON.parse(t); } catch (e) { const m = /^\{\s*"say"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(t); try { return m ? JSON.parse(m[1]) : ''; } catch (e) { return ''; } } // cut off halfway: the words still count
  const say = own(o, 'say'), d = own(o, 'do'), fresh = own(o, 'self'), was = selfIn(turns), who = /(?:^|\n)(\S.{0,30}) says: [^\n]*$/.exec(turns.at(-1).content)?.[1]; if (typeof say !== 'string') return ''; const list = v => Array.isArray(v) ? v : [], self = was && fresh && typeof fresh === 'object' ? {...was, ...fresh, memory: undefined, feeling: undefined, memories: [...list(was.memories), ...(typeof fresh.memory === 'string' && fresh.memory.trim() ? [fresh.memory] : [])].slice(-14), feelings: {...was.feelings, ...(who && typeof fresh.feeling === 'string' && fresh.feeling.trim() ? {[who]: fresh.feeling} : {})}} : null; // a small model may not rewrite the past, only add to it
  const useful = d && typeof d === 'object' && (d.steps?.length || typeof d.joins === 'boolean' || d.party === true || d.come === true);
  const clean = say.replace(/@@\w*|<\|?[\w|]{2,30}\|?>/g, '').trim(); if (!clean) return ''; for (const p of useful && Array.isArray(d.steps) ? d.steps : []) if (p?.count > 1 && !p.stack && p.shape?.size && Array.isArray(p.gap)) { const least = p.shape.kind === 'tree' ? 6 : 1, w = Math.max(least, p.shape.size[0]), l = Math.max(least, p.shape.size[2]), [x, z] = p.gap; if (Math.abs(x) < w && Math.abs(z) < l) p.gap = Math.abs(z) > Math.abs(x) ? [0, Math.sign(z) * (l + 2)] : [(x < 0 ? -1 : 1) * (w + 2), 0]; } // a row where every piece stands inside the last one
  return clean + (useful ? '\n@@DO ' + JSON.stringify(d) : '') + (self ? '\n@@SELF ' + JSON.stringify(self) : '');
}
async function localModels(at) { // what Ollama has on this computer, or null when it doesn't answer. Models that run on Ollama's servers are left out
  try { const r = await fetch((at || COMPANIES.ollama.at) + '/api/tags', {redirect: 'error', signal: AbortSignal.timeout(1500)}), o = JSON.parse((await r.text()).slice(0, 2e6)); return (Array.isArray(o.models) ? o.models : []).filter(m => typeof m?.name === 'string' && /^[\w.:\/-]{1,100}$/.test(m.name) && !CLOUDY.test(m.name) && !m.remote_host && !m.remote_model && !/embed/i.test(m.name) && (!Array.isArray(m.capabilities) || m.capabilities.includes('completion'))).slice(0, 40).map(m => ({name: m.name, thinks: Array.isArray(m.capabilities) && m.capabilities.includes('thinking')})); } catch (e) { return null; }
}
async function send(id, key, {path, head = {}, body, form}, wait, signal, at) {
  const c = COMPANIES[id]; let r, text;
  try {
    r = await fetch((at || c.at) + path, {method: 'POST', redirect: 'error', signal: AbortSignal.any([AbortSignal.timeout(wait), signal]), headers: {...(form ? {} : {'content-type': 'application/json'}), ...c.auth(key), ...head}, body: form || JSON.stringify(body)}); // a redirect could carry the key somewhere else, so it's an error
    const parts = []; let size = 0; for await (const p of r.body || []) { size += p.length; if (size > 40e6) throw oops('odd_answer'); parts.push(p); } text = Buffer.concat(parts).toString('utf8');
  } catch (e) { const why = e.cause?.code; if (['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ENETUNREACH'].includes(why)) throw Object.assign(oops(id === 'ollama' ? 'no_ollama' : 'no_network'), {unbilled: true}); throw oops(e.code === 'odd_answer' ? 'odd_answer' : signal.aborted ? 'cancelled' : e.name === 'TimeoutError' ? 'too_slow' : id === 'ollama' ? 'no_ollama' : 'no_network'); } // the real error is dropped on purpose
  // the company's own error text can repeat part of the key, so it's only looked at here and never passed on
  if (!r.ok) { const s = r.status, t = text.slice(0, 4000).toLowerCase(), e = oops(s === 401 || /api[_ ]key[_ ](not valid|invalid)|incorrect api key|invalid api key/.test(t) ? 'bad_key' : s === 402 || /insufficient_quota|credit balance|spending limit|out of credits|billing/.test(t) ? 'no_credit' : s === 403 ? 'not_allowed' : s === 404 ? 'no_model' : s === 429 ? 'rate_limited' : /moderation|content_policy|safety/.test(t) ? 'refused' : s >= 500 ? 'busy' : 'not_accepted'); e.unbilled = true; throw e; }
  try { const o = JSON.parse(text); if (!o || typeof o !== 'object') throw 0; return o; } catch (e) { throw oops('odd_answer'); }
}

/* ---------- the daily limit ---------- */
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-'); };
export function purse(file, limit) { // money is set aside before a request and corrected afterwards, so several requests can't slip past the limit together
  let day = today(), spent = 0, broken = false;
  if (existsSync(file)) try { const o = JSON.parse(readFileSync(file, 'utf8')); if (typeof o.day !== 'string' || !(o.spent >= 0)) throw 0; if (o.day === day) spent = o.spent; } catch (e) { broken = true; }
  const turn = () => { if (day !== today()) { day = today(); spent = 0; } }, keep = () => { writeFileSync(file + '.new', JSON.stringify({day, spent})); renameSync(file + '.new', file); };
  return {limit, spent: () => { turn(); return spent; },
    hold(most) { turn(); if (broken) throw oops('ledger'); if (spent + most > limit) throw oops('daily_limit'); const mine = day; spent += most; try { keep(); } catch (e) { spent -= most; throw oops('ledger'); } return real => { turn(); if (mine === day) { spent = Math.max(0, spent - most + real); try { keep(); } catch (e) { broken = true; } } }; }};
}

/* ---------- the game's own files ---------- */
const TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.css': 'text/css; charset=utf-8', '.mp3': 'audio/mpeg'};
function shelf(dir) { // a fixed list made at the start. Anything not on it doesn't exist, so no address can reach keys.env
  const out = new Map(), walk = (d, web) => { for (const f of readdirSync(d)) { const p = join(d, f), s = lstatSync(p); if (f.startsWith('.') || s.isSymbolicLink()) continue; if (s.isDirectory()) walk(p, web + f + '/'); else if (own(TYPES, extname(f))) out.set(web + f, p); } };
  walk(dir, '/'); if (out.has('/index.html')) out.set('/', out.get('/index.html')); return out;
}
const headers = inline => ({'content-security-policy': "default-src 'none'; script-src 'self' " + inline + "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; media-src 'self' blob:; connect-src 'self' data: blob:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'", 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer', 'cross-origin-resource-policy': 'same-origin', 'cross-origin-opener-policy': 'same-origin', 'cache-control': 'no-cache'});
const kindOf = b => b.length > 1000 && (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null);

export function makeServer({values, dir = HERE, money, log = say, at = {}}) { // at: only for the tests, to stand in for the companies
  const files = shelf(join(dir, 'game')), page = files.has('/index.html') ? readFileSync(files.get('/index.html'), 'utf8').replace(/\r\n?/g, '\n') : '', SAFE = headers([...page.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`).join(' ')); // the only inline script allowed is the one shipped in the page
  const has = id => !!values[COMPANIES[id].key], ids = ['claude', 'gemini', 'grok', 'gpt'].filter(has), busy = new Set();
  const wish = (values.VILLAGERS || '').toLowerCase(), villagers = wish === 'nobody' ? null : wish === 'ollama' || ids.includes(wish) ? wish : ids[0] === 'claude' ? 'claude' : values.OLLAMA_MODEL ? 'ollama' : ids[0] || null; // how a new player starts: Claude, unless keys.env says otherwise. In the game they can choose
  const named = l => { const w = values.OLLAMA_MODEL; return w && (l?.find(m => m.name === w || m.name === w + ':latest')?.name || w); };
  const status = async () => { const l = await localModels(at.ollama), mine = named(l), models = [...new Set([...(mine ? [mine] : []), ...(l || []).map(m => m.name)])]; return {voices: ids, villagers, minds: [...['claude', 'gemini', 'grok', 'gpt'].map(id => ({id, ready: has(id)})), {id: 'ollama', ready: models.length > 0, running: !!l, models}], names: Object.fromEntries(Object.keys(COMPANIES).map(i => [i, COMPANIES[i].name])), draw: ['grok', 'gemini', 'gpt'].filter(has).map(id => ({id, name: COMPANIES[id].name, label: COMPANIES[id].draw.label})), limit: money.limit, spent: money.spent()}; };
  const line = (what, cost) => log(`${new Date().toLocaleTimeString()}  ${what}, about $${cost.toFixed(4)}. Today: $${money.spent().toFixed(2)} of $${money.limit.toFixed(2)}`);
  const once = async (name, f) => { if (busy.has(name)) throw oops('one_at_a_time'); busy.add(name); try { return await f(); } finally { busy.delete(name); } };
  const paid = async (hold, f) => { const settle = money.hold(hold); try { const r = await f(); settle(r.cost); return r; } catch (e) { if (e.unbilled) settle(0); throw e; } }; // unclear endings stay counted
  async function talk(o, signal) {
    const id = o.who === 'ollama' || ids.includes(o.who) ? o.who : null; if (!id) throw oops('no_voice');
    const t = o.turns; if (!Array.isArray(t) || !t.length || t.length > 40 || !t.every(x => x && (x.role === 'user' || x.role === 'assistant') && typeof x.content === 'string' && x.content) || t.at(-1).role !== 'user') throw oops('bad_request');
    const turns = merged(t.map(x => ({role: x.role, content: x.content}))), c = COMPANIES[id]; let here = null; if (c.free) { const l = await localModels(at.ollama); if (!l) throw oops('no_ollama'); const want = o.model ?? named(l) ?? l[0]?.name; here = l.find(m => m.name === want); if (!here) throw oops('no_model'); } // only a model that is on this computer
    const model = c.free ? here.name : c.models[o.strong === true ? 1 : 0], [a, b] = c.free ? [0, 0] : MODELS[model], size = Buffer.byteLength(JSON.stringify(turns));
    const r = await once('talk', () => paid((size / 2.5 * a + MOST * b) / 1e6, async () => { const go = m => send(id, values[c.key], c.talk(model, turns, m), c.free ? 290000 : 90000, signal, at[id]), r = c.read(await go(here).catch(e => { if (c.free && e.code === 'not_accepted') return go({plain: true}); throw e; }), turns), cost = r.cost || (r.used[0] * a + r.used[1] * b) / 1e6; if (typeof r.text !== 'string' || !r.text.trim()) throw oops('empty_completion'); return {text: r.text.slice(0, 40000), cost, tier: o.strong === true && !c.free && r.model !== false ? 'complex' : 'default'}; /* what really answered: the player only pays coins for that */ })); line(c.name + ' answered', r.cost); return r;
  }
  async function draw(o, signal) {
    if (!['grok', 'gemini', 'gpt'].includes(o.who) || !has(o.who)) throw oops('no_voice'); if (typeof o.prompt !== 'string' || !o.prompt.trim() || o.prompt.length > 6000) throw oops('bad_request');
    let pic = null; if (o.image != null) { if (typeof o.image !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(o.image)) throw oops('bad_request'); pic = Buffer.from(o.image, 'base64'); if (kindOf(pic) !== 'image/png') throw oops('bad_request'); }
    const id = o.who, c = COMPANIES[id];
    const r = await once('draw', () => paid(c.draw.hold, async () => { const r = c.draw.read(await send(id, values[c.key], c.draw.ask(o.prompt, pic), 240000, signal, at[id])); if (typeof r.data !== 'string') throw oops('no_picture'); const data = Buffer.from(r.data, 'base64'), type = kindOf(data); if (!type) throw oops('no_picture');
      try { const d = join(dir, 'pictures'); mkdirSync(d, {recursive: true}); writeFileSync(join(d, `${c.name} ${new Date().toISOString().replace(/[:.]/g, '-')}.${type.slice(6).replace('jpeg', 'jpg')}`), data, {flag: 'wx'}); } catch (e) { log('The picture could not be kept in the pictures folder.'); } return {data, type, cost: r.cost}; /* paid for, so a copy is kept */ })); line(c.name + ' drew a picture', r.cost); return r;
  }
  const server = createServer(async (q, a) => {
    const out = (code, body, head = {}) => { if (a.destroyed) return; a.writeHead(code, {...SAFE, ...head}); a.end(q.method === 'HEAD' ? undefined : body); }, json = (code, o) => out(code, JSON.stringify(o), {'content-type': 'application/json'});
    try {
      if (q.headers.host !== '127.0.0.1:' + server.address().port) return out(403, 'Open the game at ' + ORIGIN); // stops other names from being pointed at this computer
      const path = q.url.split('?')[0];
      if (q.method === 'GET' || q.method === 'HEAD') {
        const site = q.headers['sec-fetch-site']; if (site && !['same-origin', 'none'].includes(site) && !(path === '/' && q.headers['sec-fetch-dest'] === 'document')) return out(403, 'No');
        const f = files.get(path); return f ? out(200, readFileSync(f), {'content-type': TYPES[extname(f)]}) : out(404, 'Not here');
      }
      // Only the game's own page may ask for anything: its address must match, and other sites can't send this kind of request without permission that is never given
      if (q.method !== 'POST' || q.headers.origin !== 'http://' + q.headers.host || q.headers['sec-fetch-site'] && q.headers['sec-fetch-site'] !== 'same-origin' || q.headers['content-type'] !== 'application/json' || q.headers['x-bigbangbuilder'] !== '1') { q.resume(); return out(403, 'No'); }
      const doing = own({'/api/status': status, '/api/talk': talk, '/api/draw': draw}, path); if (!doing) return out(404, 'Not here');
      const most = path === '/api/draw' ? 12e6 : 2e5, parts = []; let size = 0; for await (const p of q) { size += p.length; if (size > most) { out(413, 'Too big', {connection: 'close'}); q.destroy(); return; } parts.push(p); }
      let o; try { o = JSON.parse(Buffer.concat(parts).toString('utf8')); if (!o || typeof o !== 'object' || Array.isArray(o)) throw 0; } catch (e) { return json(400, {code: 'bad_request'}); }
      const gone = new AbortController(); a.on('close', () => { if (!a.writableFinished) gone.abort(); });
      const r = await doing(o, gone.signal); return r.type ? out(200, r.data, {'content-type': r.type}) : json(200, r);
    } catch (e) { const code = typeof e?.code === 'string' && /^[a-z_]{3,20}$/.test(e.code) ? e.code : 'broken'; if (code !== 'cancelled') log(`${new Date().toLocaleTimeString()}  Didn’t work: ${code.replaceAll('_', ' ')}`); if (!a.headersSent) json(502, {code}); else a.destroy(); }
  });
  server.requestTimeout = 60000; server.headersTimeout = 15000; server.maxConnections = 60; return {server, status};
}

/* ---------- starting ---------- */
function open(url) { const [c, l] = process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]]; try { const p = spawn(c, l, {stdio: 'ignore', detached: true}); p.on('error', () => { }); p.unref(); } catch (e) { } }
async function begin() {
  if (+process.versions.node.split('.')[0] < 22) return stop('This needs Node.js 22 or newer. Get the current LTS version from https://nodejs.org and start again.');
  const file = join(HERE, 'keys.env'); say('\nBigBangBuilder\n');
  if (!existsSync(join(HERE, 'game', 'index.html'))) return stop('The game folder is missing. Unpack the whole zip first, then start again from the unpacked folder.');
  if (existsSync(file + '.txt')) say('Found a file called keys.env.txt. Rename it to keys.env, or your keys won’t be found.');
  const got = readFolder(HERE); if (!got.found.length) say('There is no keys.env here, so the robots only have their written lines.');
  if (/onedrive|dropbox|google ?drive|icloud|mobile documents/i.test(HERE)) say('Careful: this folder looks like it is copied to the cloud, and keys.env would go with it. Move it somewhere that stays on this computer.');
  got.notes.forEach(n => say(n)); const v = got.values, wished = v.DAILY_LIMIT_USD === undefined ? 1 : Number(v.DAILY_LIMIT_USD), limit = wished >= 0 && wished <= 1000 ? wished : 1; if (limit !== wished) say('DAILY_LIMIT_USD has to be a number from 0 to 1000. Using 1 dollar.');
  const {server, status} = makeServer({values: v, money: purse(join(HERE, 'spent-today.json'), limit)}), s = await status();
  server.on('error', e => stop(e.code === 'EADDRINUSE' ? `Something already uses ${ORIGIN}. The game may be running in another window: close that window first.` : 'The game could not start (' + e.code + ').'));
  server.listen(PORT, '127.0.0.1', () => { // this computer only, never the network
    say(`Connected: ${s.voices.map(i => COMPANIES[i].name).join(', ') || 'nobody yet. Add a key to keys.env and start again'}`); if (s.draw.length) say('Grokbot, GPT and Gemini join the island once you check them in the game: Options, Extra robots.'); if (s.villagers) say(`The villagers think with: ${COMPANIES[s.villagers].name}, unless you chose somebody else in the game: Options, Settings, Minds.`); say(`Daily limit: $${limit.toFixed(2)}, used today: $${s.spent.toFixed(2)}`); say(`\nPlay at ${ORIGIN}\nOnly this computer can open it. Keep this window open while you play, and close it to stop.\n`); if (!process.argv.includes('--quiet')) open(ORIGIN + '/');
  });
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) begin();
