import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const path=f=>new URL(f,import.meta.url);
const json=f=>JSON.parse(readFileSync(path(f+'.json')));
const pages=json('observations').filter(p=>p.split==='evaluation');
const data=json('ocr'),s=json('selective');
const clusters=Object.groupBy(pages,p=>p.kind.startsWith('book-')?'book':p.kind);
const groups=Object.values(clusters);
const sum=(xs,f)=>xs.reduce((a,b)=>a+f(b),0);
const result={groups:groups.length,seed:611,draws:4000,measurements:{},comparisons:{},reliability:{}};
for(const k of Object.keys(pages[0].measures)){
 const nums=pages.map(p=>p.measures[k]);
 result.measurements[k]={mean:sum(nums,x=>x)/nums.length,max:Math.max(...nums)};
}
for(const m of ['geometry','fast']){
 const diff=xs=>sum(xs,p=>data.pages[p.kind][m].right-data.pages[p.kind].legacy.right)/sum(xs,p=>p.expected.length);
 let seed=result.seed;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const samples=Array.from({length:result.draws},()=>diff(groups.flatMap(()=>groups[Math.floor(random()*groups.length)]))).sort((a,b)=>a-b);
 result.comparisons[m]={delta:diff(pages),low:samples[99],high:samples[3899]};
}
for(const [name,r] of Object.entries(s.methods)){
 result.reliability[name]=r.bins.filter(b=>b.n).map(b=>[b.estimate,b.correct/b.n,b.n]);
}
if(process.argv.includes('--record'))writeFileSync(path('summary.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
else assert.deepEqual(result,json('summary'));
console.log('Layout comparisons',result.comparisons);
