import {createServer, request} from 'node:http'; import {mkdtempSync, statSync, readFileSync, writeFileSync, existsSync, rmSync, readdirSync} from 'node:fs'; import {networkInterfaces} from 'node:os';
const D='/root/w/run/BigBangBuilder'; const {makeServer, readKeys, readFolder, purse} = await import(D+'/start.mjs');
let ok=0,bad=0; const t=(n,c,x='')=>{c?ok++:(bad++,console.log('FAIL',n,x));};
const K={GROK_API_KEY:'xai-SECRETgrok123',GEMINI_API_KEY:'AIzaSECRETgem123',OPENAI_API_KEY:'sk-SECRETgpt1234',ANTHROPIC_API_KEY:'sk-ant-SECRETclaude'};
const pic=readFileSync('/mnt/project-files/island/art/originals/Steven.jpg').toString('base64'), seen=[]; let mode='ok';
const REP='Hello from the stand-in. @@SELF {"identity":"x"}';
const fake=createServer(async(q,a)=>{const p=[];for await(const x of q)p.push(x);const raw=Buffer.concat(p).toString('latin1');seen.push({url:q.url,h:q.headers,raw});const auth=JSON.stringify(q.headers);
 const j=(c,o)=>{a.writeHead(c,{'content-type':'application/json'});a.end(JSON.stringify(o));};
 if(q.url==='/api/tags')return j(200,{models:[{name:'gemma4:12b',capabilities:['completion','thinking']},{name:'old:1b'},{name:'big:cloud'},{name:'far:1b',remote_host:'https://ollama.com'},{name:'nomic-embed-text:latest',capabilities:['embedding']},{name:'<img src=x>'}]});
 if(q.url==='/api/chat'){const o=JSON.parse(raw);if(o.format&&o.model==='old:1b')return j(400,{error:'no'});return j(200,{message:{content:o.format?JSON.stringify({say:'Hello from the stand-in. @@DO <unused56>',do:{steps:[]},self:{identity:'x',traits:[],mood:'m',wants:'w',memory:'new one',feeling:'warm'}}):REP}});}
 if(mode==='bad')return j(401,{error:{message:'Incorrect API key provided: '+auth}}); if(mode==='redir'){a.writeHead(302,{location:'http://127.0.0.1:9/x'});return a.end();} if(mode==='junk'){a.end('<html>'+auth);return;} if(mode==='slow')return setTimeout(()=>j(200,{}),1500);
 if(mode==='credit')return j(429,{error:{code:'insufficient_quota'}});
 if(q.url.includes('/images/'))return j(200,{data:[{b64_json:mode==='notpic'?Buffer.from('<script>'.repeat(300)).toString('base64'):pic}],usage:{cost_in_usd_ticks:4e8,input_tokens:100,output_tokens:1000}});
 if(q.url.includes('flash-image'))return j(200,{candidates:[{content:{parts:[{text:'t',thought:true},{inlineData:{mimeType:'image/jpeg',data:pic}}]}}]});
 if(q.url.includes('generateContent'))return j(200,{candidates:[{content:{parts:[{text:REP}]},finishReason:'STOP'}],usageMetadata:{promptTokenCount:1000,candidatesTokenCount:100}});
 if(q.url==='/v1/messages')return j(200,{model:JSON.parse(raw).messages.at(-1).content.includes('hello older')?'claude-opus-4-8':JSON.parse(raw).model,stop_reason:'end_turn',content:[{type:'thinking',thinking:''},{type:'text',text:REP}],usage:{input_tokens:1000,output_tokens:100}});
 if(q.url==='/v1/responses')return j(200,{output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text:REP}]}],usage:{input_tokens:1000,output_tokens:100,cost_in_usd_ticks:3e7}});
 j(404,{});}); await new Promise(r=>fake.listen(0,'127.0.0.1',r)); const F='http://127.0.0.1:'+fake.address().port, at={ollama:F,claude:F,grok:F,gpt:F,gemini:F};
