import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {methods} from './methods.mjs';
import {score} from './metrics.mjs';
import {validateMentions} from '../../dist/nlp/schema.js';

const read = file => readFileSync(new URL(file,import.meta.url),'utf8');
const sha = data => createHash('sha256').update(data).digest('hex');
export const manifest = JSON.parse(read('v1/manifest.json'));
export function load(split) {
  const file = split+'.jsonl';
  const raw = read('v1/'+file);
  if (sha(raw) !== manifest.files[file]) throw new Error('Modified dataset');
  const rows = raw.trimEnd().split('\n').map(JSON.parse);
  for (const r of rows) validateMentions(r.text,r.gold);
  return rows;
}
export function run(check) {
  const development = load('development');
  const pipelines = methods(development);
  const sourceFiles = ['runner.mjs','metrics.mjs','methods.mjs','../../dist/nlp/extract.js','../../dist/nlp/schema.js',
    ...['action-model','classifier','extraction','engine','language','dates','amounts','temporal','review','provenance'].map(f=>'../../dist/'+f+'.js')];
  const report = {
    protocol:'meddelta-spans-eval-v1',manifest,
    sources:Object.fromEntries(sourceFiles.map(f=>[f,sha(read(f))])),
    results:{},
  };
  for (const split of ['development','evaluation']) {
    const rows = load(split);
    const results = report.results[split] = {};
    for (const [name,predict] of Object.entries(pipelines)) {
      const r = results[name] = score(rows,predict);
      console.log(split,name,r.exact.correct,'/',rows.length,'exact,',r.wrongCovered.correct,'wrong covered');
    }
  }
  const output = JSON.stringify(report,null,2)+'\n';
  if (check) {
    if (read('results.json') !== output) throw new Error('Span report drift');
  } else writeFileSync(new URL('results.json',import.meta.url),output);
}
