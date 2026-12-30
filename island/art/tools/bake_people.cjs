// Turns the ComfyUI creator's folders into art/<name>.js. node bake.cjs <folder with Women/ and Men/> <out> [names]
const {chromium}=require('/opt/node22/lib/node_modules/playwright');const fs=require('fs'),http=require('http'),path=require('path');
const [src,out,only]=process.argv.slice(2);fs.mkdirSync(out,{recursive:true});
(async()=>{const s=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u==='/'?null:u.startsWith('/src/')?path.join(src,u.slice(5)):path.join('/root/island',u);if(!f){r.setHeader('content-type','text/html');return r.end('<!doctype html><body>')}fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',{'.js':'text/javascript','.png':'image/png','.mp4':'video/mp4','.json':'application/json'}[path.extname(f)]||'text/plain');r.end(d)})}).listen(0);
const b=await chromium.launch();const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text()));await p.goto('http://localhost:'+s.address().port+'/');
const all=[];for(const g of ['Women','Men'])for(const n of fs.readdirSync(path.join(src,g)))all.push([g,n]);
for(const [g,n] of all){if(only&&!only.split(',').includes(n))continue;const t=Date.now();const o=await p.evaluate(async([g,n])=>{const C=await import('/js/creator.js'),G=await import('/js/walks.js'),L=await import('/js/looks.js');const get=async(f,type)=>new File([await(await fetch('/src/'+g+'/'+n+'/'+f)).blob()],f,{type});
 const b64=u=>{let s='';for(let i=0;i<u.length;i+=8000)s+=String.fromCharCode(...u.subarray(i,i+8000));return btoa(s)};
 const c=await C.cut(await get(n+'.png','image/png')),r=await G.recipe(()=>get('recipe.json','application/json'));const w=await G.shoot({front:await get('walk-front.mp4','video/mp4'),side:await get('walk-side.mp4','video/mp4'),back:await get('walk-back.mp4','video/mp4')},r.loops,c.tiles);const wp=await G.mapped(w,c.tiles);
 const P=await import('/js/parts.js');
 // some clothes have nearly the color of skin, so these people get rules of their own: what the usual guess calls skin or hair, seen again by its hue. k: part, h: hue in degrees, y: 0 at the head, 1 at the feet
 const cloth=y=>y<.47?3:4,RULES={
  Jimbo02:(k,L,a,b,ch,h,y)=>k===2&&y>.9?5:k!==1&&y>.13&&y<.92?(ch>14&&h<54&&ch>34?3:y>.45&&h>66?4:y>.6?4:k===2&&y<.42&&(h<50||ch>45)?3:k):k,
  Fred01:(k,L,a,b,ch,h,y)=>k===2&&y>.42&&y<.72&&(h>69||ch<16)?4:k===4&&y>.66?2:k,
  Julius02:(k,L,a,b,ch,h,y)=>k===1?(y>.13?3:0):k===2&&y>.4&&y<.74&&(h>66||ch<14)?4:k,
  Terry01:(k,L,a,b,ch,h,y)=>k===2&&y>.95?5:k===2&&y>.3&&y<.95&&(y>.58||h>70||L>70)?cloth(y):k,
  Steve02:(k,L,a,b,ch,h,y)=>k===1&&y>.135?3:k,Rin01:(k,L,a,b,ch,h,y)=>k===1&&y>.15?3:k,Monica01:(k,L,a,b,ch,h,y)=>k===1&&y>.135?3:k,Kand01:(k,L,a,b,ch,h,y)=>k===1&&y>.12?3:k,
  Priya01:(k,L,a,b,ch,h,y)=>(k===3||k===4)&&y>.15&&y<.5&&h>46&&h<80&&ch>14&&L>24?2:k===3&&y<.6&&L<14&&ch<14?1:k};
 const again=(src,m,w,h,cols)=>{const f=RULES[n];if(!f)return m;const W=w*cols,d=src.getContext('2d').getImageData(0,0,src.width,src.height).data,rows=m.length/W/h;for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){let top=h,low=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[((r*h+y)*W+q*w+x)*4+3]>100){top=Math.min(top,y);low=y}const o=new Uint8Array(w*h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(r*h+y)*W+q*w+x,k=m[i];if(!k){continue}const [L,a,b]=P.lab(d[i*4],d[i*4+1],d[i*4+2]);o[y*w+x]=f(k,L,a,b,Math.hypot(a,b),Math.atan2(b,a)*180/Math.PI,(y-top)/(low-top))}const z=P.tidy(o,w,h,4);for(let y=0;y<h;y++)m.set(z.subarray(y*w,y*w+w),(r*h+y)*W+q*w)}return m};
 const sheet=C.bake(c.tiles,true).c,m=L.measure(sheet);again(sheet,m.parts.m,240,416,1);
 const strip=document.createElement('canvas');strip.width=1800;strip.height=780;for(let r=0;r<3;r++){const im=new Image();im.src=w.s[r];await im.decode();strip.getContext('2d').drawImage(im,0,r*260)}const wm=await G.squeeze(again(strip,await G.squeeze(wp,'out'),150,260,12),'in');const face=document.createElement('canvas');const im=new Image();im.src=C.face(c.tiles[0]);await im.decode();face.width=180;face.height=216;face.getContext('2d').drawImage(im,0,0);
 return {warn:c.warn,of:m.of,face:face.toDataURL('image/webp',.86),art:{left:true,s:c.tiles.map(t=>t.toDataURL('image/webp',.9)),of:m.of,p:b64(await G.squeeze(m.parts.m,'in')),walk:{same:w.same,s:w.s,p:b64(wm)}}}},[g,n]);
 const N=n;fs.writeFileSync(`${out}/${N}.json`,JSON.stringify(o));console.log(n,Date.now()-t+'ms',Math.round(JSON.stringify(o.art).length/1024)+'KB',o.warn,'same',o.art.walk.same,JSON.stringify(o.of))}
await b.close();s.close()})()
