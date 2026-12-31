import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright'); import {readFileSync} from 'node:fs';
export const base=process.env.GAME||'http://127.0.0.1:8102/', S=(process.env.SHOTS||'/tmp')+'/';
export async function open({store={},hash='',hold=true,view={width:1100,height:720},routes=null,extra}={}){
 const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),c=await b.newContext({viewport:view,acceptDownloads:true}),p=await c.newPage(),err=[];
 p.on('console',m=>{if(m.type()==='error')err.push(m.text().slice(0,300));});p.on('pageerror',e=>err.push('PAGE '+String(e.stack||e).slice(0,500)));
 await c.route(/cdn\.jsdelivr\.net\/npm\/three@0\.180\.0\//,r=>r.fulfill({body:readFileSync(process.env.THREE+'/'+r.request().url().split('three@0.180.0/')[1].split('?')[0]),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})); await c.route(/fonts\./,r=>r.abort()); if(routes)await routes(c);
 await p.addInitScript(({store,hold})=>{window.holdLoop=hold;if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1');for(const k in store)localStorage.setItem(k,store[k]);}},{store,hold}); if(extra)await p.addInitScript(extra);
 await p.goto(base+hash); await ready(p); return {b,c,p,err};}
export async function ready(p){await p.waitForFunction(()=>window.test&&document.getElementById('msg').hidden||!document.getElementById('msg').hidden&&document.querySelector('#msg button'),null,{timeout:90000});await p.evaluate(()=>window.arrived);}
export const run=(p,n,dt=.05)=>p.evaluate(async([n,dt])=>{for(let i=0;i<n;i++)test.step(dt);test.draw();await new Promise(r=>setTimeout(r,30));},[n,dt]);
let ok=0,bad=0; export const t=(n,c,x='')=>{c?ok++:(bad++,console.log('FAIL',n,x));}, done=n=>console.log(n,ok,'ok',bad,'failed');
