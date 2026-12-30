import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sections,reconstruct} from '../dist/longitudinal/layout.js';
import {geometry} from '../dist/scan.js';
const box=(x,y)=>({x0:x,y0:y,x1:x+80,y1:y+24});
const lines=[['Norevo','0.5 mg'],['Zelve','2O mcg']].map(([name,dose],i)=>{
 const y=40+i*60;
 const words=[{text:name,bbox:box(40,y),confidence:97},{text:dose,bbox:box(550,y),confidence:68}];
 return {text:name+' '+dose,originalText:name+' '+dose,words,line:i+1,page:1,bbox:{...box(40,y),x1:630},confidence:91};
});
test('reading order splits wide word gaps and traces content to raw boxes',()=>{
 const before=structuredClone(lines);
 const out=reconstruct(lines,geometry(900,500,0),'columns');
 assert.equal(out.possibleTable,true);
 assert.deepEqual(out.lines.map(x=>x.text),['Norevo','Zelve','0.5 mg','2O mcg']);
 assert.deepEqual(out.lines[3].layout.cells[0].region,box(550,100));
 assert.deepEqual(lines,before);
});
test('table does not fix ambiguous amounts, minimum confidence and manual gates remain',()=>{
 const out=reconstruct(lines,geometry(900,500,0),'table');
 assert.equal(out.lines[0].confidence,68);
 assert.ok(out.lines[0].layout.association.startsWith('possible'));
 assert.equal(out.lines[1].layout.association,'unresolved');
 assert.equal(out.lines[1].text,'Zelve 2O mcg');
 assert.ok(out.lines.every(l=>l.layout.reviewRequired&&l.needsCloserLook));
});
test('missing geometry or nonmatching words never trigger speculative column splits',()=>{
 const out=reconstruct([{...lines[0],text:'different'}],geometry(900,500,0),'columns');
 assert.equal(out.applied,false);
 assert.equal(out.lines[0].text,'different');
 assert.throws(()=>reconstruct(lines,geometry(900,500,0),'unknown'));
});
test('continuations and repeated margins stay in the original records',()=>{
 const p=['Medication Dose','Review','Page 1','Continued'];
 const docs=[1,2].map(number=>({number,lines:p.map((text,line)=>({line,text}))}));
 const result=sections(docs);
 assert.equal(result.length,8);
 assert.deepEqual(result.slice(0,4).map(x=>x.role),['header','body','footer','continuation']);
 assert.ok(result.every(x=>x.repeated));
});
