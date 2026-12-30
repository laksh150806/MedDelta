import {extract,suspicious} from '../nlp/extract.js';
import {validateMentions} from '../nlp/schema.js';

const vague=/\b(?:it|this|that|everything|something|anything|nothing|medicines?|medications?|supplements?|tablets?|vitamins?|inhalers?|treatments?|drugs?|therapy|pills?|liquids?|capsules?|creams?|injections?|drops?|water|food|permanently|temporarily|gradually|immediately|abruptly|completely|slowly|unknown|unclear|example|sample|confirmed|today|now)\b/i;
export const unclearName = name => !name || vague.test(name);

// Extend a single known production at a time. Map all changed offsets back
// to the original line and reject a field that crosses an edit boundary.
function replacePhrase(text,match,substitute,field) {
  const left=match.index, right=left+substitute.length, delta=match[0].length-substitute.length;
  const changed=extract(text.slice(0,left)+substitute+text.slice(left+match[0].length));
  let found=false;
  for (const fields of changed) for (const [key,s] of Object.entries(fields)) {
    if (s.end<=left) continue;
    if (s.start>=right) { s.start+=delta; s.end+=delta; continue; }
    if (key!==field || s.start!==left || s.end!==right) return [];
    s.value=match[0]; s.end+=delta; found=true;
  }
  return found?changed:[];
}

export function constrained(text) {
  if(typeof text!=='string'||text.length>2000||suspicious(text))return [];
  let rows=extract(text);
  if (!rows.length) {
    const alternatives=[
      [/\b(?:nightly|every other day|on alternate days|on Mondays and Thursdays)\b/i,'daily','frequency'],
      [/\bin (?:two|[1-9]\d?) (?:days?|weeks?)\b/i,'tomorrow','date'],
      [/\b[A-Z][a-z]{2,30} (?:Plus|XR|citrate)\b/,'Placeholder','name'],
      [/\bthen [1-9]\d*(?:\.\d+)? mg for [1-9]\d? days, then stop\b/i,'then stop','taper'],
    ];
    for(const [pattern,word,key] of alternatives) {
      const m=text.match(pattern);
      if (m) rows=replacePhrase(text,m,word,key);
      if(rows.length) break;
    }
    const mix=text.match(/\(ingredients ([a-z]+ \+ [a-z]+)\)/i);
    if(!rows.length && mix) {
      const start=mix.index+'(ingredients '.length;
      const proxy='(ingredient Placeholder)';
      rows=extract(text.replace(mix[0],proxy));
      if (rows.length!==1 || !rows[0].ingredient) return [];
      for(const [key,s] of Object.entries(rows[0])) {
        if(key==='ingredient') Object.assign(s,{start,end:start+mix[1].length,value:mix[1]});
        else if (s.start>mix.index) {s.start+=mix[0].length-proxy.length;s.end+=mix[0].length-proxy.length;}
      }
    }
  }
  if(rows.some(r=>unclearName(r.name.value)))return [];
  try { validateMentions(text,rows); } catch {return [];}
  return rows;
}

const equalSpan = (a,b) => a?.start===b?.start && a?.end===b?.end && a?.value===b?.value;
export function corroborate(text, candidate, {namesOnly=false}={}) {
  const rule=constrained(text);
  try { validateMentions(text,candidate); } catch { return []; }
  if(!rule.length || candidate.length!==rule.length) return [];
  const agrees=rule.every((m,i)=>{
    const other=candidate[i];
    if(namesOnly) return equalSpan(m.name,other.name);
    return Object.keys(m).length===Object.keys(other).length &&
      Object.keys(m).every(k=>equalSpan(m[k],other[k]));
  });
  return agrees?rule:[];
}

export function propose(text,source,model) {
  if(!source?.documentId || !Number.isInteger(source.line) || source.line<1)throw new Error('Missing evidence source');
  const base={schema:'meddelta-proposal-v1',source,text,method:'clause-v2 + transformer',
    version:model.version,confirmation:'pending'};
  if(!constrained(text).length) return {...base,reason:'Unsupported or ambiguous source',mentions:[]};
  const matches=corroborate(text,model.predict(text).mentions);
  const mentions=matches.map(row=>Object.fromEntries(Object.entries(row).map(([key,s])=>[key,{
    ...s,documentId:source.documentId,line:source.line,original:text.slice(s.start,s.end),
    method:base.method,modelVersion:model.version,evidence:'source-aligned',
    uncertainty:key==='quantity'?'role-ambiguous':row.uncertainty?'hedged':'unverified',
    confirmation:'pending',
  }])));
  return {...base,reason:mentions.length?null:'Missing or conflicting model evidence',mentions};
}
