// The island: ground, sea, grass, rocks and drifting lights.
import * as THREE from 'three';
import {scene, time, SKY, V3, TAU, phone, calm, clamp, camera, U} from './core.js';

const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = smooth(0, 1, x - i), g = smooth(0, 1, y - j); return (h2(i, j) * (1 - f) + h2(i + 1, j) * f) * (1 - g) + (h2(i, j + 1) * (1 - f) + h2(i + 1, j + 1) * f) * g; };
const fbm = (x, y) => vn(x, y) * .55 + vn(x * 2.1 + 7, y * 2.1) * .3 + vn(x * 4.3, y * 4.3 + 3) * .15;

export const PLAIN = 1.5, SPAN = 120;                    // height of the flat middle; width of the ground mesh
const HILLS = [[17, -17, 11, 9.5], [27, -6, 8, 5], [-27, 9, 8.5, 5.5], [6, 27, 6, 2.2]]; // x, z, radius, height
// Both islands grew by about a quarter once the village got crowded. They only grew outwards, away from the sandbar, so everything inland stays exactly where it was. grown: 0 is the land as it was at first, 1 with the cape, 2 as it is now
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), wider = (a, from, to, by) => 1 + by * smooth(from, to, Math.abs(wrap(a)) * 57.3);
function first(x, z, grown = 2) { // the island everybody starts on
  const r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > 80) return PLAIN - 6.85; const e = r / (37 * (1 + .12 * Math.sin(3 * a + 1) + .07 * Math.sin(5 * a + 2.3) + .04 * Math.sin(9 * a))), h = isle1(x, z, r, e); if (grown < 2 || e < .74) return h; const w = wider(a, 45, 80, .215); return w === 1 ? h : Math.max(h, isle1(x, z, r, e / w));
}
function isle1(x, z, r, e) { // e: 0 in the middle, 1 at the shore
  let h = PLAIN - 1.35 * smooth(.74, 1, e) - 5.5 * smooth(.97, 1.5, e);
  const wild = smooth(12.5, 19, r);                      // the middle stays perfectly flat for building
  if (wild) {
    h += wild * (fbm(x * .16, z * .16) - .5) * 1.1 * smooth(1.2, .8, e);
    for (const [cx, cz, cr, ch] of HILLS) { const d = Math.hypot(x - cx, z - cz) / cr; if (d < 1.6) { const k = smooth(1.5, 0, d); h += wild * ch * k * (.72 + .56 * fbm(x * .22 + cx, z * .22)); } }
  }
  return h;
}
// The new land in the east, joined to the first island by a sandbar. Nothing on the first island changes height, so old saves stay as they were.
export const EAST = {x: 105, z: 12, r: 56}, FAR = {x0: -60, x1: 190, z0: -146, z1: 90}, MID = -78; // its middle and size; the box around all the land; where the northern island's own piece of ground begins
const BAR = [36, 5, 68, 8.5], RISE = [[150, 34, 9, 6], [147, -18, 8, 4.5]];
// kept free of homes, in metres: a main street with stores along it, fields to the south, woods to the east. x0, z0, x1, z1
export const ZONES = {street: [76, -3, 128, 25], farms: [76, 29, 128, 60], woods: [130, -34, 168, 62]};
// The north shore, behind the cave, reaches further out than it once did: room for the glitches, away from the homes. grown: 0 gives the land as it was before
const cape = a => { const d = wrap(a + Math.PI / 2) * 57.3; return .2 * smooth(40, 24, -d) * smooth(32, 19, d); };
function second(x, z, grown = 2) {
  const dx = x - EAST.x, dz = z - EAST.z, r = Math.hypot(dx, dz); if (r > 110) return PLAIN - 6.85; const a = Math.atan2(dz, dx), s = 1 + .06 * Math.sin(3 * a + .4) + .05 * Math.sin(5 * a + 1) + .03 * Math.sin(11 * a), e = r / (EAST.r * (s + cape(a) * Math.min(1, grown))), h = isle2(x, z, e); if (grown < 2 || e < .8) return h; const w = wider(a - Math.PI, 50, 85, .23); return w === 1 ? h : Math.max(h, isle2(x, z, r / (EAST.r * w * (s + cape(a) * .7))));
}
function isle2(x, z, e) {
  let h = PLAIN - 1.35 * smooth(.84, 1, e) - 5.5 * smooth(.98, 1.35, e); if (e < 1.1) h += (fbm(x * .1, z * .1) - .5) * .5 * smooth(1.1, .8, e);
  for (const [cx, cz, cr, ch] of RISE) { const d = Math.hypot(x - cx, z - cz) / cr; if (d < 1.5) h += ch * smooth(1.5, 0, d) * (.72 + .56 * fbm(x * .22 + cx, z * .22)); }
  return h;
}
function bar(x, z) { const [ax, az, bx, bz] = BAR, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1), d = Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)), wide = 4.2 + 6.5 * (2 * t - 1) ** 2; return .85 - 6.2 * Math.max(smooth(wide, wide + 6.4, d), smooth(39, 34, x)); } // wider towards both shores, so there are no sharp corners in the water's edge to get caught in
// A small third island in the north for the cave and the glitches, well away from the homes, and the sandbar that leads there. grown: 3 has it, 2 doesn't
export const NORTH = {x: 110, z: -108, r: 27}; const SPIT = [107, -56, 110, -86];
function third(x, z) {
  const dx = x - NORTH.x, dz = z - NORTH.z, r = Math.hypot(dx, dz); if (r > 50) return PLAIN - 6.85; const a = Math.atan2(dz, dx), e = r / (NORTH.r * (1 + .05 * Math.sin(3 * a + 2) + .05 * Math.sin(5 * a + .6) + .03 * Math.sin(9 * a)));
  return PLAIN - 1.35 * smooth(.8, 1, e) - 5.5 * smooth(.97, 1.4, e) + (e < 1.1 ? (fbm(x * .1, z * .1) - .5) * .5 * smooth(1.1, .8, e) : 0);
}
function spit(x, z) { const [ax, az, bx, bz] = SPIT, t = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1), d = Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)), wide = 3.4 + 6 * (2 * t - 1) ** 2; return .85 - 6.2 * smooth(wide, wide + 6, d); }
export const ground = (x, z, grown = 3) => { if (z > -45 || x < 65 || x > 155) return both(x, z, grown); const h = both(x, z, grown); return grown < 3 ? h : Math.max(h, third(x, z), spit(x, z)); };
const both = (x, z, grown) => { if (x < 34) return first(x, z, grown); const l = Math.max(first(x, z, grown), second(x, z, grown)), b = bar(x, z), h = Math.max(l, b); if (h >= .85 || x > 74) return h; // dry land stays as it is. The corners under water, where the sandbar meets a shore, are filled in round
  const k = 4.5 * smooth(34, 40, x) * smooth(74, 66, x) * smooth(18, 11, Math.abs(z - 6.5)), m = k - Math.abs(l - b); return m > 0 ? Math.min(.85, h + m * m / (4 * k)) : h; };
