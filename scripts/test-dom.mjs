import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {join} from 'node:path';
// Optional DOM smoke test: npm install --no-save --package-lock=false happy-dom@20.0.11
import {Window} from 'happy-dom';
const root=fileURLToPath(new URL('../',import.meta.url));
const realDate=Date;
const fixedInstant='2027-02-10T14:00:00Z';
globalThis.Date=class extends realDate {
 constructor(...args){super(...(args.length?args:[fixedInstant]));}
 static now(){return new realDate(fixedInstant).getTime();}
};
const window=new Window({url:'https://example.test/calendar/',width:600,height:600,settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});
window.document.write(await readFile(join(root,'index.html'),'utf8'));
for(const prop of ['window','document','navigator','history','localStorage','HTMLButtonElement','MessageChannel']){
  Object.defineProperty(globalThis,prop,{value:prop==='window'?window:window[prop],configurable:true,writable:true});
}
const requested=[];
globalThis.fetch=async path=>{requested.push(String(path));
 const bytes=await readFile(join(root,path));
 return new Response(bytes,{status:200,headers:{'content-type':'application/json'}});
};
const wait=async fn=>{for(let i=0;i<100;i++){if(fn())return; await new Promise(r=>setTimeout(r,10));}throw Error('Timeout');};
const text=selector=>document.querySelector(selector)?.textContent||'';
const key=key=>document.activeElement.dispatchEvent(new window.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
await import(pathToFileURL(join(root,'app.js')).href);
await wait(()=>text('.celebration')==='Ash Wednesday');
assert.match(text('#content'),/Fast and abstain from meat/);
assert.match(text('#content'),/Violet/);
assert.equal(requested.length,1);assert.match(requested[0],/runtime\/2027\.[0-9a-f]+\.json/);
console.log('PASS  Today renders Ash Wednesday, local date, season, violet and fast/abstinence badge');
key('ArrowRight');
assert.equal(document.activeElement.dataset.screen,'upcoming');
assert.equal(text('#view-title'),'Today');
key('Enter');
await wait(()=>document.querySelectorAll('.day-row').length===7);
assert.equal(text('#view-title'),'Upcoming');
assert.equal(document.querySelectorAll('.day-row').length,7);
assert.match(text('.day-row'),/Abstain from meat/);
assert.equal(localStorage.getItem('catholic-liturgical-calendar:screen:v1'),'upcoming');
console.log('PASS  Directional focus, one Enter activation, next seven days, persisted view');
key('ArrowRight');key('Enter');
await wait(()=>document.querySelectorAll('.day-row').length===7&&!!document.querySelector('.day-row.current'));
assert.equal(text('#view-title'),'This week');
assert.equal(document.querySelectorAll('.day-row').length,7);
assert.match(text('.day-row.current'),/Ash Wednesday/);
assert.equal(localStorage.getItem('catholic-liturgical-calendar:screen:v1'),'week');
console.log('PASS  Week view has seven dates and highlights today');
document.querySelector('[data-screen=today]').click();
await wait(()=>text('.celebration')==='Ash Wednesday');
console.log('PASS  Standard button click returns to Today');
globalThis.fetch=async()=>{throw Error('Offline network test');};
// Existing data in memory continues to render. Cold-start behavior is tested in SW harness.
document.querySelector('[data-screen=upcoming]').click();
await wait(()=>document.querySelectorAll('.day-row').length===7);
console.log('PASS  Cached in-memory data remains usable when network fetch fails');
await window.happyDOM.close();
process.exit(0);
