import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {isDeepStrictEqual as equal} from 'node:util';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {methods} from '../nlp/methods.mjs';
import {score} from '../nlp/metrics.mjs';
import {load} from '../nlp/runner.mjs';
import {loadTagger} from '../../dist/hybrid/transformer.js';
import {constrained,corroborate} from '../../dist/hybrid/proposals.js';
import {candidates} from '../../dist/hybrid/identity.js';
import {validateMentions} from '../../dist/nlp/schema.js';

const read=file=>readFileSync(new URL(file,import.meta.url));
const hash=file=>createHash('sha256').update(read(file)).digest('hex');
const json=file=>JSON.parse(read(file));
const trace=json('qwen-trace.json');
const manifest=json('challenge/manifest.json');
for(const [file,sha] of Object.entries(manifest.files)) {
  if(hash('challenge/'+file)!==sha) throw new Error('Challenge drift');
}
if(hash('generate.py')!==trace.script || trace.source!==manifest.files['challenge.jsonl'])throw new Error('Generation drift');
const rows=String(read('challenge/challenge.jsonl')).trim().split('\n').map(JSON.parse);
for(const r of rows)validateMentions(r.text,r.gold);
const tagger=await loadTagger(read('../../dist/hybrid/token-model.json'));
const neural=text=>tagger.predict(text).mentions;
const {strict,linear,clauses,trigram}=methods(load('development'));
const systems={strict,linear,clauses,trigram,neural,constrained,
  namesOnly:t=>corroborate(t,neural(t),{namesOnly:true}),
  hybrid:t=>corroborate(t,neural(t))};

function profile(name) {
  const predict=systems[name];
  for(const r of rows)predict(r.text);
  const times=[];
  for(let i=0;i<5;i++)for(const row of rows) {
    const start=performance.now(); predict(row.text);
    times.push(performance.now()-start);
  }
  times.sort((a,b)=>a-b);
  return {n:times.length,medianUs:times[960]*1000,p95Us:times[1823]*1000,
    throughput:1000*times.length/times.reduce((a,b)=>a+b,0),peakRssKiB:process.resourceUsage().maxRSS};
}

// Adapt only unambiguous, literal strings. Model text is never evaluated or
// displayed. Repetitions cannot be disambiguated safely by this adapter.
function adapt(text,copies) {
  if(!Array.isArray(copies))return null;
  const cues={start:'start',continue:'continue',stop:'stop',change:'change',hold:'hold',restart:'restart',
    resume:'restart',initiate:'start',maintain:'continue',discontinue:'stop',cease:'stop',taper:'change',increase:'change'};
  const output=[];
  for(const row of copies){
    const fields={};
    for(const [key,raw] of Object.entries(row)){
      if(typeof raw!=='string'||!raw.trim()||text.indexOf(raw)<0||text.indexOf(raw)!==text.lastIndexOf(raw))return null;
      const start=text.indexOf(raw);
      const value=key==='action'?cues[raw.toLowerCase()]:raw;
      fields[key]={start,end:start+raw.length,value};
    }
    output.push(fields);
  }
  try{validateMentions(text,output);}catch{return null;}
  return output;
}
function measure(data,predict) {
  const outputs=new Map(data.map(r=>[r.text,predict(r.text)]));
  if(outputs.size!==data.length)throw new Error('Duplicate text');
  const r=score(data,t=>outputs.get(t));
  let wrongName=0,ungrounded=0,fieldErrors=0,fieldTotal=0;
  const byFamily={};
  for(const row of data){
    const pred=outputs.get(row.text);
    if(pred.some(m=>!row.gold.some(g=>equal(m.name,g.name))))wrongName++;
    if(pred.some(m=>row.text.slice(m.name.start,m.name.end)!==m.name.value))ungrounded++;
    for(const m of pred) {
      const g=row.gold.find(g=>equal(m.name,g.name));
      for(const [k,v] of Object.entries(m)) {
        fieldTotal++;
        if(!equal(v,g?.[k]))fieldErrors++;
      }
    }
    const f=byFamily[row.family]??={n:0,covered:0,exact:0,unsupported:0};
    f.n++;
    f.covered+=Number(pred.length>0);
    f.exact+=Number(equal(row.gold,pred));
    f.unsupported+=score([row],()=>pred).unsupported.correct;
  }
  return {...r,wrongName,ungrounded,fieldErrors,fieldTotal,byFamily};
}

