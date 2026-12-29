import {find} from '/root/island/js/parts.js';import fs from 'fs';import {HINT} from './hints.mjs';
const only=process.argv[2]?.split(',');const S=JSON.parse(fs.readFileSync('/root/look/size.json'));const out={};
for(const n in S){if(only&&!only.includes(n))continue;const [W,H]=S[n],d=fs.readFileSync(`/root/look/${n}.rgba`),rows=8,cols=n==='Kira'?16:16,w=W/cols,h=H/rows,tiles=[];
for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const t=new Uint8Array(w*h*4);for(let y=0;y<h;y++)t.set(d.subarray(((r*h+y)*W+c*w)*4,((r*h+y)*W+c*w+w)*4),y*w*4);tiles.push({d:t,w,h,back:r>=3&&r<=5,side:r===2||r===6,dir:r<4?1:-1})}
const g=find([tiles[12],...tiles],HINT[n]||{plain:1});g.maps.shift();const o=new Uint8Array(W*H);g.maps.forEach((m,i)=>{const r=i/cols|0,c=i%cols;for(let y=0;y<h;y++)o.set(m.subarray(y*w,y*w+w),(r*h+y)*W+c*w)});fs.writeFileSync(`/root/look/${n}.lab`,o);out[n]=g.of;console.log(n,JSON.stringify(g.of,(k,v)=>typeof v==='number'?Math.round(v):v))}
fs.writeFileSync("/root/look/of.json",JSON.stringify({...(fs.existsSync("/root/look/of.json")?JSON.parse(fs.readFileSync("/root/look/of.json")):{}),...out}))
