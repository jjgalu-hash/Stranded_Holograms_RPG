// The game: saving, goals, Library, controls, camera and the main loop.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {$, renderer, scene, camera, canvas, time, skyBall, sun, sunSize, V3, clamp, wrap, phone, calm, U, pane} from './core.js';
import {ground, rocks, movers, ratio, follow, sea, grass, EAST, ROAD, PLOTS} from './island.js';
import {people, Person, sheet, walk} from './people.js';
import {MAX, MATS, pack, unpack, count, solid, ready, picture, photo} from './shapes.js';
import FACES from './faces.js';
import {cool, talk} from './talk.js';
import * as M from './minds.js';
import * as J from './tasks.js';
import * as H from './homes.js';
import * as L from './looks.js';
import * as R from './robots.js';
import * as V from './mayor.js';
import * as F from './finds.js';
import * as Q from './heroes.js';
import * as X from './fight.js';
import * as D from './cave.js';
import * as A from './woods.js';
import * as OK from './grove.js';
import * as RU from './ruin.js';
import * as RO from './roster.js';
import {FLOOR} from './rooms.js';
import * as P from './portal.js';
import * as S from './ship.js';
import {Glitch, sparks, bolt, wave, slash, rise, shatter, tintOf} from './glitch.js';
import * as Tale from './quests.js';
import * as Y from './saga.js';
import * as O from './lots.js';
import * as I from './keep.js';
import * as Z from './vault.js';
import * as SO from './sound.js';
import {desk} from './panels.js';
import {glint, show, model, portalKey} from './treasure.js';
import * as C from './creator.js';
import * as K from './kin.js';
import {KINDS, STYLES, isSmooth, fill} from './forms.js';
import * as W from './build.js';
import * as B from './bench.js';
import * as T from './trade.js';
import * as Town from './town.js';
const {bench} = B;

/* ---------- saved game ---------- */
const KEY = 'bigbangbuilder-island-1', fresh = () => ({v: 1, next: 1, shapes: [], items: [], goal: 0, all: false, through: false, draft: null, minds: {}, homes: {}, vacant: [], cast: [], kin: null, looks: {}, echo: {}, story: [], chat: [], errand: null, mayor: null, finds: null, hero: null, quests: null, keys: null, ship: null, saga: null, bots: {}, romance: 'auto', selfbuild: true});
let game = fresh(), saveSoon = 0, stored = true;
const shapeOf = id => game.shapes.find(s => s.id === id), shelf = () => game.shapes.filter(s => !s.gone);
let swapping = false; function save() { clearTimeout(saveSoon); if (swapping) return; saveSoon = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(game)); } catch (e) { if (stored) toast('This browser is not letting the game save'); stored = false; } }, 250); }
function restore(hot) { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s?.v === 1) return s; } catch (e) { } return hot?.v === 1 ? hot : fresh(); }

/* ---------- Kira's goals ---------- */
const made = n => game.shapes.some(s => s.n >= n && sort(s) !== 'tree'), whole = s => !!s.kind && s.kind !== 'cube' && !s.cut || s.cubes === s.n ** 3, sort = s => s.kind || 'cube', placed = f => game.items.some(i => f(shapeOf(i.shape)));
const GOALS = [
  ['This island is empty, so let’s fill it. Open the Builder and make your first cube.', () => made(1)],
  ['It’s saved in your 3D Library and ready to place. ' + (phone ? 'Tap the ground, then press Place.' : 'Click the ground to put it down.'), () => placed(() => true)],
  ['Now a bigger one. Make a 2×2×2 cube, built from eight little ones.', () => made(2)],
  ['Next size up: make a 3×3×3 cube.', () => made(3)],
  ['Now you can make any size up to 16. Make a big one, 10×10×10 or more.', () => game.shapes.some(s => s.n >= 10)],
  ['Carving is unlocked. Take pieces out of a big cube in the Builder and save what’s left.', () => game.shapes.some(s => !whole(s))],
  ['Put your carved shape on the island.', () => placed(s => !whole(s))],
  ['Last one, a doorway. Press Doorway in the Builder and ' + (phone ? 'tap' : 'click') + ' a side of a big cube. Save it, place it, and roll through.', () => game.through],
  ['New in the Builder: boxes, pyramids, spheres, ovoids and donuts. Make one and save it.', () => game.shapes.some(s => sort(s) !== 'cube' && sort(s) !== 'tree')],
  ['Put your new shape on the island. They stack on cubes too.', () => placed(s => sort(s) !== 'cube' && sort(s) !== 'tree')],
  ['This place needs some green. Pick the tree in the Builder and grow one you like.', () => game.shapes.some(s => sort(s) === 'tree')],
  ['Plant three trees. ' + (phone ? 'Turn' : 'Press R to turn') + ' each one a little so they don’t all match.', () => game.items.filter(i => sort(shapeOf(i.shape)) === 'tree').length >= 3],
  ['There’s more land to the east, over the sandbar. Follow the road to the woods and chop a tree. It grows back.', () => !!game.town?.did.chop],
  ['Everybody here has to eat. Pick a ripe field, south of the road.', () => !!game.town?.did.pick],
  ['Take what you gathered to the Workshop or the Kitchen on the main street, and make something.', () => !!game.town?.did.craft],
];
const top = () => game.all || game.goal >= 4 ? MAX : game.goal >= 3 ? 3 : game.goal >= 2 ? 2 : 1, canCarve = () => game.all || game.goal >= 5, canShape = () => game.all || game.goal >= 6;
function goals(first) {
  const was = Math.min(game.goal, GOALS.length); while (game.goal < GOALS.length && GOALS[game.goal][1]()) game.goal++;
  $('say').textContent = game.goal < GOALS.length ? GOALS[game.goal][0] : 'Now it feels like home. The island is yours, so build anything you like.';
  const over = game.goal >= GOALS.length; $('pass').hidden = over; $('kira').hidden = over && game.all; $('tutor').hidden = !over || GOALS.every(g => g[1]()); unlocked();
  $('prog').firstChild.style.width = game.goal / GOALS.length * 100 + '%';
  if (was !== game.goal && !first) { if (was < 6 && game.goal >= 6 && !game.all) toast('New shapes and trees are in the Builder'); bench.carve = canCarve(); panel(); save(); }
}
function pass() { // skip what is left: everything the goals unlock is open, and nothing that was built changes
  game.goal = GOALS.length; game.all = true; bench.carve = canCarve(); goals(true); panel(); save(); toast('Tutorial skipped, and everything is unlocked. It’s in Options if you want it back');
}
function tutor() { game.goal = 0; goals(true); panel(); save(); $('menu').hidden = true; $('more').setAttribute('aria-expanded', false); } // back to the first goal that isn't done. What is unlocked stays unlocked
let screen4 = null; // the windows: party, news and chat (panels.js)
let toastEnd = 0; function toast(t) { seatToast(); $('toast').textContent = t; $('toast').hidden = false; clearTimeout(toastEnd); toastEnd = setTimeout(() => $('toast').hidden = true, 2600); }

/* ---------- 3D Library ---------- */
const pics = new Map(); let held = null, turn = 0, spot = null, picked = null, moving = null, mode = 'island';
const facts = s => sort(s) === 'tree' ? s.dims[1] / 2 + ' m tall' : s.kind && s.kind !== 'cube' && !s.cut ? s.dims.join('×') : s.n + '×' + s.n + '×' + s.n + ', ' + cubes(s.cubes);
const cubes = n => n === 1 ? '1 cube' : n.toLocaleString() + ' cubes';
function el(tag, props, ...kids) { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; }
function library() {
  const list = shelf().slice().reverse(), box = $('lib');
  if (!list.length) return box.replaceChildren(el('p', {textContent: 'Your 3D Library is empty. Everything you make in the Builder lands here.'}));
  box.replaceChildren(...list.map(s => {
    if (!pics.has(s.id)) pics.set(s.id, picture(s));
    const b = el('button', {className: 'item', title: s.name, onclick: () => held === s.id ? letGo() : grab(s.id)}, el('img', {src: pics.get(s.id), alt: ''}), el('span', {textContent: s.name}));
    b.setAttribute('aria-pressed', held === s.id); return b;
  }));
}
function grab(id, r = 0) { picked = null; W.mark(null); held = id; turn = r; spot = null; W.show(null); library(); bar(); if (phone) { const p = me.pos; point(pane.w / 2, innerHeight * .45); } else if (mouse) point(...mouse); }
function dropped() { // an enemy ends placing. Otherwise somebody holding a shape could stand safely among them
  if (!held) return; const s = shapeOf(held), back = moving; letGo(); toast(`A glitch got to you. Back ${back ? 'where it stood' : 'in your Library'}: ${s.name}`);
}
function letGo() { if (moving) { const m = moving; moving = null; put(m, false); } held = null; spot = null; W.show(null); library(); bar(); }
function bar() {
  const a = $('act'), btn = (t, f, go) => el('button', {textContent: t, onclick: f, className: go ? 'go' : ''}); a.hidden = !(held || picked);
  if (held) {
    const s = shapeOf(held), bad = spot?.bad;
    a.replaceChildren(el('div', {}, el('b', {textContent: s.name}), el('span', {textContent: bad || facts(s), className: bad ? 'bad' : ''})),
      ...phone ? [btn('Place', place, true)] : [], btn('Turn', spin), ...moving ? [] : [btn('Change in Builder', () => edit(s)), btn('Delete', () => forget(s))], btn(moving ? 'Cancel' : 'Done', letGo));
  } else if (picked) {
    const s = shapeOf(W.find(picked).shape);
    a.replaceChildren(el('div', {}, el('b', {textContent: s.name}), el('span', {textContent: facts(s)})), btn('Move', move), btn('Copy', () => { const it = W.find(picked); s.gone = false; save(); grab(s.id, it.r); }), btn('Change in Builder', () => edit(s)), btn('Remove', remove), btn('Done', () => pick(null)));
  }
  seatToast();
}
function pick(id) { picked = id; W.mark(id); bar(); }
function forget(s) { held = null; spot = null; W.show(null); if (game.items.some(i => i.shape === s.id)) s.gone = true; else game.shapes = game.shapes.filter(x => x !== s); library(); bar(); save(); history.push(() => { s.gone = false; if (!shapeOf(s.id)) game.shapes.push(s); library(); }); toast(s.name + ' deleted from the Library. ' + UNDO); }

/* ---------- placing things ---------- */
const UNDO = phone ? 'Undo is in Options.' : 'Ctrl+Z brings it back.';
const history = []; // each entry is a function that puts things back
function put(it, pop = true) { game.items.push(it); W.add(shapeOf(it.shape), it, pop); goals(); save(); }
function take(id) { const it = W.find(id); W.drop(id); game.items = game.items.filter(i => i !== it); save(); return it; }
const upward = () => !W.roofed(me.pos); // indoors, nothing climbs out through the roof
function stay(it) { const was = spot?.bad, s = shapeOf(held); spot = {it, hit: spot?.hit, bad: W.why(s, it), pin: mouse?.slice() || true}; W.show(s, it, spot.bad); if (was !== spot.bad) bar(); } // it stays right there until the pointer moves away
const pinned = (x, y) => Array.isArray(spot?.pin) && Math.hypot(x - spot.pin[0], y - spot.pin[1]) < 14;
function nudge(x, y) { SO.play('beep', .22, 520, .04); // one little cube, the way it looks from the camera
  if (!held) return; if (!spot) return point(pane.w / 2, innerHeight * .45); const s = -Math.sin(cam.yaw), c = -Math.cos(cam.yaw), f = Math.abs(s) > Math.abs(c) ? [Math.sign(s), 0] : [0, Math.sign(c)];
  stay(W.nudge(shapeOf(held), spot.it, f[0] * y - f[1] * x, f[1] * y + f[0] * x, undefined, upward()));
}
function spin() { turn = (turn + 1) & 3; if (spot?.pin) stay(W.nudge(shapeOf(held), spot.it, 0, 0, turn, upward())); else if (spot) aimAt(spot.hit); }
function aimAt(hit) {
  const was = spot?.bad; if (hit?.id && !W.find(hit.id)) hit = null; if (!hit) { spot = null; W.show(null); } else { const s = shapeOf(held), it = W.snap(s, W.spotFor(s, turn, hit), hit, upward()); spot = {it, hit, bad: W.why(s, it)}; W.show(s, it, spot.bad); }
  if (was !== spot?.bad) bar();
}
const point = (x, y) => aimAt(W.look(x, y));
function place() {
  if (spot) spot.pin ? stay(spot.it) : aimAt(spot.hit); if (!spot) return; if (spot.bad) return toast(spot.bad);
  const it = {...spot.it, id: moving ? moving.id : game.next++, shape: held}, from = moving; moving = null; put(it); SO.play('boop', .9, 190, .12);
  history.push(() => { take(it.id); if (from) put(from, false); });
  const c = new V3(it.x * U, 0, it.z * U); people.filter(p => p !== me && !(p.greeting > 0)).sort((a, b) => a.pos.distanceTo(c) - b.pos.distanceTo(c)).slice(0, 3).forEach(p => p.look(c.x, c.z)); // the nearest three come to see what is new
  if (from || phone) letGo(); else { const next = upward() && W.above(shapeOf(held), it); next ? stay(next) : spot.pin ? stay(spot.it) : aimAt(spot.hit); } // the next one waits on top
}
function move() { const id = picked; pick(null); const it = take(id); grab(it.shape, it.r); moving = it; bar(); }
function remove() { const it = take(picked), s = shapeOf(it.shape); pick(null); history.push(() => put(it, false)); toast(s.name + ' removed. ' + UNDO); }
function undoWorld() { if (moving) return letGo(); const f = history.pop(); if (!f) return toast('Nothing to undo'); pick(null); f(); goals(); library(); save(); }

/* ---------- Builder panel ---------- */
let edited = '';
function panel() {
  const n = bench.n, c = count(bench.bits), max = top(), kind = bench.kind, even = kind === 'cube' || kind === 'sphere', plant = kind === 'tree', soft = isSmooth(kind);
  $('title').textContent = KINDS[kind]; $('kinds').hidden = !canShape(); for (const b of $('kinds').children) b.setAttribute('aria-checked', b.dataset.kind === kind);
  $('even').hidden = !even; $('mats').hidden = plant; $('styles').hidden = $('again').hidden = !plant; [...$('styles').children].forEach((b, i) => b.setAttribute('aria-pressed', i === bench.style));
  $('stand').hidden = kind !== 'donut'; $('stand').textContent = bench.dims[1] <= bench.dims[2] ? 'Stand it up' : 'Lay it flat'; $('cubify').hidden = !soft || !canCarve();
  sizes();
  $('size').textContent = n + '×' + n + '×' + n; $('less').disabled = n <= 1; $('plus').disabled = n >= max;
  $('facts').textContent = plant ? bench.dims[1] / 2 + ' m tall, ' + bench.dims[0] / 2 + ' m wide' : soft ? 'A smooth shape, ' + bench.dims.map(v => v / 2).join(' × ') + ' m' : B.whole() ? cubes(c) : kind === 'box' ? cubes(c) + ' left' : cubes(c) + ' left of ' + (n ** 3).toLocaleString();
  $('carve').hidden = !canCarve() || soft || plant; $('undo').disabled = !bench.undo.length; $('redo').disabled = !bench.redo.length; $('keep').disabled = !c;
  $('cut').setAttribute('aria-pressed', bench.tool === 'cut'); $('fill').setAttribute('aria-pressed', bench.tool === 'fill');
  $('wide').textContent = bench.wide; $('high').textContent = bench.high; $('door').setAttribute('aria-pressed', bench.door); $('doornote').hidden = !bench.door; $('doornote').textContent = B.roomy() ? (phone ? 'Tap' : 'Click') + ' a side of the shape. The opening goes to the floor by itself.' : 'Make the shape at least 8 tall and 6 wide, so people fit through.'; $('deep').textContent = bench.deep >= MAX ? 'Through' : bench.deep; $('thru').setAttribute('aria-pressed', bench.deep >= MAX);
  $('mx').setAttribute('aria-pressed', bench.mirrorX); $('mz').setAttribute('aria-pressed', bench.mirrorZ);
  [...$('mats').children].forEach((b, i) => b.setAttribute('aria-checked', i === bench.mat));
  $('name').placeholder = autoName();
}
const autoName = () => { const base = bench.kind === 'tree' ? ['Leafy tree', 'Pine', 'Palm', 'Blossom tree'][bench.style] : MATS[bench.mat].name + (!B.whole() ? ' carving' : bench.kind === 'cube' ? ' ' + bench.n + '×' + bench.n + '×' + bench.n : ' ' + bench.kind); let t = base, k = 2; while (game.shapes.some(s => s.name === t)) t = base + ' ' + k++; return t; };
const parts = () => ({n: bench.n, mat: bench.mat, kind: bench.kind, dims: bench.dims.slice(), style: bench.style, seed: bench.seed});
let draftSoon = 0;
bench.changed = () => { panel(); if (mode === 'bench') { clearTimeout(draftSoon); draftSoon = setTimeout(() => { game.draft = {...parts(), bits: pack(bench.bits)}; save(); }, 400); } };
function enter() {
  if (battling()) return toast('Not while glitches are after you'); // the island stands still while the Builder is open
  letGo(); pick(null); $('self').hidden = true; $('menu').hidden = true; $('more').setAttribute('aria-expanded', false); mode = 'bench'; keys.clear(); $('gait').hidden = $('dock').hidden = true; $('bench').hidden = false; bench.carve = canCarve();
  // open on the size the current goal asks for
  const want = [1, 1, 2, 3, 10][game.goal]; if (!canShape() && bench.kind !== 'cube') Object.assign(bench, {kind: 'cube', n: 1, bits: solid(1), dims: [1, 1, 1]});
  if (!game.all && want && want !== bench.n && want <= top() && count(bench.bits) === bench.bits.length) { bench.n = want; bench.bits = solid(want); bench.dims = [want, want, want]; bench.undo = []; bench.redo = []; }
  if (game.goal === 7 && drafted()) { if (!B.roomy() || !B.whole() || !['cube', 'box'].includes(bench.kind)) B.load({n: 10, bits: solid(10), mat: bench.mat}); door(true); } // the doorway goal starts on a big cube, ready to cut
  $('name').value = edited; B.open(true); view.yaw = .65; view.pitch = .2; view.dist = pane.w <= 760 ? 12 : 9; panel(); resize();
}
const drafted = () => { const bits = pack(bench.bits); return B.whole() || game.shapes.some(s => s.n === bench.n && s.bits === bits); }; // nothing here that would be lost
const door = on => Object.assign(bench, {door: on, tool: 'cut', wide: on ? 4 : 1, high: on ? 7 : 1, deep: on ? MAX : 1});
function exit() { mode = 'island'; edited = ''; $('bench').hidden = true; $('gait').hidden = $('dock').hidden = false; B.open(false); B.leave(); resize(); library(); bar(); }
function edit(s) { edited = ''; enter(); if (mode !== 'bench') return; const n = s.n; B.load({kind: 'cube', dims: [n, n, n], style: 0, seed: 1, ...s, bits: unpack(s.bits, n)}); }
const far = p => clamp(1.15 - Math.hypot(p.x - me.pos.x, p.z - me.pos.z) / 24, 0, 1); // how loud something is over there
for (const [id, out, kind] of [['musicvol', 'musicnow', 'music'], ['fxvol', 'fxnow', 'effects']]) { const s = $(id), say = () => { $(out).textContent = SO.level[kind] || 'Off'; }; s.value = SO.level[kind]; say(); s.oninput = () => { SO.set(kind, +s.value); say(); }; if (kind === 'effects') s.onchange = () => SO.play('beep'); }
document.addEventListener('click', e => { const b = e.target.closest?.('button'); if (!b || b.disabled || b.closest('#gait,#nudge,#skills') || ['deed', 'keep'].includes(b.id)) return; /^(Close|Done|Cancel|Not now|Remove|Delete)/.test(b.textContent) || /close/i.test(b.id) ? SO.play('boop', .5) : SO.play('beep', .4); }, true);
const mixed = t => { let h = 0x811c9dc5, g = 5381; for (const c of t.toLowerCase().replace(/[^a-z]/g, '')) { h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; g = (Math.imul(g, 33) ^ c.charCodeAt(0)) >>> 0; } return h.toString(36) + g.toString(36); };
function whisper(t) { // hm?
  if (mixed(t) !== 'rl1gwr1awf0h3') return false; $('name').value = ''; exit(); for (const k of P.NAMES) game.keys.have[k] = true; save(); SO.play('victoryFanfare');
  board('Well, well', [el('p', {textContent: 'Somebody told you something. All four portal keys are in, and the old ring on the north shore is waiting.'}), quested()]); return true;
}
function keep() {
  if (whisper($('name').value)) return; SO.play('victoryChime', .5);
  const bits = pack(bench.bits), name = $('name').value.trim(), kind = bench.kind, extra = kind === 'cube' ? {} : {kind, dims: bench.dims.slice(), ...(kind === 'tree' ? {style: bench.style, seed: bench.seed} : {}), ...(B.whole() ? {} : {cut: true})},
    same = game.shapes.find(s => s.n === bench.n && (s.mat === bench.mat || kind === 'tree') && s.bits === bits && sort(s) === kind && String(s.dims || '') === String(extra.dims || '') && s.style === extra.style && s.seed === extra.seed);
  let s = same; if (same) { same.gone = false; if (name) same.name = name; toast('Already in your Library, so I picked it for you'); }
  else { s = {id: game.next++, name: name || autoName(), n: bench.n, mat: bench.mat, bits, cubes: count(bench.bits), ...extra}; game.shapes.push(s); toast(s.name + ' added to your 3D Library'); }
  goals(); save(); exit(); $('lib').scrollLeft = 0; grab(s.id);
}
$('mats').append(...MATS.map((m, i) => { const b = el('button', {title: m.name, onclick: () => { bench.mat = i; B.draw(); }}); b.style.backgroundColor = m.css; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', m.name); return b; }));
const ICON = {cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9', box: 'M8 8l13 3v6l-5 3L3 17v-6zM3 11l13 3 5-3M16 14v6', pyramid: 'M12 4L3 17l10 4 8-6zM12 4l1 17', sphere: 'M12 3a9 9 0 100 18 9 9 0 000-18M3 12c3 4 15 4 18 0', ovoid: 'M12 2a6.500 10 0 100 20 6.500 10 0 000-20M5.500 12c2 3 11 3 13 0', donut: 'M12 6c-6 0-10 3-10 6.500S6 19 12 19s10-3 10-6.500S18 6 12 6M8 12c1 2 7 2 8 0M9 12.800c1-1.500 5-1.500 6 0', tree: 'M12 21v-7M12 3a5 5 0 00-5 5 4 4 0 001 7h8a4 4 0 001-7 5 5 0 00-5-5'};
$('kinds').append(...Object.entries(KINDS).map(([kind, name]) => { const b = el('button', {title: name, onclick: () => { B.become(kind); panel(); }}); b.dataset.kind = kind; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', name); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + ICON[kind] + '"/></svg>'; return b; }));
$('styles').append(...STYLES.map((name, i) => el('button', {textContent: name, onclick: () => { B.change({style: i}, true); panel(); }})));
const across = d => Math.max(d[0], d[2]);
const SIZES = { // the size rows for each kind: label, value, how to set it, smallest, largest
  box: [['Width', 0], ['Height', 1], ['Depth', 2]], pyramid: [['Width', 0], ['Height', 1], ['Depth', 2]], ovoid: [['Width', 0], ['Height', 1], ['Depth', 2]],
  donut: [['Across', d => across(d), (d, v) => { const t = Math.min(d[1], d[2]), k = Math.min(t, Math.max(1, (v - 1) >> 1)); return d[1] <= d[2] ? [v, k, v] : [v, v, k]; }, 4, MAX], ['Thickness', d => Math.min(d[1], d[2]), (d, v) => d[1] <= d[2] ? [d[0], v, d[2]] : [d[0], d[1], v], 1, d => Math.max(1, (across(d) - 1) >> 1)]],
  tree: [['Height', 1, null, 6, 24], ['Width', d => d[0], (d, v) => [v, d[1], v], 4, 18]]};
let sizeKind = '';
function sizes() {
  const rows = SIZES[bench.kind] || [], box = $('dims'); box.hidden = !rows.length;
  if (sizeKind !== bench.kind) { sizeKind = bench.kind; box.replaceChildren(...rows.map(([label], i) => { const b = (t, by) => { const e = el('button', {textContent: t, onclick: () => { stepSize(i, by); panel(); }}); e.setAttribute('aria-label', (by < 0 ? 'Less ' : 'More ') + label.toLowerCase()); return e; }; return el('div', {className: 'line'}, el('span', {textContent: label}), el('div', {className: 'step'}, b('−', -1), el('output'), b('+', 1))); })); }
  rows.forEach((r, i) => { const v = sizeAt(r), [less, out, plus] = box.children[i].lastChild.children, [lo, hi] = range(r); out.textContent = v; less.disabled = v <= lo; plus.disabled = v >= hi; });
}
const sizeAt = ([, get]) => typeof get === 'number' ? bench.dims[get] : get(bench.dims), range = ([, , , lo = 1, hi = MAX]) => [lo, typeof hi === 'function' ? hi(bench.dims) : hi];
function stepSize(i, by) { const r = SIZES[bench.kind][i], [lo, hi] = range(r), v = clamp(sizeAt(r) + by, lo, hi); B.change({dims: r[2] ? r[2](bench.dims, v) : bench.dims.map((d, k) => k === r[1] ? v : d)}); }
$('stand').onclick = () => { const [w, h, d] = bench.dims; B.change({dims: h <= d ? [w, d, h] : [w, d, h]}); panel(); };
$('again').onclick = () => { B.change({seed: 1 + Math.floor(Math.random() * 1e6)}, true); panel(); };
$('cubify').onclick = () => { B.cubify(); panel(); };
const on = (id, f) => $(id).onclick = () => { f(); panel(); };
$('make').onclick = enter; $('close').onclick = exit; $('keep').onclick = keep;
on('less', () => size(-1)); on('plus', () => size(1));
const size = by => { const n = clamp(bench.n + by, 1, top()); if (n === bench.n) return; bench.kind === 'cube' ? B.resize(n) : B.change({dims: [n, n, n]}); }; on('undo', B.undo); on('redo', B.redo);
on('cut', () => bench.tool = 'cut'); on('fill', () => { if (bench.door) door(false); bench.tool = 'fill'; }); on('door', () => door(!bench.door)); on('mx', () => bench.mirrorX = !bench.mirrorX); on('mz', () => bench.mirrorZ = !bench.mirrorZ);
const widen = by => { const same = bench.wide === bench.high && !bench.door; bench.wide = clamp(bench.wide + by, 1, MAX); if (same) bench.high = bench.wide; }; // height follows until it is set by itself
on('w0', () => widen(-1)); on('w1', () => widen(1)); on('h0', () => bench.high = Math.max(1, bench.high - 1)); on('h1', () => bench.high = Math.min(MAX, bench.high + 1));
on('d0', () => bench.deep = bench.deep >= MAX ? Math.max(1, bench.n - 1) : Math.max(1, bench.deep - 1)); on('d1', () => bench.deep = bench.deep + 1 >= bench.n ? MAX : bench.deep + 1); on('thru', () => bench.deep = bench.deep >= MAX ? 1 : MAX);

/* ---------- options ---------- */
$('help').append(...(phone ? [['Tap', 'roll there, or pick something you built'], ['Drag', 'look around'], ['Pinch', 'zoom'], ['Double tap yourself', 'your character sheet'], ['Run, Jump, Sneak', 'the buttons on the right. Glitches hardly notice somebody who sneaks'], ['In the Builder', 'drag on the shape to carve, beside it to turn']]
  : [['WASD', 'roll around'], ['Shift', 'hold to run'], ['Space', 'jump'], ['C', 'hold to sneak. Glitches hardly notice'], ['Click', 'roll there, or pick something you built'], ['Drag', 'look around'], ['Wheel', 'zoom'], ['R', 'turn the shape you hold'], ['Arrow keys', 'move the shape you hold by one cube'], ['E', 'chop, pick, or use a shop'], ['I', 'your character sheet, or double click yourself'], ['Ctrl+Z', 'undo'], ['In the Builder', 'drag on the shape to carve, beside it to turn']]).flatMap(([a, b]) => [el('dt', {textContent: a}), el('dd', {textContent: b})]));
if (phone) $('menunav').before(el('button', {textContent: 'Undo last change', className: 'undo', onclick: undoWorld}));
const leaf = id => { for (const q of $('menu').children) if (q.id !== 'menuback') q.hidden = q.id !== id; $('menuback').hidden = id === 'menumain'; $('menu').scrollTop = 0; }; // one page of the menu at a time
for (const b of $('menunav').children) b.onclick = () => { leaf(b.dataset.page); $('menuback').focus({preventScroll: true}); }; $('menuback').onclick = () => leaf('menumain');
$('more').onclick = () => { $('menu').hidden = !$('menu').hidden; if (!$('menu').hidden) leaf('menumain'); $('more').setAttribute('aria-expanded', !$('menu').hidden); };
$('skip').onclick = () => { game.all = !game.all; bench.carve = canCarve(); unlocked(); panel(); save(); };
$('pass').onclick = pass; $('tutor').onclick = tutor;
function unlocked() { $('skip').hidden = game.goal >= 6; $('skip').textContent = game.all ? 'Go back to unlocking step by step' : 'Unlock every size and carving'; }
let sure = 0; $('wipe').onclick = () => {
  if (Date.now() - sure > 4000) { sure = Date.now(); $('wipe').textContent = 'Press again to clear it'; setTimeout(() => $('wipe').textContent = 'Clear the island', 4000); return; }
  sure = 0; letGo(); pick(null); people.forEach(p => quit(p)); const old = game.items; game.items = []; W.clear(); history.push(() => { old.forEach(i => put(i, false)); }); if (game.town.open) Town.raise(); save(); toast('Island cleared. Your Library is untouched. ' + UNDO); $('wipe').textContent = 'Clear the island';
};

/* ---------- camera ---------- */
const cam = {yaw: .35, pitch: .2, dist: 13, at: new V3(0, 3, 0)}, view = {yaw: .65, pitch: .2, dist: 9}; let me = null, fly = 0; const middle = new V3(0, 2, 0);
let zoomTo = 0, clear = 1; const eye = new V3(), aimP = new V3();
function moveCamera(dt) {
  if (me) { cam.at.lerp(new V3(me.pos.x, me.pos.y + 1.9, me.pos.z), 1 - Math.exp(-dt * 5)); if (zoomTo) { cam.dist += (zoomTo - cam.dist) * (1 - Math.exp(-dt * 3)); if (Math.abs(zoomTo - cam.dist) < .1) zoomTo = 0; } }
  else { cam.at.copy(middle); if (!calm) cam.yaw += dt * .05; }
  fly = clamp(fly + (mode === 'bench' ? dt : -dt) / (calm ? .01 : 1.1), 0, 1); const k = fly * fly * (3 - 2 * fly), narrow = clamp(1.05 / camera.aspect, 1, 1.5);
  const orbit = (o, at, out) => { const c = Math.cos(o.pitch), d = o.dist * narrow; return out.set(at.x + Math.sin(o.yaw) * c * d, at.y + Math.sin(o.pitch) * d, at.z + Math.cos(o.yaw) * c * d); };
  const a = orbit(indoor ? {yaw: cam.yaw, pitch: cam.pitch + (Math.max(cam.pitch, 1.12) - cam.pitch) * indoor, dist: cam.dist + (Math.min(cam.dist, 14) - cam.dist) * indoor} : deepness ? {yaw: cam.yaw, pitch: cam.pitch + (Math.max(cam.pitch, away?.vault ? .4 : away?.wood ? .34 : .92) - cam.pitch) * deepness, dist: cam.dist + (clamp(cam.dist, away?.vault || away?.wood ? 7 : 9, away?.vault ? 13 : away?.wood ? 14 : 19) - cam.dist) * deepness} : cam, cam.at, new V3()); a.y = Math.max(a.y, (away?.wood ? A.height(a.x, a.z) : ground(a.x, a.z)) + .5, .5);
  const see = me && !away && mode === 'island' && !held && indoor < .5 ? Math.max(W.sight(cam.at, a), Math.min(1, 2.8 / a.distanceTo(cam.at))) : 1; clear += (see - clear) * (1 - Math.exp(-dt * (see < clear ? 14 : 2.5))); if (clear < .999) a.lerpVectors(cam.at, a.clone(), clear); // come closer when a house is in the way
  const home = B.HOME.clone(); home.y += 1.9; const b = orbit(view, home, new V3());
  camera.position.copy(eye.lerpVectors(a, b, k)); camera.lookAt(aimP.lerpVectors(cam.at, home, k)); camera.updateMatrixWorld(); skyBall.position.copy(camera.position); sea.position.set(camera.position.x, 0, camera.position.z); shade(); follow();
}

scene.add(sun.target); const lit = [0, 0];
function shade() { // shadows are only worked out around the player, so they come along to the new land
  const x = away || cam.at.x > 30 ? Math.round(cam.at.x / 8) * 8 : 0, z = x || away ? Math.round(cam.at.z / 8) * 8 : 0; if (x === lit[0] && z === lit[1]) return; lit[0] = x; lit[1] = z; sun.target.position.set(x, 0, z); sun.target.updateMatrixWorld(); sun.position.set(x - 34, 26, z - 70);
}

/* ---------- drawing ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: phone ? 2 : 4}));
composer.addPass(new RenderPass(scene, camera));
// One invalid pixel would spread through the glow and turn the whole picture black, so they are cleaned out first.
composer.addPass(new ShaderPass({uniforms: {tDiffuse: {value: null}}, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `uniform sampler2D tDiffuse;varying vec2 u;bool ok(vec3 c){return c.r>=0.&&c.r<=6e4&&c.g>=0.&&c.g<=6e4&&c.b>=0.&&c.b<=6e4;}
  void main(){vec3 c=texture2D(tDiffuse,u).rgb;if(!ok(c)){vec2 p=1./vec2(textureSize(tDiffuse,0));vec3 a=texture2D(tDiffuse,u+vec2(p.x*2.,0.)).rgb,b=texture2D(tDiffuse,u-vec2(0.,p.y*2.)).rgb;c=ok(a)?a:ok(b)?b:vec3(.02,.05,.06);}gl_FragColor=vec4(min(c,vec3(40.)),1.);}`}));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .38, .55, .95); composer.addPass(bloom); composer.addPass(new OutputPass());
let quality = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
function resize() {
  const w = pane.w, h = innerHeight; if (!w || !h) return; const small = w <= 760, b = mode === 'bench';
  camera.aspect = w / h; camera.setViewOffset(w, h, b && !small ? 168 : 0, b ? (small ? h * .2 : 0) : h * .05, w, h); camera.updateProjectionMatrix();
  renderer.setPixelRatio(quality); renderer.setSize(w, h, false); composer.setPixelRatio(quality); composer.setSize(w, h); bloom.setSize(w * quality / 2, h * quality / 2); ratio.value = quality * h / 800;
}
addEventListener('resize', resize);

/* ---------- controls ---------- */
let lowest = 0; const held2 = new Set(), GAIT = {ShiftLeft: 'run', ShiftRight: 'run', KeyC: 'sneak'}, keys = new Set(), DIR = {KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]};
addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) { if (e.key === 'Enter' && e.target.id === 'name') keep(); if (e.key === 'Escape') $('create').hidden ? canvas.focus() : e.target.blur(); return; }
  if (!$('create').hidden) { if (e.key === 'Escape') $('cclose').click(); return; }
  if (!$('board').hidden) { if (e.key === 'Escape' || e.code === 'KeyI' && $('board').dataset.sheet && !e.repeat && !e.ctrlKey && !e.metaKey) shut(); return; }
  if (!$('self').hidden) { if (e.key === 'Escape') $('selfclose').click(); return; }
  if (picking) { if (e.key === 'Escape' && me) choosing(false); return; }
  const b = mode === 'bench';
  if (e.ctrlKey || e.metaKey) { if (e.code === 'KeyZ') { e.preventDefault(); b ? (e.shiftKey ? B.redo() : B.undo()) : undoWorld(); } if (e.code === 'KeyY' && b) { e.preventDefault(); B.redo(); } return; }
  if (e.key === 'Escape') { if (!$('trade').hidden) $('trade').hidden = true; else if (!$('menu').hidden) $('more').click(); else if (b) exit(); else { letGo(); pick(null); } }
  if (!b && held && /^Arrow/.test(e.code) && !e.altKey) { e.preventDefault(); return nudge(...DIR[e.code]); }
  if (!b && DIR[e.code]) { keys.add(e.code); e.preventDefault(); } if (!b && GAIT[e.code]) { held2.add(e.code); gait(); } if (!b && e.code === 'Space' && !e.repeat) { if (e.target.closest?.('button')) return; e.preventDefault(); me?.jump(); } if (!b && e.code === 'KeyI' && !e.repeat && !e.altKey) { e.preventDefault(); return mySheet(); } if (!b && held && e.code === 'KeyR') spin(); if (!b && e.code === 'KeyE' && !e.repeat && !$('deed').hidden) $('deed').click(); if (!b && !held && !$('fight').hidden && /^Digit[123]$/.test(e.code)) skills[e.code.slice(5) - 1].click();
  if (!b && picked && (e.key === 'Delete' || e.key === 'Backspace')) remove();
});
addEventListener('keyup', e => { keys.delete(e.code); if (held2.delete(e.code)) gait(); }); addEventListener('blur', () => { keys.clear(); held2.clear(); gait(); });
addEventListener('click', e => { if (e.detail) e.target.closest?.('button')?.blur(); }); // so that Space jumps and doesn't press the same button again
const pads = {run: $('gorun'), sneak: $('gosneak')}; let pad = '', stride = ''; function gait() { // run or sneak: held keys on a keyboard, switches on a touch screen
  const l = [...held2], g = l.length ? GAIT[l.at(-1)] : pad; stride = g; for (const k in pads) pads[k].setAttribute('aria-pressed', g === k);
}
for (const k in pads) pads[k].onclick = () => { pad = pad === k ? '' : k; gait(); }; $('gojump').onclick = () => me?.jump(); const touched = () => { document.body.classList.add('touch'); }; if (phone) touched(); addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touched(); }, true);
function steering() {
  let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; } if (mode !== 'island' || (!x && !y)) return null;
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); return new V3(-s * y + c * x, 0, -c * y - s * x).normalize();
}
const touch = new Map(); let moved = 0, pinch = 0, carving = false, mouse = null;
const o = () => mode === 'bench' ? view : cam, zoom = k => { const c = o(); zoomTo = 0; c.dist = clamp(c.dist * k, mode === 'bench' ? 5 : 5, mode === 'bench' ? 18 : 55); };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId); canvas.focus({preventScroll: true}); touch.set(e.pointerId, [e.clientX, e.clientY]); moved = touch.size === 1 ? 0 : 99; pinch = 0;
  if (document.activeElement?.tagName === 'INPUT') document.activeElement.blur();
  if (touch.size > 1 && carving) { B.release(true); carving = false; } else if (mode === 'bench' && touch.size === 1 && e.button === 0 && fly > .9) carving = B.press(e.clientX, e.clientY);
});
canvas.addEventListener('pointermove', e => {
  const p = touch.get(e.pointerId); if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY];
  if (!p) { if (mode === 'bench') B.hover(e.clientX, e.clientY); else if (held) { if (!pinned(e.clientX, e.clientY)) point(e.clientX, e.clientY); } else { const who = personAt(e.clientX, e.clientY); if (who) who.tag = Math.max(who.tag || 0, .6); canvas.style.cursor = who || foeAt(e.clientX, e.clientY) ? 'pointer' : ''; } return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; touch.set(e.pointerId, [e.clientX, e.clientY]);
  if (touch.size > 1) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; }
  if (carving) return B.drag(e.clientX, e.clientY);
  moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; const c = o(); B.leave();
  c.yaw -= dx * .0065; c.pitch = clamp(c.pitch + dy * .005, mode === 'bench' ? -.9 : -.1, 1.4);
});
const lift = e => { if (Array.isArray(spot?.pin) && moved >= 7) spot.pin = [e.clientX, e.clientY]; touch.delete(e.pointerId); pinch = 0; if (carving) { B.release(e.type === 'pointercancel'); carving = false; } };
canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { mouse = null; if (mode === 'bench') B.leave(); });
canvas.addEventListener('pointerup', e => { const tap = touch.size === 1 && moved < 7 && e.button === 0 && !carving; lift(e); if (tap && mode === 'island') tapAt(e.clientX, e.clientY); });
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, {passive: false});
function tapAt(x, y) {
  if (!$('menu').hidden) return $('more').click(); const hit = W.look(x, y, !held);
  if (held) { if (phone || !pinned(x, y)) aimAt(hit); if (!phone) place(); return; }
  const foe = foeAt(x, y); if (foe) { pick(null); return attack(foe); } const who = personAt(x, y, away ? null : hit); if (who) { pick(null); if (who !== me) who.greet(); else { const now = performance.now(); if (now - tapped < 420) { tapped = -999; return mySheet(); } tapped = now; } who.tag = 5; return; }
  if (away) return tapFloor(x, y); if (!hit) return pick(null); if (hit.id > 0 && hit.id !== picked) return pick(hit.id);
  pick(null); me.goal = hit.p; me.sent = true; me.stuck = 0; ring.position.copy(hit.p); ring.material.opacity = 1;
}
function personAt(x, y, hit = W.look(x, y)) { // whoever is under the pointer, unless something solid is in front of them
  const r = W.aim(x, y), a = new V3(), b = new V3(), q = new V3(); let who = null, near = hit ? hit.p.distanceTo(camera.position) + .8 : 1e9;
  for (const p of people) { a.copy(p.pos).y += .5; b.copy(p.pos).y += 2.5; const d = r.distanceSqToSegment(a, b, q), f = q.distanceTo(camera.position); if (d < .5 && f < near) { near = f; who = p; } }
  return who;
}
const tagAt = new V3(); let tipAt = '';
for (const b of $('nudge').querySelectorAll('button')) b.onclick = () => nudge(...DIR[b.dataset.go]);
function tip() { // what the arrows do, right above the shape in your hand
  const on = !!(held && spot) && mode === 'island' && !!me && !picking, pads = document.body.classList.contains('touch'), t = $('tip'); if (t.hidden === on) t.hidden = !on; if ($('nudge').hidden !== !(on && pads)) $('nudge').hidden = !(on && pads); if (!on) return;
  const say = pads ? 'The arrows move it one cube' : 'Arrow keys move it one cube, R turns it, click places it'; if (tipAt !== say) t.textContent = tipAt = say; if (pads) $('nudge').style.bottom = $('dock').offsetHeight + 30 + 'px';
  W.crest(shapeOf(held), spot.it, tagAt).y += .5; tagAt.project(camera); const w = t.offsetWidth / 2 + 10, up = $('kira').hidden || pane.w > 760 ? 60 : $('kira').offsetHeight + 60; t.style.transform = `translate(-50%,-100%) translate(${clamp((tagAt.x + 1) / 2 * pane.w, w, pane.w - w)}px,${clamp((1 - tagAt.y) / 2 * innerHeight, up, innerHeight - $('dock').offsetHeight - 40)}px)`;
}
function tags(dt) { // name labels, shown when you point at or tap somebody
  for (const p of people) {
    p.tag = Math.max(0, (p.tag || 0) - dt); const on = p.tag > 0 && mode === 'island' && me && !p.near; if (!on && !p.label) continue;
    if (!p.label) $('tags').append(p.label = el('span', {textContent: full(p.name)}));
    tagAt.copy(p.pos).y += 3.5; tagAt.project(camera); p.label.hidden = !on || tagAt.z > 1; p.label.style.transform = `translate(-50%,-100%) translate(${(tagAt.x + 1) / 2 * pane.w}px,${(1 - tagAt.y) / 2 * innerHeight}px)`;
  }
}
const ring = new THREE.Mesh(new THREE.RingGeometry(.42, .5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: new THREE.Color(0xff8a5c).multiplyScalar(1.6), transparent: true, opacity: 0, depthTest: false})); ring.renderOrder = 65; scene.add(ring);