export const near = (x, z) => Math.hypot(x, z) < 50 || Math.hypot(x - EAST.x, z - EAST.z) < (x > 60 ? 82 : 70) || x > 38 && x < 58 && z > -4 && z < 16 || Math.hypot(x - NORTH.x, z - NORTH.z) < 36 || Math.abs(x - 109) < 12 && z < -50 && z > -90; // where people and pieces may be
const slope = (x, z) => Math.hypot(ground(x + .4, z) - ground(x - .4, z), ground(x, z + .4) - ground(x, z - .4)) / .8;
// the town's road and its fields, in metres
export const ROAD = [[43, 5], [58, 7], [74, 12], [128, 12], [133, 18]], PLOTS = Array.from({length: 12}, (_, i) => [84 + i % 4 * 10, 35 + Math.floor(i / 4) * 8]), PLOT = [3.6, 2.4];
export const onRoad = (x, z) => { let m = 99; for (let i = 1; i < ROAD.length; i++) { const [a, b] = ROAD[i - 1], [c, d] = ROAD[i], t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2), 0, 1); m = Math.min(m, Math.hypot(x - a - t * (c - a), z - b - t * (d - b))); } return m; };
const bare = (x, z) => x > 42 && (onRoad(x, z) < 2.3 || PLOTS.some(([a, b]) => Math.abs(x - a) < PLOT[0] + .3 && Math.abs(z - b) < PLOT[1] + .3));
export const grassy = (x, z) => { if (bare(x, z)) return 0; const h = ground(x, z); return smooth(.7, 1.25, h + (vn(x * .5, z * .5) - .5) * .6) * (1 - smooth(.6, .95, slope(x, z))); };

