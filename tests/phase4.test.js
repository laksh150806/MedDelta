import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {request} from 'node:http';
import {createServer} from '../server.js';
import {protect,openCopy} from '../dist/protected-export.js';
import {lookup} from '../dist/longitudinal/identity.js';

const load=file=>readFileSync('research/phase4/'+file,'utf8');
test('local server denies alternate authority and disables device permissions and cross-origin connections',async t=>{
  const server=createServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const port=server.address().port;
  const res=await fetch('http://127.0.0.1:'+port+'/');
  assert.match(res.headers.get('content-security-policy'),/connect-src 'self'/);
  assert.match(res.headers.get('permissions-policy'),/microphone=\(\)/);
  assert.equal(res.headers.get('cache-control'),'no-store');
  const status=await new Promise((resolve,reject)=>{
    request({hostname:'127.0.0.1',port,headers:{Host:'untrusted.invalid'}},r=>{
      r.resume();resolve(r.statusCode);
    }).on('error',reject).end();
  });
  assert.equal(status,421);
});
test('MDX1 rejects unknown versions, oversized input and damaged authentication tags',async()=>{
  const pass='fictional export check 2028';
  const bytes=new Uint8Array(await (await protect({application:'MedDelta',records:[]},pass)).arrayBuffer());
  for(const idx of [3,bytes.length-1]){
    const copy=bytes.slice();copy[idx]^=1;
    await assert.rejects(openCopy(new Blob([copy]),pass));
  }
  await assert.rejects(openCopy({size:32*1024*1024+1},pass),/length/);
});
test('no case or family overlap and all substitutions accounted for',()=>{
  const seen=new Set(),families=new Set();
  for(const [name,n] of [['development',128],['challenge',384]]){
    const rows=load(name+'.jsonl').trim().split('\n').map(JSON.parse);
    assert.equal(rows.length,n);
    for(const r of rows){
      const pair=JSON.stringify(r.docs);
      assert.ok(!seen.has(pair));seen.add(pair);
      assert.ok(!families.has(r.family));
    }
    for(const [family,items] of Object.entries(Object.groupBy(rows,r=>r.family))){
      assert.equal(items.length,8);families.add(family);
    }
  }
  assert.equal(families.size,64);
});
test('longitudinal denominators, confusion totals, paired coverage and risk curve',()=>{
  const {results,curves,mention}=JSON.parse(load('results.json'));
  for(const r of Object.values(results)){
    assert.equal(r.n,384);
    assert.equal(r.positive,200);
    assert.equal(r.errors.length+r.exact,384);
    assert.equal(r.accepted,r.positiveExact+r.wrong);
    assert.equal(r.accepted-r.falseAccepts+r.falseRejects,200);
    assert.equal(Object.values(r.matrix).flatMap(Object.values).reduce((a,b)=>a+b),384);
  }
  assert.equal(results.modelCut.accepted,results.ruleCut.accepted);
  assert.equal(curves.rules.at(-1)[1],results.graph.risk);
  for(const m of Object.values(mention))assert.equal(m.matched40.wrong.total,40);
});
test('catalogue never receives implicit permission to merge',()=>{
  for(const {name,strength,form,route,dose} of JSON.parse(load('results.json')).identity){
    const result=lookup(name,{strength,form,route,dose});
    assert.equal(result.requiresConfirmation,true);
    assert.equal(result.confirmedId,null);
  }
});
import {mask,agreement} from '../research/phase4/review.mjs';
const practice=()=>mask(load('development.jsonl').trim().split('\n').slice(0,3).map(JSON.parse));
test('longitudinal masking removes family, target and original identifiers',()=>{
  const {forms,key}=practice();
  assert.equal(forms.length,key.length);
  for(const f of forms){
    assert.deepEqual(Object.keys(f),['code','docs','decision','reason','evidence']);
    assert.equal(f.decision,null);
    assert.ok(key.some(r=>r.code===f.code));
  }
});
test('fictional agreement exercise separates missingness from withholding',()=>{
  const {forms}=practice();
  const left=forms.map(f=>({...f,decision:'withhold',reason:'exercise'}));
  const r=agreement(forms,left,left.slice(1));
  assert.equal(r.missing.length,1);assert.equal(r.paired,2);assert.equal(r.kappa,null);
  left[0].decision='stops';
  assert.throws(()=>agreement(forms,left,left));
  left[0].evidence=left[0].docs.map(d=>({id:d.id,start:0,end:d.text.length,text:d.text}));
  assert.equal(agreement(forms,left,left).kappa,1);
  assert.equal(agreement(forms,left,forms.map(f=>({...f,decision:'withhold',reason:'exercise'}))).kappa,0);
  const forged=structuredClone(left);
  forged[0].evidence[0].start=1;
  assert.throws(()=>agreement(forms,forged,left));
});
