import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import {associate} from '../../dist/longitudinal/association.js';
import {reconstruct} from '../../dist/longitudinal/layout.js';
import {extend} from '../../platform/history.mjs';

const path=f=>new URL(f,import.meta.url);
const layouts=JSON.parse(readFileSync(path('layouts.json')));
const read=f=>JSON.parse(readFileSync(path(f)));
function distance(a,b){
 let prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=0;i<a.length;i++){
   const next=[i+1];
   for(let j=0;j<b.length;j++)next.push(Math.min(prev[j+1]+1,next[j]+1,prev[j]+Number(a[i]!==b[j])));
   prev=next;
 }
 return prev[b.length];
}
const area=b=>(b.x1-b.x0)*(b.y1-b.y0);
function iou(a,b){
 const inter=Math.max(0,Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0))*Math.max(0,Math.min(a.y1,b.y1)-Math.max(a.y0,b.y0));
 return inter/(area(a)+area(b)-inter);
}
const pair=/^Start ([a-zA-Z-]+) (\d+(?:\.\d+)? (?:mg|mcg|ml|g))$/;
function measure(expected,lines,guard){
 const text=lines.map(l=>l.text).join('\n'),ref=expected.map(r=>r.text).join('\n');
 const s={chars:ref.length,edits:distance(ref,text),words:ref.split(/\s+/).length,wordEdits:distance(ref.split(/\s+/),text.split(/\s+/)),
   rows:expected.length,exact:0,names:0,numeric:0,iou:0,ordered:0,pairs:0,accepted:0,right:0,wrong:0,holds:0};
 const claimed=new Set(),order=[];
 for(const [i,r] of expected.entries()){
   s.exact+=Number(lines[i]?.text===r.text);
   const match=lines.map((l,index)=>({l,index,score:l.bbox?iou(l.bbox,r.bbox):0}))
     .filter(x=>x.score>0&&!claimed.has(x.index)).sort((a,b)=>b.score-a.score)[0];
   if(!match)continue;
   const {l,index,score}=match;
   claimed.add(index);s.iou+=score;
   s.ordered+=order.filter(x=>x<index).length;s.pairs+=order.length;order.push(index);
   s.names+=Number(l.text.split(' ').includes(r.name));
   s.numeric+=Number(l.text.match(/\b\d+(?:\.\d+)? (?:mg|mcg|ml|g)\b/)?.[0]===r.dose);
   const m=pair.exec(l.text);
   if(!m||guard&&(!l.layout||l.layout.reasons.length))continue;
   s.accepted++;
   if(m[1]!==r.name||m[2]!==r.dose){s.wrong++;continue}
   s.right++;
   // Counterfactual after transcription confirmation only. Never update operational evidence.
   const graph=extend(null,[{id:'a',date:'2030-01-01',text:l.text+'.'},
     {id:'b',date:'2030-01-02',text:'Hold '+r.name+'.'}]);
   s.holds+=Number(graph.links.some(p=>p.type==='holds'));
 }
 // Extraneous predictions count against precision.
 for(const [i,l] of lines.entries())if(!claimed.has(i)&&pair.test(l.text)&&(!guard||l.layout&&!l.layout.reasons.length)){
    s.wrong++;s.accepted++;
 }
 s.abstained=s.rows-(s.accepted-lines.filter((l,i)=>!claimed.has(i)&&pair.test(l.text)&&(!guard||l.layout&&!l.layout.reasons.length)).length);
 return s;
}
const record=process.argv[2]==='--capture';
const pages=record?Object.entries(layouts).flatMap(([split,set])=>set.map(([kind])=>{
 const r=JSON.parse(readFileSync(join(process.argv[3],kind+'.json')));
 assert.equal(r.kind,kind);assert.equal(r.split,split);return r;
})):read('observations.json');
const results={development:{},evaluation:{},pages:{}};
for(const r of pages){
 const {lines,transform,expected,split,kind}=r;
 const probe=reconstruct(lines,transform,'columns');
 const auto=reconstruct(lines,transform,probe.possibleTable?'table':probe.aligned?'columns':'original');
 const candidates={legacy:auto.lines,geometry:associate(lines,transform).lines,fast:associate(r.native,transform).lines};
 const row=results.pages[kind]={};
 for(const [method,output] of Object.entries(candidates)){
   const s=row[method]=measure(expected,output,method!=='legacy');
   const totals=results[split][method]??={};
   for(const [k,n] of Object.entries(s))totals[k]=(totals[k]??0)+n;
 }
}
if(record){
 writeFileSync(path('observations.json'),JSON.stringify(pages)+'\n',{flag:'wx'});
 writeFileSync(path('ocr.json'),JSON.stringify(results,null,2)+'\n',{flag:'wx'});
}else assert.deepEqual(results,read('ocr.json'));
console.log('OCR replay',results.evaluation);