/* ---------- ground ---------- */
export const gridAt = {value: new THREE.Vector4(0, 0, 0, 0)}; // x, z, radius, strength of the building grid
const shaped = (x0, z0, x1, z1, S) => {
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.round((x1 - x0) * S), Math.round((z1 - z0) * S)).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), A = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = ground(x, z), g = grassy(x, z), n = fbm(x * .3, z * .3), s = slope(x, z);
    p.setY(i, h);
    c.set(0xc9a27c).lerp(A.set(0x8d7566), smooth(.35, -.3, h));              // dry sand, then wet
    c.lerp(A.set(0x57605f).multiplyScalar(.75 + n * .6), smooth(.55, .85, s)); // bare rock on steep sides
    c.lerp(A.set(0x24493a).lerp(new THREE.Color(0x4c6b3c), n), g);
    c.toArray(col, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); return geo;
};
const landMat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95});
landMat.onBeforeCompile = s => {
  s.uniforms.gridAt = gridAt;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 wp;uniform vec4 gridAt;
    float gh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float gn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(gh(i),gh(i+vec2(1,0)),f.x),mix(gh(i+vec2(0,1)),gh(i+vec2(1,1)),f.x),f.y);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
    diffuseColor.rgb*=.72+.38*gn(wp.xz*1.7)+.26*gn(wp.xz*7.);`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
    if(gridAt.w>0.){vec2 q=wp.xz/${U.toFixed(2)},f=fwidth(q),g=abs(fract(q-.5)-.5)/max(f,1e-4);float l=(1.-min(min(g.x,g.y),1.))*exp(-max(f.x,f.y)*3.);
      totalEmissiveRadiance+=vec3(.25,.75,.85)*l*gridAt.w*smoothstep(gridAt.z,gridAt.z*.25,length(wp.xz-gridAt.xy));}`);
};
for (const g of [shaped(-SPAN / 2, -SPAN / 2, SPAN / 2, SPAN / 2, phone ? 1.25 : 1.8333), shaped(SPAN / 2, MID, FAR.x1, FAR.z1, phone ? .9 : 1.4), shaped(70, FAR.z0, 150, MID, phone ? .9 : 1.4)]) { const land = new THREE.Mesh(g, landMat); land.receiveShadow = land.castShadow = true; scene.add(land); }

