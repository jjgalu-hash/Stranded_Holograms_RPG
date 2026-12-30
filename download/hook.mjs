// Adds the connection points the download version needs to the island game. The web version behaves as before.
// Usage: node hook.mjs <folder with index.html and js/>. Each edit must match exactly once, or nothing is written.
import {readFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
const dir = process.argv[2], E = [
['js/robots.js', `at: [-6.5, -5.5], voice: null`, `at: [-6.5, -5.5], voice: 'grok'`],
['js/robots.js', `at: [7.5, 1.5], voice: null`, `at: [7.5, 1.5], voice: 'gpt'`],
['js/robots.js', `at: [-3.5, 8.5], voice: null`, `at: [-3.5, 8.5], voice: 'gemini'`],
['js/robots.js', `// voice: 'claude' speaks through the page's Claude connection. Everybody else only has the lines written below:
// Claude must not speak as another company's assistant, so those wait for a real connection of their own.`,
`// voice: whose connection speaks for them. 'claude' is the page's Claude connection. The others only speak in the download version,
// each through its own maker's connection. Without one they have the lines written below: Claude must not speak as another company's assistant.`],
['js/robots.js', `/* ---------- the island's story, kept by GPT ---------- */`, `const MADE = {Grokbot: ['Grok, the AI made by xAI', 'a small robot with a beret', 'artist', 'You recolor and restyle people when the player presses your buttons, and you can draw a brand new person in the character creator.'], GPT: ['GPT, the AI made by OpenAI', 'a small robot with a lantern and a book', 'storyteller', 'You keep the island\\'s history and hand out errands for coins when the player presses your buttons.'], Gemini: ['Gemini, the AI made by Google', 'a small robot with a backpack', 'explorer', 'You draw the maps, look for glints and help lost players when they press your buttons.']};
export const role = name => { const m = MADE[name]; return m ? ROLE.replace(/^.*\\n/, \`\${name} is \${m[0]}, here as itself in the body of \${m[1]}: the island's \${m[2]}. \${m[3]} \${name} is a robot, not one of the families: no spouse, no children, no aging.\\n\`).replace(/\\n- Grokbot, GPT and Gemini here.*$/, "\\n- Claude, Grokbot, GPT and Gemini are your fellow robots on the island. Don't speak for them, and don't make claims about real products or companies.") : ROLE; };

/* ---------- the island's story, kept by GPT ---------- */`],
['js/main.js', `let claude = null, asking = null;`, `let claude = null, voices = null, asking = null; /* voices: the download version's own connections, {claude, grok, gpt, gemini, draw}, or null on the web */`],
['js/main.js', `const level = name => claude ? mind(name).level : 0;`, `const talker = name => { const v = !NAMES.includes(name) && R.robot(name)?.voice; return v ? voices ? voices[v] || null : v === 'claude' ? claude : null : claude; }; // who speaks for them, or null for written lines
const level = name => talker(name) ? mind(name).level : 0, payer = () => voices ? 'your own key' : 'your own Claude plan';`],
['js/main.js', `note = el('small', {textContent: 'Waking someone uses your own Claude plan when you talk to them.'});`, `note = el('small');`],
['js/main.js', `note.hidden = !claude || tiny`, `note.hidden = !talker(p.name) || tiny`],
['js/main.js', `note.textContent = !l ? 'Waking someone uses your own Claude plan when you talk to them.'`, `note.textContent = !l ? 'Waking someone uses ' + payer() + ' when you talk to them.'`],
['js/main.js', `p.bot ? 'Uses your own Claude plan. Ask how`, `p.bot ? 'Uses ' + payer() + '. Ask how`],
['js/main.js', `if (asking || !claude) return; const young`, `const voice = talker(p.name); if (asking || !voice) return; const young`],
['js/main.js', `role: p.bot ? R.ROLE + `, `role: p.bot ? R.role(p.name) + `],
['js/main.js', `const r = await claude(M.prompt(`, `const r = await voice(M.prompt(`],
['js/main.js', `p.words = M.TROUBLE[code] || 'My mind went blank for a second. Try me again?'; if (M.GONE.includes(code)) { claude = null; p.words = M.TROUBLE.not_granted; } }`, `p.words = e?.say || M.TROUBLE[code] || 'My mind went blank for a second. Try me again?'; if (M.GONE.includes(code)) { if (voice === claude) claude = null; for (const k in voices) if (voices[k] === voice) voices[k] = null; p.words = e?.say || M.TROUBLE.not_granted; } }`],
['js/main.js', `claude = await window.claude.use('sample').catch(() => null);
  $('mindnote').textContent = claude ? 'Talking to someone who is awake uses your own Claude plan. What they become is saved only in this browser.' : 'Waking`, `claude = await window.claude.use('sample').catch(() => null); voices = await window.claude.use('voices').catch(() => null);
  $('mindnote').textContent = voices ? voices.about : claude ? 'Talking to someone who is awake uses your own Claude plan. What they become is saved only in this browser.' : 'Waking`],
['js/main.js', `async save(names) { const [c, x]`, `makers: () => voices?.draw || [], // who can draw a new person here: [{name, label, draw({prompt, image})}]
  async sheet(names) { const [c, x]`],
['js/main.js', `    const file = names.join(' and ') + '.png', data = await new Promise(ok => c.toBlob(ok, 'image/png')), files`, `    return new Promise(ok => c.toBlob(ok, 'image/png')); },
  async save(names) { const file = names.join(' and ') + '.png', data = await this.sheet(names), files`],
['js/creator.js', `  const refresh = () => {
`, `  const artists = () => { const l = looks.makers?.() || [], box = $('cdraws'); box.hidden = !l.length; if (box.querySelectorAll('button').length !== l.length) box.replaceChildren(el('h3', {textContent: 'Have a robot draw it'}), ...l.map(m => el('button', {textContent: m.label, onclick: () => order(m)}))); for (const b of box.querySelectorAll('button')) b.disabled = busy; };
  const order = async m => { // the picture comes back and goes the same way as one the player chose
    if (busy || whom) return; const l = kind === 'mix' ? [$('ca').value, $('cb').value] : kind === 'change' ? [$('ca').value] : []; if (l.length > 1 && l[0] === l[1]) return err('Choose two different people to mix.'); if (kind !== 'mix' && !about.value.trim()) { err(kind === 'change' ? 'Write what should be different first.' : 'Describe them first.'); about.focus(); return; }
    busy = true; refresh(); err(m.name + ' is drawing. This can take a minute or two…'); let f; try { f = await m.draw({prompt: $('cprompt').textContent, image: l.length ? await looks.sheet(l) : null}); } catch (e) { if (!e?.say) console.error(e); busy = false; refresh(); return err(e?.say || 'The picture could not be made. Try again.'); } busy = false; if ($('create').hidden) toast(m.name + ' finished drawing. Open the creator to see it'); await take(f); };
  const refresh = () => { artists();
`],
['index.html', `#cparts{display:grid;gap:10px}`, `#cdraws:not([hidden]){display:grid;gap:8px}#cparts{display:grid;gap:10px}`],
['index.html', `  <h3>Copy this prompt into Grok</h3>`, `  <div id="cdraws" hidden></div>
  <h3>Copy this prompt into Grok</h3>`],
];
// Second set, 2026-12-29: the player chooses who the villagers think with. bridge.js draws the choice under Options, Settings, Minds
const LATER = [
['js/main.js', `if (v) { voices = v; show(); }`, `if (v) { voices = v; v.changed = f => { claude = f; known(); }; /* the player chose somebody else for the villagers to think with */ show(); }`],
['js/main.js', `payer = () => voices ? 'your own key' :`, `payer = name => voices ? NAMES.includes(name) && voices.local ? 'Ollama on this computer, for free' : 'your own key' :`],
['js/main.js', `Talking uses \${payer()}.`, `Talking uses \${payer(p.name)}.`],
['js/main.js', `'Uses ' + payer() + '. Ask how`, `'Uses ' + payer(p.name) + '. Ask how`],
['js/main.js', `needs \${voices ? 'a key in keys.env' :`, `needs \${voices ? 'somebody to think with: see Options, Settings, Minds' :`],
['js/main.js', `better.hidden = l !== 1 ||`, `better.hidden = l !== 1 || !p.bot && !!voices?.local /* Ollama has one kind of mind */ ||`],
['js/main.js', `if (l.tier === 'complex' && r.modelTierApplied &&`, `if (l.tier === 'complex' && !(voices?.local && !p.bot) && r.modelTierApplied &&`],
];
// Third set, 2026-12-30: Ollama has a second, bigger model for upgraded minds. single: there is no second one yet
const TWO = [
['js/main.js', `better.hidden = l !== 1 || !p.bot && !!voices?.local /* Ollama has one kind of mind */ ||`, `better.hidden = l !== 1 ||`],
['js/main.js', `better.title = afford(2)`, `better.disabled ||= !!voices?.single; better.textContent = voices?.single ? 'Upgrade: choose a bigger model in Minds' : \`Upgrade mind (\${M.PRICE[2]} coins)\`; better.title = afford(2)`],
['js/main.js', `!(voices?.local && !p.bot) && !held`, `!(voices?.single && !p.bot) && !held`],
];
const text = {}; for (const [f] of [...E, ...LATER, ...TWO]) text[f] ??= readFileSync(join(dir, f), 'utf8');
const main = text['js/main.js'], todo = [...(main.includes("use('voices')") ? [] : E), ...(main.includes('v.changed =') ? [] : LATER), ...(main.includes('voices?.single') ? [] : TWO)]; if (!todo.length) { console.log('Already there, nothing to do.'); process.exit(0); }
const bad = []; for (const [f, a, b] of todo) { if (text[f].split(a).length !== 2) { bad.push(f + ': ' + a.slice(0, 90)); continue; } text[f] = text[f].split(a).join(b); }
if (bad.length) { console.error('These places changed, so nothing was written:\n' + bad.join('\n')); process.exit(1); }
for (const f in text) writeFileSync(join(dir, f), text[f]); console.log('Hooks added.');
