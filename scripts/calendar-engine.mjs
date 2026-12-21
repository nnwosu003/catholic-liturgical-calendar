import {config as defaults} from '../config.js';
import {fixedCalendar} from './fixed-calendar.mjs';
import {civil, addDays, dayOfWeek, daysBetween, sundayOnOrAfter, sundayOnOrBefore} from '../dates.js';

export const ranks = ['Solemnity','Feast','Memorial','Optional Memorial','Weekday'];
export const colors = ['White','Red','Green','Violet','Rose','Black'];
export const seasons = ['Advent','Christmas','Ordinary Time','Lent','Paschal Triduum','Easter'];

// Anonymous Gregorian computus (Meeus/Jones/Butcher).
export function easterDate(y) {
  const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4;
  const f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3);
  const h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4;
  const l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
  const n=h+l-7*m+114;
  return civil(y,Math.floor(n/31),n%31+1);
}
const fixed = (y,md) => `${y}-${md}`;
const nth = n => `${n}${n%100>=11&&n%100<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th')}`;
const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const rankPriority = {'Solemnity':20,'Feast':40,'Memorial':60,'Optional Memorial':80,'Weekday':90};
// Lesser priority number = higher precedence; cf. Universal Norms, Table of Liturgical Days.
const lordFeasts = new Set(['02-02','08-06','09-14','11-09']);
const notes = (...parts) => {
  const t=parts.filter(Boolean).join(' · ');
  return Array.from(t).length<=80?t:Array.from(t).slice(0,79).join('')+'…';
};

