import * as THREE from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const $ = id => document.getElementById(id), TAU = Math.PI * 2;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const phone = matchMedia('(pointer:coarse)').matches;
const clamp = THREE.MathUtils.clamp, V3 = THREE.Vector3;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

/* ---------- sizes, in metres ---------- */
const BALL = .46, DECK = 1.02, TUBE = .64, TALL = 2.12; // ball radius, platform height, capsule radius and height
const COLS = 16, ROWS = 8, WALK = 12;                    // sprite sheet layout
const ARENA = 12;

/* ---------- renderer ---------- */
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}); }
catch (e) { $('msg').textContent = 'This demo needs WebGL, which this browser has turned off.'; throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, 1, .1, 400);
const time = {value: 0};

/* ---------- dusk sky, shared by the background, the metal reflections and the ground's far edge ---------- */
const SKY = `
vec3 sky(vec3 d){
  float h=max(d.y,0.), side=.5+.5*dot(normalize(d.xz+1e-5),normalize(vec2(-.35,-1.)));
  vec3 low=mix(vec3(.018,.07,.08),vec3(.62,.17,.07),pow(side,7.));
  vec3 mid=mix(vec3(.008,.036,.046),vec3(.06,.045,.06),pow(side,4.));
  vec3 c=mix(low,mid,smoothstep(0.,.2,h));
  return mix(c,vec3(.002,.01,.016),smoothstep(.1,.6,h));
}`;
const skyMat = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false,
  vertexShader: `varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 d;${SKY}
  float h3(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
  void main(){vec3 n=normalize(d),c=sky(n);
    vec3 s=normalize(vec3(-.42,.115,-1.));float a=acos(clamp(dot(n,s),-1.,1.));
    float disc=smoothstep(.092,.089,a);
    c+=vec3(1.,.42,.2)*.22*exp(-a*8.);
    c=mix(c,mix(vec3(.95,.26,.1),vec3(1.05,.55,.28),smoothstep(.03,.2,n.y)),disc);
    vec3 g=n*130.,i=floor(g);float r=h3(i);
    c+=vec3(.8,.9,1.)*step(.996,r)*smoothstep(.45,.0,length(fract(g)-.5))*smoothstep(.12,.5,n.y)*(1.-disc);
    gl_FragColor=vec4(c,1.);}`});
const skyBall = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), skyMat);
scene.add(skyBall);
{
  const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 24), skyMat));
  const p = new THREE.PMREMGenerator(renderer);
  scene.environment = p.fromScene(s, .02).texture; scene.environmentIntensity = 2.6;
}
const sun = new THREE.DirectionalLight(0xffa070, 2.4); sun.position.set(-8, 5, -18); scene.add(sun);
const fill = new THREE.DirectionalLight(0x9fd8dc, 1.1); fill.position.set(6, 9, 10); scene.add(fill);

/* ---------- monuments: shapes a builder might have made ---------- */
{
  const stone = new THREE.MeshStandardMaterial({color: 0x5d7a7c, roughness: .8});
  const put = (g, x, y, z, ry = 0, rx = 0) => { const m = new THREE.Mesh(g, stone); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); scene.add(m); };
  const carved = (n, size, cut, x, z, ry) => { // an n×n×n cube with small cubes taken away
    const at = [], has = (a, b, c) => a >= 0 && b >= 0 && c >= 0 && a < n && b < n && c < n && !cut(a - (n - 1) / 2, b - (n - 1) / 2, c - (n - 1) / 2);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) for (let c = 0; c < n; c++)
      if (has(a, b, c) && !(has(a + 1, b, c) && has(a - 1, b, c) && has(a, b + 1, c) && has(a, b - 1, c) && has(a, b, c + 1) && has(a, b, c - 1))) at.push([a, b, c]);
    const u = size / n, m = new THREE.InstancedMesh(new THREE.BoxGeometry(u * .95, u * .95, u * .95), stone, at.length), k = new THREE.Matrix4();
    at.forEach(([a, b, c], i) => m.setMatrixAt(i, k.makeTranslation((a - (n - 1) / 2) * u, (b + .5) * u, (c - (n - 1) / 2) * u)));
    m.position.set(x, 0, z); m.rotation.y = ry; m.computeBoundingSphere(); scene.add(m);
  };
  carved(10, 8, (x, y, z) => Math.hypot(x, y, z) < 5.4, 9, -24, .5);
  carved(10, 6, (x, y, z) => (Math.abs(x) < 2 && Math.abs(y) < 2) || (Math.abs(y) < 2 && Math.abs(z) < 2) || (Math.abs(x) < 2 && Math.abs(z) < 2), -25, -10, .3);
  carved(10, 7, (x, y, z) => x + z > y + 1, 23, 9, -.7);
  put(new THREE.TorusGeometry(5, 1.35, 24, 64), -17, 4.6, -29, .35);
  put(new THREE.ConeGeometry(5.5, 7, 4), 25, 3.5, -15, .5);
  put(new THREE.SphereGeometry(2.6, 40, 28).scale(1, 1.5, 1), -20, 3.6, 13);
  put(new THREE.ConeGeometry(4, 5.5, 4), -8, 2.75, 27, .2);
  put(new THREE.TorusGeometry(3.4, 1, 20, 56), 9, 1, 26, 0, Math.PI / 2);
}

