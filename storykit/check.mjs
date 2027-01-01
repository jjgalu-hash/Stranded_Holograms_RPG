// node storykit/check.mjs <id or file>: lists what is missing in a story. Ends with 1 when the game couldn't open it or something is unfinished
import {readFileSync, existsSync} from 'node:fs'; import {check, sum} from './check.js';
const a = process.argv[2]; if (!a) { console.log('Which story? For example: node storykit/check.mjs shipwreck'); process.exit(2); }
const folder = /^[a-z][a-z0-9-]*$/.test(a) ? new URL(`../island/cartridges/${a}/cartridge.json`, import.meta.url) : null, file = folder || a; if (!existsSync(file)) { console.log(`There is no story at ${folder ? folder.pathname : a}`); process.exit(2); }
const text = readFileSync(file, 'utf8'), l = check(text); if (folder && !l.some(x => x.at === 'id')) try { if (JSON.parse(text).id !== a) l.unshift({level: 'must', where: 'Id', say: `The id must be "${a}", like its folder.`, at: 'id'}); } catch (e) { }
const HEAD = {must: 'The game won’t open it until this is right:', fix: 'Missing, cut off or dropped:', tip: 'Worth a thought:'}; for (const k in HEAD) { const m = l.filter(x => x.level === k); if (m.length) console.log(`\n${HEAD[k]}\n` + m.map(x => `  ${x.where}: ${x.say}`).join('\n')); }
console.log('\n' + sum(l)); process.exit(l.some(x => x.level !== 'tip') ? 1 : 0);
