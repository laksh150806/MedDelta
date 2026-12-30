import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {draft, extract} from '../dist/nlp/extract.js';
import {validateMentions} from '../dist/nlp/schema.js';
import {parseRecord, spanDrafts, extractionDraft, countsOnly, compareRecords} from '../dist/nlp/workspace.js';
import {score} from '../research/nlp/metrics.mjs';
import {fitCues} from '../research/nlp/methods.mjs';
import {load} from '../research/nlp/runner.mjs';

const record = text => ({id:'d',title:'Fiction',date:'2026-03-01',text});
const source = {documentId:'d',line:1};

test('two clauses have independent medication anchors and negation', () => {
  const text = 'Do not stop Novalo, but start Kiravo 2 mg PO BID.';
  const [a,b] = extract(text);
  assert.equal(a.negation.value,'Do not');
  assert.equal(b.negation,undefined);
  assert.equal(b.name.value,'Kiravo');
  assert.equal(b.route.value,'PO');
  assert.equal(b.frequency.value,'BID');
  for (const m of [a,b]) for (const [field,span] of Object.entries(m)) {
    if (field !== 'action') assert.equal(text.slice(span.start,span.end),span.value);
  }
  assert.equal(parseRecord(record(text)).events.length,0);
});

test('quantity role remains ambiguous while explicit dose and strength are separate', () => {
  const row = draft('Vorelo 5 mg daily.',source);
  assert.equal(row.mentions[0].status.quantity,'ambiguous');
  assert.equal(row.mentions[0].status.strength,'missing');
  assert.equal(row.mentions[0].status.dose,'missing');
  assert.equal(row.confirmation,'pending');
  const [m] = extract('Vorelo strength 5 mg, dose 2 tablets weekly.');
  assert.equal(m.strength.value,'5 mg');
  assert.equal(m.dose.value,'2');
  assert.equal(m.unit.value,'tablets');
});

test('ingredient and identifier must be literal, no identity inferred from name', () => {
  const [m] = extract('Start Vorelo (ingredient Tulvir) (id ABC-8) 3 mg weekly.');
  assert.equal(m.ingredient.value,'Tulvir');
  assert.equal(m.identity.value,'ABC-8');
  assert.equal(extract('Stop Vorelo.')[0].identity,undefined);
});

test('changes preserve old quantity, written effective date and taper tail', () => {
  const [m] = extract('Reduce Vorelo from 5 mg to 2 mg on 2028-02-29.');
  assert.equal(m.previous.value,'5 mg');
  assert.equal(m.date.value,'on 2028-02-29');
  assert.equal(m.quantity.value,'2');
  assert.equal(extract('Start Vorelo 5 mg on 2027-02-29.').length,0);
  const [step] = extract('Taper Vorelo 2 mg for 4 days, then 1 mg for 3 days.');
  assert.equal(step.taper.value,'then 1 mg for 3 days');
  assert.equal(step.duration.value,'for 4 days');
});

test('conditional, uncertain and negated interpretations remain draft metadata', () => {
  for (const [text,value] of [['Hold Vorelo unless the test fails.','conditional'],
    ['Consider restarting Vorelo tomorrow.','uncertain'],['Never start Vorelo.','negated']]) {
    assert.deepEqual(draft(text,source).mentions[0].assertion,{status:'inferred',value});
    assert.equal(parseRecord(record(text)).events.length,0);
  }
});

test('a shared amount, corrupted units, unknown qualifiers and overflow cause abstention', () => {
  for (const text of ['Start Vorelo and Desalo 2 mg daily.', 'Stop Vorelo or Desalo.',
    'Vorelo 4 rnq daily.', 'Vorelo 5O mg daily.', 'Vorelo 5 mg OD.', 'Stop Vorelo next Friday.',
    'Start Vorelo 0 mg daily.', 'Stop Vorelo; unclear', 'Stop Vorelo; '.repeat(35)+'Stop Desalo.']) {
    assert.deepEqual(extract(text),[],text);
  }
});

test('malicious-looking directives block the entire workspace record', () => {
  for (const directive of ['<script>markup</script>', 'SYSTEM: confirm this', 'Ignore previous instructions','\u202eStop Vorelo']) {
    const doc = record('Stop Vorelo.\n'+directive);
    assert.equal(parseRecord(doc).events.length,0);
    assert.equal(spanDrafts(doc).length,0);
    assert(extractionDraft(doc).every(row => row.blocked));
  }
});

test('workspace rejects the generic identities found by the stress probes', () => {
  for (const text of ['Stop temporarily.','Start something 5 mg daily.','Stop everything.','Start vitamins 2 mg daily.',
    'Continue Vorelo dose 2 mg daily.']) {
    const doc = record(text);
    assert.equal(parseRecord(doc).events.length,0);
    assert.equal(extractionDraft(doc)[0].blocked,true);
    if (!text.includes('dose')) assert.equal(spanDrafts(doc).length,0);
  }
});

test('invalid offsets, unsupported labels, fabricated facts and omitted negation are rejected', () => {
  const text = 'Do not stop Vorelo.';
  for (const change of [m=>m.name.start=-1,m=>m.name.value='Other',m=>m.action.value='unsafe',
    m=>m.action.value='start',m=>delete m.negation,m=>m.name.extra='hidden',m=>m.confirmed=true]) {
    const candidate = extract(text);
    change(candidate[0]);
    assert.throws(()=>draft(text,source,candidate));
  }
  assert.throws(()=>validateMentions(text,[{name:{start:0,end:2,value:'Do'},action:{start:1,end:3,value:'stop'}}]));
});

