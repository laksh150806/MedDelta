import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {loadDataset, sha256} from '../research/dataset.mjs';
import {runMethod, methods} from '../research/methods.mjs';

const {dataset} = loadDataset('dist/validation');
const packet = id => dataset.cases.find(c => c.id === id);

test('strict and literal comparison isolate equivalent SI units', () => {
  assert.equal(runMethod(packet('E16'), 'full').label, 'consistent');
  assert.equal(runMethod(packet('E16'), 'literal').label, 'conflict');
  assert.equal(runMethod(packet('E17'), 'full').label, 'conflict');
  assert.equal(runMethod(packet('E18'), 'full').label, 'conflict');
});

test('the expanded experiment is distinct from confirmation and retains the whole citation', () => {
  for (const [id, label] of [['E22','change'], ['E23','stopped'], ['E24','consistent']]) {
    const c = packet(id);
    const copy = structuredClone(c);
    const output = runMethod(c, 'expanded');
    assert.equal(output.label, label);
    assert.equal(output.evidence.at(-1).extraction, 'unreviewed');
    assert.equal(output.evidence.at(-1).text, c.records[1].text);
    assert.equal(runMethod(c, 'full').label, 'unresolved');
    assert.deepEqual(c, copy);
  }
  assert.equal(runMethod(packet('E24'), 'withoutNegation').label, 'unresolved');
});

test('all experiments preserve date and unsupported instruction abstentions', () => {
  for (const method of Object.keys(methods)) {
    for (const id of ['E10','E11','E12','E13','E14']) assert.equal(runMethod(packet(id), method).label, 'unresolved');
  }
  assert.throws(() => runMethod(packet('E16'), 'guess'), /Unknown/);
});

function fixture(t, edit = () => {}) {
  mkdirSync('artifacts', {recursive:true});
  const dir = mkdtempSync('artifacts/fixture-');
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const records = ['1 g', '1000 mg'].map((a,i) => ({
    id:'r'+i, date:'2026-01-0'+(i+1), title:'Fiction', text:'Examplemed ' + a + ' daily',
  }));
  const example = {id:'one', split:'evaluation', family:'mass', target:'Examplemed', records};
  const cases = {schemaVersion:1, id:'fixture-v1', authorship:'Fictional unit test', cases:[example]};
  const labels = {schemaVersion:1, datasetId:cases.id, status:'Test only', labels:[
    {caseId:'one', label:'consistent', rationale:'Mass agrees', evidence:[{recordId:'r0', line:1}]},
  ]};
  const manifest = {schemaVersion:1, datasetId:cases.id, status:'Test only', splitPolicy:'Evaluation only', frozenOn:'2026-01-03', files:{}};
  edit(cases, labels, manifest);
  for (const [name, data] of [['cases.json',cases], ['reference-labels.json',labels]]) {
    const raw = JSON.stringify(data);
    manifest.files[name] = sha256(raw);
    writeFileSync(join(dir, name), raw);
  }
  writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest));
  return dir;
}

test('an alternate versioned fixture runs separately and reproduces with an empty practice split', t => {
  const dir = fixture(t);
  const args = ['scripts/benchmark.mjs', '--dataset', dir];
  const target = execFileSync(process.execPath, args, {encoding:'utf8'}).split('\n')[0];
  assert.match(target, /artifacts[/\\]benchmark-[0-9a-f]{64}\.json$/);
  t.after(() => rmSync(target, {force:true}));
  const report = JSON.parse(readFileSync(target));
  assert.equal(report.datasetId, 'fixture-v1');
  assert.equal(report.results.development.full.coverage, null);
  assert.equal(report.results.evaluation.full.exactMatches, 1);
  execFileSync(process.execPath, [...args, '--check']);
});

test('changed bytes, labels, versions, metadata and embedded confirmations fail validation', t => {
  const dir = fixture(t);
  writeFileSync(join(dir, 'cases.json'), '{}');
  assert.throws(() => loadDataset(dir), /Hash mismatch/);
  for (const edit of [
    (d,l) => l.labels[0].label = 'guess',
    (d,l) => l.schemaVersion = 2,
    (d,l,m) => m.datasetId = 'other',
    d => d.cases[0].records[0].extractionReview = {},
  ]) assert.throws(() => loadDataset(fixture(t, edit)));
});

test('cross-split duplicate documents are rejected even after case, space and target changes', t => {
  const dir = fixture(t, (d,l) => {
    const c = structuredClone(d.cases[0]);
    c.records[0].text = c.records[0].text.toUpperCase() + ' ';
    d.cases.push({...c, id:'two', target:'Anothermed', family:'test', split:'development'});
    l.labels.push({...l.labels[0], caseId:'two'});
  });
  assert.throws(() => loadDataset(dir), /Source overlap/);
});
