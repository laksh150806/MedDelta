import {extend} from './history.mjs';

// Explain lost evidence without reinstating an edge in the current graph.
export function priorEvidence(graph,link){
  if(link.type!=='withhold'||!link.dependencies.length)return null;
  const ids=link.support.map(s=>s.documentId);
  const last=Math.max(...graph.documents.map((d,i)=>ids.includes(d.id)?i:-1));
  if(last<0||last===graph.documents.length-1)return null;
  const prefix=extend(null,graph.documents.slice(0,last+1));
  const previous=prefix.links.find(p=>p.from===link.from&&p.to===link.to&&p.uncertainty==='derived');
  if(!previous)return null;
  return {version:'prefix-1',prior:previous,through:graph.documents[last].id,
    current:link.id,reasons:link.reasons,dependencies:link.dependencies,
    status:'superseded analysis only',assumption:'Input sequence, not clinical order. Earlier view excluded later submissions.'};
}

export function barriers(graph,link){
 const ends=graph.events.filter(e=>[link.from,link.to].includes(e.id));
 const uncertain=ends.some(e=>!e.time.order||e.time.order.precision!=='day');
 return {ocr:ends.some(e=>e.support.kind!=='text'),unknownIdentity:ends.some(e=>!e.identity.suggestion),
   incomplete:ends.length!==2||ends.some(e=>!e.fields.action),temporal:uncertain||!!link.alternatives,
   conflicts:graph.links.some(p=>p.type==='contradicts'&&[...link.dependencies,link.from,link.to].some(x=>p.from===x||p.to===x)),
   dependent:link.dependencies.length>0,reviewRequired:true};
}
