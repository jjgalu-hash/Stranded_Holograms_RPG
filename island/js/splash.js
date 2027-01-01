// Water balloons, dropped through the ship's telescope. Somebody down there is the target, and there are three balloons. A balloon takes a moment to fall and people don't stand still, so aim ahead of them.
// Harmless on purpose: nobody gets hurt, and nobody likes the player less for it. The rules are at the top, what it looks like and the buttons below.
import * as THREE from 'three';
export const DROPS = 3, FALL = 1.8, HIT = 1.5, NEAR = 3.4; // balloons, seconds in the air, metres for a hit and for a few splashes
const own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
export const fresh = () => ({hits: 0, games: 0, row: 0, best: 0});
export function clean(o) { const s = fresh(); for (const k in s) { const v = own(o, k); if (Number.isInteger(v) && v > 0) s[k] = Math.min(v, 1e6); } return s; }
export class Round { // one target, three balloons. tick says what just happened: 'hit', 'near', 'roof' or 'miss'
  constructor(who) { this.who = who; this.left = DROPS; this.air = null; this.over = false; this.won = false; }
  drop(x, z) { if (this.over || this.air || this.left < 1) return false; this.left--; this.air = {x, z, t: 0}; return true; }
  tick(dt, x, z, under = false) { // where the target is, and whether there is a roof over them
    const a = this.air; if (!a || (a.t += dt) < FALL) return null; this.air = null; const d = Math.hypot(a.x - x, a.z - z), what = d <= HIT ? under ? 'roof' : 'hit' : d <= NEAR && !under ? 'near' : 'miss'; if (what === 'hit') this.won = this.over = true; else if (!this.left) this.over = true; return what;
  }
}
export const SAYS = { // what they shout up
  open: ['Wha… it’s not even raining! Oh, you.', 'Ha! Right on the head. Do it again. No, don’t.', 'I’m soaked! Who taught you to aim like that?', 'Very funny. I’m coming up there with a bucket.', 'And I had just dried off from yesterday.'],
  shy: ['…Was that necessary?', 'I saw that. I’m not laughing. This is just my face.', 'Fine. That was a good throw. Don’t tell anybody I said so.'],
  ice: ['How childish. And your aim was only lucky.', 'I am not wet. I am simply not dry.', 'You have a whole spaceship, and this is what you do with it.'],
  kid: ['AGAIN! AGAIN!', 'It’s raining on only me! I’m magic!', 'Hee hee hee! Now do my parents!'],
  near: ['Hey! Who’s up there?', 'Was that a bird? That was a very big bird.', 'Missed me! Only my shoes are wet.'],
};
const any = l => l[Math.floor(Math.random() * l.length)];
export function balloons({$, el, scene, camera, pane, at, pick, tell, full, kind, top, stroll, done, note, burst, keepFocus}) {
  let r = null, last = null, idle = 0, flown = null; const box = $('scopedrop'), line = el('p', {}), dots = el('span', {className: 'drops8'}), go = el('button', {className: 'go', textContent: 'Drop water balloons', onclick: () => start()}), stop = el('button', {textContent: 'Stop', onclick: () => end()}), row = el('div', {className: 'row'}, go, stop), cross = el('i', {id: 'scopecross'}), arrow = el('i', {id: 'scopearrow'}); line.setAttribute('role', 'status'); box.append(line, dots, row); $('scopenames').append(cross, arrow);
  const mesh = (g, m) => { const e = new THREE.Mesh(g, m); e.visible = false; scene.add(e); return e; }, ball = mesh(new THREE.SphereGeometry(.55, 20, 14), new THREE.MeshStandardMaterial({color: '#ff5f8d', roughness: .25, emissive: '#ff5f8d', emissiveIntensity: .35})), shade = mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#06222c', transparent: true, opacity: .4, depthWrite: false})), ring = mesh(new THREE.RingGeometry(1.15, 1.5, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffd23c', transparent: true, opacity: .9, depthWrite: false, depthTest: false})); shade.renderOrder = ring.renderOrder = 2;
  const on = () => !!r && !r.over, ground = () => { let y = top(at.x, at.z); const z = at.z + (y - 1) * .31; y = top(at.x, z); return [at.x, y, at.z + (y - 1) * .31]; }; // the spot right under the cross
  function paint(text) { if (text !== undefined) line.textContent = text; line.hidden = !line.textContent; dots.hidden = !r; dots.replaceChildren(...Array.from({length: DROPS}, (_, i) => el('i', {className: r && i < r.left ? '' : 'gone'}))); dots.setAttribute('aria-label', `${r?.left || 0} balloons left`); go.textContent = on() ? 'Drop' : r ? 'Next target' : 'Drop water balloons'; go.disabled = on() && !!r.air; go.title = on() ? 'Space does the same' : ''; stop.hidden = !r; cross.hidden = !on(); box.classList.toggle('on', !!r); }
  function start() { if (on()) return drop(); const p = pick(last); if (!p) return paint('Nobody is out and about down there right now. Try again in a moment.'); last = p; r = new Round(p); idle = 0; paint(`Your target is ${full(p.name)}. A balloon takes two seconds to fall, so aim ahead.`); keepFocus(); }
  function drop() { const [x, y, z] = ground(); if (!on() || !r.drop(x, z)) return; flown = {from: camera.position.clone().lerp(new THREE.Vector3(x, y, z), .3), to: new THREE.Vector3(x, y, z)}; note('drop'); paint(''); keepFocus(); }
  function end() { const p = r?.who; if (on() && p) p.brisk = false; r = null; flown = null; ball.visible = shade.visible = ring.visible = false; cross.hidden = arrow.hidden = true; paint(''); }
  function land(what) { const p = r.who, n = full(p.name), t = flown.to; burst(t, what === 'hit'); note(what); flown = null; ball.visible = shade.visible = false; const left = r.left ? ` ${r.left === 1 ? 'One balloon' : r.left + ' balloons'} left.` : '';
    if (what === 'hit') { const k = kind(p), first = r.left === DROPS - 1; p.brisk = false; paint(`${first ? 'First try! ' : 'Splash! '}${n}: “${any(SAYS[k])}”`); } else if (what === 'near') { p.brisk = true; paint(`So close. ${n}: “${any(SAYS.near)}”${left}`); } else paint(`${what === 'roof' ? `It burst on the roof over ${n}.` : 'Missed.'}${left}`); if (r.over) { if (!r.won) { p.brisk = false; line.textContent += ` ${n} stays dry today.`; } done(p, r.won, r.left === DROPS - 1); paint(); } }
  function tick(dt, d) { // once per frame while the player looks through the telescope
    arrow.hidden = true; if (!r) return; const p = r.who; if (on() && !tell(p)) { r = null; flown = null; ball.visible = shade.visible = ring.visible = false; return paint(`${full(p.name)} just left. Pick another target.`); }
    const w = pane.w, h = innerHeight; cross.style.transform = `translate(-50%,-50%) translate(${w / 2}px,${h / 2}px)`; if (on()) { idle = p.goal ? 0 : idle + dt; if (idle > .8) { idle = 0; stroll(p); } }
    ring.visible = on(); if (on()) { ring.position.set(p.pos.x, p.pos.y + .12, p.pos.z); ring.scale.setScalar(Math.max(1, d / 45)); const v = p.pos.clone().project(camera), x = v.x * w / 2, y = -v.y * h / 2, m = Math.min(w, h) * .43, q = Math.hypot(x, y); if (q > m) { arrow.hidden = false; arrow.style.transform = `translate(-50%,-50%) translate(${w / 2 + x / q * m * .9}px,${h / 2 + y / q * m * .9}px) rotate(${Math.atan2(y, x)}rad)`; } }
    if (r.air && flown) { const k = Math.min(1, (r.air.t + dt) / FALL); ball.visible = shade.visible = true; ball.position.lerpVectors(flown.from, flown.to, k ** 1.5); ball.scale.set(1, 1.18, 1).multiplyScalar(Math.max(1, d / 45)); shade.position.copy(flown.to).y += .1; shade.scale.setScalar(.3 + HIT * k); const what = r.tick(dt, p.pos.x, p.pos.z, top(p.pos.x, p.pos.z) > p.pos.y + 1.7); if (what) land(what); }
  }
  end(); return {tick, drop, end, on, start, target: () => on() ? r.who : null, round: () => r};
}
