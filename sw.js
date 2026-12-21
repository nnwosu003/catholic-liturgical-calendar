// Generated: do not edit.
const VERSION="191b954bda50292a";
const ASSETS=["./index.html","./runtime/lists.936ecc3c3beb5f1f.js","./runtime/offline.952c78c35f00d4f3.js","./runtime/2026.f66f939657ef173b.json","./runtime/2027.dc4ec903eed870f2.json","./runtime/2028.fdc411928c0a5c17.json","./runtime/2029.813d291273a3ee62.json","./runtime/2030.2691841c550122b6.json","./.well-known/meta-wearables-manifest.json","./icons/calendar.svg"];
// Content-addressed runtime, shell-first and serial offline warming.
const PREFIX='catholic-calendar:'+self.registration.scope+':';
const CACHE=PREFIX+VERSION;
const shellURL=new URL('index.html',self.registration.scope).href;
const urls=new Set(ASSETS.map(path=>new URL(path,self.registration.scope).href));
let warmJob=null;
self.addEventListener('install',event=>{
  // The shell is a single self-contained file. Do not block install on five years.
  // No skipWaiting: an open page stays with its old worker and release.
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(new Request(shellURL,{cache:'reload'}));
      if(!response.ok||!(await response.clone().text()).includes('data-release="'+VERSION+'"'))
        throw new Error('Shell release mismatch');
      await cache.put(shellURL,response);
    }catch(error){await caches.delete(CACHE);throw error;}
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys())if(key.startsWith(PREFIX)&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==self.location.origin)return;
  const navigation=request.mode==='navigate'&&
    (url.pathname===new URL('./',self.registration.scope).pathname||url.pathname===new URL('index.html',self.registration.scope).pathname);
  if(!navigation&&!urls.has(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE), key=navigation?shellURL:url.href;
    const cached=await cache.match(key);
    if(cached)return cached;
    const response=await fetch(request);
    if(response.ok){
      // Never persist a new deployment's HTML in an old release cache.
      if(!navigation||(await response.clone().text()).includes('data-release="'+VERSION+'"')){
        try{await cache.put(key,response.clone());}catch{/* quota failure still returns response */}
      }
    }
    return response;
  })());
});
async function checkCache(){
  const cache=await caches.open(CACHE);
  for(const url of urls)if(!await cache.match(url))return false;
  return true;
}
async function warmCache(){
  // One bounded job; one missing asset at a time. The page seeds the year
  // already fetched, and the native HTTP cache may also satisfy hash URLs.
  const cache=await caches.open(CACHE);
  for(const url of urls){
    if(await cache.match(url))continue;
    const response=await fetch(new Request(url,{cache:url===shellURL?'reload':'default'}));
    if(!response.ok)throw new Error('Cannot cache '+url);
    if(url===shellURL&&!(await response.clone().text()).includes('data-release="'+VERSION+'"'))
      throw new Error('Shell release mismatch');
    await cache.put(url,response);
  }
  return await checkCache();
}
self.addEventListener('message',event=>{
  if(!event.ports[0]||!['CACHE_STATUS','PREPARE_OFFLINE'].includes(event.data))return;
  event.waitUntil((async()=>{
    try{
      if(event.data==='PREPARE_OFFLINE'){
        if(!warmJob)warmJob=warmCache().finally(()=>{warmJob=null;});
        event.ports[0].postMessage({ready:await warmJob,version:VERSION});
      }else event.ports[0].postMessage({ready:await checkCache(),version:VERSION});
    }catch{event.ports[0].postMessage({ready:false,version:VERSION});}
  })());
});
