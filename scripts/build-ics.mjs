import {readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {config} from '../config.js';
import {addDays} from '../dates.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const args=process.argv.slice(2);
if(args.length&&(args.length!==2||args[0]!=='--year'||!/^\d{4}$/.test(args[1])))throw new Error('Usage: npm run ics -- [--year YYYY]');
const year=args.length?Number(args[1]):2027;
const days=JSON.parse(await readFile(join(root,'data',`${year}.json`),'utf8'));
if(!Array.isArray(days)||!days.length||days[0].date!==`${year}-01-01`||days.at(-1).date!==`${year}-12-31`)throw new Error('Missing/incomplete data; run npm run build first.');
const compact=date=>date.replaceAll('-','');
const stamp=new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
function escapeText(value){
  return String(value).replaceAll('\\','\\\\').replace(/\r\n|\r|\n/g,'\\n').replaceAll(';','\\;').replaceAll(',','\\,');
}
// RFC 5545 §3.1: max 75 octets per physical line, including continuation space.
// Iterate code points to avoid breaking a UTF-8 sequence.
export function fold(line){
  let output='',count=0;
  for(const char of line){
    const size=Buffer.byteLength(char,'utf8');
    if(count+size>75){output+='\r\n ';count=1;}
    output+=char;count+=size;
  }
  return output;
}
const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Catholic Liturgical Calendar//US Latin Rite 1.0//EN','CALSCALE:GREGORIAN',`X-WR-CALNAME:${escapeText(config.calendarName+' '+year)}`];
let events=0,alarms=0;
function event(date,slug,summary,description,alarm){
  events++;
  lines.push('BEGIN:VEVENT',`UID:liturgical-us-${compact(date)}-${slug}@calendar.local`,
    `DTSTAMP:${stamp}`,`DTSTART;VALUE=DATE:${compact(date)}`,`DTEND;VALUE=DATE:${compact(addDays(date,1))}`,
    `SUMMARY:${escapeText(summary)}`,`DESCRIPTION:${escapeText(description)}`,'TRANSP:TRANSPARENT');
  if(alarm){
    alarms++;
    // RFC 5545 §3.8.6.3: DATE-valued DTSTART implies midnight in the
    // user's configured time zone. Six hours before = 18:00 previous day.
    lines.push('BEGIN:VALARM','ACTION:DISPLAY','TRIGGER;RELATED=START:-PT6H',
      `DESCRIPTION:${escapeText(alarm)}`,'END:VALARM');
  }
  lines.push('END:VEVENT');
}
let previousSeason=null;
try {
  const prev=JSON.parse(await readFile(join(root,'data',`${year-1}.json`),'utf8'));
  previousSeason=prev.at(-1)?.season??null;
} catch {
  // January 1 is always in Christmas Time; it is not a season boundary.
  previousSeason='Christmas';
}
for(const day of days){
  const duty=day.isHolyDayOfObligation, fast=day.fastAndAbstinence;
  if(day.rank==='Solemnity'||duty||fast){
    const flags=[duty?'Mass obligation':null,fast?'Fast and abstain from meat':null].filter(Boolean);
    const description=[`${day.rank} · ${day.season} · ${day.color}`,...flags,day.note].filter(Boolean).join('\n');
    event(day.date,'observance',day.celebration+(flags.length?` — ${flags.join('; ')}`:''),description,
      flags.length?`Tomorrow: ${day.celebration}. ${flags.join('. ')}.`:null);
  }
  if(day.season!==previousSeason){
    let description='First civil date assigned to this liturgical season.';
    if(day.season==='Paschal Triduum')description='Begins with the evening Mass of the Lord’s Supper.';
    if(day.season==='Easter')description='Liturgically begins at the Easter Vigil the previous evening.';
    if(day.season==='Advent'||day.season==='Christmas')description+=' The liturgical celebration begins the previous evening.';
    event(day.date,'season',`Begins: ${day.season}`,description,null);
  }
  previousSeason=day.season;
}
lines.push('END:VCALENDAR');
const file=join(root,`liturgical-${year}.ics`);
await writeFile(file,lines.map(fold).join('\r\n')+'\r\n','utf8');
console.log(`Built liturgical-${year}.ics: ${events} events, ${alarms} reminders`);