function paired(left,right) {
  const families=Object.keys(left.byFamily);
  let seed=730;
  const pick=()=>families[Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296*families.length)];
  const out={};
  for(const key of ['exact','covered','unsupported']){
    const difference=sample=>sample.reduce((sum,f)=>sum+(left.byFamily[f][key]-right.byFamily[f][key])/left.byFamily[f].n,0)/sample.length;
    const draws=Array.from({length:4000},()=>difference(families.map(pick))).sort((a,b)=>a-b);
    out[key]={delta:difference(families),interval:[draws[99],draws[3899]]};
  }
  return out;
}

// Reuse the Phase 2 probe reference format without changing that runner.
const lines = String(read('../nlp/stress.txt')).trim().split('\n').filter(s=>!s.startsWith('#'));
const probes = lines.map((line,i) => {
  let text = '', pos = 0;
  const gold = [];
  if (line.startsWith('!')) text = line.slice(1);
  else {
    for (const m of line.matchAll(/\[(\w+)(?:=(\w+))?\|([^\]]+)\]/g)) {
      const [,key,label,raw] = m;
      text += line.slice(pos,m.index);
      if (!gold.length || key === 'action' && gold.at(-1).action) gold.push({});
      gold.at(-1)[key] = {start:text.length,end:text.length+raw.length,value:label??raw};
      text += raw;
      pos = m.index + m[0].length;
    }
    text += line.slice(pos);
  }
  validateMentions(text,gold);
  return {id:i+1,category:'stress',gold,text};
});

function study(){
  const results={},pilot={},stress={};
  const subset=rows.filter(r=>r.id.endsWith('-1'));
  const qwen=new Map();
  let invalid=0,rawUnmatchedName=0;
  for(const r of subset){
    const copies=trace.outputs.find(o=>o.id===r.id).copies;
    const mapped=adapt(r.text,copies);
    if(!mapped)invalid++;
    if(copies?.some(c=>!r.gold.some(m=>m.name.value===c.name)))rawUnmatchedName++;
    qwen.set(r.text,mapped??[]);
  }
  for(const [name,fn] of Object.entries(systems)){
    results[name]=measure(rows,fn);
    pilot[name]=measure(subset,fn);
    stress[name]=score(probes,fn);
  }
  pilot.qwen={...measure(subset,t=>qwen.get(t)),invalid,rawUnmatchedName};
  const identity=json('identity.json').map(([name,strength,form,target])=>{
    const r=candidates(name,{strength,form});
    return {name,target,top:r.options[0]?.id??null,suggestion:r.suggestion,confirmed:r.confirmedId};
  });
  const files=['study.mjs','challenge/manifest.json','qwen-trace.json','identity.json','train.py','../nlp/stress.txt','../nlp/methods.mjs','../nlp/metrics.mjs',
    ...['identity.js','proposals.js','transformer.js','token-model.json'].map(f=>'../../dist/hybrid/'+f)];
  return {id:'p3-study-1',manifest,files:Object.fromEntries(files.map(f=>[f,hash(f)])),
    results,pilot,stress,identity,paired:Object.fromEntries(['neural','clauses','constrained','namesOnly'].map(n=>[n,paired(results.hybrid,results[n])]))};
}

if(process.argv[2]==='--one') console.log(JSON.stringify(profile(process.argv[3])));
else if(process.argv[2]==='--profile') {
  const measured=Object.fromEntries(Object.keys(systems).map(n=>[n,JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),'--one',n]))]));
  console.log(JSON.stringify({node:process.version,measured},null,2));
} else {
  const data=study();
  const output=JSON.stringify(data,null,2)+'\n';
  if(process.argv.includes('--check')){
    if(read('study.json').toString()!==output)throw new Error('Study drift');
  }else writeFileSync(new URL('study.json',import.meta.url),output);
  for(const [key,r] of Object.entries(data.results))console.log(key,r.exact.correct,r.wrongCovered,r.unsupported);
}