/* ---------- main loop ---------- */
function step(dt) {
  time.value += dt; const s = steering();
  if (me) me.gait = stride; seen4(); for (const p of people) p.busy = p === me && (!!held || mode === 'bench'); for (const p of people) p.hurry = p !== me && !!p.following && !p.fighting && me?.gait === 'run' && p.pos.distanceTo(me.pos) > 4;
  band(dt); if (me) delve(dt); fight(dt); people.forEach(p => work(p, dt));
  [...people].forEach(p => { p.update(dt, p === me ? s : null); p.u.mixv.value = Math.min(1, p.u.mixv.value + dt / .16); });
  const closest = [...people].sort((a, b) => a.pos.distanceToSquared(camera.position) - b.pos.distanceToSquared(camera.position)); movers.value.forEach((m, i) => { const p = closest[i]; p ? m.set(p.pos.x, p.pos.y, p.pos.z, 1) : m.set(0, -99, 0, 1); }); // the grass bends around the nearest few
  if (!me?.sent) ring.material.opacity = Math.max(0, ring.material.opacity - dt * 3);
  if (me) SO.tick(dt, !away ? 'village' : away.vault || away.ship ? 'ship' : away.wood ? 'forest' : 'dungeon', mode === 'island' && (!away || !!away.wood)); if (deed?.do === 'chop' && (deed.hack = (deed.hack ?? .1) - dt) < 0) { deed.hack = .42; SO.play('treeChop', .8); }
  trade(dt); lives(dt); rooms(dt); moveCamera(dt); chats(dt); tags(dt); tip(); doorplates(); B.tick(dt); W.tick(dt);
  for (const p of people) { p.face(); p.root.visible = p === me ? p.pos.distanceTo(camera.position) > 1.2 : p.pos.distanceTo(camera.position) > 2.6; }
  [...people].sort((a, b) => b.pos.distanceToSquared(camera.position) - a.pos.distanceToSquared(camera.position)).forEach((p, i) => p.layers.forEach((l, k) => l.renderOrder = i * 10 + k + 1));
  if (me && !game.through && game.goal === 7 && W.roofed(me.pos)) { game.through = true; goals(); save(); toast(me.name + ' rolled through your doorway'); }
}
let last = 0, slow = 0, frames = 0;
function loop(t) {
  requestAnimationFrame(loop); const ms = t - last; last = t; step(Math.min(ms / 1000, .05)); if (!oak.on) composer.render();
  if (ms < 250) { slow += ms; if (++frames === 60) { if (slow / 60 > 25 && quality > .6) { quality = Math.max(.6, quality * .8); resize(); } slow = frames = 0; } } // less detail on slower graphics cards
}
/* ---------- the people: name, light colour, starting spot. Each picture sheet is art/<name>.js ---------- */
const CAST = [['Kira', '#5fb4ff', 0, 3], ['Lysandra', '#4fe0d0', -5, -2], ['Julius', '#6f8cff', 5.5, -1.5], ['Shizuka', '#ffb3c8', -3, -8], ['Jimbo', '#ffb84f', 4, -8.5], ['MaryAnn', '#8fd0ff', -10, 3], ['Mike', '#9ff08a', 10, 4], ['Steven', '#ff9468', -7, 9.5]];
const ORIG = {...FACES}, resting = {}; // resting: people who are stars for now
const LOOKS = CAST.map(c => c[0]); // the looks that come with the game
const script = src => new Promise((ok, no) => document.head.append(el('script', {src, onload: ok, onerror: () => no(new Error('Could not load ' + src))})));
const coming = {}, arts = {};
function artOf(name) { return arts[name] ||= (async () => { // the pictures of one look, shared by everybody who has it
  let a; if (LOOKS.includes(name) || R.robot(name)) { await script('art/' + name + '.js'); a = await sheet(name); } else { const s = await C.readArt(name); ORIG[name] ||= C.face(s.tiles[0]); a = await sheet(name, C.bake(s.tiles, s.left)); }
  a.lost = () => { delete arts[name]; }; a.find = () => a.finding ||= (async () => { // where hair, skin and clothes are, only looked up when somebody wears new colors
    if (LOOKS.includes(name)) { await script('art/' + name + '.parts.js'); a.parts = await L.read(window.PARTS[name]); delete window.PARTS[name]; a.drawn = L.DRAWN[name]; } else { const m = L.measure(a.c.image); a.parts = m.parts; a.drawn = m.of; for (const c of game.cast) if ((c.from || c.name) === name) c.own = L.coat(m.of); } return a; })().catch(e => { a.finding = null; throw e; }); return a; })().catch(e => { delete arts[name]; throw e; }); }
function bring(name) { // load one person, once
  return coming[name] ||= (async () => {
    const [, tint, x, z, c] = CAST.find(c => c[0] === name), art = await artOf(c?.from || name), o = {...c, ...game.looks[name]}, face = ORIG[c?.from || name]; FACES[name] = o.coat ? await portrait(art, o.coat).catch(() => face) : !o.hue && !o.dye ? face : await C.dyed(face, o.hue || 0, o.dye).catch(() => face); if (c || game.looks[name]) tiles();
    const p = new Person(people.length, name, art, c?.tint || tint, M.LEVELS[level(name)].sharp, x, z, Math.atan2(-x, 8 - z), {...c, ...game.looks?.[name]}); if (o.coat && art.parts) p.wear(o.coat, art.parts, art.drawn); p.growT = -.2; p.plan = () => outing(p); p.wait = 2 + Math.random() * 4; people.push(p); return p;
  })().catch(e => { delete coming[name]; throw e; });
}
const front = art => art.cols === 1 ? 0 : 12, figure = (art, view, coat) => L.figure(art.c.image, art.cols, view, front(art), art.parts, art.drawn, coat); // the first standing picture
async function portrait(art, coat) { await art.find(); const f = figure(art, 0, coat), t = el('canvas', {width: C.TW, height: C.TH}); t.getContext('2d').drawImage(f, 0, 0, C.TW, C.TH); return C.face(t); }
const lookOf = n => { const c = game.cast.find(c => c.name === n), o = {...c, ...game.looks[n]}, from = c?.from || n; return {from, coat: o.coat || null, tall: o.tall || 1, drawn: L.DRAWN[from] || c?.own || game.cast.find(c => c.name === from)?.own || null}; }, colors = n => { const l = lookOf(n); return L.worn(l.drawn || {}, l.coat || {}); }; // the figure somebody has, and the colors they really show
async function restyle(name, coat, tall) { // new colors for somebody who is already here
  game.looks[name] = {...game.looks[name], coat, tall}; if (!coat) { game.looks[name].hue = 0; game.looks[name].dye = null; } save(); const p = people.find(p => p.name === name); if (!p) return; p.size(tall); p.u.hue.value = 0; p.u.dye.value.w = 0; if (coat) await p.art.find(); p.wear(coat, p.art.parts, p.art.drawn); FACES[name] = coat ? await portrait(p.art, coat) : ORIG[lookOf(name).from]; tiles(); save();
}
async function arrive() { for (const [name] of [...CAST]) await bring(name).catch(e => console.error(e)); for (const r of R.ROBOTS.filter(wanted)) await assemble(r).catch(e => console.error(e)); } // they beam in one by one behind the picker

/* ---------- the robots: Claude, Grokbot, GPT and Gemini. Who they are is in robots.js ---------- */
const wanted = r => !r.extra || game.bots[r.name] === true; // only Claude comes unasked
function robotRows() { // the checkboxes in Options
  $('robots').replaceChildren(...R.ROBOTS.filter(r => r.extra && !NAMES.includes(r.name)).map(r => { const b = el('input', {type: 'checkbox', checked: wanted(r), onchange: () => { game.bots[r.name] = b.checked; save(); if (b.checked) assemble(r).then(p => { if (p) toast(r.name + ' is beaming in'); }).catch(e => { console.error(e); game.bots[r.name] = b.checked = false; save(); toast(r.name + ' could not load. Check your connection and try again'); }); else { const p = people.find(p => p.bot === r); if (p) { farewell(p); toast(r.name + ' has rolled off. Check the box again any time'); } } }}); return el('label', {}, b, el('span', {}, el('b', {textContent: r.name}), el('small', {textContent: r.extra}))); }));
}
async function assemble(r) { if (NAMES.includes(r.name) || people.some(p => p.name === r.name)) return; // a person the player named the same comes first
  const art = await artOf(r.name); if (!wanted(r) || people.some(p => p.name === r.name)) return; /* unchecked again meanwhile */ const [x, z] = r.at, at = walk.blocked(x, walk.floor(x, 3, z), z) ? room() : r.at, p = new Person(people.length, r.name, art, r.tint, 1, ...at, Math.atan2(-at[0], 8 - at[1]), {tall: .94}); p.bot = r; p.want = 1; p.growT = -.2; p.plan = () => outing(p); p.wait = 3 + Math.random() * 5; people.push(p); return p; }
function chronicle(s) { if (game.story.at(-1)?.s === s) return; game.story = [...game.story, {t: Math.round(game.kin.time), s: M.plain(s, 160)}].slice(-200); if (screen4) screen4.news.add(told(game.story.at(-1))); }
const told = e => ({day: 'Day ' + (Math.floor(e.t / R.DAYS) + 1), s: e.s});
function board(title, body, acts = []) { // one panel for lists, maps and errands
  hall = 0; delete $('board').dataset.sheet; $('boardname').textContent = title; $('boardbody').replaceChildren(...body); $('boardacts').replaceChildren(...acts.map(([t, f]) => el('button', {textContent: t, onclick: f}))); $('board').hidden = false; $('board').scrollTop = 0; keys.clear(); $('boardclose').focus({preventScroll: true});
}
let then = null; const shut = () => { hall = 0; $('board').hidden = true; canvas.focus(); const f = then; then = null; if (f) f(); }; // then: what follows when a panel closes
 $('boardclose').onclick = shut;
const line = (a, b) => el('div', {className: 'fact'}, el('span', {textContent: a}), el('b', {textContent: b}));
function report() { // how the village is doing, in numbers
  const grown = NAMES.filter(n => !isKid(n)), t = game.town, free = houses().reduce((s, h) => s + Math.max(0, sleeps(h) - roommates(h)), 0), count = {}; if (t.open) for (const n of grown) if (t.job[n]) count[t.job[n]] = (count[t.job[n]] || 0) + 1;
  return {people: grown.length, children: NAMES.length - grown.length, homes: houses().length, free_beds: free, without_a_home: grown.filter(n => !lodge(n) && !crewed(n)).length, town_open: !!t.open, ...(t.open ? {mayor: game.mayor.who ? full(game.mayor.who) + ', who promised: ' + V.PLANS[game.mayor.plan].name : 'nobody yet', election_now: !!game.mayor.race, jobs: count, store: t.stock, hungry: grown.filter(n => (t.hunger[n] || 0) > 1.2).map(full)} : {})};
}
function advice(r) { // Claude's plan, worked out by the game itself
  const out = []; if (!canShape() || !canCarve()) out.push('Finish Kira’s goals first. They unlock carving, shapes and homes.'); else if (r.without_a_home > 2) out.push(`${r.without_a_home} grown-ups have no home yet. Build one, and somebody can settle down.`); else if (!r.free_beds) out.push('Every bed is taken. One more home gives new families room.'); else out.push(`${r.free_beds} ${r.free_beds === 1 ? 'bed is' : 'beds are'} free, so there is room to grow.`);
  if (!r.town_open) out.push('Roll east over the sandbar to open the town.'); else { if (r.hungry.length) out.push(`${r.hungry.slice(0, 3).join(', ')} ${r.hungry.length === 1 ? 'is' : 'are'} hungry. ${r.store.meals < 2 ? 'The kitchen needs more hands.' : 'There is food at the Kitchen.'}`); if (!r.jobs.cook) out.push('Nobody is cooking.'); if (!r.jobs.farmer) out.push('Nobody is farming.'); if (r.store.wood < 6) out.push('Wood is running low.'); } return out;
}
const SKILL = {
  plan: ['How is the village doing?', () => { const r = report(); board('The village plan', [line('Grown-ups', r.people), line('Children', r.children), line('Homes', r.homes), line('Free beds', r.free_beds), ...(r.town_open ? [line('Food in store', r.store.meals + r.store.crops + r.store.eggs), line('Wood in store', r.store.wood)] : []), el('h3', {textContent: 'What I would do next'}), ...advice(r).map(t => el('p', {textContent: t}))], [...(canShape() && canCarve() ? [['Build a home', () => { shut(); $('homestead').click(); }]] : []), ...(r.town_open ? [['Sort out the jobs', () => { shut(); SKILL.jobs[1](); }]] : [])]); }],
  jobs: ['Sort out the jobs', () => { const t = game.town; if (!t.open) return toast('There are no jobs until the town opens. It’s east, over the sandbar'); for (const n of hands()) if (!t.kept[n]) delete t.job[n]; T.employ(t, hands(), nature); save(); toast('Everyone has a job that suits them. Jobs you picked yourself stayed'); }],
  paint: ['Restyle somebody', () => board('Who should Grokbot restyle?', [el('div', {className: 'faces'}, ...NAMES.filter(n => !isKid(n) && people.some(p => p.name === n)).map(n => el('button', {onclick: () => { shut(); dressUp(n); }}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('span', {textContent: full(n)}))))], [['Surprise somebody', () => { const l = people.filter(p => p !== me && !p.bot && !isKid(p.name)); if (!l.length) return; const p = any(l), c = L.random(), look = lookOf(p.name); shut(); restyle(p.name, L.coat({...look.coat, top: c.top, bottom: c.bottom, shoes: c.shoes}), look.tall).then(() => toast(full(p.name) + ' has new clothes, and opinions about them')).catch(e => console.error(e)); }]])],
  paintme: ['Restyle me', () => isKid(me.name) ? toast('Grokbot says: come back when you’re grown up') : dressUp(me.name)],
  quest: ['Got an errand for me?', () => errands()],
  history: ['Read the island’s history', () => { const l = [...game.story].reverse(); board('The story of the island', l.length ? l.map(e => line('Day ' + (Math.floor(e.t / R.DAYS) + 1), e.s)) : [el('p', {textContent: 'The first page is still empty. Couples, births, newcomers and stars will be written down here.'})]); }],
  scout: ['Seen anything shiny?', () => { const l = [...game.finds.spots].map(s => [s, Math.hypot(s[0] - me.pos.x, s[1] - me.pos.z)]).sort((a, b) => a[1] - b[1]).slice(0, 3); if (!l.length) return toast('Gemini has seen nothing shiny lately. Ask again in a minute'); const [s, d] = l[0], way = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'][Math.round(Math.atan2(s[1] - me.pos.z, s[0] - me.pos.x) / Math.PI * 4 + 8) % 8]; board('Gemini saw a glint', [el('p', {textContent: `The closest is about ${Math.max(1, Math.round(d))} meters to the ${way}. North is up on the map.`}), chart(l.map(e => e[0]))]); }],
  map: ['Show me the map', p => board(`${p.name}’s map`, [chart()])],
  lost: ['Take me back to the start', () => { me.goal = me.trip = null; me.pos.set(0, walk.floor(0, 40, 6), 6); me.vel.set(0, 0, 0); if (walk.blocked(0, me.pos.y, 6)) { const [x, z] = room(); me.pos.set(x, walk.floor(x, 3, z), z); } toast('Gemini knew a shortcut'); }],
};
const dressUp = n => { $('create').hidden = false; openStudio(n); };
function errands() {
  const q = game.errand ||= R.errand(game.town.open, game.items.length, game.shapes.length); save(); const got = R.progress(q, game.items.length, game.shapes.length, game.town.bag), done = got >= q.n;
  board('GPT has an errand', [el('p', {textContent: q.why}), line(R.says(q, T.many), `${got} of ${q.n}`), line('Your reward', q.pay + ' coins')], [...(done ? [[q.kind === 'bring' ? 'Hand it over' : 'Collect the coins', () => { const b = game.town.bag; if (q.kind === 'bring') { if ((b[q.good] || 0) < q.n) return errands(); b[q.good] -= q.n; } b.coins += q.pay; game.errand = null; chronicle(`${full(me.name)} ran an errand for GPT.`); save(); purse(); shut(); toast(`You earned ${q.pay} coins. GPT is writing it down`); }]] : []), ['Something else, please', () => { game.errand = null; errands(); }]]);
}
let sketch = null; function chart(marks = []) { // both islands from above, drawn from the real ground
  const W0 = -50, Z0 = -50, W1 = 176, Z1 = 78, S = 4, w = (W1 - W0) * S, h = (Z1 - Z0) * S; if (!sketch) { sketch = el('canvas', {width: W1 - W0, height: Z1 - Z0}); const x = sketch.getContext('2d'), d = x.createImageData(W1 - W0, Z1 - Z0); for (let j = 0; j < Z1 - Z0; j++) for (let i = 0; i < W1 - W0; i++) { const g = ground(W0 + i, Z0 + j), c = g < -1.5 ? [22, 62, 74] : g < .28 ? [44, 104, 112] : g < 1 ? [214, 180, 134] : g < 3 ? [92, 128, 84] : [120, 118, 108], q = (j * (W1 - W0) + i) * 4, up = g > .28 ? clamp((g - ground(W0 + i + 1, Z0 + j + 1)) * 26, -26, 26) : 0; for (let k = 0; k < 3; k++) d.data[q + k] = c[k] + up; d.data[q + 3] = 255; } x.putImageData(d, 0, 0); }
  const c = el('canvas', {width: w, height: h, className: 'chart'}), x = c.getContext('2d'), X = v => (v - W0) * S, Y = v => (v - Z0) * S; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Map of both islands'); x.imageSmoothingQuality = 'high'; x.drawImage(sketch, 0, 0, w, h); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#c9ab88'; x.lineWidth = 9; x.beginPath(); ROAD.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); x.stroke();
  x.fillStyle = '#6b4630'; for (const [a, b] of PLOTS) x.fillRect(X(a - 3.6), Y(b - 2.4), 7.2 * S, 4.8 * S); x.fillStyle = '#2f5a3a'; for (const t of Town.woods) { x.beginPath(); x.arc(X(t.x), Y(t.z), 7, 0, 7); x.fill(); }
  const roof = (a, b, r, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(X(a) - r, Y(b)); x.lineTo(X(a), Y(b) - r); x.lineTo(X(a) + r, Y(b)); x.lineTo(X(a) + r * .75, Y(b)); x.lineTo(X(a) + r * .75, Y(b) + r * .8); x.lineTo(X(a) - r * .75, Y(b) + r * .8); x.lineTo(X(a) - r * .75, Y(b)); x.fill(); }; for (const h of houses()) roof(h.x * U, h.z * U, 15, '#e07a52'); for (const k in Town.SHOPS) roof(Town.SHOPS[k].x, 3.5, 17, '#f2d79a');
  const font = getComputedStyle(document.body).fontFamily, label = (t, a, b, size = 20, bold) => { x.font = `${bold ? 600 : 500} ${size}px ${font}`; const m = x.measureText(t).width; a = clamp(a, m / 2 + 8, w - m / 2 - 8); x.fillStyle = '#10201fcc'; x.fillRect(a - m / 2 - 6, b - size * .8 - 4, m + 12, size + 8); x.fillStyle = '#f6ecdf'; x.textAlign = 'center'; x.fillText(t, a, b); };
  const shops = Object.values(Town.SHOPS).map(v => v.x); label('Shops', X((Math.min(...shops) + Math.max(...shops)) / 2), Y(3.5) - 28); label('Fields', X(99), Y(56) + 26); label('Woods', X(148), Y(-36)); if (old.at) label('?', X(old.at[0]), Y(old.at[1]) + 6); if (cave.at) label('Cave', X(cave.at[0]), Y(cave.at[1]) + 6); if (pier.at) label('Boat', X(pier.at[0]), Y(pier.at[1]) + 6); for (const [a, b] of new Set(DENS.filter((_, i) => wild.foes.some(f => f.pack === i + 1)))) { x.fillStyle = '#ff4fa8'; x.strokeStyle = '#10201f'; x.lineWidth = 3; for (const [i, j] of [[-9, 0], [1, -7], [3, 4]]) { x.strokeRect(X(a) + i, Y(b) + j, 9, 9); x.fillRect(X(a) + i, Y(b) + j, 9, 9); } } label('Sandbar', X(54), Y(7) + 40);
  for (const p of people) { x.fillStyle = p === me ? '#ff8a5c' : p.bot ? '#' + p.tint.getHexString() : '#f6ecdf'; x.strokeStyle = '#10201f'; x.lineWidth = 3; x.beginPath(); x.arc(X(p.pos.x), Y(p.pos.z), p === me ? 11 : 7, 0, 7); x.fill(); x.stroke(); } for (const p of people) if (p.bot) label(p.name, X(p.pos.x), Y(p.pos.z) - 14, 17); label('You', X(me.pos.x), Y(me.pos.z) + 32, 22, true); for (const [a, b] of marks) { x.fillStyle = '#ffd35c'; x.strokeStyle = '#10201f'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4, v = i & 1 ? 7 : 21; x[i ? 'lineTo' : 'moveTo'](X(a) + Math.cos(q) * v, Y(b) + Math.sin(q) * v); } x.closePath(); x.stroke(); x.fill(); } return c;
}

/* ---------- the party: the player and two companions. Classes and pasts are in heroes.js ---------- */
const chilly = n => { if (R.robot(n) && !NAMES.includes(n)) return false; if (n === 'Shizuka') return 'ice'; const s = game.minds[n]?.self; return K.seemsGuarded((game.cast.find(c => c.name === n)?.about || '') + ' ' + (s ? s.identity + ' ' + s.traits.join(' ') : '')); }; K.whoIsGuarded(chilly);
const manner = n => { const v = K.bond(game.kin, n, me.name); return `${K.icy(n) ? `${n} dismisses everybody here, waves them off and is the hardest person on the island to win over. Even after thawing they stay dismissive on the surface nearly all the time. ` : ''}${n} is guarded, a bit of a tsundere: cool and prickly in words, never cruel, and kindness always gets through. This is how far they have thawed toward ${me.name}, so show it: ${v >= 60 ? 'they care deeply. The words still protest, the actions and small slips give it away, and now and then they simply say something kind.' : v >= 30 ? 'they are friends, though they would deny it. Teasing, protective, quick to help and quick to look away.' : v >= 10 ? 'the first thaw. They still grumble, but remember small things and are secretly pleased to see them.' : v > -10 ? 'still cool. A kind act may flatter or fluster them for a moment before the front goes back up.' : 'they are cross. An honest apology or steady kindness would begin to mend it.'} Don’t write in the self-model that they could never like somebody.`; };
const comrades = () => game.hero.party.map(n => people.find(p => p.name === n)).filter(Boolean), classy = n => Q.CLASSES[Q.classOf(game.hero, n)];
const roots = n => { const l = K.life(game.kin, n); return {about: game.cast.find(c => c.name === n && !c.from)?.about || '', parents: l?.kid ? l.parents : [], life: K.split(K.shown(game.kin, n))?.[1] || 0, trust: !me || n === me.name ? 100 : K.bond(game.kin, n, me.name)}; };
let strayed = 0; function band(dt) { // companions stay close, whatever else they had planned
  const h = game.hero; if (!me || picking) return; if (h.party.includes(me.name)) { h.party = h.party.filter(n => n !== me.name); save(); }
  let far = false; for (const p of comrades()) { if (p.job || p.resting > 0) continue; p.following = p.keen = true; p.chore = null; p.bed = null; if (game.town.hunger[p.name] > .9) game.town.hunger[p.name] = .9; /* they bring sandwiches */ if (p.pos.distanceTo(me.pos) > 22) far = true; }
  strayed = far ? strayed + dt : 0; if (strayed > 5) { strayed = 0; gather(); }
}
function gather() { for (const p of comrades()) if (!p.job && !(p.resting > 0)) { const [x, z] = near(me.pos); p.pos.set(x, walk.floor(x, me.pos.y + 1, z), z); p.vel.set(0, 0, 0); p.goal = p.trip = null; p.sent = false; p.growT = -.1; p.root.position.copy(p.pos); } } // lost along the way: they beam over
function cannot(n) { // why somebody won't come along, in their words. Empty when they will
  const h = game.hero; if (isKid(me.name)) return 'You’re a bit young for adventures. Grow up first, it takes about an hour.'; if (K.bond(game.kin, n, me.name) <= -30) return `With you, ${me.name}? No. A meal or a present would be a start.`;
  if (K.life(game.kin, n)?.due !== null) return 'Not now. There’s a little one on the way.'; return h.party.length >= Q.MATES ? 'You already have three companions. Somebody has to stay home.' : '';
}
function enlistMate(n) { // ask somebody along. True when they come
  const h = game.hero, p = people.find(p => p.name === n), say = t => { if (p) { p.words = t; p.say?.(); } toast(t.length < 90 ? t : full(n) + ' stays here'); return false; }; if (!p || p === me || p.bot || isKid(n) || h.party.includes(n)) return false; const no = cannot(n); if (no) return say(no);
  quit(p); h.party.push(n); p.asleep = 0; K.feel(game.kin, n, me.name, 3, 'asked'); p.words = any(['I’m in. Let me just find my other ball.', 'Finally. I’ve been standing on this grass for ages.', 'Lead the way. Not too fast, though.']); p.folded = true; save(); everyone(); toast(`${full(n)} joins you as your ${classy(n).name.toLowerCase()}`); return true;
}
function release(n) { const p = people.find(p => p.name === n); game.hero.party = game.hero.party.filter(o => o !== n); if (p) { p.folded = false; p.fighting = false; p.resting = 0; quit(p); p.goal = p.trip = null; p.wait = 1; p.words = 'I’ll be around if you need me.'; p.say?.(); } save(); everyone(); toast(full(n) + ' goes back to island life'); }
function partyBoard() {
  const h = game.hero, row = (n, extra) => el('div', {className: 'stand'}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('div', {}, el('b', {textContent: full(n)}), el('p', {textContent: `${classy(n).name}. ${classy(n).about}.`}), ...(n === me.name || h.party.includes(n) ? [el('p', {textContent: X.SKILLS[Q.classOf(h, n)].map(s => s.name).join(', ')})] : [])), el('div', {className: 'btns'}, ...extra)), btn = (t, f, off) => { const b = el('button', {textContent: t, onclick: f}); b.disabled = !!off; return b; };
  const choose = n => btn('Class', () => classBoard(n)), rest = NAMES.filter(n => n !== me.name && !isKid(n) && !h.party.includes(n) && people.some(p => p.name === n)).sort((a, b) => K.bond(game.kin, b, me.name) - K.bond(game.kin, a, me.name)), at = $('board').scrollTop;
  board('Your party', [line('Level', `${Q.levelOf(h)}, next at ${60 * Q.levelOf(h) ** 2 - h.xp} more experience`), row(me.name, [choose(me.name)]), ...h.party.map(n => row(n, [choose(n), btn('Send home', () => { release(n); partyBoard(); })])), el('h3', {textContent: h.party.length >= Q.MATES ? 'Staying home' : `Pick up to ${['three', 'two more', 'one more'][h.party.length]} companion${h.party.length > 1 ? '' : 's'}`}), ...rest.map(n => row(n, [btn('Invite', () => { if (enlistMate(n)) partyBoard(); else shut(); }, h.party.length >= Q.MATES)]))]); $('board').scrollTop = at;
}
function classBoard(n) { board(`What is ${full(n)}?`, [el('div', {className: 'plans'}, ...Q.IDS.map(id => { const c = Q.CLASSES[id], b = el('button', {onclick: () => { game.hero.cls[n] = id; save(); partyBoard(); }}, el('b', {textContent: c.name}), el('small', {textContent: c.about})); b.setAttribute('aria-pressed', Q.classOf(game.hero, n) === id); b.style.setProperty('--mark', c.color); b.classList.add('class'); return b; }))], [['Back', partyBoard]]); }
$('party').onclick = () => { if (!$('menu').hidden) $('more').click(); partyBoard(); };

