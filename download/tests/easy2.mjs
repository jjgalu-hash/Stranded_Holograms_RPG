// The easy start when something is missing. A stand-in Ollama appears late, first without models, and "downloads" one
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {readFileSync, writeFileSync} from 'node:fs';
const DIR = process.argv[2], LOG = DIR + '/run-log.txt', nap = ms => new Promise(r => setTimeout(r, ms));
let ok = 0, bad = 0; const t = (n, c, x = '') => { c ? ok++ : (bad++, console.log('FAIL', n, x)); };
const start = () => { let out = ''; const p = spawn(process.execPath, [DIR + '/setup/easy.mjs'], {env: {PATH: '/nowhere', HOME: '/root', BBB_TEST: '1'}}); p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d); return {p, out: () => out, till: async (w, s = 25) => { for (let i = 0; i < s * 10 && !out.includes(w); i++) await nap(100); return out.includes(w); }}; };
const done = async a => { a.p.kill(); await nap(400); };
let models = [], pull = 'good';
const fake = createServer((q, a) => { const j = o => a.end(JSON.stringify(o)); if (q.url === '/api/version') return j({version: '9.9'}); if (q.url === '/api/tags') return j({models}); if (q.url === '/api/ps') return j({models: []});
  if (q.url === '/api/pull') { if (pull === 'bad') return j({error: 'max retries exceeded: no such host'}); a.write(JSON.stringify({status: 'pulling', total: 3e9, completed: 1.5e9}) + '\n'); models = [{name: 'gemma4:e2b', size: 3e9, details: {parameter_size: '5B'}}]; return a.end(JSON.stringify({status: 'success'}) + '\n'); }
  if (q.url === '/api/generate') { a.writeHead(500); return a.end('{"error":"model requires more system memory (9 GiB) than is available (2 GiB)"}'); } a.writeHead(404); a.end(); });

let a = start(); t('says Ollama is missing', await a.till('isn’t installed yet'), a.out()); t('waits', !a.out().includes('Play at')); a.p.stdin.write('\n'); t('Enter plays without it', await a.till('Play at'), a.out());
const post = (body, head = {}) => fetch('http://127.0.0.1:4747/api/note', {method: 'POST', headers: {'content-type': 'application/json', origin: 'http://127.0.0.1:4747', 'x-bigbangbuilder': '1', ...head}, body: JSON.stringify(body)});
writeFileSync(DIR + '/keys.env', 'GROK_API_KEY=xai-SECRET1234567890\nVILLAGERS=ollama\n');
await post({text: 'boom at /root/x key xai-SECRET1234567890\r\n12:00:00  fake line\u001b[31m'}); await post({text: 'evil one'}, {origin: 'http://evil.example'}); await post({text: 'evil two'}, {'x-bigbangbuilder': '0'}); for (let i = 0; i < 80; i++) await post({text: 'many'});
let log = readFileSync(LOG, 'utf8'); t('page errors are logged', log.includes('Page: boom at [home]/x key [key]'), log.slice(-900)); t('no key in the log', !log.includes('SECRET')); t('other sites can’t write', !log.includes('evil')); t('not too many', log.split('Page: many').length < 62); t('no escape codes', !log.includes('\u001b')); t('no home folder', !log.includes('/root'));
const env = await fetch('http://127.0.0.1:4747/run-log.txt'); t('the log is not served', env.status === 404); await done(a); writeFileSync(DIR + '/keys.env', 'VILLAGERS=ollama\n');

a = start(); await a.till('isn’t installed yet'); fake.listen(11434, '127.0.0.1'); t('goes on when Ollama appears', await a.till('Ollama 9.9 is running')); t('offers a model', await a.till('has no model yet')); a.p.stdin.write('y\n'); t('gets it', await a.till('gemma4:e2b is here'), a.out()); t('then plays', await a.till('Play at')); t('says why it won’t load', await a.till('requires more system memory'), a.out()); await done(a);
models = [{name: 'big:cloud', size: 1}]; pull = 'bad'; a = start(); t('cloud models don’t count', await a.till('can’t be used here')); a.p.stdin.write('y\n'); t('a failed download says so', await a.till('no such host')); await nap(500); a.p.stdin.write('\n'); t('and Enter plays on', await a.till('Play at'), a.out()); await done(a);
a = start(); a.p.stdin.end(); t('no keyboard is no trouble', await a.till('Play at'), a.out()); const b = start(); b.p.stdin.end(); t('started twice', await b.till('already uses'), b.out()); await done(b); await done(a);
console.log(ok, 'passed', bad, 'failed'); process.exit(bad ? 1 : 0);
