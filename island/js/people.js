// Hologram people on rolling balls, taken from the look demo and taught to ride over ground and buildings.
import {PART, hex} from './parts.js';
import * as THREE from 'three';
import {scene, camera, renderer, time, V3, TAU, calm, phone, clamp, wrap, SKY, SUN} from './core.js';
import {ratio} from './island.js';
import * as G from './walks.js';
const BALL = .46, DECK = 1.02, TUBE = .64, TALL = 2.12; // ball radius, platform height, capsule radius and height
const COLS = 16, ROWS = 8, WALK = 12;                    // sprite sheet layout
export const people = [];
export const walk = {floor: () => 0, blocked: () => false, above: () => 0, cliff: () => false}; // filled in by build.js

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
  spark: new THREE.SphereGeometry(.13, 20, 14),
  sprite: new THREE.PlaneGeometry(2 * 240 / 416, 2).translate(0, .93, 0),
};
const metal = new THREE.MeshStandardMaterial({color: 0x2f474b, metalness: .85, roughness: .45});
const pale = new THREE.MeshStandardMaterial({color: 0xd5ddd6, metalness: .25, roughness: .38});
const rubber = new THREE.MeshStandardMaterial({color: 0x15191a, roughness: .8});

export const glassy = {value: .1}; // how much color the capsules have: 1 the full tint, 0 almost clear. One setting for everybody (panels.js)
const NOISE = `float hash(float n){return fract(sin(n*127.1)*43758.5453);}float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;
const premult = {transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor};
const add = {transparent: true, depthWrite: false, blending: THREE.AdditiveBlending};

/* ---------- the hologram itself ---------- */
// somebody with walk videos has two sheets: the standing views, and twelve steps from the front, the side and the back
// act: a gesture takes the place of the steps for a moment. x: which of its 24 pictures, y: how many views it has, or 0 for none
const STEP = `uniform sampler2D wT,wR,wL;uniform float walks,right;uniform vec2 act;
vec2 stepAt(vec2 u,float v,float f){u=clamp(u,vec2(.012,.006),vec2(.988,.994));float r=v<1.5||v>6.5?0.:v<2.5||v>5.5?1.:2.;
if(act.y>.5){if(act.y<1.5)r=0.;if(r==1.&&abs(step(4.,v)-right)>.5)u.x=1.-u.x;return vec2((mod(act.x,6.)+u.x)/6.,1.-(r*4.+floor(act.x/6.)+1.-u.y)/(4.*act.y));}
if(r==1.&&abs(step(4.,v)-right)>.5){u.x=1.-u.x;f=mod(f+6.,12.);}return vec2((f+u.x)/12.,1.-(r+1.-u.y)/3.);}`;
const SPRITE_FS = `
uniform sampler2D cT,rT;uniform float glassy,flesh,cols,frame,view,prev,mixv,mind,time,seed,grow,calm,hue,dim;uniform vec3 tint;uniform vec4 dye,wash;uniform float fade;varying vec2 vUv;uniform sampler2D lT;uniform float coated;uniform vec3 cf[6];uniform vec4 ct[6];
${STEP}
${NOISE}
// a variation on somebody: other colors for clothes and lights, while skin and brown hair keep theirs
vec3 other(vec3 c,float y,float al){float hi=max(c.r,max(c.g,c.b)),lo=min(c.r,min(c.g,c.b)),sat=(hi-lo)/max(hi,.0001);float warm=step(c.b,c.g)*step(c.g,c.r)*smoothstep(.12,.3,sat);
  float s=sin(hue),k=cos(hue);vec3 a=vec3(.57735),h=c*k+cross(a,c)*s+a*dot(a,c)*(1.-k);c=mix(max(h,0.),c,warm);
  float cloth=(1.-smoothstep(.3,.5,sat))*(1.-warm)*smoothstep(.8,.74,y)*smoothstep(.12,.2,y);return mix(c,c*dye.rgb+dye.rgb*.06*al*(1.-min(1.,hi/max(al,.01)*3.)),cloth*dye.a);}
// new colors for whole parts: the same sums as paint() in parts.js. k: 1 hair, 2 skin, 3 top, 4 trousers, 5 shoes
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 paint(vec3 c,int k){vec3 f=cf[k],to=ct[k].rgb;if(ct[k].a<.5)return c;
  if(k==2){vec3 g=min(vec3(3.),(to+.004)/(f+.004));return min(vec3(1.),min(c,f)*g+max(vec3(0.),c-f)*min(g,vec3(.8)));}
  float L0=max(.006,lum(f)),L=lum(c),t=L/L0,e=.5+.5*min(1.,L0/.15),s=t<1.?pow(max(t,.00001),e):1.+.22*log(t);vec3 o=min(vec3(1.),(to+.003)*s+max(0.,L-L0*3.-.02)*.7);if(k==1)return o;
  vec3 q=sqrt(max(c,0.)),p=sqrt(max(f*t,0.));return mix(o,c,clamp((length(vec2(q.r-q.g-p.r+p.g,q.b-q.g-p.b+p.g))-.12-length(vec2(p.r-p.g,p.b-p.g))*.55)/.1,0.,1.));}