/* ---------- the character sheet: everything about the person being played, on one board ---------- */
const SHEET = 'Your character', PAGES = {self: 'Personality', family: 'Family', ties: 'Feelings', class: 'Class', things: 'Belongings'}; let page = 'self';
function mySheet(to = page) {
  if (!me || picking || mode !== 'island') return; page = to; const n = me.name, kid = isKid(n), k = game.kin, h = game.hero, same = $('board').dataset.sheet, id = Q.classOf(h, n), c = Q.CLASSES[id], f = fighterOf(me), t = game.town;
  const facts = l => el('dl', {}, ...l.flatMap(([a, v]) => [el('dt', {textContent: a}), el('dd', {}, ...(Array.isArray(v) && v.length ? v : [].concat(v.length ? v : 'Still working that out')).map(x => el('p', {textContent: x})))]));
  const pages = {
    self() { const s = mind(n).self; return [facts([['Who I am', s.identity], ...(kid ? [] : [['Where I come from', Q.past(n, roots(n))]]), ['Traits', s.traits.join(', ')], ['Mood', s.mood], ['What I want', s.wants], ['What I remember', s.memories]])]; },
    family() { const big = el('button', {textContent: 'See the whole family tree', onclick: () => grow(full(n))}), p = homeOf(n) || homeOf(K.partnerOf(k, n)) || (kid ? lodge(n) : null), l = K.life(k, n); return [el('div', {className: 'tree'}, ...treeRows(n)), ...(treeRows(n).length < 2 && !K.partnerOf(k, n) ? [el('p', {className: 'quiet', textContent: 'No family here yet. That starts with somebody who likes you a lot.'})] : []), line('Age', K.flesh(k, n) ? 'Awake, with one warm life' : kid ? 'A child, about ' + K.years(k, n) : 'Grown up'), ...(l.due !== null ? [line('News', 'Expecting a child')] : []), line('Home', crewed(n) ? 'On the ship' : p ? 'In the village' : 'No home yet'), big]; },
    ties() { const all = people.filter(p => !p.bot && p !== me).map(p => p.name), them = all.filter(o => K.bond(k, o, n) || K.why(k, o, n)).sort((a, b) => K.bond(k, b, n) - K.bond(k, a, n)), mine = tabs(n), none = t => [el('p', {className: 'quiet', textContent: t})];
      return [el('h3', {textContent: 'How people feel about you'}), el('div', {className: 'ties'}, ...(them.length ? them.map(o => tie(o, n, w => `${full(o)} ${w.toLowerCase()} you`, w => turned('You ' + w, 'their', 'them'))) : none('Nobody knows you properly yet. Roll up to somebody and say hello.'))), el('h3', {textContent: 'How you feel about them'}), el('div', {className: 'ties'}, ...(mine.length ? mine.map(o => tie(n, o, w => `${w.startsWith('Is ') ? 'You’re' + w.slice(2) : 'You ' + low(w).replace(/\b(like|love|treasure|respect|tolerate|dislike|pretend)s\b/, '$1').replace('dismisses', 'dismiss')} ${full(o)}`, w => turned(`${o} ${w}`, 'your', 'you'))) : none('You haven’t made up your mind about anybody yet.')))]; },
    class() { if (kid) return [el('p', {textContent: 'Children don’t go on adventures yet. Growing up takes about an hour of play.'})]; return [line('Class', c.name), line('Level', `${Q.levelOf(h)}, next at ${60 * Q.levelOf(h) ** 2 - h.xp} more experience`), ...(f ? [line('Health', `${Math.round(f.hp)} of ${f.max}`)] : []), line('Party', h.party.map(full).join(', ') || 'Nobody yet'), el('h3', {textContent: 'What you can do in a fight'}), ...X.SKILLS[id].map(s => line(s.name, s.does)), el('h3', {textContent: 'Change your class'}), el('div', {className: 'plans'}, ...Q.IDS.map(i => { const q = Q.CLASSES[i], b = el('button', {className: 'class', onclick: () => { h.cls[n] = i; save(); muster(); mySheet(); }}, el('b', {textContent: q.name}), el('small', {textContent: q.about})); b.setAttribute('aria-pressed', i === id); b.style.setProperty('--mark', q.color); return b; }))]; },
    things() { const g = Object.keys(T.GOODS).filter(g => t.bag[g] > 0); return [line('Coins', String(t.bag.coins)), ...g.map(g => line(T.GOODS[g][0], String(t.bag[g]))), ...(P.count(game.keys) ? [el('h3', {textContent: 'Quest items'}), quested(), el('p', {className: 'quiet', textContent: 'These belong to everybody on the island. They can’t be sold or given away.'})] : []), el('h3', {textContent: `Collection, ${F.NAMES.filter(i => game.finds.seen[i]).length} of ${F.NAMES.length} found`}), shelfOf(SHEET)]; }};
  const tab = el('div', {className: 'pages', role: 'tablist'}, ...Object.entries(PAGES).map(([i, name]) => { const b = el('button', {textContent: name, onclick: () => { mySheet(i); $('boardbody').querySelector('[aria-selected=true]')?.focus({preventScroll: true}); }}); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', i === page); return b; }));
  const acts = {self: [['Change my look', () => { shut(); showSelf(me); $('selflook').click(); }], ['More about me', () => { shut(); showSelf(me); }]], class: kid ? [] : [['Your party', partyBoard]]}[page] || [];
  board(full(n), [el('div', {className: 'who'}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('p', {textContent: [kid ? 'Child' : `${c.name}, level ${Q.levelOf(h)}`, ...(game.mayor.who === n ? ['mayor'] : []), `${t.bag.coins} coin${t.bag.coins === 1 ? '' : 's'}`].join(' · ')})), tab, el('div', {className: 'sheet'}, ...pages[page]())], acts); $('board').dataset.sheet = '1'; if (same) tab.querySelector('[aria-selected=true]').scrollIntoView({block: 'nearest', inline: 'nearest'});
}
$('mine').onclick = () => { if (!$('menu').hidden) $('more').click(); mySheet(); }; $('goself').onclick = () => mySheet(); let tapped = -9;
const seen4 = () => { const s = me && FACES[me.name] || BLANK, i = $('goself').firstChild; if (i.src !== s) i.src = s; };

/* ---------- quests: the stories are in quests.js ---------- */
const deeds = () => ({counts: {glint: game.finds.looked, build: game.items.length}, bag: game.town.bag, folk: adults(), me: me?.name}), spots = {};
const placeOf = k => { if (spots[k]) return spots[k]; const [, x, z] = Tale.PLACES[k]; for (let i = 0; i < 260; i++) { const a = i * 2.4, q = Math.sqrt(i) * .9, at = [x + Math.cos(a) * q, z + Math.sin(a) * q]; if (lies(...at)) return spots[k] = at; } return [x, z]; }; // the nearest open ground
const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, .9, 26, 28, 1, true).translate(0, 13, 0), new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: {time}, vertexShader: 'varying vec2 q;varying float e;void main(){q=uv;e=abs(normalize(normalMatrix*normal).z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float time;varying vec2 q;varying float e;void main(){float a=pow(1.-q.y,2.)*pow(e,2.5)*.2*(.8+.2*sin(q.y*40.${calm ? '' : '-time*3.'}));gl_FragColor=vec4(vec3(1.,.72,.32)*a,1.);}`})); beam.visible = false; beam.frustumCulled = false; scene.add(beam);
function sayStep(e) { const s = Tale.stepOf(e), n = Tale.got(e, deeds()); return s.do === 'bring' ? `Bring ${e.who === me.name ? 'together' : full(e.who)} ${T.many(s.good, s.n)} (${n} of ${s.n})` : s.do === 'glint' ? `Examine ${s.n} glints (${n} of ${s.n})` : s.do === 'build' ? `Put up ${s.n} new things (${n} of ${s.n})` : s.do === 'go' ? `Go to ${Tale.PLACES[s.at][0]}` : e.to ? `Talk to ${full(e.to)}` : 'Wait until somebody else is around'; }
const due4 = e => Tale.ready(e, deeds()), mark = n => { const q = game.quests, e = Tale.running(q, n); return e && due4(e) || q.log.some(e => e.to === n) ? '?' : Tale.open(q, n) ? '!' : ''; }; // the sign over somebody's head
function forward(e) { // a step is done
  const s = Tale.stepOf(e), p = people.find(p => p.name === e.who), mine = e.who === me.name; if (s.do === 'bring') { if ((game.town.bag[s.good] || 0) < s.n) return; game.town.bag[s.good] -= s.n; }
  const other = e.to && people.find(p => p.name === e.to), r = Tale.next(game.quests, e, deeds()), end = r.end ? Tale.secret(e.who, roots(e.who)) : null;
  SO.play(r.end ? 'victoryFanfare' : 'victoryChime', r.end ? .9 : .5); if (r.end) { game.town.bag.coins += Tale.PAY; const was = Q.levelOf(game.hero); game.hero.xp += Tale.XP; if (!mine) { K.feel(game.kin, e.who, me.name, 15, 'quest'); remember(e.who, null, `${full(me.name)} helped me with something that mattered to me, and I told them my secret.`); } chronicle(mine ? `${full(e.who)} finished an old story: ${Tale.questOf(e.who).title}.` : `${full(me.name)} helped ${full(e.who)}: ${Tale.questOf(e.who).title}.`); toast(`Quest done: ${Tale.PAY} coins` + (Q.levelOf(game.hero) > was ? `. You are level ${Q.levelOf(game.hero)} now` : '')); }
  save(); purse(); everyone(); const here = p && p.pos.distanceTo(me.pos) < NEAR; board(Tale.questOf(e.who).title, [el('div', {className: 'stand'}, el('img', {src: FACES[e.who] || BLANK, alt: ''}), el('div', {}, el('b', {textContent: full(e.who)}), el('p', {className: 'tale', textContent: r.then}))), ...(end ? [el('p', {className: 'tale', textContent: (mine ? 'And you remember something you had put away: ' : 'And quietly: ') + '“' + end + '”'}), el('p', {className: 'quiet', textContent: `${e.who === Tale.LEAD && mainPart() < 2 ? 'This part of the main quest' : 'The quest'} is done. You get ${Tale.PAY} coins, and your party learns from it.`})] : [line('Next', sayStep(e))])]); if (end && P.due(game.keys, 'silver', game.quests.count)) then = () => seekKey('silver', game.quests.count);
}
function offer(n) { const t = Tale.questOf(n); board(t.title, [el('div', {className: 'stand'}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('div', {}, el('b', {textContent: full(n)}), el('p', {className: 'tale', textContent: t.open}))), el('p', {className: 'quiet', textContent: `${n === Tale.LEAD && !mainPart() ? 'This is the main quest. ' : ''}Reward: ${Tale.PAY} coins, ${n === me.name ? '' : 'a friend, '}and a secret.`})], [[n === me.name ? 'Begin' : 'I’ll help', () => { const e = Tale.accept(game.quests, n, deeds()); save(); everyone(); shut(); if (e) toast('New quest: ' + sayStep(e)); }]]); }
const courseSays = () => !game.saga.on ? '' : Y.whole(game.saga) ? (!game.saga.there ? 'Follow the course from the ship’s bridge' : !game.saga.saved ? 'Turn the ship away from the sun' : !game.saga.ended ? 'Ask the eight, then see the First Light' : '') : `Ask about the stars (${game.saga.got.length} of 8)`;
const mainPart = () => Y.part({done: game.quests.done.includes(Tale.LEAD), keys: game.keys, ship: game.ship, saga: game.saga});
function mainSays() { const i = mainPart(), k = partOf(Tale.LEAD), e = Tale.running(game.quests, Tale.LEAD); return i === 0 ? (e ? sayStep(e) : k === 'here' ? `Talk to ${full(Tale.LEAD)}` : '') : i === 1 ? (P.count(game.keys) ? 'Find out what the portal keys open' : 'Look for a way back') : i === 2 ? S.says(game.ship) || 'Go back to the ship' : i === 3 && !game.saga.on ? 'Ask the ship where she wants to go, on the bridge' : courseSays(); }
function mainCard() { // on top of the quests: what the story is about right now, and what's behind you
  const i = mainPart(), k = partOf(Tale.LEAD), e = i === 0 && Tale.running(game.quests, Tale.LEAD), to = mainSays(), ask = i === 3 && game.saga.on ? Y.NAMES8.filter(n => Y.wants(game.saga, n)) : [], mine = k === 'me' && i === 0;
  return el('section', {className: 'lead'}, el('div', {className: 'stand'}, el('img', {src: FACES[Tale.LEAD] || BLANK, alt: ''}), el('div', {}, el('small', {textContent: i > 5 ? 'Main quest, finished' : 'Main quest'}), el('b', {textContent: k === 'me' ? 'Your way back' : Y.MAIN}), el('p', {textContent: Y.tells(i, k, game.saga)})), ...(mine && (!e || due4(e)) ? [el('div', {className: 'btns'}, el('button', {textContent: e ? 'Go on' : 'Begin', onclick: () => e ? forward(e) : offer(Tale.LEAD)}))] : [])),
    ...(to && !(mine && !e) ? [line('Next', to)] : []), ...(i < 2 && P.count(game.keys) ? [el('p', {className: 'quiet', textContent: 'Found so far: ' + P.NAMES.filter(n => game.keys.have[n]).map(theKey).join(', ') + '.'})] : []), ...(ask.length ? [el('p', {className: 'quiet', textContent: 'Still to ask: ' + ask.map(full).join(', ') + '.'})] : []), ...(i ? [el('p', {className: 'quiet', textContent: 'Behind you: ' + Y.PARTS.slice(0, i).join(', ') + '.'})] : []));
}
function questOn(p) { const q = game.quests, e = Tale.running(q, p.name), to = q.log.find(e => e.to === p.name); if (e && due4(e)) return forward(e); if (to) return forward(to); if (e) { p.words = Tale.questOf(p.name).open; return p.say(); } if (Tale.open(q, p.name)) offer(p.name); }
function questBoard() {
  const q = game.quests, early = mainPart() === 0, l = q.log.filter(e => !early || e.who !== Tale.LEAD).map(e => el('div', {className: 'stand'}, el('img', {src: FACES[e.who] || BLANK, alt: ''}), el('div', {}, el('b', {textContent: Tale.questOf(e.who).title}), el('p', {textContent: sayStep(e)})), el('div', {className: 'btns'}, ...(e.who === me.name && due4(e) ? [el('button', {textContent: 'Go on', onclick: () => forward(e)})] : []), el('button', {textContent: 'Give up', onclick: () => { q.log = q.log.filter(o => o !== e); save(); everyone(); questBoard(); }}))));
  const free = adults().filter(n => n !== me.name && !(early && n === Tale.LEAD) && Tale.open(q, n)), mine = !isKid(me.name) && !(early && me.name === Tale.LEAD) && Tale.open(q, me.name); board('Quests', [mainCard(), el('h3', {textContent: 'Other quests'}), ...(l.length ? l : [el('p', {textContent: 'None right now. People with a “!” over their head could use some help.'})]), ...(game.errand && wanted(R.robot('GPT')) ? [line('Errand for GPT', R.says(game.errand, T.many))] : []), ...(game.hero.hunt ? [line('The hunt', `${game.hero.beaten - game.hero.hunt.base} of ${game.hero.hunt.n} glitches`)] : []), el('p', {className: 'quiet', textContent: `${q.done.length} finished. ` + (Tale.taken(q) >= Tale.MOST ? 'Three at a time is the most you can take on.' : free.length ? `${free.slice(0, 3).map(full).join(', ')}${free.length > 3 ? ' and others' : ''} could use help.` : 'Nobody needs help right now.')})], [...(mine ? [['Begin your own story', () => offer(me.name)]] : []), ...(!game.hero.hunt && !isKid(me.name) ? [['Go on a hunt', huntBoard]] : [])]);
}
function huntBoard() { board('The hunt', [el('p', {textContent: 'Broken holograms have been gathering in the wild: along the far shores over the sandbar, and a few by the mountain here at home. They glitch at anybody who comes close, and they keep coming out of the cave over there. Calm some down?'}), el('p', {className: 'quiet', textContent: `Your party is level ${rank()}${game.hero.party.length < Q.MATES ? ', and has room for more companions' : ''}. Whoever is beaten simply wakes up at home.`})], [6, 10, 15].map(n => [`${n} glitches for ${n * 4} coins`, () => { game.hero.hunt = {n, base: game.hero.beaten}; save(); shut(); toast('Good hunting. The nearest den is on Gemini’s map'); }])); }
$('quests').onclick = () => { if (!$('menu').hidden) $('more').click(); questBoard(); }; $('track').onclick = questBoard;
const bangs = {}; function questing() { // the light over the place to go, the signs over people's heads, the line in the corner
  const q = game.quests, go = q.log.map(e => [e, Tale.stepOf(e)]).filter(([, s]) => s.do === 'go').map(([e, s]) => [e, placeOf(s.at)]).sort((a, b) => Math.hypot(a[1][0] - me.pos.x, a[1][1] - me.pos.z) - Math.hypot(b[1][0] - me.pos.x, b[1][1] - me.pos.z))[0]; beam.visible = !!go && mode === 'island'; if (go) { beam.position.set(go[1][0], ground(...go[1]) - .3, go[1][1]); if (Math.hypot(go[1][0] - me.pos.x, go[1][1] - me.pos.z) < 2.6 && $('board').hidden) forward(go[0]); }
  const e = q.log.find(due4) || q.log[0], hu = game.hero.hunt, say = mode !== 'island' ? '' : away ? (away.vault ? courseSays() : away.ship ? S.says(game.ship) || mainSays() : away.wood ? woodSays() : away.ruin ? ruinSays(away.c) : caveSays(away.c)) : e ? sayStep(e) : hu ? `Hunt glitches (${game.hero.beaten - hu.base} of ${hu.n})` : mainPart() || Tale.running(q, Tale.LEAD) ? mainSays() : ''; if ($('track').textContent !== say) $('track').textContent = say; $('track').hidden = !say;
  for (const p of people) { const m = p !== me && !p.bot && !isKid(p.name) && !away?.vault && mode === 'island' && p.box?.hidden !== false && !battling() && p.pos.distanceTo(me.pos) < 30 ? mark(p.name) || (asks(p) && trusts(p.name) ? '?' : '') : ''; let b = bangs[p.name]; if (!m) { if (b) b.hidden = true; continue; } if (!b) $('tags').append(b = bangs[p.name] = el('span', {className: 'bang'})); if (b.textContent !== m) b.textContent = m; tagAt.copy(p.pos).y += 3.6; tagAt.project(camera); b.hidden = tagAt.z > 1; b.style.transform = `translate(-50%,-100%) translate(${(tagAt.x + 1) / 2 * pane.w}px,${(1 - tagAt.y) / 2 * innerHeight}px)`; } for (const n in bangs) if (!people.some(p => p.name === n)) { bangs[n].remove(); delete bangs[n]; }
}

/* ---------- hunting: the rules of a fight are in fight.js, the looks in glitch.js ---------- */
const DENS = [[-20, -24, 1], [84, -31.5, 0], [122, -31.5, 0], [146, 48, 0]], MELEE = ['warrior', 'paladin', 'rogue'], wild = new X.Battle({free: (x, z) => { const y = ground(x, z); return y > .7 && y < 5 && !walk.blocked(x, y, z); }}); // the middle of a den, and whether it's an easy one
const settled = (x, z) => game.items.some(i => Math.hypot(i.x * U - x, i.z * U - z) < 13); // nobody builds next to a den without driving it off
const wary = (x, z) => DENS.some(d => Math.hypot(d[0] - x, d[1] - z) < 15); // too close to a den
const hills = (x, z) => walk.floor(x, ground(x, z) + 1, z); let fray = {b: wild, y: hills}; const views = new Map(), dens = DENS.map(() => 0), numbers = [], AWAY = 28;
const rank = () => Q.levelOf(game.hero), fighterOf = p => fray.b.fighters.find(f => f.name === p.name), battling = () => fray.b.on;
function muster() { // everybody who can fight, with the class and the level they have now
  const b = fray.b, l = isKid(me.name) ? [] : [me, ...comrades().filter(p => !p.job && !(p.resting > 0))]; b.fighters = b.fighters.filter(f => l.some(p => p.name === f.name) || f.down && people.some(p => p.name === f.name && p.resting > 0));
  for (const p of l) { const cls = Q.classOf(game.hero, p.name); let f = fighterOf(p); if (!f || f.cls !== cls || f.lvl !== rank()) { const n = X.fighter(p.name, cls, rank(), p === me); if (f) { n.hp = Math.round(n.max * f.hp / f.max); b.fighters.splice(b.fighters.indexOf(f), 1); } b.fighters.push(f = n); } f.me = p === me; f.sneak = me.gait === 'sneak'; f.loud = me.gait === 'run'; f.x = p.pos.x; f.z = p.pos.z; f.p = p; }
}
function spawn(dt) { // new glitches gather in a den nobody is near
  DENS.forEach(([x, z, easy], i) => { if (wild.foes.some(f => f.pack === i + 1)) { dens[i] = 150; return; } if (x > 48 && !game.town.open || (dens[i] -= dt) > 0 || Math.hypot(x - me.pos.x, z - me.pos.z) < AWAY || settled(x, z)) return; dens[i] = 150; let n = 0; const lvl = Math.max(1, rank() - (easy ? 1 : 0)), who = easy ? ['flicker', 'flicker', ...game.hero.party.slice(0, 2).map(() => 'flicker')] : X.pack(1 + comrades().length, lvl); for (let k = 0; k < 90 && n < who.length; k++) { const a = k * 2.4, q = 1 + Math.sqrt(k) * 1.1, at = [x + Math.cos(a) * q, z + Math.sin(a) * q]; if (lies(...at) && wild.foes.every(f => Math.hypot(f.x - at[0], f.z - at[1]) > 1.5)) wild.foes.push(X.foe(who[n++], lvl, ...at, i + 1)); } });
}
const chest = p => p.pos.clone().setY(p.pos.y + 1.7), heart = f => { const v = views.get(f); return new V3(f.x, fray.y(f.x, f.z) + (v?.tall || 1.5) * .55, f.z); };
function pop(text, at, kind) { if (numbers.length > 14) numbers.shift().e.remove(); const e = el('span', {className: 'num ' + kind, textContent: text}); $('tags').append(e); numbers.push({e, at: at.clone(), t: 0, x: (Math.random() - .5) * 26}); }
function fight(dt) {
  if (!me || picking || mode !== 'island') { $('fight').hidden = true; for (const n of numbers) n.e.hidden = true; return; }
  const b = fray.b; if (b === wild) spawn(dt); muster(); b.tick(dt); sparks(dt);
  for (const p of comrades()) { if (p.resting > 0 && (p.resting -= dt) <= 0) { p.resting = 0; const f = fighterOf(p); if (f) { f.down = false; f.hp = Math.round(f.max * .6); } gather(); } const f = fighterOf(p); p.fighting = b.on && f && !f.down; if (p.fighting) { p.wait = 1; if (f.go) { const [gx, gz] = around(p, ...f.go); p.goal = new V3(gx, 0, gz); p.sent = true; p.stuck = Math.min(p.stuck || 0, .5); } else { p.goal = null; const o = b.near(f, 12)[0]; if (o) { p.facing = new V3(o.x, 0, o.z); p.greeting = .3; } } } }
  if (b.on && !me.goal && !keys.size) { const f = fighterOf(me), o = f && b.near(f, 10).filter(o => o.awake)[0]; if (o) { me.facing = new V3(o.x, 0, o.z); me.greeting = .2; } }
  if (held && b.foes.some(o => o.hp > 0 && !(o.lurk && !o.awake) && Math.hypot(o.x - me.pos.x, o.z - me.pos.z) < 1.5)) dropped();
  for (const e of b.out.splice(0)) happen(e); const seen = new Set();
  for (const f of b.foes) { seen.add(f); let v = views.get(f); const far = Math.hypot(f.x - me.pos.x, f.z - me.pos.z) > 70; if (far) { if (v) { v.gone(); views.delete(f); } continue; } if (!v) views.set(f, v = new Glitch(f)); v.draw(fray.y(f.x, f.z), dt); } for (const [f, v] of views) if (!seen.has(f)) { v.gone(); views.delete(f); }
  for (const n of [...numbers]) { n.t += dt; if (n.t > .9) { n.e.remove(); numbers.splice(numbers.indexOf(n), 1); continue; } tagAt.copy(n.at).y += calm ? .6 : n.t * 1.3; tagAt.project(camera); n.e.hidden = tagAt.z > 1; n.e.style.transform = `translate(-50%,-50%) translate(${(tagAt.x + 1) / 2 * pane.w + n.x}px,${(1 - tagAt.y) / 2 * innerHeight}px)`; n.e.style.opacity = Math.min(1, (0.9 - n.t) * 4); }
  hud();
}
function happen(e) { // what a blow, a spell or a win looks like
  if (e.what === 'hit') SO.play('treeChop', far(e.f) * (e.crit ? .5 : .28)); else if (e.what === 'bite' || e.what === 'bolt') SO.play('glitchMonster', far(e.o) * .3, .16); else if (e.what === 'wake') SO.play('glitchMonster', far(e.f) * .5); else if (e.what === 'kill') SO.play(e.f.boss ? 'victoryFanfare' : 'glitchMonster', e.f.boss ? .9 : far(e.f) * .7, ...e.f.boss ? [] : [.6]); else if (e.what === 'down' && e.f.p === me) SO.play('boop', .9, 220, .5);
  const color = f => Q.CLASSES[f.cls].color, P = e.f?.p, y = (x, z) => fray.y(x, z) + (away?.wood ? .45 : .12);
  if (e.what === 'shot') { if (MELEE.includes(e.f.cls)) slash(new V3(e.f.x, P.pos.y + 1.5, e.f.z), Math.atan2(e.o.x - e.f.x, e.o.z - e.f.z), color(e.f), e.big ? 3 : 2.2); else bolt(chest(P), heart(e.o), color(e.f), .2, e.big ? 2 : 1); }
  else if (e.what === 'hit') { const v = views.get(e.f); if (v) v.flash = 1; pop(String(e.d), heart(e.f).setY(fray.y(e.f.x, e.f.z) + (v?.tall || 1.5) + .4), e.crit ? 'crit' : ''); }
  else if (e.what === 'wound') { if (P === me) dropped(); pop(e.d ? '−' + e.d : 'blocked', chest(P).setY(P.pos.y + 3.1), 'ouch'); } else if (e.what === 'heal') { rise(P.pos, '#9dffb0'); if (e.d) pop('+' + e.d, chest(P).setY(P.pos.y + 3.1), 'good'); }
  else if (e.what === 'skill') { if (e.s.kind === 'guard') for (const f of e.s.all ? fray.b.up() : [e.f]) rise(f.p.pos, color(e.f)); if (e.f !== fighterOf(me)) pop(e.s.name, chest(P).setY(P.pos.y + 3.6), 'name'); }
  else if (e.what === 'blast') wave(new V3(e.x, y(e.x, e.z), e.z), e.r, e.cold ? '#9fe9ff' : color(e.f)); else if (e.what === 'burst') wave(new V3(e.x, y(e.x, e.z), e.z), e.r, '#ff7a4a', .5); else if (e.what === 'ring') wave(new V3(e.o.x, y(e.o.x, e.o.z), e.o.z), e.r, tintOf(e.o.kind), .8);
  else if (e.what === 'dash') { if (!walk.blocked(e.x, P.pos.y, e.z)) { P.pos.x = e.x; P.pos.z = e.z; P.vel.set(0, 0, 0); } } else if (e.what === 'bolt') bolt(heart(e.o), () => chest(P), tintOf(e.o.kind), e.secs, 1.4); else if (e.what === 'bite') { const v = views.get(e.o); if (v) v.flash = .5; }
  else if (e.what === 'call') wave(new V3(e.o.x, y(e.o.x, e.o.z), e.o.z), 3, tintOf(e.o.kind)); else if (e.what === 'down') fallen(e.f, P); else if (e.what === 'kill') spoils(e.f);
}
const doorstep = p => { const h = lodge(p.name); if (h) { const [a, c] = H.point(h, 0, h.half + 4); if (!walk.blocked(a * U, (h.y + 1) * U, c * U)) return [a * U, c * U]; } return room(); };
function sendHome(p) { const [x, z] = doorstep(p); p.pos.set(x, walk.floor(x, 4, z), z); p.vel.set(0, 0, 0); p.goal = p.trip = null; p.sent = p.fighting = false; p.growT = -.4; p.root.position.copy(p.pos); }
function fallen(f, p) { // beaten, never dead: they wake up at home
  shatter(p.pos, 2.6, Q.CLASSES[f.cls].color); if (p !== me) { p.resting = 25; p.following = p.keen = false; sendHome(p); toast(full(p.name) + ' woke up at home, and will be back soon'); return; }
  for (const q of [me, ...comrades()]) { q.resting = 0; sendHome(q); } for (const q of wild.foes) { q.awake = false; q.x = q.home[0]; q.z = q.home[1]; q.hp = q.max; } wild.shots.length = 0; wild.fighters = []; gather(); save(); board('You wake up at home', [el('p', {textContent: 'The glitches got the better of you this time. Nobody is hurt, and nothing is lost.'}), el('p', {className: 'quiet', textContent: 'A full group of four makes a big difference. So does somebody who can heal, and a level or two from quests.'})]);
}
function spoils(f) { // a glitch comes apart: experience, coins, sometimes something it swallowed
  const [, , , , , , xp, coins] = X.FOES[f.kind], h = game.hero, was = rank(), at = heart(f); shatter(at.clone().setY(fray.y(f.x, f.z)), views.get(f)?.tall || 1.5, tintOf(f.kind)); h.xp += xp; h.beaten++; if (f.boss && away) { D.prize(away.c); away.ruin ? h.ruins++ : h.caves++; chronicle(`${[me, ...comrades()].map(p => full(p.name)).join(', ')} calmed ${X.FOES[f.kind][0].replace('The ', 'the ')} ${away.ruin ? 'under the ruin in the forest' : `in the ${away.c.look[0]}`}.`); toast(`${X.FOES[f.kind][0]} comes apart, very politely`); for (const o of fray.b.foes.filter(o => o.pack === f.pack)) o.hp = Math.min(o.hp, 1); } game.town.bag.coins += coins; pop(`+${coins}`, at, 'gold');
  if (rank() > was) toast(`Your party reached level ${rank()}`); if (h.hunt && h.beaten - h.hunt.base >= h.hunt.n) { game.town.bag.coins += h.hunt.n * 4; toast(`The hunt is done: ${h.hunt.n * 4} coins`); chronicle(`${full(me.name)} cleared ${h.hunt.n} glitches from the wild.`); h.hunt = null; }
  const luck = [me.name, ...h.party].some(n => Q.classOf(h, n) === 'rogue') ? 2 : 1; if (!f.boss && Math.random() < (away?.wood ? .13 : away?.ruin ? .08 : .035) * luck) { const id = F.draw(away?.wood || away?.ruin ? 'wood' : any(['shine', 'tree', 'crop'])); F.take(game.finds, id); setTimeout(() => toast(`It dropped something: ${low(F.info(id).name)}. It’s in your collection`), 700); } purse(); save();
}
function foeAt(x, y) { const r = W.aim(x, y), a = new V3(), c = new V3(), q = new V3(); let who = null, near = 1e9; for (const [f, v] of views) { const g = fray.y(f.x, f.z); a.set(f.x, g, f.z); c.set(f.x, g + v.tall, f.z); const d = r.distanceSqToSegment(a, c, q), k = q.distanceTo(camera.position); if (d < (f.boss ? 4 : .9) && k < near) { near = k; who = f; } } return who; }
function attack(o) { const f = fighterOf(me); if (!f) return; f.focus = o; const d = Math.hypot(o.x - f.x, o.z - f.z), k = Math.max(0, d - X.STATS[f.cls][3] + .7) / (d || 1); if (k > 0) { me.goal = new V3(f.x + (o.x - f.x) * k, 0, f.z + (o.z - f.z) * k); me.sent = true; me.stuck = 0; } }
const skills = [0, 1, 2].map(i => { const b = el('button', {onclick: () => { const f = fighterOf(me); if (f) { fray.b.use(f, i); for (const e of fray.b.out.splice(0)) happen(e); } canvas.focus({preventScroll: true}); }}, el('b'), el('small'), el('i')); $('skills').append(b); return b; }), bars = {};
function seatToast() { $('toast').style.bottom = $('dock').offsetHeight + 34 + ($('fight').hidden ? 0 : $('fight').offsetHeight + 8) + ((away || !$('fight').hidden) && !$('deed').hidden ? 52 : 0) + 'px'; }
let lastHud = ''; function hud() { // health on the left, abilities on the right, only when there's something to fight
  const b = fray.b, f = fighterOf(me), close = b.on || b.quiet < 4 || b.foes.some(o => !(o.lurk && !o.awake) && Math.hypot(o.x - me.pos.x, o.z - me.pos.z) < 16), on = !!f && close && $('board').hidden && $('self').hidden && !held; const was = $('fight').hidden; $('fight').hidden = !on; if (was === on) seatToast(); document.body.classList.toggle('fighting', on && b.on); if (!on) return; $('fight').style.bottom = $('dock').offsetHeight + 28 + 'px';
  X.SKILLS[f.cls].forEach((s, i) => { const e = skills[i], cd = f.cd[i]; if (e.firstChild.textContent !== s.name) { e.firstChild.textContent = s.name; e.children[1].textContent = phone ? s.does : `${i + 1}. ${s.does}`; e.style.setProperty('--mark', Q.CLASSES[f.cls].color); } e.lastChild.style.transform = `scaleX(${cd / s.cd})`; e.classList.toggle('wait', cd > 0); });
  const names = b.fighters.map(o => o.name); if (names.join() !== lastHud) { lastHud = names.join(); for (const n in bars) delete bars[n]; $('vitals').replaceChildren(...[...b.fighters].sort((a, c) => c.me - a.me).map(o => bars[o.name] = el('div', {}, el('span', {textContent: o.name}), el('div', {className: 'hp'}, el('i'), el('u'))))); seatToast(); } for (const o of b.fighters) { const e = bars[o.name].lastChild; e.firstChild.style.width = o.hp / o.max * 100 + '%'; e.lastChild.style.width = Math.min(100, o.shield / o.max * 100) + '%'; e.classList.toggle('low', o.hp < o.max * .35); e.title = `${o.hp} of ${o.max}`; }
}

/* ---------- the cave: rooms that change with every visit. Its rules and looks are in cave.js, the floor plan in rooms.js ---------- */
let away = null, deepness = 0; const isles = {...walk}, low4 = (x, z) => away?.wood && z > -900 ? A.height(x, z) : FLOOR, inside = z => z < -300, MOUTHS = [[102, -32], [93, -14], [112, -14], [140, 52]]; // away: the place somebody is in, when it isn't the islands
walk.floor = (x, y, z) => inside(z) ? low4(x, z) : isles.floor(x, y, z); walk.above = (x, z) => inside(z) ? low4(x, z) : isles.above(x, z);
const ship = {c: null}, tilesAt = z => Z.down(z) ? hall8.c?.tiles : z < -900 ? ship.c?.tiles : away && !away.ship ? away.c.tiles : null; // the floor plan somebody stands on
walk.blocked = (x, y, z) => { if (!inside(z)) return isles.blocked(x, y, z); const T = tilesAt(z); return !T || T.shut(x, z); };
walk.path = (a, x, z, near) => inside(a.z) ? (inside(z) && tilesAt(a.z)?.way(a.x, a.z, x, z)?.map(([x, z]) => new V3(x, 0, z)) || null) : isles.path(a, x, z, near);
const cave = {at: null, g: null}; function openMouth() { const free = MOUTHS.find(([x, z]) => game.items.every(i => Math.hypot(i.x * U - x, i.z * U - z) > 9)) || MOUTHS[0], g = D.mouth(); cave.at = free; cave.g = g; g.position.set(free[0], ground(...free) - .3, free[1]); scene.add(g); rocks.push([free[0], free[1] - 1, 3]); } // where nobody has built
const daylight = {sun: sun.color.getHex(), power: sun.intensity, env: scene.environmentIntensity}; let curtain = 0; function dark(f) { $('shade').classList.add('on'); clearTimeout(curtain); curtain = setTimeout(() => { f(); $('shade').classList.remove('on'); }, window.holdLoop ? 0 : calm ? 60 : 450); }
function caveBoard() {
  if (isKid(me.name)) return board('The cave', [el('p', {textContent: 'It’s dark, and somebody carved “Grown-ups only. Sorry.” into the stone.'})]); const h = game.hero, l = comrades();
  board('The cave', [el('p', {textContent: 'Cold air, a hum, and a light far down that keeps changing its mind. This is where the glitches come from. The rooms are never the same twice.'}), el('p', {textContent: 'Calm the guards and the way to the deepest room opens. Something big lives there, sitting on something shiny.'}), line('Your party', [me.name, ...l.map(p => p.name)].map(n => `${n} (${classy(n).name.toLowerCase()})`).join(', ')), line('Level', String(rank())), ...(h.caves ? [line('Caves cleared', String(h.caves))] : []), ...(l.length < Q.MATES ? [el('p', {className: 'quiet', textContent: 'There’s room for more companions. The boss is hard work alone.'})] : [])], [['Go in', () => { shut(); dark(() => goIn()); }]]);
}
function goIn(c = D.dig(Math.random, 1 + comrades().length, rank())) {
  if (away || !me) return; letGo(); pick(null); const [x, z] = c.start; wild.foes.forEach(f => { f.awake = false; }); wild.shots.length = 0; away = {c, view: new D.CaveView(c, scene), back: [cave.at[0], cave.at[1] + 4.5]}; const b = new X.Battle({free: (x, z) => !c.tiles.shut(x, z, .5), leash: 30, sight: 7.5}); b.foes = c.foes; fray = {b, y: () => FLOOR}; for (const p of comrades()) { p.resting = 0; p.folded = true; }
  me.pos.set(x, FLOOR, z); me.vel.set(0, 0, 0); me.goal = me.trip = null; me.root.position.copy(me.pos); gather(); cam.at.set(x, FLOOR + 1.9, z); cam.yaw = 0; scenery(false); toast(c.look[0]); save();
}
function scenery(home) { // the islands and the sky are only drawn when somebody can see them
  skyBall.visible = sea.visible = grass.visible = home; scene.fog = null; scene.background = home ? null : new THREE.Color('#05080d'); sun.color.set(home ? daylight.sun : '#a9c4ff'); sun.intensity = home ? daylight.power : 1.7; scene.environmentIntensity = home ? daylight.env : 1; document.body.classList.toggle('away', !home); lit[0] = NaN; bar(); library();
}
function comeOut() { if (!away) return; const [x, z] = away.back, l = people.filter(p => inside(p.pos.z)); if (inside(me.pos.z)) { const at = walk.blocked(x, ground(x, z), z) ? room() : [x, z]; me.pos.set(at[0], walk.floor(at[0], 6, at[1]), at[1]); me.vel.set(0, 0, 0); me.goal = me.trip = null; me.root.position.copy(me.pos); cam.at.copy(me.pos); } away.view.gone(); if (away.ship || away.vault) { for (const p of visitors) p.fighting = p.following = false; visitors = []; } away = null; fray = {b: wild, y: hills}; wild.fighters = []; for (const p of l) if (p !== me) game.hero.party.includes(p.name) || game.ship.crew.includes(p.name) ? 0 : sendHome(p); gather(); scenery(true); save(); }
function delve(dt) { // while somebody is in there
  heavens(dt); if (old.ring) old.ring.tick(game.keys); deepness = clamp(deepness + (away ? dt : -dt) * 2, 0, 1); crewLife(dt); if (!away && me.pos.z < -900) { if (Z.down(me.pos.z)) me.pos.z = -1200; goAboard(); } if (!away) return standStill(dt); if (!inside(me.pos.z)) { const p = me.pos.clone(); comeOut(); me.pos.copy(p); return; } if (away.vault) return below(dt); if (away.ship) return aboard(dt); if (away.wood) return prowl(dt); if (away.ruin) return below4(dt); const c = away.c; c.foes = fray.b.foes;
  if (D.unlock(c)) toast('Something heavy moves in the dark. The way to the deepest room is open'); away.view.tick(dt);
}
function deedIn(d) { // a chest, the spring, the way out. True when it was one of those
  const s = d.s; if (d.do === 'cave') { caveBoard(); return true; } if (d.do === 'ring') { ringBoard(); return true; } if (d.do === 'boat') { boatBoard(); return true; } if (d.do === 'ruin') { ruinBoard(); return true; } if (d.do === 'rise') { dark(() => sail(true)); return true; } if (d.do === 'seal') { touchSeal(d.s); return true; } if (d.do === 'out' || d.do === 'home') { dark(comeOut); return true; } if (['hull', 'core', 'helm'].includes(d.do)) { mend(d.do); return true; } if (d.do === 'glass') { glassBoard(d.s.n); return true; } if (d.do === 'wheel') { wheelBoard(); return true; } if (d.do === 'first') { firstBoard(); return true; } if (d.do === 'up') { dark(goUp); return true; } if (d.do === 'grave') { graveBoard(d.g); return true; } if (use(d)) return true; if (!['chest', 'hoard', 'spring'].includes(d.do)) return false; if (!s || s.used || !away) return true; s.used = true;
  if (d.do === 'spring') { for (const f of fray.b.fighters) if (!f.down) { f.hp = f.max; rise(f.p.pos, '#8ff0ff'); } toast('Cold, clear, and slightly fizzy. Everybody feels better'); return true; }
  const n = d.do === 'hoard' ? (away.ruin ? 60 : 30) + rank() * (away.ruin ? 5 : 3) : (away.wood || away.ruin ? 16 : 8) + Math.floor(Math.random() * 8); game.town.bag.coins += n; purse(); toast(`${n} coins`); const id = d.do === 'hoard' ? {tangle: 'knot', echo: 'mask', freeze: 'frost', warden: 'bloom', choir: 'bell', horned: 'horn'}[away.c.boss] : away.wood || away.ruin ? F.draw('wood') : Math.random() < .5 ? F.draw(any(['shine', 'tree', 'crop'])) : any(['lamp', 'lamp', 'geode', 'tooth']); setTimeout(() => { if (!me) return; if (d.do === 'hoard' && !away?.ruin && seekKey('gold', game.hero.caves)) F.take(game.finds, id); else discover(id); }, 500); save(); return true;
}
function around(p, x, z) { // in the cave: the next point on the way there, worked out twice a second
  const T = inside(p.pos.z) && tilesAt(p.pos.z); if (!T || T.clear(p.pos.x, p.pos.z, x, z)) return [x, z]; if (!p.route || time.value - p.route.t > .5) p.route = {t: time.value, way: T.way(p.pos.x, p.pos.z, x, z) || [[x, z]]}; const w = p.route.way; while (w.length > 1 && Math.hypot(w[0][0] - p.pos.x, w[0][1] - p.pos.z) < .5) w.shift(); return w[0];
}
const nearSpot = () => { const l = away ? away.c.spots.filter(s => !s.used && !(away.ship && game.ship[s.do] === true) && Math.hypot(s.x - me.pos.x, s.z - me.pos.z) < (s.do === 'hatch' ? 1.9 : s.do === 'home' && away.wood ? 4 : 2.7)).sort((a, b) => Math.hypot(a.x - me.pos.x, a.z - me.pos.z) - Math.hypot(b.x - me.pos.x, b.z - me.pos.z)).map(s => ({do: s.do, x: s.x, z: s.z, s})) : cave.at && Math.hypot(cave.at[0] - me.pos.x, cave.at[1] + 1.6 - me.pos.z) < 3.4 ? [{do: 'cave', x: cave.at[0], z: cave.at[1]}] : old.at && Math.hypot(old.at[0] - me.pos.x, old.at[1] - me.pos.z) < 4.2 ? [{do: 'ring', x: old.at[0], z: old.at[1]}] : pier.at && Math.hypot(pier.at[0] - me.pos.x, pier.at[1] - me.pos.z) < 4 ? [{do: 'boat', x: pier.at[0], z: pier.at[1]}] : GRAVES.map(g => ({do: 'grave', x: g.x, z: g.z, g: g.g})).filter(g => Math.hypot(g.x - me.pos.x, g.z - me.pos.z) < 2); return l[0] || null; };
/* ---------- the forest island: the land, the packs and the looks are in woods.js ---------- */
const pier = {at: null, g: null}; function moor() { // the boat waits on the far shore of the second island, wherever nobody has built
  let best = null; for (const a of [0, .06, -.06, .12, -.12, .2, -.2, -.3, .35, -.6, .75]) { let r = 40; while (ground(EAST.x + Math.cos(a) * r, EAST.z + Math.sin(a) * r) > .85 && r < 70) r += .25; const x = EAST.x + Math.cos(a) * r, z = EAST.z + Math.sin(a) * r, l = {x, z, a}; best ||= l; if (game.items.every(i => Math.hypot(i.x * U - x, i.z * U - z) > 7) && !wary(x, z) && Town.woods.every(t => Math.hypot(t.x - x, t.z - z) > 5.5)) { best = l; break; } }
  const {x, z, a} = best, g = new THREE.Group(), b = A.boat(), j = A.jetty(7); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2 - a; j.position.z = .4; b.position.set(2.1, 0, 4.2); g.add(j, b); scene.add(g); pier.at = [x - Math.cos(a) * 1.4, z - Math.sin(a) * 1.4]; pier.g = b;
}
function boatBoard() {
  if (isKid(me.name)) return board('The boat', [el('p', {textContent: 'A little boat with a lamp on it. A sign says: “To the forest island. Grown-ups only.” Underneath, in smaller letters: “And even then.”'})]); const l = comrades(), room4 = Q.MATES - l.length, lone = l.length < 2, has = c => [me.name, ...l.map(p => p.name)].some(n => Q.classOf(game.hero, n) === c);
  board('The boat', [el('p', {textContent: 'There’s a third island out there, all forest. Nobody lives on it, and nobody has ever finished building anything on it. You can go there to hunt. So can they.'}), el('p', {textContent: 'The packs follow you, circle behind the trees, and strike when they think they can win. Being alone or hurt makes them bold.'}), line('Your party', [me.name, ...l.map(p => p.name)].map(n => `${n} (${classy(n).name.toLowerCase()})`).join(', ')), line('Your level', String(rank())), line('Theirs', String(A.levelFor(rank()))), el('p', {className: 'quiet', textContent: room4 ? `You have room for ${['', 'one more companion', 'two more companions', 'three companions'][room4]}. ${l.length ? 'The packs here are used to groups of four.' : 'Going alone is a bad idea.'}` : has('ranger') ? 'Your ranger will tell you where they are.' : 'A ranger could tell you where they are.'})], [[lone ? 'Cast off anyway' : 'Cast off', () => { shut(); dark(sail); }], ...(room4 ? [['Find companions first', partyBoard]] : [])]);
}
function sail(up) { // up: back out of the ruin instead of off the boat
  if (!me || away && !up) return; if (away) { away.view.gone(); away = null; } letGo(); pick(null); const c = A.grow(), door = c.spots.find(s => s.do === 'ruin'), [x, z] = up ? [door.x, door.z + 2.5] : c.start; wild.foes.forEach(f => { f.awake = false; }); wild.shots.length = 0; away = {wood: true, c, view: new A.WoodView(c, scene), back: [...pier.at], told: 0, hot: 0}; const b = new X.Battle({free: (x, z) => !c.tiles.shut(x, z, .4), leash: 36, sight: 8, rest: .022}); fray = {b, y: A.height}; away.hunt = new A.Hunt(b, c, rank()); for (const p of comrades()) { p.resting = 0; p.folded = true; }
  me.pos.set(x, A.height(x, z), z); me.vel.set(0, 0, 0); me.goal = me.trip = null; me.root.position.copy(me.pos); gather(); cam.at.set(x, me.pos.y + 1.9, z); cam.yaw = 0; scenery(false); skyBall.visible = sea.visible = true; scene.background = null; scene.fog = new THREE.FogExp2(A.HAZE, .024); sun.color.set('#ffa873'); sun.intensity = 5; scene.environmentIntensity = 2.6; toast('The forest island'); if (!game.story.some(e => e.s.endsWith('the forest island.'))) chronicle(`${full(me.name)} sailed to the forest island.`); save();
}
const whereIs = k => { const l = away.hunt.of(k), x = l.reduce((s, f) => s + f.x, 0) / l.length - me.pos.x, z = l.reduce((s, f) => s + f.z, 0) / l.length - me.pos.z, a = Math.atan2(Math.sin(Math.atan2(x, z) - cam.yaw - Math.PI), Math.cos(Math.atan2(x, z) - cam.yaw - Math.PI)); return Math.abs(a) < .8 ? 'ahead of you' : Math.abs(a) > 2.35 ? 'behind you' : a > 0 ? 'to your left' : 'to your right'; }; // as the camera sees it
function woodSays() { const h = away.hunt, k = h.closest, r = [me, ...comrades()].some(p => !(p.resting > 0) && Q.classOf(game.hero, p.name) === 'ranger'); if (battling()) return 'Stay together'; if (!k) return h.packs.some(k => k.state === 'flee') ? 'They ran. They might be back' : 'The birds are singing'; return r ? `A pack is stalking you, ${whereIs(k)}` : k.bold < .45 ? 'The birds have gone quiet' : k.bold < .8 ? 'Something is circling you' : 'They’re very close'; }
function prowl(dt) { // while somebody is in the forest
  const h = away.hunt; h.tick(dt); for (const e of h.out.splice(0)) { if (e.what === 'rustle') away.view.rustle(e.x, e.z); else if (e.what === 'ambush') { for (const f of h.b.foes.filter(f => f.awake)) away.view.rustle(f.x, f.z, 5); if (!away.told++) toast('They come out from behind the trees!'); } else if (e.what === 'flee') toast('The rest of the pack slips away between the trees'); else if (e.what === 'gone') toast('They’ve lost your trail'); else if (e.what === 'wiped') { const n = 6 + e.size * 4; game.town.bag.coins += n; purse(); save(); toast(`The whole pack is gone: ${n} coins`); } } away.view.tick(dt, camera, me.pos, !!h.closest || battling(), D.chest);
}
function ruinBoard() { const l = comrades(), h = game.hero; board('The ruin', [el('p', {textContent: 'Somebody built this long before the trees came. When you put a hand on the door, the roots pull back, one by one, as if they had been waiting to be asked.'}), el('p', {textContent: 'Three seals keep the deepest door shut, one in each wing. The floor has a few ideas of its own.'}), line('Your party', [me.name, ...l.map(p => p.name)].map(n => `${n} (${classy(n).name.toLowerCase()})`).join(', ')), line('Your level', String(rank())), line('Theirs', String(Math.max(5, A.levelFor(rank())))), ...(h.ruins ? [line('Times cleared', String(h.ruins))] : []), el('p', {className: 'quiet', textContent: [me.name, ...l.map(p => p.name)].some(n => Q.classOf(h, n) === 'rogue') ? 'Your rogue will see the traps before you do.' : 'A rogue would see the traps before you do.'})], [['Go inside', () => { shut(); dark(descend); }]]); }

/* ---------- under the ruin: the rules and looks are in ruin.js ---------- */
function descend() {
  if (!me || !away?.wood) return; letGo(); pick(null); away.view.gone(); const c = RU.raise(Math.random, 1 + comrades().length, rank()), [x, z] = c.start, b = new X.Battle({free: (x, z) => !c.tiles.shut(x, z, .5), leash: 30, sight: 8}); b.foes = c.foes; b.route = A.router(c); fray = {b, y: () => FLOOR}; away = {ruin: true, c, view: new RU.RuinView(c, scene), back: [...pier.at]};
  me.pos.set(x, FLOOR, z); me.vel.set(0, 0, 0); me.goal = me.trip = null; me.root.position.copy(me.pos); for (const p of comrades()) { p.resting = 0; p.folded = true; } gather(); cam.at.set(x, FLOOR + 1.9, z); cam.yaw = 0; scenery(false); sun.color.set('#ffc79a'); sun.intensity = 2.3; toast(c.look[0]); if (!game.hero.ruins && !game.story.some(e => e.s.endsWith('the ruin in the forest.'))) chronicle(`${[me, ...comrades()].map(p => full(p.name)).join(', ')} went into the ruin in the forest.`); save();
}
const ruinSays = c => c.won ? 'Open the hoard, then take the ring home' : c.open ? `${X.FOES[c.boss][0]} is waiting` : `Wake the seals (${RU.lit(c)} of ${c.seals})`;
function touchSeal(s) { if (s.used || !away?.ruin) return; const c = away.c, n = s.kind === 'hidden' || s.kind === 'traps' ? RU.wake(c, fray.b, s.pack) : 0, all = RU.light(c, s); wave(new V3(s.x, FLOOR + .15, s.z), 5, '#8dffb4', .9); toast(all ? 'The third seal wakes. Far away, a very old door opens' : n ? 'The seal wakes. It isn’t the only thing' : 'The seal wakes, and the whole ruin hums'); }
function below4(dt) { // while somebody is down there
  const c = away.c, b = fray.b; c.foes = b.foes; if (RU.watch(c, b, dt)) toast('Something was standing behind the columns'); const rogue = [me, ...comrades()].find(p => !(p.resting > 0) && Q.classOf(game.hero, p.name) === 'rogue'); if (rogue && RU.spot(c, me.pos.x, me.pos.z) && !away.told) { away.told = 1; toast(rogue === me ? 'You spot a plate in the floor that doesn’t belong there' : `${full(rogue.name)} points at the floor. Don’t step there`); }
  const f = fighterOf(me), t = f && !f.down && $('board').hidden ? RU.trip(c, me.pos, b, dt, me.pos.y) : null; if (t) toast('A trap! You can jump over them'); away.view.tick(dt, b);
}
const caveSays = c => c.won ? 'Open the hoard, then take the ring out' : c.open ? `The deepest room is open. ${X.FOES[c.boss][0]} is waiting` : `Calm the guards (${D.left(c)} left)`;
function tapFloor(x, y) { const r = W.aim(x, y); let k = (FLOOR - r.origin.y) / r.direction.y; if (away.wood) for (let i = 0; i < 6; i++) k = (A.height(r.origin.x + r.direction.x * k, r.origin.z + r.direction.z * k) - r.origin.y) / r.direction.y; if (!(k > 0)) return; const p = r.at(k, new V3()), w = walk.path(me.pos, p.x, p.z); if (!w) return; me.trip = w; me.goal = me.trip.shift(); me.sent = true; me.stuck = 0; ring.position.set(p.x, low4(p.x, p.z), p.z); ring.material.opacity = 1; }

/* ---------- the old ring ---------- */
const STANDS = [[-3, -30], [-10, -29], [5, -30], [-3, 27], [24, 6]], old = {at: null, ring: null, calm: 0}, KEYPICS = {}; function raiseRing() { const [x, z] = STANDS.find(([x, z]) => game.items.every(i => Math.hypot(i.x * U - x, i.z * U - z) > 7)) || STANDS[0]; old.at = [x, z]; old.ring = new P.Ring(scene, x, ground(x, z) - .25, z); rocks.push([x, z, 2]); }
const kira = () => people.some(p => p.name === 'Kira') ? isKid('Kira') ? 'child' : 'here' : '';
const keyPhoto = k => KEYPICS[k] ||= photo(portalKey(k, P.KEYS[k][1]), [.45, .32, .9], .92, .95), keyName = k => P.KEYS[k][0], theKey = k => 'the ' + low(keyName(k));
const keyCard = (k, ...l) => el('div', {className: 'find r4'}, el('img', {src: keyPhoto(k), alt: ''}), el('div', {}, el('h3', {textContent: keyName(k)}), ...l.map((t, i) => el('p', {className: i ? 'quiet' : '', textContent: t})))), SHARED = 'It belongs to everybody on the island. It can’t be sold or given away.';
function keyFound(k) { // it goes to Kira, and nothing here says where the others are
  if (game.keys.have[k]) return; SO.play('victoryFanfare', .9); game.keys.have[k] = true; const c = kira(); if (c && me.name !== 'Kira') remember('Kira', null, `${full(me.name)} brought me ${theKey(k)} to keep safe for everybody.`); save(); chronicle(`${full(me.name)} found ${theKey(k)}.`);
  board('Quest item', [keyCard(k, P.handed(c, me.name))]);
}
const keyBoard = k => board('Quest item', [keyCard(k, game.keys.open ? 'It’s in the old ring, right where it belongs.' : P.keeper(kira(), me.name, full('Kira')) + '.', SHARED)], [['Back to your character sheet', () => mySheet()]]);
const quested = () => el('div', {className: 'faces finds'}, ...P.NAMES.filter(k => game.keys.have[k]).map(k => el('button', {className: 'r4', onclick: () => keyBoard(k)}, el('img', {src: keyPhoto(k), alt: ''}), el('span', {textContent: keyName(k)}), el('small', {textContent: 'Quest item'}))));
function seekKey(k, n) { if (!P.due(game.keys, k, n)) return false; keyFound(k); return true; }
function ringBoard() { board('The old ring', P.ringSays(game.keys, me.name, comrades().map(p => p.name)).map(t => el('p', {textContent: t})), P.count(game.keys) === 4 ? [['Step through', () => { game.keys.open = true; shut(); dark(goAboard); }]] : []); }

/* ---------- Kira's ship: its rules and looks are in ship.js ---------- */
let visitors = []; // a part belongs to somebody in every life: grown up, as a child, or as a star
const partOf = n => { const p = people.find(p => p.name === n); return n === me.name ? 'me' : !p ? 'star' : isKid(n) ? 'kid' : 'here'; }, says = (n, t) => el('div', {className: 'stand'}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('div', {}, el('b', {textContent: full(n)}), el('p', {className: 'tale', textContent: t})));
function standStill(dt) { // the last key comes to somebody patient
  const k = game.keys, near = old.at && P.READY && !k.have.diamond && P.count(k) === 3 && Math.hypot(old.at[0] - me.pos.x, old.at[1] - me.pos.z) < 6 && !me.goal && !keys.size && Math.hypot(me.vel.x, me.vel.z) < .15; old.calm = near ? old.calm + dt : 0; if (near && $('board').hidden && !battling()) seekKey('diamond', old.calm);
}
function refit() { ship.c = S.layout(game.ship); if (away?.ship) { away.view.gone(); away.c = ship.c; away.view = new S.ShipView(ship.c, scene); } }
function goAboard() {
  if (away || !me) return; letGo(); pick(null); refit(); const h = game.ship, [x, z] = ship.c.start, first = !h.seen; h.seen = true; wild.foes.forEach(f => { f.awake = false; }); wild.shots.length = 0; if (h.asked < 2 && ['me', 'star'].includes(partOf('Shizuka'))) h.asked = 2;
  away = {ship: true, c: ship.c, view: new S.ShipView(ship.c, scene), back: [old.at[0], old.at[1] + 3.6]}; fray = {b: new X.Battle({}), y: () => FLOOR}; me.pos.set(x, FLOOR, z); me.vel.set(0, 0, 0); me.goal = me.trip = null; me.root.position.copy(me.pos); for (const p of comrades()) { p.resting = 0; p.folded = true; } gather(); cam.at.set(x, FLOOR + 1.9, z); cam.yaw = 0; scenery(false); sun.color.set('#fff1de'); sun.intensity = game.ship.on ? 2.4 : 1.2; hosts(); save(); if (first) { chronicle(`${full(me.name)} opened the old ring and stepped onto a ship.`); arrival(); }
}
function hosts() { // Kira, and later the shipbuilder, come along for the repairs without taking a place in the party
  if (game.ship.on) return; for (const n of game.ship.asked === 2 ? ['Kira', 'Shizuka'] : ['Kira']) { const p = people.find(p => p.name === n); if (!p || p === me || game.hero.party.includes(n) || visitors.includes(p)) continue; quit(p); visitors.push(p); p.folded = true; p.asleep = 0; const [x, z] = near(me.pos); p.pos.set(x, FLOOR, z); p.vel.set(0, 0, 0); p.goal = p.trip = null; p.growT = -.1; p.root.position.copy(p.pos); }
}
function aboard(dt) { // while the player is on the ship
  away.view.tick(dt); hosts(); for (const p of visitors) { p.fighting = p.following = true; p.chore = null; p.bed = null; p.wait = 1; const s = away.c.spots.find(s => s.do === (p.name === 'Shizuka' ? 'hull' : 'core')), to = s ? [s.x + (p.name === 'Shizuka' ? 1.5 : -1.5), s.z + 1.3] : null, d = to ? Math.hypot(to[0] - p.pos.x, to[1] - p.pos.z) : 0; if (d > .8) { const [x, z] = around(p, ...to); p.goal = new V3(x, 0, z); p.sent = true; } else { p.goal = null; p.sent = false; p.facing = me.pos; p.greeting = .3; } }
}
function arrival() {
  const k = partOf('Kira'), t = {me: null, here: '“You found the way. … You really found it.” Kira rolls past you and puts a hand on the wall. “This is her. She’s not much. One light, no heat, and she’s been waiting for me this whole time.”', kid: 'Kira is very quiet, for a child. “I know this place,” she says. “I left a light on.”', star: 'Next to the last light that still works, a small star is hanging in the air, as if it had come home.'}[k];
  board('A ship', [el('p', {textContent: k === 'me' ? 'There she is. Your ship. One light on, just as you left it, and a crack in the hull you could put a cube through.' : 'Cold air, a red light that can’t make up its mind, and stars where the walls end. Far below, a sunset with two islands in it.'}), ...(t ? [k === 'star' ? el('p', {textContent: t}) : says('Kira', t)] : []), el('p', {textContent: 'Two things are broken: the hull by the airlock, and the power on the bridge. ' + (game.ship.asked === 2 ? (partOf('Shizuka') === 'me' ? 'You know this hull. Your family built it, and you know exactly where it goes wrong.' : 'A second star drifts in behind you and stops at the crack in the hull, as if it knew the way.') : 'The hull needs somebody who really knows ships. Somebody on the island must.')})]);
}
function askBuilder(p) { // the shipbuilder comes for the ship, not for the friendship
  const h = game.ship, kid = isKid(p.name), again = K.split(K.shown(game.kin, p.name))[1] > 0, have = game.town.bag.tools >= S.NEED.ask.tools, first = !h.asked; h.asked = Math.max(1, h.asked); save(); everyone();
  board('About the ship', [says(p.name, !first ? 'Two tools. Proper ones. I said it once already.' : kid ? 'A ship? I’ve never seen a ship. So why do I know it’s cracked along the third seam? … I’ll show you. You do the heavy bits. I need two tools.' : again ? 'I’ve never set foot on a ship. My hands don’t believe me. Is she cracked along the third seam? … Thought so. Bring me two tools. I’m coming for the ship, not for you.' : 'Kira has a ship. Of course. Who built it? … Third seam, all the way down, am I right? I told them. In front of everybody, I told them. Fine. I’m coming. Not for you, not for Kira. For the ship. Two tools, and proper ones. I don’t touch a hull with my bare hands.'), line('Bring', `${T.many('tools', 2)}. You have ${game.town.bag.tools}`), el('p', {className: 'quiet', textContent: 'The workshop makes tools, and the store sells them.'})],
    have ? [['Here are two tools', () => { game.town.bag.tools -= 2; h.asked = 2; purse(); save(); everyone(); shut(); p.words = kid ? 'I get to go on a SHIP.' : 'Hmph. They’ll do. I’ll be at the ring before you are.'; p.say?.(); toast(full(p.name) + ' will be waiting on the ship'); }]] : []);
}
function mend(what) {
  const h = game.ship, b = game.town.bag, need = S.NEED[what], who = what === 'hull' ? 'Shizuka' : 'Kira', part = partOf(who); if (what === 'helm') return helm(); if (what === 'hull' && h.asked < 2) return board('The hull', [el('p', {textContent: 'A crack runs along the third seam, all the way down. You can see stars through it. Whatever you did here would only make it worse. This needs somebody who really knows ships.'})]);
  const ok = Object.entries(need).every(([g, n]) => (b[g] || 0) >= n), words = {hull: {here: '“Hold this. No, that end. Who taught you to hold things?”', kid: '“That one goes there. Don’t ask me how I know. Higher.”', star: 'The star moves slowly along the seam, and stops where the first plate should go.', me: 'You could do this with your eyes closed. Plate, seam, rivet. This time it will be done right.'}, core: {here: '“She’ll shout at you when it’s right. That’s how I know she likes somebody.”', kid: '“The yellow one, then the other yellow one. She likes it in that order.”', star: 'The star settles over one of the wires. That one, then.', me: 'Yellow, then the other yellow. Your hands remember, even if she’s older than you left her.'}}[what][part];
  board(what === 'hull' ? 'The hull' : 'The power', [['here', 'kid'].includes(part) ? says(who, words) : el('p', {textContent: words}), line('Needs', Object.entries(need).map(([g, n]) => `${T.many(g, n)} (you have ${b[g] || 0})`).join(', '))], ok ? [['Mend it together', () => { for (const g in need) b[g] -= need[g]; h[what] = true; purse(); save(); shut(); rise(me.pos, '#ffd98a'); toast(what === 'hull' ? 'The hull holds. The stars are on the outside again' : 'Something hums, coughs, and keeps humming'); }]] : []);
}
function helm() {
  const h = game.ship; if (h.on) return board('The bridge', [el('p', {textContent: 'All lights green, or at least most of them. Down there the sunset goes on, two islands wide.'}), line('Rooms', String(h.rooms.length)), line('Power', `${S.draw(h)} of ${S.power(h)} rooms`), line('Living aboard', h.crew.length ? h.crew.map(full).join(', ') : 'Nobody yet'), el('p', {className: 'quiet', textContent: 'Closed hatches have a blue frame. Open one to build a room there. Corridors need no power.'})], [[game.saga.on ? 'Look at the chart' : 'Ask where the ship wants to go', courseChart]]); if (!h.hull || !h.core) return board('The bridge', [el('p', {textContent: 'The console is dark. ' + (h.hull ? 'Without power nothing here will answer.' : h.core ? 'It wakes up, sees the crack in the hull, and goes back to sleep.' : 'One small lamp blinks, patiently, as if it had all the time in the world.')})]);
  board('The bridge', [el('p', {textContent: 'The hull is tight and the power is steady. There’s one big switch, and everybody is looking at you.'})], [['Start her up', () => { h.on = true; save(); shut(); refit(); sun.intensity = 2.4; const kept = visitors; visitors = []; for (const p of kept) { p.fighting = p.following = false; K.feel(game.kin, p.name, me.name, 20, 'quest'); remember(p.name, null, `${full(me.name)} and I got the old ship running again.`); } chronicle(`${[...new Set([full(me.name), full('Kira'), full('Shizuka')])].join(', ')} brought the old ship back to life.`); save();
    const k = partOf('Kira'), z = partOf('Shizuka'); then = null; board('She’s breathing', [el('p', {textContent: 'One lamp, then ten, then all of them. Warm air. Somewhere under the floor, something old remembers what it was for.'}), ...(k === 'here' || k === 'kid' ? [says('Kira', k === 'kid' ? '“She missed me,” Kira whispers. “I can tell.”' : '“Hello, you,” Kira says, and not to you. Then, to you: “I didn’t think I’d ever hear that sound again. Thank you.”')] : []), ...(z === 'here' || z === 'kid' ? [says('Shizuka', z === 'kid' ? '“It’s crooked,” says Shizuka, very pleased. “But it’s our crooked.”' : '“It’s crooked,” says Shizuka. “It’ll hold.” And a little later, to the wall: “I told them it could be mended.”')] : []), el('p', {className: 'quiet', textContent: 'Every closed hatch on this ship could be a door.'})]); if (away) for (const p of kept) sendHome(p); }]]);
}

/* rooms people build, and moving aboard */
const crewed = n => game.ship.crew.includes(n), CAN = {hatch: ['Open this hatch', .3], bunk: ['Look at the beds', .2], table: ['Sit down to eat', .6], beds: ['Pick the garden', 1.2], bench: ['Use the workbench', .3], scope: ['Look through the telescope', .5], glass: ['Look into the glass', .4], wheel: ['Go to the wheel', .3], first: ['Look into the light', .4], up: ['Go back up to the ship', .1], grave: ['Read the stone', .3]}, needs = c => Object.entries(c).map(([g, n]) => T.many(g, n)).join(', '), waits = (r, s) => { const d = game.kin.time - r.t; return Number.isFinite(d) && d >= 0 && d < s ? Math.ceil((s - d) / 60) : 0; };
function use(d) { // the hatches and what stands in the rooms. True when it was one of those
  const h = game.ship, b = game.town.bag, r = d.s?.r; if (!Object.hasOwn(CAN, d.do)) return false; if (!r && d.do !== 'hatch' || !away?.ship || !h.on) return true;
  if (d.do === 'hatch') hatchBoard(d.s);
  if (d.do === 'bunk') bunkBoard();
  if (d.do === 'beds') { const m = waits(r, 180); if (m) toast(`Still growing. About ${m} more minute${m > 1 ? 's' : ''}`); else { r.t = game.kin.time; b.crops += 3; purse(); save(); toast('+' + T.many('crops', 3)); } }
  if (d.do === 'scope') board('The telescope', [el('p', {textContent: S.STARS[Math.floor(game.kin.time / 45) % S.STARS.length]})]);
  if (d.do === 'table') { const l = people.filter(p => p !== me && !p.bot && p.pos.z < -900), m = waits(r, 120); if (m) toast('Everybody is still full'); else if (b.meals < 1) toast('Bring a meal to share. The kitchen in the town makes them'); else { b.meals--; r.t = game.kin.time; for (const p of l) { K.feel(game.kin, p.name, me.name, 6, 'fed'); for (const o of l) if (o !== p) K.feel(game.kin, p.name, o.name, 3); } purse(); save(); toast(l.length ? 'One long table, stars in the window. Everybody aboard feels a little closer' : 'A quiet meal among the stars'); } }
  if (d.do === 'bench') { const c = T.RECIPES.find(c => c.id === 'tools'); board('The workbench', [el('p', {textContent: 'Everything has its own hook on the wall. Somebody cares about this place.'}), line('A tool needs', needs(c.needs)), line('In your bag', goodsIn(b).join(', ') || 'Nothing yet')], T.can(game.town, c) ? [['Make a tool', () => { if (T.craft(game.town, c)) { purse(); save(); toast('+' + T.many('tools', 1)); } use(d); }]] : []); }
  return true;
}
function hatchBoard(q) {
  const h = game.ship, b = game.town.bag, kind = k => { const c = S.COST[k], paid = Object.entries(c).every(([g, n]) => (b[g] || 0) >= n), lit = S.room4(h, k), e = el('button', {onclick: () => { if (!Object.entries(c).every(([g, n]) => (b[g] || 0) >= n) || !S.add(h, k, q.a, q.b)) return; for (const g in c) b[g] -= c[g]; purse(); save(); shut(); refit(); rise(me.pos, S.KINDS[k][1]); toast(S.KINDS[k][0] + ' built'); if (h.rooms.length === 4) chronicle(`${full(me.name)} built the first new room on the old ship.`); }}, el('b', {textContent: S.KINDS[k][0]}), el('small', {textContent: S.DOES[k] + '. ' + (lit ? 'Needs ' + needs(c) : 'Not enough power')})); e.disabled = !paid || !lit; return e; };
  board('A closed hatch', [el('p', {textContent: 'Stars on the other side, for now. What should be here instead?'}), line('Power', `${S.draw(h)} of ${S.power(h)} rooms`), line('In your bag', goodsIn(b).join(', ') || 'Nothing yet'), el('div', {className: 'plans'}, ...Object.keys(S.COST).map(kind))]);
}
function bunkBoard() {
  const h = game.ship, on = crewed(me.name); board('Living quarters', [line('People living aboard', h.crew.length ? h.crew.map(full).join(', ') : 'Nobody yet'), line('Beds', `${h.crew.length} of ${S.berths(h)} taken`), el('p', {className: 'quiet', textContent: 'Whoever moves aboard gives up their house on the island. It stays where it is, for somebody new. Talk to people to ask them.'})], [[on ? 'Move back to the island' : 'Live here yourself', () => moveBoard(me)]]);
}
function household(n) { // a couple and their children always move together
  const mate = K.partnerOf(game.kin, n), up = [n, ...(mate && NAMES.includes(mate) ? [mate] : [])]; return [...up, ...NAMES.filter(c => isKid(c) && !up.includes(c) && K.life(game.kin, c).parents.some(s => up.includes(K.split(s)[0])))];
}
function answer(p) { // would they live on the ship? [yes or no, what they say]
  const h = game.ship, l = household(p.name), mate = K.partnerOf(game.kin, p.name), like = K.bond(game.kin, p.name, me.name), cold = chilly(p.name), old = ['Kira', 'Shizuka'].includes(p.name), out = l.find(n => game.mayor.who === n || game.mayor.race?.stand.some(c => c.who === n));
  if (S.berths(h) - h.crew.length < l.length) return [false, `Where would we sleep? There aren’t enough beds up there.`]; if (out) return [false, out === p.name ? 'Not while the island counts on me. Ask me again when somebody else is mayor.' : `${full(out)} is needed down here. Ask again when somebody else is mayor.`];
  if (p !== me && mate !== me.name && like < (old ? 5 : /\b(stars?|space|sky|travel|explor|adventur|ship)/i.test(nature(p.name)) ? 18 : 30)) return [false, cold ? 'Live on a ship. With you around. No.' : 'My life is down here, and so are my friends. Maybe when I know you a little better.'];
  if (mate && mate !== me.name && p !== me && K.bond(game.kin, mate, me.name) < 0) return [false, `${full(mate)} won’t hear of it. And I’m not going without them.`];
  return [true, p.name === 'Kira' ? 'I’ve slept on that grass long enough. … Yes. Take me home.' : p.name === 'Shizuka' ? 'Somebody has to keep an eye on those seams. That’s the only reason. Don’t smile.' : cold ? 'Fine. It’s quieter up there, at least.' : 'Among the stars? With a window? Let me get my things.'];
}
function vacate(l) { for (const n of l) { const id = game.homes[n]?.body; if (id === undefined) continue; delete game.homes[n]; if (W.find(id) && !game.vacant.includes(id)) game.vacant.push(id); } }
function moveIn(l) { // the house stays behind for somebody else
  const h = game.ship; vacate(l); for (const n of l) { if (!crewed(n)) h.crew.push(n); if (!isKid(n)) { for (const k of ['job', 'kept', 'hunger']) delete game.town[k][n]; remember(n, null, 'I gave up my house on the island and live on the ship now.'); } const p = people.find(p => p.name === n); if (p) { p.packing = time.value + 5; p.chore = null; if (p.job) quit(p); } }
  chronicle(`${l.map(full).join(', ')} moved onto the old ship.`); toast(`${l.map(full).join(', ')} ${l.length > 1 ? 'live' : 'lives'} on the ship now`); doorplates(); save(); everyone();
}
function moveOut(l) { const e = empties()[0]; if (!l.some(homeOf)) { if (!e) return false; game.vacant = game.vacant.filter(id => id !== e.id); game.homes[l[0]] = {body: e.id}; } game.ship.crew = game.ship.crew.filter(n => !l.includes(n)); for (const n of l) { if (!isKid(n)) remember(n, null, 'I moved from the ship back to the island.'); const p = people.find(p => p.name === n); if (p) p.packing = time.value + 4; } chronicle(`${l.map(full).join(', ')} moved back to the island.`); toast(`${l.map(full).join(', ')} moved back to the island`); save(); everyone(); return true; }
function moveBoard(p) {
  const l = household(p.name), self = p === me, back = crewed(p.name), house = l.map(homeOf).find(Boolean); if (back) { if (!moveOut(l)) { toast('There’s no empty house on the island. One has to be free, or built, first'); return; } shut(); return; }
  board('Living on the ship', [line(l.length > 1 ? 'They would move together' : 'Who', l.map(full).join(', ')), line('House on the island', house ? 'Given up, for somebody new' : 'None'), line('Free beds aboard', String(Math.max(0, S.berths(game.ship) - game.ship.crew.length)))], [[self ? 'Move aboard' : `Ask ${full(p.name)}`, () => { const [yes, words] = answer(p); shut(); if (self) { if (!yes) return toast(words); } else { p.words = words; p.folded = false; p.say?.(); } if (yes) moveIn(l); }]]);
}
function berth() { for (let i = 0; i < 40; i++) { const [x, z] = S.middle(any(game.ship.rooms)), a = x + (Math.random() - .5) * 7, b = z + (Math.random() - .5) * 7; if (!ship.c.tiles.shut(a, b)) return [a, b]; } return ship.c.start; }
function shipDay(p) { // where somebody who lives aboard goes next
  const T = ship.c?.tiles, luck = Math.random(); let to = null, bed = null; if (!T) { p.wait = 2; return null; } if (luck < .25 && crewed(p.name)) to = bed = ship.c.berths[game.ship.crew.indexOf(p.name)] || null;
  else if (luck < .55) { const o = any(people.filter(o => o !== p && o !== me && o.pos.z < -900 && !o.goal)); if (o) { const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z); if (d > 3.4) { const k = 2.6 / d; to = [o.pos.x + (p.pos.x - o.pos.x) * k, o.pos.z + (p.pos.z - o.pos.z) * k]; if (T.shut(...to)) to = null; } } } to ||= berth();
  const way = walk.path(p.pos, ...to); if (!way) { p.wait = 2; return null; } if (bed) p.bed = way.at(-1); return way;
}
let handy = 200; function crewLife(dt) { // everybody is where they live, and now and then the people aboard build a room themselves
  const h = game.ship; if (!h.on || !me || picking) return; if (!ship.c) refit(); for (const p of people) { if (p === me || p.bot || p.job || p.following || visitors.includes(p) || p.packing > time.value || game.hero.party.includes(p.name)) continue; const up = p.pos.z < -900 && !Z.down(p.pos.z); if (!up && Z.down(p.pos.z) && !crewed(p.name)) { sendHome(p); continue; } if (up === crewed(p.name)) continue; if (up) { if (!visitors.includes(p)) sendHome(p); continue; } const [x, z] = berth(); p.pos.set(x, FLOOR, z); p.vel.set(0, 0, 0); p.goal = p.trip = p.bed = null; p.seeking = null; p.chore = null; p.sent = p.fighting = false; p.wait = 1; p.growT = -.4; p.root.position.copy(p.pos); }
  if ((handy -= dt) > 0) return; handy = 300 + Math.random() * 200; const l = h.crew.filter(n => !isKid(n) && n !== me.name && people.some(p => p.name === n)), s = game.town.stock; if (!l.length) return settleKira(); if (!game.selfbuild || s.wood < 6 || !$('board').hidden) { handy = 60; return; }
  const w = S.next(h); if (!w || !S.add(h, w.kind, w.a, w.b)) return; s.wood -= 4; refit(); save(); toast(`${full(any(l))} built ${/^[aeiou]/i.test(S.KINDS[w.kind][0]) ? 'an' : w.kind === 'quarters' ? 'new' : 'a'} ${low(S.KINDS[w.kind][0])} on the ship`);
}
function settleKira() { const p = people.find(p => p.name === 'Kira'); if (!p || p === me || isKid('Kira') || crewed('Kira') || p.job || game.hero.party.includes('Kira')) return; const l = household('Kira'); if (!l.includes(me.name) && answer(p)[0]) moveIn(l); } // nobody has to ask Kira twice

/* ---------- the story of the eight: its words are in saga.js ---------- */
const trusts = n => isKid(n) || game.quests.done.includes(n) || K.bond(game.kin, n, me.name) >= 20, asks = p => !p.bot && p !== me && !K.spark(game.kin, p.name) && Y.wants(game.saga, p.name);
function recall(p) { // one of the eight tells what they remember
  const s = game.saga, n = p.name; if (!asks(p)) return; if (!trusts(n)) { p.words = chilly(n) ? Y.LATER[0] : Y.LATER[1]; p.say?.(); return; }
  s.got.push(n); K.feel(game.kin, n, me.name, 4, 'chat'); if (!isKid(n)) remember(n, null, 'I told what I remember about the stars, for the old course on the ship.'); save(); everyone(); board('The old course', [says(n, '“' + Y.EIGHT[n][isKid(n) ? 'kid' : 'tell'] + '”'), line('Pieces of the course', `${s.got.length} of 8`), el('p', {className: 'quiet', textContent: Y.whole(s) ? 'That was the last piece. The chart on the bridge can be put together now.' : 'The chart on the bridge keeps every piece.'})]);
}
function courseChart() { // the chart on the bridge. Stars and the player bring their own pieces
  const s = game.saga, first = !s.on; s.on = true; const mine = Y.wants(s, me.name) && !isKid(me.name) ? me.name : null, up = Y.NAMES8.filter(n => Y.wants(s, n) && n !== me.name && !people.some(p => p.name === n)); if (isKid(me.name) && Y.wants(s, me.name)) s.got.push(me.name); if (mine) s.got.push(mine); s.got.push(...up); save(); everyone();
  if (Y.whole(s)) return board('The course', [el('p', {textContent: 'Eight pieces, one line. It doesn’t lead out to the stars. It leads down, around the edge of the sunset, to a side nobody on the island has ever seen. There’s a door there, as big as a town.'}), el('p', {textContent: 'And under the line, in small letters that keep changing, a distance. Not to the door. To the sun. It’s getting shorter.'}), ...pieces8()], [[s.there ? 'Go down to the Great Storage' : 'Take the ship down', () => { shut(); dark(goDown); }]]);
  board('The old course', [el('p', {textContent: first ? 'You ask the ship where it wants to go. Somebody locked a course into it once, and it has come apart in eight pieces. Next to each piece blinks a name. You know every one of them.' : 'A line across the dark, with gaps in it.'}), ...(mine ? [el('p', {className: 'tale', textContent: 'One of the names is yours, and all at once you remember. “' + Y.EIGHT[mine].tell + '”'})] : []), ...(up.length ? [el('p', {textContent: `${up.length > 1 ? 'Small stars settle' : 'A small star settles'} on the chart, right where ${up.map(n => full(n)).join(' and ')} would point.`})] : []), ...pieces8(), line('Still to ask', Y.NAMES8.filter(n => Y.wants(s, n)).map(full).join(', '))]);
}
const pieces8 = () => game.saga.got.map(n => el('p', {className: 'quiet', textContent: Y.EIGHT[n].fact}));
function heavens(dt) { const to = .078 * (1 + .9 * Y.swell(game.saga)); sunSize.value += (to - sunSize.value) * (1 - Math.exp(-dt * .5)); } // the sun over the island, as big as the story says

/* ---------- the Great Storage: its looks are in vault.js, its words in saga.js ---------- */
const GRAVES = [], awakeNow = n => K.flesh(game.kin, n), wokeOf = () => Y.NAMES8.filter(awakeNow), hallView = () => new Z.VaultView(away.c, scene, {names: Y.NAMES8, tint: TINTS, woke: wokeOf(), saved: !!game.saga.saved}), refresh = () => { if (away?.vault) { away.view.gone(); away.view = hallView(); } };
function goDown() { // from the bridge to the side of the world nobody sees
  if (!me || !Y.whole(game.saga)) return; if (away) { away.view.gone(); away = null; } letGo(); pick(null); const s = game.saga, c = Z.layout(Y.NAMES8), [x, z] = c.start, first = !s.there; s.there = true; wild.foes.forEach(f => { f.awake = false; }); wild.shots.length = 0; hall8.c = c; away = {vault: true, c, back: [old.at[0], old.at[1] + 3.6]}; away.view = hallView(); fray = {b: new X.Battle({}), y: () => FLOOR};
  me.pos.set(x, FLOOR, z); me.vel.set(0, 0, 0); me.goal = me.trip = null; me.root.position.copy(me.pos); visitors = []; for (const n of Y.NAMES8) { const p = people.find(p => p.name === n); if (!p || p === me || game.hero.party.includes(n) || K.spark(game.kin, n)) continue; quit(p); p.chore = null; p.seeking = null; p.asleep = 0; p.bed = null; const [bx, bz, sx] = c.beds[n]; p.pos.set(sx * .8, FLOOR, bz); p.vel.set(0, 0, 0); p.goal = p.trip = null; p.folded = true; p.root.position.copy(p.pos); p.heading = bx > 0 ? Math.PI / 2 : -Math.PI / 2; visitors.push(p); }
  for (const p of comrades()) { p.resting = 0; p.folded = true; } gather(); cam.at.set(x, FLOOR + 1.9, z); cam.yaw = 0; scenery(false); sun.color.set('#ff9a5c'); sun.intensity = s.saved ? 1.1 : 2.6; save(); everyone();
  if (first) { chronicle(`${full(me.name)} took the ship down and found the Great Storage.`); then = () => board('What it’s for', [el('p', {textContent: 'The old light in the middle is the First Light. It has been dreaming the islands all this time: the houses, the sea, and everybody who was ever born there. It dreamed them so well that they became real, in every way but one.'}), el('p', {textContent: 'The islands aren’t under a sunset. They’re on a ship, and the ship has been falling into that sun since somebody pressed a button. The wheel at the window could turn it. It only answers to a warm hand.'}), el('p', {className: 'quiet', textContent: 'Nobody has to do this. But somebody would have to want to.'})]); board('The Great Storage', [el('p', {textContent: 'The door is as big as a town, and it opens as if it had been waiting. Behind it is a quiet hall with eight tall glasses. In each of them somebody is asleep, warm and breathing.'}), el('p', {textContent: 'You know all eight. Kira. Lysandra. Julius. Shizuka. Jimbo. MaryAnn. Mike. Steven.'}), el('p', {textContent: 'And in the window, from edge to edge, the sun.'})], [['Go on', shut]]); }
}
const FEEL = ['I keep touching things. Grass. Walls. Soup, once. Don’t laugh.', 'My feet hurt. It’s wonderful.', 'Feel how warm the sun is? No, sorry. That was rude. I’ll describe it to you.', 'I sneezed this morning. I thought I’d broken something.'], WISH = ['You know what I’d give for one real handshake? Everything but the ball.', 'Those two? Bumping glass, if you ask me. That’s what we call it. Don’t look so innocent.', 'I leaned against somebody’s capsule once. Clink. That’s as close as it gets around here.', 'People hold hands in songs. What do you think that’s like? Not the glass part. The other part.']; // what grown-ups miss, and never where a child can hear it
const hall8 = {c: null}, TINTS = Object.fromEntries(CAST.slice(0, 8).map(c => [c[0], c[1]]));
function below(dt) { // while the player is in the Great Storage
  away.view.tick(dt, camera); for (const p of [...visitors]) if (p === me || !people.includes(p) || game.hero.party.includes(p.name)) { visitors.splice(visitors.indexOf(p), 1); if (p === me) p.fighting = p.following = false; }
  for (const n of Y.NAMES8) { const p = people.find(p => p.name === n); if (p && p !== me && !visitors.includes(p) && !game.hero.party.includes(n) && !K.spark(game.kin, n)) { if (!Z.down(p.pos.z)) { const [, bz, sx] = away.c.beds[n]; p.pos.set(sx * .8, FLOOR, bz); p.vel.set(0, 0, 0); p.root.position.copy(p.pos); } quit(p); p.goal = p.trip = null; p.seeking = null; p.asleep = 0; visitors.push(p); } }
  for (const p of visitors) { p.fighting = p.following = true; p.chore = null; p.bed = null; p.wait = 1; const [bx, bz, sx] = away.c.beds[p.name], x = sx * .8, d = Math.hypot(x - p.pos.x, bz - p.pos.z); if (d > 1) { const [a, b] = around(p, x, bz); p.goal = new V3(a, 0, b); p.sent = true; } else { p.goal = null; p.sent = false; p.facing = p.near ? me.pos : new V3(bx, 0, bz); p.greeting = .3; } }
}
function goUp() { for (const p of visitors) p.fighting = p.following = false; const l = visitors; visitors = []; away.view.gone(); away = null; for (const p of l) if (!crewed(p.name) && !game.hero.party.includes(p.name)) sendHome(p); goAboard(); }
const PLAIN = 'Waking can’t be undone. It means a body of their own, warm hands, and one life of about four hours of play. No star, no coming back, and a grave on the island at the end. Everybody they love stays who they are.';
function glassBoard(n) { // one of the eight, in front of the glass where they sleep
  const s = game.saga, k = game.kin, self = n === me.name, p = people.find(p => p.name === n), star = !p && k.stars.includes(n), was = k.graves.some(g => K.split(g.s)[0] === n);
  if (awakeNow(n) || was) return board('An empty glass', [el('p', {textContent: was ? `${n} slept here once, and woke, and lived. Somebody has put a flower in the glass.` : self ? 'Yours. There’s still a handprint on the inside. It fits.' : `${full(n)} climbed out of here. There’s a handprint on the inside, and it’s still a little warm.`})]); if (!p && !star) return board('A glass', [el('p', {textContent: 'The light inside is too dim to see who it is.'})]);
  if (star) return board(`${n}’s glass`, [el('p', {textContent: `${n} is asleep in there. In front of the glass hangs a small star, quite still, looking at its own face.`}), el('p', {className: 'quiet', textContent: PLAIN})], [['Ask the star', () => { const alone = !s.saved && !Y.NAMES8.some(o => people.some(p => p.name === o && !isKid(o))); if (alone || s.saved && Y.chooses(n, {life: full(n), like: 0, me: awakeNow(me.name), mate: null, light: 0})) wakeUp8(n); else board(`${n}’s glass`, [el('p', {textContent: s.saved ? 'The star touches the glass once, lightly, and rises again. It would rather come back as a child, under the sunset.' : 'The star flickers. Not yet, it seems to say. There are others to ask first.'})]); }]]);
  if (isKid(n)) return board(`${n}’s glass`, [el('p', {textContent: self ? 'That’s you, only taller. You put your nose against the glass. Growing up comes first.' : `${full(n)} is standing on tiptoe to look inside. “I look so old,” says ${n}.`}), el('p', {className: 'quiet', textContent: 'This isn’t a choice for a child. The glass will wait.'})]);
  if (self) return board('Your glass', [el('p', {textContent: 'It’s you. The same face, only quieter, and breathing. You have never seen yourself breathe.'}), el('p', {textContent: s.saved ? 'There’s no hurry any more. This one is only for you.' : 'The wheel needs a warm hand. It could be this one.'}), el('p', {className: 'quiet', textContent: PLAIN.replace('It means a body of their own', 'It means a body of your own').replace('Everybody they love', 'Everybody you love')})], [['Wake up for real', () => board('Are you sure?', [el('p', {textContent: 'One life, and then no more after it. Nobody will think less of you if you stay.'})], [['Yes, wake me', () => wakeUp8(n)]])]]);
  board(`${n}’s glass`, [el('p', {textContent: `${full(n)} stands in front of the glass for a while. Same face on both sides. Only one of them is breathing.`}), el('p', {className: 'quiet', textContent: PLAIN})], [[s.saved ? `Ask what ${n} wants` : `Ask ${n} to wake`, () => askGlass(n)]]);
}
function askGlass(n) { // everybody decides for themselves
  const s = game.saga, k = game.kin, like = K.bond(k, n, me.name), mate = K.partnerOf(k, n), kids = K.children(k, full(n)).filter(c => K.alive(k, c) && k.lives[c].woke === null).length, w = Y.CHOICE[n]; if (K.life(k, n).due !== null) return board(`${n}’s glass`, [says(n, 'Not now. There’s a little one on the way.')]);
  const yes = s.saved ? Y.chooses(n, {life: full(n), like, me: awakeNow(me.name), mate: mate ? (awakeNow(mate) ? 'awake' : 'light') : null, light: kids}) : like >= 40 || mate === me.name; board(`${n}’s glass`, [says(n, '“' + w[s.saved ? (yes ? 'wake' : 'stay') : yes ? 'yes' : 'no'] + '”'), ...(yes ? [] : [el('p', {className: 'quiet', textContent: s.saved ? `${n} has chosen the light, and it’s a real choice. It can change, as people do.` : 'Nobody is forced. A friend might say yes. You can also ask somebody else, or play as one of the eight and go yourself.'})])], yes ? [['Open the glass', () => wakeUp8(n)]] : []);
}
function wakeUp8(n) { // the glass opens. The first thing somebody does with a real hand is hold another
  const k = game.kin, star = k.stars.includes(n), old8 = full(n); if (awakeNow(n) || !K.wake(k, n)) return; const m = mind(n);
  if (star) { const e = resting[n]; delete resting[n]; if (e) { CAST.push(e); NAMES.push(n); } if (lights[n]) { scene.remove(lights[n].m); lights[n].m.geometry.dispose(); lights[n].m.material.dispose(); delete lights[n]; } k.is[n] ||= BORN[n]; tiles(); bring(n).then(p => { const b = away?.vault && away.c.beds[n]; if (b) { p.pos.set(b[2] * .8, FLOOR, b[1]); p.root.position.copy(p.pos); visitors.push(p); } }).catch(e => console.error(e)); }
  m.self.memories = [...m.self.memories, 'I woke up in my own body in the Great Storage. I can feel things now. I have one life.'].slice(-14); chronicle(`${full(n)} woke in the Great Storage, in a body of their own.`); const love = K.partnerOf(k, n), hold = n === me.name ? [love, ...Y.NAMES8].find(o => o && o !== n && people.some(p => p.name === o)) : love || me.name, both = hold && awakeNow(hold), you = n === me.name;
  save(); refresh(); sharpen(); everyone(); const h = hold === me.name ? 'your' : full(hold || 'nobody') + '’s'; board(you ? 'You wake up' : `${n} wakes up`, [el('p', {textContent: you ? 'Cold first. Then loud: your own heart, going like a drum in a small room. The glass slides open and you’re standing on the floor, on two feet, with no light around you at all.' : `The glass slides open. ${full(n)} coughs, laughs at the cough, and takes one step, barefoot, on two real feet. No light around them at all.`}),
    el('p', {textContent: hold ? (both ? `The first thing ${you ? 'you do is' : n + ' does is'} reach for ${h} hand. Skin on skin. Nobody says anything for a while.` : `The first thing ${you ? 'you do is' : n + ' does is'} reach for ${h} hand. It meets glass. ${you ? 'You leave your' : n + ' leaves the'} palm there anyway, and the glass fogs up around it, and it’s the closest thing to touch that either of ${hold === me.name || you ? 'you' : 'them'} has ever had.`) : 'The first thing you do is hold your own hand, to see what it’s like.'}), ...(!game.saga.saved ? [el('p', {className: 'quiet', textContent: 'The wheel is at the window.'})] : [])]);
}
function wheelBoard() {
  const s = game.saga; if (s.saved) return board('The wheel', [el('p', {textContent: `${s.saved} turned it. The sun is small now and off to one side, where a sun should be, and the stars have come back.`})]); const l = [...(awakeNow(me.name) ? [me.name] : []), ...wokeOf().filter(n => n !== me.name && people.some(p => p.name === n && (visitors.includes(p) || game.hero.party.includes(n))))].filter(n => !isKid(n)), warm = l[0];
  if (!warm) return board('The wheel', [el('p', {textContent: 'A plain wooden wheel, worn smooth by somebody’s hands. You take hold of it, and glass clicks against wood. It doesn’t even notice you.'}), el('p', {className: 'quiet', textContent: 'It needs a warm hand. One of the eight would have to wake.'})]);
  board('The wheel', [el('p', {textContent: warm === me.name ? 'You put both hands on the wood. It’s warm. No, you are.' : `${full(warm)} puts both hands on the wood, and the whole hall holds its breath.`})], [[warm === me.name ? 'Turn the ship around' : `Turn it, ${warm}`, () => { s.saved = full(warm); save(); sun.intensity = 1.1; away.view.s.saved = true; for (const o of adults()) if (o !== warm) { K.feel(game.kin, o, warm, 25, 'quest'); remember(o, null, `${full(warm)} woke up and turned the ship away from the sun, and saved us all.`); } chronicle(`${full(warm)} turned the ship away from the sun and saved everybody.`); everyone(); const c = Y.CHOICE[warm];
    then = () => board('Safe', [el('p', {textContent: 'One by one, and then all at once, the stars come back.'}), el('p', {textContent: 'The light in the middle of the hall burns steady for the first time in anybody’s memory. It will go on dreaming for as long as somebody looks after it.'}), el('p', {textContent: 'Nobody has to wake now. And everybody may. The eight can each choose for themselves, in front of their own glass.'}), el('p', {className: 'quiet', textContent: 'When you feel the choosing is done, go to the First Light.'})]);
    board('The wheel turns', [el('p', {textContent: c ? c.turn : `${warm} turns the wheel.`}), el('p', {textContent: 'Something very big, and very far below your feet, begins to lean the other way. The window slides. The sun goes with it, slowly, sulking, like somebody leaving a party.'})], [['Go on', shut]]); }]]);
}
function firstBoard() { // the old light, and the end of the story, which depends on who woke
  const s = game.saga, l = Y.NAMES8.filter(n => awakeNow(n) || game.kin.graves.some(g => K.split(g.s)[0] === n)), n = shelf().length; if (!s.saved) return board('The First Light', [el('p', {textContent: 'It’s smaller than you thought. It hums. Close up you can see the islands in it, tiny and golden, with everybody you know going about their day.'}), el('p', {className: 'quiet', textContent: 'One side of it is scorched, the side that faces the window.'})]); if (!s.ended) return board('The First Light', [el('p', {textContent: 'It has room again. It’s looking for something to dream next.'}), line('Awake', l.length ? l.join(', ') : 'Nobody'), line('Still dreaming', Y.NAMES8.filter(n => !l.includes(n)).join(', ') || 'Nobody')], [['The choosing is done', () => { s.ended = true; save(); ending(true); }]]);
  ending(false); function ending(news) { const all = l.length === 8, one = l.length < 2; if (news) chronicle(all ? 'All eight woke, and the light dreamed on without them.' : one ? `Only ${s.saved} woke, so that everybody else could go on dreaming.` : `${l.length} of the eight woke, and the others stayed in the light.`);
    board(all ? 'Eight empty glasses' : one ? 'One pair of hands' : 'Both sides of the glass', [el('p', {textContent: all ? 'All eight of them are awake. They walk on the grass they used to roll over, and complain about their feet, and can’t stop touching things. In the evenings they sit with the children of light, who never slept in any glass and never needed to, and whose laughter is exactly as loud.' : one ? `One of the eight chose a single life so that nobody else had to. ${s.saved} walks the island now, leaving footprints. Everybody else glows a little brighter when they pass, and nobody ever has to ask why.` : `Some woke and some stayed, and it turned out not to be a wall between them. ${l.join(', ').replace(/, ([^,]*)$/, ' and $1')} leave footprints now. The others leave light. They still eat at the same table.`}), el('p', {textContent: `And the First Light found something new to dream. It reached for your 3D Library${n > 1 ? `, all ${n} shapes of it,` : ''} and held the first one up, a single cube, and thought about it for a long time. Then it began.`}), el('p', {className: 'quiet', textContent: 'The story is told. Life on the island goes on, for as long as you like.'})]); }
}
function laid(who) { // a woken life ends gently, and somebody puts up a stone
  const p = people.find(p => p.name === who), was = full(who), life = K.life(game.kin, who), mate = K.partnerOf(game.kin, who), house = game.homes[who]?.body, kin = [...life.parents, ...K.children(game.kin, was)].filter(s => K.alive(game.kin, s)).map(s => K.split(s)[0]); for (const n of kin) remember(n, null, `${was} lived a whole life and died. We put up a stone on the island.`); if (mate) remember(mate, `${was} and I are a couple now.`, `${was} was dear to me. I hold on to what their hand felt like.`);
  K.bury(game.kin, who); game.ship.crew = game.ship.crew.filter(n => n !== who); T.leave(game.town, who); unseat(who); delete game.homes[who]; if (house && W.find(house)) { if (mate && !homeOf(mate) && !crewed(mate)) game.homes[mate] = {body: house}; else game.vacant.push(house); } for (const n in game.minds) delete game.minds[n].self.feelings[who]; delete game.minds[who]; delete game.echo[who]; visitors = visitors.filter(o => o !== p); if (p) { farewell(p); p.box = null; } rest(who); plates[who]?.remove(); delete plates[who]; tiles(); stones(); save(); everyone(); chronicle(`${was} was laid to rest on the island, after one whole life.`); toast(`${was} has passed away, after one whole life. There’s a stone for them on the island`);
}
function stones() { // the graveyard, on level ground where nobody has built
  const l = game.kin.graves; for (const g of GRAVES.splice(0)) { scene.remove(g.m); g.m.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); } if (!l.length) return; const free = (x, z) => { const y = ground(x, z); return y > .7 && y < 5 && !wary(x, z) && game.items.every(i => Math.hypot(i.x * U - x, i.z * U - z) > 4) && !walk.blocked(x, y, z); }, [px, pz] = Z.PLOT.find(([x, z]) => free(x, z) && free(x + 2.2, z)) || Z.PLOT[0]; let i = 0; for (let k = 0; i < l.length && k < 200; k++) { const x = px + (k % 5 - 2) * 2.3, z = pz + Math.floor(k / 5) * 2.8; if (k < 120 && !free(x, z)) continue; GRAVES.push({x, z, g: l[i], m: Z.stone(scene, x, ground(x, z) - .05, z, i)}); i++; }
}
function graveBoard(g) { const n = K.split(g.s)[0], mins = Math.max(1, Math.round((game.kin.time - g.t) / 60)); board(g.s, [el('p', {textContent: game.saga.saved === g.s ? 'Turned the ship around, so that everybody else could go on.' : 'Woke up, and lived.'}), ...(g.by ? [line('Loved', g.by)] : []), ...(K.children(game.kin, g.s).length ? [line('Remembered by', K.children(game.kin, g.s).filter(s => K.alive(game.kin, s)).join(', ') || 'The whole island')] : []), el('p', {className: 'quiet', textContent: `Laid to rest ${mins} minute${mins === 1 ? '' : 's'} ago. Somebody keeps bringing fresh flowers.`})]); }

