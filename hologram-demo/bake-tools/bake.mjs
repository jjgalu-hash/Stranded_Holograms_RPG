import fs from 'fs';import{srv,open}from'./lib.mjs';
let out='// Sprite sheets: 16 frames across (12 walk, 4 idle), 8 directions down. c = colour, r = edge glow.\nwindow.SHEETS={};\n';
const res=await Promise.all([['Michelle','Xbot'],['Soldier','Soldier'],['Xbot','Xbot']].map(async([n,w])=>{const[b,p]=await open('tools/bake.html');await p.waitForFunction('window.ready');const r=await p.evaluate(([n,w])=>bake(n,w,240,416),[n,w]);await b.close();return[n,r]}));
for(const[n,r]of res){

for(const k of'cr')fs.writeFileSync(`${n}.${k}.webp`,Buffer.from(r[k].split(',')[1],'base64'));out+=`SHEETS.${n}=${JSON.stringify({c:r.c,r:r.r})};\n`}
fs.writeFileSync('../site/sheets.js',out);srv.close();
