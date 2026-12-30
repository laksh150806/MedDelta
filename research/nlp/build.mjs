// Offline authorship tool. Markup declares the gold spans, with no extractor imports.
import {readFileSync, writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root = new URL('./v1/', import.meta.url);
const read = name => readFileSync(new URL(name,root),'utf8');
const hash = text => createHash('sha256').update(text).digest('hex');
const variants = {
  a: 'Zelvion Mirtilo Qavena Ulvora Trispen Noxilo'.split(' '),
  z: 'Jorvix Wynala Velpira Oroven Dilvex Fenlume'.split(' '),
  i: 'Eslivon Toviren Beralon Pelimo Zarulen Kwivon'.split(' '),
  n: ['0.25','1','2.5','5','0.05','10'], m: ['2','3','5','10','0.5','20'],
  d: ['2','4','5','7','10','14'], u: ['mg','mcg','mg','units','g','ml'],
  r: ['oral','orally','oral','orally','topical','topically'],
  f: ['daily','once daily','twice daily','weekly','three times daily','once weekly'],
  g: ['every day','once a day','twice a day','three times a day','once a week','daily'],
  b: ['BID','TID','bid','tid','BID','TID'],
  c: ['the review is delayed','the form is unsigned','the test is pending','the date changes','the label differs','the check fails'],
  t: ['2026-01-03','2026-03-17','2026-04-30','2026-07-08','2026-09-21','2026-12-31'],
};
const source = read('families.txt');
const rows = {development:[], evaluation:[]};
let split = 'development';
const families = new Set(), texts = new Set(), patterns = new Map();
for (const spec of source.trim().split('\n')) {
  if (spec.startsWith('# Evaluation')) split = 'evaluation';
  if (spec.startsWith('#')) continue;
  const [,family,category,pattern] = spec.match(/^(\S+) (\S+) (.+)$/);
  assert(!families.has(family));
  families.add(family);
  const structure = pattern.replace(/\[([^=|]+)(?:=[^|]+)?\|[^\]]+\]/g, '$1').toLowerCase();
  assert(!patterns.has(structure) || patterns.get(structure) === split, family);
  patterns.set(structure, split);
  for (let k=0; k<6; k++) {
    const template = pattern.replace(/\$(\w)/g, (_, key) => variants[key][k]);
    let text = '';
    const gold = [];
    if (template.startsWith('!')) text = template.slice(1);
    else for (const [index, piece] of template.split('§').entries()) {
      if (index%2) { text += piece; continue; }
      const fields = {};
      let last = 0;
      for (const m of piece.matchAll(/\[(\w+)(?:=(\w+))?\|([^\]]+)\]/g)) {
        const [,field,label,raw] = m;
        assert(!fields[field]);
        text += piece.slice(last,m.index);
        fields[field] = {start:text.length,end:text.length+raw.length,value:label ?? raw};
        text += raw;
        last = m.index + m[0].length;
      }
      text += piece.slice(last);
      assert(fields.name);
      gold.push(fields);
    }
    assert(!texts.has(text) && !text.includes('$'));
    texts.add(text);
    rows[split].push({id:family+'-'+(k+1),family,category,text,gold});
  }
}
function persist(file, output) {
  if (process.argv.includes('--create')) writeFileSync(new URL(file,root),output,{flag:'wx'});
  else assert.equal(hash(read(file)),hash(output),'Drift in '+file);
}
const files = {'families.txt':hash(source)};
for (const [name,data] of Object.entries(rows)) {
  const jsonl = data.map(row=>JSON.stringify(row)).join('\n')+'\n';
  files[name+'.jsonl'] = hash(jsonl);
  persist(name+'.jsonl',jsonl);
  console.log(name, data.length, 'cases,', data.filter(r=>!r.gold.length).length, 'require abstention');
}
persist('manifest.json', JSON.stringify({
  id:'meddelta-instructions-v1',schema:'meddelta-spans-v1',authorship:'Developer-authored fictional templates. No pharmacist review. No independent test.',
  split:'Disjoint construction families, six variants each. Shared vocabulary and attributes.',
  files,
},null,2)+'\n');