/* ---------- choosing who to play ---------- */
let picking = false;
function choosing(on) {
  picking = on; $('pick').hidden = !on; document.body.classList.toggle('picking', on); $('nope').hidden = !me; keys.clear(); if (!on) return canvas.focus();
  letGo(); pick(null); $('self').hidden = true; if (!$('menu').hidden) $('more').click(); const best = [me?.name, game.me, 'Kira'].find(n => NAMES.includes(n)) || NAMES[0];
  tiles(); for (const b of $('cast').children) if (b.dataset.name) b.setAttribute('aria-pressed', b.dataset.name === best); $('note').textContent = me ? 'You play all of them. The others carry on by themselves until you switch again.' : 'You play all of them, not just one. Start with anybody, and switch whenever you like: Options, then “Change character”.'; ($('cast').querySelector('[aria-pressed=true]') || $('cast').firstChild).focus({preventScroll: true});
}
let choice = 0;
async function become(name) {
  const mine = ++choice; if (!people.some(p => p.name === name)) $('note').textContent = name + ' is beaming in…'; let p;
  try { p = await bring(name); } catch (e) { console.error(e); if (mine === choice) $('note').textContent = name + ' could not load. Check your connection and try again.'; return; }
  if (mine !== choice) return; const first = !me; me?.play(false); me = p; quit(p); p.play(true); $('self').hidden = true; sharpen(); p.greeting = 0; if (first) { cam.yaw = wrap(cam.yaw); zoomTo = 13; } game.me = name; save(); choosing(false); awake();
}
function tiles() {
  const was = $('cast').querySelector('[aria-pressed=true]')?.dataset.name; if ($('cast').children.length === CAST.length + 1 && CAST.every(([n], i) => { const b = $('cast').children[i]; return b.dataset.name === n && b.firstChild.src === (FACES[n] || BLANK) && b.lastChild.textContent === full(n); })) return;
  $('cast').replaceChildren(...CAST.map(([name, tint]) => { const b = el('button', {onclick: () => become(name)}, el('img', {src: FACES[name] || BLANK, alt: ''}), el('span', {textContent: full(name)})); b.dataset.name = name; b.setAttribute('aria-pressed', name === was); b.style.setProperty('--tint', tint); return b; }), el('button', {className: 'new', onclick: () => making(true)}, el('b', {textContent: '+'}), el('span', {textContent: phone ? 'Create' : 'Create someone'})));
}
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

