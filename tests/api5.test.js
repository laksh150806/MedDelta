import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {platform} from '../platform/main.mjs';
import {agreement} from '../platform/review.mjs';

async function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'lab5-')),s=platform(dir);
 await new Promise(r=>s.listen(0,'127.0.0.1',r));
 t.after(()=>{s.close();rmSync(dir,{recursive:true});});
 const origin='http://127.0.0.1:'+s.address().port;
 const admin=readFileSync(join(dir,'operator.token'),'utf8');
 const raw=(token,op,data={},headers={})=>fetch(origin+'/api/v1/'+op,{method:'POST',
    headers:{origin,authorization:'Bearer '+token,'content-type':'application/json',...headers},
    body:JSON.stringify(data)});
 const call=async(...args)=>{
   const r=await raw(...args);if(!r.ok)throw Error(String(r.status));
   return r.json();
 };
 const {token}=await call(admin,'create');
 const act=(op,data={})=>call(token,op,data);
 const grant=async(role,revision)=>(await act('grant',{role,revision})).result.token;
 return {admin,call,act,grant,raw,token};
}
const docs=['Start Meravo.','Hold Meravo.','Restart Meravo.'].map((text,i)=>({id:'d'+i,text,date:'2030-01-0'+(i+1)}));
test('Loopback API blocks forged origin, foreign roles, arbitrary paths, graph payloads and oversized input',async t=>{
 const {act,raw,token}=await fixture(t);
 for(const headers of [{origin:'https://example.com'},{'sec-fetch-site':'cross-site'},{'content-type':'text/plain'},{authorization:'Bearer x'}]){
   assert.ok(!(await raw(token,'view',{},headers)).ok);
 }
 assert.equal((await raw(token,'view',{text:'x'.repeat(400001)})).status,413);
 for(const id of ['../a',"' OR 1=1","<img>"])await assert.rejects(act('append',{revision:1,docs:[{...docs[0],id}]}));
 await assert.rejects(act('append',JSON.parse('{"revision":1,"docs":[],"__proto__":{"a":1}}')));
 await assert.rejects(act('append',{revision:1,docs,graph:{links:[]}}));
 assert.equal((await act('view')).revision,1);
});
test('Source-only import, decisions, queries, revision guards and retirement',async t=>{
 const {act}=await fixture(t);
 await act('append',{revision:1,docs});
 const q=await act('query',{filter:{source:'d1'}});
 const edge=q.relationships.find(p=>p.type==='restarts');
 await assert.rejects(act('decision',{revision:2,id:'fake',decision:'checked'}));
 await act('decision',{revision:2,id:edge.id,decision:'checked'});
 await assert.rejects(act('append',{revision:2,docs}));
 await act('append',{revision:3,docs:[{id:'more',date:docs[0].date,text:'Stop Meravo.'}]});
 assert.equal((await act('query',{filter:{status:'checked'}})).relationships.length,0);
 assert.equal((await act('view')).reviews[0].edge.type,'restarts');
});
test('Simulated roles, opaque case ids, independent locks and blinded third vote',async t=>{
 const {act,call,grant}=await fixture(t);
 const author=await grant('author',1);
 await call(author,'author',{revision:2,docs});
 const left=await grant('left',3),right=await grant('right',4),third=await grant('adjudicator',5);
 const view=k=>call(k,'view');
 const task=async k=>(await view(k)).tasks[0];
 for(const k of [left,right,third,author]){
   await assert.rejects(call(k,'query',{filter:{}}));
   await assert.rejects(call(k,'backup',{pass:'a fictional phrase'}));
   await assert.rejects(call(k,'grant',{revision:6,role:'right'}));
   assert.equal((await view(k)).runs,undefined);
 }
 await assert.rejects(call(author,'author',{revision:6,docs}));
 const a=await task(left),b=await task(right);
 assert.notEqual(a.id,b.id);assert.equal(await task(third),undefined);
 const vote={relation:'before',identity:'same',confidence:'low',reason:'simulated only',effort:60,
   spans:[{doc:'D1',start:0,end:5},{doc:'D2',start:0,end:4}]};
 const lock=(k,id,revision,op='lock')=>call(k,op,{...vote,id,revision});
 await assert.rejects(lock(left,b.id,6));
 await lock(left,a.id,6);await assert.rejects(lock(left,a.id,7));
 assert.ok(!JSON.stringify(await view(right)).includes(vote.reason));
 await lock(right,b.id,7);
 const c=await task(third);
 assert.equal(c.independent,undefined);
 await lock(third,c.id,8);
 assert.equal((await task(third)).independent.length,2);
 await lock(third,c.id,9,'adjudicate');
 await assert.rejects(lock(third,c.id,10,'adjudicate'));
 const result=(await act('view')).agreement;
 assert.equal(result.adjudicated,1);assert.equal(result.relation.kappa,null);
});
test('Cohen kappa handles marginal imbalance and missingness',()=>{
 const result=agreement([['a','a'],['b','b'],['a','b']].map(([a,b])=>({left:{relation:a},right:{relation:b}})).concat({}));
 assert.ok(Math.abs(result.relation.kappa-0.4)<1e-9);assert.equal(result.missing,1);
});
test('Experiment records persist with identical hashes and independent run ids',async t=>{
 const {act}=await fixture(t);
 for(const revision of [1,2])await act('experiment',{revision,split:'development',selection:'history',seed:5});
 const {runs}=await act('view');
 assert.notEqual(runs[0].id,runs[1].id);assert.deepEqual(runs[0].report,runs[1].report);
 await assert.rejects(act('experiment',{revision:3,split:'../outside',selection:'history',seed:5}));
});