vec3 coat(vec3 c,vec2 uv,vec2 dx,vec2 dy,bool go){ // four looks at the part map, for soft edges
  vec3 sum=vec3(0.);vec2 z=go?vec2(textureSize(wL,0)):vec2(textureSize(lT,0));for(int i=0;i<4;i++){vec2 o=(i==0?dx+dy:i==1?dx-dy:i==2?dy-dx:-dx-dy)*.25,w=vec2(uv.x,1.-uv.y)+vec2(o.x,-o.y);ivec2 e=ivec2(clamp(w*z,vec2(0.),z-1.));int k=int((go?texelFetch(wL,e,0).r:texelFetch(lT,e,0).r)*255.+.5);sum+=k>0&&k<6?paint(c,k):c;}sum*=.25;return sum*mix(1.,.62,smoothstep(.3,.85,lum(sum))*step(.001,length(sum-c)));}
vec2 at(vec2 u,float v){u=clamp(u,vec2(.006,.004),vec2(.994,.996));return vec2((mod(frame,cols)+u.x)/cols,1.-(v+1.-u.y)/${ROWS}.);}
vec4 col4(vec2 u,float v,vec2 dx,vec2 dy,bool go){return go?textureGrad(wT,stepAt(u,v,frame),dx,dy):textureGrad(cT,at(u,v),dx,dy);}
float glow4(vec2 u,float v,vec2 dx,vec2 dy,bool go){return go?textureGrad(wR,stepAt(u,v,frame),dx,dy).r:textureGrad(rT,at(u,v),dx,dy).r;}
void main(){
  bool go=walks>.5&&(frame<11.5||act.y>.5);vec2 tiles=go?act.y>.5?vec2(6.,4.*act.y):vec2(12.,3.):vec2(cols,${ROWS}.),gx=dFdx(vUv)/tiles,gy=dFdy(vUv)/tiles;
  float low=1.-mind, y=vUv.y, edge=grow*1.12;
  // tearing: a basic mind can't hold its picture still, and every view change glitches for a moment
  float beat=floor(time*mix(9.,14.,mind)), band=floor(y*22.), g=step(1.-(.09*low*low)*(1.-calm),hash2(vec2(band,beat+seed)));
  float swap=mixv*(1.-mixv)*4.;
  vec2 u=vUv; u.x+=(hash2(vec2(band,beat+seed+3.))-.5)*(g*.1+swap*mix(.1,.02,mind));
  u.x+=(hash2(vec2(floor(y*70.),beat))-.5)*.5*smoothstep(.09,0.,edge-y)*step(grow,.999);
  // coarse pixels when basic
  vec2 px=mix(vec2(46.,80.),vec2(240.,416.),mind*mind);
  vec2 q=mix((floor(u*px)+.5)/px,u,smoothstep(.75,.95,mind)); gx*=mix(2.,1.,mind);gy*=mix(2.,1.,mind);
  vec4 c=col4(q,view,gx,gy,go);float r=glow4(q,view,gx,gy,go);
  float seen=view;if(mixv<1.){float k=step(hash2(vec2(floor(y*60.),seed)),mixv);seen=mix(prev,view,k);c=mix(col4(q,prev,gx,gy,go),c,k);r=mix(glow4(q,prev,gx,gy,go),r,k);}
  if(coated>.5){if(c.a>.01)c.rgb=coat(c.rgb/c.a,go?stepAt(q,seen,frame):at(q,seen),gx,gy,go)*c.a;}else c.rgb=other(c.rgb,vUv.y,c.a);
  if(flesh>.5){float k=smoothstep(edge+.002,edge-.03,y);vec3 q=mix(c.rgb*1.2*dim,wash.rgb*c.a,wash.a);gl_FragColor=vec4(q*k*fade,c.a*k*fade);return;} // no light needed: somebody who is really there
  float a=c.a, l=dot(c.rgb,vec3(.3,.59,.11));
  vec3 mono=tint*(.1+1.5*sqrt(max(l,0.)))*a, full=c.rgb*1.5+tint*a*.03;
  vec3 col=mix(mono,full,smoothstep(.25,.85,mind));
  float own=mix(1.,mix(.3,1.,glassy),mind); col+=tint*r*a*mix(1.1,.75,mind)*own; // awake people keep more of their own colors when the glass is clear
  // scan lines: few and heavy when basic, fine when upgraded
  float n=mix(46.,150.,mind), s=.5+.5*sin((y*n-time*1.5)*6.2832);
  s=mix(s,.5,clamp(fwidth(y*n)*1.6-.25,0.,1.));
  col*=1.-mix(.62,.2,mind)*s;
  // a bright band keeps climbing from the platform to the top
  float w=fract(time*.28+seed)*1.5-.2; col+=tint*a*mix(.9,.4,mind)*own*smoothstep(.07,0.,abs(y-w));
  // feet dissolve into the light of the platform
  col+=tint*a*.9*exp(-max(y-.035,0.)*15.);
  float f=1.-(1.-calm)*low*(.16*hash(beat+seed)+.45*step(.94,hash(beat*1.7+seed)));
  // growth: solid below the edge, sparks at it, nothing above
  float solid=smoothstep(edge+.002,edge-.03,y), growing=step(grow,.999);
  float spark=growing*step(.55,hash2(floor(vec2(u.x*40.,y*70.-time*20.))))*smoothstep(.14,0.,abs(y-edge));
  col=col*solid+tint*growing*a*(2.5*smoothstep(.025,0.,abs(y-edge))+spark*1.4);
  f*=dim; gl_FragColor=vec4(col*f,a*solid*mix(.4,.93,mind)*f);
}`;
const SHADE_FS = `#include <packing>
uniform sampler2D cT;uniform float cols,frame,view;varying vec2 vUv;${STEP}
void main(){if(walks>.5&&(frame<11.5||act.y>.5)){if(texture2D(wT,stepAt(vUv,view,frame)).a<.5)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);return;}vec2 u=clamp(vUv,vec2(.006,.004),vec2(.994,.996));if(texture2D(cT,vec2((mod(frame,cols)+u.x)/cols,1.-(view+1.-u.y)/${ROWS}.)).a<.5)discard;gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}`;
const UV = `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const SURF = `varying vec3 p,n,e;void main(){p=position;vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*normal);e=w.xyz-cameraPosition;gl_Position=projectionMatrix*viewMatrix*w;}`;
const BEAM_FS = `uniform float glassy,time,seed,grow,mind,calm;uniform vec3 tint;varying vec3 p,n,e;${NOISE}
void main(){
  float y=p.y/${TALL.toFixed(2)}, a=atan(p.x,p.z)/6.2832+.5, top=grow*1.05;
  float ray=0.;for(float k=0.;k<2.;k++){float c=mix(36.,84.,k),i=floor(a*c),h=hash(i+seed*9.+k*50.);ray+=pow(h,4.)*smoothstep(.5,.1,abs(fract(a*c)-.5))*(.6+.4*sin(time*(1.+h*3.)+h*40.));}
  float rise=smoothstep(.06,0.,abs(fract(y*2.-time*.5+seed)-.5)-.0)*.35;
  float fade=exp(-y*3.2)*1.5+.1+.16*smoothstep(.8,1.,y);
  float graze=pow(max(1.-abs(dot(normalize(e),normalize(n))),0.),1.5);
  float on=smoothstep(top+.002,top-.02,y);
  float v=(ray*.5+rise*.4+.05+graze*.35)*fade*on*glassy+step(grow,.999)*1.6*smoothstep(.014,0.,abs(y-top));
  gl_FragColor=vec4(tint*v*mix(.9,.5,mind),1.);
}`;
const GLASS_FS = `uniform float back,glassy;uniform vec3 tint;varying vec3 p,n,e;${SKY}
void main(){
  vec3 v=normalize(e),m=normalize(n);float f=max(1.-abs(dot(v,m)),0.), rim=pow(f,3.);
  vec3 r=reflect(v,back>.5?-m:m); vec3 c=sky(vec3(r.x,abs(r.y),r.z))*(.1+.9*rim)*mix(.4,1.,glassy);
  float a=atan(m.x,m.z); // two long studio highlights fixed to the capsule's sides
  float va=atan(-v.x,-v.z), d=mod(a-va+3.14159,6.28318)-3.14159;
  float body=smoothstep(.12,.3,p.y)*smoothstep(1.85,1.55,p.y);
  c+=vec3(.75,.95,.95)*(.3*smoothstep(.07,.03,abs(d+.88))+.12*smoothstep(.03,.0,abs(d+.68)))*body*(1.-back)*mix(.45,1.,glassy);
  c+=tint*(pow(f,4.)*.75+.012)*mix(.12,1.,glassy); c+=vec3(.9,1.,1.)*smoothstep(.93,.985,dot(m,normalize(vec3(-v.x,1.15,-v.z)+vec3(-v.z,0.,v.x)*-.6)))*.5*(1.-back)*mix(.5,1.,glassy);
  gl_FragColor=vec4(c*mix(1.,.45,back),mix(mix(.05,.32,rim),.42,back)*mix(.2,1.,glassy));
}`;
const MOTE_VS = `attribute vec4 s;uniform float time,grow,ratio;varying float a;void main(){float k=fract(s.w+time*(.08+s.z*.14));float r=sqrt(s.y)*mix(.16,.55,smoothstep(0.,.2,k)),t=s.x*6.2832+time*(s.z-.5);
  vec3 q=vec3(cos(t)*r,k*2.05,sin(t)*r);a=smoothstep(0.,.08,k)*smoothstep(1.,.6,k)*step(k,grow+.02);vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=(1.4+s.z*2.2)*ratio*6./-m.z;}`;