/* ---------- making somebody new ---------- */
const FULL = 20, room = () => { for (let i = 0; i < 60; i++) { const a = Math.random() * 6.28, r = 3 + Math.random() * 9 + i * .2, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!walk.blocked(x, walk.floor(x, 3, z), z)) return [x, z]; } return [0, 0]; };
const coatOf = L.coat, num = (v, lo, hi, or) => typeof v === 'number' && Number.isFinite(v) ? clamp(v, lo, hi) : or;
const enlist = c => { CAST.push([c.name, c.tint, ...room(), c]); NAMES.push(c.name); };
function casting() { // people the player made, read back from the save and checked like everything else from outside
  const raw = Array.isArray(game.cast) ? game.cast : []; game.cast = [];
  for (const c of raw.slice(0, FULL + 12)) { if (!c || typeof c.name !== 'string' || C.okName(c.name, NAMES) || NAMES.length >= FULL + 12) continue; const q = {name: c.name, tint: /^#[0-9a-f]{6}$/.test(c.tint) ? c.tint : '#5fb4ff', about: M.plain(c.about, 400)}; if (c.from !== undefined) { if (!LOOKS.includes(c.from) && !C.hasArt(c.from)) continue; Object.assign(q, {from: c.from, hue: num(c.hue, -3.15, 3.15, 0), dye: /^#[0-9a-f]{6}$/.test(c.dye) ? c.dye : null, tall: num(c.tall, .8, 1.06, 1)}); if (L.coat(c.coat)) q.coat = L.coat(c.coat); } if (L.coat(c.own)) q.own = L.coat(c.own); game.cast.push(q); enlist(q); }
}
const taken = () => [...NAMES, ...Object.keys(resting), ...R.ROBOTS.map(r => r.name)], queue4 = () => { const t = new Set(taken().map(n => n.toLowerCase())); return RO.list.filter(p => !t.has(p.name.toLowerCase())); }; // on the waiting list and not here
async function welcome(c, art, left, stay) { // stay: the panel stays open for the next one
  if (NAMES.length >= FULL) throw Object.assign(new Error(`The island holds ${FULL} people for now. Remove somebody you made first.`), {told: true});
  if (!c.from) try { C.keepArt(c.name, art, left); } catch (e) { C.dropArt(c.name); throw Object.assign(new Error('This browser has no room left to save another character.'), {told: true}); }
  const q = {name: c.name, tint: c.tint, about: M.plain(c.about, 400), ...(c.from ? {from: c.from, hue: 0, dye: null, tall: c.tall, coat: c.coat || undefined} : {})}; game.cast.push(q); enlist(q); K.arrive(game.kin, c.name); graft(q); if (c.sex || sexed(q)) game.kin.is[c.name] = c.sex || sexed(q); save(); if (!stay) making(false); else tiles(); chronicle(full(c.name) + ' beamed in for the first time.'); toast(full(c.name) + ' is beaming in');
  const p = await bring(c.name); if (me) { me.pos.y < 3 && p.pos.set(me.pos.x, me.pos.y, me.pos.z); const [x, z] = near(me.pos); p.pos.set(x, walk.floor(x, me.pos.y + 1, z), z); p.root.position.copy(p.pos); }
}
const near = at => { for (let i = 0; i < 24; i++) { const a = cam.yaw + i * .6, r = 3.4 + i * .1, x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r; if (!walk.blocked(x, at.y, z)) return [x, z]; } return room(); };
function farewell(p) { if (asking?.p === p) asking.stop.abort(); quit(p); if (spoken === p) spoken = null; if (selfOf === p) $('self').hidden = true; p.gone(); }
function dismiss(name) { // somebody the player made leaves for good
  if (me?.name === name) return toast('You’re playing ' + name + ' right now. Change character first'); const p = people.find(p => p.name === name);
  K.part(game.kin, name, false); game.ship.crew = game.ship.crew.filter(n => n !== name); T.leave(game.town, name); unseat(name); if (p) farewell(p); plates[name]?.remove(); delete plates[name];
  const looks = game.cast.find(c => c.name === name)?.from || name, home = game.homes[name]?.body; if (home && W.find(home)) game.vacant.push(home); game.cast = game.cast.filter(c => c.name !== name); if (!LOOKS.includes(looks) && !game.cast.some(c => c.name === looks || c.from === looks)) C.dropArt(looks);
  CAST.splice(CAST.findIndex(c => c[0] === name), 1); NAMES.splice(NAMES.indexOf(name), 1); delete coming[name]; delete FACES[name]; delete game.minds[name]; delete game.homes[name]; if (game.me === name) delete game.me; delete game.looks[name]; tiles(); save(); toast(name + ' has left the island');
}
/* ---------- names, and who is who. Nobody arrives from elsewhere: new people are born here, to families that go back to the eight ---------- */
const CALLED = [['Nora', 'Ines', 'Ruby', 'Odette', 'Maya', 'Sana', 'Willa', 'Freya', 'Lena', 'Priya', 'Anouk', 'Zadie', 'Greta', 'Pearl', 'Noemi', 'Iris', 'Thea', 'Juno'], ['Theo', 'Caspian', 'Emil', 'Felix', 'Bruno', 'Hugo', 'Dario', 'Oskar', 'Tomas', 'Gus', 'Silas', 'Rowan', 'Elio', 'Idris', 'Lars', 'Otis', 'Milo', 'Arlo']], BORN = {Kira: 'w', Lysandra: 'w', Shizuka: 'w', MaryAnn: 'w', Julius: 'm', Jimbo: 'm', Mike: 'm', Steven: 'm'}; // a first guess, which the player can change under Self
const sexed = c => (c.from && (K.sexOf(game.kin, c.from) || BORN[c.from])) || (/\b(she|her|woman|lady|girl|queen|mother|grandmother|sister|wife|witch|princess)\b/i.test(c.about) ? 'w' : /\b(he|his|him|man|guy|boy|king|father|grandfather|brother|husband|beard|bearded|wizard|prince)\b/i.test(c.about) ? 'm' : null);
const any = l => l[Math.floor(Math.random() * l.length)], DYES = ['#7fb2d9', '#d98a7f', '#8fc58a', '#d9bf6a', '#b08fd0', '#e3a0b8', '#6fc2b8', '#c9c4b8'], GLOWS = ['#5fb4ff', '#4fe0d0', '#9ff08a', '#ffb84f', '#ff9468', '#ff9ec4', '#b79bff'];
const freeName = sex => { const l = [...CALLED[sex === 'w' ? 0 : 1], ...CALLED.flat()].filter((n, i, all) => i < 18 || all.slice(0, 18).every(q => C.okName(q, NAMES))).filter(n => !C.okName(n, NAMES) && !resting[n] && !RO.find(n)); return l.length ? any(l) : null; };
function enlarge(id) { // swap a one-room home for one with rooms and beds, only when the player asks
  if (!canShape() || !canCarve()) return toast('Homes unlock with carving and shapes. Kira’s goals get you there');
  const h = houseAt(id, null), p = people.filter(p => p !== me && !p.bot && !p.job && asking?.p !== p && !isKid(p.name)).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0]; if (!h || !me) return; if (!p) return toast('Everyone is busy right now');
  begin(p, {steps: [{act: 'home', old: id, at: null, walls: null, roof: null, top: null}], pieces: 1, done: 'More room for everyone.'}, me.name); const o = ownerOf(id); toast(`${full(p.name)} is making ${o ? full(o) + '’s home' : 'the empty home'} bigger`);
}
$('enlarge').onclick = () => { const h = houses().filter(small).sort((a, b) => Math.hypot(a.x * U - me.pos.x, a.z * U - me.pos.z) - Math.hypot(b.x * U - me.pos.x, b.z * U - me.pos.z))[0]; if (!h) return toast('Every home here already has rooms and beds'); if (!$('menu').hidden) $('more').click(); enlarge(h.id); };
$('selfbig').onclick = () => { const h = lodge(selfOf.name); $('self').hidden = true; if (h) enlarge(h.id); };
$('homestead').onclick = () => { // no Claude needed: whoever is closest builds it
  if (!canShape() || !canCarve()) return toast('Homes unlock with carving and shapes. Kira’s goals get you there'); if (houses().length >= 16) return toast('There is no room for another home'); if (empties().length > 1) return toast('Two homes already stand empty. They are waiting for the next families');
  const p = people.filter(p => p !== me && !p.bot && !p.job && asking?.p !== p && !isKid(p.name)).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0]; if (!p) return toast('Everyone is busy right now'); if (!$('menu').hidden) $('more').click();
  begin(p, {steps: [{act: 'home', who: 'newcomer', at: null, walls: null, roof: null, top: null}], pieces: 1, done: 'There. Somebody will need it sooner than they think.'}, me.name); toast(full(p.name) + ' is on it');
};

const openStudio = C.studio({$, el, toast, taken, add: welcome, wait: {...RO, list: queue4, all: () => RO.list, family: () => [...EIGHT, ...NAMES.filter(n => !EIGHT.includes(n) && !isKid(n))], known: l => l.map(n => [...EIGHT, ...NAMES].find(o => o.toLowerCase() === n.toLowerCase()) || n)}, mine: () => game.cast.map(c => c.name), remove: dismiss, close: edit => edit ? restyled() : making(false), L, looks: {
  people: () => NAMES.filter(n => !isKid(n)), of: lookOf, change: restyle, drawn: n => L.DRAWN[n] || game.cast.find(c => c.name === n)?.own || arts[n] && null, sex: n => K.sexOf(game.kin, n) || BORN[n] || null,
  bases: () => figures().map(n => [n, ORIG[n] || BLANK]), any: s => { const l = figures().filter(n => !s || (BORN[n] || K.sexOf(game.kin, n)) === s); return any(l.length ? l : LOOKS); },
  mix(a, b, s) { const l = [a, b].filter(n => !s || K.sexOf(game.kin, n) === s), from = l.length ? lookOf(any(l)).from : any(LOOKS.filter(n => BORN[n] === s)); return {base: from, coat: L.mix(colors(a), colors(b))}; },
  async view(n, coat) { const a = await artOf(n); a.uses ||= 0; await a.find(); return [0, 2, 4].map(v => figure(a, v, coat)); },
  makers: () => voices?.draw || [], // who can draw a new person here: [{name, label, draw({prompt, image})}]
  async sheet(names) { const [c, x] = (c => [c, c.getContext('2d')])(el('canvas', {width: 1600, height: 900})); x.fillStyle = '#00ff00'; x.fillRect(0, 0, 1600, 900); x.imageSmoothingQuality = 'high'; const H1 = 900 / names.length; for (const [j, n] of names.entries()) { const o = lookOf(n), a = await artOf(o.from); if (o.coat) await a.find(); for (let v = 0; v < 5; v++) { const f = figure(a, v, o.coat), h = H1 - 20, w = f.width * h / f.height; x.drawImage(f, 160 + v * 320 - w / 2, j * H1 + 10, w, h); } }
    return new Promise(ok => c.toBlob(ok, 'image/png')); },
  async save(names) { const file = names.join(' and ') + '.png', data = await this.sheet(names), files = await savers; if (files) { try { await files.save({filename: file, data}); toast(file + ' saved'); } catch (e) { if (e?.code !== 'declined') throw e; } } else { const a = el('a', {href: URL.createObjectURL(data), download: file}); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } },
}});
const figures = () => [...LOOKS, ...game.cast.filter(c => !c.from).map(c => c.name)]; // every drawing there is
function restyled() { $('create').hidden = true; canvas.focus(); }
function making(on) { $('create').hidden = !on; $('pick').hidden = on || !picking; if (on) { if (!picking) choosing(true); $('pick').hidden = true; openStudio(); } else if (picking && me) choosing(false); else if (picking) choosing(true); }
$('newone').onclick = () => making(true); $('selflook').onclick = () => { $('self').hidden = true; $('create').hidden = false; openStudio(selfOf.name); };
$('nope').onclick = () => choosing(false); $('swap').onclick = () => choosing(true);
// say so when the keyboard is typing somewhere else on the page instead of steering
const awake = () => { $('wake').hidden = phone || !me || picking || document.hasFocus(); };
addEventListener('focus', awake); addEventListener('blur', awake); $('wake').onclick = () => { window.focus(); canvas.focus(); $('wake').hidden = true; };

