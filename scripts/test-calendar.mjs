import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {buildYear,easterDate,ranks,colors,seasons} from './calendar-engine.mjs';
import {addDays,dayOfWeek,daysBetween,localToday} from '../dates.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
const index=read('data/index.json');
const annual=new Map(index.years.map(y=>[y,read(`data/${y}.json`)]));
const engine2026=buildYear(2026), engine2027=buildYear(2027);
const at=(data,date)=>{const found=data.find(x=>x.date===date);assert.ok(found,`Missing ${date}`);return found;};
let checks=0;
function test(name,fn){fn();checks++;console.log(`PASS  ${name}`);}
function celebration(data,date,pattern){assert.match(at(data,date).celebration,pattern);}

// Expected 2026 dates: USCCB 2026 Calendar, principal celebrations.
// Expected 2027 dates: USCCB 2027 Calendar, principal celebrations, p. 5.
// https://www.usccb.org/resources/2026cal.pdf
// https://www.usccb.org/resources/2027cal.pdf
test('2026 Easter April 5 and Ash Wednesday February 18',()=>{
  assert.equal(easterDate(2026),'2026-04-05');
  celebration(engine2026,'2026-04-05',/Easter Sunday/);
  celebration(engine2026,'2026-02-18',/Ash Wednesday/);
});
test('2027 Easter March 28, Ash Wednesday February 10, Pentecost May 16',()=>{
  assert.equal(easterDate(2027),'2027-03-28');
  celebration(engine2027,'2027-03-28',/Easter Sunday/);
  celebration(engine2027,'2027-02-10',/Ash Wednesday/);
  celebration(engine2027,'2027-05-16',/Pentecost/);
});
test('First Sunday of Advent 2027 is November 28',()=>{
  const day=at(engine2027,'2027-11-28');
  assert.equal(day.season,'Advent');assert.match(day.celebration,/1st Sunday of Advent/);
});
test('All 5 civil years are consecutive and have exactly one entry per day',()=>{
  assert.equal(index.years.length,5);
  for(let i=0;i<index.years.length;i++)assert.equal(index.years[i],index.years[0]+i);
  for(const [y,data] of annual){
    const size=daysBetween(`${y}-01-01`,`${y+1}-01-01`);
    assert.equal(data.length,size);
    assert.equal(new Set(data.map(d=>d.date)).size,size);
    for(let i=0;i<size;i++){
      const d=data[i];
      assert.equal(d.date,addDays(`${y}-01-01`,i));
      assert.equal(typeof d.celebration,'string');assert.ok(d.celebration.trim());
      assert.ok(ranks.includes(d.rank));assert.ok(colors.includes(d.color));assert.ok(seasons.includes(d.season));
      assert.ok(Array.from(d.note).length<=80);assert.equal(typeof d.note,'string');
      for(const flag of ['isHolyDayOfObligation','fastAndAbstinence','abstinenceOnly'])assert.equal(typeof d[flag],'boolean');
      assert.ok(!(d.fastAndAbstinence&&d.abstinenceOnly));
    }
    assert.deepEqual(data,buildYear(y),`Stale generated JSON for ${y}`);
  }
});
test('Christmas and every Sunday are obligatory in every generated year',()=>{
  for(const [y,data] of annual){
    assert.equal(at(data,`${y}-12-25`).isHolyDayOfObligation,true);
    for(const d of data)if(dayOfWeek(d.date)===0)assert.ok(d.isHolyDayOfObligation,d.date);
  }
});
test('US Saturday/Monday abrogation: Jan 1, Aug 15, Nov 1',()=>{
  for(const [y,data] of annual)for(const md of ['01-01','08-15','11-01']){
    const d=at(data,`${y}-${md}`);
    assert.equal(d.rank,'Solemnity');
    assert.equal(d.isHolyDayOfObligation,![1,6].includes(dayOfWeek(d.date)),d.date);
  }
  // Verify the rule even when a rolling window contains no qualifying Jan 1.
  assert.equal(at(buildYear(2028),'2028-01-01').isHolyDayOfObligation,false);
  assert.equal(at(buildYear(2029),'2029-01-01').isHolyDayOfObligation,false);
});
test('Exact national holy-day set, including non-transferred Immaculate Conception',()=>{
  for(const [y,data] of annual){
    const expected=new Set(data.filter(d=>dayOfWeek(d.date)===0).map(d=>d.date));
    for(const md of ['01-01','08-15','11-01']){
      const date=`${y}-${md}`;
      if(![1,6].includes(dayOfWeek(date)))expected.add(date);
    }
    expected.add(`${y}-12-08`); // Sunday already included when transfer occurs.
    expected.add(`${y}-12-25`);
    if(!index.ascensionOnSunday)expected.add(addDays(easterDate(y),39));
    assert.deepEqual(data.filter(d=>d.isHolyDayOfObligation).map(d=>d.date),[...expected].sort(),String(y));
  }
});
test('2027 Lenten Fridays: abstinence except St Joseph; Good Friday fast + abstinence',()=>{
  const lentFridays=['2027-02-12','2027-02-19','2027-02-26','2027-03-05','2027-03-12','2027-03-19'];
  assert.deepEqual(engine2027.filter(d=>d.season==='Lent'&&dayOfWeek(d.date)===5).map(d=>d.date),lentFridays);
  for(const date of lentFridays){
    const day=at(engine2027,date);
    if(date==='2027-03-19'){
      assert.equal(day.rank,'Solemnity');assert.match(day.celebration,/Saint Joseph/);
      assert.equal(day.fastAndAbstinence,false);assert.equal(day.abstinenceOnly,false);
      assert.match(day.note,/not required/);
    }else assert.equal(day.abstinenceOnly,true,date);
  }
  assert.equal(at(engine2027,'2027-03-26').fastAndAbstinence,true);
  assert.equal(at(engine2027,'2027-03-26').abstinenceOnly,false);
});
test('Only Ash Wednesday and Good Friday are fast + abstinence days',()=>{
  for(const [y,data] of annual){
    const easter=easterDate(y);
    assert.deepEqual(data.filter(d=>d.fastAndAbstinence).map(d=>d.date),[addDays(easter,-46),addDays(easter,-2)]);
    for(const d of data)assert.equal(d.abstinenceOnly,d.season==='Lent'&&dayOfWeek(d.date)===5&&d.rank!=='Solemnity',d.date);
  }
});
test('Epiphany Sunday and Baptism on Monday when Epiphany Jan 7 or 8',()=>{
  for(const [y,data] of annual){
    const ep=data.find(d=>d.celebration==='The Epiphany of the Lord');
    assert.ok(ep);assert.equal(dayOfWeek(ep.date),0);
    assert.ok(ep.date>=`${y}-01-02`&&ep.date<=`${y}-01-08`);
    if(Number(ep.date.slice(-2))>=7)celebration(data,addDays(ep.date,1),/Baptism/);
  }
  celebration(buildYear(2024),'2024-01-08',/Baptism/);
});
test('Ascension transfers correctly and Thursday config remains obligatory',()=>{
  const sun=buildYear(2027,{ascensionOnSunday:true});
  const thu=buildYear(2027,{ascensionOnSunday:false});
  celebration(sun,'2027-05-09',/Ascension/);
  assert.equal(at(sun,'2027-05-09').isHolyDayOfObligation,true);
  assert.equal(at(sun,'2027-05-06').isHolyDayOfObligation,false);
  celebration(thu,'2027-05-06',/Ascension/);
  assert.equal(at(thu,'2027-05-06').isHolyDayOfObligation,true);
  assert.doesNotMatch(at(thu,'2027-05-09').celebration,/Ascension/);
});
test('Immaculate Conception transferred from Sunday without obligation (2030)',()=>{
  const data=buildYear(2030);
  celebration(data,'2030-12-08',/Sunday of Advent/);
  assert.equal(at(data,'2030-12-08').isHolyDayOfObligation,true);
  celebration(data,'2030-12-09',/Immaculate Conception/);
  assert.equal(at(data,'2030-12-09').isHolyDayOfObligation,false);
  assert.equal(at(buildYear(2029),'2029-12-08').isHolyDayOfObligation,true);
});
test('Annunciation transferred after Easter octave in 2027; Guadalupe omitted on Advent Sunday',()=>{
  celebration(engine2027,'2027-04-05',/Annunciation/);
  celebration(engine2027,'2027-03-25',/Holy Thursday/);
  celebration(engine2027,'2027-12-12',/Sunday of Advent/);
  assert.equal(engine2027.filter(d=>d.celebration==='Our Lady of Guadalupe').length,0);
});
test('US proper calendar, Ordinary Time, and seasonal color precedence',()=>{
  celebration(engine2027,'2027-01-04',/Elizabeth Ann Seton/);
  celebration(engine2027,'2027-01-05',/John Neumann/);
  celebration(engine2027,'2027-07-14',/Kateri Tekakwitha/);
  celebration(engine2027,'2027-09-09',/Peter Claver/);
  celebration(engine2027,'2027-11-13',/Frances Xavier Cabrini/);
  assert.equal(at(engine2027,'2027-03-07').color,'Rose');
  assert.equal(at(engine2027,'2027-03-21').color,'Red');
  assert.equal(at(engine2027,'2027-03-26').color,'Red');
  assert.equal(at(engine2027,'2027-05-17').season,'Ordinary Time');
  assert.equal(at(engine2027,'2027-11-28').color,'Violet');
});
test('Local today does not use UTC dates; civil math is DST independent',()=>{
  const moduleURL=new URL('../dates.js',import.meta.url).href;
  for(const [tz,instant,expected] of [
    ['America/Chicago','2027-01-01T02:00:00Z','2026-12-31'],
    ['Pacific/Kiritimati','2026-12-31T11:30:00Z','2027-01-01'],
    ['America/Los_Angeles','2027-03-15T03:30:00Z','2027-03-14']
  ]){
    const result=spawnSync(process.execPath,['--input-type=module','-e',`import {localToday} from ${JSON.stringify(moduleURL)};console.log(localToday(new Date(${JSON.stringify(instant)})))`],
      {env:{...process.env,TZ:tz},encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);assert.equal(result.stdout.trim(),expected);
  }
  assert.equal(daysBetween('2027-03-13','2027-03-15'),2);
  assert.equal(addDays('2028-02-28',1),'2028-02-29');
  assert.equal(typeof localToday(),'string');
});
test('ICS: CRLF, 75 UTF-8 octets, unique UIDs, all-day dates, exact event and alarm coverage',()=>{
  const year=index.years.includes(2027)?2027:index.years[0];
  const file=join(root,`liturgical-${year}.ics`);
  assert.ok(existsSync(file),`Run npm run ics -- --year ${year} before tests`);
  const source=readFileSync(file,'utf8');
  assert.ok(source.endsWith('\r\n'));assert.ok(!source.replaceAll('\r\n','').includes('\n'));
  for(const line of source.split('\r\n'))assert.ok(Buffer.byteLength(line,'utf8')<=75,line);
  const unfolded=source.replace(/\r\n[ \t]/g,'');
  const all=[...unfolded.matchAll(/BEGIN:VEVENT\r\n([\s\S]*?)END:VEVENT\r\n/g)].map(m=>m[1]);
  const uid=new Set(),observed=new Map(),seasonDates=[];
  for(const event of all){
    const id=event.match(/^UID:(.+)\r$/m)?.[1];assert.ok(id);assert.ok(!uid.has(id));uid.add(id);
    assert.match(event,/DTSTAMP:\d{8}T\d{6}Z\r\n/);
    const dt=event.match(/DTSTART;VALUE=DATE:(\d{4})(\d{2})(\d{2})\r\n/);
    assert.ok(dt);const date=`${dt[1]}-${dt[2]}-${dt[3]}`;
    assert.ok(event.includes(`DTEND;VALUE=DATE:${addDays(date,1).replaceAll('-','')}\r\n`));
    if(id.endsWith('-season@calendar.local')){seasonDates.push(date);assert.ok(!event.includes('BEGIN:VALARM'));continue;}
    const day=at(annual.get(year),date);
    const alarm=day.isHolyDayOfObligation||day.fastAndAbstinence;
    assert.equal(event.includes('BEGIN:VALARM'),alarm,date);
    if(alarm)assert.ok(event.includes('TRIGGER;RELATED=START:-PT6H\r\n'));
    assert.ok(day.rank==='Solemnity'||alarm);
    assert.ok(!observed.has(date));observed.set(date,event);
  }
  for(const day of annual.get(year))assert.equal(observed.has(day.date),day.rank==='Solemnity'||day.isHolyDayOfObligation||day.fastAndAbstinence,day.date);
  const expectedSeasons=annual.get(year).filter((day,i,a)=>i>0&&day.season!==a[i-1].season).map(d=>d.date);
  assert.deepEqual(seasonDates,expectedSeasons);
});
console.log(`\n${checks} test groups passed. ${[...annual.values()].reduce((n,d)=>n+d.length,0)} calendar dates verified.`);
