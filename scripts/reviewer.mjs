import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {packet, agreement} from '../research/nlp/blinding.mjs';

const [command,input,a,b] = process.argv.slice(2);
const read = path => readFileSync(path,'utf8').trim().split('\n').map(JSON.parse);
if (command === 'prepare' && input && a && !b) {
  const dir = resolve(a);
  if (dir === resolve('dist') || dir.startsWith(resolve('dist')+'/')) throw new Error('Never place reviews in dist');
  const {forms,key}=packet(read(input));
  mkdirSync(dir,{mode:0o700});
  for (const [name,rows] of [['forms',forms],['private-key',key]]) {
    writeFileSync(join(dir,name+'.jsonl'),rows.map(r=>JSON.stringify(r)).join('\n')+'\n',{flag:'wx',mode:0o600});
  }
  console.log('Prepared',forms.length,'blank forms. Keep the key private.');
} else if (command === 'agreement' && input && a && b) {
  console.log(JSON.stringify(agreement(read(input),read(a),read(b)),null,2));
} else throw new Error('Use prepare SOURCE NEW_DIRECTORY or agreement FORMS REVIEW_A REVIEW_B');