const motes = new THREE.BufferGeometry(); {
  const n = 70, s = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) s[i] = Math.random();
  motes.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); motes.setAttribute('s', new THREE.BufferAttribute(s, 4));
}

/* ---------- sprite sheets ---------- */
export async function sheet(name, made) { // made: pictures drawn in this browser, one column of standing views
  const load = async (src, colour) => {
    let im = src; if (!made) { im = new Image(); im.src = src; await im.decode(); }
    let use = im;
    const most = Math.min(phone ? 1920 : 4096, renderer.capabilities.maxTextureSize); if (im.width > most) { use = document.createElement('canvas'); use.width = most; use.height = Math.round(im.height * most / im.width); const x = use.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, use.width, use.height); }
    const t = new THREE.Texture(use, THREE.UVMapping, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, THREE.LinearFilter, THREE.LinearMipmapLinearFilter, colour ? THREE.RGBAFormat : THREE.RedFormat);
    if (colour) { t.colorSpace = THREE.SRGBColorSpace; t.premultiplyAlpha = true; }
    t.needsUpdate = true; renderer.initTexture(t); return t;
  };
  const s = made || window.SHEETS[name], r = {c: await load(s.c, true), r: await load(s.r, false), cols: made ? 1 : COLS}; if (made) return r;
  delete window.SHEETS[name]; return r;
}

