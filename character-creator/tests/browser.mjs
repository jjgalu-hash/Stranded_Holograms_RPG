// The whole run, in a real browser, through a real ComfyUI with stand-in models
import {createRequire} from 'node:module'; const {chromium} = createRequire('/opt/')('playwright'); import {rmSync, existsSync, readdirSync} from 'node:fs';
rmSync('/tmp/run/my-workflows', {recursive: true, force: true}); rmSync('/tmp/run/characters', {recursive: true, force: true});
const b = await chromium.launch(), pg = await b.newPage({viewport: {width: 1440, height: 1000}}), bad = []; pg.on('pageerror', e => bad.push('ERR ' + e.message)); pg.on('console', m => m.type() === 'error' && bad.push(m.text())); const outside = []; pg.on('request', r => !/^(http:\/\/127\.0\.0\.1:4848|data:|blob:)/.test(r.url()) && outside.push(r.url()));
const ok = (n, v) => console.log(v ? 'ok  ' : 'FAIL', n), shot = n => pg.screenshot({path: `/tmp/look/${n}.png`, fullPage: true}), msg = () => pg.textContent('#msg');
await pg.goto('http://127.0.0.1:4848/'); await pg.waitForFunction(() => document.querySelector('#link').textContent.includes('connected')); await shot('s0');
await pg.click('#go'); ok('asks for a description', /Describe/.test(await msg()));
await pg.click('#link'); await shot('s1');
for (const f of ['fake edit', 'fake draw', 'fake walk']) { await pg.setInputFiles('#own', `/root/cc/test/${f}.json`); await pg.waitForFunction(n => [...document.querySelectorAll('#pics option,#walks option')].some(o => o.value === 'my-' + n), f); }
await pg.waitForTimeout(500); await pg.click('#shut'); ok('own workflows chosen', await pg.inputValue('#pics') === 'my-fake draw' && await pg.inputValue('#walks') === 'my-fake walk');
// prompt only: "able" must find an edit workflow
await pg.selectOption('#pics', 'my-fake edit'); await pg.setInputFiles('#file', '/tmp/look/steven.png'); await pg.fill('#about', 'FAILME'); await pg.selectOption('#move', 'Steven'); await pg.click('#go');
await pg.waitForFunction(() => /ran out of memory/.test(document.querySelector('#msg').textContent), null, {timeout: 20000}); ok('memory error explained', true);
await pg.fill('#about', 'A friendly guard in a white T-shirt'); await pg.click('#go'); await pg.waitForTimeout(3500); await shot('s2');
await pg.waitForFunction(() => /Finished/.test(document.querySelector('#msg').textContent) || document.querySelector('#msg.bad')?.textContent, null, {timeout: 70000}); console.log(await msg()); await pg.waitForTimeout(300); await shot('s3');
await pg.fill('#name', 'Rosa (Kira + Steven)'); await pg.click('#save'); await pg.waitForFunction(() => /Saved/.test(document.querySelector('#kept').textContent)); console.log(await pg.textContent('#kept'), readdirSync('/tmp/run/characters', {recursive: true}).join(' '));
await pg.setViewportSize({width: 390, height: 844}); await shot('s4'); ok('phone fits', await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
console.log('outside', outside, 'errors', bad); await b.close();
