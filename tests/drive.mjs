import {createRequire} from 'node:module'; const {chromium}=createRequire(import.meta.url)('playwright'); import {readFileSync, writeFileSync} from 'node:fs';
// usage: port out mode(save|new) steps [story]
const [,, port, out, mode, steps='1200', story='']=process.argv, base=`http://127.0.0.1:${port}/`;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}), c=await b.newContext({viewport:{width:900,height:600}}), p=await c.newPage(), log=[];
p.on('console',m=>{if(['error','warning'].includes(m.type()))log.push(m.type()+': '+m.text().slice(0,300));}); p.on('pageerror',e=>log.push('PAGEERROR '+String(e.stack||e).slice(0,600)));
await c.route(/cdn\.jsdelivr\.net\/npm\/three@0\.180\.0\/(.*)/,r=>{const f=process.env.THREE+'/'+r.request().url().split('three@0.180.0/')[1].split('?')[0];r.fulfill({body:readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}});});
const save=mode==='save'?readFileSync(process.env.SAVE,'utf8'):null;
await p.addInitScript(({save,story})=>{ let s=12345; Math.random=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;}; const T=1798700000000; Date.now=()=>T; window.holdLoop=true;
  if(!localStorage.getItem('seeded')){localStorage.setItem('seeded','1'); if(story)localStorage.setItem('bigbangbuilder-story',story); if(save){const f=JSON.parse(save);localStorage.setItem('bigbangbuilder-island-1',JSON.stringify(f.game));for(const n in f.art||{}){const {walk,...a}=f.art[n];localStorage.setItem('bigbangbuilder-art-'+n,JSON.stringify(a));}}}},{save,story});
await p.goto(base); await p.waitForFunction(()=>window.test||!document.getElementById('msg').hidden&&/could|doesn/.test(document.getElementById('msg').textContent),null,{timeout:120000});
const r=await p.evaluate(async steps=>{ if(!window.test)return{msg:document.getElementById('msg').textContent}; await window.arrived; const s=()=>{}; let k=777; Math.random=()=>{k=(k*1664525+1013904223)>>>0;return k/4294967296;};
  const t=window.test, tile=[...document.querySelectorAll('#cast button')]; const first=JSON.stringify(t.game()); tile[0]?.click(); await new Promise(r=>setTimeout(r,1500)); k=4242;
  let err=null; for(let i=0;i<steps;i++){try{t.step(.05);}catch(e){err=String(e.stack);break;} if(i%200===199)await new Promise(r=>setTimeout(r,20));}
  await new Promise(r=>setTimeout(r,600));
  return {err,first,game:JSON.stringify(t.game()),people:t.people.map(p=>[p.name,+p.pos.x.toFixed(3),+p.pos.z.toFixed(3)]),tiles:tile.map(b=>b.textContent),keys:Object.keys(localStorage).sort(),stored:Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k).length])),menu:document.getElementById('menu').textContent.replace(/\s+/g,' ').slice(0,3000),say:document.getElementById('say').textContent};},+steps);
r.log=log; writeFileSync(out,JSON.stringify(r,null,1)); await p.screenshot({path:out.replace('.json','.png')}); console.log(out,r.msg||'',r.err||'ok',r.people?.length,JSON.stringify(r.tiles),r.stored,log.slice(0,8)); await b.close();
