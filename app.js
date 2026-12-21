import {localToday,addDays,dayOfWeek,daysBetween,formatCivil} from './dates.js';
import {createCalendarStore,decodeDay} from './runtime-data.js';
import {createRepeatGate} from './input.js';

const screens=['today','upcoming','week'];
const names={today:'Today',upcoming:'Upcoming',week:'This week'};
const colors={White:'#ffffff',Red:'#ff666f',Green:'#58df92',Violet:'#bc9bff',Rose:'#ff9dc4',Black:'#000000'};
const preferenceKey='catholic-liturgical-calendar:screen:v1';
const content=document.getElementById('content');
const title=document.getElementById('view-title');
const subtitle=document.getElementById('subtitle');
const status=document.getElementById('offline-status');
const hint=document.getElementById('hint');
const buttons=[...document.querySelectorAll('[data-screen]')];
const release=JSON.parse(document.getElementById('calendar-release').textContent);
const seeds=new Map();
const repeatGate=createRepeatGate();
const store=createCalendarStore(release,{
  shouldSeed:()=> !offlineStarted&&'serviceWorker' in navigator&&!navigator.serviceWorker.controller,
  onResponse(path,response){if(!seeds.has(path))seeds.set(path,response);}
});
let screen='today', today=localToday(), revision=0;
let historyDepth=0;
let offlineStarted=false;