/* ---------- speech bubbles ---------- */
const NEAR = 5.2, chatAt = new V3(); let spoken = null; // spoken: whose bubble is open
const NAMES = CAST.map(c => c[0]); let claude = null, voices = null, asking = null; /* voices: the download version's own connections, {claude, grok, gpt, gemini, draw}, or null on the web */ // claude: the page's way to ask Claude, or null when this visitor has none
const mind = name => game.minds[name] ||= {level: name === 'Kira' || R.robot(name)?.voice && !NAMES.includes(name) ? 1 : 0, team: !!R.robot(name)?.voice && !NAMES.includes(name), self: M.cleanSelf({}, NAMES, name), recent: []};
const talker = name => { const v = !NAMES.includes(name) && R.robot(name)?.voice; return v ? voices ? voices[v] || null : v === 'claude' ? claude : null : claude; }; // who speaks for them, or null for written lines
const level = name => talker(name) ? mind(name).level : 0, payer = () => voices ? 'your own key' : 'your own Claude plan';
function sharpen() { for (const p of people) p.want = p === me || p.bot || K.flesh(game.kin, p.name) ? 1 : p.actual && level(p.name) ? Math.min(p.actual, M.LEVELS[level(p.name)].sharp) : M.LEVELS[level(p.name)].sharp; } // blocky while asleep, sharper with a stronger model
const owed = () => Object.values(game.minds).reduce((s, m) => s + (m.owe ? M.PRICE[m.level] : 0), 0), afford = l => game.town.bag.coins - owed() >= M.PRICE[l]; // coins promised to somebody can't be promised twice
function settle(p, m, l, tier) { // the first real answer pays for the mind behind it. A lighter model than promised costs nothing
  if (!m.owe || l !== M.LEVELS[m.level] || m.level === 2 && tier && tier !== l.tier) return; const n = M.PRICE[m.level]; delete m.owe; game.town.bag.coins = Math.max(0, game.town.bag.coins - n); purse(); toast(`${full(p.name)} is ${m.level === 2 ? 'sharper than ever' : 'awake'}: ${n} coins`);
}
function setLevel(p, l, line) { if (!afford(l)) return p.say(); mind(p.name).level = l; mind(p.name).owe = true; p.actual = 0; p.growT = calm ? 9 : -.1; p.words = line; sharpen(); save(); p.say(); }
function bubble(p) {
  const btn = (t, f, className = '') => el('button', {textContent: t, onclick: f, className}), text = el('p'), more = btn('Go on', () => { p.line++; p.words = ''; if (!p.bot) K.feel(game.kin, p.name, me.name, 1, 'talk'); say(); }), fold = btn('–', () => { p.folded = true; }, 'fold'); fold.title = 'Collapse';
  fold.setAttribute('aria-label', 'Collapse what ' + p.name + ' says'); const title = el('b', {textContent: full(p.name)});
  const chip = btn(full(p.name) + ' …', () => { p.folded = false; spoken = p; say(); }, 'chip'), write = btn('Write', () => { screen4.fold('chat', false); if (screen4.chat.choose(p.name)) $('chatbox').focus(); }, 'write'); chip.setAttribute('aria-label', 'Open what ' + p.name + ' says'); write.title = 'Write to ' + p.name + ' in the chat'; // only shown with bubbles off, when the box to type in is hidden
  const wakeUp = btn(`Wake up (${M.PRICE[1]} coins)`, () => setLevel(p, 1, p.name === 'Jimbo' ? 'Whoa. It works? It works! I meant to do that. Go on, ask me something.' : 'Whoa. Is this what thinking feels like? Somebody tell Jimbo it works. Go on, ask me something.')), better = btn(`Upgrade mind (${M.PRICE[2]} coins)`, () => setLevel(p, 2, 'Oh. OH. Everything just got a lot sharper. What were we talking about?')), who = btn('Self', () => showSelf(p)), join = btn('Ask to help build', () => ask(p, 'Will you help me build things around the island?', true)), gift = btn('Give a meal', () => { const t = game.town; if (t.bag.meals < 1) return; t.bag.meals--; t.hunger[p.name] = 0; K.feel(game.kin, p.name, me.name, 15, 'fed'); p.words = !isKid(p.name) && chilly(p.name) ? any(['I wasn’t hungry. Give it here.', 'You made too much, I suppose. I’ll take it off your hands. It’s… fine. It’s good.', 'I didn’t ask for this. Is there more?']) : isKid(p.name) ? 'Yum! Is there more?' : any(['For me? You’re a legend.', 'I was about to eat my own hologram. Thank you.', 'Warm food! On this island! Thank you.']); save(); say(); }), favor = btn('', () => questOn(p), 'go'), hull = btn('About the ship', () => askBuilder(p), 'go'), ride = btn('Live on the ship?', () => moveBoard(p)), mind8 = btn('About the stars', () => recall(p), 'go'), along = btn('Invite to party', () => { if (game.hero.party.includes(p.name)) release(p.name); else enlistMate(p.name); }), token = btn('Give a present', () => present(p)), halt = btn('Stop work', () => { quit(p); toast(full(p.name) + ' stopped. What’s built stays.'); });
  const box = el('input', {maxLength: 400, placeholder: 'Say something to ' + p.name, autocomplete: 'off'}), send = el('button', {textContent: 'Say it', type: 'submit'}), form = el('form', {}, box, send), note = el('small'); box.setAttribute('aria-label', 'Say something to ' + p.name);
  form.onsubmit = e => { e.preventDefault(); if (asking?.p === p) return asking.stop.abort(); const q = M.plain(box.value, 400); if (q) { box.value = ''; ask(p, q); } };
  const acts = el('div', {className: 'acts'}, ...(p.bot?.does || []).map(k => btn(SKILL[k][0], () => SKILL[k][1](p))), mind8, hull, favor, write, more, wakeUp, join, along, ride, gift, token, halt, better, who), talkBox = el('div', {className: 'talk'}, el('div', {className: 'head'}, title, fold), text, form, acts, note);
  const say = () => {
    const l = level(p.name), busy = asking?.p === p; if (p.awake !== !!l) { p.awake = !!l; p.words ||= ''; }
    const cross = !l && game.town.open && !isKid(p.name) && (game.town.hunger[p.name] || 0) > 1.6 && !(p.line & 1); text.textContent = p.words || (!l && !p.bot && game.mayor.race && !(p.line & 1) && game.mayor.race.stand.some(c => c.who === p.name) ? V.PLANS[game.mayor.race.stand.find(c => c.who === p.name).plan].line : cross ? 'I haven’t had a proper meal in ages. Don’t talk to me about cubes.' : l ? mind(p.name).recent.at(-1)?.a || (p.bot ? p.bot.lines[0] : `Hi ${me.name}. I’m awake, for real this time. Ask me anything.`) : p.bot ? p.bot.lines[p.line % p.bot.lines.length] : awakeNow(p.name) && p.line % 4 === 1 ? FEEL[(p.line >> 2) % FEEL.length] : p.line % 13 === 8 && !awakeNow(p.name) && !isKid(p.name) && !isKid(me.name) && !chilly(p.name) && !people.some(o => isKid(o.name) && o.pos.distanceTo(p.pos) < 14) ? WISH[(p.line / 13 | 0) % WISH.length] : !isKid(p.name) && (p.line % 3 === 1 || p.line % 3 === 2 && K.icy(p.name)) && chilly(p.name) ? cool(K.bond(game.kin, p.name, me.name), K.icy(p.name) ? p.line - (p.line / 3 | 0) - 1 : p.line / 3 | 0, K.icy(p.name)) : !isKid(p.name) && p.name !== 'Kira' && p.line % 9 === 6 ? P.rumor(p.name, p.line) : !isKid(p.name) && p.line % 7 === 3 ? Q.past(p.name, roots(p.name)) : talk(p.name, p.line, {built: game.items.length, last: shapeOf(game.items.at(-1)?.shape)?.name, me: me.name, young: K.spark(game.kin, p.name) ? 'spark' : isKid(p.name)}));
    p.said = text.textContent; const tiny = K.spark(game.kin, p.name), small = isKid(p.name); if (tiny) p.words = '';
    form.hidden = !l; write.hidden = tiny; more.hidden = !!l; wakeUp.hidden = !!l || tiny || !!p.bot || !claude && mind(p.name).level > 0; const team = l && mind(p.name).team; join.hidden = !l || team || small; join.disabled = !!asking; { const q = game.quests, e = Tale.running(q, p.name), to = q.log.find(e => e.to === p.name); favor.hidden = !!p.bot || small || p === me || !mark(p.name); favor.textContent = e && due4(e) ? (Tale.stepOf(e).do === 'bring' ? 'Here you are' : 'It’s done') : to ? 'About ' + full(to.who) + '…' : 'Can I help you?'; const on = game.hero.party.includes(p.name); along.hidden = !!p.bot || small || !on && game.hero.party.length >= Q.MATES; along.textContent = on ? 'Send home from party' : 'Invite to party'; halt.hidden = !p.job && (!p.following || on); } who.hidden = !!p.bot; mind8.hidden = !asks(p); ride.hidden = !!p.bot || small || !game.ship.on || !crewed(p.name) && S.berths(game.ship) <= game.ship.crew.length; ride.textContent = crewed(p.name) ? 'Move back to the island?' : 'Live on the ship?'; hull.hidden = p.name !== 'Shizuka' || tiny || !game.ship.seen || game.ship.asked > 1; if (p.bot && l) more.hidden = true; token.hidden = !!p.bot || tiny || !Object.keys(game.finds.have).length; gift.hidden = !game.town.open || !!p.bot || tiny || game.town.bag.meals < 1; note.hidden = tiny || !!l && !team && !mind(p.name).owe || !!p.bot && !l;
    const c = game.town.bag.coins, count = `${c} coin${c === 1 ? '' : 's'}`; wakeUp.disabled = !claude || !afford(1); better.disabled = !afford(2);
    note.textContent = !claude && !l ? (sought ? `${mind(p.name).level ? p.name + ' is awake, but talking freely' : 'Waking people up'} needs ${voices ? 'a key in keys.env' : 'a signed-in Claude account, and Claude isn’t available here'}. Everything else works without it.` : 'Checking whether Claude is available…') : !l ? (afford(1) ? `You have ${count}. You pay when ${p.name} first answers. Talking uses ${payer()}.` : `You have ${count}${owed() ? `, and ${owed()} of them are promised` : ''}. Glitches drop coins, and the town pays for wood, crops and eggs.`) : mind(p.name).owe ? `${M.PRICE[l]} coins, paid with the first answer` : p.job ? `Working: ${p.job.made} of ${p.job.pieces} built` : game.hero.party.includes(p.name) ? 'In your party' : p.following ? 'Following you' : p.bot ? 'Uses ' + payer() + '. Ask how the game works, or for something to be built.' : 'Helps you build. Try “plant a row of pines” or “follow me”.'; box.placeholder = team ? 'Talk, or give a task' : 'Say something to ' + p.name; better.hidden = l !== 1 || !!p.bot || !!mind(p.name).owe; better.title = afford(2) ? '' : `You have ${count}`; send.textContent = busy ? 'Stop' : 'Say it'; send.disabled = !!asking && !busy;
  };
  p.line = 0; p.say = say; p.box = el('div', {className: 'bubble', onpointerdown: () => { p.since = time.value; }}, talkBox, chip); p.talkBox = talkBox; p.chip = chip; $('tags').append(p.box); return p.box;
}
async function ask(p, q, joining, sent) { // sent: written in the Chat window, maybe from far away // one question, one call, never repeated by the page
  const voice = talker(p.name); if (asking || !voice) return; const young = isKid(p.name) || isKid(me.name); if (young && M.TENDER.test(q)) { p.words = isKid(p.name) ? 'Eww. Grown-up stuff. Want to see my pebble instead?' : 'Not a subject for you, kid. Let’s go and build something.'; p.say?.(); heard(me.name, p.name, q); heard(p.name, me.name, p.words, p); return; } // never reaches Claude
  if (mind(p.name).owe && game.town.bag.coins < M.PRICE[mind(p.name).level]) { const m = mind(p.name); if (m.level === 2) { m.level = 1; delete m.owe; sharpen(); toast(`The better mind costs ${M.PRICE[2]} coins, so ${full(p.name)} stays as before`); } else { p.words = `Waking me costs ${M.PRICE[1]} coins, and your purse is too light. I’ll wait.`; heard(me.name, p.name, q); heard(p.name, me.name, p.words, p); return p.say?.(); } }
  const m = mind(p.name), l = M.LEVELS[m.level], stop = new AbortController(), from = me.name, knew = m.self.memories; asking = {p, stop}; p.words = 'Hmm…'; heard(from, p.name, q); everyone();
  const world = {names: p.bot ? [...NAMES, ...R.ROBOTS.filter(wanted).map(r => r.name)] : NAMES, role: p.bot ? R.role(p.name) + ' The village now: ' + JSON.stringify(report()) : '', about: game.cast.find(c => c.name === p.name)?.about, count: game.items.length, things: game.items.slice(-10).map(i => M.plain(shapeOf(i.shape)?.name, 40)), near: people.filter(o => o !== p && o !== me && o.pos.distanceTo(p.pos) < 9).map(o => o.name), goal: $('say').textContent, warmth: p.bot ? undefined : `${K.word(game.kin, p.name, me.name)} ${me.name} (${Math.round(K.bond(game.kin, p.name, me.name))}, from -100 to 100)`, manner: !p.bot && !isKid(p.name) && chilly(p.name) ? manner(p.name) : '', mayor: game.mayor.who ? {name: game.mayor.who, promise: V.PLANS[game.mayor.plan].name, running_now: game.mayor.race?.stand.map(c => c.who)} : game.mayor.race ? {running_now: game.mayor.race.stand.map(c => c.who)} : undefined, homes: NAMES.filter(n => homeOf(n)), aboard: game.ship.crew.length ? game.ship.crew : undefined, past: p.bot || isKid(p.name) ? null : {past: Q.past(p.name, roots(p.name)), secret: Q.secret(p.name, roots(p.name)), class: classy(p.name).name, travels_with_the_player: game.hero.party.includes(p.name), your_body: awakeNow(p.name) ? 'You woke in the Great Storage in a body of your own. No capsule, no ball, no light: you walk, touch and feel, and you have one life. Holograms can be your friends and family.' : game.saga.there ? (Y.EIGHT[p.name] ? `Your real body sleeps in a glass in the Great Storage, on the far side of the world. Whether to wake is your own choice.${game.saga.saved ? '' : ' That world is a ship falling into the sun.'}` : 'You are a child of light: you were never flesh, and you are just as real. The eight who came first have bodies asleep in the Great Storage.') : 'A hologram in a glass capsule. You have never touched anybody, and now and then you wonder what it would be like.', what_you_remember_about_the_stars: game.saga.got.includes(p.name) ? Y.EIGHT[p.name].tell : asks(p) ? 'Something important. You only say that you do remember something, and that you’ll tell it properly when they ask for it for the chart.' : undefined, the_old_ring: game.ship.seen ? 'It was opened with four keys and leads to Kira’s old ship above the island' + (game.ship.on ? ', which is running again. People build rooms there and some move aboard.' : ', which still needs repairs.') : 'A locked metal ring with four keyholes stands on the north shore. Nobody here knows what it does or where its keys are, so don’t claim to know or make up an answer.' + (p.name === 'Kira' ? ' You think it’s the way you came through, but you keep that to yourself until you trust somebody.' : '')}, family: p.bot ? {} : family(p.name), kid: isKid(p.name) ? Math.max(2, K.years(game.kin, p.name)) : 0}, can = {names: NAMES, top: top(), carve: canCarve(), shape: canShape(), ids: new Set(shelf().map(s => s.id)), mats: MATS.map(m => m.name)};
  try {
    const r = await voice(M.prompt(p.name, m, from, world, q, (joining || m.team && !inside(p.pos.z) ? J.rules(p.name, from, can, joining ? null : map(p), joining) : '') + (sent ? letter(p, from, m.team) : '')), {modelTier: l.tier, cache: false, signal: stop.signal, onText: ({text}) => { const t = M.spokenPart(text); p.words = !t || young && M.TENDER.test(t) ? 'Hmm…' : t; p.say?.(); }});
    const a = M.spokenPart(r.text); if (!a) throw {code: 'empty_completion'}; if (young && M.TENDER.test(r.text)) throw {code: 'refused'};
    if (game.minds[p.name] === m && !stop.signal.aborted) { const since = m.self.memories.filter(x => !knew.includes(x)); m.self = M.childSafe(M.selfPart(r.text, NAMES, p.name, m.self), p.name, isKid); m.self.talks++; m.self.memories = [...m.self.memories.filter(x => !since.includes(x)), ...since].slice(-14); /* a job finished while they were thinking */ m.recent = [...m.recent, {who: from, q, a}].slice(-6); settle(p, m, l, r.modelTierApplied); save(); }
    if (!(time.value - p.chatted < 60)) { p.chatted = time.value; if (!p.bot) K.feel(game.kin, p.name, me.name, 4, 'chat'); } p.words = a; const plan = game.minds[p.name] === m && p !== me && m.level && (joining || sent || !inside(p.pos.z)) && J.cleanPlan(r.text, can); if (sent && plan && me.name === from) { if (plan.party && !p.bot && !isKid(p.name) && !cannot(p.name)) { enlistMate(p.name); p.words = a; } if (plan.come) comeOver(p); }
    if (joining) { if (!plan || plan.joins !== false) { m.team = true; save(); toast(full(p.name) + ' will help you build'); } } // no clear answer counts as a yes
    else if (m.team && plan && !inside(p.pos.z) && !(sent && !plan.steps.length && (plan.come || plan.party))) begin(p, plan, from); else if (m.team && r.text.includes('@@DO')) toast(full(p.name) + ' lost the plan halfway. Ask again, maybe for something smaller');
    const got = M.LEVELS.find(x => x.tier === r.modelTierApplied); p.actual = got ? got.sharp : r.modelTierApplied === 'quick' ? .35 : 0; // the picture follows the model that really answered
    if (l.tier === 'complex' && r.modelTierApplied && r.modelTierApplied !== 'complex') toast((voices ? 'A lighter model answered, so ' : 'Your Claude plan answered with a lighter model, so ') + full(p.name) + ' stays a little blurry');
  } catch (e) { const code = e?.code; if (!code) console.error(e); p.words = e?.say || M.TROUBLE[code] || 'My mind went blank for a second. Try me again?'; if (M.GONE.includes(code)) { if (voice === claude) claude = null; for (const k in voices) if (voices[k] === voice) voices[k] = null; p.words = e?.say || M.TROUBLE.not_granted; } }
  if (p.words !== 'Hmm…') heard(p.name, from, p.words, p); asking = null; sharpen(); everyone(); if (!$('self').hidden && selfOf === p) showSelf(p);
}
const everyone = () => people.forEach(p => p.say?.());

/* ---------- the chat window: who said what to whom, and messages to people who are somewhere else ---------- */
function heard(who, to, s, p) { if (p) p.logged = s; s = M.plain(s, 600); if (!s) return; const e = {t: Math.round(game.kin.time), who, to, s}; game.chat = [...game.chat, e].slice(-200); screen4.chat.add(e); save(); }
const cleanChat = l => (Array.isArray(l) ? l : []).slice(-200).map(e => ({t: num(e?.t, 0, 1e9, 0), who: M.plain(e?.who, 20), to: M.plain(e?.to, 20), s: M.plain(e?.s, 600)})).filter(e => e.who && e.to && e.s);
function whereabouts(p) { // in their own words
  if (p.pos.distanceTo(me.pos) < 8) return 'right here, next to you'; if (inside(p.pos.z) && crewed(p.name)) return 'on the ship'; if (p.asleep) return 'in bed'; if (p.job) return 'busy building something';
  const c = p.chore && {chop: 'in the woods, chopping a tree', pick: 'in the fields, picking vegetables', egg: 'with the chickens', cook: 'in the kitchen', tool: 'in the workshop', chair: 'in the workshop', mind: 'in the store', eat: 'having a meal in town', buy: 'at the store'}[p.chore.do]; if (c) return c;
  if (p.pos.x > 56) return 'over the sandbar, in town'; const h = houses().find(h => H.inside(h, p.pos.x / U, p.pos.z / U)); return h ? (h === lodge(p.name) ? 'at home' : 'visiting somebody') : 'out on the grass, on the home island';
}
const letter = (p, from, team) => `${team ? '\n' : "- You can't build or change anything in the game, so don't promise to.\n"}- ${from} sent this as a written message. ${p.name} is ${whereabouts(p)}${p.pos.distanceTo(me.pos) < 8 ? '' : `, out of sight of ${from}`}. Answer it like a message.${isKid(p.name) || p.bot ? '' : game.hero.party.includes(p.name) ? ` ${p.name} is already in ${from}'s adventuring party.` : cannot(p.name) ? ` ${p.name} can't join ${from}'s adventuring party now. The reason: ${JSON.stringify(cannot(p.name))}` : ` If the message invites ${p.name} to go hunting or adventuring and ${p.name} says yes, add a line after the spoken words with @@DO and {"party": true}.`}${away || inside(p.pos.z) ? '' : ` If ${p.name} agrees to come over to ${from}, put "come": true in that @@DO object. The game then really brings ${p.name} there, so never promise it without the line.`}`;
function comeOver(p) { if (away || inside(p.pos.z) || p === me || game.hero.party.includes(p.name)) return; quit(p); p.chore = null; p.asleep = 0; p.following = true; p.visit = 45; }
function visiting(dt) { for (const p of people) if (p.visit > 0) { if (!p.following || p === me || away) { p.visit = 0; p.following = p.following && p !== me && !away; continue; } const near4 = p.pos.distanceTo(me.pos) < 4.6; if (!near4 && (p.visit -= dt) <= 0) { const [x, z] = near(me.pos); p.pos.set(x, walk.floor(x, me.pos.y + 1, z), z); p.vel.set(0, 0, 0); p.growT = -.1; p.root.position.copy(p.pos); } if (near4 || p.visit <= 0) { p.visit = 0; p.following = false; p.goal = p.trip = null; p.sent = false; p.wait = 8; p.say?.(); } } } // they roll over, or beam the rest of the way
function written(p, q) { // an answer without a mind behind it: the game reads the message for a few plain wishes
  const no = /\b(don.?t|do not|no need|never mind|cancel)\b/i.test(q), say = []; if (/\bwhere\b/i.test(q)) say.push(`I’m ${whereabouts(p)}.`); if (p.bot) { say.push(p.bot.lines[p.line++ % p.bot.lines.length]); return say.join(' '); }
  if (isKid(p.name)) return [...say, any(['A message! For me!', 'I’m busy. I found a pebble.', 'Can I send one back? Is this one back?'])].join(' ');
  if (!no && /\b(hunt|hunting|party|adventure|cave|dungeon|ruin|explore|exploring|join me|join us|come with|come along|up for it)\b/i.test(q)) { if (game.hero.party.includes(p.name)) say.push('I’m already with you. Lead the way.'); else { const why = cannot(p.name); if (why) say.push(why); else if (enlistMate(p.name)) say.push(any(['And yes, count me in. On my way.', 'Count me in. Let me just find my other ball.', 'I thought you’d never ask. Coming.'])); } }
  else if (!no && /\b(come (here|over|to me|back|by|quick|now)|meet me|over here|need you|need your help|find me)\b/i.test(q)) { if (away || inside(p.pos.z)) say.push('I can’t get there from here.'); else { comeOver(p); say.push(any(['Coming.', 'Rolling over now.', 'On my way. Don’t move.'])); } }
  if (!say.length) say.push(/\b(thanks|thank you)\b/i.test(q) ? 'Any time.' : /\b(hi|hello|hey|good morning)\b/i.test(q) ? `Hello, ${me.name}. Fancy, a message.` : chilly(p.name) ? any(['I got your message. That is all.', 'Noted.', 'You wrote to me? Hm.']) : any(['Got your message. I’d have more to say if somebody woke me up.', 'Message received. I’ll think about it, as well as I can.', 'Ha. Tell me more when you’re here.'])); return say.join(' ').replace(/^And yes, c/, 'C');
}
function message(name, text) { // from the chat window. True when it was sent
  const p = people.find(p => p.name === name), q = M.plain(text, 400); if (!p || !me || p === me || !q) return false; if (K.spark(game.kin, name)) { screen4.chat.say(`${name} is only a spark, and can’t read yet`); return false; }
  if (talker(name) && level(name)) { if (asking) { screen4.chat.say(`Wait a moment, ${asking.p.name} is still answering`); return false; } ask(p, q, false, true); return true; }
  if (p.answering) { screen4.chat.say(`${name} is still answering`); return false; } const from = me.name; heard(from, name, q); p.answering = true;
  if ((isKid(name) || isKid(from)) && M.TENDER.test(q)) { p.answering = false; heard(name, from, isKid(name) ? 'Eww. Grown-up stuff. Want to see my pebble instead?' : 'Not a subject for you, kid. Let’s go and build something.', p); return true; }
  setTimeout(() => { p.answering = false; if (!people.includes(p) || me?.name !== from) return; const s = written(p, q); if (!(time.value - p.chatted < 60)) { p.chatted = time.value; if (!p.bot) K.feel(game.kin, name, from, 1, 'talk'); } p.words = s; p.say?.(); heard(name, from, s, p); SO.play('beep', .3, 740); }, window.holdLoop ? 50 : 1300); return true;
}
let deskSoon = 0; function windows(dt) { // the windows, a few times a second, and where they stand every frame
  const on = mode === 'island' && !!me && !picking, h = game.hero, over = game.goal >= GOALS.length || game.all; screen4.arrange({on, party: on && (h.party.length > 0 || over), news: game.story.length > 0}); if (!on) return; visiting(dt);
  if ((deskSoon -= dt) > 0) return; deskSoon = .2;
  screen4.party([me, ...comrades()].map(p => { const f = fighterOf(p), kid = isKid(p.name); return {name: p.name, shown: full(p.name), face: FACES[p.name] || BLANK, about: kid ? 'Child' : `${classy(p.name).name}, level ${Q.levelOf(h)}`, note: p.resting > 0 ? 'Resting at home' : '', hp: f ? f.hp : 1, max: f ? f.max : 1, shield: f?.shield || 0}; }), partyBoard);
  screen4.chat.people(people.filter(p => p !== me && !K.spark(game.kin, p.name)).map(p => [p.name, full(p.name)]).sort((a, b) => a[1] < b[1] ? -1 : 1)); const busy = asking?.p.name || people.find(p => p.answering)?.name; screen4.chat.say(busy ? busy + ' is answering…' : '');
}