/* ---------- polished ground ---------- */
const N = 5;
const spots = {value: Array.from({length: N}, () => new THREE.Vector4())}, spotCol = {value: Array.from({length: N}, () => new THREE.Color())};
const mark = {value: new V3(0, 0, -1)}; // x, z, strength of the "go here" ring
const ground = new Reflector(new THREE.CircleGeometry(190, 64), {textureWidth: 512, textureHeight: 512, clipBias: .002, multisample: 0,
  shader: {name: 'Ground', uniforms: {color: {value: null}, tDiffuse: {value: null}, textureMatrix: {value: null}},
    vertexShader: `uniform mat4 textureMatrix;varying vec4 vU;varying vec3 w;void main(){vU=textureMatrix*vec4(position,1.);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;varying vec4 vU;varying vec3 w;
    uniform vec4 spots[${N}];uniform vec3 spotCol[${N}];uniform vec3 mark;uniform float time;${SKY}
    float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
    float grid(vec2 p,float s){vec2 q=p/s,f=fwidth(q),g=abs(fract(q-.5)-.5)/max(f,1e-4);return (1.-min(min(g.x,g.y)*.7,1.))*exp(-max(f.x,f.y)*5.);}
    void main(){
      vec3 v=w-cameraPosition;float far=length(v);v/=far;
      vec2 cell=floor(w.xz/2.);float t=h2(cell);
      float fres=pow(1.-max(-v.y,0.),4.);
      vec2 u=vU.xy/vU.w,b=vec2(.0012,.004)*(1.+t*2.);
      vec3 r=texture2D(tDiffuse,u).rgb*.36+texture2D(tDiffuse,u+b).rgb*.16+texture2D(tDiffuse,u-b).rgb*.16+texture2D(tDiffuse,u+b*vec2(-2.,2.)).rgb*.16+texture2D(tDiffuse,u+b*vec2(2.,-2.)).rgb*.16;
      vec3 c=vec3(.012,.034,.038)*(.75+.5*t)+r*mix(.3,.85,fres)*(.8+.3*t);
      c+=vec3(.05,.12,.125)*grid(w.xz,2.);
      for(int i=0;i<${N};i++){float d=length(w.xz-spots[i].xy);
        c*=mix(1.,smoothstep(.02,.55,d),.85);
        c+=spotCol[i]*spots[i].z*(.2*exp(-d*d*.9)+.1*smoothstep(.05,.0,abs(d-.78)));}
      float d=length(w.xz-mark.xy),R=.35+.12*sin(time*5.);
      c+=vec3(1.,.42,.22)*max(mark.z,0.)*(smoothstep(.05,0.,abs(d-R))+.5*smoothstep(.09,.05,d));
      c=mix(c,sky(normalize(vec3(v.x,0.02,v.z))),smoothstep(22.,120.,far));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}});
Object.assign(ground.material.uniforms, {spots, spotCol, mark, time});
ground.rotation.x = -Math.PI / 2; scene.add(ground);

/* ---------- ball skin: drawn once, with bold panels so you can see it roll ---------- */
function ballMaps() {
  const W = 1024, H = 512, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); return [c, x, x.createImageData(W, H)]; };
  const [a, ax, ad] = mk(), [e, ex, ed] = mk();
  const corners = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) corners.push([x / 1.7321, y / 1.7321, z / 1.7321]);
  for (let j = 0, i = 0; j < H; j++) for (let k = 0; k < W; k++, i += 4) {
    const th = (j + .5) / H * Math.PI, ph = (k + .5) / W * TAU, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph);
    const top = Math.acos(Math.min(1, Math.max(Math.abs(x), Math.abs(y), Math.abs(z)))); // angle to the nearest of 6 hubs
    let best = 0; for (const c of corners) best = Math.max(best, x * c[0] + y * c[1] + z * c[2]);
    const cor = Math.acos(Math.min(1, best)), seam = Math.min(Math.abs(Math.abs(x) - Math.abs(y)), Math.abs(Math.abs(y) - Math.abs(z)), Math.abs(Math.abs(x) - Math.abs(z)));
    let v = [206, 214, 208], g = 0;                                       // shell
    if (seam < .022 && top > .5) v = [22, 32, 35];                         // seams
    if (top < .5) v = [30, 44, 48];                                        // dark hub
    if (top < .2) v = [232, 120, 78];                                      // coral centre
    if (top > .4 && top < .45) g = 255;                                    // light ring
    if (cor < .16) v = cor < .1 ? [232, 120, 78] : [22, 32, 35];           // corner studs
    ad.data.set([...v, 255], i); ed.data.set([g, g, g, 255], i);
  }
  ax.putImageData(ad, 0, 0); ex.putImageData(ed, 0, 0);
  const T = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
  return [T(a), T(e)];
}
const [ballMap, ballGlow] = ballMaps();

/* ---------- shapes shared by everyone ---------- */
const P2 = (x, y) => new THREE.Vector2(x, y);
const capsulePts = (r, h, round = .5, n = 14) => { const p = [P2(r, 0), P2(r, h - round)]; for (let i = 1; i <= n; i++) { const a = i / n * Math.PI / 2; p.push(P2(Math.max(.0001, r - round + Math.cos(a) * round), h - round + Math.sin(a) * round)); } p.push(P2(.0001, h)); return p; };
const GEO = {
  ball: new THREE.SphereGeometry(BALL, 48, 32),
  deck: new THREE.LatheGeometry([P2(.0001, -.05), P2(.36, -.05), P2(.4, -.2), P2(.45, -.2), P2(.56, -.1), P2(.7, -.07), P2(.74, -.03), P2(.74, .02), P2(.71, .05), P2(.66, .05), P2(.64, .015), P2(.3, .015), P2(.28, .04), P2(.2, .04), P2(.18, .02), P2(.0001, .02)], 72),
  ring: new THREE.TorusGeometry(.742, .014, 8, 90).rotateX(Math.PI / 2),
  lip: new THREE.TorusGeometry(TUBE, .012, 8, 90).rotateX(Math.PI / 2),
  lens: new THREE.CircleGeometry(.185, 40).rotateX(-Math.PI / 2),
  arm: new THREE.CapsuleGeometry(.05, .3, 6, 12),
  wheel: new THREE.CylinderGeometry(.085, .085, .07, 24).rotateZ(Math.PI / 2),
  nose: new THREE.BoxGeometry(.2, .035, .03),
  glass: new THREE.LatheGeometry(capsulePts(TUBE, TALL), 72),
  // the projection: leaves the lens, flares out, then fills the capsule right to the top
  beam: new THREE.LatheGeometry([P2(.17, .03), P2(.2, .07), P2(.3, .14), P2(.44, .22), P2(.55, .33), P2(.59, .48), ...capsulePts(.59, TALL - .06, .48).slice(1)], 72),
  sprite: new THREE.PlaneGeometry(2 * 240 / 416, 2).translate(0, .93, 0),
};
const metal = new THREE.MeshStandardMaterial({color: 0x2f474b, metalness: .85, roughness: .45});
const pale = new THREE.MeshStandardMaterial({color: 0xd5ddd6, metalness: .25, roughness: .38});
const rubber = new THREE.MeshStandardMaterial({color: 0x15191a, roughness: .8});

const NOISE = `float hash(float n){return fract(sin(n*127.1)*43758.5453);}float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;
const premult = {transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor};
const add = {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending};

/* ---------- the hologram itself ---------- */
const SPRITE_FS = `
uniform sampler2D cT,rT;uniform float frame,view,prev,mixv,mind,time,seed,grow,calm;uniform vec3 tint;varying vec2 vUv;
${NOISE}
vec2 at(vec2 u,float v){u=clamp(u,vec2(.006,.004),vec2(.994,.996));return vec2((frame+u.x)/${COLS}.,1.-(v+1.-u.y)/${ROWS}.);}
void main(){
  vec2 gx=dFdx(vUv)/vec2(${COLS}.,${ROWS}.),gy=dFdy(vUv)/vec2(${COLS}.,${ROWS}.);
  float low=1.-mind, y=vUv.y, edge=grow*1.12;
  // tearing: a basic mind can't hold its picture still, and every view change glitches for a moment
  float beat=floor(time*mix(9.,14.,mind)), band=floor(y*22.), g=step(1.-(.09*low*low)*(1.-calm),hash2(vec2(band,beat+seed)));
  float swap=mixv*(1.-mixv)*4.;
  vec2 u=vUv; u.x+=(hash2(vec2(band,beat+seed+3.))-.5)*(g*.1+swap*mix(.1,.02,mind));
  u.x+=(hash2(vec2(floor(y*70.),beat))-.5)*.5*smoothstep(.09,0.,edge-y)*step(grow,.999);
  // coarse pixels when basic
  vec2 px=mix(vec2(46.,80.),vec2(240.,416.),mind*mind);
  vec2 q=mix((floor(u*px)+.5)/px,u,smoothstep(.75,.95,mind)); gx*=mix(2.,1.,mind);gy*=mix(2.,1.,mind);
  vec4 c=textureGrad(cT,at(q,view),gx,gy);float r=textureGrad(rT,at(q,view),gx,gy).r;
  if(mixv<1.){float k=step(hash2(vec2(floor(y*60.),seed)),mixv);c=mix(textureGrad(cT,at(q,prev),gx,gy),c,k);r=mix(textureGrad(rT,at(q,prev),gx,gy).r,r,k);}
  float a=c.a, l=dot(c.rgb,vec3(.3,.59,.11));
  vec3 mono=tint*(.1+1.5*sqrt(max(l,0.)))*a, full=c.rgb*1.5+tint*a*.03;
  vec3 col=mix(mono,full,smoothstep(.25,.85,mind));
  col+=tint*r*a*mix(1.1,.75,mind);
  // scan lines: few and heavy when basic, fine when upgraded
  float n=mix(46.,150.,mind), s=.5+.5*sin((y*n-time*1.5)*6.2832);
  s=mix(s,.5,clamp(fwidth(y*n)*1.6-.25,0.,1.));
  col*=1.-mix(.62,.2,mind)*s;
  // a bright band keeps climbing from the platform to the top
  float w=fract(time*.28+seed)*1.5-.2; col+=tint*a*mix(.9,.4,mind)*smoothstep(.07,0.,abs(y-w));
  // feet dissolve into the light of the platform
  col+=tint*a*.9*exp(-max(y-.035,0.)*15.);
  float f=1.-(1.-calm)*low*(.16*hash(beat+seed)+.45*step(.94,hash(beat*1.7+seed)));
  // growth: solid below the edge, sparks at it, nothing above
  float solid=smoothstep(edge+.002,edge-.03,y), growing=step(grow,.999);
  float spark=growing*step(.55,hash2(floor(vec2(u.x*40.,y*70.-time*20.))))*smoothstep(.14,0.,abs(y-edge));
  col=col*solid+tint*growing*a*(2.5*smoothstep(.025,0.,abs(y-edge))+spark*1.4);
  gl_FragColor=vec4(col*f,a*solid*mix(.4,.93,mind)*f);
}`;
const UV = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SURF = `varying vec3 p,n,e;void main(){p=position;vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);e=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`;
const BEAM_FS = `uniform float time,seed,grow,mind,calm;uniform vec3 tint;varying vec3 p,n,e;${NOISE}
void main(){
  float y=p.y/${TALL.toFixed(2)}, a=atan(p.x,p.z)/6.2832+.5, top=grow*1.05;
  float ray=0.;for(float k=0.;k<2.;k++){float c=mix(36.,84.,k),i=floor(a*c),h=hash(i+seed*9.+k*50.);ray+=pow(h,4.)*smoothstep(.5,.1,abs(fract(a*c)-.5))*(.6+.4*sin(time*(1.+h*3.)+h*40.));}
  float rise=smoothstep(.06,0.,abs(fract(y*2.-time*.5+seed)-.5)-.0)*.35;
  float fade=exp(-y*3.2)*1.5+.1+.16*smoothstep(.8,1.,y);
  float graze=pow(1.-abs(dot(normalize(e),normalize(n))),1.5);
  float on=smoothstep(top+.002,top-.02,y);
  float v=(ray*.5+rise*.4+.05+graze*.35)*fade*on+step(grow,.999)*1.6*smoothstep(.014,0.,abs(y-top));
  gl_FragColor=vec4(tint*v*mix(.9,.5,mind),1.);
}`;
const GLASS_FS = `uniform float back;uniform vec3 tint;varying vec3 p,n,e;${SKY}
void main(){
  vec3 v=normalize(e),m=normalize(n);float f=1.-abs(dot(v,m)), rim=pow(f,3.);
  vec3 r=reflect(v,back>.5?-m:m); vec3 c=sky(vec3(r.x,abs(r.y),r.z))*(.1+.9*rim);
  float a=atan(m.x,m.z); // two long studio highlights fixed to the capsule's sides
  float va=atan(-v.x,-v.z), d=mod(a-va+3.14159,6.28318)-3.14159;
  float body=smoothstep(.12,.3,p.y)*smoothstep(1.85,1.55,p.y);
  c+=vec3(.75,.95,.95)*(.3*smoothstep(.07,.03,abs(d+.88))+.12*smoothstep(.03,.0,abs(d+.68)))*body*(1.-back);
  c+=tint*(pow(f,4.)*.75+.012); c+=vec3(.9,1.,1.)*smoothstep(.93,.985,dot(m,normalize(vec3(-v.x,1.15,-v.z)+vec3(-v.z,0.,v.x)*-.6)))*.5*(1.-back);
  gl_FragColor=vec4(c*mix(1.,.45,back),mix(mix(.05,.32,rim),.42,back));
}`;
const MOTE_VS = `attribute vec4 s;uniform float time,grow,ratio;varying float a;void main(){float k=fract(s.w+time*(.08+s.z*.14));float r=sqrt(s.y)*mix(.16,.55,smoothstep(0.,.2,k)),t=s.x*6.2832+time*(s.z-.5);
  vec3 q=vec3(cos(t)*r,k*2.05,sin(t)*r);a=smoothstep(0.,.08,k)*smoothstep(1.,.6,k)*step(k,grow+.02);vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(1.4+s.z*2.2)*ratio*6./-m.z;}`;
const motes = new THREE.BufferGeometry(); {
  const n = 70, s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  motes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); motes.setAttribute('s', new THREE.BufferAttribute(s, 4));
}
const ratio = {value: 1};

/* ---------- sprite sheets ---------- */
async function sheet(name) {
  const load = async (src, colour) => {
    const im = new Image(); im.src = src; await im.decode();
    let use = im;
    if (phone || renderer.capabilities.maxTextureSize < im.width) { use = document.createElement('canvas'); use.width = im.width / 2; use.height = im.height / 2; const x = use.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, use.width, use.height); }
    const t = new THREE.Texture(use, THREE.UVMapping, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearMipmapLinearFilter, colour ? THREE.RGBAFormat : THREE.RedFormat);
    if (colour) { t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; }
    t.needsUpdate = true; return t;
  };
  const s = window.SHEETS[name], r = {c: await load(s.c, true), r: await load(s.r, false)};
  delete window.SHEETS[name]; return r;
}

/* ---------- a person on a ball ---------- */
class Person {
  constructor(i, name, art, tint, mind, x, z, heading) {
    Object.assign(this, {i, name, mind, heading, phase: Math.random() * 12, idle: 0, view: 0, wait: 0, goal: null, growT: -.4 - i * .35});
    this.tint = new THREE.Color(tint); this.pos = new V3(x, 0, z); this.vel = new V3(); this.lean = new V3(); this.want = mind;
    const glow = new THREE.MeshBasicMaterial({color: this.tint.clone().multiplyScalar(2.2)});
    const mesh = (g, m, parent, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; parent.add(o); return o; };
    this.root = new THREE.Group(); this.root.position.copy(this.pos); scene.add(this.root);
    this.ball = mesh(GEO.ball, new THREE.MeshStandardMaterial({map: ballMap, emissiveMap: ballGlow, emissive: this.tint, emissiveIntensity: 2.2, roughness: .34, metalness: .15}), this.root, BALL);
    this.ball.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    this.body = new THREE.Group(); this.body.position.y = BALL; this.root.add(this.body); // leans about the ball's centre
    const top = new THREE.Group(); top.position.y = DECK - BALL; this.body.add(top);
    this.base = new THREE.Group(); top.add(this.base);
    mesh(GEO.deck, metal, this.base); mesh(GEO.ring, glow, this.base, -.005); mesh(GEO.lip, glow, this.base, .052); mesh(GEO.lens, glow, this.base, .043);
    const nose = mesh(GEO.nose, glow, this.base, -.075); nose.position.z = .66;
    for (let k = 0; k < 3; k++) { // three arms with rollers that grip the ball
      const g = new THREE.Group(); g.rotation.y = k * TAU / 3 + Math.PI; this.base.add(g);
      const a = mesh(GEO.arm, pale, g, -.27); a.position.z = .55; a.rotation.x = .1;
      const w = mesh(GEO.wheel, rubber, g, -.44); w.position.z = .53;
    }
    const U = this.u = {cT: {value: art.c}, rT: {value: art.r}, frame: {value: 0}, view: {value: 0}, prev: {value: 0}, mixv: {value: 1}, mind: {value: mind}, time, seed: {value: i * .37 + .1}, grow: {value: 0}, calm: {value: +calm}, tint: {value: this.tint}, ratio};
    const sm = (vs, fs, o, extra = {}) => new THREE.ShaderMaterial({uniforms: {...U, ...extra}, vertexShader: vs, fragmentShader: fs, ...o});
    this.layers = [
      mesh(GEO.glass, sm(SURF, GLASS_FS, {...premult, side: THREE.BackSide}, {back: {value: 1}}), top, .05),
      mesh(GEO.beam, sm(SURF, BEAM_FS, {...add, side: THREE.BackSide}), top),
      this.sprite = mesh(GEO.sprite, sm(UV, SPRITE_FS, premult), top, .045),
      mesh(GEO.beam, sm(SURF, BEAM_FS, {...add, side: THREE.FrontSide}), top),
      new THREE.Points(motes, sm(MOTE_VS, `uniform vec3 tint;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint*a*1.6*smoothstep(.5,.1,d),1.);}`, add)),
      mesh(GEO.glass, sm(SURF, GLASS_FS, premult, {back: {value: 0}}), top, .05)];
    top.add(this.layers[4]); this.layers[4].frustumCulled = false;
  }
  think(dt) { // plain wandering: pick a spot, roll there, pause
    if (this.goal) { if (Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z) < .35) { this.goal = null; this.sent = false; this.wait = 1.5 + Math.random() * 3; } return; }
    if ((this.wait -= dt) > 0) return;
    const a = Math.random() * TAU, r = 1.5 + Math.random() * 6.5; this.goal = new V3(Math.cos(a) * r, 0, Math.sin(a) * r);
  }
  update(dt, steer) {
    const want = new V3();
    if (steer) { want.copy(steer).multiplyScalar(2); this.goal = null; this.sent = false; this.wait = 2.5; }
    else { this.think(dt); if (this.goal) { want.subVectors(this.goal, this.pos).setY(0); const d = want.length(); want.multiplyScalar(Math.min(1.25, d * 1.4) / (d || 1)); } }
    for (const o of people) if (o !== this) { // keep the capsules from bumping
      const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d < 2.3) { const k = (2.3 - d) * 2.2 / d; want.x += dx * k - dz * k * .5; want.z += dz * k + dx * k * .5; if (d < 1.8 && !this.sent && this.goal && Math.random() < dt) this.goal = null; }
    }
    want.clampLength(0, 2);
    const before = this.vel.clone(); this.vel.lerp(want, 1 - Math.exp(-dt * 2.6));
    const acc = this.vel.clone().sub(before).divideScalar(Math.max(dt, .001));
    this.pos.addScaledVector(this.vel, dt); const far = Math.hypot(this.pos.x, this.pos.z); if (far > ARENA) this.pos.multiplyScalar(ARENA / far);
    const speed = this.vel.length();
    if (speed > .01) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(this.vel.z, 0, -this.vel.x).divideScalar(speed), speed * dt / BALL));
    if (speed > .12) this.heading += wrap(Math.atan2(this.vel.x, this.vel.z) - this.heading) * (1 - Math.exp(-dt * 5));
    // lean into every push, with a small wobble while balancing
    const sway = calm ? 0 : .012; this.lean.lerp(new V3(acc.x * .055 + Math.sin(time.value * 1.7 + this.i) * sway, 0, acc.z * .055 + Math.cos(time.value * 1.3 + this.i * 2) * sway), 1 - Math.exp(-dt * 6));
    this.root.position.copy(this.pos); this.body.rotation.set(clamp(this.lean.z, -.2, .2), 0, clamp(-this.lean.x, -.2, .2)); this.base.rotation.y = this.heading;
    // legs keep pace with the ball; a basic mind drops animation frames
    this.mind += (this.want - this.mind) * (1 - Math.exp(-dt * 6)); const U = this.u, step = this.mind < .35 ? 3 : this.mind < .65 ? 2 : 1;
    if (speed > .15) { this.phase = (this.phase + speed * dt / 1.5 * WALK) % WALK; U.frame.value = Math.floor(this.phase / step) * step; }
    else { this.idle += dt * 1.6; const k = Math.floor(this.idle) % 6; U.frame.value = WALK + (k < 4 ? k : 6 - k); }
    U.mind.value = this.mind; this.growT += dt; const g = clamp(this.growT / 2.2, 0, 1); U.grow.value = g >= 1 ? 1 : g * g * (3 - 2 * g) * .999;
  }
  face() { // choose which drawing to show from where the camera stands
    const yaw = Math.atan2(camera.position.x - this.pos.x, camera.position.z - this.pos.z); this.sprite.rotation.y = yaw;
    const size = TAU / views, rel = wrap(yaw - this.heading) / size, now = this.view / (ROWS / views);
    if (Math.abs(wrap((rel - now) * size)) > size * .57) { const v = ((Math.round(rel) % views) + views) % views * (ROWS / views); this.u.prev.value = this.view; this.view = this.u.view.value = v; this.u.mixv.value = 0; }
  }
}
let views = 8; const people = []; let me = null;