export function buildYear(y, overrides = {}) {
  if (!Number.isInteger(y)||y<1583||y>9998) throw new Error('Year must be 1583–9998');
  const cfg = {...defaults,...overrides};
  const e = easterDate(y), offset = n => addDays(e,n);
  const ash=offset(-46), palm=offset(-7), thursday=offset(-3), goodFriday=offset(-2);
  const pentecost=offset(49), advent=sundayOnOrAfter(fixed(y,'11-27'));
  const christKing=addDays(advent,-7);
  const epiphany=cfg.epiphanyOnSunday?sundayOnOrAfter(fixed(y,'01-02')):fixed(y,'01-06');
  const baptism=cfg.epiphanyOnSunday && Number(epiphany.slice(-2))>=7
    ? addDays(epiphany,1) : sundayOnOrAfter(addDays(epiphany,1));
  const holyFamilySun=sundayOnOrAfter(fixed(y,'12-26'));
  const holyFamily=holyFamilySun.slice(0,4)===String(y)?holyFamilySun:fixed(y,'12-30');
  const ascension=offset(cfg.ascensionOnSunday?42:39);
  const corpus=offset(cfg.corpusChristiOnSunday?63:60);
  const sacredHeart=offset(68), immaculateHeart=offset(69);
  const map=new Map();
  function add(date,name,rank,color,priority=rankPriority[rank],note='',id='') {
    const entries=map.get(date)||[];
    entries.push({name,rank,color,priority,note,id});
    map.set(date,entries);
  }
  const sunday = date => dayOfWeek(date)===0;
  function seasonOf(date) {
    if(date>=fixed(y,'12-25') || date<=baptism) return 'Christmas';
    if(date>=advent) return 'Advent';
    if(date>=thursday && date<e) return 'Paschal Triduum';
    if(date>=e && date<=pentecost) return 'Easter';
    if(date>=ash && date<thursday) return 'Lent';
    return 'Ordinary Time';
  }
  function ordinaryWeek(date) {
    if(date<ash) return 1+Math.floor(daysBetween(sundayOnOrBefore(baptism),date)/7);
    // Weeks restart at the proper point; Christ the King's week is always week 34.
    return 34-Math.floor(daysBetween(sundayOnOrBefore(date),christKing)/7);
  }
  function seasonal(date) {
    const season=seasonOf(date), dow=dayOfWeek(date), wd=weekdays[dow];
    if(season==='Ordinary Time'){
      const week=ordinaryWeek(date);
      return {name:sunday(date)?`${nth(week)} Sunday in Ordinary Time`:`${wd} of Week ${week}`,rank:'Weekday',color:'Green',priority:sunday(date)?35:90,note:''};
    }
    if(season==='Advent') {
      const week=1+Math.floor(daysBetween(advent,date)/7);
      return {name:sunday(date)?`${nth(week)} Sunday of Advent`:`${wd} of Advent`,rank:'Weekday',
        color:sunday(date)&&week===3&&cfg.useRoseOnRejoicingSundays?'Rose':'Violet',
        priority:sunday(date)?10:date.slice(5)>='12-17'?50:90,
        note:sunday(date)&&week===3?'Gaudete Sunday; violet also permitted.':''};
    }
    if(season==='Lent') {
      const week=Math.floor((daysBetween(ash,date)+3)/7);
      return {name:date>=palm?`${wd} of Holy Week`:sunday(date)?`${nth(week)} Sunday of Lent`:`${wd} of Lent`,
        rank:'Weekday',color:sunday(date)&&week===4&&cfg.useRoseOnRejoicingSundays?'Rose':'Violet',
        priority:sunday(date)||date>=palm?10:50,
        note:sunday(date)&&week===4?'Laetare Sunday; violet also permitted.':''};
    }
    if(season==='Paschal Triduum') return {name:wd,rank:'Weekday',color:'White',priority:5,note:''};
    if(season==='Easter') {
      const week=1+Math.floor(daysBetween(e,date)/7);
      // The days of the Easter octave are celebrated as solemnities of the Lord.
      if(daysBetween(e,date)<7) return {name:`${wd} within the Octave of Easter`,rank:'Solemnity',color:'White',priority:10,note:'Easter octave; celebrated as a solemnity.'};
      return {name:sunday(date)?`${nth(week)} Sunday of Easter`:`${wd} of Easter`,rank:'Weekday',color:'White',priority:sunday(date)?10:90,note:''};
    }
    // Christmas Time, including the octave and any Sunday before Epiphany.
    const octave=date>=fixed(y,'12-25')||date===fixed(y,'01-01');
    return {name:octave?`${wd} within the Octave of Christmas`:sunday(date)?'Sunday of Christmas':`${wd} of Christmas`,
      rank:'Weekday',color:'White',priority:octave?50:sunday(date)?35:90,note:''};
  }

  // Transfer fixed solemnities when impeded by a higher-ranking Sunday or holy week.
  for(const entry of fixedCalendar){
    const md=entry.monthDay;
    let date=fixed(y,md), transfer='';
    if(md==='03-19'){
      if(date>=palm&&date<=addDays(e,7)) date=addDays(palm,-1);
      else if(sunday(date)) date=addDays(date,1);
    }
    if(md==='03-25'){
      if(date>=palm&&date<=addDays(e,7)) date=offset(8);
      else if(sunday(date)) date=addDays(date,1);
    }
    if(md==='12-08'&&sunday(date)) date=addDays(date,1);
    // Sacred Heart has priority on its proper day; anticipated Nativity when they coincide.
    if(md==='06-24'&&date===sacredHeart) date=addDays(date,-1);
    if(date!==fixed(y,md)) transfer=`Transferred from ${md.slice(0,2)}/${md.slice(3)}.`;
    const p=entry.rank==='Feast'&&lordFeasts.has(md)?30:rankPriority[entry.rank];
    add(date,entry.name,entry.rank,entry.color,p,transfer,md);
  }

  // Temporal cycle. IDs are stable for tests; ordinary obligation is calculated below.
  add(epiphany,'The Epiphany of the Lord','Solemnity','White',8,'','epiphany');
  add(baptism,'The Baptism of the Lord','Feast','White',30,'','baptism');
  add(holyFamily,'The Holy Family of Jesus, Mary and Joseph','Feast','White',30,'','holy-family');
  add(ash,'Ash Wednesday','Weekday','Violet',1,'Day of penance.','ash');
  add(palm,'Palm Sunday of the Passion of the Lord','Weekday','Red',1,'Holy Week begins.','palm');
  add(thursday,'Holy Thursday — Mass of the Lord’s Supper','Weekday','White',1,'Triduum begins with the evening Mass.','holy-thursday');
  add(goodFriday,'Good Friday — Passion of the Lord','Weekday','Red',1,'No Mass is celebrated today.','good-friday');
  add(offset(-1),'Holy Saturday','Weekday','White',1,'White at the Easter Vigil; no daytime Mass.','holy-saturday');
  add(e,'Easter Sunday — Resurrection of the Lord','Solemnity','White',0,'Easter begins at the Vigil.','easter');
  add(offset(7),'Second Sunday of Easter — Divine Mercy','Solemnity','White',8,'Easter octave closes.','divine-mercy');
  add(ascension,'The Ascension of the Lord','Solemnity','White',8,'','ascension');
  add(pentecost,'Pentecost Sunday','Solemnity','Red',8,'','pentecost');
  add(offset(50),'The Blessed Virgin Mary, Mother of the Church','Memorial','White',59,'','mother-of-church');
  add(offset(56),'The Most Holy Trinity','Solemnity','White',8,'','trinity');
  add(corpus,'Corpus Christi — Body and Blood of Christ','Solemnity','White',8,'','corpus');
  add(sacredHeart,'The Most Sacred Heart of Jesus','Solemnity','White',8,'','sacred-heart');
  const heartConflict=(map.get(immaculateHeart)||[]).some(x=>x.rank==='Memorial');
  add(immaculateHeart,'The Immaculate Heart of Mary',heartConflict?'Optional Memorial':'Memorial','White',
    heartConflict?79:60,heartConflict?'Both memorials become optional.':'','immaculate-heart');
  if(heartConflict) for(const candidate of map.get(immaculateHeart)){
    if(candidate.rank==='Memorial'){candidate.rank='Optional Memorial';candidate.priority=80;}
  }
  add(christKing,'Our Lord Jesus Christ, King of the Universe','Solemnity','White',8,'','christ-king');
  add(fixed(y,'11-02'),'All Souls — Commemoration of the Faithful Departed','Weekday','Violet',20,'White or black also permitted.','all-souls');

  // US particular observances; civic celebrations do not override a Sunday or higher day.
  const prayerDay=sunday(fixed(y,'01-22'))?fixed(y,'01-23'):fixed(y,'01-22');
  add(prayerDay,'Day of Prayer for the Legal Protection of Unborn Children','Weekday','Violet',70,'US day of prayer; white also permitted.','prayer-day');
  const thanksgiving=addDays(fixed(y,'11-01'),(4-dayOfWeek(fixed(y,'11-01'))+7)%7+21);
  const civic=new Map([[fixed(y,'07-04'),'US Independence Day'],[thanksgiving,'US Thanksgiving Day']]);

  // Sundays are obligatory without exception from these national rules.
  // Fixed holy days use their original date except the independently configurable transfer.
  function obligation(date, chosen) {
    if(sunday(date)) return true;
    if(chosen.id==='ascension') return cfg.ascensionObligatory;
    if(!cfg.holyDays.includes(chosen.id)) return false;
    const original=fixed(y,chosen.id);
    if(date!==original){
      return chosen.id==='12-08' && cfg.immaculateConceptionTransferObligation;
    }
    if(cfg.abrogatedSaturdayMonday.includes(chosen.id)&&[1,6].includes(dayOfWeek(date))) return false;
    return true;
  }
  const out=[];
  for(let date=fixed(y,'01-01');date<fixed(y+1,'01-01');date=addDays(date,1)){
    const base=seasonal(date), possible=(map.get(date)||[]).slice();
    if(!cfg.showOptionalMemorials) possible.splice(0,possible.length,...possible.filter(x=>x.rank!=='Optional Memorial'));
    const candidates=[base,...possible].sort((a,b)=>a.priority-b.priority);
    const chosen=candidates[0];
    const season=seasonOf(date);
    // Christmas itself outranks the octave weekday; Advent/Lent Sundays and Easter octave outrank fixed solemnities.
    const isHolyDayOfObligation=Boolean(obligation(date,chosen));
    const fastAndAbstinence=Boolean((cfg.fastAshWednesday&&date===ash)||(cfg.fastGoodFriday&&date===goodFriday));
    const exemptFriday=dayOfWeek(date)===5&&season==='Lent'&&chosen.rank==='Solemnity'&&cfg.solemnityExemptsFriday;
    const abstinenceOnly=Boolean(!fastAndAbstinence&&cfg.abstainLentenFridays&&season==='Lent'&&dayOfWeek(date)===5&&!exemptFriday);
    let note=chosen.note;
    if(exemptFriday) note=notes(note,'Solemnity: Friday abstinence not required.');
    if(!isHolyDayOfObligation&&chosen.id&&cfg.holyDays.includes(chosen.id)){
      note=notes(note,date!==fixed(y,chosen.id)?'Transferred: no Mass obligation.':'Mass obligation abrogated.');
    }
    if(civic.has(date)) note=notes(note,civic.get(date));
    // Optional celebrations at the same or lower rank may be selected in permitted cases.
    const alternatives=candidates.filter(x=>x!==chosen&&(
      x.rank==='Optional Memorial'||x.rank==='Memorial'&&base.priority===50
    )&&chosen.priority>=50&&date!==ash&&!(date>=palm&&date<=offset(7)));
    if(alternatives.length) note=notes(note,(base.priority===50?'Optional commemoration: ':'Also optional: ')+alternatives.map(x=>x.name).join(', '));
    if(chosen===base&&base.priority===90&&season==='Ordinary Time'&&dayOfWeek(date)===6)
      note=notes(note,'Optional memorial of the Blessed Virgin Mary.');
    const entry={date,celebration:chosen.name,rank:chosen.rank,season,color:chosen.color,isHolyDayOfObligation,
      fastAndAbstinence,abstinenceOnly,note};
    if(!colors.includes(entry.color)||!ranks.includes(entry.rank)||!seasons.includes(season)) throw new Error(`Invalid entry: ${date}`);
    out.push(entry);
  }
  return out;
}
