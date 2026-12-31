import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {extend} from '../../platform/history.mjs';
import {barriers} from '../../platform/context.mjs';
import {compareBounds,bounds} from '../../dist/longitudinal/time.js';
import {loadTagger} from '../../dist/hybrid/transformer.js';
import {fit} from '../phase5/evaluate.mjs';

const read=f=>readFileSync(new URL(f,import.meta.url));
const load=split=>read('../phase5/'+split+'.jsonl').toString().trim().split('\n').map(JSON.parse);
const dev=load('development'),evalRows=load('challenge');
const tagger=await loadTagger(read('../../dist/hybrid/token-model.json'));
const seen=new Set(dev.flatMap(r=>r.events.map(e=>e[1])));
const methods=['history','neural','hybrid'];
const abstain='withhold';
const sha=x=>createHash('sha256').update(x).digest('hex');
const sum=(rows,f)=>rows.reduce((s,r)=>s+Number(f(r)),0);
function probe(row){
 const {docs,focus}=row;
 const graph=extend(null,docs);
 const indices=[...focus].map(x=>Number(x)-1);
 const [a,b]=indices;
 const edge=graph.links.find(p=>p.support.map(s=>s.documentId).join('')===focus);
 const events=indices.map(i=>graph.events.find(e=>e.support.documentId===docs[i].id));
 const tags=docs.map(d=>tagger.predict(d.text).mentions.filter(m=>m.name&&m.action));
 const agrees=events.every((e,i)=>e&&tags[indices[i]].some(t=>t.name.value===e.fields.name.value&&
   t.name.start===e.fields.name.start&&t.action.value===e.fields.action?.value));
 let neural=abstain;
 for(const end of tags[b]){
   let previous;
   for(let i=0;i<b;i++)for(const t of tags[i])if(t.name.value===end.name.value)previous={t,i};
   if(previous?.i!==a||compareBounds(bounds(docs[a].date),bounds(docs[b].date))!=='before')continue;
   const inactive=['stop','hold'].includes(previous.t.action.value);
   const act=end.action.value;
   neural=inactive?(act==='restart'?'restarts':abstain):({stop:'stops',hold:'holds'})[act]??abstain;
 }
 const history=edge?.type??abstain;
 const signals=edge?barriers(graph,edge):{incomplete:true,temporal:true,unknownIdentity:true};
 const flags={...signals,disagreement:!agrees||history!==neural,unseen:events.some(e=>!seen.has(e?.fields.name.value)),
   sourceRisk:indices.some(i=>docs[i].kind!=='text')};
 delete flags.reviewRequired;
 const rank=0-sum(Object.values(flags),v=>v);
 const target=row.edges.find(x=>x.startsWith(focus+':'))?.slice(3)??abstain;
 return {family:row.family,target,rank,flags,tie:sha('606/'+row.id),history,neural,hybrid:agrees?history:abstain};
}
const original=evalRows.map(probe),training=dev.map(probe);
const sorted=(data,m)=>data.filter(r=>r[m]!==abstain).sort((a,b)=>b.rank-a.rank||a.tie.localeCompare(b.tie));
const calibrate=(data,m)=>fit(sorted(data,m).map(r=>({...r,value:r[m]})));
const estimate=(model,x)=>{
 const bin=model.findLast(g=>g.low<=x)??model[0];
 return bin.hits/bin.n;
};
const historical=JSON.parse(read('../phase5/results.json')).results;
const k=Math.min(...methods.map(m=>sorted(original,m).length));
const out={version:'reliability-1',seed:606,matched:k,methods:{},perturbations:{}};
for(const m of methods){
 const accepted=sorted(original,m),model=calibrate(training,m);
 const wrong=r=>r[m]!==r.target;
 const errors=sum(accepted,wrong);
 const falseAccept=sum(accepted,r=>r.target===abstain);
 const falseReject=sum(original,r=>r.target!==abstain&&r[m]===abstain);
 assert.deepEqual([accepted.length,errors,falseAccept,falseReject],[historical[m].accepted,historical[m].incorrect,historical[m].falseAccept,historical[m].abstainedPositive]);
 const byFamily=[...new Set(training.map(r=>r.family))].map(f=>calibrate(training.filter(r=>r.family!==f),m));
 const bins=model.map(g=>({estimate:g.hits/g.n,n:0,correct:0}));
 const curve=[];
 let err=0;
 accepted.forEach((r,i)=>{
   err+=Number(wrong(r));
   const bin=bins.find(b=>b.estimate===estimate(model,r.rank));
   bin.n++;bin.correct+=Number(!wrong(r));
   if(r.rank!==accepted[i+1]?.rank)curve.push({threshold:r.rank,n:i+1,wrong:err,coverage:(i+1)/original.length,risk:err/(i+1)});
 });
 const spread=accepted.map(r=>byFamily.map(b=>estimate(b,r.rank)));
 const matchedErrors=sum(accepted.slice(0,k),wrong);
 out.methods[m]={n:original.length,accepted:accepted.length,errors,falseAccept,falseReject,matchedErrors,matchedRisk:matchedErrors/k,
   brier:sum(accepted,r=>(estimate(model,r.rank)-Number(!wrong(r)))**2)/accepted.length,
   ece:sum(bins,b=>Math.abs(b.correct-b.estimate*b.n))/accepted.length,bins,curve,model,
   leaveFamilyOutMaxRange:Math.max(...spread.map(s=>Math.max(...s)-Math.min(...s)))};
}
for(const mode of ['unfamiliar','ocr','missing-date','spelling']){
 const changed=evalRows.map(row=>{
   const r=structuredClone(row),i=Number(r.focus[1])-1,d=r.docs[i];
   const name=r.events.find(e=>e[0]===d.id)?.[1];
   if(mode==='ocr')d.kind='ocr';
   if(mode==='missing-date')d.date=null;
   if(mode==='unfamiliar'&&name)for(const x of r.docs)x.text=x.text.replace(name,'Zyphorane');
   if(mode==='spelling'&&name)d.text=d.text.replace(name,name.slice(0,-1)+'q');
   return probe(r);
 });
 out.perturbations[mode]={methods:{}};
 const item=out.perturbations[mode];
 item.rankChanges=changed.filter((r,i)=>r.rank!==original[i].rank).length;
 for(const m of methods)item.methods[m]={accepted:sorted(changed,m).length,decisionChanges:changed.filter((r,i)=>r[m]!==original[i][m]).length};
}
const dest=new URL('selective.json',import.meta.url);
if(process.argv.includes('--record'))writeFileSync(dest,JSON.stringify(out,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(out,JSON.parse(readFileSync(dest)));
console.log('Selective replay',k);
