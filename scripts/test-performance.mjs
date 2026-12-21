// Optional real-Chromium benchmark. No test tooling is shipped to the glasses.
// Install playwright only as a development tool: npm install --no-save --package-lock=false playwright
import {createRequire} from 'node:module';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const port=Number(process.env.BENCH_PORT||4178),url='http://127.0.0.1:'+port+'/';
const server=spawn(process.execPath,['scripts/serve.mjs'],{env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
let browser;
try{
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Preview server timeout')),5000);
    server.stdout.on('data',bytes=>{if(String(bytes).includes('Local preview:')){clearTimeout(timer);resolve();}});
    server.once('error',reject);server.once('exit',code=>reject(new Error('Preview server exited '+code)));
  });
  const options={headless:true};
  if(process.env.CHROME_PATH)browser=await chromium.launch({...options,executablePath:process.env.CHROME_PATH});
  else{
    try{browser=await chromium.launch({...options,channel:'chrome'});}
    catch{browser=await chromium.launch(options);}
  }
  const context=await browser.newContext({viewport:{width:600,height:600},deviceScaleFactor:1});
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.clearBrowserCache');
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:62500,uploadThroughput:62500,connectionType:'cellular3g'});
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  const {years}=JSON.parse(await readFile('data/index.json','utf8'));
  await page.addInitScript(({year})=>{
    const OriginalDate=Date, fixed=new OriginalDate(year,1,10,12).getTime();
    window.Date=class extends OriginalDate{constructor(...args){super(...(args.length?args:[fixed]));}static now(){return fixed;}};
    window.__bench={longTasks:[],inputPaint:[]};
    try{new PerformanceObserver(list=>window.__bench.longTasks.push(...list.getEntries().map(e=>({start:e.startTime,duration:e.duration})))).observe({type:'longtask',buffered:true});}catch{}
    // Test instrumentation only: schedule a single next-paint approximation
    // per key, never a continuous frame loop.
    addEventListener('keydown',event=>{
      if(!event.key.startsWith('Arrow')&&event.key!=='Enter')return;
      const start=performance.now();
      requestAnimationFrame(()=>window.__bench.inputPaint.push({key:event.key,ms:performance.now()-start}));
    },{capture:true});
  },{year:years[1]});
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('.celebration').waitFor({timeout:30000});
  const cold=await page.evaluate(()=>{
    const mark=performance.getEntriesByName('calendar-content-ready')[0].startTime;
    const nav=performance.getEntriesByType('navigation')[0];
    const res=performance.getEntriesByType('resource').filter(r=>r.responseEnd<=mark&&r.name.startsWith(location.origin));
    return {firstContentfulPaintMs:performance.getEntriesByName('first-contentful-paint')[0]?.startTime??null,
      todayReadyMs:mark,criticalRequests:1+res.length,criticalTransferBytes:nav.transferSize+res.reduce((n,r)=>n+r.transferSize,0),
      criticalResources:res.map(r=>r.name)};
  });
  console.log('COLD 600×600 @ 500 Kbps / 150 ms, approximate 4× CPU slowdown:',JSON.stringify(cold,null,2));
  assert.equal(cold.criticalRequests,2,'Expected HTML plus current packed year');
  await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelectorAll('.day-row').length===7);
  await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
  await page.waitForFunction(()=>document.querySelector('#view-title').textContent==='This week'&&document.querySelectorAll('.day-row').length===7);
  for(let i=0;i<20;i++){await page.keyboard.press(i%2?'ArrowUp':'ArrowDown');await page.waitForTimeout(34);}
  const stats=await page.evaluate(()=>window.__bench);
  console.log('D-PAD / MAIN THREAD (desktop approximation):',JSON.stringify({
    longTaskCount:stats.longTasks.length,longestTaskMs:Math.max(0,...stats.longTasks.map(t=>t.duration)),
    inputToNextFrameSamples:stats.inputPaint.length,worstInputToNextFrameMs:Math.max(0,...stats.inputPaint.map(x=>x.ms))
  },null,2));
  await page.waitForFunction(()=>document.querySelector('#offline-status').textContent==='Offline ready',{},{timeout:120000});
  await context.setOffline(true);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.querySelectorAll('.day-row').length===7);
  const warm=await page.evaluate(()=>performance.getEntriesByName('calendar-content-ready')[0].startTime);
  await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');await page.keyboard.press('Enter');
  await page.locator('.celebration').waitFor();
  console.log('PASS  Real Chromium repeat launch and route navigation, fully offline. Warm view ready:',Math.round(warm),'ms');
  console.log('Physical glasses frame cadence is NOT measured by this desktop benchmark.');
  await context.close();
}catch(error){
  console.error('Browser benchmark could not finish:',error.message);
  console.error('Install Google Chrome or run npx playwright install chromium, then retry.');
  process.exitCode=1;
}finally{
  if(browser)await browser.close();
  server.kill();
}