/* ---------- sea ---------- */
const HW = 480, HD = 448, LX = FAR.x1 - FAR.x0, LZ = FAR.z1 - FAR.z0, hd = new Float32Array(HW * HD);
for (let j = 0; j < HD; j++) for (let i = 0; i < HW; i++) hd[j * HW + i] = ground((i + .5) / HW * LX + FAR.x0, (j + .5) / HD * LZ + FAR.z0);
const hTex = new THREE.DataTexture(null, HW, HD, THREE.RedFormat, THREE.UnsignedByteType);
{ // 8-bit copy filters smoothly on every graphics card
  const b = new Uint8Array(HW * HD); for (let i = 0; i < b.length; i++) b[i] = Math.round(clamp((hd[i] + 3) / 4, 0, 1) * 255);
  hTex.image = {data: b, width: HW, height: HD}; hTex.minFilter = hTex.magFilter = THREE.LinearFilter; hTex.unpackAlignment = 1; hTex.needsUpdate = true;
}
export const sea = new THREE.Mesh(new THREE.CircleGeometry(215, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({transparent: true, uniforms: {time, hTex: {value: hTex}},
  vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader: `uniform float time;uniform sampler2D hTex;varying vec3 w;${SKY}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float wave(vec2 p){float t=time*.6;return vn(p*.45+vec2(t*.5,t*.3))*.55+vn(p*1.1-vec2(t*.6,-t*.35))*.28+vn(p*2.7+vec2(-t,t*.8))*.12;}
  void main(){
    vec3 v=w-cameraPosition;float far=length(v);v/=far;
    float e=.12,a=wave(w.xz),k=exp(-far*.012);vec3 n=normalize(vec3((a-wave(w.xz+vec2(e,0.)))/e*.42*k,1.,(a-wave(w.xz+vec2(0.,e)))/e*.42*k));
    vec2 uv=(w.xz-vec2(${FAR.x0.toFixed(1)},${FAR.z0.toFixed(1)}))/vec2(${LX.toFixed(1)},${LZ.toFixed(1)});float in01=step(max(abs(uv.x-.5),abs(uv.y-.5)),.497);
    float depth=mix(3.,3.-texture2D(hTex,uv).r*4.,in01);
    vec3 r=reflect(v,n);r.y=abs(r.y);float f=.04+.96*pow(1.-max(dot(-v,n),0.),5.);
    vec3 deep=mix(vec3(.05,.24,.25),vec3(.008,.055,.075),smoothstep(0.,2.6,depth));
    vec3 c=mix(deep,sky(r),clamp(f*1.1,0.,1.));
    vec3 s=normalize(vec3(-.42,.115,-1.));c+=vec3(1.6,.7,.3)*pow(max(dot(normalize(r),s),0.),170.)*2.2+vec3(1.,.4,.18)*pow(max(dot(normalize(r),s),0.),14.)*.16;
    // foam rolls up the beach and fades
    float roll=depth*3.4+time*.55+vn(w.xz*.4)*2.4, foam=smoothstep(.72,1.,sin(roll*3.1416)*.5+.5)*smoothstep(1.15,.1,depth)*smoothstep(.25,.62,vn(w.xz*3.2+time*.2));
    foam=max(foam,smoothstep(.16,.02,depth+.09*sin(time*.9+w.x*.5))*.75);
    c=mix(c,vec3(.95,.82,.74)*.75,foam*in01*.8);
    c=mix(c,sky(normalize(vec3(v.x,.015,v.z))),smoothstep(70.,205.,far));
    gl_FragColor=vec4(c,mix(smoothstep(-.06,.9,depth)*.5+.5,1.,smoothstep(.2,1.5,depth))*smoothstep(-.12,.02,depth));}`}));
sea.frustumCulled = false; scene.add(sea);

/* ---------- grass ---------- */
export const MOST = 10; // people the grass bends around
export const movers = {value: Array.from({length: MOST}, () => new THREE.Vector4(0, -99, 0, 1))};
const COUNT = phone ? 32000 : 111000, root = [], seedA = [];
for (let i = 0, k = 0; i < COUNT * 6 && k < COUNT; i++) {
  const pick = Math.random(), o = pick < .07 ? NORTH : pick < .57 ? EAST : null, a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (o === NORTH ? 28 : o ? 78 : 47), x = Math.cos(a) * r + (o ? o.x : 0), z = Math.sin(a) * r + (o ? o.z : 0), thick = vn(x * .23 + 5, z * .23) * .75 + vn(x * .7, z * .7 + 9) * .35;
  if (grassy(x, z) * smooth(.3, .62, thick) < Math.random()) continue;
  root.push(x, ground(x, z) - .02, z, (.2 + .42 * Math.random()) * (.55 + thick * .8)); seedA.push(Math.random() * TAU, Math.random()); k++;
}
const blade = new THREE.InstancedBufferGeometry();
blade.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.38, .5, 0, .38, .5, 0, 0, 1, 0], 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
const roots = new THREE.InstancedBufferAttribute(new Float32Array(root), 4), full = roots.array.slice();
blade.setAttribute('root', roots); blade.setAttribute('sd', new THREE.InstancedBufferAttribute(new Float32Array(seedA), 2)); blade.instanceCount = root.length / 4;
export const grass = new THREE.Mesh(blade, new THREE.ShaderMaterial({side: THREE.DoubleSide, uniforms: {time, movers, wind: {value: calm ? .25 : 1}},
  vertexShader: `attribute vec4 root;attribute vec2 sd;uniform float time,wind;uniform vec4 movers[${MOST}];varying float y,q,far;varying vec3 vd;
  void main(){y=position.y;q=sd.y;float h=root.w,c=cos(sd.x),s=sin(sd.x);
    vec3 p=vec3(position.x*.055*c,0.,position.x*.055*s);
    float g=sin(root.x*.35+root.z*.22+time*1.5)*.5+sin(root.x*1.1-time*2.6+sd.x)*.22;
    vec2 b=vec2(-s,c)*(.12+.28*sd.y)+vec2(.7,.35)*(g*.4+.2)*wind;
    for(int i=0;i<${MOST};i++){vec2 d=root.xz-movers[i].xz;float l=length(d);b+=d/max(l,.05)*smoothstep(1.35,.35,l)*2.4*step(abs(root.y-movers[i].y),1.);}
    float bl=length(b);b/=max(1.,bl*.75);
    p.xz+=b*y*y*h;p.y=y*h*(1.-.22*dot(b,b)*y);
    vec3 w=root.xyz+p;vd=w-cameraPosition;far=length(vd);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);if(h<.001)gl_Position=vec4(2.,2.,2.,1.);}`,
  fragmentShader: `varying float y,q,far;varying vec3 vd;void main(){vec3 v=vd/far;
    float back=pow(max(dot(v,normalize(vec3(-.42,.115,-1.))),0.),3.);
    vec3 c=mix(vec3(.012,.04,.026),mix(vec3(.075,.17,.065),vec3(.2,.2,.07),q),y);
    c+=vec3(.75,.34,.09)*back*y*y*.75;gl_FragColor=vec4(c,1.);}`}));
