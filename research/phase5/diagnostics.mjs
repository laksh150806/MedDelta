// Post hoc diagnostics only. Do not feed these reference calculations into inference.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {extend} from '../../platform/history.mjs';
import {buildGraph} from '../../dist/longitudinal/graph.js';
const path=s=>new URL(s,import.meta.url);
const read=s=>readFileSync(path(s),'utf8');
const data=read('challenge.jsonl').trim().split('\n').map(JSON.parse);
const scores=JSON.parse(read('results.json')).results;
const report={thresholds:{},ordering:{},failures:{},incremental:0};
for(const [m,s] of Object.entries(scores)){
  report.thresholds[m]=s.curve.filter(([, ,v],i)=>s.curve[i+1]?.[2]!==v).map(([accepted,errors,min])=>({min,accepted,errors}));
}
// Independent calendar oracle for this synthetic vocabulary only.
// Include same-name pairs even when the transition would be withheld.
function calendar(d){
  const absolute=d.text.match(/on (\d{4}-\d\d-\d\d)/)?.[1];
  if(!absolute&&/Previously|next week/.test(d.text))return null;
  const s=absolute||d.date;
  if(!s)return null;
  const [y,m=1,day=1]=s.split('-').map(Number);
  const start=Date.UTC(y,m-1,day);
  const end=s.length===4?Date.UTC(y,11,31):s.length===7?Date.UTC(y,m,0):start;
  return [start,end];
}
function order(a,b){
  if(!a||!b)return 'unknown';
  if(a[1]<b[0])return 'before';
  if(b[1]<a[0])return 'after';
  return a[0]===a[1]&&b[0]===b[1]?'same-day':'overlap';
}
for(const row of data){
  const g=extend(null,row.docs);
  assert.deepEqual(row.docs.reduce((p,d)=>extend(p,[d]),null),g);
  report.incremental++;
  for(const [name,graph] of [['inherited',buildGraph(row.docs)],['history',g]]){
    const directed=p=>p.support.map(s=>s.documentId).join('');
    const actual=graph.links.filter(p=>p.type!=='withhold').map(p=>directed(p)+':'+p.type).sort();
    const err=report.failures[name]??={};
    if(JSON.stringify(actual)!==JSON.stringify(row.edges)){
      const entry=err[row.family]??={count:0,actual,expected:row.edges};entry.count++;
    }
    const stats=report.ordering[name]??={};
    for(const [i,a] of row.events.entries())for(const b of row.events.slice(i+1)){
      if(a[1]!==b[1])continue;
      const ref=order(calendar(row.docs[a[0]-1]),calendar(row.docs[b[0]-1]));
      const pair=graph.links.find(p=>[a[0]+b[0],b[0]+a[0]].includes(directed(p)));
      const observed=pair?.order==='before'&&directed(pair)===b[0]+a[0]?'after':pair?.order??'missing';
      const line=stats[ref]??={};line[observed]=(line[observed]??0)+1;
    }
  }
}
const out=JSON.stringify(report,null,2)+'\n';
if(process.argv.includes('--record'))writeFileSync(path('diagnostics.json'),out,{flag:'wx'});
else assert.equal(read('diagnostics.json'),out);
console.log('Batch and incremental challenge histories agree',report.incremental);
