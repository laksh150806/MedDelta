import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fit} from '../research/phase5/evaluate.mjs';

test('isotonic fit pools inversions and ties, ignores withheld rows',()=>{
 const row=(rank,value)=>({rank,value,target:'holds'});
 assert.deepEqual(fit([row(1,'holds'),row(2,'stops'),row(2,'holds'),row(3,'withhold')]),[{low:1,high:2,n:3,hits:2}]);
});
test('frozen selective prediction accounting and graph denominators',()=>{
 const {results,matched}=JSON.parse(readFileSync('research/phase5/results.json'));
 for(const [m,r] of Object.entries(results)){
   assert.equal(r.n,384);
   assert.equal(r.positive,r.abstainedPositive+r.wrongPositive+r.positiveCorrect);
   assert.equal(r.accepted,r.positiveCorrect+r.incorrect);
   assert.equal(r.missed,r.positive-r.positiveCorrect);
   assert.equal(r.exact,r.n-r.missed-r.falseAccept);
   assert.equal(r.curve[matched[m].k-1][1],matched[m].errors);
   assert.equal(r.edges.gold,544);
   assert.equal(r.events.gold,1464);
   assert.equal(r.citations,r.validCitations);
 }
});
test('OCR evidence contains original digest and failed cases retain denominators',()=>{
 const {rows}=JSON.parse(readFileSync('research/phase5/ocr.json'));
 assert.equal(rows.length,14);
 for(const r of rows){
   assert.match(r.pngDigest,/^[0-9a-f]{64}$/);
   assert.ok(r.auto.targets>0&&r.manual.targets===r.auto.targets);
   if(r.error)assert.equal(r.auto.exact,0);
   for(const l of r.lines)assert.ok(l.bbox&&Number.isFinite(l.confidence));
 }
});
