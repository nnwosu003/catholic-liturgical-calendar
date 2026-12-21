// Idle-only service-worker registration and cache warming.
export async function setupOffline(release,seeds,status){
let offlineJob=null;
function offlineStatus(text){if(status.textContent!==text)status.textContent=text;}
function sendWorker(worker,type,timeout=90000){
  if(!worker)return Promise.resolve({ready:false});
  return new Promise(resolve=>{
    const channel=new MessageChannel();
    const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
    const timer=setTimeout(()=>finish({ready:false}),timeout);
    channel.port1.onmessage=event=>finish(event.data||{ready:false});
    try{worker.postMessage(type,[channel.port2]);}catch{finish({ready:false});}
  });
}
async function seedDownloads(){
  if(!seeds.size)return;
  if(!('caches' in window)){seeds.clear();return;}
  try{
    const scope=new URL('./',document.baseURI).href;
    const cache=await window.caches.open('catholic-calendar:'+scope+':'+release.version);
    for(const [path,response] of seeds)await cache.put(new URL(path,scope).href,response);
  }catch(error){console.warn('Cannot seed offline cache:',error);}
  finally{seeds.clear();}
}
async function prepareOffline(){
  if(offlineJob)return offlineJob;
  offlineJob=(async()=>{
    const registration=await navigator.serviceWorker.getRegistration();
    const worker=navigator.serviceWorker.controller;
    if(registration?.waiting){offlineStatus('Update ready · reopen');return;}
    if(!worker){offlineStatus('Preparing offline');return;}
    const state=await sendWorker(worker,'CACHE_STATUS',5000);
    if(state.version&&state.version!==release.version){offlineStatus('Update ready · reopen');return;}
    if(state.ready){offlineStatus('Offline ready');return;}
    offlineStatus('Preparing offline');
    const result=await sendWorker(worker,'PREPARE_OFFLINE');
    offlineStatus(result.ready?'Offline ready':'Offline incomplete · reconnect');
  })().catch(()=>offlineStatus('Offline unavailable')).finally(()=>{offlineJob=null;});
  return offlineJob;
}
async function start(){
  if(!('serviceWorker' in navigator)||!window.isSecureContext){
    seeds.clear();offlineStatus('Offline unavailable');return;
  }
  offlineStatus('Preparing offline');
  try{
    await seedDownloads();
    navigator.serviceWorker.addEventListener('controllerchange',()=>prepareOffline());
    window.addEventListener('online',()=>prepareOffline());
    const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    if(registration.waiting)offlineStatus('Update ready · reopen');
    else if(navigator.serviceWorker.controller)await prepareOffline();
    else navigator.serviceWorker.ready.then(()=>prepareOffline()).catch(()=>offlineStatus('Offline unavailable'));
    const watchInstall=()=>{
      const worker=registration.installing;
      const inspect=()=>{
        if(worker?.state==='installed'&&registration.waiting)offlineStatus('Update ready · reopen');
        if(worker?.state==='redundant'&&!navigator.serviceWorker.controller)offlineStatus('Offline unavailable');
      };
      worker?.addEventListener('statechange',inspect);inspect();
    };
    watchInstall();registration.addEventListener('updatefound',watchInstall);
    setTimeout(()=>{
      if(!navigator.serviceWorker.controller&&status.textContent==='Preparing offline')offlineStatus('Offline incomplete · reconnect');
    },20000);
  }catch(error){seeds.clear();console.warn('Offline setup failed:',error);offlineStatus('Offline unavailable');}
}
return start();
}