const map = ({m, w, h}) => { const t = new THREE.DataTexture(m, w, h, THREE.RedFormat); t.unpackAlignment = 1; t.needsUpdate = true; return t; }, blank = map({m: new Uint8Array(1), w: 1, h: 1});

/* ---------- gestures on the graphics card: only the last few stay there ---------- */
const shown = []; async function onStage(g) {
  const s = g.stage ||= (async () => { const a = await G.stage(g), t = await sheet('', a); for (const c of [a.c, a.r]) c.width = c.height = 1; return {...t, parts: a.parts, views: a.views, big: a.big}; })().catch(e => { g.stage = null; throw e; }); const at = shown.indexOf(g); if (at >= 0) shown.splice(at, 1); shown.push(g);
  for (const o of shown.slice(0, Math.max(0, shown.length - (phone ? 3 : 8)))) if (!(o.on > 0)) { shown.splice(shown.indexOf(o), 1); const was = o.stage; o.stage = null; was?.then(a => { a.c.dispose(); a.r.dispose(); a.parts?.map?.dispose(); }).catch(() => { }); } return s;
}

/* ---------- a person on a ball ---------- */
export const drop = a => { if (--a.uses) return; a.c.dispose(); a.r.dispose(); a.parts?.map?.dispose(); a.walk?.c.dispose(); a.walk?.r.dispose(); a.walk?.parts?.map?.dispose(); a.lost?.(); }; // pictures nobody wears any more leave the graphics card
export class Person {
  constructor(i, name, art, tint, mind, x, z, heading, look = {}) { // look: {hue, dye, tall}
    Object.assign(this, {i, name, mind, heading, phase: Math.random() * 12, idle: 0, view: 0, wait: 0, goal: null, growT: -.4 - i * .35});
    this.tint = new THREE.Color(tint); this.pos = new V3(x, walk.floor(x, 9, z), z); this.vel = new V3(); this.lean = new V3(); this.want = mind;
    const glow = new THREE.MeshBasicMaterial({color: this.tint.clone().multiplyScalar(2.2)});
    const mesh = (g, m, parent, y = 0) => { const o = new THREE.Mesh(g, m); o.position.y = y; parent.add(o); return o; };
    this.root = new THREE.Group(); this.root.position.copy(this.pos); scene.add(this.root);
    this.ball = mesh(GEO.ball, new THREE.MeshStandardMaterial({map: ballMap, emissiveMap: ballGlow, emissive: this.tint, emissiveIntensity: 2.2, roughness: .34, metalness: .15}), this.root, BALL);
    this.ball.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    this.body = new THREE.Group(); this.body.position.y = BALL; this.root.add(this.body); // leans about the ball's centre
    const top = new THREE.Group(); top.position.y = DECK - BALL; this.body.add(top); this.top = top;
    this.base = new THREE.Group(); top.add(this.base);
    mesh(GEO.deck, metal, this.base); mesh(GEO.ring, glow, this.base, -.005); mesh(GEO.lip, glow, this.base, .052); mesh(GEO.lens, glow, this.base, .043);
    const nose = mesh(GEO.nose, glow, this.base, -.075); nose.position.z = .66;
    for (let k = 0; k < 3; k++) { // three arms with rollers that grip the ball
      const g = new THREE.Group(); g.rotation.y = k * TAU / 3 + Math.PI; this.base.add(g);
      const a = mesh(GEO.arm, pale, g, -.27); a.position.z = .55; a.rotation.x = .1;
      const w = mesh(GEO.wheel, rubber, g, -.44); w.position.z = .53;
    }
    const U = this.u = {cT: {value: art.c}, rT: {value: art.r}, cols: {value: art.cols}, frame: {value: 0}, dim: {value: 1}, fade: {value: 1}, wash: {value: new THREE.Vector4(0, 0, 0, 0)}, flesh: {value: 0}, hue: {value: look.hue || 0}, dye: {value: new THREE.Vector4(1, 1, 1, 0)}, lT: {value: blank}, wT: {value: art.walk?.c || blank}, wR: {value: art.walk?.r || blank}, wL: {value: blank}, walks: {value: art.walk ? 1 : 0}, act: {value: new THREE.Vector2()}, right: {value: art.walk?.right ? 1 : 0}, coated: {value: 0}, cf: {value: Array.from({length: 6}, () => new V3())}, ct: {value: Array.from({length: 6}, () => new THREE.Vector4())}, view: {value: 0}, prev: {value: 0}, mixv: {value: 1}, mind: {value: mind}, time, seed: {value: i * .37 + .1}, grow: {value: 0}, calm: {value: +calm}, tint: {value: this.tint}, ratio};
    const sm = (vs, fs, o, extra = {}) => new THREE.ShaderMaterial({uniforms: {...U, glassy, ...extra}, vertexShader: vs, fragmentShader: fs, ...o});
    this.layers = [
      mesh(GEO.glass, sm(SURF, GLASS_FS, {...premult, side: THREE.BackSide}, {back: {value: 1}}), top, .05),
      mesh(GEO.beam, sm(SURF, BEAM_FS, {...add, side: THREE.BackSide}), top),
      this.sprite = mesh(GEO.sprite, sm(UV, SPRITE_FS, premult), top, .045),
      mesh(GEO.beam, sm(SURF, BEAM_FS, {...add, side: THREE.FrontSide}), top),
      new THREE.Points(motes, sm(MOTE_VS, `uniform vec3 tint;uniform float glassy;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(tint*a*mix(.35,1.6,glassy)*smoothstep(.5,.1,d),1.);}`, add)),
      mesh(GEO.glass, sm(SURF, GLASS_FS, premult, {back: {value: 0}}), top, .05)];
    if (look.dye) { const c = new THREE.Color(look.dye); U.dye.value.set(c.r, c.g, c.b, 1); } this.art = art; art.uses = (art.uses || 0) + 1; this.size(look.tall || 1);
    top.add(this.layers[4]); this.layers[4].frustumCulled = false;
  }
  moves() { const g = G.acts.get(this.art.walk?.id); return g ? Object.keys(g).map(id => [id, g[id].label]) : []; } // the gestures they have. Only people from the character creator have any
  act(id, secs = 5) { // play one. false when they don't have it, and then nothing changes. secs: how long those that go round and round last
    const g = this.art.walk && G.acts.get(this.art.walk.id)?.[id]; if (!g || this.fainted) return false; if (this.acting?.id === id && (g.round || this.acting.t < .5)) { this.acting.secs = Math.max(this.acting.secs, this.acting.t + secs); return true; } const a = {id, g, t: 0, secs: g.round ? secs : G.SHOTS / 11.75, art: this.art, slow: id === 'sleep' ? .45 : 1, dozing: this.asleep > 0}; this.endAct(); this.acting = a; g.on = (g.on || 0) + 1;
    onStage(g).then(s => { if (this.acting !== a || this.art !== a.art) return; const u = this.u; a.s = s; u.wT.value = s.c; u.wR.value = s.r; u.wL.value = s.parts && this.coat ? s.parts.map ||= map(s.parts) : blank; u.act.value.set(0, s.views); this.size(this.tall); }).catch(e => { console.info('No gesture:', e?.message); if (this.acting === a) this.endAct(); }); return true;
  }
  endAct() { const a = this.acting, w = this.art.walk, u = this.u; if (!a) return; this.acting = null; a.g.on--; u.act.value.set(0, 0); u.wT.value = w?.c || blank; u.wR.value = w?.r || blank; u.wL.value = this.coat && w?.parts ? w.parts.map ||= map(w.parts) : blank; this.size(this.tall); }
  wear(coat, parts, drawn) { this.endAct(); this.coat = !!(coat && parts); // new colors. parts: where everything is in the sheet, drawn: the colors it was drawn with
    const u = this.u; u.coated.value = coat && parts ? 1 : 0; if (!u.coated.value) return; u.lT.value = parts.map ||= map(parts); const q = this.art.walk?.parts; if (q) u.wL.value = q.map ||= map(q); for (const k in PART) { const on = !!(coat[k] && drawn[k]); if (on) { u.cf.value[PART[k]].fromArray(hex(drawn[k])); u.ct.value[PART[k]].fromArray([...hex(coat[k]), 1]); } else u.ct.value[PART[k]].w = 0; }
  }
  simple(d) { // from far away the small parts can't be seen, so they aren't drawn. The gap between the two distances keeps it from flickering
    const on = d > (this.far ? 26 : 30); if (on === this.far) return; this.far = on; this.base.children.forEach((m, i) => { if (i > 1) m.visible = !on; }); const f = !!this.u.flesh.value; for (const i of [0, 1, 4]) this.layers[i].visible = !on && !f;
  }
  zip = 1; // how much faster than usual their ball rolls
  polish(color) { if (this.shine === color) return; this.shine = color; this.ball.material.emissive.copy(color ? new THREE.Color(color) : this.tint); this.ball.material.emissiveIntensity = color ? 3.2 : 2.2; } // an upgraded ball glows in a color of its own
  size(k) { this.tall = k; if (this.acting?.s) k *= this.acting.s.big; this.sprite.scale.set(k, k, 1); this.cast?.scale.set(k, k, 1); }
  warm(on) { // out of the glass: no ball, no capsule, no glow, and a shadow of their own
    if (!!on === !!this.u.flesh.value) return; this.u.flesh.value = on ? 1 : 0; this.ball.visible = this.base.visible = !on; this.layers.forEach((l, i) => { if (i !== 2) l.visible = !on; }); this.far = undefined; this.top.position.y = on ? .03 - BALL : DECK - BALL; this.growT = -.1;
    if (on) { const m = this.cast = new THREE.Mesh(GEO.sprite, new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false})); m.customDepthMaterial = new THREE.ShaderMaterial({uniforms: this.u, vertexShader: UV, fragmentShader: SHADE_FS, side: THREE.DoubleSide}); m.castShadow = true; m.scale.copy(this.sprite.scale); m.rotation.y = Math.atan2(SUN.x, SUN.z); this.top.add(m); } else if (this.cast) { this.top.remove(this.cast); this.cast.material.dispose(); this.cast.customDepthMaterial.dispose(); this.cast = null; }
  }
  young(k, bright) { // k: how grown up, 0 to 1. The youngest are only a spark of light
    this.root.scale.setScalar(.46 + .54 * k); if (!bright !== !this.spark) { if (bright) { this.spark = new THREE.Mesh(GEO.spark, new THREE.MeshBasicMaterial({color: this.tint.clone().multiplyScalar(5)})); this.sprite.parent.add(this.spark); } else { this.sprite.parent.remove(this.spark); this.spark.material.dispose(); this.spark = null; this.growT = -.1; } this.sprite.visible = !bright; }
    if (this.spark) { const t = time.value; this.spark.position.set(calm ? 0 : Math.sin(t * 1.3 + this.i) * .16, .95 + (calm ? 0 : Math.sin(t * 2.1) * .14), calm ? 0 : Math.cos(t * 1.7) * .16); this.spark.scale.setScalar(1 + .15 * Math.sin(t * 5)); }
  }
  look(x, z) { // go and see something: stop a few steps short of it
    const d = Math.hypot(x - this.pos.x, z - this.pos.z) || 1, k = Math.max(0, d - 4.5) / d; this.goal = new V3(this.pos.x + (x - this.pos.x) * k, 0, this.pos.z + (z - this.pos.z) * k); this.sent = false; this.stuck = 0;
  }
  play(on) { this.still = on; this.goal = null; this.sent = false; this.wait = 2; } // steered by the player, or wandering
  meet(at) { this.goal = this.trip = null; this.sent = false; this.wait = Math.max(this.wait, 1.5); this.facing = at; this.greeting = .5; } // stop for somebody who came close
  greet() { this.facing = null; this.goal = this.trip = null; this.sent = false; this.wait = 6; this.greeting = 5; this.act('wave'); } // stop and turn to the camera
  think(dt) { // plain wandering: pick a spot, roll there, pause
    if (this.goal) { const near = Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z) < .35; if (this.stuck > .8) { const end = this.trip?.at(-1), way = end && !this.again ? walk.path(this.pos, end.x, end.z) : null; this.trip = null; if (way) { this.again = true; this.stuck = 0; this.trip = [...way, end]; this.goal = this.trip.shift(); return; } } /* pushed off course: look for the way once more */ else if (near && this.trip?.length) { this.goal = this.trip.shift(); return; }
      if (Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z) < .35 || this.stuck > .8) { this.goal = null; this.sent = false; this.stuck = 0; this.wait = 2.5 + Math.random() * 5; } return; }
    if (this.still || (this.wait -= dt) > 0) return;
    this.again = false; this.trip = this.plan?.(); if (this.trip?.length) { this.goal = this.trip.shift(); return; } // in or out of a home
    if (this.wait > 0) return;
    const [mx, mz, lo, hi] = this.roost?.() || [...(this.pos.x > 48 ? [clamp(this.pos.x, 70, 135), clamp(this.pos.z, -15, 40)] : [0, 0]), 2, 19]; let least = Infinity; for (let i = 0; i < 5; i++) { // the quietest of a few places
      const a = Math.random() * TAU, r = lo + Math.random() * (hi - lo), gx = mx + Math.cos(a) * r, gz = mz + Math.sin(a) * r; let n = walk.blocked(gx, walk.floor(gx, 6, gz), gz) ? 9 : 0; for (const o of people) if (o !== this) { const q = o.goal || o.pos, d = Math.hypot(q.x - gx, q.z - gz); if (d < 9) n += 1 - d / 9; }
      if (n < least) { least = n; this.goal = new V3(gx, 0, gz); } }
  }
  jump() { if (this.asleep || this.fall || this.pos.y > walk.floor(this.pos.x, this.pos.y, this.pos.z) + .06) return false; this.fall = -5.3; this.from = this.pos.y; return true; } // about a metre up
  update(dt, steer) {
    const want = new V3(), run = this.still && this.gait === 'run', creep = this.still && this.gait === 'sneak', top = (run ? 7 : creep ? 1.9 : this.still ? 4.2 : this.hurry ? 8.6 : this.keen ? 4.9 : this.sent || this.brisk ? 3.4 : 1.5) * (this.still || this.hurry ? 1 : this.pace || 1) * this.zip;
    if (steer) { want.copy(steer).multiplyScalar(top); this.goal = this.trip = null; this.sent = false; }
    else if (this.drive) { this.goal = this.trip = null; this.stuck = 0; } else if (!this.fainted) { this.think(dt); if (this.goal) { want.subVectors(this.goal, this.pos).setY(0); const d = want.length(); want.multiplyScalar(Math.min(run ? 7 : creep ? 1.9 : this.hurry ? 8.6 : this.keen ? 4.9 : this.sent || this.brisk ? 3.6 : 1.4, d * (this.hurry ? 9 : this.trip?.length ? 4 : 1.6)) * this.zip / (d || 1)); } }
    this.slip = Math.max(0, (this.slip || 0) - dt); if (this.goal && !steer) { // two people face to face in a doorway would push each other forever: after a while one slips past
      const d = Math.hypot(this.goal.x - this.pos.x, this.goal.z - this.pos.z); if (this.toward !== this.goal || d < this.least - .25) { this.toward = this.goal; this.least = d; this.jam = 0; } else if ((this.jam += dt) > 3) { this.jam = -3; this.least = d; this.slip = 2.5; } }
    if (this.keen && (this.since = (this.since || 0) + dt) > .9) { this.since = 0; const at = this.was ||= this.pos.clone(); if (this.goal && at.distanceTo(this.pos) < .6 && want.length() > 1.5) this.slip = 1.4; at.copy(this.pos); } // companions wedged in a narrow way: their goal keeps moving, so look at whether they do
    for (const o of people) if (Math.abs(this.pos.x - o.pos.x) < 2.3 && Math.abs(this.pos.z - o.pos.z) < 2.3 && o !== this && !this.busy && !o.busy && !this.asleep && !o.asleep && !this.fainted && !o.fainted && !(this.slip > 0) && !(o.slip > 0)) { // keep the capsules from bumping. busy: placing something, so others pass by
      const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, d = Math.hypot(dx, dz) || 1;
      if (d < 2.3) { const k = (2.3 - d) * 2.2 / d; want.x += dx * k - dz * k * .5; want.z += dz * k + dx * k * .5; }
    }
    want.clampLength(0, top); const D = this.drive; if (D) want.set(D.vx, 0, D.vz); // on the holoball court the match says where everybody is
    if (this.hurry && this.stuck > .35 && !(this.hopped > time.value)) { this.hopped = time.value + 2; this.jump(); } // whoever keeps up with a runner hops over what is in the way
    const air = this.fall < 0 || this.pos.y > walk.floor(this.pos.x, this.pos.y, this.pos.z) + .1, no = (a, b, c) => walk.blocked(a, b, c) || air && walk.cliff(a, this.from ?? b, c);
    const before = this.vel.clone(); this.vel.lerp(want, 1 - Math.exp(-dt * 3.2));
    const acc = this.vel.clone().sub(before).divideScalar(Math.max(dt, .001)).clampLength(0, 5);
    // move one axis at a time, so people slide along walls instead of sticking
    const x = this.pos.x, z = this.pos.z, y = this.pos.y;
    if (walk.blocked(x, y, z)) this.pos.y = walk.above(x, z);     // something was built right here: ride on top of it
    else {
      if (!no(x + this.vel.x * dt, y, z)) this.pos.x += this.vel.x * dt; else this.vel.x = 0;
      if (!no(this.pos.x, y, z + this.vel.z * dt)) this.pos.z += this.vel.z * dt; else this.vel.z = 0;
    }
    const push = want.length(); if (push > .3 && !air && Math.hypot(this.pos.x - x, this.pos.z - z) < push * dt * .35 && !walk.blocked(x, y, z)) for (const a of this.side < 0 ? [-.4, .4, -.8, .8, -1.1, 1.1] : [.4, -.4, .8, -.8, 1.1, -1.1]) { // caught on something slanted, like a shoreline: turn just enough to glide along it
      const c = Math.cos(a), s = Math.sin(a), dx = (want.x * c - want.z * s) / push, dz = (want.x * s + want.z * c) / push, go = push * c * dt, far = Math.max(go, .15); if (no(x + dx * far, y, z + dz * far) || no(x + dx * go, y, z + dz * go)) continue;
      this.side = a; this.pos.x = x + dx * go; this.pos.z = z + dz * go; this.vel.set(dx, 0, dz).multiplyScalar(push * c); break; }
    this.stuck = want.length() > .3 && Math.hypot(this.pos.x - x, this.pos.z - z) < want.length() * dt * .15 ? (this.stuck || 0) + dt : 0;
    const floor = walk.floor(this.pos.x, this.pos.y, this.pos.z);
    if (this.fall < 0) { const up = this.pos.y - this.fall * dt; if (walk.blocked(this.pos.x, up, this.pos.z)) this.fall = .01; /* a roof */ else { this.pos.y = Math.max(floor, up); this.fall += 14 * dt; } }
    else if (this.pos.y > floor + .02) { this.fall = (this.fall || 0) + 14 * dt; this.pos.y = Math.max(floor, this.pos.y - Math.max(this.fall * dt, (this.pos.y - floor) * (this.pos.y - floor < .6 ? 1 - Math.exp(-dt * 12) : 0))); }
    else { this.fall = 0; this.from = null; this.pos.y += (floor - this.pos.y) * (1 - Math.exp(-dt * 14)); }
    if (D) { this.pos.set(D.x, D.y, D.z); this.vel.set(D.vx, 0, D.vz); this.fall = D.up || 0; this.stuck = 0; } const speed = this.vel.length();
    if (speed > .01) this.ball.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new V3(this.vel.z, 0, -this.vel.x).divideScalar(speed), speed * dt / BALL));
    if (speed > .12) this.heading += wrap(Math.atan2(this.vel.x, this.vel.z) - this.heading) * (1 - Math.exp(-dt * 5));
    if (this.greeting > 0) { this.greeting -= dt; if (speed < .3) this.heading += wrap(Math.atan2((this.facing || camera.position).x - this.pos.x, (this.facing || camera.position).z - this.pos.z) - this.heading) * (1 - Math.exp(-dt * 5)); }
    if (D) this.heading += wrap(D.face - this.heading) * (1 - Math.exp(-dt * 9));
    // lean into every push, with a small wobble while balancing
    const sway = calm ? 0 : .012; const bow = creep && speed > .2 ? .15 / speed : run && speed > 4.5 ? .07 / speed : 0; this.lean.lerp(new V3(this.vel.x * bow + acc.x * .055 + Math.sin(time.value * 1.7 + this.i) * sway, 0, this.vel.z * bow + acc.z * .055 + Math.cos(time.value * 1.3 + this.i * 2) * sway), 1 - Math.exp(-dt * 6));
    this.root.position.copy(this.pos); this.body.rotation.set(clamp(this.lean.z, -.2, .2), 0, clamp(-this.lean.x, -.2, .2)); this.base.rotation.y = this.heading;
    if (this.fainted || this.flop) { this.flop = clamp((this.flop || 0) + dt * (this.fainted ? 3 : -3), 0, 1); const e = this.flop * this.flop * (3 - 2 * this.flop), f = this.u.flesh.value; this.body.quaternion.setFromAxisAngle(new V3(camera.position.x - this.pos.x, 0, camera.position.z - this.pos.z).normalize(), e * 1.45); this.body.position.y = BALL + e * (f ? .22 - BALL : .25); } // unconscious: lying down, whichever way the camera looks
    this.pose(dt, speed, run || this.hurry);
  }
  pose(dt, speed, quick) { // legs keep pace with the ball; a basic mind drops animation frames
    this.mind += (this.want - this.mind) * (1 - Math.exp(-dt * 6)); const U = this.u, step = this.mind < .35 ? 3 : this.mind < .65 ? 2 : 1;
    if (speed > .15) { this.phase = (this.phase + Math.min(speed, quick ? 4 : 2.4) * dt / 1.5 * WALK) % WALK; U.frame.value = Math.floor(this.phase / step) * step; }
    else { this.idle += dt * 1.6; const k = Math.floor(this.idle) % 6; U.frame.value = WALK + (k < 4 ? k : 6 - k); }
    if (U.cols.value === 1 && !this.art.walk) this.sprite.position.y = .045 + (calm ? 0 : Math.abs(Math.sin(this.phase / WALK * TAU)) * .035 * Math.min(1, speed)); // no walk pictures: bob along instead
    if (this.asleep > 0 && !this.acting && speed < .1 && !this.goal) this.act('sleep', 9); const A = this.acting; if (A) { // walking off ends it, and so does waking up. A strike goes on while moving
      if (!this.art.walk || this.fainted || speed > .6 && A.id !== 'strike' && A.id !== 'slam' || A.id === 'sleep' && A.dozing && !this.asleep) this.endAct(); else if (A.s) { A.t += dt; if (A.t > A.secs) this.endAct(); else { const k = Math.floor(A.t * 11.75 * A.slow); U.act.value.x = calm ? A.g.round ? 0 : 11 : Math.floor(k % G.SHOTS / step) * step; } } }
    U.mind.value = this.mind; this.growT += dt; const g = clamp(this.growT / 2.2, 0, 1); U.grow.value = g >= 1 ? 1 : g * g * (3 - 2 * g) * .999;
  }
  change(art, coat) { // another figure for the same person, right where they are
    this.endAct();    const u = this.u, w = art.walk, was = this.art; art.uses = (art.uses || 0) + 1; this.art = art; u.cT.value = art.c; u.rT.value = art.r; u.cols.value = art.cols; u.frame.value = 0; u.wT.value = w?.c || blank; u.wR.value = w?.r || blank; u.lT.value = u.wL.value = blank; u.walks.value = w ? 1 : 0; u.right.value = w?.right ? 1 : 0; this.wear(coat, art.parts, art.drawn); drop(was);
  }
  gone() { this.endAct(); scene.remove(this.root); this.cast?.customDepthMaterial.dispose(); drop(this.art); this.root.traverse(o => { if (o.isMesh || o.isPoints) { if (o.material.uniforms || o.material.type === 'MeshBasicMaterial') o.material.dispose(); } }); this.ball.material.dispose(); { const i = people.indexOf(this); if (i >= 0) people.splice(i, 1); } /* woodelves aren't on the list */ for (const l of [this.box, this.label]) l?.remove(); }
  face() { // choose which drawing to show from where the camera stands
    const yaw = Math.atan2(camera.position.x - this.pos.x, camera.position.z - this.pos.z); this.sprite.rotation.y = yaw;
    const size = TAU / ROWS, rel = wrap(yaw - this.heading) / size, now = this.view;
    if (Math.abs(wrap((rel - now) * size)) > size * .57) { const v = ((Math.round(rel) % ROWS) + ROWS) % ROWS; this.u.prev.value = this.view; this.view = this.u.view.value = v; this.u.mixv.value = 0; }
  }
}
