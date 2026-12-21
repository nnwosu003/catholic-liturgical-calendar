import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname,sep} from 'node:path';
import {brotliCompressSync,gzipSync,constants} from 'node:zlib';
const root=resolve(fileURLToPath(new URL('../',import.meta.url)));
const port=Number(process.env.PORT||4173);
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.ics':'text/calendar; charset=utf-8'};
const compressed=new Map();
function encoding(header=''){
  const accepted=new Map(header.split(',').map(x=>{const [name,...params]=x.trim().split(';');const q=params.find(p=>p.trim().startsWith('q='));return [name,q?Number(q.trim().slice(2)):1];}));
  return (accepted.get('br')||0)>0?'br':(accepted.get('gzip')||0)>0?'gzip':'';
}
createServer(async(req,res)=>{
  try{
    if(!['GET','HEAD'].includes(req.method)){res.writeHead(405);res.end();return;}
    const url=new URL(req.url,'http://localhost');
    let file=resolve(root,'.'+decodeURIComponent(url.pathname));
    if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
    if((await stat(file)).isDirectory())file=resolve(file,'index.html');
    const info=await stat(file),ext=extname(file);
    let bytes=await readFile(file);
    const enc=bytes.length>=256&&['.html','.css','.js','.json','.svg','.ics'].includes(ext)?encoding(req.headers['accept-encoding']):'';
    if(enc){
      const key=file+'|'+enc, cached=compressed.get(key);
      if(cached?.mtime===info.mtimeMs&&cached?.size===info.size)bytes=cached.bytes;
      else{
        bytes=enc==='br'?brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:5}}):gzipSync(bytes);
        compressed.set(key,{mtime:info.mtimeMs,size:info.size,bytes});
      }
    }
    const immutable=/^\/runtime\/(?:\d{4}|lists|offline)\.[a-f0-9]{16}\.(?:json|js)$/.test(url.pathname);
    const headers={'Content-Type':types[ext]||'application/octet-stream','Content-Length':bytes.length,'Cache-Control':immutable?'public, max-age=31536000, immutable':'no-cache','Vary':'Accept-Encoding','X-Content-Type-Options':'nosniff'};
    if(enc)headers['Content-Encoding']=enc;
    res.writeHead(200,headers);res.end(req.method==='HEAD'?undefined:bytes);
  }catch{res.writeHead(404);res.end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Local preview: http://127.0.0.1:'+port+'/'));