/* ---------- camera ---------- */
const cam = {yaw: .5, pitch: .13, dist: 6.9, at: new V3(0, 1.65, 0), circle: !calm};
function moveCamera(dt) {
  if (cam.circle) cam.yaw += dt * .28;
  cam.at.lerp(new V3(me.pos.x, 0, me.pos.z), 1 - Math.exp(-dt * 4)); cam.at.y = 1.65;
  const narrow = clamp(1.05 / camera.aspect, 1, 1.45), d = cam.dist * narrow, c = Math.cos(cam.pitch);
  camera.position.set(cam.at.x + Math.sin(cam.yaw) * c * d, Math.max(.35, cam.at.y + Math.sin(cam.pitch) * d), cam.at.z + Math.cos(cam.yaw) * c * d);
  camera.lookAt(cam.at); camera.updateMatrixWorld();
}

/* ---------- drawing ---------- */
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: phone ? 2 : 4}));
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .55, .92); composer.addPass(bloom); composer.addPass(new OutputPass());
let quality = Math.min(devicePixelRatio || 1, phone ? 1.5 : 2);
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  camera.aspect = w / h; camera.setViewOffset(w, h, 0, Math.round(h * .07), w, h); camera.updateProjectionMatrix();
  renderer.setPixelRatio(quality); renderer.setSize(w, h, false); composer.setPixelRatio(quality); composer.setSize(w, h);
  bloom.setSize(w * quality / 2, h * quality / 2);
  ground.getRenderTarget().setSize(Math.min(1024, w * quality / 2 | 0), Math.min(1024, h * quality / 2 | 0)); ratio.value = quality * h / 800;
}
addEventListener('resize', resize);