/* ---------- families: the rules are in kin.js, this is what the island shows of them ---------- */
const full = n => R.robot(n) && !NAMES.includes(n) ? n : K.shown(game.kin, n), isKid = n => K.child(game.kin, n); isKid.names = NAMES;
const SKY = n => { let h = 0; for (const c of n) h = h * 31 + c.charCodeAt(0) | 0; const a = -2.6 + (h >>> 0) % 210 / 100; return new V3(Math.cos(a) * 62, 20 + (h >>> 9) % 14, Math.sin(a) * 62); };
const lights = {};
function light(root, from) { const m = new THREE.Mesh(new THREE.SphereGeometry(.42, 20, 14), new THREE.MeshBasicMaterial({color: new THREE.Color(5, 4.6, 3.8), fog: false})); m.position.copy(from); scene.add(m); return lights[root] = {m, to: SKY(root), t: 0, from: from.clone()}; }
function rest(root) { const i = CAST.findIndex(c => c[0] === root); if (i < 0) return; resting[root] = CAST.splice(i, 1)[0]; NAMES.splice(NAMES.indexOf(root), 1); delete coming[root]; }
function kinship() { // read back from the save
  game.town = T.clean(game.town, NAMES); game.finds = F.clean(game.finds);
  game.kin = K.clean(game.kin, r => r === 'newcomer' ? false : !C.okName(r, [])); const L = game.looks && typeof game.looks === 'object' ? game.looks : {}, E = game.echo && typeof game.echo === 'object' ? game.echo : {}; game.looks = {}; game.echo = {}; game.selfbuild = game.selfbuild !== false; game.romance = game.romance === 'mine' ? 'mine' : 'auto';
  for (const n of NAMES) { if (Object.hasOwn(L, n) && L[n]) game.looks[n] = {hue: num(L[n].hue, -3.15, 3.15, 0), dye: /^#[0-9a-f]{6}$/.test(L[n].dye) ? L[n].dye : null, tall: num(L[n].tall, .8, 1.06, 1), ...(coatOf(L[n].coat) ? {coat: coatOf(L[n].coat)} : {})}; if (Object.hasOwn(E, n) && E[n]) { const c = M.cleanSelf(E[n], NAMES, n); game.echo[n] = {memories: c.memories.slice(0, 2), traits: c.traits.slice(0, 2)}; } }
  for (const n of NAMES) game.kin.is[n] ||= BORN[n] || sexed(game.cast.find(c => c.name === n) || {}) || undefined; game.kin.stars = game.kin.stars.filter(r => NAMES.includes(r)); for (const r of game.kin.stars) { rest(r); light(r, SKY(r)); } for (const g of game.kin.graves) rest(K.split(g.s)[0]); for (const n of NAMES) K.arrive(game.kin, n); for (const c of game.cast) graft(c); document.querySelector('#kira h1').textContent = full('Kira'); building(); courting();
  game.hero = Q.clean(game.hero, NAMES.filter(n => !isKid(n))); game.quests = Tale.clean(game.quests, NAMES.filter(n => !isKid(n))); game.keys = P.clean(game.keys); game.saga = Y.clean(game.saga); if (!game.ship) game.saga = Y.fresh(); sunSize.value = .078 * (1 + .9 * Y.swell(game.saga)); game.ship = S.clean(game.ship, NAMES); ship.c = null; for (const n of game.ship.crew) delete game.homes?.[n]; game.mayor = V.clean(game.mayor, NAMES.filter(n => !isKid(n)), game.town.t); game.town.rule = game.mayor.plan;
}
const lodge = n => { const p = K.partnerOf(game.kin, n), l = K.life(game.kin, n); return homeOf(n) || (p && homeOf(p)) || (l?.kid ? l.parents.filter(s => K.alive(game.kin, s)).map(s => K.split(s)[0]).map(r => homeOf(r) || homeOf(K.partnerOf(game.kin, r))).find(Boolean) : null) || null; };
const mates = h => NAMES.filter(n => lodge(n)?.id === h.id), roommates = h => mates(h).length;
function beds(h) { // every place to sleep in a home, from the beds that really stand there
  return game.items.flatMap(i => { const s = shapeOf(i.shape); if (!s?.bed) return []; const [w, , d] = ready(s).size(i.r); return H.inside(h, i.x + w / 2, i.z + d / 2) && i.y >= h.y && i.y < h.y + H.WALL ? H.places(i, w, d, s.bed) : []; });
}
const sleeps = h => Math.max(h.half === H.SMALL ? 2 : 0, beds(h).length); // one-room homes have no beds, but two people can make do
function bedOf(n, h) { const l = beds(h), all = mates(h), kids = all.filter(isKid), grown = all.filter(m => !isKid(m)); return isKid(n) ? l[l.length - 1 - kids.indexOf(n)] : l[grown.indexOf(n)]; } // grown-ups count from the double bed, children from the single ones
function naps(dt) { // people who have reached their bed sleep a while, with their light turned low
  for (const p of people) {
    if (p.bed && !p.goal) { if (Math.hypot(p.bed.x - p.pos.x, p.bed.z - p.pos.z) < .8) { p.asleep = 25 + Math.random() * 25; p.wait = p.asleep; } p.bed = null; } else if (p.bed && p.trip === null) p.bed = null;
    if (p.asleep) { p.asleep = Math.max(0, p.asleep - dt); if (p === me || p.job || p.following || p.goal) p.asleep = 0; else if (p.near) { p.asleep = 0; p.words = any(['Zzz… oh! Hello. I was only resting my eyes.', 'Five more minutes. Please.', 'I was dreaming about cubes. Big ones.']); p.say?.(); } }
    p.doze = (p.doze || 0) + ((p.asleep ? 1 : 0) - (p.doze || 0)) * (1 - Math.exp(-dt * 2)); p.u.dim.value *= 1 - .7 * p.doze;
  }
}
const homeless = () => NAMES.filter(n => n !== me?.name && !isKid(n) && !crewed(n) && people.some(p => p.name === n) && !homeOf(n) && !homeOf(K.partnerOf(game.kin, n)) && (K.life(game.kin, n).kid || K.partnerOf(game.kin, n))); // couples and grown children who still need a place
function family(n) { // what somebody knows about their own people, for Claude
  const t = K.tree(game.kin, n), say = l => l.map(s => K.alive(game.kin, s) ? s : s + ' (a star now)'), all = NAMES; return {you_are: isKid(n) ? 'a child' : {w: 'a grown woman', m: 'a grown man'}[K.sexOf(game.kin, n)] || 'a grown-up', your_full_name: full(n), parents: say(t.parents), ...(K.life(game.kin, n).of ? {distant_cousin_of: K.life(game.kin, n).of} : {}), ...(isKid(n) ? {} : {partner: t.partner[0] || null, children: say(t.children), grandchildren: say(t.grandchildren)}), friends: K.friends(game.kin, n, all).slice(0, 6).map(full), rivals: K.rivals(game.kin, n, all).slice(0, 4).map(full), ...(game.town.open && !isKid(n) && game.town.job[n] ? {your_work: T.JOBS[game.town.job[n]].toLowerCase(), your_coins: game.town.coins[n] || 0, you_are_feeling: T.mood(game.town, n), town_store: game.town.stock} : {}), how_you_feel: Object.fromEntries(tabs(n).slice(0, 10).map(o => [o, K.word(game.kin, n, o).toLowerCase() + ' them' + (K.why(game.kin, n, o) ? `; lately they ${K.why(game.kin, n, o)}` : '')])), ...(K.life(game.kin, n).due !== null ? {expecting: 'a child soon'} : {}), past_lives: t.past};
}
const tabs = n => people.filter(p => !p.bot).map(p => p.name).filter(o => o !== n && (K.bond(game.kin, n, o) || K.why(game.kin, n, o))).sort((a, b) => Math.abs(K.bond(game.kin, n, b)) - Math.abs(K.bond(game.kin, n, a)));
function tie(n, o, say, note) { // one line of that: what it's called, a bar, and why
  const v = Math.round(K.bond(game.kin, n, o)), bar = el('i'), w = K.why(game.kin, n, o); bar.style.cssText = `left:${v < 0 ? 50 + v / 2 : 50}%;width:${Math.max(1, Math.abs(v) / 2)}%`; bar.className = v < 0 ? 'low' : ''; return el('div', {}, el('p', {textContent: say(K.word(game.kin, n, o))}), el('span', {className: 'bar', title: String(v)}, bar), ...(w ? [el('small', {textContent: note(w)})] : []));
}
const turned = (w, my, me) => w.replace(/\bmy\b/g, my).replace(/\bme\b/g, me);
function feelingsOf(n) { // everybody's tab on everybody else, as the game keeps it
  const l = tabs(n); $('tabs').replaceChildren(...l.map(o => tie(n, o, w => `${w} ${full(o)}`, w => turned(`${o} ${w}`, 'their', 'them'))), ...(l.length ? [] : [el('p', {textContent: 'They haven’t met anybody properly yet'})]));
}
$('selfsex').onclick = () => { const k = game.kin, n = selfOf.name, l = K.life(k, n); k.is[n] = k.is[n] === 'w' ? 'm' : 'w'; if (k.is[n] === 'm') l.due = l.by = null; save(); showSelf(selfOf); };
const building = () => { $('selfbuild').textContent = game.selfbuild ? 'People build homes they need: on' : 'People build homes they need: off'; $('selfbuild').setAttribute('aria-pressed', game.selfbuild); };
/* romance: people find each other, or the player decides. Couples who are together stay together either way */
const chosen = () => game.romance === 'mine', courting = () => { for (const [id, on] of [['romauto', !chosen()], ['rommine', chosen()]]) $(id).setAttribute('aria-checked', on); $('matchmake').hidden = !chosen(); };
$('romauto').onclick = () => { game.romance = 'auto'; courting(); save(); }; $('rommine').onclick = () => { game.romance = 'mine'; courting(); save(); };
const matches = n => adults().filter(o => K.mayMarry(game.kin, n, o)).sort((a, b) => K.bond(game.kin, n, b) + K.bond(game.kin, b, n) - K.bond(game.kin, n, a) - K.bond(game.kin, a, n));
const portraits = (l, f) => el('div', {className: 'faces'}, ...l.map(n => el('button', {onclick: () => f(n)}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('span', {textContent: full(n)}))));
function propose(a, b) { // both have to want it. A no changes nothing between them
  const k = game.kin; if (!chosen() || !K.mayMarry(k, a, b)) { shut(); return toast('That isn’t possible any more'); } const yes = [a, b].map((n, i) => K.says(k, n, i ? a : b)); if (yes[0] && yes[1]) { shut(); if (K.wed(k, a, b)) HAPPEN.couple({a, b}); return; }
  board(yes[0] || yes[1] ? `${full(yes[0] ? b : a)} says no` : 'They both say no', [a, b].map((n, i) => says(n, '“' + (yes[i] ? chilly(n) ? 'Not that it matters, but I would have said yes.' : 'Oh. I would have said yes.' : K.refusal(k, n, i ? a : b)) + '”')).concat(el('p', {className: 'quiet', textContent: 'No harm done. Time spent close together brings most people nearer, and so does kindness from the one you’re playing.'})), [['Choose somebody else', () => matchmaking(a)]]);
}
function matchmaking(a) { // first one person, then the other, then once more to be sure
  if (!chosen() || !me) return; if (isKid(me.name)) return toast('That’s for grown-ups. Switch to a grown-up character first'); if (!$('menu').hidden) $('more').click(); const k = game.kin;
  if (!a) { const l = adults().filter(n => matches(n).length); return board('Pair two people', l.length ? [el('p', {textContent: 'Who is ready for company?'}), portraits(l, matchmaking)] : [el('p', {textContent: 'Nobody here can be paired right now. It takes a grown-up woman and man who are both single and not related.'})]); }
  const l = matches(a), other = [['Choose somebody else', () => matchmaking()]]; if (!l.length) return board('Nobody for ' + full(a), [el('p', {textContent: 'There’s no single grown-up here who can be paired with them right now. Close relatives don’t count.'})], other);
  board('Who is it for ' + full(a) + '?', [el('p', {className: 'quiet', textContent: 'Those who get along best come first.'}), portraits(l, b => board(`${full(a)} and ${full(b)}?`, [line(full(a), K.word(k, a, b) + ' ' + full(b)), line(full(b), K.word(k, b, a) + ' ' + full(a)), el('p', {textContent: 'They only say yes if both like each other about as much as anybody can. If they do, they share a home and stay together for life. If not, no harm is done, and you can ask again later.'})], [['Ask them both', () => propose(a, b)], ['Choose again', () => matchmaking(a)]]))], other);
}
$('matchmake').onclick = () => matchmaking(); $('selfpair').onclick = () => { $('self').hidden = true; matchmaking(selfOf.name); };
$('selfbuild').onclick = () => { game.selfbuild = !game.selfbuild; building(); save(); };
$('selfage').onclick = () => { K.setAgeless(game.kin, selfOf.name, !K.life(game.kin, selfOf.name).ageless); save(); showSelf(selfOf); };
const EIGHT = LOOKS, graft = c => { const l = game.kin.lives[K.id(c.name, 0)]; if (l && !l.parents.length && !l.of && EIGHT.includes(c.from)) l.of = c.from; }; // people who came from elsewhere before, or were made after somebody here, are distant cousins of whoever they were modelled on
function pedigree() { // everybody who ever lived here, for the great tree
  const k = game.kin, eight = EIGHT.map(n => K.id(n, 0)).filter(s => k.lives[s]), graves = new Set(k.graves.map(g => g.s)); return {eight, list: Object.entries(k.lives).map(([s, l]) => { const [root] = K.split(s), c = game.cast.find(c => c.name === root), alive = K.alive(k, s), kid = alive && l.kid && K.isKidLife(k, l), of = l.of ? K.id(l.of, 0) : null, star = !alive && !graves.has(s), first = eight.includes(s);
    return {s, root, label: s, parents: l.parents, of, mates: [...new Set([...(l.partner ? [l.partner] : []), ...l.late])], came: l.came, tint: (CAST.find(c => c[0] === root) || resting[root])?.[1] || c?.tint || '#8fd0ff', face: FACES[root] || ORIG[c?.from || root] || BLANK, here: alive && people.some(p => p.name === root), kid, star, grave: graves.has(s), flesh: l.woke !== null,
      say: [first ? 'One of the original eight.' : '', graves.has(s) ? 'Lived one warm life, and rests in the garden.' : star ? k.now[root] > K.split(s)[1] ? 'An earlier life. They came back as a child.' : 'A star over the island now.' : kid ? 'Still a child.' : l.woke !== null ? 'Awake, in a body of their own.' : first ? '' : 'Lives here now.', !first && !l.parents.length && !of ? 'Joined the island as a friend of the family.' : ''].filter(Boolean).join(' ')}; })};
}
const oak = OK.grove({$, el, calm, look: pedigree, open: s => { const p = people.find(p => p.name === K.split(s)[0]); if (p) showSelf(p); }}), grow = s => { if (!me || picking) return; if (!$('menu').hidden) $('more').click(); if (!$('board').hidden) shut(); $('self').hidden = true; keys.clear(); oak.show(s); };
$('oakopen').onclick = () => grow(); $('oakself').onclick = () => grow(full(selfOf.name));
const treeOf = n => $('tree').replaceChildren(...treeRows(n));
function treeRows(n) {
  const t = K.tree(game.kin, n), chip = s => { const p = K.alive(game.kin, s) && people.find(p => p.name === K.split(s)[0]), b = el('button', {textContent: K.alive(game.kin, s) || game.kin.lives[s]?.woke != null ? s : '★ ' + s, onclick: () => { if (!$('board').hidden) shut(); showSelf(p); }}); b.disabled = !p || p.name === n; if (p && p.name === n) b.className = 'self'; return b; };
  const row = (k, l) => l.length ? [el('div', {}, el('span', {textContent: k}), el('div', {}, ...l.map(chip)))] : [], me_ = full(n);
  return [...row('Parents', t.parents), ...row('Distant cousin of', K.life(game.kin, n).of ? [full(K.life(game.kin, n).of)] : []), ...row(t.partner.length ? 'Couple' : 'This life', [me_, ...t.partner]), ...row('Once with', t.late), ...row('Children', t.children), ...row('Grandchildren', t.grandchildren), ...row('Past lives', t.past)];
}
let looked = 0, builtAt = -999;
function lives(dt) { // one step of everybody's lives. Nothing here asks Claude
  for (const r in lights) { const s = lights[r]; if (s.t < 1) { s.t = Math.min(1, s.t + dt / (calm ? .5 : 7)); const k = s.t * s.t * (3 - 2 * s.t); s.m.position.lerpVectors(s.from, s.to, k); s.m.position.y += Math.sin(k * Math.PI) * 6; } if (!calm) s.m.scale.setScalar(1 + .18 * Math.sin(time.value * 2 + s.to.x)); if (s.down && s.t >= 1) { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); delete lights[r]; s.down(); } }
  const k = game.kin; for (const p of people) { const l = K.life(k, p.name); if (!l) continue; const g = l.kid ? clamp(K.age(k, l) / K.HOUR, 0, 1) : 1; const tiny = K.spark(k, p.name); if (!!p.u.flesh.value !== (l.woke !== null)) { p.warm(l.woke !== null); sharpen(); } p.young(g, tiny); if (p.tiny !== tiny) { p.tiny = tiny; p.words = ''; p.say?.(); } p.u.dim.value = l.end !== null && !l.ageless && p !== me ? clamp(.35 + .65 * (l.end - k.time) / 600, .35, 1) : 1; }
  naps(dt); if (!me || picking) return; const folk = people.filter(p => !p.bot), roots = folk.map(p => p.name), near = [];
  if (Math.floor(k.time / 6) !== Math.floor((k.time + dt) / 6)) { for (let i = 0; i < folk.length; i++) for (let j = i + 1; j < folk.length; j++) if (folk[i].pos.distanceTo(folk[j].pos) < 7) near.push([folk[i].name, folk[j].name]); if (++looked % 3 === 0) { lanes(); housing(); save(); } }
  for (const e of K.tick(k, dt, {roots, near, me: me.name, full: NAMES.length >= FULL, matched: chosen(), bed: r => { if (crewed(r)) return game.ship.crew.length < S.berths(game.ship); const h = lodge(r); return !!h && roommates(h) < sleeps(h); }})) HAPPEN[e.what]?.(e);
}
const HAPPEN = {
  sweet({a, b}) { toast(`${full(a)} and ${full(b)} are sweet on each other`); }, friends({a, b}) { if (Math.random() < .3) toast(`${full(a)} and ${full(b)} are friends now`); }, rivals({a, b}) { toast(`${full(a)} and ${full(b)} can’t stand each other`); },
  expecting({a, b}) { remember(a, null, `${full(b)} and I are expecting a child.`); remember(b, null, `${full(a)} and I are expecting a child.`); chronicle(`${full(a)} and ${full(b)} are expecting a child.`); toast(`${full(a)} and ${full(b)} are expecting a child`); save(); },
  couple({a, b}) { remember(a, null, `${full(b)} and I are a couple now.`); remember(b, null, `${full(a)} and I are a couple now.`); if (homeOf(a) && homeOf(b)) { game.vacant.push(game.homes[b].body); delete game.homes[b]; } if (crewed(a) !== crewed(b)) { const l = household(a), s = game.ship; if (S.berths(s) - s.crew.length >= l.filter(n => !crewed(n)).length && !l.includes(me.name)) moveIn(l.filter(n => !crewed(n))); else s.crew = s.crew.filter(n => !l.includes(n)); } chronicle(`${full(a)} and ${full(b)} became a couple.`); toast(`${full(a)} and ${full(b)} are a couple now`); save(); everyone(); }, // two homes become one, and the other stands empty
  grown({who}) { remember(who, null, 'I am all grown up now.'); chronicle(`${full(who)} is all grown up.`); toast(full(who) + ' is all grown up'); save(); everyone(); },
  laid({who}) { laid(who); },
  star({who}) { // a long life ends gently
    const p = people.find(p => p.name === who), was = full(who), life = K.life(game.kin, who), mate = K.partnerOf(game.kin, who), old = mind(who).self, house = game.homes[who]?.body, mine = t => !M.TENDER.test(t) && !/\b(child|children|couple|partner|parents?|grown)\b/i.test(t) && !life.late.concat(life.partner || []).some(s => t.includes(K.split(s)[0]));
    game.echo[who] = {memories: old.memories.filter(mine).slice(-2), traits: old.traits.filter(mine).slice(0, 2)}; for (const s of [...life.parents, ...K.children(game.kin, was)]) if (K.alive(game.kin, s)) remember(K.split(s)[0], null, `${was} became a star over the island.`);
    if (mate) remember(mate, `${was} and I are a couple now.`, `${was} was dear to me, and is a star over the island now.`); K.part(game.kin, who, true); game.ship.crew = game.ship.crew.filter(n => n !== who); T.leave(game.town, who); unseat(who); delete game.homes[who]; if (house && W.find(house)) { if (mate && !homeOf(mate)) game.homes[mate] = {body: house}; else game.vacant.push(house); }
    for (const n in game.minds) delete game.minds[n].self.feelings[who]; delete game.minds[who]; const at = p.pos.clone(); at.y += 2; farewell(p); p.box = null; rest(who); plates[who]?.remove(); delete plates[who]; light(who, at); tiles(); save(); everyone(); chronicle(`${was} became a star over the island.`); toast(`${was} has become a star over the island`);
  },
  birth(e) { // the pictures are looked up first, then the child arrives
    const c = heir(e.a, e.b), at = c && RO.art(c.name), of = [e.a, e.b].map(n => lookOf(n).from).filter(n => !LOOKS.includes(n)); if (c) expected.add(c.name);
    Promise.all([at, ...of.map(n => artOf(n).then(a => a.find()).catch(() => null))]).then(([a]) => bornTo(e, c, a)).catch(x => { console.error(x); if (c) unfit.add(c.name); bornTo(e); }).finally(() => { if (c) expected.delete(c.name); });
  },
};
const expected = new Set(), unfit = new Set();
function heir(a, b) { // which of the player's own characters is born to these two: first whoever was made for them, then for their family, then anybody who is meant for nobody
  const l = queue4().filter(p => p.sex && !expected.has(p.name) && !unfit.has(p.name)), up = new Set([...K.line(game.kin, a), ...K.line(game.kin, b)]), low = n => n.toLowerCase(), has = (set, p) => p.of.every(n => [...set].some(q => low(q) === low(n))), meant = l.filter(p => p.of?.length), sex = K.sexNext(game.kin, NAMES), first = l => l.find(p => p.sex === sex) || l[0];
  const own = meant.filter(p => p.of.length === 2 && has(new Set([a, b]), p)), kin = meant.filter(p => has(up, p)), any4 = l.filter(p => !p.of?.length && p.sex === sex); return first(own) || first(kin) || (game.kin.stars.length && Math.random() < .5 ? null : any(any4)) || null;
}
function bornTo({a, b, by}, own, art) { // a spark arrives: one of the player's characters, a star coming back if one is waiting, or somebody quite new. a is the mother
    if (!NAMES.includes(a) || !game.kin.lives[by]) return; if (own) try { C.keepArt(own.name, art.s, art.left); } catch (e) { C.dropArt(own.name); unfit.add(own.name); own = null; toast('This browser has no room for another picture, so somebody else was born'); }
    const h = lodge(a), k = game.kin, mum = people.find(p => p.name === a), real = K.flesh(k, a); let root = own ? own.name : real ? null : k.stars.find(r => !lights[r] || lights[r].t >= 1); const back = !!root && !own, sex = own ? own.sex : K.sexNext(k, NAMES), parent = sex === 'w' ? a : b, mixed = L.mix(colors(a), colors(b)), line = new Set([...K.line(k, a), ...K.line(k, b)]), same = LOOKS.filter(l => line.has(l) && BORN[l] === sex && l !== lookOf(parent).from), from = Math.random() < .65 || !same.length ? lookOf(parent).from : any(same), /* one whole figure from the family, in colors from both parents */ fresh = {coat: L.coat(mixed), tall: +(.9 + Math.random() * .14).toFixed(2)};
    if (own) { const c = {name: root, tint: any(GLOWS), about: own.about || ''}; game.cast.push(c); enlist(c); k.is[root] = sex; game.looks[root] = {hue: 0, dye: null, tall: fresh.tall, ...(mixed.skin ? {coat: {skin: mixed.skin}} : {})}; } // their own drawing, with skin that follows the parents
    else if (back) { const e = resting[root]; delete resting[root]; CAST.push(e); NAMES.push(root); const c = game.cast.find(c => c.name === root); if (c) c.about = ''; const old = colors(root); game.looks[root] = {...fresh, coat: L.coat({...L.mix(old, mixed), ...(mixed.skin ? {skin: mixed.skin} : {}), ...(old.hair ? {hair: old.hair} : {})})}; /* they still look like themselves, with a touch of their new parents */ }
    else { root = freeName(sex); if (!root) return; const c = {name: root, from, tint: any(GLOWS), ...fresh, about: ''}; if (!LOOKS.includes(c.from) && !C.hasArt(c.from)) return; game.cast.push(c); enlist(c); k.is[root] = sex; }
    K.born(k, root, a, by); if (crewed(a) && !crewed(root)) game.ship.crew.push(root); delete game.minds[root]; const m = mind(root), echo = game.echo[root]; m.level = 0; delete m.owe; m.self.identity = `I am ${full(root)}, the child of ${full(a)} and ${by}.`; if (echo) { m.self.memories = echo.memories.map(t => M.plain('A faint memory, like a dream: ' + t, 180)); m.self.traits = echo.traits; delete game.echo[root]; }
    for (const n in game.minds) { delete game.minds[n].self.feelings[root]; M.childSafe(game.minds[n].self, n, isKid); } remember(a, null, `Our child ${full(root)} arrived.`); if (K.alive(k, by)) remember(b, null, `Our child ${full(root)} arrived.`); save(); tiles(); everyone();
    const land = () => bring(root).then(p => { if (h) { const [x, z] = H.heart(h); p.pos.set(x * U, (h.y + 1) * U, z * U); } else p.pos.copy(people.includes(mum) ? mum.pos : p.pos); p.root.position.copy(p.pos); p.wait = 20; }).catch(e => console.error(e)), s = lights[root];
    if (back && s) { s.from = s.m.position.clone(); s.to = h ? new V3(h.x * U, (h.y + 4) * U, h.z * U) : mum.pos.clone().add(new V3(0, 2, 0)); s.t = 0; s.down = land; } else land(); chronicle(back ? `A star came down, and ${full(root)} was back.` : `${full(root)} was born to ${full(a)} and ${by}.`); toast(real ? `${full(root)} was born to ${full(a)} and ${by}, with ten warm fingers` : back ? `A star came down. Welcome back, ${full(root)}` : `${full(root)} has arrived, a new spark for ${full(a)} and ${by}`);
}
function housing() { // grown children and couples get the next empty home, or build one
  if (people.some(p => p.job?.steps.some(s => s.old))) return; const need = homeless(); if (!need.length) return; const n = need[0], h = empties()[0];
  if (h) { game.vacant = game.vacant.filter(id => id !== h.id); game.homes[n] = {body: h.id}; remember(n, null, 'I have a home of my own now.'); save(); return; }
  if (!game.selfbuild || !canShape() || !canCarve() || houses().length >= 16 || game.kin.time - builtAt < 90 || people.some(p => p.job?.auto)) return; const p = people.find(p => p.name === n); if (!p || p.job || p.following || asking?.p === p) return;
  builtAt = game.kin.time; const b = game.town.open && people.find(q => q !== me && !q.job && !q.following && asking?.p !== q && game.town.job[q.name] === 'builder' && !isKid(q.name)) || p; begin(b, {steps: [{act: 'home', who: n, at: null, walls: null, roof: null, top: null}], pieces: 1, done: 'Home at last.', auto: true}, 'the family');
}

/* ---------- the town: jobs, coins, food and shops ---------- */
const hands = () => people.filter(p => p !== me && !p.bot && !isKid(p.name) && !crewed(p.name)).map(p => p.name), nature = n => { const s = game.minds[n]?.self; return (game.cast.find(c => c.name === n)?.about || '') + ' ' + (s ? s.identity + ' ' + s.traits.join(' ') : ''); };
let hiring = 0, deed = null, offered = '';
function duty(p) { // where somebody's day takes them next: food first, then work, then maybe shopping
  const t = game.town; p.chore = null; p.brisk = false; p.toil = 0; if (!t.open || p === me || p.bot || isKid(p.name) || crewed(p.name) || time.value < (p.rest || 0)) return null;
  const k = T.hungry(t, p.name) && t.stock.meals + t.stock.crops + t.stock.eggs > 0 ? {do: 'eat', i: 0, q: people.indexOf(p), secs: 4} : T.working(t) ? T.task(t, p.name, new Set(people.map(o => o.chore || o.seeking?.k).filter(Boolean).map(k => k.do + k.i))) : t.stock.furniture > 0 && (t.coins[p.name] || 0) > T.price(t, 'furniture') + 12 && Math.random() < .3 ? {do: 'buy', i: 0, secs: 4} : null; if (!k) return null;
  const [x, z, near] = Town.place(k); return seek(p, x, z, near, k, way => { if (!way) { p.rest = time.value + 40; return null; } p.chore = k; p.brisk = true; return way; });
}
function labor(p, dt) { // once they get there, the work takes a while
  const t = game.town, k = p.chore; p.pace = isKid(p.name) ? 1 : T.pace(t, p.name); if (!k) return; if (p === me || p.job || p.following) { p.chore = null; p.brisk = false; return; } if (p.goal) return;
  const [x, z, near] = Town.place(k), d = Math.hypot(x - p.pos.x, z - p.pos.z); p.brisk = false; if (d > near + (k.do === 'eat' ? 4 : 1.2)) { p.chore = null; p.toil = 0; return; }
  if (k.do === 'chop' && (p.hack = (p.hack || 0) - dt) < 0) { p.hack = .9 + Math.random() * .3; SO.play('treeChop', far(p.pos) * .4); } p.toil = (p.toil || k.secs) - dt; p.wait = 1; p.facing = new V3(x, 0, ['cook', 'tool', 'chair', 'mind'].includes(k.do) ? z + 6 : ['eat', 'buy'].includes(k.do) ? z - 6 : z); p.greeting = .5; if (p.toil > 0) return;
  p.chore = null; p.toil = 0; p.wait = .4 + Math.random(); if (k.do === 'eat') { if (T.eat(t, p.name) === 'meals') { const cook = Object.keys(t.job).find(n => t.job[n] === 'cook' && n !== p.name && NAMES.includes(n)); if (cook) K.feel(game.kin, p.name, cook, 2, 'fed'); } } else if (k.do === 'buy') T.shop(t, p.name); else { const egg = k.do === 'egg' ? F.eggOf(k.i, t.nests[k.i]) : null; if (T.finish(t, p.name, k)) { if (k.do === 'chop') { Town.chopped(k.i); SO.play('treeFall', far(p.pos) * .5); } lucky(p, k, egg); } }
}
function openTown(first) { Town.open(); Town.raise(); game.town.open = true; $('bag').hidden = false; if (first) { chronicle('The town over the sandbar opened.'); T.employ(game.town, hands(), nature); toast('The town is open. People are choosing their jobs'); save(); } purse(); }
const goodsIn = b => Object.keys(T.GOODS).filter(g => b[g] > 0).map(g => T.many(g, b[g]));
/* ---------- the mayor. The rules are in mayor.js ---------- */
const adults = () => NAMES.filter(n => !isKid(n) && people.some(p => p.name === n)), civic = () => ({bond: (a, b) => K.bond(game.kin, a, b), partner: n => K.partnerOf(game.kin, n), town: game.town, about: nature});
const unseat = n => { Tale.gone(game.quests, n, deeds()); game.hero.party = game.hero.party.filter(o => o !== n); V.gone(game.mayor, n, game.town.t); T.govern(game.town, game.mayor.plan); };
const star = new THREE.Mesh(new THREE.OctahedronGeometry(.2), new THREE.MeshStandardMaterial({color: '#ffc648', emissive: '#ffae2b', emissiveIntensity: .9, metalness: .5, roughness: .3})); star.scale.y = 1.35;
function politics() {
  const m = game.mayor, t = game.town, p = m.who && people.find(p => p.name === m.who); if (p) { if (star.parent !== p.root) p.root.add(star); star.position.y = 4.15 + (calm ? 0 : Math.sin(time.value * 1.6) * .06); star.rotation.y = calm ? 0 : time.value; } else star.parent?.remove(star);
  if (m.next === null) m.next = t.t + V.FIRST;
  if (!m.race && t.t >= m.next) { const l = hands(); if (V.call(m, t.t, l, civic())) { const run = m.race.stand.map(c => full(c.who)).join(', ').replace(/, ([^,]*)$/, ' and $1'); chronicle(`Election time! ${run} want to be mayor.`); toast(`Election time! ${run} want to be mayor`); everyone(); save(); if (hall) townHall(); } else m.next = t.t + 60; }
  if (m.race && t.t >= m.race.ends) { const was = m.who, won = V.count(m, t.t, adults(), me && !isKid(me.name) ? me.name : null, civic()), n = m.last.stand.find(c => c.who === won.who).n; T.govern(t, m.plan); remember(won.who, null, `The island elected me mayor. I promised: ${V.PLANS[won.plan].name.toLowerCase()}.`); chronicle(`${full(won.who)} ${was === won.who ? 'stayed' : 'became'} mayor with ${n} ${n === 1 ? 'vote' : 'votes'}.`); toast(`${full(won.who)} ${was === won.who ? 'stays' : 'is the new'} mayor, with ${n} of ${m.last.votes.length} votes`); everyone(); save(); if (hall) townHall(); }
  if (m.who && t.t - m.party >= T.DAY) { m.party = t.t; const l = adults(); if (m.plan === 'party') { for (const a of l) for (const b of l) if (a !== b) K.feel(game.kin, a, b, 2); toast('Today’s feast was loud. Everyone gets along a little better'); } else for (const n of l) if (n !== m.who) K.feel(game.kin, n, m.who, V.wish(n, m.plan, civic()) > .5 ? 2 : -1); } // a mayor is judged by what they do
  const left = m.race ? Math.max(1, Math.ceil((m.race.ends - t.t) / 60)) : 0, mine = me && (isKid(me.name) || m.race?.vote || m.race?.stand.some(c => c.who === me.name)), say = m.race ? (mine ? 'Election: ' : 'Vote for mayor: ') + left + ' min left' : ''; if ($('poll').textContent !== say) $('poll').textContent = say; $('poll').hidden = !say; if (hall && hall !== left + 1) { hall = left + 1; townHall(); }
}
let hall = 0; function townHall() { // the election and the mayor, on one board
  const m = game.mayor, t = game.town, kid = isKid(me.name), out = []; if (!t.open) return board('Town hall', [el('p', {textContent: 'There is no town yet. Roll east over the sandbar to open it, and people will soon want a mayor.'})]);
  const who = (n, plan, extra) => el('div', {className: 'stand'}, el('img', {src: FACES[n] || BLANK, alt: ''}), el('div', {}, el('b', {textContent: full(n)}), el('p', {textContent: V.PLANS[plan].name + '. ' + V.PLANS[plan].does + '.'})), ...(extra ? [extra] : []));
  if (m.who) out.push(el('h3', {textContent: 'The mayor'}), who(m.who, m.plan));
  if (m.race) { const mine = m.race.stand.some(c => c.who === me.name); out.push(el('h3', {textContent: `Who should be ${m.who ? 'the next ' : ''}mayor?`}), ...m.race.stand.map(c => { const on = m.race.vote === c.who, b = el('button', {textContent: c.who === me.name ? 'That’s you' : on ? 'Your vote' : 'Vote', onclick: () => { m.race.vote = c.who; save(); townHall(); }}); b.disabled = kid || mine; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', (on ? 'Your vote: ' : 'Vote for ') + full(c.who)); return who(c.who, c.plan, b); }), el('p', {className: 'quiet', textContent: kid ? 'Children don’t vote. Grow up first, it takes about an hour.' : 'People vote for who they like and what is promised. So a chat or a meal helps your own chances too.'}));
    if (!kid && !mine) out.push(el('h3', {textContent: 'Or stand yourself. What do you promise?'}), el('div', {className: 'plans'}, ...Object.entries(V.PLANS).filter(([k]) => !m.race.stand.some(c => c.plan === k)).map(([k, v]) => el('button', {onclick: () => { m.race.stand.push({who: me.name, plan: k}); m.race.vote = null; save(); toast(full(me.name) + ' is standing for mayor'); townHall(); }}, el('b', {textContent: v.name}), el('small', {textContent: v.does}))))); }
  else out.push(el('p', {className: 'quiet', textContent: m.who ? `The next election is in about ${Math.max(1, Math.ceil((m.next - t.t) / 60))} minutes of play.` : 'People are still making up their minds about who should stand. The first election is coming soon.'}));
  if (m.last && !m.race) out.push(el('h3', {textContent: 'How the island voted'}), ...m.last.stand.map(c => line(full(c.who), c.n + (c.n === 1 ? ' vote' : ' votes'))), ...(m.last.stand[1].n === m.last.stand[0].n ? [el('p', {className: 'quiet', textContent: `A tie goes to whoever is better liked, and that is ${full(m.last.won)}.`})] : []), el('details', {}, el('summary', {textContent: 'Who voted for whom'}), ...m.last.votes.map(x => line(full(x.v), full(x.who) + ', ' + V.WHY[x.why]))));
  const top = $('board').scrollTop, was = !$('board').hidden; board('Town hall', out); if (was) $('board').scrollTop = top; hall = m.race ? Math.max(1, Math.ceil((m.race.ends - t.t) / 60)) + 1 : 1;
}
$('poll').onclick = townHall; $('hall').onclick = () => { if (!$('menu').hidden) $('more').click(); townHall(); };
/* ---------- finds: the rules are in finds.js, the looks in treasure.js ---------- */
const photos = {}, photoOf = id => photos[id] ||= photo(model(id), [.45, .32, .9], .92, .95), low = s => s.charAt(0).toLowerCase() + s.slice(1);
let combing = 0, regrow = 0, hinted = false; const floors = new WeakMap();
const lies = (x, z) => { const y = ground(x, z); return y > .6 && y < 4.2 && Math.hypot(ground(x + .6, z) - ground(x - .6, z), ground(x, z + .6) - ground(x, z - .6)) < .55 && !walk.blocked(x, y, z) && Math.abs(walk.floor(x, y + 3, z) - y) < .35; };
function hunt(dt) {
  const f = game.finds; if ((combing -= dt) < 0) { combing = .8; const was = f.spots.length; f.spots = f.spots.filter(s => lies(...s) && !wary(...s)); regrow -= .8; const all = game.town.open ? F.SPOTS : 5; if (was !== f.spots.length) regrow = Math.min(regrow, 5);
    if (f.spots.length < all && (regrow <= 0 || !f.next)) { for (let i = 0; i < 40 && f.spots.length < all; i++) { const east = game.town.open && f.spots.filter(s => s[0] > 48).length < 5, a = Math.random() * 6.283, q = Math.sqrt(Math.random()) * (east ? 58 : 40), x = (east ? EAST.x : 0) + Math.cos(a) * q, z = (east ? EAST.z : 0) + Math.sin(a) * q; if (!lies(x, z) || wary(x, z) || Math.hypot(x - me.pos.x, z - me.pos.z) < 9 || f.spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 9)) continue; f.spots.push([+x.toFixed(2), +z.toFixed(2)]); if (f.next) break; } if (f.spots.length >= all || f.next) { f.next = 1; regrow = F.AGAIN; } save(); }
    for (const s of f.shown) { const y = walk.floor(s.x, s.y + .6, s.z); floors.set(s, y); s.y = y; } if (!hinted && !Object.keys(f.seen).length && f.spots.some(s => Math.hypot(s[0] - me.pos.x, s[1] - me.pos.z) < 12)) { hinted = true; toast('Something is glinting in the grass. Roll over and examine it'); } }
  for (let i = 0; i < F.SPOTS; i++) { const s = f.spots[i]; glint(i, s && mode === 'island' ? [s[0], ground(...s), s[1]] : null); } show(f.shown, s => floors.get(s) ?? s.y);
}
function reach(t) { // the nearest thing to do from here: a glint first, then work, then things on show
  const sp = nearSpot(); if (sp || away) return sp; const f = game.finds, by = (l, r) => l.filter(e => e.d < r).sort((a, b) => a.d - b.d)[0], s = by(f.spots.map(s => ({do: 'shine', x: s[0], z: s[1], s, d: Math.hypot(s[0] - me.pos.x, s[1] - me.pos.z) + Math.abs(ground(...s) - me.pos.y)})), 2.4); if (s) return s;
  const work = t.open ? Town.reach(t, me.pos) : null; if (work) return work; return by(f.shown.map(s => ({do: 'back', x: s.x, z: s.z, s, name: low(F.info(s.id).name), d: Math.hypot(s.x - me.pos.x, s.z - me.pos.z) + Math.abs(s.y - me.pos.y)})), 1.9) || null;
}
function pickUp(d) { // a glint or something on show. True when it was one of those
  if (deedIn(d)) return true; const f = game.finds; if (d.do === 'back') { if (f.shown.includes(d.s)) { f.shown = f.shown.filter(s => s !== d.s); F.take(f, d.s.id); toast(F.info(d.s.id).name + ' is back in your collection'); save(); } return true; }
  if (d.do !== 'shine') return false; if (!f.spots.includes(d.s)) return true; f.spots = f.spots.filter(s => s !== d.s); if (regrow <= 0) regrow = F.AGAIN; const id = F.examine(f); if (seekKey('bronze', f.looked)) { if (id) F.take(f, id); } else if (id) discover(id); else toast(any(F.DUDS)); save(); return true;
}
function discover(id) { SO.play(F.info(id).rare > 3 ? 'victoryFanfare' : 'victoryChime', .7); const v = F.info(id), first = F.take(game.finds, id); save(); if (v.rare === 4) chronicle(`${full(me.name)} found the ${low(v.name)}.`); if (first || v.rare > 2) found(id, v.rare === 4 ? 'A treasure!' : 'You found something'); else toast('Found: ' + low(v.name) + '. You have ' + game.finds.have[id]); }
function found(id, title) { // one find, up close
  const v = F.info(id), n = game.finds.have[id] || 0, on = game.finds.shown.filter(s => s.id === id).length;
  board(title, [el('div', {className: 'find r' + v.rare}, el('img', {src: photoOf(id), alt: ''}), el('div', {}, el('h3', {textContent: v.name}), el('p', {textContent: v.note}), el('p', {className: 'quiet', textContent: `${F.RARE[v.rare]}. ${F.WHERE[v.from]}. The store pays ${v.worth} coins.`}), el('p', {className: 'quiet', textContent: `You have ${n}${on ? `, and ${on} on show` : ''}.`})))],
    [...(n ? [['Put it on show here', () => display(id)]] : []), title === SHEET ? ['Back to your character sheet', () => mySheet()] : ['See the collection', () => collection()]]);
}
function display(id) { const f = game.finds; if (away) return toast(away.wood ? 'Something would eat it out here' : 'Nobody would ever see it down here'); if (f.shown.length >= F.SHOWN) return toast(`Only ${F.SHOWN} things can be on show at once`); let at = null; for (let i = 0; i < 16 && !at; i++) { const a = me.heading + (i + 1 >> 1) * (i & 1 ? 1 : -1) * .4, x = me.pos.x + Math.sin(a) * 1.35, z = me.pos.z + Math.cos(a) * 1.35; if (!walk.blocked(x, me.pos.y, z) && Math.abs(walk.floor(x, me.pos.y + .6, z) - me.pos.y) < .6 && !f.shown.some(s => Math.hypot(s.x - x, s.z - z) < .6)) at = [x, z]; }
  if (!at) return toast('There’s no room for it here. Roll somewhere with more space'); if (!F.lose(f, id)) return; const s = {id, x: +at[0].toFixed(2), y: walk.floor(at[0], me.pos.y + .6, at[1]), z: +at[1].toFixed(2)}; floors.set(s, s.y); f.shown.push(s); save(); shut(); toast(F.info(id).name + ' is on show. Come close to take it back'); }
function collection() {
  const f = game.finds, got = F.NAMES.filter(id => f.seen[id]).length; board('Collection', [el('p', {className: 'quiet', textContent: `${got} of ${F.NAMES.length} found. Look for glints on the ground, chop trees, pick fields, and keep an eye on the chickens.`}), shelfOf('Collection')]);
}
function shelfOf(title) { const f = game.finds; return el('div', {className: 'faces finds'}, ...F.NAMES.map(id => { const v = F.info(id), seen = f.seen[id], n = f.have[id] || 0, b = el('button', {className: 'r' + v.rare, onclick: () => found(id, title)}, seen ? el('img', {src: photoOf(id), alt: ''}) : el('i', {textContent: '?'}), el('span', {textContent: seen ? v.name : F.RARE[v.rare]}), el('small', {textContent: seen ? (n ? 'You have ' + n : f.shown.some(s => s.id === id) ? 'On show' : 'None left') : F.WHERE[v.from]})); b.disabled = !seen; return b; })); }
function present(p) { // a gift from the collection
  const f = game.finds, l = F.NAMES.filter(id => f.have[id]); board(`What would ${full(p.name)} like?`, [el('div', {className: 'faces finds'}, ...l.map(id => { const v = F.info(id); return el('button', {className: 'r' + v.rare, onclick: () => { if (!people.includes(p) || !F.lose(f, id)) return shut(); const love = F.adores(p.name, id); K.feel(game.kin, p.name, me.name, F.delight(p.name, id), 'gift'); remember(p.name, null, `${full(me.name)} gave me a ${low(v.name)}.`); p.words = !isKid(p.name) && chilly(p.name) ? (love ? `A ${low(v.name)}?! How did you… I mean, I suppose I could keep it somewhere. Somewhere safe.` : any([`A ${low(v.name)}. I didn’t ask for this. I’m keeping it, though.`, `Hmph. A ${low(v.name)}. Don’t think this makes us friends. Thank you.`])) : love ? any([`A ${low(v.name)}? How did you know? This is the best thing I own now.`, `Oh! I have always, always wanted a ${low(v.name)}.`]) : v.rare > 2 ? `For me? A real ${low(v.name)}? I’m going to look at it all evening. So, always.` : any([`A ${low(v.name)}. That’s kind of you. I’ll find it a good spot.`, `Ooh, a ${low(v.name)}. Thank you!`]); p.folded = false; spoken = p; shut(); p.say(); save(); }}, el('img', {src: photoOf(id), alt: ''}), el('span', {textContent: v.name}), el('small', {textContent: 'You have ' + f.have[id]})); }))]);
}
$('trove').onclick = () => { if (!$('menu').hidden) $('more').click(); collection(); };
function lucky(p, k, egg) { // now and then somebody else finds something at work. They sell it, and everybody hears about it
  const from = {chop: 'tree', pick: 'crop'}[k.do], id = egg || (from && Math.random() < .012 ? F.draw(from) : null); if (!id) return; const v = F.info(id); game.town.coins[p.name] = (game.town.coins[p.name] || 0) + v.worth; remember(p.name, null, `I found a ${low(v.name)} at work and sold it.`); if (v.rare > 2) { chronicle(`${full(p.name)} found a ${low(v.name)}.`); toast(`${full(p.name)} found a ${low(v.name)} at work`); }
}
function purse() { const b = game.town.bag, s = [`${b.coins} coin${b.coins === 1 ? '' : 's'}`, ...goodsIn(b)].join(' · '); if ($('bag').textContent !== s) { $('bag').textContent = s; everyone(); } }
function trade(dt) {
  const t = game.town; if (!me || picking) return; hunt(dt); questing(); if (!t.open && (me.pos.x > 56 || game.goal >= 12)) openTown(true); if (t.open) business(t, dt); offers(t, dt);
}
function business(t, dt) {
  T.tick(t, dt, hands()); politics(); if ((hiring -= dt) < 0) { hiring = 15; T.employ(t, hands(), nature); save(); if (!$('trade').hidden) stock(); } for (const p of people) labor(p, dt); Town.tick(t, dt, people); purse(); signs(); document.body.classList.toggle('trading', !$('trade').hidden);
}
function offers(t, dt) { // what the player can do right here
  if (deed && (deed.t -= dt) <= 0) { const egg = deed.do === 'egg' && F.eggOf(deed.i, t.nests[deed.i]), got = pickUp(deed) || !Object.hasOwn(CAN, deed.do) && !['shine', 'back', 'cave', 'ring', 'boat', 'ruin', 'rise', 'seal', 'home', 'hull', 'core', 'helm', 'out', 'chest', 'hoard', 'spring'].includes(deed.do) && T.gather(t, deed.do, deed.i); if (Array.isArray(got)) { t.did[deed.do] = true; if (deed.do === 'chop') { Town.chopped(deed.i); SO.play('treeFall', .8); } else SO.play('beep', .5, 560); toast('+' + T.many(...got)); goals(); save(); if (egg) { t.bag.eggs--; discover(egg); } else { const from = {chop: 'tree', pick: 'crop'}[deed.do]; if (from && Math.random() < F.luck[from]) discover(F.draw(from)); } } deed = null; }
  const here = mode === 'island' && !held && $('self').hidden, can = here ? reach(t) : null, at = here && t.open ? Town.shopAt(me.pos) : null; if (!at && !$('trade').hidden) $('trade').hidden = true;
  if (deed && Math.hypot(deed.x - me.pos.x, deed.z - me.pos.z) > 7) deed = null; const say = deed ? {chop: 'Chopping…', pick: 'Picking…', egg: 'Careful…', shine: 'Looking closer…', back: 'Taking it…', chest: 'Opening…', hoard: 'Opening…', spring: 'Drinking…', beds: 'Picking…', cave: '…', boat: '…', ruin: '…', rise: '…', seal: 'Waking it…', ring: '…', home: '…', hull: 'Mending…', core: 'Mending…', helm: '…', out: '…'}[deed.do] || '…' : can ? CAN[can.do]?.[0] || {chop: 'Chop this tree', pick: 'Pick this field', egg: {silver: 'Take the silver egg', golden: 'Take the golden egg'}[can.do === 'egg' && F.eggOf(can.i, t.nests[can.i])] || 'Take the egg', shine: 'Examine this', cave: 'Look into the cave', ring: 'Touch the old ring', boat: 'Look at the boat', ruin: 'Try the door', rise: 'Go back up to the forest', seal: 'Wake the seal', out: away?.ruin ? 'Take the ring home' : 'Go back outside', home: away?.wood ? 'Row back home' : 'Go back to the island', hull: 'Look at the cracks', core: 'Look at the wiring', helm: 'Use the helm', chest: 'Open the chest', hoard: 'Open the hoard', spring: 'Drink from the spring', back: 'Take back the ' + (can.name || '')}[can.do] : at && $('trade').hidden ? 'Use the ' + Town.SHOPS[at].name.toLowerCase() : '';
  if (say !== offered) { offered = say; $('deed').hidden = !say; $('deed').textContent = say + (phone || !say || deed ? '' : ' (E)'); seatToast(); } const low = $('dock').offsetHeight + 30 + ($('fight').hidden ? 0 : $('fight').offsetHeight + 8); if (say) $('deed').style.bottom = low + 'px'; if (lowest !== (lowest = low + (pane.w <= 760 ? 60 : 0))) $('gait').style.bottom = lowest + 'px';
}
$('deed').onclick = () => { if (deed) return; const k = reach(game.town), at = game.town.open ? Town.shopAt(me.pos) : null; if (k) { deed = {...k, t: {egg: .5, back: .3, shine: .9, cave: .1, boat: .1, ruin: .5, rise: .1, seal: 1, ring: .5, home: .1, hull: .4, core: .4, helm: .2, out: .1, hoard: 1, chest: .8, spring: .8}[k.do] || CAN[k.do]?.[1] || 1.3}; me.goal = null; me.facing = new V3(k.x, 0, k.z); me.greeting = 1.3; } else if (at) { $('trade').hidden = false; $('trade').dataset.at = at; stock(); } if (document.activeElement === $('deed')) canvas.focus({preventScroll: true}); };
$('tradeclose').onclick = () => { $('trade').hidden = true; canvas.focus(); };
function crafted(name) { // furniture the player made joins the Library as a shape of its own
  const [, mat, make, , , more = {}] = H.FURNITURE.find(f => f[0] === name), o = make(), bits = pack(o.bits), same = game.shapes.find(s => !s.part && s.n === o.n && s.bits === bits && s.mat === mat); if (same) { same.gone = false; return; }
  game.shapes.push({id: game.next++, name, ...o, bits, mat, ...(more.bed ? {bed: more.bed} : {})});
}
function stock() { // what a shop has to offer
  const t = game.town, at = $('trade').dataset.at, s = Town.SHOPS[at], keeper = {workshop: 'carpenter', store: 'shopkeeper', kitchen: 'cook'}[at], who = people.filter(p => p !== me && t.job[p.name] === keeper).map(p => full(p.name)), act = (text, on, f) => { const b = el('button', {textContent: text, onclick: () => { f(); goals(); purse(); save(); stock(); everyone(); }}); b.disabled = !on; return b; };
  $('tradename').textContent = s.name; $('tradewho').textContent = who.length ? 'Run by ' + who.join(' and ') : `Nobody works as a ${keeper} yet`;
  $('traderows').replaceChildren(...(at === 'store' ? Object.entries(T.GOODS).map(([g, [name]]) => el('div', {}, el('p', {}, el('b', {textContent: name}), el('small', {textContent: `${t.stock[g]} in store, you have ${t.bag[g]}`})), act(`Buy for ${T.price(t, g)}`, t.stock[g] > 0 && t.bag.coins >= T.price(t, g), () => T.buy(t, g)), act(`Sell for ${T.offer(t, g)}`, t.bag[g] > 0 && t.chest >= T.offer(t, g), () => { if (T.sell(t, g)) t.did.sell = true; }))).concat(F.NAMES.filter(id => game.finds.have[id]).map(id => { const v = F.info(id); return el('div', {}, el('img', {src: photoOf(id), alt: ''}), el('p', {}, el('b', {textContent: v.name}), el('small', {textContent: `${F.RARE[v.rare]}, you have ${game.finds.have[id]}`})), act(`Sell for ${v.worth}`, true, () => { if (F.lose(game.finds, id)) t.bag.coins += v.worth; })); }))
    : T.RECIPES.filter(r => r.at === at).map(r => el('div', {}, el('p', {}, el('b', {textContent: r.name}), el('small', {textContent: r.about})), act('Make with ' + Object.entries(r.needs).map(([g, n]) => T.many(g, n)).join(' and '), T.can(t, r), () => { if (T.craft(t, r)) { t.did.craft = true; if (r.piece) { crafted(r.piece); library(); } toast(r.piece ? r.name + ' is in your 3D Library' : 'Made: ' + r.name.toLowerCase()); } })))));
  $('tradebag').textContent = 'In your bag: ' + ([`${t.bag.coins} coins`, ...goodsIn(t.bag)].join(', '));
}
const boards = {};
function signs() { for (const [k, s] of Object.entries(Town.SHOPS)) { let on = mode === 'island' && !picking; if (on) { tagAt.set(s.x, (s.y + 9.4) * U, 6.4); on = me.pos.distanceTo(tagAt) < 24; } if (!on) { if (boards[k]) boards[k].hidden = true; continue; } if (!boards[k]) $('tags').append(boards[k] = el('span', {textContent: s.name})); tagAt.project(camera); boards[k].hidden = tagAt.z > 1; boards[k].style.transform = `translate(-50%,-100%) translate(${(tagAt.x + 1) / 2 * pane.w}px,${(1 - tagAt.y) / 2 * innerHeight}px)`; } }
function workOf(n) { // their job, under Self, where the player can change it
  const t = game.town, on = t.open && !isKid(n) && n !== me?.name; $('work').hidden = !on; if (!on) return; const j = t.job[n]; $('worknow').textContent = `${j ? T.JOBS[j] : 'Looking for work'}, with ${t.coins[n] || 0} coins. ${T.mood(t, n).replace(/^./, c => c.toUpperCase())}.`;
  $('jobs').replaceChildren(...Object.entries(T.JOBS).map(([k, name]) => { const b = el('button', {textContent: name, onclick: () => { t.job[n] = k; t.kept[n] = true; const p = people.find(p => p.name === n); if (p) { p.chore = null; p.goal = p.trip = null; p.wait = 1; } save(); workOf(n); }}); b.setAttribute('aria-pressed', k === j); return b; }));
}

/* ---------- working for the player ---------- */
const cell = v => Math.round(v / U), spotOf = p => [cell(p.pos.x), cell(p.pos.z)];
function map(p) { // what somebody needs to know to work here. One unit is one little cube
  const shore = {}; ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'].forEach((n, i) => { const a = i * Math.PI / 4; let r = 14; while (r < 43 && ground(Math.cos(a) * (r + 2), Math.sin(a) * (r + 2)) > .7) r += .5; shore[n] = [cell(Math.cos(a) * r), cell(Math.sin(a) * r)]; });
  return {you: spotOf(p), player: spotOf(me), player_looks_toward: [-Math.sin(cam.yaw), -Math.cos(cam.yaw)].map(v => +v.toFixed(2)), middle: [0, 0], flat_ground: 'within 25 of the middle, and most of the new land', new_land: {middle: [EAST.x / U, EAST.z / U], radius: 95, reached_by: 'a sandbar at [96, 12]', main_street: 'x 152 to 256, z 0 to 40', fields: 'x 152 to 256, z 60 to 118', woods: 'x 262 to 330'}, hills: {northeast: [34, -34], east: [54, -12], west: [-54, 18], south: [12, 54]}, water_edge: shore,
    homes: Object.fromEntries(NAMES.map(n => [n, homeOf(n)]).filter(([, h]) => h).map(([n, h]) => [n, [h.x, h.z]])),
    people: Object.fromEntries(people.filter(o => o !== p && o !== me).map(o => [o.name, spotOf(o)])),
    library: shelf().slice(-30).map(s => ({id: s.id, name: M.plain(s.name, 40), kind: sort(s), size: sort(s) === 'tree' ? s.dims : ready(s).size(0)})),
    already_built: game.items.filter(i => !shapeOf(i.shape).part).slice(-40).map(i => { const s = shapeOf(i.shape), [w, h, d] = ready(s).size(i.r); return {name: M.plain(s.name, 40), at: [Math.round(i.x + w / 2), Math.round(i.z + d / 2)], size: [w, h, d]}; })};
}
const listing = job => { const n = {}; for (const id of job.items) { const s = shapeOf(W.find(id)?.shape); if (s && !s.part) n[s.name] = (n[s.name] || 0) + 1; } return Object.entries(n).map(([k, v]) => v > 1 ? v + ' × ' + k : k).concat(job.homes.length > 3 ? job.homes.length + ' homes' : job.homes.map(h => h.who === job.name ? 'my own home' : 'a home for ' + h.who)).join(', '); };
function remember(name, was, now) { const s = game.minds[name]?.self; if (!s) return; const i = was ? s.memories.lastIndexOf(was) : -1; if (i >= 0) s.memories[i] = now; else s.memories = [...s.memories, now].slice(-14); save(); }
function begin(p, plan, boss) {
  if (!plan.steps.length) { if (plan.cut) toast(full(p.name) + ' couldn’t turn that into a plan. Try saying it another way'); return; }
  quit(p); p.following = false; p.job = {steps: plan.steps, pieces: plan.pieces, done: plan.done, auto: plan.auto, boss, made: 0, missed: 0, items: [], shapes: [], homes: [], gone: [], name: p.name, wait: .6, clock: 0};
  if (plan.cut) toast(full(p.name) + ' can only take on part of that in one go');
}
function quit(p) { const j = p.job; p.following = p.keen = false; if (j) { p.job = null; p.goal = null; p.sent = false; if (j.items.length) j.memory = tell(p, j); } p.say?.(); }
function tell(p, j) { const m = M.plain(`I built ${listing(j)} for ${j.boss}.`, 180); remember(p.name, null, m); return m; }
function unwork(p, j) { // one undo takes back the whole job
  if (p.job === j) quit(p); const built = listing(j); for (const h of j.homes) if (h.who !== p.name) remember(h.who, h.note, h.swap ? `${p.name} made my home bigger, and then it went back to how it was.` : `${p.name} built me a home, but it was taken down again.`); for (const id of j.items) if (W.find(id)) take(id);
  if (!j.kept) putBack(j); game.shapes = game.shapes.filter(s => !j.shapes.includes(s.id) || game.items.some(i => i.shape === s.id)); remember(p.name, j.memory, M.plain(`I built ${built || 'something'} for ${j.boss}, and then it was undone.`, 180)); toast(full(p.name) + '’s job is undone');
}
function shapeFrom(s, j) { // the Library shape for a step, added to the Library if it is new
  if (s.id) return shapeOf(s.id); const c = J.cast(s, fill, pack), same = game.shapes.find(o => o.n === c.n && o.mat === c.mat && o.bits === c.bits && sort(o) === sort(c) && String(o.dims || '') === String(c.dims || '') && o.style === c.style && o.seed === c.seed);
  if (same) { same.gone = false; return same; }
  const base = s.name || (s.kind === 'tree' ? STYLES[s.style] + ' tree' : MATS[s.mat].name + ' ' + s.kind); let name = base, k = 2; while (game.shapes.some(o => o.name === name)) name = base + ' ' + k++;
  const made = {id: game.next++, name, ...c}; game.shapes.push(made); j.shapes.push(made.id); library(); return made;
}
function lay(p, j, shape, it) { if (!j.items.length && !j.auto) history.push(() => unwork(p, j)); it.id = game.next++; it.shape = shape.id; j.items.push(it.id); put(it); }
function head(p, x, z, near = 1) { // roll towards a place, finding the way around walls and through doors. Looks again when the place moves or the way is blocked
  let n = p.nav; if (!n || Math.hypot(n.x - x, n.z - z) > 2 || p.stuck > .5 && time.value - n.t > 1) { n = p.nav = {x, z, t: time.value, way: W.path(p.pos, x, z, near) || [new V3(x, 0, z)]}; p.stuck = 0; }
  while (n.way.length > 1 && Math.hypot(n.way[0].x - p.pos.x, n.way[0].z - p.pos.z) < .45) n.way.shift(); p.goal = n.way[0].clone(); p.sent = true;
}

/* ---------- homes ---------- */
const houseAt = (id, who) => { const i = W.find(id); return i ? {x: i.x + halfOf(i), y: i.y, z: i.z + halfOf(i), r: i.r, half: halfOf(i), who, id} : null; }, halfOf = i => shapeOf(i.shape).dims?.[0] === H.HALF * 2 ? H.HALF : H.SMALL, homeOf = name => game.homes[name] ? houseAt(game.homes[name].body, name) : null, empties = () => game.vacant.map(id => houseAt(id, null)).filter(Boolean), houses = () => [...NAMES.map(homeOf).filter(Boolean), ...empties()]; // read from where the walls really stand, so moving or removing them just works
const nearDoor = (x0, z0, x1, z1, but) => houses().some(h => { if (h.id === but) return false; const [a, b] = H.point(h, 0, h.half + 5), k = h.r & 1, w = k ? 5 : 4, d = k ? 4 : 5; return x0 < a + w && x1 > a - w && z0 < b + d && z1 > b - d; }); // helpers keep the way to a door clear
const open = but => (x, z) => !nearDoor(x - H.HALF - 2, z - H.HALF - 2, x + H.HALF + 2, z + H.HALF + 2, but); // a new home never blocks somebody else's door
const small = h => h?.half === H.SMALL, ownerOf = id => NAMES.find(n => game.homes[n]?.body === id);
function partsOf(h) { // the walls, roof, lamp and so on of one home, and nothing the player added
  return game.items.filter(i => { const s = shapeOf(i.shape); if (!s.part) return false; const [w, , d] = ready(s).size(i.r), [a, b] = H.local(h, i.x + w / 2, i.z + d / 2); return Math.abs(a) <= h.half + 1 && b >= -h.half - 1 && b <= h.half + 3 && i.y >= h.y - 4 && i.y <= h.y + H.WALL; }).map(i => i.id);
}
function swapHome(from, to) { const n = ownerOf(from); if (n) game.homes[n] = {body: to}; const i = game.vacant.indexOf(from); if (i >= 0) game.vacant[i] = to; }
function putBack(j) { for (const i of j.gone) put(i, false); if (j.gone.length && j.swap) swapHome(j.swap[1], j.swap[0]); j.gone = []; }
/* lots: homes stand an even distance apart, in rows along a path */
const paths = []; let laneKey = ''; function lanes() { // a street gets its path once somebody lives there
  const on = O.STREETS.map((s, i) => !!s.line && houses().some(h => O.lotAt(h.x, h.z)?.street === i)), key = on.join(); if (key === laneKey) return; laneKey = key; for (const m of paths.splice(0)) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); }
  const l = O.STREETS.filter((s, i) => on[i]).map(s => s.line.map(([x, z]) => [x * U, z * U])); for (const [a, b] of l) { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2); paths.push(Town.lane(Array.from({length: n + 1}, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]))); } W.mowed(l.map(([a, b]) => [Math.min(a[0], b[0]) - 1.5, Math.min(a[1], b[1]) - 1.5, Math.max(a[0], b[0]) + 1.5, Math.max(a[1], b[1]) + 1.5]));
}
function lotFor(at, but, mine) { const fine = open(but); for (const l of O.order(at, me?.pos.x > 48 ? 'east' : 'west')) { if (!fine(l.x, l.z)) continue; const h = W.siteAt(l.x, l.z, l.r, mine); if (h) return h; } return null; }
function tidy() { // the villagers' homes move onto lots, with everything inside them. One undo brings it all back
  if (away) return toast('Go back to the islands first'); if (people.some(p => p.job?.steps.some(s => s.act === 'home' || s.act === 'part'))) return toast('Somebody is still building. Try again when they’re done'); letGo(); pick(null);
  const loose = houses().filter(h => !O.lotAt(h.x, h.z)); if (!loose.length) return toast(houses().length ? 'Every home already stands on its lot' : 'There are no homes to tidy up yet'); const before = new Map(), after = []; let moved = 0, kept = 0;
  const load = h => { const mine = new Set(partsOf(h)); for (const i of game.items) { const [w, , d] = ready(shapeOf(i.shape)).size(i.r); if (H.inside(h, i.x + w / 2, i.z + d / 2) && i.y >= h.y && i.y < h.y + H.WALL) mine.add(i.id); } return [...mine].map(id => { const i = W.find(id); W.drop(id); game.items = game.items.filter(o => o !== i); return i; }); }, loads = loose.map(h => [h, load(h)]);
  for (const [h, l] of loads) { const s = lotFor([h.x, h.z], h.id); if (!s) { l.forEach(i => { game.items.push(i); W.add(shapeOf(i.shape), i); }); kept++; continue; }
    const k = (s.r - h.r + 4) % 4, down = part => l.find(i => shapeOf(i.shape).name === part), spare = l.filter(i => ['Home foundation', 'Home doorstep'].includes(shapeOf(i.shape).name)); for (const i of l) { before.set(i.id, i); if (spare.includes(i)) continue; const q = shapeOf(i.shape), [w, , d] = ready(q).size(i.r), out = !H.inside(h, i.x + w / 2, i.z + d / 2, h.half + .6) && i.y < h.y + H.WALL, [x, z] = O.turn(k, w, d, i.x - h.x, i.z - h.z), it = {...i, x: s.x + x, z: s.z + z, y: i.y - h.y + s.y, r: (i.r + k) % 4}; if (out) it.y = W.lampAt(it.x, it.z); after.push(it); }
    const extra = (name, o, x, y, z, r) => { const bits = pack(o.bits), old = game.shapes.find(q => q.part && q.n === o.n && q.mat === 0 && q.bits === bits && sort(q) === o.kind), {bits: _, ...rest} = o, q = old || {id: game.next++, name, ...rest, bits, mat: 0, part: true, gone: true}; if (!old) game.shapes.push(q); after.push({id: game.next++, shape: q.id, x, y, z, r}); }, big = h.half === H.HALF, half = h.half; if (s.base && big) extra('Home foundation', H.base(s.base), s.x - H.HALF, s.y - s.base, s.z - H.HALF, 0); if (s.steep && big) { const a = H.cellAt({...s, half}, -3, 0), b = H.cellAt({...s, half}, 2, 2); extra('Home doorstep', H.step(), Math.min(a[0], b[0]), s.y - 1, Math.min(a[1], b[1]), s.r & 1); }
    if (s.base && !big) { const g = down('Home foundation'); if (g) after.push({...g, x: s.x - half, z: s.z - half, y: s.y - 1, r: 0}); } for (const i of after) if (!W.find(i.id)) { game.items.push(i); W.add(shapeOf(i.shape), i, true); } moved++; }
  if (!moved) return toast('There’s no free lot left for these homes'); history.push(() => { for (const i of after) { if (W.find(i.id)) W.drop(i.id); } const gone = new Set(after.map(i => i.id)); game.items = game.items.filter(i => !gone.has(i.id)); for (const i of before.values()) { game.items.push(i); W.add(shapeOf(i.shape), i); } settleFolk(); lanes(); save(); }); settleFolk(); lanes(); goals(); save(); toast(`${moved} ${moved === 1 ? 'home' : 'homes'} moved onto ${moved === 1 ? 'a lot' : 'lots'}. ` + (kept ? `${kept} stayed, because no lot was free. ` : '') + UNDO);
}
function settleFolk() { indoors = undefined; for (const p of people) { if (inside(p.pos.z)) continue; p.bed = null; p.trip = null; p.goal = null; p.seeking = null; p.chore = null; p.asleep = 0; if (!walk.blocked(p.pos.x, p.pos.y, p.pos.z)) continue; if (p === me) { const [x, z] = room(); p.pos.set(x, walk.floor(x, 4, z), z); p.root.position.copy(p.pos); cam.at.copy(p.pos); } else sendHome(p); } }
$('tidy').onclick = () => { if (!$('menu').hidden) $('more').click(); tidy(); };
function siteFor(s) { if (s.whose && !s.old) s.old = game.homes[homeOf(s.whose) ? s.whose : K.partnerOf(game.kin, s.whose)]?.body;
  if (s.whose || s.old) { const h = s.old && houseAt(s.old, null); if (!small(h)) return null; s.who = ownerOf(s.old) || 'newcomer'; s.mine = partsOf(h); const mine = new Set(s.mine), o = open(s.old); return o(h.x, h.z) && W.siteAt(h.x, h.z, h.r, mine) || lotFor([h.x, h.z], s.old, mine) || W.homeSite(h.x, h.z, 0, [0, 0], o, mine); } // on the same spot if there is room, otherwise on the closest lot
  if (crewed(s.who) || homeOf(s.who) || homeOf(K.partnerOf(game.kin, s.who))) return null; const lot = lotFor(s.site ? [s.site.x, s.site.z] : s.at && !s.found ? s.at : null); if (lot) { if (!s.at) s.found = true; return lot; } return s.at && !s.found ? W.homeSite(s.at[0], s.at[1], 0, [0, 0], open()) : (s.found = true, me?.pos.x > 48 ? W.homeSite(EAST.x / U, EAST.z / U, 50, [0, 0], open()) : W.homeSite(0, 0, 28, [0, 0], open())); } // only when every lot is taken
