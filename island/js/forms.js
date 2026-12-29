// Smooth shapes (pyramid, sphere, ovoid, donut) and trees: their maths, geometry and materials. Sizes are in building cells.
import * as THREE from 'three';
import {time, U, V3, TAU, clamp} from './core.js';

export const KINDS = {cube: 'Cube', box: 'Box', pyramid: 'Pyramid', sphere: 'Sphere', ovoid: 'Ovoid', donut: 'Donut', tree: 'Tree'};
export const FIRST = {cube: [4, 4, 4], box: [8, 3, 4], pyramid: [10, 6, 10], sphere: [8, 8, 8], ovoid: [6, 10, 6], donut: [12, 3, 12], tree: [10, 14, 10]}; // starting width, height, depth
export const STYLES = ['Leafy', 'Pine', 'Palm', 'Blossom'];
export const isSmooth = k => k === 'pyramid' || k === 'sphere' || k === 'ovoid' || k === 'donut';
const flat = ([, h, d]) => h <= d;                        // a donut lies down when it is thinner than it is deep
const tube = (thin, a, b) => Math.min(thin / Math.min(a, b), .47); // half thickness of the ring, as a share of its radius: always leaves a hole

// below zero inside the shape. x, y and z run from -1 to 1 across its box
function form(kind, dims, x, y, z) {
  if (kind === 'pyramid') return Math.max(Math.abs(x), Math.abs(z)) - (1 - y) / 2;
  if (kind === 'donut') { const [w, h, d] = dims, f = flat(dims), a = f ? tube(h, w, d) : tube(d, w, h), r = Math.hypot(x, f ? z : y), t = f ? y : z; return Math.hypot((r - 1 + a) / a, t) - 1; }
  return Math.hypot(x, y, z) - 1;
}
export function fill(kind, [w, h, d]) { // the little cubes that a shape covers, centred in an n×n×n block
  const n = Math.max(w, h, d), ox = (n - w) >> 1, oz = (n - d) >> 1, bits = new Uint8Array(n * n * n);
  for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (kind === 'box' || form(kind, [w, h, d], (x + .5) / w * 2 - 1, (y + .5) / h * 2 - 1, (z + .5) / d * 2 - 1) <= .02) bits[x + ox + n * (y + n * (z + oz))] = 1;
  return {n, bits};
}
// The height of the real surface inside one cell, so people ride on the curve and not on hidden steps. x and z from the middle, y from the bottom, in cells
export function surface(kind, dims, x, z, y0) {
  const [w, h, d] = dims; for (let k = 12; k >= 0; k--) { const y = y0 + k / 8; if (form(kind, dims, x / w * 2, y / h * 2 - 1, z / d * 2) <= 0) return y; } return null;
}
export function smooth(kind, dims) {
  const [w, h, d] = dims.map(v => v * U / 2); let g;
  if (kind === 'pyramid') {
    const a = [-w, 0, -d], b = [w, 0, -d], c = [w, 0, d], e = [-w, 0, d], t = [0, h * 2, 0];
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([e, c, t, c, b, t, b, a, t, a, e, t, a, b, c, a, c, e].flat(), 3)); g.computeVertexNormals();
  } else if (kind === 'donut') {
    const f = flat(dims), a = f ? tube(dims[1], dims[0], dims[2]) : tube(dims[2], dims[0], dims[1]), A = 96, B = 32, P = [], N = [], I = [];
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const u = i / A * TAU, v = j / B * TAU, r = 1 - a + a * Math.cos(v), x = Math.cos(u) * r, s = Math.sin(u) * r, t = Math.sin(v), nx = Math.cos(u) * Math.cos(v) / a, ns = Math.sin(u) * Math.cos(v) / a;
      if (f) { P.push(x * w, t * h + h, s * d); N.push(...new V3(nx / w, t / h, ns / d).normalize()); } else { P.push(x * w, s * h + h, t * d); N.push(...new V3(nx / w, ns / h, t / d).normalize()); }
      if (i < A && j < B) { const p = i * (B + 1) + j, q = p + B + 1; I.push(...(f ? [p, p + 1, q, q, p + 1, q + 1] : [p, q, p + 1, q, q + 1, p + 1])); }
    }
    g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  } else g = new THREE.SphereGeometry(1, 64, 44).scale(w, h, d).translate(0, h, 0);
  g.computeBoundingSphere(); return g;
}
export function grain(s) { // fine speckle, and a faint course line at every cell of height
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 lp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nlp=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 lp;float gh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
    float gn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(gh(i),gh(i+vec3(1,0,0)),f.x),mix(gh(i+vec3(0,1,0)),gh(i+vec3(1,1,0)),f.x),f.y),mix(mix(gh(i+vec3(0,0,1)),gh(i+vec3(1,0,1)),f.x),mix(gh(i+vec3(0,1,1)),gh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    float ly=lp.y/${U.toFixed(2)},lw=fwidth(ly),ln=(1.-smoothstep(0.,.03+lw,abs(fract(ly+.5)-.5)))*exp(-lw*5.);
    diffuseColor.rgb*=(.84+.2*gn(lp*2.3)+.12*gn(lp*11.))*(1.-.22*ln);`);
}

/* ---------- trees ---------- */
const sunward = 'normalize(vec3(-.42,.115,-1.))';
function sway(s) {
  s.uniforms.time = time;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;attribute float give;varying vec3 away;')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
    vec3 at=(modelMatrix*vec4(position,1.)).xyz;away=at-cameraPosition;
    transformed+=give*vec3(sin(time*1.1+at.x*.35+at.z*.3)*.10+sin(time*2.9+at.x*2.1+at.y*1.7)*.028,sin(time*2.3+at.z*1.9+at.x)*.022,cos(time*.9+at.z*.4)*.07+sin(time*3.3+at.z*2.3)*.024);`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 away;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.2,.85,.5)*pow(max(dot(normalize(away),${sunward}),0.),4.)*.55;`);
}
export const treeMats = [new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95}), new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, side: THREE.DoubleSide})];
treeMats.forEach(m => { m.onBeforeCompile = sway; m.customProgramCacheKey = () => 'tree'; });
const LOOK = [
  {bark: 0x5b4636, leaf: [0x2f5a2a, 0x5f8a34, 0x86a03c]}, {bark: 0x54402f, leaf: [0x173a30, 0x24523a, 0x3b6b45]},
  {bark: 0x8a7255, leaf: [0x2f6b34, 0x559040, 0x8fae4a]}, {bark: 0x4a3a3c, leaf: [0xd9809c, 0xf2b3c4, 0xffdbe0]}];
export const trunk = h => h >= 15 ? 2 : 1;                 // how many cells wide the solid part is
export function crown(style, [w, h]) { return style === 1 ? {y: h * .56, rx: w * .4, ry: h * .44} : style === 2 ? {y: h * .9, rx: w * .45, ry: h * .14} : {y: h * .69, rx: w * .5, ry: h * .32}; } // for pointing at it
export function tree(style, [w, h], seed) {
  let a = seed * 7919 + 13; const R = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }, S = () => R() * 2 - 1;
  const H = h * U, W = w * U / 2, L = LOOK[style], P = [], N = [], C = [], G = [], bark = [], leaf = [], col = new THREE.Color(), tones = L.leaf.map(c => new THREE.Color(c)), wood = new THREE.Color(L.bark);
  const vert = (p, n, c, g) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); C.push(c.r, c.g, c.b); G.push(g); return P.length / 3 - 1; };
  const limb = (pts, r0, r1, g0 = 0, g1 = 0) => { // a tapering tube through some points
    const curve = new THREE.CatmullRomCurve3(pts), n = Math.max(4, pts.length * 3), side = 8, f = curve.computeFrenetFrames(n), o = P.length / 3;
    for (let i = 0; i <= n; i++) { const t = i / n, p = curve.getPoint(t), r = r0 + (r1 - r0) * Math.pow(t, .8); for (let k = 0; k <= side; k++) { const u = k / side * TAU, m = f.normals[i].clone().multiplyScalar(Math.cos(u)).addScaledVector(f.binormals[i], Math.sin(u)); vert(p.clone().addScaledVector(m, r * (1 + .1 * Math.sin(u * 3 + i))), m, col.copy(wood).multiplyScalar(.75 + .4 * R()), g0 + (g1 - g0) * t); } }
    for (let i = 0; i < n; i++) for (let k = 0; k < side; k++) { const p = o + i * (side + 1) + k, q = p + side + 1; bark.push(p, p + 1, q, q, p + 1, q + 1); }
  };
  const blade = (p, dir, wide, long, n, shade, give) => { // one leaf: a folded diamond
    const s = new V3().crossVectors(dir, n).normalize().multiplyScalar(wide), m = p.clone().addScaledVector(dir, long * .45), t = R() * 2, c = tones[Math.floor(t)].clone().lerp(tones[Math.min(2, Math.floor(t) + 1)], t % 1).multiplyScalar(shade).clone();
    const q = [p, m.clone().add(s), p.clone().addScaledVector(dir, long).addScaledVector(n, -long * .12), m.clone().sub(s)].map(v => vert(v, n, c, give)); leaf.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  };
  const ball = () => { const z = S(), t = R() * TAU, r = Math.sqrt(1 - z * z); return new V3(Math.cos(t) * r, z, Math.sin(t) * r); }, up = new V3(0, 1, 0), thick = .05 * H * .5 + .09;
  if (style === 0 || style === 3) {
    const bloom = style === 3, fork = H * (bloom ? .34 : .42), top = new V3(S() * .06 * H, fork, S() * .06 * H), mid = new V3(0, H * (bloom ? .66 : .69), 0), tall = H * .3;
    limb([new V3(0, -.3, 0), new V3(S() * .04 * H, fork * .5, S() * .04 * H), top], thick * 1.35, thick * .8);
    const puffs = [], many = 11 + Math.round(W * 2.2);
    for (let i = 0; i < many; i++) { const t = i * 2.39996 + S() * .3, y = -.75 + 1.65 * (i + .5) / many, r = Math.sqrt(Math.max(0, 1 - y * y)) * (.62 + .16 * R()); puffs.push({c: new V3(Math.cos(t) * r * W, mid.y + y * tall * .72, Math.sin(t) * r * W), r: (.34 + .12 * R()) * Math.min(W, tall * 1.25)}); }
    puffs.forEach((q, i) => { if (i % 2 === 0 || q.c.y < mid.y) { const e = q.c.clone(); limb([top.clone().add(new V3(0, -.06 * H, 0)), top.clone().lerp(e, .5).add(new V3(S() * .12, .05 * H * (bloom ? -.2 : .6), S() * .12)), e], thick * .42, thick * .1, 0, .7); } });
    const size = .085 + .024 * Math.min(W, 3);
    for (const q of puffs) for (let k = Math.round((bloom ? 150 : 190) * clamp(q.r / .8, .5, 1.5)); k > 0; k--) {
      const d = ball(); d.y = d.y < -.3 ? d.y * .5 : d.y; const p = q.c.clone().addScaledVector(d, q.r * Math.pow(R(), .3)), out = p.clone().sub(mid).divide(new V3(W, tall, W)), n = d.clone().multiplyScalar(.75).add(out).add(new V3(0, .25, 0)).normalize();
      blade(p, ball().addScaledVector(d, .8).normalize(), size * (.55 + .4 * R()), size * (1.7 + R()), n, clamp(.45 + .5 * out.length() + .22 * out.y, .3, 1.15), .6 + .4 * R());
    }
  } else if (style === 1) {
    limb([new V3(0, -.3, 0), new V3(S() * .02 * H, H * .5, S() * .02 * H), new V3(0, H * .98, 0)], thick * 1.05, .02, 0, .5);
    const rows = Math.round(8 + H * 1.5);
    for (let i = 0; i < rows; i++) { const t = i / (rows - 1), y = H * (.17 + .8 * t), reach = W * (.95 * Math.pow(1 - t, .85) + .05), arms = Math.round(6 + 7 * (1 - t));
      for (let k = 0; k < arms; k++) { const u = (k + i * .618 + S() * .16) / arms * TAU, out = new V3(Math.cos(u), 0, Math.sin(u)), len = reach * (.82 + .28 * R()), droop = -.32 - .12 * R();
        for (let j = Math.ceil(len * 9); j > 0; j--) { const s = j / Math.ceil(len * 9), p = out.clone().multiplyScalar(len * s); p.y = y + len * (droop * s + .16 * s * s); const side = new V3(-out.z, 0, out.x);
          for (const e of [-1, 1]) blade(p, out.clone().addScaledVector(side, e * (.75 + .3 * R())).add(new V3(0, -.12 + .22 * S(), 0)).normalize(), .05, .2 + .22 * (1 - s) * Math.min(1, len), out.clone().multiplyScalar(.6).add(up).normalize(), .45 + .65 * s, .25 + .6 * s); } } }
    for (let k = 0; k < 12; k++) blade(new V3(0, H * .93, 0), new V3(S() * .4, 1, S() * .4).normalize(), .04, .35, ball(), 1, .6);
  } else {
    const u = R() * TAU, bend = .13 * H, tip = new V3(Math.cos(u) * bend, H * .88, Math.sin(u) * bend); limb([new V3(0, -.3, 0), new V3(tip.x * .12, H * .3, tip.z * .12), new V3(tip.x * .5, H * .62, tip.z * .5), tip], thick * .95, thick * .55, 0, .5);
    const fronds = 17; for (let k = 0; k < fronds; k++) { const t = (k + S() * .2) / fronds * TAU, out = new V3(Math.cos(t), 0, Math.sin(t)), side = new V3(-out.z, 0, out.x), len = W * (.95 + .2 * R()), lift = k % 2 ? .75 : .3, spine = s => tip.clone().addScaledVector(out, len * s * (1 - .12 * s)).add(new V3(0, len * (lift * s - (.38 + lift) * s * s), 0));
      limb([spine(0), spine(.35), spine(.7), spine(1)], .035, .008, .5, 1);
      for (let j = 0; j < 26; j++) { const s = .1 + .9 * j / 25, p = spine(s), along = spine(Math.min(1, s + .03)).sub(spine(s - .03)).normalize(); for (const e of [-1, 1]) blade(p, side.clone().multiplyScalar(e).addScaledVector(along, .75).add(new V3(0, -.28 - .2 * R(), 0)).normalize(), .038 + .012 * W, len * .34 * Math.sin(Math.PI * (.14 + .8 * s)) + .06, up.clone().addScaledVector(out, .3).normalize(), .6 + .5 * s, .5 + .5 * s); } }
    for (let k = 0; k < 4; k++) { const t = k * 1.7, c = tip.clone().add(new V3(Math.cos(t) * .16, -.15, Math.sin(t) * .16)), g = new THREE.IcosahedronGeometry(.12, 1), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); bark.push(vert(v.clone().add(c), v.normalize(), col.set(0x5a3b22), .5)); } }
  }
  const g = new THREE.BufferGeometry(), f = (v, s) => new THREE.Float32BufferAttribute(v, s);
  g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('color', f(C, 3)); g.setAttribute('give', f(G, 1)); g.setIndex([...bark, ...leaf]); g.addGroup(0, bark.length, 0); g.addGroup(bark.length, leaf.length, 1); g.computeBoundingSphere(); return g;
}
