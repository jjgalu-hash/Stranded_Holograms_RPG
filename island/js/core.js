// Shared by every file: renderer, scene, camera, sky, sizes.
import * as THREE from 'three';
export const $ = id => document.getElementById(id), TAU = Math.PI * 2, V3 = THREE.Vector3;
export const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const phone = matchMedia('(pointer:coarse)').matches;
export const pane = {side: 0, get w() { return innerWidth - this.side; }}; // the game's part of the window: the chat panel can take a strip on the right
export const clamp = THREE.MathUtils.clamp;
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
export const U = .5;                                     // one building cell, in metres
export const canvas = $('c');
export let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}); }
catch (e) { $('msg').textContent = 'This game needs WebGL, which this browser has turned off.'; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(42, 1, .1, 500);
export const time = {value: 0};
export const SUN = new V3(-.42, .115, -1).normalize();

export const SKY = `
vec3 sky(vec3 d){
  float h=max(d.y,0.), side=max(0.,.5+.5*dot(normalize(d.xz+1e-5),normalize(vec2(-.42,-1.))));
  vec3 low=mix(vec3(.05,.13,.15),vec3(.95,.34,.13),pow(side,5.));
  vec3 mid=mix(vec3(.02,.075,.1),vec3(.2,.11,.13),pow(side,3.));
  vec3 c=mix(low,mid,smoothstep(0.,.24,h));
  return mix(c,vec3(.006,.026,.045),smoothstep(.12,.7,h));
}`;
export const sunSize = {value: .078}; // how big the sun looks
const skyMat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, uniforms: {time, disc: sunSize},
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `uniform float time,disc;varying vec3 d;${SKY}
  float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  void main(){vec3 n=normalize(d),c=sky(n);
    float a=acos(clamp(dot(n,normalize(vec3(-.42,.115,-1.))),-1.,1.));
    c+=vec3(1.,.45,.2)*(.3+(disc-.078)*2.)*exp(-max(a-(disc-.078),0.)*7.);
    // long thin clouds, lit from below by the sun
    vec2 q=n.xz/(n.y+.16);float m=vn(q*vec2(.7,2.2)+time*.006)*.6+vn(q*vec2(1.9,5.)+4.)*.3+vn(q*vec2(4.,11.))*.14;
    float cl=smoothstep(.52,.86,m)*smoothstep(.02,.12,n.y)*smoothstep(.85,.3,n.y);
    c=mix(c,mix(vec3(.05,.1,.13),vec3(1.1,.42,.24),exp(-a*1.15)),cl*.6);
    c=mix(c,mix(vec3(1.5,.5,.18),vec3(2.,1.15,.6),smoothstep(.03,.2,n.y)),smoothstep(disc,disc-.003,a));
    vec3 g=n*130.,i=floor(g);
    c+=vec3(.8,.9,1.)*step(.995,h3(i))*smoothstep(.45,.0,length(fract(g)-.5))*smoothstep(.2,.55,n.y)*(1.-cl);
    gl_FragColor=vec4(c,1.);}`});
export const skyBall = new THREE.Mesh(new THREE.SphereGeometry(220, 48, 32), skyMat);
skyBall.renderOrder = -10; scene.add(skyBall);
{
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat));
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(s, .02).texture; scene.environmentIntensity = 1.9;
}
export const sun = new THREE.DirectionalLight(0xffa873, 3.6); sun.position.set(-34, 26, -70);
sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
Object.assign(sun.shadow.camera, {left: -48, right: 48, top: 40, bottom: -34, near: 10, far: 170});
scene.add(sun);
const fill = new THREE.DirectionalLight(0x9fd8dc, 1.0); fill.position.set(20, 30, 34); scene.add(fill);
scene.add(new THREE.HemisphereLight(0x9cc9d6, 0x3a4a35, .7));

// Walk a ray through a grid of unit cells until test(x,y,z,t) is true. Returns the cell, the face it came in by, and the distance.
export function march(o, d, far, test) {
  const c = [Math.floor(o.x), Math.floor(o.y), Math.floor(o.z)], D = [d.x, d.y, d.z], O = [o.x, o.y, o.z];
  const s = D.map(Math.sign), step = D.map(v => v ? Math.abs(1 / v) : Infinity), next = D.map((v, i) => v ? (v > 0 ? c[i] + 1 - O[i] : O[i] - c[i]) * step[i] : Infinity);
  let t = 0, n = [0, 0, 0];
  while (t < far) {
    if (test(c[0], c[1], c[2], t)) return {cell: c, n, t};
    const a = next[0] < next[1] ? (next[0] < next[2] ? 0 : 2) : (next[1] < next[2] ? 1 : 2);
    t = next[a]; next[a] += step[a]; c[a] += s[a]; n = [0, 0, 0]; n[a] = -s[a];
  }
  return null;
}