grass.frustumCulled = false; scene.add(grass);
export function mow(taken) { // hide grass wherever something has been built
  const a = roots.array; for (let i = 0; i < a.length; i += 4) a[i + 3] = taken(a[i], full[i + 1], a[i + 2]) ? 0 : full[i + 3]; roots.needsUpdate = true;
}

/* ---------- rocks ---------- */
export const rocks = [], stones1 = []; // stones1: where the rocks were before the islands grew. The woods were laid out around them
{
  const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = .72 + .5 * fbm(v.x * 1.4 + v.y + 5, v.z * 1.4 - v.y + 5); v.multiplyScalar(k); v.y = Math.max(v.y, -.5) * .8; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  const list = [], R = i => h2(i * 3.7, 11.3);
  for (let i = 0; list.length < 46 && i < 4000; i++) {
    const a = R(i) * TAU, r = 19 + R(i + .5) * 33, x = Math.cos(a) * r, z = Math.sin(a) * r, h = first(x, z, 1);
    if (h < -2.6 || (h > .9 && R(i + .2) > .2)) continue;
    list.push([x, h, z, .35 + Math.pow(R(i + .7), 3) * (h < .3 ? 2.4 : 1.3), a * 5]);
  }
  for (let i = list.length - 1; i >= 0; i--) if (Math.abs(ground(list[i][0], list[i][2], 1) - list[i][1]) > .05) list.splice(i, 1); // where the sandbar and the new land are now
  for (let i = 0, n = 0; n < 34 && i < 3000; i++) { // the new land's own rocks, along its shore and on its hills
    const a = R(i + 5000) * TAU, r = 40 + R(i + 5000.5) * 30, x = EAST.x + Math.cos(a) * r, z = EAST.z + Math.sin(a) * r, was = Math.max(first(x, z, 1), second(x, z, 0)), h = was; if (h < -2.6 || h > .75 && h < 3 || Math.hypot(x - 50, z - 6) < 16 || Math.hypot(x, z) < 46) continue; n++; if (Math.abs(ground(x, z, 1) - was) < .05) list.push([x, h, z, .35 + Math.pow(R(i + 5000.7), 3) * 2.4, a * 5]);
  }
  for (let i = 0, n = 0; n < 9 && i < 400; i++) { const a = -Math.PI / 2 + (R(i + 9000) - .55) * 1.1, r = 58 + R(i + 9000.5) * 16, x = EAST.x + Math.cos(a) * r, z = EAST.z + Math.sin(a) * r, h = ground(x, z, 1); if (h < -2.2 || h > .7) continue; n++; list.push([x, h, z, .4 + Math.pow(R(i + 9000.7), 3) * 2.4, a * 5]); } // and along the cape
  for (const [x, , z, s] of list) if (s > .5) stones1.push([x, z, s * .8]); for (let i = list.length - 1; i >= 0; i--) if (Math.abs(ground(list[i][0], list[i][2]) - list[i][1]) > .05) list.splice(i, 1);
  for (let i = 0, n = 0; n < 11 && i < 500; i++) { const a = R(i + 7000) * TAU, r = 23 + R(i + 7000.5) * 12, x = NORTH.x + Math.cos(a) * r, z = NORTH.z + Math.sin(a) * r, h = ground(x, z); if (h < -2.2 || h > .7 || Math.abs(x - 109) < 14 && z > NORTH.z) continue; n++; list.push([x, h, z, .4 + Math.pow(R(i + 7000.7), 3) * 2.2, a * 5]); } // around the northern island
  for (let i = 0, n = 0; n < 34 && i < 4000; i++) { // and along the shores as they are now
    const over = i % 3 > 0, a = R(i + 12000) * TAU, r = over ? 50 + R(i + 12000.5) * 34 : 30 + R(i + 12000.5) * 22, x = Math.cos(a) * r + (over ? EAST.x : 0), z = Math.sin(a) * r + (over ? EAST.z : 0), h = ground(x, z); if (h < -2 || h > .5 || h - ground(x, z, 1) < .3 || over && Math.abs(wrap(a)) < .45 /* the boat comes in here */ || list.some(q => Math.hypot(q[0] - x, q[2] - z) < 3)) continue; n++; list.push([x, h, z, .35 + Math.pow(R(i + 12000.7), 3) * 2.2, a * 5]);
  }
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({color: 0x4e5a5b, roughness: .82}), list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z, s, t], i) => { o.position.set(x, y + s * .12, z); o.rotation.set(0, t, 0); o.scale.set(s, s * (.7 + h2(i, 2) * .7), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (s > .5) rocks.push([x, z, s * .8]); });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m);
  // far sea stacks, so the horizon isn't empty
  const far = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({color: 0x172a30}), 9);
  [[-150, -95, 9, 22], [-139, -102, 5, 10], [34, -212, 13, 15], [54, -204, 7, 27], [262, -20, 14, 22], [250, -4, 7, 11], [-120, 120, 14, 12], [-108, 130, 6, 20], [60, 150, 9, 13]].forEach(([x, z, s, y], i) => { o.position.set(x, 0, z); o.rotation.set(0, i * 2, 0); o.scale.set(s, y, s); o.updateMatrix(); far.setMatrixAt(i, o.matrix); });
  far.computeBoundingSphere(); scene.add(far);
}

