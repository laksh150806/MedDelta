import {randomUUID,randomInt} from 'node:crypto';
import {requireThat as check} from './store.mjs';
export const judges=['left','right','adjudicator'];
const ready=c=>c.left&&c.right;
export function assign(cases,role){
  check(judges.includes(role));
  const list=cases.map(c=>({id:randomUUID(),key:c.id}));
  for(let i=list.length-1;i>0;i--){
    const j=randomInt(i+1);
    [list[i],list[j]]=[list[j],list[i]];
  }
  return list;
}
export function packet(state,role){
  if(role==='author')return {authored:state.cases.length};
  check(judges.includes(role),403);
  return {simulated:true,tasks:(state.assignments[role]??[]).flatMap(({id,key})=>{
    const c=state.cases.find(c=>c.id===key);
    if(role==='adjudicator'&&!ready(c))return [];
    return [{id,docs:c.docs,locked:!!c[role],...(role==='adjudicator'&&c[role]?
      {independent:[c.left,c.right],own:c[role],final:c.final}: {})}];
  })};
}
export function lock(state,role,input,final=false){
  check(judges.includes(role),403);
  const {id,spans,relation,identity,confidence,reason,effort}=input;
  const key=state.assignments[role]?.find(t=>t.id===id)?.key;
  const c=state.cases.find(c=>c.id===key);
  check(c&&(role!=='adjudicator'||ready(c)));
  if(final)check(role==='adjudicator'&&c.adjudicator&&!c.final,403);
  else check(!c[role],409);
  check(Array.isArray(spans)&&spans.length===2&&spans[0].doc!==spans[1].doc);
  const citations=spans.map(({doc,start,end})=>{
    const text=c.docs.find(d=>d.id===doc)?.text;
    check(text&&Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end>start&&end<=text.length&&text.slice(start,end).trim());
    return {doc,start,end,quote:text.slice(start,end)};
  });
  check(['before','after','overlap','contradiction','withhold'].includes(relation)&&
    ['same','different','uncertain'].includes(identity)&&['low','medium','high'].includes(confidence)&&
    Number.isInteger(effort)&&effort>=0&&effort<=86400&&typeof reason==='string'&&reason.trim()&&reason.length<=500);
  c[final?'final':role]={schema:'pair-v2',citations,relation,identity,confidence,effort,reason,at:new Date().toISOString()};
  return {locked:true};
}
export function agreement(cases){
  const pairs=cases.filter(ready),n=pairs.length;
  function measure(key){
    if(!n)return null;
    const labels=new Set(pairs.flatMap(c=>[c.left[key],c.right[key]]));
    const p=pairs.filter(c=>c.left[key]===c.right[key]).length/n;
    const rate=(x,r)=>pairs.filter(c=>c[r][key]===x).length/n;
    const pe=[...labels].reduce((s,x)=>s+rate(x,'left')*rate(x,'right'),0);
    return {observed:p,kappa:pe===1?null:(p-pe)/(1-pe)};
  }
  return {simulated:true,n,missing:cases.length-n,adjudicated:cases.filter(c=>c.final).length,
    relation:measure('relation'),identity:measure('identity'),
    pairedSeconds:pairs.reduce((s,c)=>s+c.left.effort+c.right.effort,0)};
}
