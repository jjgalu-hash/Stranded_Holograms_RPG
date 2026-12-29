import http from 'http';import fs from 'fs';import path from 'path';import {chromium} from 'playwright-core';
const root=path.resolve('..');const T={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.glb':'model/gltf-binary'};
export const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(8123);
export const open=async(url,o={})=>{const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium-1243/chrome-linux64/chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage(o);p.on('console',m=>console.log('>',m.text().slice(0,600)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.route(/cdn\.jsdelivr\.net\/npm\/three@[^/]+\//,r=>{const f='node_modules/three/'+r.request().url().split(/three@[^/]+\//)[1];r.fulfill({body:fs.readFileSync(f),contentType:'text/javascript',headers:{'access-control-allow-origin':'*'}})});
await p.goto('http://localhost:8123/'+url);return[b,p]};
