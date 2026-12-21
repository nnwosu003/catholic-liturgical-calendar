import {readFile,writeFile,mkdir,readdir,unlink} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {config} from '../config.js';
import {buildYear} from './calendar-engine.mjs';
import {packYear} from './pack-calendar.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
if(args.length&&(args.length!==2||args[0]!=='--year'||!/^\d{4}$/.test(args[1])))throw new Error('Usage: npm run build -- [--year YYYY]');
const start=args.length?Number(args[1]):new Date().getFullYear();
if(config.yearsToGenerate!==5)throw new Error('This app expects exactly five generated years.');
const years=Array.from({length:config.yearsToGenerate},(_,i)=>start+i);
const read=path=>readFile(join(root,path),'utf8');
const hashBytes=bytes=>createHash('sha256').update(bytes).digest('hex').slice(0,16);
const dataDir=join(root,'data'),runtimeDir=join(root,'runtime');
await mkdir(dataDir,{recursive:true});await mkdir(runtimeDir,{recursive:true});
const runtimeFiles=new Set(),data={};
async function hashedFile(base,extension,bytes){
  const name=base+'.'+hashBytes(bytes)+'.'+extension;
  await writeFile(join(runtimeDir,name),bytes);
  runtimeFiles.add(name);
  return './runtime/'+name;
}
for(const year of years){
  const days=buildYear(year);
  await writeFile(join(dataDir,year+'.json'),JSON.stringify(days)+'\n');
  data[year]=await hashedFile(String(year),'json',JSON.stringify(packYear(year,days)));
  console.log('Built '+year+': '+days.length+' days (canonical and compact)');
}
for(const name of await readdir(dataDir))
  if(/^\d{4}\.json$/.test(name)&&!years.includes(Number(name.slice(0,4))))await unlink(join(dataDir,name));
await writeFile(join(dataDir,'index.json'),JSON.stringify({years,calendarName:config.calendarName,ascensionOnSunday:config.ascensionOnSunday})+'\n');
const lists=await hashedFile('lists','js',await read('lists.js'));
const offline=await hashedFile('offline','js',await read('offline.js'));
const template=await read('scripts/index-template.html'),css=await read('styles.css'),worker=await read('scripts/sw-runtime.js');
// A deliberately narrow concatenation of our dependency-free ES modules.
// Static imports are one-line declarations; each module owns unique names.
// Dynamic import stays intact and is resolved relative to index.html.
const parts=[];
for(const path of ['dates.js','runtime-data.js','input.js','app.js']){
  const source=await read(path);
  const inline=source.replace(/^import [^\n]+;\n/gm,'').replace(/^export (?=(?:async )?(?:const|function)\b)/gm,'');
  if(/^\s*(import\s|export\s)/m.test(inline))throw new Error('Unsupported top-level module syntax in '+path);
  parts.push(inline);
}
const boot=parts.join('\n');
if(/<\/script/i.test(boot)||/<\/style/i.test(css))throw new Error('Unsafe inline content');
const metadata={years,data,lists,offline};
const extras=['.well-known/meta-wearables-manifest.json','icons/calendar.svg'];
const hash=createHash('sha256').update(template).update(css).update(boot).update(worker).update(JSON.stringify(metadata));
for(const path of extras)hash.update(await readFile(join(root,path)));
const version=hash.digest('hex').slice(0,16);
const icon='data:image/svg+xml,'+encodeURIComponent(await read('icons/calendar.svg'));
const html=template.replace('@@ICON@@',icon).replace('@@VERSION@@',version).replace('@@CSS@@',()=>css).replace('@@RELEASE@@',()=>JSON.stringify({...metadata,version})).replace('@@BOOT@@',()=>boot);
await writeFile(join(root,'index.html'),html);
const assets=['./index.html',lists,offline,...Object.values(data),...extras.map(p=>'./'+p)];
await writeFile(join(root,'sw.js'),'// Generated: do not edit.\nconst VERSION='+JSON.stringify(version)+';\nconst ASSETS='+JSON.stringify(assets)+';\n'+worker);
// Keep older content-addressed assets if present; existing clients may still
// request them while the new worker waits. They are not included in the new cache.
console.log('Offline release '+version+'; '+runtimeFiles.size+' versioned runtime assets');
