import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {VERSION} from '../dist/engine.js';
import {PROTOCOL_VERSION, scoreRows} from '../dist/validation/benchmark.js';
import {loadDataset, sha256} from '../research/dataset.mjs';
import {methods, runMethod} from '../research/methods.mjs';

const {values} = parseArgs({options: {dataset: {type: 'string'}, check: {type: 'boolean'}}});
const root = fileURLToPath(new URL('../', import.meta.url));
const bundled = join(root, 'dist/validation');
const dir = values.dataset ? resolve(values.dataset) : bundled;
const {manifest, manifestSha256, dataset, reference} = loadDataset(dir);
const historical = JSON.parse(readFileSync(join(root, 'research/v0.5.json')));
const original = manifestSha256 === historical.sha256['dist/validation/manifest.json'];
if (!original && (dataset.id === 'meddelta-temporal-v1' || dir === bundled)) {
  throw new Error('Frozen manifest changed. Use a new dataset ID and directory.');
}

const labels = new Map(reference.labels.map(row => [row.caseId, row.label]));
const mapMethods = fn => Object.fromEntries(Object.keys(methods).map(name => [name, fn(name)]));
const rows = dataset.cases.map(({id, split, family, target, records}) => ({
  caseId: id, split, family, expected: labels.get(id),
  ...mapMethods(name => runMethod({target, records}, name)),
}));
const results = {};
for (const split of ['development', 'evaluation']) {
  const subset = rows.filter(row => row.split === split);
  results[split] = mapMethods(name => scoreRows(subset, name));
}
const sources = [
  'scripts/benchmark.mjs', 'research/methods.mjs', 'research/dataset.mjs',
  ...['engine', 'amounts', 'dates', 'language', 'temporal', 'provenance', 'review', 'extraction',
    'classifier', 'action-model', 'validation/benchmark'].map(n => 'dist/' + n + '.js'),
];
const report = {
  schemaVersion: 2, protocol: 'temporal-experiments-v2', scoring: PROTOCOL_VERSION,
  applicationVersion: VERSION,
  sourceSha256: Object.fromEntries(sources.map(f => [f, sha256(readFileSync(join(root, f)))])),
  datasetId: dataset.id, manifestSha256, datasetHashes: manifest.files,
  authorship: dataset.authorship, datasetStatus: manifest.status, referenceStatus: reference.status,
  scope: (original ? 'Post-inspection regression on exposed developer cases. ' : 'External input. Independence and authorization require separate verification. ')
    + 'Text only. Expanded predictions are unreviewed research outputs. No clinical validation inferred.',
  methods, results, rows,
};
const output = JSON.stringify(report, null, 2) + '\n';
const target = values.dataset
  ? join(root, 'artifacts', 'benchmark-' + sha256(output) + '.json')
  : join(root, 'research/reports/temporal-v2.json');
if (values.check) {
  if (readFileSync(target, 'utf8') !== output) throw new Error('Stale report: ' + target);
} else {
  mkdirSync(new URL('../artifacts/', import.meta.url), {recursive: true});
  writeFileSync(target, output, {mode: 0o600});
}
console.log(target);
for (const [split, group] of Object.entries(results)) {
  for (const [name, m] of Object.entries(group)) {
    console.log(split, name, m.exactMatches + '/' + m.total, 'exact,', m.covered, 'covered,',
      m.wrongNonAbstaining, 'wrong covered,', m.unsupportedResolution.count, 'unsupported resolutions');
  }
}
