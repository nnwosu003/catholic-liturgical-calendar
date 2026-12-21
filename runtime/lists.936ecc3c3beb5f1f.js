// Non-critical routes: imported only when a user opens a list.
// No scrolling animation or external dependencies.
export async function buildList(view,date,store,release,ui){
  const {el,shortDate,format,rankLabel,flags,addDays,dayOfWeek,daysBetween,decodeDay}=ui;
  const rowFor=(date,day,showUntil,referenceDate)=>{
    const row=el('li','day-row'+(date===referenceDate?' current':''));
    const left=el('div','day-date',showUntil?shortDate(date):format(date,{weekday:'short'}));
    left.append(el('span','days-until',showUntil?daysBetween(referenceDate,date)+'d':shortDate(date)));
    const right=el('div');
    if(day){
      right.append(el('p','day-name',day.celebration));
      const meta=el('p','day-meta');
      meta.append(el('span','',rankLabel(day)),el('span','',day.color));
      for(const [kind,label] of flags(day))meta.append(el('span','mini-'+kind,label));
      right.append(meta);
    }else right.append(el('p','day-name','Data unavailable'));
    row.append(left,right);return row;
  };
  const notable=d=>d.rank==='Solemnity'||d.rank==='Feast'||d.isHolyDayOfObligation||d.fastAndAbstinence||d.abstinenceOnly;
  const rows=[];let message='';
  if(view==='week'){
    const first=addDays(date,-dayOfWeek(date));
    const dates=Array.from({length:7},(_,i)=>addDays(first,i));
    // Concurrent requests only if this week actually spans two calendar years.
    rows.push(...await Promise.all(dates.map(async d=>({date:d,day:await store.getDay(d)}))));
    if(rows.some(r=>!r.day))message='Some dates are outside the installed calendar.';
  }else{
    let cursor=addDays(date,1);
    const end=release.years.at(-1)+'-12-31';
    while(cursor<=end&&rows.length<7){
      const year=+cursor.slice(0,4),data=await store.loadYear(year);
      if(!data)break;
      const yearEnd=year+'-12-31';
      for(;cursor<=yearEnd&&rows.length<7;cursor=addDays(cursor,1)){
        const day=decodeDay(data,cursor);
        if(notable(day))rows.push({date:cursor,day});
      }
    }
    if(rows.length<7)message=rows.length?'End of installed calendar.':'No more notable days in the installed calendar. Rebuild to extend it.';
  }
  const fragment=document.createDocumentFragment();
  if(rows.length){
    const list=el('ul','list');
    for(const {date:d,day} of rows)list.append(rowFor(d,day,view==='upcoming',date));
    fragment.append(list);
  }
  if(message)fragment.append(el('p','message',message));
  return fragment;
}
