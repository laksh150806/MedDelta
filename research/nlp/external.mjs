// Run only on a separately authorized, locked corpus. External rows never
// enter fitCues. Restrict category and case IDs used in aggregate reports.
import {validateMentions} from '../../dist/nlp/schema.js';
import {methods} from './methods.mjs';
import {load, manifest as bundled} from './runner.mjs';
import {score} from './metrics.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';

export const hash = raw => createHash('sha256').update(raw).digest('hex');
const token = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(s) && !Object.hasOwn(Object.prototype,s);
const normalize = s => s.toLowerCase().trim().replace(/\s+/g,' ');

export function evaluateExternal(manifest, raw) {
  if (manifest.schema !== 'meddelta-spans-v1' || !token(manifest.id)
    || manifest.id === 'meddelta-instructions-v1' || !manifest.referenceStatus?.trim()
    || !manifest.authorship?.trim() || hash(raw) !== manifest.sha256) throw new Error('Invalid external manifest or hash');
  const rows = raw.trim().split('\n').map(JSON.parse);
  const development = load('development');
  const known = [...development,...load('evaluation')];
  const families = new Set(known.map(r=>normalize(r.family)));
  const texts = new Set(known.map(r=>normalize(r.text)));
  const ids = new Set();
  for (const row of rows) {
    if (![row.family,row.category,row.id].every(token) || ids.has(row.id) ||
        !row.text.trim() || texts.has(normalize(row.text)) || families.has(normalize(row.family))) {
      throw new Error('Duplicate, invalid or overlapping external record');
    }
    ids.add(row.id);
    texts.add(normalize(row.text));
    validateMentions(row.text,row.gold);
  }
  const frozen = JSON.parse(readFileSync(new URL('results.json',import.meta.url)));
  for (const [file,digest] of Object.entries(frozen.sources)) {
    if (hash(readFileSync(new URL(file,import.meta.url))) !== digest) throw new Error('Method drift');
  }
  if (bundled.files['development.jsonl'] !== frozen.manifest.files['development.jsonl']) throw new Error('Training data drift');
  const results = Object.fromEntries(Object.entries(methods(development)).map(([name,predict])=>[name,score(rows,predict)]));
  return {protocol:frozen.protocol,methods:frozen.sources,training:frozen.manifest.files['development.jsonl'],
    id:manifest.id,sha256:manifest.sha256,scope:'External input. Independent provenance requires coordinator review.',results};
}
