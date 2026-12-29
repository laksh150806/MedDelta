import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {validateDataset} from '../dist/validation/benchmark.js';

export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const nonblank = value => typeof value === 'string' && value.trim().length > 0;
const normalize = text => text.trim().toLowerCase().replace(/\s+/g, ' ');

export function loadDataset(dir) {
  const raw = readFileSync(join(dir, 'manifest.json'));
  const manifest = JSON.parse(raw);
  const read = file => {
    const bytes = readFileSync(join(dir, file));
    if (sha256(bytes) !== manifest.files?.[file]) throw new Error('Hash mismatch for ' + file);
    return JSON.parse(bytes);
  };
  const dataset = read('cases.json');
  const reference = read('reference-labels.json');
  if ([manifest, dataset, reference].some(d => d.schemaVersion !== 1)
    || dataset.id !== manifest.datasetId || !nonblank(dataset.id)
    || ![manifest.status, manifest.frozenOn, manifest.splitPolicy, dataset.authorship, reference.status].every(nonblank)) {
    throw new Error('Invalid version, identity or provenance');
  }
  if (!Array.isArray(dataset.cases) || !Array.isArray(reference.labels)
    || reference.labels.some(r => !Array.isArray(r.evidence))
    || dataset.cases.some(c => !Array.isArray(c.records))) throw new Error('Invalid dataset arrays');
  validateDataset(dataset, reference);
  const packets = new Map();
  const families = new Map();
  for (const c of dataset.cases) {
    if (![c.id, c.family, c.target].every(nonblank)) throw new Error('Missing packet metadata');
    const family = normalize(c.family);
    if (families.has(family) && families.get(family) !== c.split) throw new Error('Family overlap across splits');
    families.set(family, c.split);
    for (const record of c.records) {
      // Evaluation text must never import confirmations, predictions or source overrides.
      if (!nonblank(record.id) || !nonblank(record.title)
        || Object.keys(record).some(k => !['id', 'title', 'date', 'text'].includes(k))) {
        throw new Error('Only plain text records with ID, title and date are allowed');
      }
    }
    const signature = JSON.stringify(c.records.map(d => [d.date, normalize(d.text)]).sort());
    if (packets.has(signature) && packets.get(signature) !== c.split) throw new Error('Source overlap across splits');
    packets.set(signature, c.split);
  }
  return {manifest, manifestSha256: sha256(raw), dataset, reference};
}
