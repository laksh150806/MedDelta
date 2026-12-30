import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {evaluateExternal,hash} from '../research/nlp/external.mjs';

const [dir,option]=process.argv.slice(2);
if (!dir || (option && option!=='--check')) throw new Error('Use an external dataset directory and optionally --check');
const raw = readFileSync(join(dir,'manifest.json'),'utf8');
const result = evaluateExternal(JSON.parse(raw),readFileSync(join(dir,'evaluation.jsonl'),'utf8'));
const bytes = JSON.stringify({...result,manifestSha256:hash(raw)},null,2)+'\n';
const target = 'artifacts/nlp-'+hash(bytes)+'.json';
if (option === '--check') {
  if (readFileSync(target,'utf8') !== bytes) throw new Error('Changed external report');
} else {
  mkdirSync('artifacts',{recursive:true});
  writeFileSync(target,bytes,{mode:0o600,flag:'wx'});
}
console.log(target);
