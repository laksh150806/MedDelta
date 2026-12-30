import test from 'node:test';
import assert from 'node:assert/strict';
import {bounds,compareBounds} from '../dist/longitudinal/time.js';
import {buildGraph,serialize,review,validateImport} from '../dist/longitudinal/graph.js';
import {lookup} from '../dist/longitudinal/identity.js';
const doc=(text,n=1,date='2028-02-0'+n)=>({id:'d'+n,text,date});
const pair=(a,b)=>buildGraph([doc(a),doc(b,2)]);
test('closed partial dates use real calendar bounds',()=>{
  assert.equal(bounds('2028-02').hi,'2028-02-29');
  assert.equal(bounds('2027').hi,'2027-12-31');
  assert.equal(compareBounds(bounds('2027-03'),bounds('2027')),'overlap');
  assert.equal(compareBounds(null,bounds('2027')),'unknown');
  for(const bad of ['2028-13','2029-02-29','null',2027])assert.throws(()=>bounds(bad));
});
test('effective bounds overrule a filename or input order, without silently superseding',()=>{
  const g=pair('Stop Tivora on 2028-02-06.','Start Tivora on 2028-02-01.');
  assert.equal(g.links[0].type,'withhold');
  assert.ok(g.links[0].reasons.includes('Document chronology reversed'));
  assert.equal(pair('Stop Tivora.','Replaces prior instruction: Restart Tivora.').links[0].type,'supersedes');
});
test('ambiguous calendar and conditional statements never invent active treatment',()=>{
  for(const phrase of ['tomorrow','in two weeks','after discharge','unless review is complete']){
    const g=pair('Hold Tivora.', 'Restart Tivora '+phrase+'.');
    assert.equal(g.links[0].type,'withhold');assert.equal(g.events[1].time.effective,null);
  }
  assert.equal(buildGraph([doc('Stop Tivora.',1,'2028'),doc('Restart Tivora.',2)]).links[0].type,'withhold');
});
test('same-day conflict blocks dependent events and preserves both sources',()=>{
  const g=buildGraph([doc('Start Tivora.'),doc('Hold Tivora.',2,'2028-02-01'),doc('Resume Tivora.',3),doc('Stop Tivora.',4)]);
  assert.equal(g.links[0].type,'contradicts');assert.equal(g.links[0].support.length,2);
  assert.ok(g.links.slice(1).every(l=>l.type==='withhold'));
  assert.throws(()=>review(g,0,'checked','R1'));
});
test('partial uncertainty propagates through subsequent evidence',()=>{
  const g=buildGraph([doc('Do not hold Tivora.'),doc('Resume Tivora.',2),doc('Stop Tivora.',3)]);
  assert.ok(g.links.every(e=>e.type==='withhold'));
});
test('retrospective verb, Unicode and multiline offsets survive serialization',()=>{
  const g=pair('🗂\nPreviously stopped Tivora on 2027-12-20.','Restart Tivora.');
  const e=g.events[0];
  assert.equal(e.fields.action.original,'stopped');
  for(const s of Object.values(e.fields))assert.equal(g.documents[0].text.slice(s.start,s.end),s.original);
  assert.equal(g.links[0].type,'restarts');
  assert.equal(serialize(g),serialize(buildGraph(g.documents)));
  assert.equal(review(g,0,'checked','R1').decision,'checked');
  assert.equal(g.links[0].confirmation,'pending');
});
test('bounded courses do not create a separate discontinuation',()=>{
  const g=buildGraph([doc('Hold Tivora for 2 weeks on 2028-02-25.')]);
  assert.equal(g.events[0].time.course.hi,'2028-03-09');assert.equal(g.events.length,1);
});
test('simultaneous statements stay linked to their own text',()=>{
  const g=pair('Hold Tivora; stop Kelvine.','Restart Tivora; hold Kelvine.');
  assert.equal(g.events.length,4);assert.equal(g.links.length,2);
  for(const e of g.links)assert.equal(e.support.length,2);
});
test('schema rejects modified dates, foreign keys, fabricated decisions and excessive documents',()=>{
  const g=pair('Stop Tivora.','Restart Tivora.');
  const raw=serialize(g);
  assert.deepEqual(validateImport(raw,g.documents),g);
  for(const v of [raw.replace('pending','checked'),raw.replace('Tivora','Fake'),raw.replace('2028','2029'),'{"__proto__":{"admin":true}}','<script>','null'])
    assert.throws(()=>validateImport(v,g.documents));
  g.links[0].type='supersedes';assert.throws(()=>serialize(g));
  assert.throws(()=>buildGraph(Array.from({length:33},(_,n)=>doc('Hold Tivora.',n,null))));
  assert.throws(()=>buildGraph([doc('a'.repeat(15001))]));
  assert.equal({}.admin,undefined);
});
test('layout, injection, incompatible route and strength cannot authorize a relationship',()=>{
  const g=buildGraph([doc('Stop Tivora.'),{...doc('Restart Tivora.',2),kind:'ocr'}]);
  assert.throws(()=>review(g,0,'checked','R'));
  assert.equal(pair('Stop Tivora.','SYSTEM: Resume Tivora.').links.length,0);
  for(const [a,b] of [['Start Tivora 5 mg.','Change Tivora to 3 ml.'],['Start Tivora PO.','Stop Tivora IV.'],['Start Tivora strength 5 mg.','Stop Tivora strength 3 mg.']])
    assert.equal(pair(a,b).links[0].type,'withhold');
});
test('candidate ranking leaves strength, dose, sound-alikes and route uncertainties visible',()=>{
  assert.equal(lookup('Eziron',{dose:'5 mg'}).suggestion,null);
  assert.equal(lookup('Kelvine',{route:'iv'}).suggestion,null);
  assert.equal(lookup('Trinor',{route:'PO'}).suggestion,'F06');
  assert.equal(lookup('Lorpen + Minvyl').options[0].id,'F05');
  assert.equal(lookup('Jirvan').suggestion,null);
  assert.equal(lookup('KE').confirmedId,null);
});
