// No reuse of extractor logic for the hand-annotated stress set.
import {readFileSync} from 'node:fs';
import {extract} from '../../dist/nlp/extract.js';
import {score} from './metrics.mjs';
import {validateMentions} from '../../dist/nlp/schema.js';
const lines = readFileSync(new URL('stress.txt',import.meta.url),'utf8').trim().split('\n').filter(s=>!s.startsWith('#'));
const rows = lines.map((line,i) => {
  let text = '', pos = 0;
  const gold = [];
  if (line.startsWith('!')) text = line.slice(1);
  else {
    for (const m of line.matchAll(/\[(\w+)(?:=(\w+))?\|([^\]]+)\]/g)) {
      const [,key,label,raw] = m;
      text += line.slice(pos,m.index);
      if (!gold.length || key === 'action' && gold.at(-1).action) gold.push({});
      gold.at(-1)[key] = {start:text.length,end:text.length+raw.length,value:label??raw};
      text += raw;
      pos = m.index + m[0].length;
    }
    text += line.slice(pos);
  }
  validateMentions(text,gold);
  return {id:i+1,category:'stress',gold,text};
});
const result = score(rows, extract);
console.log(JSON.stringify({exact:result.exact,wrong:result.wrongCovered,unsafe:result.falseAcceptance,errors:result.errors}));
