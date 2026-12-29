// Download version only: hands the game its connections through the small program that shows this page. No keys here; the page never sees them.
{
  const SAY = {
    bad_key: w => `The key for ${w} in keys.env wasn’t accepted. Check it, then start the game program again.`, no_credit: w => `The account behind ${w} has no credit left, or reached its own spending limit.`, not_allowed: w => `The account behind ${w} isn’t allowed to do that yet. It may need to be verified first.`, no_model: w => `${w} doesn’t offer this model any more. Look for a newer version of the game.`,
    daily_limit: () => 'That would go over your daily spending limit. It starts again tomorrow, or change DAILY_LIMIT_USD in keys.env.', ledger: () => 'The game program can’t read or write spent-today.json, so it won’t spend anything. Close it, delete that file and start again.', rate_limited: w => `${w} is getting too many questions. Try again in a minute.`, busy: w => `${w} is having trouble right now. Try again later.`,
    too_slow: w => `${w} took too long. Try again.`, no_network: w => `${w} can’t be reached. Check your internet connection.`, no_ollama: () => 'Ollama isn’t answering. Is it running on this computer?', one_at_a_time: () => 'One at a time, please. The last request is still running.', refused: w => `${w} would rather not do that one. Try something else.`, no_picture: w => `${w} answered without a picture. Try again, or describe them differently.`, off: () => 'The game program isn’t running any more. Start it again, then reload this page.',
  }, DEAD = ['bad_key', 'no_voice'];
  const post = async (path, body, who, signal) => {
    const fail = (code, w = who) => { throw Object.assign(new Error(code), {code: DEAD.includes(code) ? 'not_granted' : code, say: SAY[code]?.(w)}); }; let r;
    try { r = await fetch(path, {method: 'POST', headers: {'content-type': 'application/json', 'x-bigbangbuilder': '1'}, body: JSON.stringify(body), signal}); } catch (e) { fail(signal?.aborted ? 'cancelled' : 'off'); }
    if (!r.ok) { let c = 'broken'; try { c = String((await r.json()).code); } catch (e) { } fail(c); } return r;
  };
  const speaker = (who, name) => async (turns, {modelTier, signal, onText} = {}) => { const t = typeof turns === 'string' ? [{role: 'user', content: turns}] : turns, o = await (await post('/api/talk', {who, turns: t.map(({role, content}) => ({role, content})), strong: modelTier === 'complex'}, name, signal)).json(); onText?.({text: o.text, delta: o.text}); return {text: o.text, truncated: false, modelTierApplied: o.tier === 'complex' ? 'complex' : 'default'}; };
  const b64 = async blob => { const b = new Uint8Array(await blob.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
  const status = post('/api/status', {}, 'The game').then(r => r.json()).catch(() => null);
  const use = {
    async sample() { const s = await status; return s?.villagers ? speaker('villagers', s.names[s.villagers]) : null; },
    async voices() { const s = await status; if (!s) return null; const l = s.voices.map(v => s.names[v]);
      return {...Object.fromEntries(s.voices.map(v => [v, speaker(v, s.names[v])])), draw: s.draw.map(d => ({name: d.name, label: d.label, draw: async ({prompt, image}) => { const r = await post('/api/draw', {who: d.id, prompt, image: image ? await b64(image) : null}, d.name), f = await r.blob(); return new File([f], 'drawing', {type: f.type}); }})),
        about: (l.length ? `Connected through your own keys: ${l.join(', ')}. ` : 'No keys yet. Add one to keys.env and start the game program again. ') + (s.villagers ? `Villagers you wake up think with ${s.names[s.villagers]}. ` : '') + (s.voices.some(v => v !== 'claude') ? 'Grokbot, GPT and Gemini join the island once you check them under Extra robots. ' : '') + `Daily limit $${s.limit.toFixed(2)}. What people become is saved only in this browser.`}; },
    async downloads() { return {async save({filename, data}) { const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }}; },
  };
  window.claude = {use: async n => Object.hasOwn(use, n) ? use[n]() : null};
}
