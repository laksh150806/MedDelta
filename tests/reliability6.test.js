import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {extend,checkOrder,query} from '../platform/history.mjs';
import {priorEvidence,barriers} from '../platform/context.mjs';
import {associate} from '../dist/longitudinal/association.js';
const d=(i,text,date='2031-03-'+String(i+1).padStart(2,'0'))=>({id:String(i),date,text});
test('All sixteen missed earlier holds have isolated prefix evidence and remain withheld',()=>{
 const rows=readFileSync('research/phase5/challenge.jsonl','utf8').trim().split('\n').map(JSON.parse);
 let n=0;
 for(const row of rows){
   const g=extend(null,row.docs);
   for(const link of g.links){
     const pair=link.support.map(s=>s.documentId).join('');
     if(link.type!=='withhold'||!row.edges.includes(pair+':holds'))continue;
     n++;
     const context=priorEvidence(g,link);
     assert.equal(context.prior.type,'holds');
     assert.equal(context.prior.confirmation,'pending');
     assert.equal(link.type,'withhold');
     assert.ok(barriers(g,link).dependent);
     assert.ok(!g.links.some(l=>l.id===context.prior.id));
   }
 }
 assert.equal(n,16);
});
test('Seeded histories with gaps, concurrent events, partial dates and conflicts are batch-equivalent',()=>{
 let seed=192;
 const pick=list=>list[(seed=(Math.imul(seed,1664525)+1013904223)>>>0)%list.length];
 const texts=['Start Meravo.','Hold Meravo.','Stop Meravo.','Restart Meravo.','Start Tervil.\nStop Meravo.',
 'Previously stopped Tervil.','Start Tervil 1 mg orally.','Hold Tervil topically.','Start Tervil strength 5 mg.',
 'Start Meravo + Tervil.','Hold Meravo if needed.','Start Meravo on 2031-01-02.','Stop Meravo on 2031-01-01.',
 'Start Meravi cream.','Stop Meravo yesterday.','Start Tervil 1 mcg.'];
 for(let i=0;i<50;i++){
   const docs=Array.from({length:5+i%24},(_,j)=>d(j,pick(texts),pick([undefined,undefined,undefined,'2031','2031-03',null,'2031-03-04'])));
   const g=extend(null,docs);
   let inc=null;
   for(let j=0;j<docs.length;j+=3)inc=extend(inc,docs.slice(j,j+3));
   assert.deepEqual(inc,g);
   for(const e of g.events)for(const f of Object.values(e.fields))
     assert.equal(docs[+e.support.documentId].text.slice(f.start,f.end),f.original);
   assert.ok(g.links.every(l=>!l.dependencies.length||['withhold','contradicts'].includes(l.type)));
 }
});
test('Unrelated additions never imply a stop or change a checked relationship',()=>{
 const g=extend(null,[d(0,'Start Meravo.'),d(1,'Hold Meravo.')]);
 const next=extend(g,Array.from({length:24},(_,j)=>d(j+2,'Start Calrex.')));
 assert.deepEqual(next.links.find(l=>l.id===g.links[0].id),g.links[0]);
 const q=query(next,{status:'checked'},[{id:g.links[0].id,decision:'checked'}]);
 assert.equal(q.relationships.length,1);assert.equal(q.relationships[0].type,'holds');
 assert.ok(!next.links.some(l=>l.type==='stops'));
});
test('Long cycle is rejected and absent date preserves alternatives',()=>{
 const g=extend(null,[d(0,'Start Meravo.'),d(1,'Hold Meravo.',null),d(2,'Restart Meravo.')]);
 assert.ok(g.links.some(l=>l.alternatives?.length===3));
 assert.throws(()=>checkOrder(g.events,g.events.map((e,i)=>[e.id,g.events[(i+1)%3].id])),/cycle/);
});
const pages=JSON.parse(readFileSync('research/phase6/observations.json'));
test('Geometric proposals preserve token multiset, source boxes, confidence and manual review',()=>{
 for(const r of pages){
   const a=associate(r.lines,r.transform);
   if(!a.applied)continue;
   const words=ls=>ls.flatMap(l=>l.words.map(w=>[w.text,w.confidence,w.bbox.x0,w.bbox.y0].join('/'))).sort();
   assert.deepEqual(words(a.lines),words(r.lines));
   for(const l of a.lines){
     assert.ok(l.layout.reviewRequired&&l.needsCloserLook&&l.layout.cells.every(c=>c.region));
     assert.equal(l.confidence,Math.min(...l.words.map(w=>w.confidence)));
   }
 }
});
test('Incomplete geometry retains original and pixel damage is never auto-corrected',()=>{
 const p=pages.find(r=>r.kind==='decimal');
 assert.equal(associate([{text:'uncertain'}],p.transform).applied,false);
 const original=JSON.stringify(p.lines);
 associate(p.lines,p.transform);
 assert.equal(JSON.stringify(p.lines),original);
});
