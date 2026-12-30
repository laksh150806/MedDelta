// Offline demonstration terminology. None of these associations are drug facts.
import {candidates} from '../hybrid/identity.js';

const routes=new Map([['F07','topical'],['F08','oral']]);
const normalize=s=>s.toLowerCase().trim().replace(/\s+/g,' ');
const combination=s=>normalize(s).split(/\s*\+\s*/).sort().join(' + ');
const aliases=new Map([['po','oral'],['by mouth','oral'],['orally','oral'],['topically','topical']]);
export const route=s=>aliases.get(normalize(s))??normalize(s);
export function lookup(original,{strength='',form='',route:via='',dose=''}={}) {
  if([original,strength,form,via,dose].some(x=>typeof x!=='string'||x.length>100))throw Error('Invalid identity query');
  const key=original.includes('+')?combination(original):original;
  const reversed=original.includes('+');
  const orderings=reversed?[key,key.split(' + ').reverse().join(' + ')]:[key];
  const unique=new Map(orderings.flatMap(term=>candidates(term,{strength,form}).options.map(o=>[o.id,o])));
  const options=[...unique.values()].map(o=>{
    const expected=routes.get(o.id)??'oral';
    const conflicts=[...o.conflicts];
    if(via && route(via)!==expected)conflicts.push('route');
    return {...o,route:expected,conflicts,reason:reversed?'ingredient-set':o.reason,
      score:o.score-(conflicts.includes('route')?4:0)};
  }).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id));
  const exact=options.filter(o=>o.reason==='literal'&&!o.conflicts.length);
  const possible=options.filter(o=>!o.conflicts.length);
  const ambiguous=normalize(original).length<4 || !exact.length || exact.length!==1 ||
    possible.some(o=>o.id!==exact[0].id && o.reason!=='literal');
  return {catalogue:'fictional-2',original,strength,form,route:via,dose,options,
    suggestion:ambiguous?null:exact[0].id,requiresConfirmation:true,confirmedId:null};
}

export function identityBarrier(a,b){
  const x=a.fields,y=b.fields;
  if (normalize(x.name.value)!==normalize(y.name.value))return 'Different literal names';
  for(const k of ['identity','ingredient','strength','route']){
    const norm=k==='route'?route:k==='ingredient'?combination:normalize;
    if((x[k]||y[k]) && (!x[k]||!y[k]||norm(x[k].value)!==norm(y[k].value)))return 'Unresolved '+k;
  }
  if(x.unit&&y.unit&&normalize(x.unit.value)!==normalize(y.unit.value))return 'Different written units';
  return null;
}
