// Compact calendar storage. Dates are implicit contiguous civil days.
import {daysBetween} from './dates.js';
export const PACK_RANKS=['Solemnity','Feast','Memorial','Optional Memorial','Weekday'];
export const PACK_SEASONS=['Advent','Christmas','Ordinary Time','Lent','Paschal Triduum','Easter'];
export const PACK_COLORS=['White','Red','Green','Violet','Rose','Black'];
export function validatePacked(data,year){
  const count=daysBetween(year+'-01-01',(year+1)+'-01-01');
  if(data?.v!==1||data.y!==year||!Array.isArray(data.t)||!Array.isArray(data.d)||data.d.length!==count)
    throw new Error('Invalid packed calendar '+year);
  return data;
}
export function decodeDay(data,date){
  const offset=daysBetween(data.y+'-01-01',date);
  if(offset<0||offset>=data.d.length)return null;
  const row=data.d[offset];
  if(!Array.isArray(row)||row.length<5||row.length>6)throw new Error('Invalid calendar entry '+date);
  const [title,rank,season,color,flags,note='']=row;
  const celebration=data.t[title];
  if(!Number.isInteger(title)||title<0||typeof celebration!=='string'||!celebration||
     !Number.isInteger(rank)||!PACK_RANKS[rank]||!Number.isInteger(season)||!PACK_SEASONS[season]||
     !Number.isInteger(color)||!PACK_COLORS[color]||!Number.isInteger(flags)||flags<0||flags>7||
     (flags&6)===6||typeof note!=='string')throw new Error('Invalid calendar entry '+date);
  return {date,celebration,rank:PACK_RANKS[rank],season:PACK_SEASONS[season],color:PACK_COLORS[color],
    isHolyDayOfObligation:!!(flags&1),fastAndAbstinence:!!(flags&2),abstinenceOnly:!!(flags&4),note};
}
export function createCalendarStore(release,{fetcher=fetch,shouldSeed=()=>false,onResponse=()=>{}}={}){
  const pending=new Map();
  async function loadYear(year){
    const path=release.data[year];
    if(!path)return null;
    if(!pending.has(year)){
      const load=(async()=>{
        const response=await fetcher(path);
        if(!response.ok)throw new Error('HTTP '+response.status+' for '+path);
        // Clone only before taking the JSON body. Cache the already downloaded
        // bytes after first render rather than competing for another download.
        const backup=shouldSeed()?response.clone():null;
        const data=validatePacked(await response.json(),year);
        if(backup)onResponse(path,backup);
        return data;
      })();
      pending.set(year,load);
      load.catch(()=>{if(pending.get(year)===load)pending.delete(year);});
    }
    return pending.get(year);
  }
  return {loadYear,async getDay(date){const data=await loadYear(+date.slice(0,4));return data?decodeDay(data,date):null;},reset(){pending.clear();}};
}