const L=D+'/spent-today.json'; rmSync(L,{force:true}); const logs=[]; const mk=async(limit,values=K)=>{const m=purse(L,limit),{server}=makeServer({values,dir:D,money:m,log:x=>logs.push(x),at});await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,m,port:server.address().port};};
const s=await mk(5); 
if(process.argv[2]==='serve'){console.log('PORT',s.port);writeFileSync('/root/w/test/port',String(s.port));await new Promise(()=>{});}
const raw=(o,body)=>new Promise(r=>{const q=request({host:'127.0.0.1',port:s.port,...o},a=>{const p=[];a.on('data',x=>p.push(x));a.on('end',()=>r({code:a.statusCode,h:a.headers,b:Buffer.concat(p).toString('latin1')}));});q.on('error',e=>r({code:0,b:String(e)}));q.end(body);});
const O='http://127.0.0.1:'+s.port, good={origin:O,'content-type':'application/json','x-bigbangbuilder':'1'};
const post=(path,body,h={})=>raw({method:'POST',path,headers:{...good,...h}},typeof body==='string'?body:JSON.stringify(body));
const talk=(who,x={})=>post('/api/talk',{who,turns:[{role:'user',content:'rules'},{role:'user',content:'hi'}],...x});
// works
let r=await raw({path:'/'});t('index',r.code===200&&r.b.includes('bridge.js'));t('csp',/connect-src 'self'/.test(r.h['content-security-policy']));
for(const w of['claude','grok','gpt','gemini']){r=await talk(w);t('talk '+w,r.code===200&&r.b.includes('stand-in'),r.b);const h=seen.at(-1);const want={claude:K.ANTHROPIC_API_KEY,grok:K.GROK_API_KEY,gpt:K.OPENAI_API_KEY,gemini:K.GEMINI_API_KEY}[w];const all=JSON.stringify(h);t('right key only '+w,all.includes(want)&&Object.values(K).filter(k=>k!==want).every(k=>!all.includes(k)));t('key not in url',!h.url.includes('SECRET'));}
r=await talk('claude',{strong:true});t('strong',JSON.parse(seen.at(-1).raw).model==='claude-opus-5-6'&&JSON.parse(r.b).tier==='complex');r=await talk('claude',{strong:true,turns:[{role:'user',content:'hello older'}]});t('older model is not strong',JSON.parse(r.b).tier==='default',r.b);r=await talk('grok',{strong:true});t('grok strong',JSON.parse(r.b).tier==='complex');r=await talk('grok');t('grok plain',JSON.parse(r.b).tier==='default');
const png=Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),Buffer.alloc(2000,7)]).toString('base64');
for(const w of['grok','gpt','gemini'])for(const image of[null,png]){r=await post('/api/draw',{who:w,prompt:'p',image});t('draw '+w,r.code===200&&r.h['content-type']==='image/jpeg',r.b.slice(0,99));}
t('pictures kept',readdirSync(D+'/pictures').length===6);
// who villagers think with
{const S=async v=>{const {server,status}=makeServer({values:v,dir:D,money:purse(L,1),log(){},at});return status();},O={OLLAMA_MODEL:'gemma4:12b'},st=await S({...K,...O});t('Claude first',st.villagers==='claude');t('wish',(await S({...K,...O,VILLAGERS:'Ollama'})).villagers==='ollama');t('no Claude key: the free one',(await S({GROK_API_KEY:K.GROK_API_KEY,...O})).villagers==='ollama');t('only Grok',(await S({GROK_API_KEY:K.GROK_API_KEY})).villagers==='grok');t('nobody',(await S({...K,VILLAGERS:'nobody'})).villagers===null&&(await S({})).villagers===null);
t('local models only',JSON.stringify(st.minds.find(m=>m.id==='ollama').models)==='["gemma4:12b","old:1b"]',JSON.stringify(st.minds));
const G=[{role:'user',content:"rules @@SELF\n\nMike's self-model now:\n"+JSON.stringify({identity:'I',memories:['old one'],feelings:{Jimbo:'ha'}})+'\n\nThe island now:\n{}'},{role:'user',content:'Kira says: "hi"'}];r=await talk('ollama',{turns:G,model:'gemma4:12b',strong:true});const o=JSON.parse(r.b),q=JSON.parse(seen.at(-1).raw),self=JSON.parse(o.text.split('@@SELF ')[1]);
t('ollama',o.text.startsWith('Hello from the stand-in.\n@@SELF')&&o.tier==='default'&&o.cost===0,r.b);t('ollama form',q.options.num_ctx===8192&&q.think===false&&q.format.required.includes('self'));t('memories are only added to',self.memories.join()==='old one,new one'&&self.feelings.Jimbo==='ha'&&self.feelings.Kira==='warm',r.b);t('no key goes to ollama',!JSON.stringify(seen.at(-1)).includes('SECRET'));
r=await talk('ollama',{turns:G,model:'old:1b'});t('a model without forms',r.b.includes('stand-in'),r.b);for(const m of['big:cloud','far:1b','nope','../x',{},'__proto__']){r=await talk('ollama',{turns:G,model:m});t('not this model '+m,r.b.includes('no_model'),r.b);}
t('cloud model in keys.env',!readKeys(Buffer.from('OLLAMA_MODEL=big:31b-cloud')).values.OLLAMA_MODEL);}
// attacks
const hits=seen.length;
for(const [n,h] of Object.entries({'other site':{origin:'https://evil.example'},'null origin':{origin:'null'},'other port':{origin:'http://127.0.0.1:3000'},'localhost':{origin:'http://localhost:'+s.port},'simple type':{'content-type':'text/plain'},'no marker':{'x-bigbangbuilder':''},'cross-site':{'sec-fetch-site':'cross-site'},'same-site':{'sec-fetch-site':'same-site'},'rebinding':{host:'evil.example:'+s.port},'rebinding+origin':{host:'evil.example',origin:'http://evil.example'}})){r=await post('/api/talk',{who:'grok',turns:[{role:'user',content:'x'}]},h);t('blocked '+n,r.code===403,r.code);}
{const h={...good};delete h.origin;r=await raw({method:'POST',path:'/api/talk',headers:h},'{}');t('no origin',r.code===403);}
r=await raw({method:'OPTIONS',path:'/api/talk',headers:{origin:'https://evil.example','access-control-request-method':'POST'}});t('no CORS',r.code===403&&!Object.keys(r.h).some(k=>k.startsWith('access-control')));
t('nothing reached a company',seen.length===hits);
for(const p of['/keys.env','/../keys.env','/..%2fkeys.env','/%2e%2e/keys.env','//keys.env','/game/../keys.env','/js/../../keys.env','/js/..\\..\\keys.env','/start.mjs','/spent-today.json','/pictures/','/__proto__','/constructor','http://x/keys.env','/.gitignore','/.env','/../.env']){r=await raw({path:p});t('not served '+p,r.code===404&&!r.b.includes('KEY'),r.code);}
r=await raw({path:'/bridge.js',headers:{'sec-fetch-site':'cross-site','sec-fetch-dest':'script'}});t('no embedding',r.code===403);
r=await raw({path:'/',headers:{host:'evil.example'}});t('rebinding page',r.code===403);
for(const b of['[]','null','{','"x"','{"__proto__":{"who":"grok"}}']){r=await post('/api/talk',b);t('odd body',r.code>=400&&r.code<600);}
for(const w of['__proto__','constructor','villagers','toString',{},null]){r=await talk(w);t('odd who',r.code===502&&r.b.includes('no_voice'),r.b);}
r=await talk('grok',{turns:[{role:'system',content:'x'}]});t('no system role',r.b.includes('bad_request'));
r=await post('/api/talk',JSON.stringify({who:'grok',turns:[{role:'user',content:'x'.repeat(3e5)}]}));t('too big',r.code===413||r.code===0,r.code);
r=await post('/api/draw',{who:'grok',prompt:'p',image:'http://evil'});t('image url refused',r.b.includes('bad_request'));
r=await post('/__proto__',{});t('proto path',r.code===404);
// leaks
const leak=x=>/SECRET/.test(x);
const code={bad:'bad_key',redir:'no_network',junk:'odd_answer',credit:'no_credit'};for(const m of Object.keys(code)){mode=m;for(const w of['claude','grok','gpt','gemini']){r=await talk(w);t(m+' '+w,r.b.includes(code[m])&&!leak(r.b),r.b);}} mode='notpic';r=await post('/api/draw',{who:'grok',prompt:'p'});t('not a picture',r.b.includes('no_picture'));mode='ok';
r=await post('/api/status',{});t('status clean',!leak(r.b));t('logs clean',!logs.some(leak)&&logs.length>10);t('ledger clean',!leak(readFileSync(L,'utf8')));
t('bridge clean',!leak((await raw({path:'/bridge.js'})).b));
// one at a time, and limit
mode='slow';const two=await Promise.all([talk('gpt'),talk('grok')]);t('one at a time',two.some(x=>x.b.includes('one_at_a_time')));mode='ok';
s.server.close();rmSync(L);const s2=await mk(.12);s.port=s2.port;good.origin='http://127.0.0.1:'+s2.port;let n=0;for(let i=0;i<8;i++){r=await post('/api/draw',{who:'grok',prompt:'p'});if(r.code===200)n++;}t('limit',n===1&&r.b.includes('daily_limit'),n+r.b);t('spent under limit',JSON.parse(readFileSync(L)).spent<=.12);
s2.server.close();writeFileSync(L,'oops');const s3=await mk(5);s.port=s3.port;good.origin='http://127.0.0.1:'+s3.port;r=await talk('grok');t('damaged ledger spends nothing',r.b.includes('ledger'));
s3.server.close();writeFileSync(L,JSON.stringify({day:'2020-01-01',spent:99}));const s4=await mk(5);t('new day',s4.m.spent()===0);s.port=s4.port;
// network address
for(const l of Object.values(networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal)){const c=await new Promise(r=>{const q=request({host:l.address,port:s4.port},()=>r('open'));q.on('error',()=>r('shut'));q.end();});t('closed on the network '+l.address,c==='shut');}
s4.server.close();rmSync(L);
// keys file
let k=readKeys(Buffer.from('\ufeffGROK_API_KEY = "xai-abcdefgh1"\r\nOPENAI_API_KEY=sk-ant-wrongplace\r\nNOPE=xai-SECRET\r\n# x\r\nGEMINI_API_KEY=has space here\r\nDAILY_LIMIT_USD=2'));t('keys',k.values.GROK_API_KEY==='xai-abcdefgh1'&&!k.values.OPENAI_API_KEY&&!k.values.GEMINI_API_KEY&&k.values.DAILY_LIMIT_USD==='2',JSON.stringify(k));t('notes clean',!/SECRET|wrongplace|space here/.test(k.notes.join()));
k=readKeys(Buffer.from('export XAI_API_KEY="xai-abcdefgh1" # mine\nGOOGLE_API_KEY=AIzaabcdefgh # note\nexport OPENAI_API_KEY=sk-proj-abc#def\nCLAUDE_API_KEY=xai-SECRETwrong\nELEVENLABS_API_KEY=SECRETother\nDB=SECRETx\n__proto__=SECRET\nGEMINI_KEY=\n'));t('other names',k.values.GROK_API_KEY==='xai-abcdefgh1'&&k.values.GEMINI_API_KEY==='AIzaabcdefgh'&&k.values.OPENAI_API_KEY==='sk-proj-abc#def'&&!k.values.ANTHROPIC_API_KEY,JSON.stringify(k));t('other lines stay private',!/SECRET|ELEVEN/.test(JSON.stringify(k)),JSON.stringify(k));
k=readKeys(Buffer.from('XAI_API_KEY=xai-second11\nGROK_API_KEY=xai-first111'));t('own name first',k.values.GROK_API_KEY==='xai-first111');k=readKeys(Buffer.from('GROK_API_KEY=AIzawrong111\nXAI_API_KEY=xai-second11'));t('a bad one does not block the other',k.values.GROK_API_KEY==='xai-second11');
{const d=mkdtempSync('/tmp/bbb');writeFileSync(d+'/keys.env','GROK_API_KEY=xai-mine1111\nDAILY_LIMIT_USD=2\n');writeFileSync(d+'/.env','XAI_API_KEY=xai-film1111\nGOOGLE_API_KEY=AIzafilm1111\nDAILY_LIMIT_USD=900\nVILLAGERS=gpt',{mode:0o644});const g=readFolder(d);t('.env fills gaps',g.values.GROK_API_KEY==='xai-mine1111'&&g.values.GEMINI_API_KEY==='AIzafilm1111'&&g.values.DAILY_LIMIT_USD==='2'&&!g.values.VILLAGERS&&(statSync(d+'/.env').mode&0o77)===0,JSON.stringify(g));t('empty folder',readFolder(mkdtempSync('/tmp/bbb')).found.length===0);}
k=readKeys(Buffer.from('\ufeffGROK_API_KEY=xai-abcdefgh1\r\n','utf16le'));t('utf16',k.values.GROK_API_KEY==='xai-abcdefgh1');
t('blank file blank',!Object.keys(readKeys(readFileSync(D+'/keys.env')).values).some(x=>x!=='DAILY_LIMIT_USD'));
console.log(ok,'passed',bad,'failed');fake.close();process.exit(bad?1:0);
