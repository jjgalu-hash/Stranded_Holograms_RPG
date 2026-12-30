// Shapes made of little cubes: data, geometry, materials and Library pictures.
import * as THREE from 'three';
import {isSmooth, fill, smooth, grain, tree, treeMats, trunk} from './forms.js';
import {renderer, scene, time, U, V3} from './core.js';

export const MAX = 16;
export const at = (n, x, y, z) => x + n * (y + n * z);
export const solid = n => new Uint8Array(n * n * n).fill(1);
export const count = bits => bits.reduce((a, b) => a + b, 0);
export const pack = bits => { const b = new Uint8Array(Math.ceil(bits.length / 8)); bits.forEach((v, i) => { if (v) b[i >> 3] |= 1 << (i & 7); }); return btoa(String.fromCharCode(...b)); };
export const unpack = (s, n) => { const b = atob(s), o = new Uint8Array(n * n * n); for (let i = 0; i < o.length; i++) o[i] = b.charCodeAt(i >> 3) >> (i & 7) & 1; return o; };

/* ---------- materials ---------- */
export const MATS = [
  {name: 'Stone', css: '#b3a99b', color: 0xb8a897, roughness: .78},
  {name: 'Sand', css: '#e0b98a', color: 0xe0b98a, roughness: .85},
  {name: 'Clay', css: '#c8593c', color: 0xc8593c, roughness: .7},
  {name: 'Slate', css: '#2f4650', color: 0x2f4650, roughness: .5},
  {name: 'Brass', css: '#d9a441', color: 0xe0a53c, roughness: .3, metalness: .9},
  {name: 'Light', css: '#7fe6ff', color: 0x4a90a0, roughness: .4, emissive: 0x3fc4e8, emissiveIntensity: .8},
];
// Every outer edge gets a rounded, light-catching bevel, and joins between cubes a fine groove. All of it is shading, not extra polygons.
export function dress(s) {
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
    attribute vec4 edge;attribute vec3 tan;attribute vec2 fuv;attribute vec2 ao;varying vec4 vEdge;varying vec3 vT,vB;varying vec2 vF,vAo;`)
    .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
    vEdge=edge;vF=fuv;vAo=ao;vT=normalMatrix*tan;vB=normalMatrix*cross(normal,tan);`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec4 vEdge;varying vec3 vT,vB;varying vec2 vF,vAo; // vAo.x: how open the corner is; vAo.y: a random shade per little cube
    float bev(float d){return smoothstep(.17,.0,d);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    vec2 fw=fwidth(vF),sm=min(vF,1.-vF);float seam=1.-min(smoothstep(0.,.035+fw.x,sm.x),smoothstep(0.,.035+fw.y,sm.y));seam*=exp(-max(fw.x,fw.y)*4.);
    diffuseColor.rgb*=(.9+.2*vAo.y)*(1.-.34*seam)*mix(.3,1.,vAo.x);
    float rim=max(max(vEdge.x*bev(vF.x),vEdge.y*bev(1.-vF.x)),max(vEdge.z*bev(vF.y),vEdge.w*bev(1.-vF.y)));
    diffuseColor.rgb*=1.+.3*rim;`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    normal=normalize(normal-vT*vEdge.x*bev(vF.x)+vT*vEdge.y*bev(1.-vF.x)-vB*vEdge.z*bev(vF.y)+vB*vEdge.w*bev(1.-vF.y));`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    totalEmissiveRadiance*=(1.-.45*seam)*mix(.45,1.,vAo.x)*(.8+.4*vAo.y);`);
}
export const solidMats = MATS.map(({name, css, ...m}) => { const k = new THREE.MeshStandardMaterial(m); k.onBeforeCompile = dress; k.customProgramCacheKey = () => 'cubes'; return k; });
export const smoothMats = MATS.map(({name, css, ...m}) => { const k = new THREE.MeshStandardMaterial(m); k.onBeforeCompile = grain; k.customProgramCacheKey = () => 'smooth'; return k; });
export const matOf = s => s.kind === 'tree' ? treeMats : isSmooth(s.kind) ? smoothMats[s.mat] : solidMats[s.mat];
const ghost = tint => new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {time, tint: {value: new THREE.Color(tint)}, fade: {value: 1}},
  vertexShader: `attribute vec4 edge;attribute vec2 fuv;varying vec4 e;varying vec2 f;varying vec3 w,n;void main(){e=edge;f=fuv;n=normalize(mat3(modelMatrix)*normal);vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
  fragmentShader: `uniform float time,fade;uniform vec3 tint;varying vec4 e;varying vec2 f;varying vec3 w,n;void main(){
    vec2 q=fwidth(f)*1.6+.03;float l=max(max(e.x*step(f.x,q.x),e.y*step(1.-q.x,f.x)),max(e.z*step(f.y,q.y),e.w*step(1.-q.y,f.y)));
    float s=.5+.5*sin((w.y*9.-time*1.4)*6.2832);s=mix(s,.5,clamp(fwidth(w.y*9.)*1.5-.2,0.,1.));
    float g=1.-abs(dot(normalize(w-cameraPosition),n));
    gl_FragColor=vec4(tint*(.13+.1*s+.35*g*g+l*1.5)*fade,1.);}`});
export const okMat = ghost('#5fd8ff'), badMat = ghost('#ff4a38'), popMat = ghost('#8fe8ff'), pickMat = ghost('#ffb26b');

/* ---------- geometry: only faces that touch air ---------- */
const AX = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [1, 0, 0]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [0, 1, 0]]]; // normal, tangent
export function build(bits, n, [ox, oy, oz] = [n / 2, 0, n / 2]) {
  const P = [], N = [], T = [], E = [], F = [], A = [], I = [];
  const has = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < n && y < n && z < n && bits[at(n, x, y, z)] ? 1 : 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (has(x, y, z)) for (const [nm, t] of AX) {
    const [a, b, c] = nm; if (has(x + a, y + b, z + c)) continue;
    const s = [b * t[2] - c * t[1], c * t[0] - a * t[2], a * t[1] - b * t[0]], X = x + a, Y = y + b, Z = z + c;   // s = normal × tangent
    const side = (d, k) => [has(X + d[0] * k, Y + d[1] * k, Z + d[2] * k), has(x + d[0] * k, y + d[1] * k, z + d[2] * k)];
    const [l, r, d, u] = [side(t, -1), side(t, 1), side(s, -1), side(s, 1)], e = [l, r, d, u].map(([up, flat]) => !up && !flat ? 1 : 0);
    const diag = (i, j) => has(X + t[0] * i + s[0] * j, Y + t[1] * i + s[1] * j, Z + t[2] * i + s[2] * j);
    const ao = (p, q, k) => p && q ? 0 : (3 - p - q - k) / 3, base = P.length / 3, w = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453, shade = w - Math.floor(w);
    const q = [[-1, -1, ao(l[0], d[0], diag(-1, -1))], [1, -1, ao(r[0], d[0], diag(1, -1))], [1, 1, ao(r[0], u[0], diag(1, 1))], [-1, 1, ao(l[0], u[0], diag(-1, 1))]];
    for (const [i, j, o] of q) {
      P.push(...[x + .5 + (a + t[0] * i + s[0] * j) / 2 - ox, y + .5 + (b + t[1] * i + s[1] * j) / 2 - oy, z + .5 + (c + t[2] * i + s[2] * j) / 2 - oz].map(v => v * U));
      N.push(a, b, c); T.push(...t); E.push(...e); F.push((i + 1) / 2, (j + 1) / 2); A.push(o, shade);
    }
    const k = q[0][2] + q[2][2] < q[1][2] + q[3][2] ? 1 : 0;
    I.push(base + k, base + 1 + k, base + 2 + k, base + k, base + 2 + k, base + (3 + k) % 4);
  }
  const g = new THREE.BufferGeometry(), f = (v, s) => new THREE.Float32BufferAttribute(v, s);
  g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('tan', f(T, 3)); g.setAttribute('edge', f(E, 4)); g.setAttribute('fuv', f(F, 2)); g.setAttribute('ao', f(A, 2)); g.setIndex(I);
  if (P.length) g.computeBoundingSphere(); return g;
}

