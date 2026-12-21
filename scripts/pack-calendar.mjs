import {PACK_RANKS,PACK_SEASONS,PACK_COLORS} from '../runtime-data.js';
export function packYear(year,days){
  const titles=[], titleIds=new Map();
  return {v:1,y:year,t:titles,d:days.map(day=>{
    if(!titleIds.has(day.celebration)){titleIds.set(day.celebration,titles.length);titles.push(day.celebration);}
    const rank=PACK_RANKS.indexOf(day.rank), season=PACK_SEASONS.indexOf(day.season), color=PACK_COLORS.indexOf(day.color);
    if(rank<0||season<0||color<0)throw new Error('Invalid day at build time: '+day.date);
    const flags=(day.isHolyDayOfObligation?1:0)|(day.fastAndAbstinence?2:0)|(day.abstinenceOnly?4:0);
    const row=[titleIds.get(day.celebration),rank,season,color,flags];
    if(day.note)row.push(day.note);
    return row;
  })};
}
