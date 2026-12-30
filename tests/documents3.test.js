import test from 'node:test';
import assert from 'node:assert/strict';
import {geometry,originalRegion,deskewAngle,ambiguousNumber} from '../dist/scan.js';
import {candidates} from '../dist/hybrid/identity.js';
test('quarter-turn boxes map into original rendered coordinates',()=>{
  const g=geometry(200,100,90);
  assert.deepEqual([g.w,g.h],[100,200]);
  assert.deepEqual(originalRegion({x0:70,y0:20,x1:90,y1:60},g),{x0:20,y0:10,x1:60,y1:30});
  assert.equal(originalRegion(null,g),null);
});
test('small angle projection detects inclined lines and leaves sparse pages alone',()=>{
  const pts=Array.from({length:300},(_,x)=>[x,20+Math.tan(Math.PI/45)*x]);
  assert.equal(deskewAngle(pts),-4);
  assert.equal(deskewAngle([]),0);
});
test('numeric OCR warnings never rewrite source characters',()=>{
  for (const line of ['1O mg','5 rnq daily','5..0 mg','1,5 g'])assert(ambiguousNumber(line));
  assert(!ambiguousNumber('0.25 mg daily.'));
});
test('lookalike aliases, strengths, formulations and combination names stay provisional',()=>{
  assert.equal(candidates('Norevo').suggestion,null);
  assert.equal(candidates('Eziron',{strength:'5 mg'}).suggestion,null);
  assert.equal(candidates('Eziron',{strength:'5 mg',form:'tablet'}).suggestion,'F01');
  assert.equal(candidates('Minvyl + Lorpen').suggestion,'F05');
  assert.equal(candidates('Calrex',{form:'capsule'}).suggestion,null);
  assert(candidates('Jirvan').options.some(o=>o.id==='F10'));
  const r=candidates('Kelv1ne');
  assert.equal(r.options[0].id,'F06');
  assert.equal(r.original,'Kelv1ne');
  assert.equal(r.suggestion,null);
  assert.equal(r.confirmedId,null);
  assert(r.requiresConfirmation);
});
