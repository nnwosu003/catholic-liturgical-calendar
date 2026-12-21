// Browser-safe civil dates. Runtime today uses LOCAL date fields.
// UTC is used only as integer civil-date arithmetic, never as the device timezone.
const pad = n => String(n).padStart(2, '0');
export function localToday(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
export function civil(y, m, d) {
  return `${String(y).padStart(4, '0')}-${pad(m)}-${pad(d)}`;
}
export function fromCivil(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error(`Invalid date: ${date}`);
  const [y,m,d] = date.split('-').map(Number);
  const result = new Date(0);
  result.setUTCFullYear(y, m-1, d);
  result.setUTCHours(0,0,0,0);
  if (toCivil(result) !== date) throw new Error(`Invalid date: ${date}`);
  return result;
}
export const toCivil = d => civil(d.getUTCFullYear(), d.getUTCMonth()+1, d.getUTCDate());
export function addDays(date, n) {
  const d = fromCivil(date);
  d.setUTCDate(d.getUTCDate() + n);
  return toCivil(d);
}
export const dayOfWeek = date => fromCivil(date).getUTCDay();
export const daysBetween = (a,b) => (fromCivil(b) - fromCivil(a)) / 86400000;
export const sundayOnOrAfter = date => addDays(date, (7-dayOfWeek(date)) % 7);
export const sundayOnOrBefore = date => addDays(date, -dayOfWeek(date));
const formatterCache=new Map();
export function formatCivil(date, options = {weekday:'long', month:'long', day:'numeric'}) {
  const key=JSON.stringify(options);
  if(!formatterCache.has(key))formatterCache.set(key,new Intl.DateTimeFormat('en-US',{...options,timeZone:'UTC'}));
  return formatterCache.get(key).format(fromCivil(date));
}
