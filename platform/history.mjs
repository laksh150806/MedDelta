import {buildGraph} from '../dist/longitudinal/graph.js';
import {lookup} from '../dist/longitudinal/identity.js';
import {bounds,compareBounds} from '../dist/longitudinal/time.js';
import {createHash} from 'node:crypto';

const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const key=e=>e.fields.name.value.toLowerCase();
const id=e=>e.support.documentId+':'+e.fields.name.start;
export const version='history-1';

export function checkOrder(events,arcs){
  const next=new Map(events.map(e=>[e.id,[]]));
  if(next.size!==events.length)throw Error('Duplicate event');
  for(const [a,b] of arcs){
    if(!next.has(a)||!next.has(b)||a===b)throw Error('Invalid order endpoint');
    next.get(a).push(b);
  }
  const done=new Set(),path=new Set();
  function visit(x){
    if(path.has(x))throw Error('Chronology cycle');
    if(done.has(x))return;
    path.add(x);
    next.get(x).forEach(visit);
    path.delete(x);done.add(x);
  }
  next.forEach((_,x)=>visit(x));
}

function node(e){
  const f=e.fields;
  const identity=lookup(f.name.value,{strength:f.strength?.value,route:f.route?.value,form:f.form?.value,dose:f.dose?.value});
  return {...e,id:id(e),identity};
}

// Reparse only source components touched by the append. Never accept a cached graph from a client.
export function extend(prior,additions){
  const batch=buildGraph(additions);
  const documents=[...(prior?.documents??[]),...batch.documents];
  if(documents.length>32||new Set(documents.map(d=>d.id)).size!==documents.length||
    documents.reduce((s,d)=>s+d.text.length,0)>90000)throw Error('History limit or duplicate');
  const events=[...(prior?.events??[]),...batch.events.map(node)];
  if(events.length>96||new Set(events.map(e=>e.id)).size!==events.length)throw Error('Invalid event set');
  const touched=new Set(batch.events.map(key));
  const sources=new Set(events.filter(e=>touched.has(key(e))).map(e=>e.support.documentId));
  const raw=buildGraph(documents.filter(d=>sources.has(d.id)));
  const map=new Map(raw.events.map(e=>[e.id,e]));
  const byId=new Map(events.map(e=>[e.id,e]));
  const affected=x=>touched.has(key(byId.get(x)));
  const retained=(prior?.links??[]).filter(l=>!affected(l.from));
  const pairs=raw.links.filter(l=>touched.has(key(map.get(l.from)))).map(l=>({
    ...l,from:id(map.get(l.from)),to:id(map.get(l.to)),version,method:'partial order with dependency barriers'
  }));
  const before=pairs.filter(p=>p.order==='before');
  checkOrder(events,before.map(p=>[p.from,p.to]));
  const roots=new Map(events.map(e=>[e.id,new Set(e.reasons.length?[e.id]:[])]));
  for(const p of pairs){
    const a=byId.get(p.from),b=byId.get(p.to);
    const left=a.time.course??a.time.order,right=b.time.course??b.time.order;
    p.courseOverlap=!!((a.time.course||b.time.course)&&left&&right&&left.lo<=right.hi&&left.hi>=right.lo);
    if(p.order==='overlap'||p.order==='unknown')p.alternatives=['before','same-day','after'].filter(
      x=>!a.time.order||!b.time.order||x==='same-day'||(x==='before'?a.time.order.lo<b.time.order.hi:b.time.order.lo<a.time.order.hi));
    if(p.order==='before'&&compareBounds(a.time.created,b.time.created)==='after'&&(a.time.effective||b.time.effective))
      p.reasons.push('Effective order reverses source order');
    if(p.order==='same-day'&&p.type!=='contradicts')p.reasons.push('No unique neighbour');
    if(p.type==='contradicts'||p.alternatives||p.reasons.some(s=>/revers|Unresolved|mismatch|unique neighbour|Different written/.test(s))){
      for(const x of [p.from,p.to])for(const y of [p.from,p.to])roots.get(x).add(y);
    }
  }
  for(let changed=true;changed;){
    changed=false;
    for(const {from,to} of before)for(const x of roots.get(from))if(!roots.get(to).has(x)){
      roots.get(to).add(x);changed=true;
    }
  }
  for(const p of pairs){
    p.dependencies=[...new Set([...roots.get(p.from),...roots.get(p.to)])].sort();
    if(p.dependencies.length&&p.type!=='contradicts'){
      p.type='withhold';p.uncertainty='unresolved';
      if(!p.reasons.includes('Dependent uncertainty'))p.reasons.push('Dependent uncertainty');
    }
    p.id=hash(p);
  }
  const links=retained.concat(pairs).sort((a,b)=>a.id.localeCompare(b.id));
  if(links.length>512)throw Error('Relationship limit');
  return {version,documents,events,links,issues:[...(prior?.issues??[]),...batch.issues]};
}
export function changes(old,g){
  const delta=(a,b)=>a.filter(x=>!b.some(y=>y.id===x.id)).map(x=>x.id);
  return {added:delta(g.links,old.links),retired:delta(old.links,g.links),events:delta(g.events,old.events)};
}
export function query(g,filter={},reviews=[]){
  const {medication,source,start,end,contradictions,identity,dependency,status}=filter;
  const lo=bounds(start)?.lo,hi=bounds(end)?.hi;
  if(lo&&hi&&lo>hi)throw Error('Invalid range');
  const seen=new Set(dependency?[dependency]:[]);
  if(dependency)for(const x of seen)for(const p of g.links)if(p.to===x||p.id===x){
    [p.from,p.to,...p.dependencies].forEach(y=>seen.add(y));
  }
  const hits=g.events.filter(e=>{
    const b=e.time.course??e.time.order;
    return (!medication||key(e)===medication.toLowerCase())&&(!source||e.support.documentId===source)&&
      (!identity||!e.identity.suggestion)&&(!dependency||seen.has(e.id))&&
      (!lo||b&&b.hi>=lo)&&(!hi||b&&b.lo<=hi);
  });
  const ids=new Set(hits.map(e=>e.id));
  const states=new Map(reviews.map(r=>[r.id,r.decision]));
  const links=g.links.filter(p=>(ids.has(p.from)||ids.has(p.to))&&(!contradictions||p.type==='contradicts'))
    .map(p=>({...p,confirmation:states.get(p.id)??'pending'})).filter(p=>!status||p.confirmation===status);
  if(contradictions||status)ids.clear();
  for(const p of links)[p.from,p.to,...p.dependencies].forEach(x=>ids.add(x));
  return {explicit:g.events.filter(e=>ids.has(e.id)),relationships:links,matched:hits.map(e=>e.id)};
}
