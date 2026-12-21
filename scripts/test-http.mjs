import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {get} from 'node:http';
import {readFile} from 'node:fs/promises';
import {brotliDecompressSync} from 'node:zlib';
const port=Number(process.env.HTTP_TEST_PORT||4179);
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
const request=path=>new Promise((resolve,reject)=>{
  get({hostname:'127.0.0.1',port,path,headers:{'Accept-Encoding':'br'}},res=>{
    const chunks=[];res.on('data',c=>chunks.push(c));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,bytes:Buffer.concat(chunks)}));res.on('error',reject);
  }).on('error',reject);
});
try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Server startup timeout')),5000);
    server.stdout.on('data',data=>{if(String(data).includes('Local preview:')){clearTimeout(timer);resolve();}});
    server.once('error',reject);server.once('exit',code=>reject(new Error('Server exited '+code)));
  });
  const shell=await request('/');assert.equal(shell.status,200);assert.equal(shell.headers['content-encoding'],'br');
  assert.equal(shell.headers['cache-control'],'no-cache');const html=brotliDecompressSync(shell.bytes);
  assert.deepEqual(html,await readFile('index.html'));
  const release=JSON.parse(html.toString().match(/<script type="application\/json" id="calendar-release">([^<]+)<\/script>/)[1]);
  const year=release.years[0],data=await request('/'+release.data[year].slice(2));
  assert.equal(data.status,200);assert.equal(data.headers['content-encoding'],'br');
  assert.match(data.headers['cache-control'],/max-age=31536000, immutable/);
  assert.deepEqual(brotliDecompressSync(data.bytes),await readFile(release.data[year]));
  console.log('PASS  Root URL works and serves actual Brotli-compressed HTML');
  console.log('PASS  Hashed runtime uses immutable one-year HTTP cache; HTML uses no-cache');
  console.log('MEASURED  Two critical response bodies: '+(shell.bytes.length+data.bytes.length)+' Brotli bytes; '+(html.length+brotliDecompressSync(data.bytes).length)+' raw bytes (local server; excluding HTTP headers)');
}finally{server.kill();}
