import {createRequire} from 'node:module'; import {spawn} from 'node:child_process'; import {rmSync} from 'node:fs'; const {chromium}=createRequire('/opt/node22/lib/node_modules/')('playwright');
rmSync('prof',{recursive:true,force:true}); const args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],errs=[];
for(const round of [1,2]){ const s=spawn('node',['/root/w/run/BigBangBuilder/start.mjs','--quiet'],{stdio:'ignore'}); await new Promise(r=>setTimeout(r,800));
 const c=await chromium.launchPersistentContext('prof',{args}),p=await c.newPage();p.on('console',m=>{if(m.type()==='error')errs.push(m.text());});p.on('pageerror',e=>errs.push(String(e)));await p.addInitScript(()=>{window.holdLoop=true;});await p.goto('http://127.0.0.1:4747/');await p.waitForFunction(()=>window.arrived,null,{timeout:40000});
 const list=()=>p.evaluate(async()=>{const R=await import('/js/roster.js');await R.ready;return (await R.everybody()).map(x=>x.name+':'+x.sex+':'+x.art.s.length);});
 if(round===1){await p.setInputFiles('#'+process.argv[2],'r.zip');for(let i=0;i<60&&(await list()).length<2;i++)await p.waitForTimeout(250);} console.log('start',round,await list()); await c.close(); s.kill(); await new Promise(r=>setTimeout(r,300)); }
console.log('errors',errs);