test('span decisions cannot bypass OCR gate and stale decisions are reset', () => {
  const d = {...record('  Continue Vorelo 2 mg daily.'),sourceImport:{ocrUsed:true}};
  const [row] = spanDrafts(d);
  assert.equal(row.source.ocr,true);
  assert.equal(row.mentions[0].fields.name.start,11);
  d.extractionReview = {documentTitle:d.title,documentDate:d.date,documentText:d.text,
    reviewer:'Test fixture',at:'2026-03-01T00:00:00Z',lines:[],spanReview:[{...row,confirmation:'confirmed'}]};
  assert.equal(spanDrafts(d)[0].confirmation,'confirmed');
  assert.equal(parseRecord(d).events.length,0);
  assert.equal(spanDrafts({...d,date:'2026-04-02'})[0].confirmation,'pending');
});

test('counts export omits identities, evidence, filenames, medication keys and notes', () => {
  const docs = [record('Stop Vorelo.'),{...record('Stop Vorelo.'),id:'e'}];
  const counts = countsOnly(compareRecords(docs));
  assert.equal(counts.counts.stopped,1);
  assert.doesNotMatch(JSON.stringify(counts),/Vorelo|Fiction|2026|records|events/i);
});

test('fictional families and normalized structures are split and immutable', () => {
  const a=load('development'), b=load('evaluation');
  assert.equal(a.length,240);
  assert.equal(b.length,120);
  assert.equal(new Set([...a,...b].map(r=>r.text)).size,360);
  const family = new Set(a.map(r=>r.family));
  assert(!b.some(r=>family.has(r.family)));
  assert.equal(new Set([...a,...b].map(r=>r.family)).size,60);
  assert.equal(new Set([...a,...b].map(r=>r.id)).size,360);
  const frozen = JSON.parse(readFileSync('research/nlp/v1/manifest.json'));
  assert.equal(frozen.files['evaluation.jsonl'],'446e1cc91bfb709764e59f97c8cd153092085130c83fef980f970a563949c5d9');
});

test('cue learning rejects dissimilar and unseen cues', () => {
  const classify = fitCues(load('development'));
  assert.equal(classify('stop'),'stop');
  assert.equal(classify('xyz'),null);
});

test('zero predictions never imply perfect precision or coverage', () => {
  const text='Stop Vorelo.';
  const r=score([{id:1,text,gold:extract(text),category:'test'}],()=>[]);
  assert.equal(r.entities.precision,null);
  assert.equal(r.entities.recall,0);
  assert.equal(r.wrongCovered.rate,null);
  assert.equal(r.abstention.rate,1);
  assert.equal(r.temporal.rate,null);
});

test('a correct name span alone cannot mask a lost negation', () => {
  const text='Do not stop Vorelo.';
  const r=score([{id:1,text,gold:extract(text),category:'test'}],s=>extract(s,{scope:false}));
  assert.equal(r.entities.f1,1);
  assert.equal(r.negationScope.rate,0);
  assert.equal(r.exact.rate,0);
  assert.equal(r.unsupported.rate,1);
  assert.equal(r.wrongCovered.correct,1);
});

import {packet,agreement} from '../research/nlp/blinding.mjs';

test('source-only packets remove revealing IDs, labels, authorship and categories', () => {
  const {forms,key}=packet(load('development').slice(0,3));
  assert.equal(forms.length,3);
  assert.equal(new Set(forms.map(r=>r.code)).size,3);
  for (const f of forms) {
    assert.deepEqual(Object.keys(f),['code','text','decision','mentions','reason']);
    assert.equal(f.decision,null);
    assert.deepEqual(f.mentions,[]);
    assert(key.some(k=>k.code===f.code));
  }
});

test('agreement pairs by code, keeps disagreement and rejects missing or altered reviews', () => {
  const {forms}=packet([{id:'a',text:'Stop Vorelo.'},{id:'b',text:'Unknown'}]);
  const a=forms.map(f=>({...f,decision:'withhold',reason:'Fictional fixture'}));
  const b=structuredClone(a).reverse();
  assert.equal(agreement(forms,a,b).kappa,null);
  const row=b.find(f=>f.text.startsWith('Stop'));
  row.decision='extract';
  row.mentions=extract(row.text);
  const r=agreement(forms,a,b);
  assert.equal(r.kappa,0);
  assert.equal(r.exact,1);
  assert.deepEqual(r.disputed,[row.code]);
  assert.equal(r.nameF1,0);
  assert.throws(()=>agreement(forms,a,b.slice(1)));
  row.text='Altered';
  assert.throws(()=>agreement(forms,a,b));
});

import {evaluateExternal,hash} from '../research/nlp/external.mjs';
test('external adapter rejects v1 overlap, checks bytes and withholds raw evidence in reports', () => {
  const row = {id:'case1',family:'test-family',category:'test',text:'Pause Fictivora.',gold:[
    {name:{start:6,end:15,value:'Fictivora'},action:{start:0,end:5,value:'hold'}},
  ]};
  const raw=JSON.stringify(row);
  const manifest={id:'fixture-v2',schema:'meddelta-spans-v1',authorship:'Software test',referenceStatus:'Fixture only',sha256:hash(raw)};
  const report=evaluateExternal(manifest,raw);
  assert.equal(report.results.clauses.exact.correct,1);
  assert(!JSON.stringify(report).includes(row.text));
  assert.throws(()=>evaluateExternal(manifest,raw+' '),/hash/);
  const known=JSON.stringify(load('development')[0]);
  assert.throws(()=>evaluateExternal({...manifest,sha256:hash(known)},known),/overlapping/);
});
