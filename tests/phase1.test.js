import test from 'node:test';
import assert from 'node:assert/strict';
import {compareRecords, parseRecord} from '../dist/engine.js';
import {suggestLine, extractionDraft} from '../dist/extraction.js';
import {validFields} from '../dist/review.js';
import {createDocumentReader, openDocument} from '../dist/documents.js';
import {createServer} from '../server.js';

const doc = (text, id = '1') => ({id, text, title: 'Fictional', date: '2026-02-0' + id});
const compare = (a, b) => compareRecords([doc('Alpha ' + a + ' daily'), doc('Alpha ' + b + ' daily', '2')]).items[0];

test('decimal mass equivalence preserves original text, units and values', () => {
  for (const [a, b] of [['1 g','1000 mg'], ['0.000001 g','1 mcg'], ['0.29 mg','290 mcg'], ['0.00125 g','1.25 mg']]) {
    const item = compare(a, b);
    assert.equal(item.status, 'consistent');
    assert.deepEqual(item.events.map(e => e.amount + ' ' + e.unit), [a, b]);
    assert.equal(item.latest.source, 'Alpha ' + b + ' daily');
    assert.doesNotThrow(() => JSON.stringify(item));
  }
});

test('never equate nearby masses, different routes, volumes or activity units', () => {
  for (const [a, b] of [['1 mg','999.999999 mcg'], ['1 mg','1 ml'], ['1 ml','1 unit'],
    ['1 g oral','1000 mg topical'], ['1 g','1000 mg oral'], ['999999999.999999 g','999999999.999998 g']]) {
    assert.equal(compare(a, b).status, 'conflict');
  }
});

test('amounts outside the decimal contract fail closed in all field paths', () => {
  for (const amount of ['0', '0.0000001', '1000000000', '1e2', '-5', '1,5', '0x10']) {
    const text = 'Alpha ' + amount + ' mg daily';
    assert.equal(parseRecord(doc(text)).events.length, 0);
    assert.equal(suggestLine('Please increase ' + text).blocked, true);
    assert.equal(validFields({...suggestLine('Alpha 5 mg daily').fields, amount}), false);
  }
});

test('equivalent units cannot clear an earlier conflict or conceal a same-date difference', () => {
  const docs = [doc('Alpha 2 g daily'), doc('Alpha 1 g daily', '2'), doc('Alpha 1000 mg daily', '3')];
  assert.equal(compareRecords(docs).items[0].status, 'conflict');
  docs[0].date = docs[1].date;
  assert.equal(compareRecords(docs).items[0].status, 'conflict');
});

test('paired negation proposes a continuation and preserves both clauses for review', () => {
  const d = doc('Do not discontinue Beta. Continue Beta 0.5 mg daily.');
  const [draft] = extractionDraft(d);
  assert.equal(draft.fields.action, 'continue');
  assert.equal(draft.source, d.text);
  assert.equal(draft.confirmed, false);
  assert.equal(parseRecord(d).events.length, 0);
  assert.equal(suggestLine(d.text, {negation:false}).blocked, true);
});

test('negation, mismatched names, incomplete continuation and mixed actions stay unresolved', () => {
  for (const text of ['Do not stop Beta.', 'Never stop Beta.', 'Never continue Beta 5 mg daily.',
    'Do not stop Beta. Continue Delta 5 mg daily.', 'Do not stop Beta. Continue Beta.',
    'Do not stop Beta. Continue Beta 5 mg daily if needed.', 'Stop taking Beta unless dizzy.',
    'Do not stop Beta. Stop Beta.', 'Stop continue Beta.', 'Continue stop Beta 1 mg daily.']) {
    assert.equal(suggestLine(text).blocked, true, text);
    assert.equal(parseRecord(doc(text)).events.length, 0, text);
  }
});

test('expanded language stays gated for both plain text and OCR documents', () => {
  for (const [text, action] of [['Please increase Delta to 10 mg by mouth once a day.', 'change'],
    ['Please discontinue taking Delta.', 'stop']]) {
    assert.equal(suggestLine(text).fields.action, action);
    for (const sourceImport of [undefined, {ocrUsed:true}]) {
      assert.equal(parseRecord({...doc(text), sourceImport}).events.length, 0);
    }
  }
});

test('model adapter receives only the cue and cannot turn a written amount into a stop', () => {
  const classify = cue => {
    assert.equal(cue, 'Please increase');
    return {action:'stop', score:1};
  };
  const draft = suggestLine('Please increase Ease to 10 mg by mouth daily.', {classify});
  assert.equal(draft.fields.action, '');
  assert.equal(validFields(draft.fields), false);
});

test('local document dispatch forwards cancellation and rejects ambiguous registrations', () => {
  const reader = {extensions:['demo'], open: (file, options) => options.signal};
  const signal = AbortSignal.abort();
  assert.equal(createDocumentReader([reader])({name:'A.DEMO'}, {signal}), signal);
  assert.throws(() => createDocumentReader([reader, reader]), /Duplicate/);
  assert.throws(() => openDocument({name:'file.exe'}), /Unsupported/);
});

test('local server serves modules and denies writes with browser protections enabled', async t => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const res = await fetch(base + '/engine.js');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /javascript/);
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  assert.doesNotMatch(res.headers.get('content-security-policy'), /'unsafe-eval'/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
  assert.equal((await fetch(base, {method:'POST'})).status, 405);
  assert.equal((await fetch(base + '/validation/cases.json', {method:'HEAD'})).status, 200);
});
