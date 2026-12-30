import test from 'node:test';
import assert from 'node:assert/strict';
import {extend,query,changes,checkOrder} from '../platform/history.mjs';
const d=(id,text,date='2030-01-0'+id)=>({id:String(id),text,date});
const docs=[d(1,'Start Meravo.\nStart Calrex.'),d(2,'Hold Meravo.'),d(3,'Restart Meravo.')];
test('Appending preserves unrelated evidence and queries cross-source dependencies',()=>{
  const g=extend(null,docs),next=extend(g,[d(4,'Stop Calrex.')]);
  assert.deepEqual(next,extend(null,next.documents));
  assert.equal(changes(g,next).retired.length,0);
  assert.equal(query(next,{medication:'meravo'}).relationships.length,3);
  assert.equal(query(next,{source:'4'}).relationships[0].type,'stops');
  assert.equal(query(next,{dependency:'3:8'}).explicit.length,3);
  assert.equal(query(next,{start:'2030-01-03'}).matched.length,2);
  const edge=g.links.find(p=>p.type==='holds');
  assert.equal(query(next,{status:'checked'},[{id:edge.id,decision:'checked'}]).relationships.length,1);
});
test('Conflicts retire approvals and propagate uncertainty with source references',()=>{
  const g=extend(null,docs),next=extend(g,[d(4,'Stop Meravo.',docs[0].date)]);
  assert.equal(query(next,{contradictions:true}).relationships.length,1);
  assert.ok(changes(g,next).retired.includes(g.links.find(p=>p.type==='restarts').id));
  assert.ok(next.links.every(p=>p.dependencies.length&&p.type!=='restarts'));
  assert.throws(()=>extend(g,docs));
});
test('Partial bounds keep alternative orders, cycles fail closed',()=>{
  const g=extend(null,[...docs,d(4,'Stop Meravo.','2030')]);
  assert.ok(g.links.some(l=>l.alternatives?.length>1));
  const [a,b,c]=g.events.map(e=>e.id);
  assert.throws(()=>checkOrder(g.events,[[a,b],[b,c],[c,a]]),/cycle/);
  assert.throws(()=>checkOrder(g.events,[[a,'missing']]));
});
