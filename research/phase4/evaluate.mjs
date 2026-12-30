import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {buildGraph,serialize} from '../../dist/longitudinal/graph.js';
import {lookup} from '../../dist/longitudinal/identity.js';
import {loadTagger} from '../../dist/hybrid/transformer.js';
import {constrained,corroborate} from '../../dist/hybrid/proposals.js';
import {score} from '../nlp/metrics.mjs';
import {methods} from '../nlp/methods.mjs';
import {load} from '../nlp/runner.mjs';
const path=file=>new URL(file,import.meta.url);
const read=file=>readFileSync(path(file));
const hash=x=>createHash('sha256').update(x).digest('hex');
const data=file=>String(read(file)).trim().split('\n').map(JSON.parse);
const tagger=await loadTagger(read('../../dist/hybrid/token-model.json'));
const rows=data('challenge.jsonl');
const manifest=JSON.parse(read('manifest.json'));
for(const [file,digest] of Object.entries(manifest.sha256))if(hash(read(file))!==digest)throw Error('Data drift');
function predict(docs,mode='effective',useModel=false){
  const g=buildGraph(docs,{mode});
  const pairs=g.links.filter(e=>e.support[0].documentId!==e.support[1].documentId);
  const edge=pairs.length===1?pairs[0]:null;
  let confirmedNames=false;
  if(edge&&useModel){
    const nodes=edge.support.map(source=>g.events.find(e=>e.support===source&&[edge.from,edge.to].includes(e.id)));
    confirmedNames=nodes.every(node=>tagger.predict(node.support.text).mentions.some(m=>
      m.name.value===node.fields.name.value && m.name.start===node.fields.name.start-node.support.start));
  }
  return {value:edge?.type??'withhold',confirmedNames,
    rank:edge?Number(edge.order==='before')+Number(edge.assumptions.slice(1).every(a=>a==='explicit date')):0};
}
const ordered=list=>list.slice().sort((a,b)=>b.rank-a.rank||(a.tie<b.tie?-1:1));
function summarize(list){
  const accepted=list.filter(r=>r.value!=='withhold');
  const positive=list.filter(r=>r.target!=='withhold').length;
  const wrong=accepted.filter(r=>r.value!==r.target).length;
  const falseAccepts=accepted.filter(r=>r.target==='withhold').length;
  const falseRejects=positive-accepted.length+falseAccepts;
  const exact=list.filter(r=>r.value===r.target).length;
  const matrix={};
  for(const r of list){
    const line=matrix[r.target]??={};
    line[r.value]=(line[r.value]??0)+1;
  }
  return {n:list.length,positive,accepted:accepted.length,exact,positiveExact:accepted.length-wrong,
    falseAccepts,falseRejects,wrong,coverage:accepted.length/list.length,risk:accepted.length?wrong/accepted.length:null,
    matrix,errors:list.filter(r=>r.value!==r.target).map(r=>[r.id,r.target,r.value])};
}
function at(list,n){
  const keep=new Set(ordered(list.filter(r=>r.value!=='withhold')).slice(0,n).map(r=>r.id));
  return list.map(r=>keep.has(r.id)?r:{...r,value:'withhold'});
}
function curve(list){
  let wrong=0;
  return ordered(list.filter(r=>r.value!=='withhold')).map((r,i)=>{
    wrong+=Number(r.target!==r.value);
    return [(i+1)/list.length,wrong/(i+1)];
  });
}
// Paired fixed-policy differences, resampling whole substitution families.
function paired(a,b){
  const groups=new Map();
  a.forEach((r,i)=>{
    const s=b[i];
    if(s.id!==r.id)throw Error('Unpaired data');
    const delta=[Number(r.value===r.target)-Number(s.value===s.target),
      Number(r.value!=='withhold')-Number(s.value!=='withhold'),
      Number(r.value!=='withhold'&&r.value!==r.target)-Number(s.value!=='withhold'&&s.value!==s.target)];
    const prior=groups.get(r.family)??[0,0,0];
    groups.set(r.family,prior.map((x,j)=>x+delta[j]));
  });
  const families=[...groups.values()];
  let seed=804;
  const sample=()=>families[Math.floor(((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)*families.length)];
  const sum=arr=>arr.reduce((acc,f)=>acc.map((x,i)=>x+f[i]),[0,0,0]).map(x=>x/a.length);
  const point=sum(families);
  const draws=Array.from({length:4000},()=>sum(families.map(sample)));
  return Object.fromEntries(['exact','coverage','wrongPerCase'].map((k,i)=>{
    const sorted=draws.map(d=>d[i]).sort((x,y)=>x-y);
    return [k,[point[i],sorted[99],sorted[3899]]];
  }));
}
const inputs=rows.map(r=>({...r,tie:hash(r.id)}));
const base=inputs.map(r=>({...r,...predict(r.docs,'document')}));
const graph=inputs.map(r=>({...r,...predict(r.docs,'effective',true)}));
const gate=graph.map(r=>({...r,value:r.confirmedNames?r.value:'withhold'}));
const reranked=graph.map(r=>({...r,rank:r.rank+3*Number(r.confirmedNames)}));
const k=summarize(gate).accepted;
const ruleCut=at(graph,k), modelCut=at(reranked,k);
const compare={document:base,graph,gate,ruleCut,modelCut};
function mentionComparison(){
  const examples=data('../phase3/challenge/challenge.jsonl');
  const {strict,linear,trigram,clauses}=methods(load('development'));
  const neural=t=>tagger.predict(t).mentions;
  const runs={strict,linear,trigram,clauses,neural,constrained,
    namesOnly:t=>corroborate(t,neural(t),{namesOnly:true}),hybrid:t=>corroborate(t,neural(t))};
  const out={};
  for(const [name,fn] of Object.entries(runs)){
    const predictions=new Map(examples.map(r=>[r.text,fn(r.text)]));
    const covered=ordered(examples.filter(r=>predictions.get(r.text).length).map(r=>({...r,rank:0,tie:hash(r.id)})));
    const metrics=n=>{
      const keep=new Set(covered.slice(0,n).map(r=>r.text));
      const r=score(examples,t=>keep.has(t)?predictions.get(t):[]);
      return {exact:r.exact,positive:r.positiveExact,entities:r.entities,fields:r.fields,alignment:r.evidenceAlignment,
        falseAccepts:r.falseAcceptance,wrong:r.wrongCovered,falseRejects:r.errors.filter(e=>e.kind==='miss').length};
    };
    out[name]={full:metrics(covered.length),matched40:metrics(40)};
  }
  return out;
}
function identity(){
  const queries=JSON.parse(read('../phase3/identity.json')).concat([
    ['Trinor','','','F06','PO'],['Kelvine','','',null,'IV'],['Calrex','','',null,'oral'],
    ['Eziron','','',null,'oral','5 mg'],['EZ','','',null],['Jyrvan','','',null,'IV'],
    ['Zelve Duo','2 mg','tablet','F05','oral'],['Kelv1ne','','','F06','oral']]);
  return queries.map(([name,strength,form,target,route,dose])=>{
    const result=lookup(name,{strength,form,route,dose});
    return {name,strength,form,route,dose,target,top:result.options[0]?.id??null,suggestion:result.suggestion};
  });
}
const files=['evaluate.mjs','manifest.json','../phase3/identity.json','../phase3/study.json',
  ...['time','graph','identity'].map(x=>'../../dist/longitudinal/'+x+'.js')];
const output={version:'longitudinal-1',files:Object.fromEntries(files.map(f=>[f,hash(read(f))])),
  results:Object.fromEntries(Object.entries(compare).map(([key,list])=>[key,summarize(list)])),
  curves:{document:curve(base),rules:curve(graph),reranked:curve(reranked)},
  paired:{effectiveVsDocument:paired(graph,base),gateVsGraph:paired(gate,graph),matched:paired(modelCut,ruleCut)},
  mention:mentionComparison(),identity:identity()};
for(const row of rows)serialize(buildGraph(row.docs));
const bytes=JSON.stringify(output,null,2)+'\n';
if(process.argv.includes('--write'))writeFileSync(path('results.json'),bytes,{flag:'wx'});
else if(read('results.json').toString()!==bytes)throw Error('Longitudinal result drift');
for(const [key,{matrix,errors,...r}] of Object.entries(output.results))console.log(key,JSON.stringify(r));
if(process.argv.includes('--profile')){
  const modes={document:d=>predict(d,'document'),graph:d=>predict(d),neuralGate:d=>predict(d,'effective',true)};
  const profile={node:process.version,modes:{}};
  for(const [name,fn] of Object.entries(modes)){
    const times=[];
    for(const r of rows)fn(r.docs);
    for(let i=0;i<5;i++)for(const r of rows){
      const t=performance.now();fn(r.docs);times.push(performance.now()-t);
    }
    times.sort((a,b)=>a-b);
    profile.modes[name]={n:times.length,medianMs:times[960],p95Ms:times[1823],
      casesPerSecond:1000*times.length/times.reduce((a,b)=>a+b)};
  }
  profile.combinedRssKiB=process.resourceUsage().maxRSS;
  console.log(JSON.stringify(profile));
}
