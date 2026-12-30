import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {loadTagger} from '../dist/hybrid/transformer.js';
const bytes = readFileSync('dist/hybrid/token-model.json');
const model = await loadTagger(bytes);
test('browser transformer matches training-runtime tags on three fixtures',()=>{
  assert.deepEqual(model.predict('Stop Norevo.').tags,['B-action:stop','B-name','O']);
  assert.deepEqual(model.predict('Do not stop Zelve; hold Norevo.').tags,
    ['B-negation','I-negation','B-action:stop','B-name','O','B-action:hold','B-name','O']);
  assert.deepEqual(model.predict('Start Testora 10 mg daily.').tags,
    ['B-action:start','B-name','B-quantity','B-unit','B-frequency','O']);
});
test('model length and digest checked before deserialization',async()=>{
  await assert.rejects(loadTagger(bytes.subarray(0,100)),/length/);
  const copy=Buffer.from(bytes); copy[4]^=1;
  await assert.rejects(loadTagger(copy),/digest/);
});
test('empty and long inputs produce no model events',()=>{
  for (const text of ['', 'x '.repeat(49),'a'.repeat(2001)]) assert.deepEqual(model.predict(text).mentions,[]);
});
