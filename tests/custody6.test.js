import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {storage} from '../platform/store.mjs';
import {service} from '../platform/service.mjs';
import {signed,hash,sealSources,packet,lock,adjudication,reference,release,deposit,recover} from '../research/phase6/custody.mjs';
const docs=['Start Meravo.','Hold Meravo.','Restart Meravo.'].map((text,i)=>({text,kind:'text',date:'2032-05-0'+(i+1)}));
function fixture(t){
 const dir=mkdtempSync(join(tmpdir(),'md6-'));
 let now=Date.now();
 const db=storage(dir,()=>now),call=service(db);
 t.after(()=>{db.close();rmSync(dir,{recursive:true});});
 const admin=readFileSync(join(dir,'operator.token'),'utf8');
 return {db,call,dir,admin,advance:()=>{now+=28800000;}};
}
test('Sealed simulation checks all signatures, exposure, final lock and prediction commitment',()=>{
 const keys={},secrets={};
 for(const role of ['author','left','right','adjudicator','predictor','custodian']){
   const {publicKey,privateKey}=generateKeyPairSync('ed25519');
   keys[role]=publicKey;secrets[role]=privateKey;
 }
 const bank={schema:'sources-1',provenance:'simulated',declaration:'fictional-original-no-exposure-no-conflict',cases:[
   {family:'demo1',docs,focus:[0,1]},{family:'demo2',docs:docs.map(d=>({...d,text:d.text.replace('Meravo','Tervil')})),focus:[1,2]}]};
 const source=signed(bank,secrets.author);
 const study=sealSources(source,keys,hash('practice only'));
 assert.throws(()=>sealSources(source,{...keys,right:keys.left},hash('practice only')));
 assert.throws(()=>sealSources(signed({...bank,declaration:'exposed'},secrets.author),keys,hash('practice only')));
 const left=packet(study,'left');
 assert.ok(!JSON.stringify(left).includes('family'));
 assert.ok(!packet(study,'right').tasks.some(t=>left.tasks.some(v=>v.id===t.id)));
 function vote(role,final=false){
   const p=packet(study,role);
   return signed({schema:final?'adjudicated-1':'judgment-1',packetHash:hash(p),
     declaration:final?'post-lock-adjudication':role==='predictor'?'frozen-pipeline':'independent-no-conflict-no-exposure',
     answers:p.tasks.map(t=>({id:t.id,label:t.focus[0]?'restarts':'holds',identity:'same',confidence:'low',seconds:10,evidence:[[0,4],[0,4]]}))},secrets[role]);
 }
 const predicted=vote('predictor'),final=vote('adjudicator',true);
 const entries={left:vote('left'),right:vote('right'),adjudicator:vote('adjudicator'),predictionCommitment:hash(predicted)};
 assert.throws(()=>lock(study,keys,{...entries,right:entries.left}));
 const receipt=signed(lock(study,keys,entries),secrets.custodian);
 assert.equal(adjudication(study,keys,entries,receipt).length,2);
 const changed=structuredClone(entries);
 changed.left.body.answers[0].label='stop';
 assert.throws(()=>adjudication(study,keys,changed,receipt));
 const seal=signed(reference(study,keys,entries,receipt,final),secrets.custodian);
 const score=(s,p)=>release(study,keys,entries,receipt,final,s,p);
 assert.throws(()=>score(receipt,predicted));assert.throws(()=>score(seal,entries.left));
 assert.equal(score(seal,predicted).provenance,'simulated');
 assert.equal(score(seal,predicted).exact,2);
});
test('External deposits are encrypted, digest checked and write-once',async t=>{
 const {dir}=fixture(t),pass='a simulation passphrase',payload={sample:docs};
 const receipt=await deposit(dir,'blind',payload,pass);
 assert.ok(!readFileSync(join(dir,'blind.mdx')).includes('Meravo'));
 await assert.rejects(deposit(dir,'blind',payload,pass));
 await assert.rejects(deposit(dir,'../public',payload,pass));
 await assert.rejects(recover(dir,'blind','wrong',pass));
 assert.deepEqual(await recover(dir,'blind',receipt,pass),payload);
});
test('Reviewer capability expires independently of developer access',async t=>{
 const {call,admin,advance}=fixture(t);
 const {token}=await call('create',admin,{});
 const {result}=await call('grant',token,{revision:1,role:'author'});
 advance();
 await assert.rejects(call('view',result.token,{}));
 assert.equal((await call('view',token,{})).revision,2);
});
test('Simulation withdrawal erases the role and revokes its credential',async t=>{
 const {call,admin}=fixture(t);
 const {token}=await call('create',admin,{});
 const grant=async(role,revision)=>(await call('grant',token,{revision,role})).result.token;
 const author=await grant('author',1);
 await call('author',author,{revision:2,docs});
 const left=await grant('left',3);
 const id=(await call('view',left,{})).tasks[0].id;
 await call('lock',left,{revision:4,id,relation:'before',confidence:'low',identity:'same',reason:'simulated',effort:20,
   spans:[{doc:'D1',start:0,end:4},{doc:'D2',start:0,end:4}]});
 await call('withdraw',left,{revision:5});
 await assert.rejects(call('view',left,{}));await assert.rejects(grant('left',6));
 await assert.rejects(call('withdraw',token,{revision:6}));
 await call('withdraw',author,{revision:6});
 assert.equal((await call('view',token,{})).agreement.missing,0);
});
for(const field of ['audit','grant_key','lease'])test('Offline '+field+' alteration fails closed',async t=>{
 const {call,admin,dir}=fixture(t);
 const {token}=await call('create',admin,{});
 await call('grant',token,{revision:1,role:'author'});
 const sql=new DatabaseSync(join(dir,'workspaces.sqlite'));
 sql.exec({audit:"DELETE FROM audit WHERE rev=1",grant_key:"DELETE FROM grant_key WHERE role='author'",lease:'UPDATE lease SET expiry=expiry+1'}[field]);
 sql.close();
 await assert.rejects(call('view',token,{}));
 await assert.rejects(call('backup',token,{pass:'very long password'}));
});
test('Role and schema boundaries reject malformed synthetic input without state mutation',async t=>{
 const {call,admin}=fixture(t);
 const {token}=await call('create',admin,{});
 for(let i=0;i<128;i++){
   const doc={...docs[i%3],id:'d'+i};
   if(i%3===0)doc.kind='unknown'+i;
   else if(i%3===1)doc.id+='/';
   else doc.text={value:i};
   await assert.rejects(call('append',token,{revision:1,docs:[doc]}));
 }
 assert.equal((await call('view',token,{})).revision,1);
});
