import {parseRecord} from '../../dist/engine.js';
import {suggestLine} from '../../dist/extraction.js';
import {validFields} from '../../dist/review.js';
import {extract} from '../../dist/nlp/extract.js';

// Adapt the old structured fields back to original spans. Do not add
// semantics the legacy models do not produce, such as negation or duration.
function legacy(text, expanded) {
  const fields = expanded ? suggestLine(text).fields :
    parseRecord({text,id:'test',date:'2026-01-01'}).events[0];
  if (!validFields(fields)) return [];
  const out = {};
  function mark(key, match, value) {
    if (match) out[key] = {start:match.index,end:match.index+match[0].length,value:value ?? match[0]};
  }
  const offset = text.toLowerCase().indexOf(fields.name.toLowerCase());
  if (offset === -1) return [];
  out.name = {start:offset,end:offset+fields.name.length,value:text.slice(offset,offset+fields.name.length)};
  if (fields.action !== 'listed') {
    const cue = text.slice(0,offset).match(/\b(?:start|continue|stop|change|keep|increase|discontinue|begin|cease|initiate|reduce|maintain|decrease|adjust|commence|update)\b/i);
    const fallback = text.slice(0,offset).match(/\S+/);
    mark('action',cue || fallback,fields.action);
  }
  if (fields.action !== 'stop') {
    mark('quantity',text.match(/\d+(?:\.\d+)?/));
    mark('unit',text.match(/\b(?:mg|mcg|ml|g|units?)\b/i));
    if (fields.route !== 'unspecified') mark('route',text.match(/\b(?:orally|oral|by mouth|topically|topical)\b/i));
    mark('frequency',text.match(/\b(?:(?:once|twice|three times) (?:daily|weekly|a day|a week)|daily|weekly|every day|as needed)\b/i));
  }
  return [out];
}

function grams(word) {
  return new Set(('^'+word.toLowerCase()+'$').match(/.(?=..)/g)?.map((_,i) =>
    ('^'+word.toLowerCase()+'$').slice(i,i+3)) || []);
}

// Nearest labelled action by character-trigram Dice similarity. Deduplicate
// training cues so the number of substitutions gives no extra votes.
export function fitCues(development) {
  const examples = new Map();
  for (const {text,gold} of development) for (const {action} of gold) {
    if (!action) continue;
    const cue = text.slice(action.start,action.end).toLowerCase();
    examples.set(cue,{label:action.value,features:grams(cue)});
  }
  return word => {
    const query = grams(word);
    let best = 0, label;
    for (const example of examples.values()) {
      const overlap = [...query].filter(f => example.features.has(f)).length;
      const score = 2 * overlap / (query.size + example.features.size);
      if (score > best) { best = score; label = example.label; }
      else if (score === best && example.label !== label) label = null;
    }
    return best >= 0.42 ? label : null;
  };
}

export function methods(development) {
  const classify = fitCues(development);
  return {
    strict:text => legacy(text,false),
    linear:text => legacy(text,true),
    clauses:text => extract(text),
    trigram:text => extract(text,{classify}),
    noScope:text => extract(text,{scope:false}),
    noSplit:text => extract(text,{split:false}),
  };
}
