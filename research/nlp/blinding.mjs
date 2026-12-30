import {randomUUID, randomInt} from 'node:crypto';
import {validateMentions} from '../../dist/nlp/schema.js';
import {isDeepStrictEqual} from 'node:util';

export function packet(rows) {
  const seen = new Set();
  if (!rows.length) throw new Error('Empty packet');
  const key = [];
  const forms = rows.map(({id,text}) => {
    if (typeof id !== 'string' || !id.trim() || seen.has(id) || typeof text !== 'string' || !text.trim()) {
      throw new Error('Invalid or duplicate source');
    }
    seen.add(id);
    const code = randomUUID();
    key.push({code,id});
    return {code,text,decision:null,mentions:[],reason:''};
  });
  for (let i=forms.length-1; i>0; i--) {
    const j = randomInt(i+1);
    [forms[i],forms[j]] = [forms[j],forms[i]];
  }
  return {forms,key};
}

export function agreement(forms, a, b) {
  function index(review) {
    const map = new Map(review.map(r=>[r.code,r]));
    if (map.size !== forms.length || map.size !== review.length) throw new Error('Incomplete or duplicate review');
    return map;
  }
  const first=index(a), second=index(b);
  let decisions=0, exact=0, firstExtract=0, secondExtract=0, shared=0, nA=0, nB=0;
  const disputed=[];
  for (const {code,text} of forms) {
    const x=first.get(code), y=second.get(code);
    for (const row of [x,y]) {
      if (!row || row.text !== text || typeof row.reason !== 'string' || !row.reason.trim() ||
        !['extract','withhold'].includes(row.decision) ||
        (row.decision==='extract') !== Boolean(row.mentions?.length)) throw new Error('Invalid or altered review');
      validateMentions(text,row.mentions);
    }
    firstExtract += Number(x.decision==='extract');
    secondExtract += Number(y.decision==='extract');
    decisions += Number(x.decision===y.decision);
    if (isDeepStrictEqual(x.mentions,y.mentions)) exact++;
    else disputed.push(code);
    nA += x.mentions.length;
    nB += y.mentions.length;
    shared += x.mentions.filter(m=>y.mentions.some(n=>isDeepStrictEqual(n.name,m.name))).length;
  }
  const total=forms.length;
  const chanceNumerator=firstExtract*secondExtract+(total-firstExtract)*(total-secondExtract);
  const denominator=total*total-chanceNumerator;
  return {total,decisions,exact,disputed,firstExtract,secondExtract,
    kappa:denominator ? (decisions*total-chanceNumerator)/denominator : null,
    nameF1:nA+nB ? 2*shared/(nA+nB) : null};
}
