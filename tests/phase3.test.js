import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {protect,openCopy} from '../dist/protected-export.js';
const phrase='fictional local export passphrase';
const data={application:'MedDelta',text:'Fictional private source text'};
test('password export round-trips locally with fresh randomness and no visible record',async()=>{
  const copy=await protect(data,phrase);
  assert.notDeepEqual(await copy.arrayBuffer(),await (await protect(data,phrase)).arrayBuffer());
  assert.ok(!(await copy.text()).includes(data.text));
  assert.deepEqual(JSON.parse(await (await openCopy(copy,phrase)).text()),data);
});
test('file, password and authentication failures never return plaintext',async()=>{
  await assert.rejects(protect(data,'short'));
  const copy=await protect(data,phrase);
  await assert.rejects(openCopy(copy,phrase+'!'));
  const bytes=new Uint8Array(await copy.arrayBuffer());
  bytes[32]^=1;
  await assert.rejects(openCopy(new Blob([bytes]),phrase));
  await assert.rejects(openCopy(new Blob(['invalid']),phrase));
});
const read=path=>readFileSync('research/'+path,'utf8');
const lines=path=>read(path+'.jsonl').trim().split('\n').map(JSON.parse);
test('new challenge has distinct families and no repeated text across four splits',()=>{
  const dev=lines('phase3/challenge/development'),challenge=lines('phase3/challenge/challenge');
  const rows=[...dev,...challenge,...lines('nlp/v1/development'),...lines('nlp/v1/evaluation')];
  assert.equal(new Set(rows.map(r=>r.text)).size,rows.length);
  assert.equal(dev.length,128);
  assert.equal(challenge.length,384);
  assert.equal(new Set([...dev,...challenge].map(r=>r.family)).size,64);
  assert.ok(dev.every(r=>!challenge.some(c=>c.family===r.family)));
});
test('study denominators reconcile and the generation pilot matches the frozen sample',()=>{
  const study=JSON.parse(read('phase3/study.json'));
  const trace=JSON.parse(read('phase3/qwen-trace.json'));
  const input=lines('phase3/challenge/challenge').filter(r=>r.id.endsWith('-1'));
  assert.equal(input.length,48);
  assert.deepEqual(trace.outputs.map(r=>r.id),input.map(r=>r.id));
  trace.outputs.forEach(({copies},i)=>{
    for(const row of copies??[]) for(const field of Object.values(row))assert.ok(input[i].text.includes(field));
  });
  for(const r of [...Object.values(study.pilot),...Object.values(study.results)]){
    assert.equal(r.exact.correct+r.errors.length,r.total);
    assert.equal(r.positiveExact.correct+r.wrongCovered.correct+r.abstention.correct,r.total);
    assert.equal(r.exact.correct,r.positiveExact.correct+r.falseAcceptance.total-r.falseAcceptance.correct);
    assert.equal(r.fieldTotal,r.evidenceAlignment.total);
  }
});
