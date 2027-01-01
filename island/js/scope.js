// The ship's telescope: the islands as they are at this moment, seen from high above. The game goes on meanwhile; only the camera is somewhere else.
export function telescope({$, el, camera, pane, clamp, people, full, where, village, town, changed, stars, game}) { // game(at): the water balloons, see splash.js. where(person): are they down there? changed(on): the islands have to be drawn, or not any more
  const at = {x: 0, z: 0}, to = {x: 0, z: 0, d: 48}, keys = new Set(), names = new Map(), fingers = new Map(); let d = 60, apart = 0;
  const play = game(at), me = {on: false, at, keys, open, close, aim, key, play, look: (x, z) => go([x, z])}, lens = $('scopelens'), size = () => d * .77 / innerHeight; // how many metres one pixel is, about
  const go = ([x, z], far) => { to.x = x; to.z = z; if (far) to.d = far; }, zoom = k => { to.d = clamp(to.d * k, 14, 150); }, wide = () => 60 * clamp(innerHeight / pane.w, 1, 1.9);
  function open() { me.on = true; const v = village(); at.x = to.x = v[0]; at.z = to.z = v[1]; d = wide() * 1.7; to.d = wide(); $('scope').hidden = false; $('scopetown').hidden = !town(); document.body.classList.add('spying'); changed(true); $('scopeclose').focus({preventScroll: true}); }
  function close() { if (!me.on) return; me.on = false; play.end(); keys.clear(); fingers.clear(); $('scope').hidden = true; document.body.classList.remove('spying'); for (const e of names.values()) e.remove(); names.clear(); changed(false); }
  function key(e) { if ((e.code === 'Space' || e.code === 'Enter') && play.on()) { e.preventDefault(); if (!e.repeat) play.drop(); } else if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === '+' || e.key === '=') zoom(.8); else if (e.key === '-') zoom(1.25); }
  function aim(dt, dir) { // where the camera is, and who can be seen
    let x = 0, y = 0; for (const k of keys) { x += dir[k][0]; y += dir[k][1]; } to.x += x * dt * d * .6; to.z -= y * dt * d * .6; to.x = clamp(to.x, -48, town() ? 138 : 48); to.z = clamp(to.z, -48, 48);
    const k = 1 - Math.exp(-dt * 7); at.x += (to.x - at.x) * k; at.z += (to.z - at.z) * k; d += (to.d - d) * (1 - Math.exp(-dt * 3)); camera.position.set(at.x, 1 + d * .955, at.z + d * .296); camera.lookAt(at.x, 1, at.z); camera.updateMatrixWorld();
    const w = pane.w, h = innerHeight, r = Math.min(w, h) * .44, p = camera.position.clone(), here = new Set(); let n = 0;
    for (const q of people()) { if (!where(q)) continue; p.copy(q.pos).y += 3.2; p.project(camera); const sx = (p.x + 1) / 2 * w, sy = (1 - p.y) / 2 * h; if (p.z > 1 || Math.hypot(sx - w / 2, sy - h / 2) > r) continue; here.add(q); n++; let e = names.get(q); if (!e) { names.set(q, e = el('span', {textContent: full(q.name)})); $('scopenames').append(e); } e.className = q === play.target() ? 'target' : ''; e.style.transform = `translate(-50%,-100%) translate(${sx}px,${sy}px)`; }
    play.tick(dt, d); for (const [q, e] of names) if (!here.has(q)) { e.remove(); names.delete(q); } const s = n ? `${n} ${n === 1 ? 'person' : 'people'} in sight, right now` : 'Nobody in sight. Drag to look around'; if ($('scopesum').textContent !== s) $('scopesum').textContent = s;
  }
  lens.addEventListener('pointerdown', e => { lens.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); apart = 0; });
  lens.addEventListener('pointermove', e => { const f = fingers.get(e.pointerId); if (!f) return; const n = fingers.size; to.x -= (e.clientX - f[0]) * size() / n; to.z -= (e.clientY - f[1]) * size() / n; fingers.set(e.pointerId, [e.clientX, e.clientY]); if (n === 2) { const [a, b] = [...fingers.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (apart) zoom(apart / g); apart = g; } });
  for (const t of ['pointerup', 'pointercancel']) lens.addEventListener(t, e => { fingers.delete(e.pointerId); apart = 0; });
  lens.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(e.deltaY * .001)); }, {passive: false});
  $('scopeclose').onclick = close; $('scopein').onclick = () => zoom(.75); $('scopeout').onclick = () => zoom(1.33); $('scopehome').onclick = () => go(village(), wide()); $('scopetown').onclick = () => go(town(), wide()); $('scopestars').onclick = () => { close(); stars(); };
  return me;
}
