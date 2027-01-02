// The windows around the island: your party, the news, and the chat. How they stand belongs to this browser, not to the island. Whatever people say is shown as plain text.
import {FEW, MANY} from './kin.js';
const KEY = 'bigbangbuilder-screen';
const SLIM = 40, LEAST = 260, GAME = 780; // the folded chat, the narrowest open chat, and the width the game always keeps
export function desk({$, el, phone, clamp, calm, pane, resize, glassy, moved}) {
  const small = phone || innerWidth < 1000, look = {fold: {party: small, news: small, chat: small, dock: true}, v: 2, at: null, see: 0, bubbles: true, wide: 0, tint: 10, tinted: false, people: 30};
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o && typeof o === 'object') { for (const k in look.fold) if (typeof o.fold?.[k] === 'boolean') look.fold[k] = o.fold[k]; if (o.v !== 2) look.fold.dock = true; /* the Builder bar starts folded since the new opening, once for everybody */ if (Array.isArray(o.at) && o.at.length === 2 && o.at.every(v => Number.isFinite(v))) look.at = o.at.map(v => clamp(v, 0, 1)); if (Number.isFinite(o.see)) look.see = clamp(o.see, 0, 70); if (Number.isFinite(o.tint) && (o.tinted === true || o.tint !== 30)) { look.tint = clamp(o.tint, 0, 100); look.tinted = o.tinted === true || o.tint !== 10; } /* 30 was where it used to start, and it was saved along with everything else, so it only counts when somebody chose it */ if (o.bubbles === false) look.bubbles = false; if (Number.isFinite(o.people)) look.people = clamp(Math.round(o.people), FEW, MANY); if (Number.isFinite(o.wide)) look.wide = clamp(o.wide, 0, 4000); } } catch (e) { }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(look)); } catch (e) { } }, wins = {}, fresh = {news: 0, chat: 0}, TITLE = {party: 'Party', news: 'News', chat: 'Chat'};
  const head = k => { const w = wins[k], shut = look.fold[k], n = fresh[k]; w.root.classList.toggle('shut', shut); w.title.textContent = TITLE[k] + (k === 'party' && w.count > 1 ? ` (${w.count})` : '') + (shut && n ? `, ${n} new` : ''); w.fold.textContent = shut ? '+' : '–'; w.fold.setAttribute('aria-expanded', !shut); w.fold.setAttribute('aria-label', (shut ? 'Open ' : 'Fold ') + TITLE[k].toLowerCase()); };
  function fold(k, shut) { look.fold[k] = shut; if (!shut && k !== 'dock' && innerWidth <= 760) for (const o in TITLE) if (o !== k && !look.fold[o]) { look.fold[o] = true; head(o); } /* one at a time on a phone */ keep(); if (k === 'dock') return dock(); if (!shut) fresh[k] = 0; head(k); if (!shut && wins[k].list) wins[k].list.scrollTop = k === 'party' ? 0 : 1e9; }
  for (const k in TITLE) { const root = $(k + 'win'), w = wins[k] = {root, title: root.querySelector('b'), fold: root.querySelector('.fold'), list: root.querySelector('.list'), css: '', count: 0}; w.fold.onclick = e => { e.stopPropagation(); fold(k, !look.fold[k]); }; if (k !== 'party') root.querySelector('.top').onclick = () => { if (look.fold[k]) fold(k, false); }; head(k); }
  const dock = () => { document.body.classList.toggle('dockfold', look.fold.dock); $('dockopen').hidden = !look.fold.dock; }; $('dockfold').onclick = () => fold('dock', true); $('dockopen').onclick = () => fold('dock', false); dock();

  /* the party window goes wherever it is dragged */
  { const w = wins.party.root, top = w.querySelector('.top'); let from = null;
    top.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; const r = w.getBoundingClientRect(); from = [e.clientX - r.left, e.clientY - r.top, e.clientX, e.clientY, false]; top.setPointerCapture(e.pointerId); });
    top.addEventListener('pointermove', e => { if (!from) return; if (!from[4] && Math.hypot(e.clientX - from[2], e.clientY - from[3]) < 6) return; from[4] = true; look.at = [clamp((e.clientX - from[0]) / Math.max(1, pane.w - w.offsetWidth), 0, 1), clamp((e.clientY - from[1]) / Math.max(1, innerHeight - w.offsetHeight), 0, 1)]; });
    const up = e => { if (!from) return; const moved = from[4]; from = null; if (moved) keep(); else if (e.type === 'pointerup' && look.fold.party) fold('party', false); }; top.addEventListener('pointerup', up); top.addEventListener('pointercancel', up); }

  /* the chat takes the whole right side, as wide as its edge is dragged; on a small screen it opens over the game instead */
  const docks = () => innerWidth >= GAME + LEAST + 20, chatWide = () => Math.round(clamp(look.wide || clamp(innerWidth * .24, 280, 380), LEAST, innerWidth - GAME));
  { const grip = $('chatgrip'); let off = null; const set = v => { look.wide = clamp(v, LEAST, Math.max(LEAST, innerWidth - GAME)); };
    grip.addEventListener('pointerdown', e => { off = innerWidth - e.clientX - chatWide(); grip.setPointerCapture(e.pointerId); grip.classList.add('held'); e.preventDefault(); });
    grip.addEventListener('pointermove', e => { if (off !== null) set(innerWidth - e.clientX - off); });
    const up = () => { if (off === null) return; off = null; grip.classList.remove('held'); keep(); }; grip.addEventListener('pointerup', up); grip.addEventListener('pointercancel', up);
    grip.addEventListener('keydown', e => { const d = {ArrowLeft: 20, ArrowRight: -20}[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); set(chatWide() + d); keep(); }); }
  const put = (w, css) => { if (w.css !== css) w.root.style.cssText = w.css = css; };
  function arrange({on, party, news, foe}) { // every frame, but it only touches the page when something changed
    const side = on && docks() ? (look.fold.chat ? SLIM : chatWide()) : 0; if (pane.side !== side) { pane.side = side; $('stage').style.right = side + 'px'; wins.chat.root.classList.toggle('docked', side > 0); resize(); if (!look.fold.chat) $('chatgrip').setAttribute('aria-valuenow', side); }
    const W = pane.w, tight = W <= 760, touch = tight || document.body.classList.contains('touch'), edge = tight ? 10 : 16, kira = $('kira').offsetHeight, low = $('dock').offsetHeight, p = wins.party, n = wins.news, c = wins.chat, show = (w, v) => { if (w.root.hidden === v) w.root.hidden = !v; };
    show(p, on && party); show(n, on && news); show(c, on); document.body.classList.toggle('partyopen', on && party && !look.fold.party); if (!on) return; let y = kira ? edge + kira + 8 : edge;
    if (look.at) put(p, `left:${Math.round(look.at[0] * (W - p.root.offsetWidth))}px;top:${Math.round(look.at[1] * (innerHeight - p.root.offsetHeight))}px`); else { put(p, `left:${edge}px;top:${y}px`); if (party) y += p.root.offsetHeight + 8; }
    if (foe && !foe.hidden) { // what you're fighting: right of the party box, or left of it when it has been dragged over there, or under it where there's no room
      const w = 300, r = p.root.hidden ? {left: edge, right: edge - 8, top: y, bottom: y - 8} : p.root.getBoundingClientRect(), s = $('side').getBoundingClientRect(), m = $('more').getBoundingClientRect(), end = r.top < Math.max(s.width ? s.bottom : 0, m.bottom) + 8 ? Math.min(s.width ? s.left : W, m.left) - 8 : W - edge, right = end - r.right - 8, left = r.left - 8 - edge; let x = r.right + 8, t = r.top, wide = Math.min(w, right);
      if (right < 170) { if (left >= 170) { wide = Math.min(w, left); x = r.left - 8 - wide; } else { wide = Math.min(w, (touch ? Math.min(s.width ? s.left : W, m.left, W - 84) - 8 : W - edge) - edge); x = clamp(r.left, edge, W - edge - wide); t = r.bottom + 8; if (t + foe.offsetHeight > innerHeight - 200) t = Math.max(edge, r.top - 8 - foe.offsetHeight); else if (touch && !look.at) y = t + foe.offsetHeight + 8; } }
      const css = `left:${Math.round(x)}px;top:${Math.round(t)}px;width:${Math.round(wide)}px`; if (foe.dataset.css !== css) foe.style.cssText = foe.dataset.css = css;
    }
    const beside = W >= 1290 || !low && $('fight').hidden, foot = (beside ? 16 : low + 28 + ($('fight').hidden ? 0 : $('fight').offsetHeight + 8)) + 'px';
    put(n, touch ? `left:${edge}px;top:${y}px` : `left:16px;bottom:${foot}`);
    put(c, side ? `right:${-side}px;width:${side}px` : !touch ? `right:16px;bottom:${foot}` : look.fold.chat ? `right:${edge}px;top:${$('side').offsetTop + $('side').offsetHeight + ($('side').offsetHeight ? 8 : 0)}px` : `right:${edge}px;bottom:${low + (low ? 24 : 10)}px;z-index:4;width:min(400px,calc(100% - ${edge * 2}px))`);
  }

  /* who is with you */
  let seen = ''; const rows = {};
  function party(l, open, turn, ring, spells, boons = '') { // l: [{name, shown, face, about, hp, max, shield, note}]
    const w = wins.party, k = l.map(m => m.name + m.shown + m.about + m.face.length).join() + !!ring + !!spells; if (seen !== k) { seen = k; w.count = l.length; for (const n in rows) delete rows[n];
      w.list.replaceChildren(...l.map(m => { const bar = el('div', {className: 'hp'}, el('i'), el('u')), note = el('small'), rate = el('small', {className: 'rate', hidden: true}), b = el('button', {className: 'mate', title: m.me ? 'Your party' : 'Play as ' + m.shown, onclick: () => m.me ? open() : turn(m.name)}, el('img', {src: m.face, alt: ''}), el('span', {}, el('b', {textContent: m.shown + (m.me ? ' (you)' : '')}), note, bar, rate)); rows[m.name] = {bar, note, rate, m}; return b; }), ...(ring ? [el('button', {textContent: 'Stats Ring', onclick: ring})] : []), ...(spells ? [el('button', {textContent: 'Group spells', onclick: spells})] : []), ...(l.length > 1 ? [el('button', {textContent: 'Switch character' + (phone ? '' : ' (P)'), onclick: () => turn()})] : []), el('button', {textContent: l.length > 1 ? 'Change party' : 'Invite somebody', onclick: open})); w.list.insertBefore(w.boons = el('p', {className: 'boons', hidden: true}), [...w.list.querySelectorAll('.mate')].at(-1).nextSibling); head('party'); }
    if (w.boons && w.boons.textContent !== boons) { w.boons.textContent = boons; w.boons.hidden = !boons; }
    for (const m of l) { const r = rows[m.name], css = m.hp / m.max * 100, t = m.note || m.about; if (r.note.textContent !== t) r.note.textContent = t; if (r.rate.textContent !== (m.rate || '')) { r.rate.textContent = m.rate || ''; r.rate.hidden = !m.rate; } if (r.was !== css + '/' + m.shield) { r.was = css + '/' + m.shield; r.bar.firstChild.style.width = css + '%'; r.bar.lastChild.style.width = Math.min(100, m.shield / m.max * 100) + '%'; r.bar.classList.toggle('low', css < 35); r.bar.title = `${Math.round(m.hp)} of ${m.max}`; } }
  }

  /* news and chat both read downwards, with a way back to the latest line for whoever has scrolled up */
  function ending(log, down, what) {
    const jump = down.firstElementChild, far = () => log.scrollHeight - log.scrollTop - log.clientHeight; let missed = 0, atEnd = true; jump.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg><span></span>';
    const arrow = () => { if (!log.clientHeight) return; atEnd = far() < 60; if (atEnd) missed = 0; down.hidden = atEnd; jump.classList.toggle('new', missed > 0); const t = missed ? missed + ' new' : ''; jump.lastElementChild.textContent = t; jump.lastElementChild.hidden = !t; jump.setAttribute('aria-label', 'Go to the latest ' + what + (t ? ', ' + t : '')); };
    const latest = () => { log.scrollTop = 1e9; arrow(); }; log.addEventListener('scroll', arrow, {passive: true}); jump.onclick = () => { missed = 0; if (calm) latest(); else log.scrollTo({top: log.scrollHeight, behavior: 'smooth'}); }; new ResizeObserver(() => { if (atEnd) latest(); else arrow(); }).observe(log);
    return {all(l) { log.replaceChildren(...l); missed = 0; latest(); }, add(e, own) { const end = !log.clientHeight || atEnd || far() < 60; log.append(e); while (log.children.length > 200) log.firstChild.remove(); if (end || own) latest(); else { missed++; arrow(); } }};
  }

  /* what happened, the latest at the bottom */
  const item = e => el('p', {}, el('small', {textContent: e.day + ':'}), ' ', el('span', {textContent: e.s})), none = el('p', {className: 'none', textContent: 'Nothing yet. Births, couples, elections and discoveries show up here.'});
  const paper = ending(wins.news.list, $('newsdown'), 'news'), news = {all(l) { paper.all(l.length ? l.map(item) : [none]); }, add(e) { none.remove(); paper.add(item(e)); if (look.fold.news) { fresh.news++; head('news'); } }};

  /* who said what to whom */
  const log = wins.chat.list, to = $('chatto'), box = $('chatbox'), hint = $('chatnow'), empty = el('p', {className: 'none', textContent: 'What people say to you ends up here. Pick somebody and write to them, wherever they are.'}); let mine = () => '';
  const said = e => { const other = e.who === mine() ? e.to : e.who; return el('p', {}, el('button', {textContent: `${e.who} → ${e.to}:`, title: 'Write to ' + other, onclick: () => { choose(other); box.focus(); }}), el('span', {textContent: ' ' + e.s})); };
  const choose = n => { if ([...to.options].some(o => o.value === n)) { to.value = n; to.onchange(); return true; } return false; };
  const talk = ending(log, $('chatdown'), 'message'), chat = {
    all(l) { talk.all(l.length ? l.map(said) : [empty]); },
    add(e) { empty.remove(); talk.add(said(e), e.who === mine()); if (look.fold.chat && e.who !== mine()) { fresh.chat++; head('chat'); } },
    people(l) { const k = l.map(o => o[0] + o[1]).join('|'); if (to.dataset.k === k) return; to.dataset.k = k; const was = to.value; to.replaceChildren(el('option', {value: '', textContent: 'New message to…'}), ...l.map(([v, t]) => el('option', {value: v, textContent: t}))); to.value = l.some(o => o[0] === was) ? was : ''; to.onchange(); },
    say(t) { if (hint.textContent !== t) hint.textContent = t; hint.hidden = !t; }, choose, get to() { return to.value; }, get writing() { return document.activeElement === box || document.activeElement === to || !!box.value; },
    start(who, send, picked) { mine = who; to.onchange = () => { $('chatsend').disabled = !to.value; box.placeholder = to.value ? 'Write to ' + to.value : 'Pick somebody first'; picked(to.value); }; to.onchange(); $('chatform').onsubmit = e => { e.preventDefault(); if (to.value && box.value.trim() && send(to.value, box.value)) box.value = ''; }; },
  };

  /* Options > Settings > Screen */
  const bubbles = () => { document.documentElement.style.setProperty('--solid', 100 - look.see + '%'); $('seenow').textContent = look.see ? look.see + '%' : 'Off'; $('see').value = look.see; $('bubbles').checked = look.bubbles; document.body.classList.toggle('nobubbles', !look.bubbles); };
  $('see').oninput = () => { look.see = clamp(+$('see').value, 0, 70); bubbles(); keep(); }; $('bubbles').onchange = () => { look.bubbles = $('bubbles').checked; if (!look.bubbles) fold('chat', false); bubbles(); keep(); }; const glass = () => { glassy.value = look.tint / 100; $('glassnow').textContent = look.tint ? look.tint + '%' : 'Clear'; $('glass').value = look.tint; }; $('glass').oninput = () => { look.tint = clamp(+$('glass').value, 0, 100); look.tinted = true; glass(); keep(); }; glass(); const crowd = () => { $('mostnow').textContent = look.people; $('most').value = look.people; }; $('most').oninput = () => { look.people = clamp(Math.round(+$('most').value) || 30, FEW, MANY); crowd(); keep(); moved?.(); }; crowd(); $('winback').onclick = () => { look.at = null; keep(); }; bubbles();
  return {look, fold, arrange, party, news, chat};
}
