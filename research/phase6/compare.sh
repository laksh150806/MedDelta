#!/usr/bin/env bash
# Repository root, trusted Linux, candidate Python executable as first argument.
set -euo pipefail
umask 077
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp"/{dist/hybrid,dist/nlp,platform,research/phase5}
cp package.json "$tmp"
cp dist/*.js "$tmp/dist/"
cp -r dist/longitudinal "$tmp/dist"
cp dist/hybrid/*.js "$tmp/dist/hybrid"
cp dist/nlp/*.js "$tmp/dist/nlp"
cp platform/history.mjs "$tmp/platform"
cp research/phase5/{manifest.json,development.jsonl,challenge.jsonl,evaluate.mjs} "$tmp/research/phase5/"
env -i PATH=/usr/bin:/bin "$1" -I scripts/offline_replay.py compare 3>"$tmp/dist/hybrid/token-model.json" >&2
sed -i -e 's/179347/179368/' -e 's/38f7ede18569fa52c61449df77c29b01884983c7dfc90c293566562255843a28/2c1d76ef1cda01b8e64ae2f5c0214bb76fe70be98920eaa3c8f3dfdeabebb6b2/' "$tmp/dist/hybrid/transformer.js"
node --input-type=module - "$tmp" <<'JS'
import {readFileSync} from 'node:fs';
import {loadTagger,modelDigest} from './dist/hybrid/transformer.js';
const p=process.argv[2];
const other=await import(p+'/dist/hybrid/transformer.js');
const a=await loadTagger(readFileSync('dist/hybrid/token-model.json'));
const b=await other.loadTagger(readFileSync(p+'/dist/hybrid/token-model.json'));
const candidate=(await import(p+'/research/phase5/evaluate.mjs')).study().report;
const historical=JSON.parse(readFileSync('research/phase5/results.json'));
const rows=readFileSync('research/phase5/challenge.jsonl','utf8').trim().split('\n').map(JSON.parse);
const docs=rows.flatMap(r=>r.docs);
const changed=docs.filter(d=>JSON.stringify(a.predict(d.text))!==JSON.stringify(b.predict(d.text)));
const result={version:'md-token-1-torch216-trial',historical:modelDigest,candidate:other.modelDigest,docs:docs.length,changed:changed.length,
 uniqueChanged:new Set(changed.map(d=>d.text)).size};
for(const key of ['neural','hybrid']){
 const now=candidate.results[key],old=historical.results[key];
 result[key]={identicalReport:JSON.stringify(now)===JSON.stringify(old),exact:now.exact,accepted:now.accepted,wrong:now.incorrect,edgeExact:now.edgeExact};
}
console.log(JSON.stringify(result,null,2));
JS