/* ---------- controls ---------- */
const keys = new Set(), DIR = {KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]};
addEventListener('keydown', e => { if (DIR[e.code] && e.target.tagName !== 'INPUT' && !e.ctrlKey && !e.metaKey) { keys.add(e.code); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
function steering() {
  let x = 0, y = 0; for (const k of keys) { x += DIR[k][0]; y += DIR[k][1]; } if (!x && !y) return null;
  const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); return new V3(-s * y + c * x, 0, -c * y - s * x).normalize();
}
function label() { const m = me.want; $('stage').textContent = m < .34 ? 'Basic' : m < .75 ? 'Improving' : 'Upgraded'; }
function pick(p) { me = p; $('who').textContent = p.name; $('mind').value = Math.round(p.want * 100); label(); }
function circle(on) { cam.circle = on; $('circle').setAttribute('aria-pressed', on); }
function setViews(n) { views = n; for (const p of people) { p.view -= p.view % (ROWS / n); } $('views').textContent = n + ' views'; $('views').setAttribute('aria-pressed', n === 8); }
$('mind').oninput = e => { me.want = e.target.value / 100; label(); };
$('again').onclick = () => { me.growT = 0; };
$('circle').onclick = () => circle(!cam.circle);
$('views').onclick = () => setViews(views === 8 ? 4 : 8);
const touch = new Map(); let moved = 0, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); touch.set(e.pointerId, [e.clientX, e.clientY]); if (touch.size === 1) moved = 0; else moved = 99; pinch = 0; });
canvas.addEventListener('pointermove', e => {
  const o = touch.get(e.pointerId); if (!o) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; touch.set(e.pointerId, [e.clientX, e.clientY]);
  if (touch.size > 1) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) cam.dist = clamp(cam.dist * pinch / d, 3.2, 14); pinch = d; return; }
  moved += Math.abs(dx) + Math.abs(dy); if (moved < 7) return; if (cam.circle) circle(false);
  cam.yaw -= dx * .0065; cam.pitch = clamp(cam.pitch + dy * .004, -.12, 1.1);
});
const lift = e => { touch.delete(e.pointerId); pinch = 0; };
canvas.addEventListener('pointercancel', lift);
canvas.addEventListener('pointerup', e => { const tap = touch.size === 1 && moved < 7; lift(e); if (tap) tapAt(e.clientX, e.clientY); });
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.dist = clamp(cam.dist * Math.exp(e.deltaY * .001), 3.2, 14); }, {passive: false});
const ray = new THREE.Raycaster();
function tapAt(x, y) {
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
  let hit = null, near = 1e9; const a = new V3(), b = new V3();
  for (const p of people) { a.set(p.pos.x, .4, p.pos.z); b.set(p.pos.x, 2.6, p.pos.z); const at = new V3(), d = ray.ray.distanceSqToSegment(a, b, at), f = at.distanceTo(camera.position); if (d < .6 && f < near) { near = f; hit = p; } }
  if (hit) { if (hit !== me) pick(hit); else me.growT = 0; return; }
  const g = ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), 0), a); if (!g) return;
  if (Math.hypot(g.x, g.z) > ARENA) g.multiplyScalar(ARENA / Math.hypot(g.x, g.z));
  me.goal = g.clone(); me.sent = true; mark.value.set(g.x, g.z, 1);
}