/* ---------- a Library shape, ready to place ---------- */
const cache = new Map();
export function ready(shape) {
  let s = cache.get(shape.id); if (s) return s;
  if (shape.kind === 'tree') { // only the trunk is solid, so people can roll under the leaves
    const h = shape.dims[1], t = trunk(h), cells = []; for (let y = 0; y < h - 1; y++) for (let x = 0; x < t; x++) for (let z = 0; z < t; z++) cells.push([x, y, z]);
    s = {h, turns: [cells, cells, cells, cells], size: () => [t, h, t], geo: tree(shape.style, shape.dims, shape.seed)}; cache.set(shape.id, s); return s;
  }
  const made = isSmooth(shape.kind) && fill(shape.kind, shape.dims), n = made ? made.n : shape.n, bits = made ? made.bits : unpack(shape.bits, n), lo = [n, n, n], hi = [-1, -1, -1], cells = [];
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (bits[at(n, x, y, z)]) { const c = [x, y, z]; cells.push(c); c.forEach((v, i) => { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); }); }
  if (made) { const [w, h, d] = shape.dims; lo[0] = (n - w) >> 1; lo[1] = 0; lo[2] = (n - d) >> 1; hi[0] = lo[0] + w - 1; hi[1] = h - 1; hi[2] = lo[2] + d - 1; }
  const [w, h, d] = hi.map((v, i) => v - lo[i] + 1); // empty rows around a carved shape don't count when placing it
  const turns = [cells.map(c => c.map((v, i) => v - lo[i]))];
  for (let r = 1, W = w, D = d; r < 4; r++, [W, D] = [D, W]) turns.push(turns[r - 1].map(([x, y, z]) => [z, y, W - 1 - x]));
  s = {bits, h, turns, size: r => r & 1 ? [d, h, w] : [w, h, d], geo: made ? smooth(shape.kind, shape.dims) : build(bits, n, [lo[0] + w / 2, lo[1], lo[2] + d / 2])};
  cache.set(shape.id, s); return s;
}

