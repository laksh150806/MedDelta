import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import {buildGraph} from '../../dist/longitudinal/graph.js';
import {bounds,compareBounds} from '../../dist/longitudinal/time.js';
import {extend,version} from '../../platform/history.mjs';
import {loadTagger} from '../../dist/hybrid/transformer.js';

const path=s=>new URL(s,import.meta.url);
const read=s=>readFileSync(path(s));
const sha=s=>createHash('sha256').update(s).digest('hex');
const manifest=JSON.parse(read('manifest.json'));
function load(split){
  const file=split+'.jsonl',bytes=read(file);
  if(sha(bytes)!==manifest.sha256[file])throw Error('Dataset drift');
  return bytes.toString().trim().split('\n').map(JSON.parse);
}
const tagger=await loadTagger(read('../../dist/hybrid/token-model.json'));
export const methods=['inherited','history','neural','hybrid'];
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const sum=(rows,fn)=>rows.reduce((a,r)=>a+Number(fn(r)),0);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function neural(docs){
  const events=[],links=[];
  for(const d of docs){
    for(const fields of tagger.predict(d.text).mentions){
      if(!fields.name||!fields.action)continue;
      const support={documentId:d.id,start:0,end:d.text.length,text:d.text};
      const time={order:bounds(d.date)};
      const e={support,fields,time};
      // Weak document-order decoder. No historical grammar features.
      const last=events.findLast(x=>x.fields.name.value===fields.name.value);
      if(last&&compareBounds(last.time.order,time.order)==='before'){
        const a=last.fields.action.value,b=fields.action.value;
        const inactive=['hold','stop'].includes(a);
        const type=inactive?(b==='restart'?'restarts':null):({stop:'stops',hold:'holds'})[b];
        if(type)links.push({type,support:[last.support,support]});
      }
      events.push(e);
    }
  }
  return {events,links};
}
function predict(r,method,seed){
  const {docs,focus}=r;
  const graph=method==='neural'?neural(docs):method==='inherited'?buildGraph(docs):extend(null,docs);
  const tuple=e=>[e.support.documentId,e.fields.name.value,e.fields.name.start,e.fields.action?.value??'listed'];
  const corroboration=method==='hybrid'?neural(docs).events.map(tuple):null;
  const nodes=graph.events.filter(e=>!corroboration||corroboration.some(t=>equal(t,tuple(e))));
  const links=graph.links.filter(p=>p.type!=='withhold'&&p.support.every(s=>nodes.some(e=>e.support.documentId===s.documentId)));
  const edges=links.map(p=>p.support.map(s=>s.documentId).join('')+':'+p.type).sort();
  const label=list=>list.find(k=>k.startsWith(focus+':'))?.slice(3)??'withhold';
  const pair=[...focus].map(i=>nodes.find(e=>e.support.documentId===i));
  const evidence=sum(pair,e=>!!e?.fields.action);
  const identity=Number(pair.every(e=>e&&e.fields.name.value===pair[0].fields.name.value&&e.fields.name.value.length>=4));
  const temporal=sum(pair,e=>e?.time.order?.precision==='day')+sum(pair,e=>!!e?.time.effective);
  const ocr=sum([...focus],i=>docs[i-1].kind!=='text');
  const quality={evidence,identity,temporal,ocr};
  const references=links.flatMap(l=>l.support);
  const citations=references.filter(s=>docs[s.documentId-1].text.slice(s.start,s.end)===s.text).length;
  const matches=(pred,gold)=>[pred.length,gold.length,sum(pred,x=>gold.some(y=>equal(x,y)))];
  const conflicts=list=>list.filter(k=>k.endsWith(':contradicts'));
  return {id:r.id,family:r.family,target:label(r.edges),value:label(edges),quality,
    rank:evidence+identity+temporal+ocr,tie:sha(seed+'/'+r.id),
    exactNodes:equal(nodes.map(tuple),r.events),exactEdges:equal(edges,r.edges),
    events:matches(nodes.map(tuple),r.events),edges:matches(edges,r.edges),conflicts:matches(conflicts(edges),conflicts(r.edges)),
    ordered:matches(edges.map(k=>k.slice(0,2)),r.edges.map(k=>k.slice(0,2))),
    citations,total:references.length};
}
const covered=r=>r.value!=='withhold';
const correct=r=>r.target===r.value;
const ordered=rows=>rows.filter(covered).sort((a,b)=>b.rank-a.rank||(a.tie<b.tie?-1:1));
// Pool adjacent violators on distinct score levels with sample weights.
export function fit(rows){
  const groups=[];
  for(const r of ordered(rows).reverse()){
    groups.push({low:r.rank,high:r.rank,n:1,hits:Number(correct(r))});
    while(groups.length>=2){
      const b=groups.at(-1),a=groups.at(-2);
      if(a.high<b.low&&a.hits/a.n<b.hits/b.n)break;
      groups.splice(-2,2,{low:a.low,high:b.high,n:a.n+b.n,hits:a.hits+b.hits});
    }
  }
  return groups;
}
function reliability(rows,fit){
  const bins=fit.map(g=>({estimate:g.hits/g.n,n:0,hits:0}));
  let loss=0;
  for(const r of rows){
    const b=bins[Math.max(0,fit.findLastIndex(g=>r.rank>=g.low))];
    if(!b)return null;
    b.n++;b.hits+=Number(correct(r));loss+=(b.estimate-Number(correct(r)))**2;
  }
  return rows.length?{brier:loss/rows.length,ece:sum(bins,b=>Math.abs(b.n*b.estimate-b.hits))/rows.length,bins}:null;
}
export function summarize(rows,fit){
  const keep=ordered(rows),n=rows.length,positive=sum(rows,r=>r.target!=='withhold');
  const wrong=keep.filter(r=>!correct(r)),falseAccept=sum(wrong,r=>r.target==='withhold');
  const positiveCorrect=keep.length-wrong.length,wrongPositive=wrong.length-falseAccept;
  const abstainedPositive=positive-positiveCorrect-wrongPositive,matrix={};
  for(const r of rows){
    const line=matrix[r.target]??={};
    line[r.value]=(line[r.value]??0)+1;
  }
  const micro=k=>{
    const [predicted,gold,hits]=[0,1,2].map(i=>sum(rows,r=>r[k][i]));
    return {predicted,gold,hits,precision:predicted?hits/predicted:null,recall:gold?hits/gold:null};
  };
  let errors=0;
  return {n,positive,positiveCorrect,wrongPositive,abstainedPositive,missed:positive-positiveCorrect,
    positiveAccuracy:positive?positiveCorrect/positive:null,exact:sum(rows,correct),accepted:keep.length,
    abstained:n-keep.length,coverage:keep.length/n,incorrect:wrong.length,falseAccept,
    risk:keep.length?wrong.length/keep.length:null,matrix,
    nodeExact:sum(rows,r=>r.exactNodes),edgeExact:sum(rows,r=>r.exactEdges),events:micro('events'),
    edges:micro('edges'),contradictions:micro('conflicts'),ordering:micro('ordered'),
    validCitations:sum(rows,r=>r.citations),citations:sum(rows,r=>r.total),
    fit,reliability:reliability(keep,fit),
    curve:keep.map((r,i)=>{errors+=Number(!correct(r));return [i+1,errors,r.rank]}),
    errors:rows.filter(r=>!correct(r)).map(r=>[r.id,r.target,r.value,r.quality])};
}
function at(rows,k){
  const keep=new Set(ordered(rows).slice(0,k).map(r=>r.id));
  return rows.map(r=>keep.has(r.id)?r:{...r,value:'withhold'});
}
function paired(rows,base,seed){
  const families=new Map();
  rows.forEach((r,i)=>{
    if(r.id!==base[i].id)throw Error('Pair mismatch');
    if(!families.has(r.family))families.set(r.family,[]);
    families.get(r.family).push(Number(correct(r))-Number(correct(base[i])));
  });
  const values=[...families.values()].map(mean);
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const draws=Array.from({length:2000},()=>mean(values.map(()=>values[Math.floor(rng()*values.length)]))).sort((a,b)=>a-b);
  return {delta:mean(values),lower:draws[49],upper:draws[1949]};
}
export function study(split='challenge',selection='all',seed=506){
  if(!['challenge','development'].includes(split)||!['all',...methods].includes(selection)||!Number.isInteger(seed)||seed<0||seed>2147483647)throw Error('Invalid configuration');
  const config={split,selection,seed,version,dataset:manifest.version,hash:manifest.sha256[split+'.jsonl'],model:tagger.version,
    software:sha(['evaluate.mjs','../../platform/history.mjs','../../dist/longitudinal/graph.js','../../dist/hybrid/token-model.json'].map(f=>sha(read(f))).join(''))};
  const profiles={},scores={},results={};
  const dev=load('development'),data=load(split);
  for(const m of selection==='all'?methods:[selection]){
    const fitDev=fit(dev.map(r=>predict(r,m,seed)));
    const start=performance.now(),cpu=process.cpuUsage();
    const rows=scores[m]=data.map(r=>predict(r,m,seed));
    const ms=performance.now()-start,used=process.cpuUsage(cpu);
    profiles[m]={ms,msPerHistory:ms/data.length,cpuMs:(used.user+used.system)/1000,peakKiB:process.resourceUsage().maxRSS};
    results[m]=summarize(rows,fitDev);
  }
  const matched={},k=Math.min(...Object.values(results).map(s=>s.accepted));
  for(const [m,rows] of Object.entries(scores)){
    const limited=at(rows,k);
    const errors=sum(limited,r=>covered(r)&&!correct(r));
    matched[m]={k,errors,risk:k?errors/k:null,exact:sum(limited,correct)};
    if(scores.inherited){
      results[m].paired=paired(rows,scores.inherited,seed);
      matched[m].paired=paired(limited,at(scores.inherited,k),seed);
    }
  }
  return {report:{config,configHash:sha(JSON.stringify(config)),results,matched},
    profile:{node:process.version,cpu:os.cpus()[0].model,arch:os.arch(),platform:os.platform(),profiles}};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const {report,profile}=study();
  const bytes=JSON.stringify(report)+'\n';
  if(process.argv.includes('--record')){
    writeFileSync(path('results.json'),bytes,{flag:'wx'});
    writeFileSync(path('profile.json'),JSON.stringify(profile,null,2)+'\n',{flag:'wx'});
  }else if(bytes!==String(read('results.json')))throw Error('Phase 5 replay mismatch');
  console.log('chains-1 verified',report.configHash);
}