/* ---------- drifting lights ---------- */
const flies = new THREE.BufferGeometry(); {
  const n = 200, s = new Float32Array(n * 4), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const over = i > 100, a = Math.random() * TAU, r = 5 + Math.random() * (over ? 56 : 35), x = Math.cos(a) * r + (over ? EAST.x : 0), z = Math.sin(a) * r + (over ? EAST.z : 0); p.set([x, Math.max(ground(x, z), .2) + .4 + Math.random() * 2.4, z], i * 3); for (let k = 0; k < 4; k++) s[i * 4 + k] = Math.random(); }
  flies.setAttribute('position', new THREE.BufferAttribute(p, 3)); flies.setAttribute('s', new THREE.BufferAttribute(s, 4));
}
export const ratio = {value: 1};
const fly = new THREE.Points(flies, new THREE.ShaderMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: {time, ratio},
  vertexShader: `attribute vec4 s;uniform float time,ratio;varying float a;void main(){vec3 p=position+vec3(sin(time*.3*(.5+s.x)+s.y*9.),sin(time*.5+s.z*9.)*.4,cos(time*.27*(.5+s.w)+s.x*9.))*1.2;a=pow(.5+.5*sin(time*(.6+s.x)+s.w*20.),3.);vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=(2.+s.y*3.)*ratio*11./-m.z;}`,
  fragmentShader: `varying float a;void main(){gl_FragColor=vec4(vec3(1.5,1.,.45)*a*smoothstep(.5,.0,length(gl_PointCoord-.5)),1.);}`}));
fly.frustumCulled = false; fly.renderOrder = 60; scene.add(fly);

export function follow() { sea.position.set(camera.position.x, 0, camera.position.z); }
