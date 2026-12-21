import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodeDay} from '../runtime-data.js';
const root=fileURLToPath(new URL('../',import.meta.url)),source=await readFile(join(root,'sw.js'),'utf8');
const html=await readFile(join(root,'index.html'),'utf8');
const release=JSON.parse(html.match(/<script type="application\/json" id="calendar-release">([^<]+)<\/script>/)[1]);
const scope='https://example.test/liturgical-calendar/';
let online=true,failPath=null,wrongShell=false,requests=[],active=0,peak=0;
const stores=new Map(),handlers=new Map();
const urlOf=x=>typeof x==='string'?x:x.url;
async function load(r){
  if(!online)throw Error('offline');const url=urlOf(r);requests.push(url);
  if(failPath&&url.endsWith(failPath))throw Error('missing asset');
  const path=new URL(url).pathname.replace('/liturgical-calendar/','')||'index.html';
  if(wrongShell&&path==='index.html')return new Response('<html data-release="another-release"></html>',{status:200});
  active++;peak=Math.max(peak,active);
  try{return new Response(await readFile(join(root,path)),{status:200});}finally{active--;}
}
const caches={
 async open(name){
   if(!stores.has(name))stores.set(name,new Map());const map=stores.get(name);
   return {async match(r){return map.get(urlOf(r))?.clone();},async put(r,response){map.set(urlOf(r),response.clone());}};
 },
 async keys(){return [...stores.keys()];},async delete(name){return stores.delete(name);}
};
let claimed=false;
const self={registration:{scope},location:{origin:'https://example.test'},clients:{async claim(){claimed=true;}},
 addEventListener(type,fn){handlers.set(type,fn);}};
vm.runInContext(source,vm.createContext({self,caches,Request,URL,fetch:load}));
async function invoke(type,props={}){let promise;handlers.get(type)({...props,waitUntil(p){promise=p;},respondWith(p){promise=p;}});return promise;}
async function message(data){let status;await invoke('message',{data,ports:[{postMessage(value){status=value;}}]});return status;}
await invoke('install');
const installed=[...stores.keys()][0];assert.equal(stores.get(installed).size,1);assert.equal(requests.length,1);
assert.equal((await message('CACHE_STATUS')).ready,false);
console.log('PASS  First install fetches only the inline shell; incomplete cache never reports ready');
stores.set('other-app-cache',new Map());stores.set(installed.replace(/:[^:]+$/,':old'),new Map());
await invoke('activate');
assert.ok(claimed);assert.equal(stores.size,2);assert.ok(stores.has('other-app-cache'));
console.log('PASS  Activation removes only obsolete app caches');
const seedURL=new URL(release.data[release.years[0]],scope).href;
await (await caches.open(installed)).put(seedURL,await load(seedURL));
const before=requests.length;
const results=await Promise.all([message('PREPARE_OFFLINE'),message('PREPARE_OFFLINE')]);
assert.ok(results.every(x=>x.ready));assert.equal(stores.get(installed).size,10);
assert.equal(requests.length-before,8);assert.equal(peak,1);
assert.equal(requests.filter(x=>x===seedURL).length,1);
console.log('PASS  Deferred warmup serializes requests, deduplicates simultaneous jobs, never re-fetches seeded year');
online=false;const shell=await invoke('fetch',{request:{method:'GET',mode:'navigate',url:scope}});
assert.match(await shell.text(),/Liturgical Calendar/);
for(const year of release.years){
 const r=await invoke('fetch',{request:{method:'GET',mode:'cors',url:new URL(release.data[year],scope).href}});
 const d=await r.json();assert.equal(decodeDay(d,year+'-01-01').date,year+'-01-01');
}
const list=await invoke('fetch',{request:{method:'GET',mode:'cors',url:new URL(release.lists,scope).href}});
assert.match(await list.text(),/buildList/);
const offline=await invoke('fetch',{request:{method:'GET',mode:'cors',url:new URL(release.offline,scope).href}});
assert.match(await offline.text(),/setupOffline/);
console.log('PASS  Offline cold navigation, all five compact years, and lazy list module served from cache');
assert.equal((await message('CACHE_STATUS')).ready,true);
assert.equal(await invoke('fetch',{request:{method:'GET',url:'https://other.test/data.json',mode:'cors'}}),undefined);
assert.equal(await invoke('fetch',{request:{method:'POST',url:seedURL,mode:'cors'}}),undefined);
console.log('PASS  Only owned, same-origin GET requests are intercepted');
online=true;const missingURL=new URL(release.data[release.years[2]],scope).href;
stores.get(installed).delete(missingURL);failPath=missingURL.split('/').at(-1);
assert.equal((await message('PREPARE_OFFLINE')).ready,false);assert.ok(stores.get(installed).has(seedURL));
failPath=null;assert.equal((await message('PREPARE_OFFLINE')).ready,true);
console.log('PASS  Interrupted warming preserves existing cache; retry fills only missing assets');

const shellURL=new URL('index.html',scope).href;
stores.get(installed).delete(shellURL);wrongShell=true;
assert.equal((await message('PREPARE_OFFLINE')).ready,false);
assert.equal(stores.get(installed).has(shellURL),false);
wrongShell=false;assert.equal((await message('PREPARE_OFFLINE')).ready,true);
console.log('PASS  An evicted shell cannot poison an old release with newer HTML');
failPath='index.html';stores.delete(installed);
await assert.rejects(invoke('install'));assert.ok(!stores.has(installed));assert.ok(stores.has('other-app-cache'));
console.log('PASS  Failed shell install cleans only the incomplete release cache');
