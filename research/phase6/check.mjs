import {readFileSync,readdirSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const read=p=>readFileSync(new URL('../../'+p,import.meta.url));
const json=p=>JSON.parse(read('research/'+p+'.json'));
const hash=data=>createHash('sha256').update(data).digest('hex');
for(const [path,digest] of Object.entries(json('phase6/pins')))assert.equal(hash(read(path)),digest,path);
assert.equal(hash(gunzipSync(read('dist/vendor/tesseract/eng.traineddata.gz'))),'5dc5d8d640a212c9d6184921ba103b186f50e0fed9ee716c53e6b312b400d747');
for(const file of ['pdf','pdf.worker'])assert.ok(!/quickjs-eval/i.test(String(read('dist/vendor/pdfjs/'+file+'.min.mjs'))));
const layouts=json('phase6/layouts'),observations=json('phase6/observations');
const ids=Object.values(layouts).flat().map(r=>r[0]);
assert.equal(new Set(ids).size,ids.length);
assert.deepEqual(observations.map(p=>p.kind),ids);
for(const p of observations){
 assert.ok(layouts[p.split].some(r=>r[0]===p.kind));
 assert.match(p.originalDigest,/^[a-f0-9]{64}$/);
 if(process.argv[2]){
   const repeat=JSON.parse(readFileSync(process.argv[2]+'/'+p.kind+'.json'));
   delete p.measures;delete repeat.measures;assert.deepEqual(repeat,p);
 }
}
const sum=(xs,f)=>xs.reduce((a,b)=>a+f(b),0);
for(const s of Object.values(json('phase6/ocr').evaluation)){
 assert.equal(s.accepted,s.wrong+s.right);
 assert.equal(s.rows,93);assert.equal(s.rows,s.accepted+s.abstained);
}
for(const r of [...Object.values(json('phase4/results').results),...Object.values(json('phase5/results').results)]){
 const keys=Object.keys(r.matrix),total=key=>sum(Object.values(r.matrix[key]),Number);
 const negatives=total('withhold');
 const pos=keys.filter(k=>k!=='withhold');
 const abstained=sum(pos,k=>r.matrix[k].withhold??0);
 const correct=sum(pos,k=>r.matrix[k][k]??0);
 const wrong=r.positive-correct-abstained;
 assert.equal(sum(keys,total),r.n);
 assert.equal(r.positive,r.n-negatives);
 assert.equal(r.exact,correct+(r.matrix.withhold.withhold??0));
 assert.equal(r.accepted,r.n-abstained-(r.matrix.withhold.withhold??0));
 assert.equal(r.positiveCorrect??r.positiveExact,correct);
 assert.equal(r.abstainedPositive??r.falseRejects,abstained);
 assert.equal(r.incorrect??r.wrong,wrong+negatives-(r.matrix.withhold.withhold??0));
}
const trial=json('phase6/comparison');
assert.equal(trial.historical,hash(read('dist/hybrid/token-model.json')));
assert.equal(trial.docs,1480);
assert.ok(trial.neural.identicalReport&&trial.hybrid.identicalReport&&trial.changed===0);
// Narrow static regression checks, not general vulnerability detection.
for(const dir of ['platform','dist/lab']){
 for(const file of readdirSync(new URL('../../'+dir+'/',import.meta.url)).filter(f=>f.endsWith('js'))){
   const code=String(read(dir+'/'+file));
   assert.doesNotMatch(code,/\.innerHTML\s*=|document\.write\(|\beval\(|\blocalStorage\b|\bsessionStorage\b|sendBeacon\(|new WebSocket\(/);
   if(file!=='sdk.js')assert.doesNotMatch(code,/\bfetch\s*\(|node:(?:https|net|dgram|child_process)/);
 }
}
console.log('Historical denominators, observations, trial flags, asset and static policy checks passed');