function el(tag,className,text) {
  const node=document.createElement(tag);
  if(className) node.className=className;
  if(text!==undefined) node.textContent=text;
  return node;
}
function readScreen(){
  try { const stored=localStorage.getItem(preferenceKey); return screens.includes(stored)?stored:'today'; } catch { return 'today'; }
}
function writeScreen(value){try{localStorage.setItem(preferenceKey,value);}catch{/* storage optional */}}
function format(date,options){return formatCivil(date,options);}
const shortDate=date=>format(date,{month:'short',day:'numeric'});
const longDate=date=>format(date,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
function rankLabel(day){
  if(day.rank!=='Weekday') return day.rank;
  if(dayOfWeek(day.date)===0) return 'Sunday observance';
  if(day.season==='Paschal Triduum') return 'Triduum observance';
  if(day.celebration==='Ash Wednesday'||day.celebration.startsWith('All Souls')) return 'Special observance';
  return 'Weekday';
}
function flags(day){
  const result=[];
  if(day.isHolyDayOfObligation) result.push(['duty','Mass obligation']);
  if(day.fastAndAbstinence) result.push(['penance','Fast and abstain from meat']);
  else if(day.abstinenceOnly) result.push(['penance','Abstain from meat']);
  return result;
}
function showMessage(text,withRetry=false){
  content.replaceChildren(el('p','message',text));
  if(withRetry){
    const retry=el('button','retry','Retry');
    retry.type='button';
    retry.addEventListener('click',()=>{store.reset();render();});
    content.append(retry);
  }
}
function renderToday(day){
  const card=el('article','today-card');
  card.append(el('p','today-date',longDate(day.date)),el('h2','celebration',day.celebration),el('p','rank',rankLabel(day)));
  const details=el('div','details'), season=el('div'), color=el('div'), value=el('p','detail-value');
  season.append(el('span','detail-label','Season'),el('p','detail-value',day.season));
  color.append(el('span','detail-label','Liturgical color'));
  const dot=el('span','swatch'); dot.style.backgroundColor=colors[day.color]; dot.setAttribute('aria-hidden','true');
  value.append(dot,document.createTextNode(day.color)); color.append(value); details.append(season,color); card.append(details);
  const labels=flags(day);
  if(labels.length){
    const box=el('div','badges');
    for(const [kind,label] of labels) box.append(el('p',`badge ${kind}`,label));
    card.append(box);
  }
  if(day.note) card.append(el('p','note',day.note));
  content.replaceChildren(card);
}
// Load the list module only on the first visit to an actual list view.
let listsPromise;
function listModule(){
  if(!listsPromise)listsPromise=import(release.lists).catch(error=>{listsPromise=null;throw error;});
  return listsPromise;
}
async function render(){
  const request=++revision, view=screen, date=today;
  title.textContent=names[view];
  subtitle.textContent=view==='today'?'Liturgical calendar · US':view==='upcoming'?'Next 7 notable days':'Sunday – Saturday';
  buttons.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.screen===view)));
  content.setAttribute('aria-busy','true');
  showMessage('Loading calendar…');
  try{
    if(!release.years.includes(+date.slice(0,4))){
      showMessage('Calendar data covers '+release.years[0]+'–'+release.years.at(-1)+'. Rebuild and redeploy.',true);
      return;
    }
    if(view==='today'){
      const day=await store.getDay(date);
      if(request!==revision)return;
      if(day)renderToday(day);else showMessage('Calendar date unavailable. Connect to the internet and retry.',true);
    }else{
      const {buildList}=await listModule();
      if(request!==revision)return;
      const fragment=await buildList(view,date,store,release,{el,shortDate,format,rankLabel,flags,addDays,dayOfWeek,daysBetween,decodeDay});
      if(request===revision)content.replaceChildren(fragment);
    }
  }catch(error){
    console.error('Calendar load failed:',error);
    if(request===revision)showMessage('Calendar unavailable. Reconnect and retry. Do not assume there is no obligation.',true);
  }finally{
    if(request===revision){
      // All writes are committed together; no forced layout read in render.
      content.setAttribute('aria-busy','false');content.scrollTop=0;
      performance.mark?.('calendar-content-ready');
      deferOffline();
    }
  }
}
function select(value,record=true){
  if(!screens.includes(value))return;
  const changed=value!==screen;
  screen=value;
  writeScreen(screen);
  if(changed&&record){
    // Meta limits history to five entries; avoid unbounded tab-stack growth.
    if(historyDepth<4){
      try{history.pushState({screen,depth:historyDepth+1},'');historyDepth++;}catch{/* history optional */}
    }else{
      try{history.replaceState({screen,depth:historyDepth},'');}catch{/* history optional */}
    }
  }
  if(changed){repeatGate.reset();render();}
}
screen=readScreen();
try { history.replaceState({screen,depth:0},''); } catch {/* history optional */}
buttons.forEach(button=>button.addEventListener('click',()=>select(button.dataset.screen)));
window.addEventListener('popstate',event=>{
  historyDepth=Number.isInteger(event.state?.depth)?event.state.depth:0;
  const destination=screens.includes(event.state?.screen)?event.state.screen:'today';
  select(destination,false);
  buttons.find(b=>b.dataset.screen===screen)?.focus({preventScroll:true});
});
document.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const active=document.activeElement;
  const navIndex=buttons.indexOf(active);
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
    // Three controls in a horizontal row; explicit focus moves also support the simulator.
    if(active?.classList.contains('retry'))return;
    event.preventDefault();
    if(!repeatGate.allow(event.repeat))return;
    const current=navIndex>=0?navIndex:screens.indexOf(screen);
    const next=Math.max(0,Math.min(buttons.length-1,current+(event.key==='ArrowRight'?1:-1)));
    if(buttons[next]!==active)buttons[next].focus({preventScroll:true});
  }else if(event.key==='ArrowUp'||event.key==='ArrowDown'){
    if(active?.classList.contains('retry')||content.querySelector('.retry')&&navIndex>=0){
      event.preventDefault();
      if(!repeatGate.allow(event.repeat))return;
      (event.key==='ArrowUp'?content.querySelector('.retry'):buttons.find(b=>b.dataset.screen===screen))?.focus({preventScroll:true});
      return;
    }
    event.preventDefault();
    if(!repeatGate.allow(event.repeat))return;
    // Read both geometry values once, then perform one instant scroll write.
    const height=content.clientHeight, fullHeight=content.scrollHeight;
    if(fullHeight>height)content.scrollBy({top:(event.key==='ArrowDown'?1:-1)*Math.max(70,height*0.68),behavior:'instant'});
  }else if(event.key==='Enter'&&active instanceof HTMLButtonElement){
    // The simulator dispatches key events without native activation; suppress native action.
    event.preventDefault();
    if(!event.repeat)active.click();
  }else if(event.key==='Escape'&&historyDepth>0){
    event.preventDefault();history.back();
  }
});
buttons.find(b=>b.dataset.screen===screen)?.focus({preventScroll:true});

function refreshDate(){
  const current=localToday();
  if(current!==today){today=current;render();}
}
let timer;
function scheduleDateCheck(){
  clearTimeout(timer);
  if(document.visibilityState!=='visible')return;
  timer=setTimeout(()=>{refreshDate();scheduleDateCheck();},30000);
}
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible')refreshDate();
  scheduleDateCheck();
});
window.addEventListener('focus',refreshDate);
window.addEventListener('pageshow',refreshDate);
scheduleDateCheck();

function deferOffline(){
  if(offlineStarted)return;
  offlineStarted=true;
  // Give the initial meaningful DOM a paint opportunity before optional networking.
  const run=()=>{
    const start=()=>import(release.offline).then(module=>module.setupOffline(release,seeds,status)).catch(error=>{
      seeds.clear();status.textContent='Offline unavailable';console.warn('Offline setup failed:',error);
    });
    if(typeof requestIdleCallback==='function')requestIdleCallback(start,{timeout:2000});else setTimeout(start,0);
  };
  setTimeout(run,100);
}
hint.textContent='← → Choose view · Enter · ↑ ↓ Scroll';
render();