function homeParts(p, j, s) {
  const h = s.site, k = s.who === 'newcomer' ? game.next : NAMES.indexOf(s.who), wall = s.walls ?? [1, 0, 2, 1, 0, 3, 1, 0][k % 8], top = s.top || H.ROOFS[k % 3], cover = s.roof ?? (wall === 2 ? 3 : 2), out = [];
  const part = (name, mat, o) => { const bits = pack(o.bits || fill(o.kind, o.dims).bits), {on, ...o2} = o, c = {...o2, bits, cubes: o.cubes || count(unpack(bits, o.n)), mat}, same = game.shapes.find(q => q.part && q.n === c.n && q.mat === mat && q.bits === bits && sort(q) === c.kind && q.bed === c.bed); if (same) return same; const made = {id: game.next++, name, ...c, part: true, gone: true}; game.shapes.push(made); j.shapes.push(made.id); return made; }; // parts stay out of the Library until somebody copies one
  const add = (shape, x, y, z, r, then, first) => out.push({act: 'part', shape, it: {x, y, z, r}, then, first}), low = (a, b, c, d) => [Math.min(a[0], b[0]), Math.min(a[1], b[1])];
  add(part('Home walls', wall, H.walls()), h.x - h.half, h.y, h.z - h.half, h.r, () => { const id = j.items.at(-1), it = W.find(id); if (!it || it.x !== h.x - h.half || it.y !== h.y || it.z !== h.z - h.half) return putBack(j); j.made++;
    if (s.old) { swapHome(s.old, id); j.swap = [s.old, id]; const note = `${p.name === s.who ? 'I' : p.name} made my home bigger. It has rooms and proper beds now.`; if (s.who !== 'newcomer') { mind(s.who); remember(s.who, null, note); K.feel(game.kin, s.who, p.name, 12, 'bigger'); if (NAMES.includes(j.boss)) K.feel(game.kin, s.who, j.boss, 12, 'asked'); } j.homes.push({who: s.who === 'newcomer' ? 'a newcomer' : s.who, note, swap: true}); return save(); }
    if (s.who === 'newcomer') { game.vacant.push(id); j.homes.push({who: 'the next family'}); return save(); } game.homes[s.who] = {body: id}; K.feel(game.kin, s.who, p.name, 20, 'home'); if (NAMES.includes(j.boss)) K.feel(game.kin, s.who, j.boss, 15, 'asked'); const own = s.who === p.name, note = j.auto ? 'We needed a home, so now there is one.' : own ? `I built my own home for the village, because ${j.boss} asked.` : `${p.name} built me a home of my own, because ${j.boss} asked.`; mind(s.who); if (!own) remember(s.who, null, note); j.homes.push({who: s.who, note}); save(); }, s.old ? () => { for (const id of s.mine) if (W.find(id)) j.gone.push(take(id)); } : null);
  if (h.base) add(part('Home foundation', 0, H.base(+h.base)), h.x - h.half, h.y - h.base, h.z - h.half, 0);
  for (const [name, mat, make, x, z, more = {}] of H.FURNITURE) { const s = part(name, mat === wall ? (mat === 3 ? 2 : 3) : mat, {...make(), ...more}), [w, , d] = ready(s).size(0), [a, b] = H.corner(h, x, z, w, d); add(s, a, h.y + 1 + (more.on || 0), b, h.r); }
  if (h.steep) { const [x, z] = low(H.cellAt(h, -3, 0), H.cellAt(h, 2, 2)); add(part('Home doorstep', 0, H.step()), x, h.y - 1, z, h.r & 1); }
  add(part('Home roof', cover, H.roof(top)), h.x - h.half - 1, h.y + H.WALL, h.z - h.half - 1, h.r);
  const [lx, lz] = H.cellAt(h, 4, 0); add(part('Home lamp', 5, H.lamp()), lx, W.lampAt(lx, lz), lz, 0);
  return out;
}
let planned = -1;
function seek(p, x, z, near, k, then) { p.seeking = {s: W.search(p.pos.clone(), x, z, near), k, then, t: time.value}; p.wait = .001; return SEEK; } // look for a way over the next few frames
const SEEK = Symbol('looking for a way');
function outing(p) { if (p.pos.z < -900) return shipDay(p); const w = outward(p); return w === SEEK ? null : w; }
function outward(p) { // now and then people go home for a while, and they always leave by the door
  const q = p.seeking; if (q) { if (time.value - q.t > .5) p.seeking = null; else { q.t = time.value; const r = q.s.next(); if (!r.done) { p.wait = .001; return null; } p.seeking = null; return q.then(r.value); } }
  if (planned === time.value || people.filter(o => o.seeking && time.value - o.seeking.t < .5).length > 1) { p.wait = .1; return null; } planned = time.value; // two searches at a time at most, so things stay smooth
  const toWork = duty(p); if (toWork) return toWork;
  const x = p.pos.x / U, z = p.pos.z / U, at = houses().find(h => H.inside(h, x, z)), h = lodge(p.name), way = (to, near, then = w => w) => to ? seek(p, to[0] * U, to[1] * U, near, null, then) : null; if (at) return way(H.point(at, 0, at.half + 6)); const luck = Math.random();
  if (h && luck < .3) { const b = bedOf(p.name, h); if (!b) return way(H.heart(h)); return way(b, undefined, t => { if (!t) return way(H.heart(h)); p.bed = new V3(b[0] * U, 0, b[1] * U); t.push(p.bed); return t; }); }
  if (luck < .65) { // look somebody up: children stay near a parent, others see their favorite people
    const up = isKid(p.name) ? K.life(game.kin, p.name).parents.map(s => K.split(s)[0]) : [], pals = people.filter(o => o !== p && o !== me && o.goal === null && !inside(o.pos.z)), best = pals.filter(o => up.includes(o.name))[0] || pals.sort((a, b) => K.bond(game.kin, p.name, b.name) - K.bond(game.kin, p.name, a.name) + (Math.random() - .5) * 60)[0]; if (best) return way([best.pos.x / U, best.pos.z / U], 3); }
  return null;
}
let indoors = null, indoor = 0;
function rooms(dt) { // the roof lifts and the camera looks down while the player is inside
  const h = me && mode === 'island' ? houses().find(h => H.inside(h, me.pos.x / U, me.pos.z / U) && Math.abs(me.pos.y - (h.y + 1) * U) < 1) : null, k = h ? h.x + ' ' + h.z + ' ' + game.items.length : null;
  if (k !== indoors) { indoors = k; W.veil(h); } indoor += ((h ? 1 : 0) - indoor) * (1 - Math.exp(-dt * 4)); if (indoor < .001) indoor = 0;
}
const plates = {};
function doorplates() { // whose home is this?
  const all = new Map(houses().map(h => [h.who || h.id, h])); for (const n of new Set([...all.keys(), ...Object.keys(plates).map(k => all.has(+k) ? +k : k)])) { const h = all.get(n); let on = h && me && mode === 'island' && !picking && !indoors; if (on) { const [a, b] = H.point(h, 0, h.half); tagAt.set(a * U, (h.y + 9.6) * U, b * U); on = me.pos.distanceTo(tagAt) < 14; }
    if (!on) { if (plates[n]) plates[n].hidden = true; continue; } if (!plates[n]) $('tags').append(plates[n] = el('span'));
    const mate = h.who && K.partnerOf(game.kin, n), sign = !h.who ? 'Empty home' : mate && !homeOf(mate) ? full(n) + ' and ' + full(mate) : full(n) + '’s home'; if (plates[n].textContent !== sign) plates[n].textContent = sign;
    tagAt.project(camera); plates[n].hidden = tagAt.z > 1; plates[n].style.transform = `translate(-50%,-100%) translate(${(tagAt.x + 1) / 2 * pane.w}px,${(1 - tagAt.y) / 2 * innerHeight}px)`; }
}
function work(p, dt) { // the game does the work, one step at a time
  const j = p.job; if (!j) { if (p.fighting) return; if (p.following && me) { const d = p.pos.distanceTo(me.pos); if (d > 4 && away && inside(p.pos.z)) { const [x, z] = around(p, me.pos.x, me.pos.z); p.goal = new V3(x, 0, z); p.trip = null; p.sent = true; } else if (d > 4) { const g = me.pos.clone().lerp(p.pos, 3 / d); head(p, g.x, g.z, 1.5); } else { p.goal = null; p.sent = false; p.wait = 1; p.facing = me.pos; p.greeting = .5; } } return; }
  p.wait = 1; if ((j.wait -= dt) > 0) return; const s = j.steps[0];
  if (!s) { p.job = null; p.goal = null; p.sent = false; p.greeting = 0; if (j.items.length) j.memory = tell(p, j); if (j.pieces) { if (j.done) p.words = j.done; if (j.auto && game.town.open) T.homeBuilt(game.town, p.name); if (j.auto) chronicle(`${full(p.name)} built a new home.`); toast(j.auto ? full(p.name) + ' built a home' : `${full(p.name)} finished: ${j.made} of ${j.pieces} built. ` + (phone ? 'Undo in Options takes it all back.' : 'Ctrl+Z takes it all back.')); } p.say?.(); return; }
  const next = () => { j.steps.shift(); j.clock = 0; j.wait = .35; p.goal = null; p.sent = false; };
  if (s.act === 'stop') { p.following = false; return next(); } if (s.act === 'follow') { p.following = true; return next(); }
  if (s.act === 'visit') { const h = homeOf(s.who); j.clock += dt; if (!h || j.clock > 25 || H.inside(h, p.pos.x / U, p.pos.z / U, 2.5)) return next(); const [x, z] = H.heart(h); return head(p, x * U, z * U); }
  if (s.act === 'part') { s.first?.(); if (!W.why(s.shape, s.it)) lay(p, j, s.shape, s.it); if (s.then) s.then(); next(); j.wait = .55; return; }
  if (s.act === 'home' && !(s.site ||= siteFor(s))) { j.missed++; toast(s.whose || s.old ? 'There’s no one-room home there to enlarge, or no level ground left around it' : crewed(s.who) ? s.who + ' lives on the ship' : homeOf(s.who) || homeOf(K.partnerOf(game.kin, s.who)) ? s.who + ' already has a home' : 'There’s no level, open ground left for that home'); return next(); }
  if (s.site) s.at = [s.site.x, s.site.z];
  const x = s.at[0] * U, z = s.at[1] * U, near = s.act === 'go' ? 1 : 6; j.clock += dt;
  if (Math.hypot(x - p.pos.x, z - p.pos.z) > near && j.clock < 20) { head(p, x, z, near); return; } // blocked or too far: build from here
  if (s.act === 'go') return next();
  if (s.act === 'home') { s.site = siteFor(s); p.facing = new V3(x, 0, z); p.greeting = 4; if (!s.site) return; j.steps.splice(1, 0, ...homeParts(p, j, s)); return next(); } // look again: somebody may have built there meanwhile
  const shape = game.items.length < J.LIMIT.items ? shapeFrom(s.shape, j) : null, it = shape && W.settle(shape, s.at[0], s.at[1], s.turn, s.stack, nearDoor); p.facing = new V3(x, 0, z); p.greeting = 1.2;
  if (it) { lay(p, j, shape, it); j.made++; } else j.missed++;
  p.say?.(); next();
}

/* ---------- the self-model: look at it, save it, load it ---------- */
let selfOf = null;
function showSelf(p) {
  selfOf = p; const s = mind(p.name).self, rows = [['Who I am', s.identity], ['Traits', s.traits.join(', ')], ['Mood', s.mood], ['What I want', s.wants], ['What I remember', s.memories], ['How I feel, in my own words', Object.entries(s.feelings).map(([n, f]) => n + ': ' + f)]];
  const kid = isKid(p.name); if (!kid) rows.splice(1, 0, ['Where I come from', Q.past(p.name, roots(p.name))], ['Class', classy(p.name).name + '. ' + classy(p.name).about]); if (K.flesh(game.kin, p.name)) rows.unshift(['Body', 'Warm, real, and only one life']); rows.unshift(['Age', K.spark(game.kin, p.name) ? 'A newborn spark' : kid ? 'A child, about ' + K.years(game.kin, p.name) : 'Grown up']); $('selfsleep').hidden = !level(p.name); $('selfbig').hidden = !small(lodge(p.name)); $('selfpair').hidden = !chosen() || kid || !matches(p.name).length; $('selfage').textContent = K.life(game.kin, p.name).ageless ? 'Ageless: on' : 'Ageless: off'; $('selfage').hidden = K.flesh(game.kin, p.name); $('selfage').setAttribute('aria-pressed', K.life(game.kin, p.name).ageless); treeOf(p.name); feelingsOf(p.name); workOf(p.name); if (K.life(game.kin, p.name).due !== null) rows.unshift(['News', 'Expecting a child']); if (game.mayor.who === p.name) rows.unshift(['Mayor', V.PLANS[game.mayor.plan].name + '. ' + V.PLANS[game.mayor.plan].does]); $('selfsex').textContent = {w: 'Is a woman', m: 'Is a man'}[K.sexOf(game.kin, p.name)] || 'Man or woman?'; $('selfsex').title = 'Press to change';
  $('selfname').textContent = full(p.name) + ', ' + M.LEVELS[level(p.name)].name.toLowerCase() + (mind(p.name).team ? ', on your team' : '');
  $('selfrows').replaceChildren(...rows.flatMap(([k, v]) => [el('dt', {textContent: k}), el('dd', {}, ...(Array.isArray(v) ? v.length ? v.map(t => el('p', {textContent: t})) : ['Nothing yet'] : [v || 'Still working that out']))]));
  $('self').hidden = false; $('selfclose').focus();
}
$('selfclose').onclick = () => { $('self').hidden = true; canvas.focus(); };
$('selfsleep').onclick = () => { $('self').hidden = true; if (asking?.p === selfOf) asking.stop.abort(); quit(selfOf); mind(selfOf.name).team = false; setLevel(selfOf, 0, ''); };
let forgetAt = 0; $('selfforget').onclick = () => { const b = $('selfforget'); if (Date.now() - forgetAt > 4000) { forgetAt = Date.now(); b.textContent = 'Press again to forget'; setTimeout(() => b.textContent = 'Forget everything', 4000); return; }
  forgetAt = 0; b.textContent = 'Forget everything'; if (asking?.p === selfOf) asking.stop.abort(); quit(selfOf); const {level: l, owe} = mind(selfOf.name); delete game.minds[selfOf.name]; Object.assign(mind(selfOf.name), {level: l}, owe && {owe}); selfOf.words = ''; save(); selfOf.say(); showSelf(selfOf); };
const FILE = 'Persona_PSM.json';
$('psmsave').onclick = async () => {
  const data = M.toFile(game.minds, NAMES), files = await savers;
  try { if (!files) throw 0; await files.save({filename: FILE, data}); toast(FILE + ' saved'); }
  catch (e) { if (e?.code === 'declined') return; try { await navigator.clipboard.writeText(data); toast('Saving isn’t available here, so I copied it instead. Paste it into a file called ' + FILE); } catch (x) { toast('This browser won’t let the game save a file'); } }
};
$('psmload').onclick = () => $('psmfile').click();
$('psmfile').onchange = async () => {
  const f = $('psmfile').files[0]; $('psmfile').value = ''; if (!f) return;
  try { if (f.size > 200000) throw new Error('That file is too big to be a persona file.'); const got = M.fromFile(await f.text(), NAMES); asking?.stop.abort(); for (const n in got) game.minds[n] = {level: mind(n).level, ...(mind(n).owe && {owe: true}), team: !!mind(n).team, self: M.childSafe(got[n], n, isKid), recent: []}; people.forEach(p => p.words = ''); everyone(); save(); toast('Loaded ' + Object.keys(got).join(', ')); }
  catch (e) { toast(e.message || 'That file could not be read'); }
};
/* ---------- the whole island as a file ---------- */
const BEFORE = 'bigbangbuilder-before', TRY = 'bigbangbuilder-trying', kept = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
$('islesave').onclick = async () => {
  const data = I.toFile(game, C.allArt(), await RO.everybody().catch(() => [])), files = await savers, name = 'My_island.json';
  try { if (!files) throw 0; await files.save({filename: name, data}); toast(name + ' saved'); }
  catch (e) { if (e?.code === 'declined') return; try { await navigator.clipboard.writeText(data); toast('Saving isn’t available here, so I copied your island instead. Paste it into a file called ' + name); } catch (x) { toast('This browser won’t let the game save a file'); } }
};
$('isleload').onclick = () => $('islefile').click();
$('islefile').onchange = async () => {
  const f = $('islefile').files[0]; $('islefile').value = ''; if (!f) return; let got;
  try { if (f.size > 48e6) throw Object.assign(new Error('That file is too big to be an island.'), {told: true}); got = I.fromFile(await f.text()); } catch (e) { if (!e?.told) console.error(e); return toast(e?.told ? e.message : 'That file could not be read'); }
  if (!$('menu').hidden) $('more').click(); board('Load this island?', [line('Things built', String(got.things)), line('People made or arrived', String(got.made)), ...(got.waiting.length ? [line('On the waiting list', String(got.waiting.length))] : []), el('p', {textContent: 'It takes the place of the island you have here now. If you want to keep yours, save it first.'}), el('p', {className: 'quiet', textContent: 'Only load files from people you trust to be kind. Whoever was on the strongest mind wakes up on the simpler one.'})],
    [['Replace my island', () => replace(got)], ['Save mine first', () => $('islesave').click()], ['Keep mine', shut]]);
};
async function enroll(l) { // people from a file join the waiting list. Whoever is on it already stays as they are
  for (const p of l) if (!RO.find(p.name)) try { const im = new Image(); im.src = p.art.s[0]; await im.decode(); const c = el('canvas', {width: C.TW, height: C.TH}); c.getContext('2d').drawImage(im, 0, 0, C.TW, C.TH); await RO.add({name: p.name, sex: p.sex, of: p.of, about: p.about, face: C.face(c)}, p.art); } catch (e) { console.error(e); }
}
function replace(got) { // the old island stays in this browser until the next time, if there is room for both
  const was = {game: JSON.stringify(game), art: C.allArt()}, text = I.toFile(game, was.art); clearTimeout(saveSoon); swapping = true; let safe = true;
  try { try { localStorage.setItem(BEFORE, text); } catch (e) { safe = false; localStorage.removeItem(BEFORE); } const write = () => { C.setArt(got.art); localStorage.setItem(KEY, JSON.stringify(got.game)); localStorage.setItem(TRY, '1'); }; try { write(); } catch (e) { if (!safe) throw e; localStorage.removeItem(BEFORE); write(); } }
  catch (e) { try { C.setArt({}); localStorage.setItem(KEY, was.game); C.setArt(was.art); localStorage.removeItem(TRY); } catch (x) { console.error(x); } swapping = false; return toast('This browser has no room for that island. Yours is unchanged'); }
  (got.waiting?.length ? enroll(got.waiting) : Promise.resolve()).then(again);
}
/* A new game: a fresh island in place of this one, which stays under "the island from before" when there is room. Characters the player drew go back on the waiting list */
$('newgame').onclick = () => {
  if (!$('menu').hidden) $('more').click(); const own = Object.keys(C.allArt()).length;
  board('Start a new game?', [line('Things built', String(game.items.length)), line('People here', String(NAMES.length)), el('p', {textContent: 'You begin again on an empty island, and this one ends here: the homes, the families, the friendships and the quests. If you may want it back, save it to a file first.'}), ...(own ? [el('p', {textContent: 'The characters you added yourself come along, on the waiting list.'})] : []),
    el('p', {className: 'quiet', textContent: 'If this browser has room for both, you can also go back with “Switch to the island from before” in Options.' + (kept(BEFORE) ? ' That takes the place of the older island kept there.' : '')})],
    [['Start a new game', renew], ['Save my island first', () => $('islesave').click()], ['Keep playing', shut]]);
};
let renewing = false; async function renew() {
  if (renewing) return; renewing = true; const begin = () => replace({game: fresh(), art: {}});
  try { await RO.ready; const art = C.allArt(); await enroll(Object.keys(art).map(name => ({name, sex: game.kin.is[name] || null, art: art[name]}))); const lost = Object.keys(art).filter(n => !RO.find(n));
    if (!lost.length) return begin(); board('Not everybody fits on the waiting list', [el('p', {textContent: 'These characters would not come along: ' + lost.join(', ') + '.'}), el('p', {textContent: 'Save your island first, and you can load them again from that file later.'})], [['Start anyway', begin], ['Save my island first', () => $('islesave').click()], ['Keep playing', shut]]);
  } finally { renewing = false; }
}
function again() { board('Your island is ready', [el('p', {textContent: 'The page starts again to show it. If nothing happens, reload it yourself.'})]); setTimeout(() => location.reload(), 60); }
function goBack() { let got; try { got = I.fromFile(kept(BEFORE) || '', true); } catch (e) { return toast('The island from before can’t be read any more'); } replace(got); }
$('isleback').onclick = () => { if (!$('menu').hidden) $('more').click(); board('Go back to the island you had before?', [el('p', {textContent: 'The island you see now is kept in its place, so you can switch again.'})], [['Switch islands', goBack], ['Stay here', shut]]); };
$('isleback').hidden = !kept(BEFORE);

let savers = Promise.resolve(null);
let sought = false; // whether we know by now if Claude is there
async function wakeMinds() { // Claude is only asked when a player says something; this just finds out whether it can be
  const show = () => { $('mindnote').textContent = voices ? voices.about : claude ? 'Talking to someone who is awake uses your own Claude plan. What they become is saved only in this browser.' : sought ? 'Waking people up needs a signed-in Claude account, and Claude isn’t available here. People keep to their written lines, and everything else works. After signing in, reload the page. It can still be unavailable then, depending on the account and how the page was opened.' : 'Checking whether Claude is available…'; sharpen(); everyone(); }, known = () => { sought = true; show(); };
  if (!window.claude?.use) return known(); savers = window.claude.use('downloads').catch(() => null); setTimeout(known, 8000); /* without an answer it can take over a minute to hear no */
  window.claude.use('voices').then(v => { if (v) { voices = v; show(); } }).catch(() => {}); // only the download version answers. Nobody waits for it
  claude = await window.claude.use('sample').catch(() => null); known();
}

function clearOf(x, y, w, h) { // an open bubble slides sideways, so that no window lies on its buttons
  for (const id of ['bag', 'more', 'chatwin', 'newswin', 'partywin']) {
    const {left: a, right: b, top: t, bottom: u} = $(id).getBoundingClientRect(); if (b === a || x + w <= a || x - w >= b || y <= t || y - h >= u) continue;
    const left = a - w, right = b + w, fits = [left, right].filter(v => v >= w && v <= pane.w - w).sort((m, n) => Math.abs(m - x) - Math.abs(n - x)); if (fits.length) x = fits[0];
  } return x;
}
function chats(dt) {
  windows(dt); const plainly = !screen4.look.bubbles;
  const here = mode === 'island' && me && !picking && !held && !battling(), close = here ? people.filter(p => p !== me && p.pos.distanceTo(me.pos) < NEAR + (p.near ? .8 : 0)).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos)) : [];
  if (!close.includes(spoken) || spoken.folded) spoken = close.find(p => !p.folded) || null; // one open bubble at a time; the others nearby show a small tab
  if (spoken && spoken !== asking?.p && time.value - spoken.since > 1.2 && spoken.said && spoken.said !== spoken.logged && !K.spark(game.kin, spoken.name)) heard(spoken.name, me.name, spoken.said, spoken); // what they say out loud
  if (plainly && spoken && spoken !== chats.last && !screen4.chat.writing) screen4.chat.choose(spoken.name); chats.last = plainly ? spoken : null;
  for (const p of people) {
    const was = p.near; p.near = close.includes(p); if (!p.near) { if (p.box) p.box.hidden = true; if (was && here && p !== me && asking?.p !== p) { p.line++; p.words = ''; } continue; }
    if (!p.box) bubble(p); if (!was) p.say(); if (!was) p.since = time.value; const been = time.value - p.since; if (!p.job && !p.following && (been < 6 && !p.chore || p === spoken && (been < 20 || asking?.p === p || p.box.contains(document.activeElement)))) p.meet(me.pos); // they stop and turn to you, but they do have lives to get on with
    const open = p === spoken; /* with bubbles off this is a small bar with their name and everything you can do with them; the words are only in the chat */ p.talkBox.hidden = !open; p.chip.hidden = open;
    chatAt.copy(p.pos).y += 3.45; chatAt.project(camera); p.box.hidden = chatAt.z > 1 || Math.abs(chatAt.x) > (open || p === close[0] ? 4 : 1.15); /* close by but just out of view: the open one and the nearest wait at the edge */ if (p.box.hidden) continue;
    const w = p.box.offsetWidth / 2 + 8, h = p.box.offsetHeight + 8, wide = pane.w > 760, c = $('chatwin'), low = !wide && !c.hidden && !screen4.look.fold.chat ? c.offsetTop - 8 : innerHeight - $('dock').offsetHeight - 24;
    let x = (chatAt.x + 1) / 2 * pane.w, y = (1 - chatAt.y) / 2 * innerHeight; const top = $('kira').offsetHeight + 24 + h;
    if (open && y < top) { if (pane.w < 700) y = low; else { const side = x > pane.w * .45 ? 1 : -1; x += side * (w + innerHeight * 1.1 / p.pos.distanceTo(camera.position)); y = top; } } // no room above their head: sit beside them (or low down on a phone) so the face stays visible
    x = clamp(x, w, pane.w - w); y = clamp(y, Math.min(top - 10, low), low); if (open && wide) x = clearOf(x, y, w, h);
    p.box.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`; p.box.style.zIndex = open ? 2 : 1;
  }
}

async function start(hot) {
  if (kept(TRY) === '2') throw new Error('The loaded island did not start last time'); if (kept(TRY)) try { localStorage.setItem(TRY, '2'); } catch (e) { }
  game = restore(hot?.game); { const b = game.bots; game.bots = {}; for (const r of R.ROBOTS) if (r.extra && b && typeof b === 'object' && Object.hasOwn(b, r.name) && b[r.name] === true) game.bots[r.name] = true; } casting(); robotRows(); kinship(); game.minds = M.cleanMinds(game.minds, [...NAMES, ...R.ROBOTS.filter(r => r.voice).map(r => r.name)]); game.story = R.cleanStory(game.story, M.plain); for (const e of game.story) e.s = P.quiet(e.s); game.errand = R.cleanErrand(game.errand); for (const n in game.minds) M.childSafe(game.minds[n].self, n, isKid); { const h = game.homes || {}; game.homes = {}; for (const n of NAMES) if (Object.hasOwn(h, n) && Number.isInteger(h[n]?.body)) game.homes[n] = {body: h[n].body}; game.vacant = Array.isArray(game.vacant) ? game.vacant.filter(Number.isInteger).slice(0, 40) : []; } wakeMinds();
  for (const i of [...game.items]) { const s = shapeOf(i.shape); if (s) W.add(s, i); else game.items.splice(game.items.indexOf(i), 1); } openMouth(); raiseRing(); moor(); stones(); lanes();
  if (game.draft) { const {bits, n, ...d} = game.draft; Object.assign(bench, {dims: [n, n, n]}, d, {n, bits: unpack(bits, n)}); }
  if (game.town.open) openTown(false);
  window.claude?.hot?.snapshot(() => ({game, me: me?.name}));
  game.chat = cleanChat(game.chat); screen4 = desk({$, el, phone, clamp, calm, pane, resize}); screen4.news.all(game.story.map(told).reverse()); screen4.chat.start(() => me?.name, message, () => { }); screen4.chat.all(game.chat);
  bench.carve = canCarve(); unlocked(); goals(true); library(); bar(); resize(); cam.dist = 24; cam.pitch = .26; choosing(true); step(.001); composer.render(); $('msg').hidden = true;
  const back = CAST.some(c => c[0] === hot?.me) ? become(hot.me) : null; // the page refreshed itself mid-game: carry on as the same person
  if (window.holdLoop) window.test = {SO, HAPPEN, restyle, FACES, colors, tidy, houses, lots: O, graves: GRAVES, goDown, glassBoard, step, people, cam, view, bench, B, W, Town, fray: () => fray, away: () => away, goIn, comeOut, sail, pier, A, RU, descend, cave, old, goAboard, ship, keyFound, views, attack, happen, foeAt, me: () => me, game: () => game, draw: () => composer.render(), T: THREE, renderer, camera}; else requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
  try { localStorage.removeItem(TRY); } catch (e) { }
  await back; window.arrived = arrive();
}
const fail = e => { console.error(e); $('msg').hidden = false; $('msg').textContent = 'The island could not load. Try reloading the page.'; if (!kept(TRY)) return; const go = (t, f) => $('msg').append(el('button', {textContent: t, onclick: f})); $('msg').textContent = 'The island you loaded doesn’t start here.'; swapping = true;
  if (kept(BEFORE)) go('Bring back my island from before', () => { try { const g = I.fromFile(kept(BEFORE), true); localStorage.removeItem(BEFORE); C.setArt(g.art); localStorage.setItem(KEY, JSON.stringify(g.game)); localStorage.removeItem(TRY); location.reload(); } catch (x) { console.error(x); $('msg').textContent = 'That didn’t work either. The island from before could not be read.'; } });
  go('Try it once more', () => { localStorage.setItem(TRY, '1'); location.reload(); }); go('Start a new island', () => { localStorage.removeItem(KEY); localStorage.removeItem(TRY); location.reload(); }); };
const boot = d => start(d).catch(fail);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