/* ---------- pictures for the Library ---------- */
const booth = new THREE.Scene(), eye = new THREE.PerspectiveCamera(24, 1, .1, 200), PIX = 192, shot = new THREE.WebGLRenderTarget(PIX, PIX, {samples: 4, colorSpace: THREE.SRGBColorSpace, type: THREE.UnsignedByteType});
booth.environment = scene.environment; booth.environmentIntensity = 2.4;
{ const a = new THREE.DirectionalLight(0xffc9a0, 4.2), b = new THREE.DirectionalLight(0x9fe0ea, 1.7); a.position.set(-3, 6, 3.5); b.position.set(6, 2, 2); booth.add(a, b); }
export function picture(shape) { const s = ready(shape); return photo(new THREE.Mesh(s.geo, matOf(shape))); }
export function photo(m, from = [.62, .52, .82], bright = 1.15, curve = 1 / 2.2) {
  if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere(); const b = m.geometry.boundingSphere, d = b.radius / Math.sin(12 * Math.PI / 180) * 1.02;
  booth.add(m); eye.position.set(...from).normalize().multiplyScalar(d).add(b.center); eye.lookAt(b.center);
  const px = new Uint8Array(PIX * PIX * 4), was = renderer.getClearAlpha(); renderer.setClearAlpha(0);
  renderer.setRenderTarget(shot); renderer.clear(); renderer.render(booth, eye); renderer.readRenderTargetPixels(shot, 0, 0, PIX, PIX, px); renderer.setRenderTarget(null); renderer.setClearAlpha(was); booth.remove(m);
  const c = document.createElement('canvas'); c.width = c.height = PIX; const x = c.getContext('2d'), im = x.createImageData(PIX, PIX), enc = v => 255 * Math.min(1, Math.pow(v / 255 * bright, curve));
  for (let j = 0; j < PIX; j++) for (let i = 0; i < PIX; i++) { const p = ((PIX - 1 - j) * PIX + i) * 4, q = (j * PIX + i) * 4; for (let k = 0; k < 3; k++) im.data[q + k] = enc(px[p + k]); im.data[q + 3] = px[p + 3]; }
  x.putImageData(im, 0, 0); return c.toDataURL('image/png');
}