/* ---------- main loop ---------- */
function step(dt) {
  time.value += dt; const s = steering();
  people.forEach((p, i) => { p.update(dt, p === me ? s : null); p.u.mixv.value = Math.min(1, p.u.mixv.value + dt / .16); spots.value[i].set(p.pos.x, p.pos.z, .35 + .65 * p.u.grow.value, 0); spotCol.value[i].copy(p.tint); });
  if (!me.sent) mark.value.z = Math.max(0, mark.value.z - dt * 3);
  moveCamera(dt); for (const p of people) { p.face(); p.root.visible = p === me || p.pos.distanceTo(camera.position) > 2.6; }
  [...people].sort((a, b) => b.pos.distanceToSquared(camera.position) - a.pos.distanceToSquared(camera.position)).forEach((p, i) => p.layers.forEach((l, k) => l.renderOrder = i * 10 + k + 1));
  skyBall.position.copy(camera.position);
}
let last = 0, slow = 0, count = 0;
function loop(t) {
  requestAnimationFrame(loop); const ms = t - last; last = t; step(Math.min(ms / 1000, .05)); composer.render();
  if (ms < 250) { slow += ms; if (++count === 60) { // turn detail down on slower graphics cards
    if (slow / 60 > 25 && quality > .6) { quality = Math.max(.6, quality * .8); resize(); } slow = count = 0; } }
}
async function start(saved) {
  const art = {Kira: await sheet('Kira')}; // everyone wears the default look until more characters exist
  [['Kira', 'Kira', '#5fb4ff', 1, 0, 1, .2], ['Juno', 'Kira', '#4fe0d0', .85, -4.8, 2.2, 2], ['Pip', 'Kira', '#ff8f6b', .05, -3.1, -2.4, 1.2], ['Bram', 'Kira', '#ffc46b', .55, 3.2, -2.8, -.8], ['Tully', 'Kira', '#9ff08a', .12, 4.6, 2.4, -1.6]]
    .forEach(([n, a, ...r], i) => people.push(new Person(i, n, art[a], ...r)));
  people[0].goal = new V3(1.8, 0, 5);
  pick(people[0]); circle(cam.circle);
  if (saved?.minds) { saved.minds.forEach((m, i) => people[i] && (people[i].want = people[i].mind = m)); pick(people[saved.me] || me); setViews(saved.views === 4 ? 4 : 8); }
  window.claude?.hot?.snapshot(() => ({minds: people.map(p => p.want), me: people.indexOf(me), views}));
  if (!phone) $('hint').textContent = 'Drag to look around. Click the ground to roll there, or steer with WASD. Click another person to pick them.';
  resize(); cam.at.set(me.pos.x, 1.65, me.pos.z); step(.001); composer.render(); $('msg').hidden = true;
  if (window.holdLoop) window.demo = {step, people, cam, pick, setViews, draw: () => composer.render(), T: THREE, camera}; else requestAnimationFrame(t => { last = t; requestAnimationFrame(loop); });
}
const fail = e => { console.error(e); $('msg').hidden = false; $('msg').textContent = 'The holograms could not load. Try reloading the page.'; };
const boot = d => start(d).catch(fail);
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
