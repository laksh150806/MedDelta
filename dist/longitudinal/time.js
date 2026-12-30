import {validDate} from '../dates.js';

// Closed date bounds for the written precision. A day is an ordering unit,
// never a time of administration.
export function bounds(date){
  if(date==null||date==='')return null;
  if(typeof date!=='string'||!/^\d{4}(-\d\d(-\d\d)?)?$/.test(date)||date.startsWith('0000'))throw Error('Invalid calendar date');
  const lo=date+('-01-01').slice(0,10-date.length);
  if(!validDate(lo))throw Error('Invalid calendar date');
  let hi=lo;
  if(date.length===4)hi=date+'-12-31';
  if(date.length===7){
    const end=new Date(lo);
    end.setUTCMonth(end.getUTCMonth()+1,0);
    hi=end.toISOString().slice(0,10);
  }
  return {lo,hi,precision:['year','month','day'][(date.length-4)/3]};
}
export function interval(documentDate,fields,past){
  const created=bounds(documentDate);
  const cue=fields.date?.value;
  const absolute=cue?.match(/^(?:effective|on) (\d{4}(?:-\d\d){0,2})$/i)?.[1];
  const symbolic=cue&&!absolute;
  const effective=absolute?bounds(absolute):null;
  const retrospective=past&&(!effective||!created||effective.hi>=created.lo);
  const anchor=retrospective?'unresolved history':effective?'explicit date':
    symbolic?'relative cue':created?'document date':'missing';
  const order=retrospective?null:effective??(symbolic&&cue.toLowerCase()!=='today'?null:created);
  let course=null;
  const duration=fields.duration?.value.match(/^for (\d+) (day|week)s?$/i);
  if(duration&&effective?.precision==='day'&&!retrospective) {
    const end=new Date(effective.lo);
    end.setUTCDate(end.getUTCDate()+Number(duration[1])*(duration[2].toLowerCase()==='week'?7:1)-1);
    if(end.getUTCFullYear()<10000)course={lo:effective.lo,hi:end.toISOString().slice(0,10),
      assumption:'Inclusive calendar days from explicit start cue. No inferred stop event.'};
  }
  return {created,effective,order,anchor,relative:symbolic?cue:null,course};
}
export function compareBounds(a,b) {
  if(!a||!b)return 'unknown';
  if(a.hi<b.lo)return 'before';
  if(b.hi<a.lo)return 'after';
  if(a.lo===b.lo&&a.hi===b.hi&&a.lo===a.hi)return 'same-day';
  return 'overlap';
}
