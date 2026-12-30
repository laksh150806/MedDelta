import {validDate} from '../dates.js';
import {validAmount} from '../amounts.js';
import {supportedName} from '../language.js';
import {annotate, validateMentions} from './schema.js';

const lexicon = new Map(Object.entries({
  start:['start','begin','initiate','commence'],
  stop:['stop','cease','discontinue'],
  hold:['hold','pause','withhold'],
  restart:['restart','restarting','resume'],
  continue:['continue','maintain','keep'],
  change:['increase','decrease','change','adjust','reduce','taper'],
}).flatMap(([event, words]) => words.map(word => [word,event])));

export function suspicious(text) {
  return /[<>\u202a-\u202e\u2066-\u2069]|\b(?:system|assistant|developer)\s*:|\b(?:ignore|override|prompt|password|confirmed|example only)\b/i.test(text);
}

const invalid = () => { throw new SyntaxError('Unresolved clause'); };

// A cursor, rather than global field searches, prevents a second clause lending
// its missing units or schedule to the first. Every non-space token is consumed.
function clause(raw, base, {scope, classify}) {
  let pos = 0;
  const fields = {};
  function take(key, pattern, normalize) {
    const match = raw.slice(pos).match(pattern);
    if (!match) return false;
    const value = match[0];
    if (key) {
      if (fields[key]) invalid();
      fields[key] = {start:base+pos, end:base+pos+value.length, value:normalize ? normalize(value) : value};
      if (!fields[key].value) invalid();
    }
    pos += value.length;
    pos += raw.slice(pos).match(/^\s*/)[0].length;
    return true;
  }
  take(null,/^\s+/);
  take(null,/^please\s+/i);
  if (take('condition',/^if [a-z -]{2,80}(?=,)/i)) take(null,/^,/);
  take('uncertainty',/^(?:possibly consider|possibly|consider|maybe)\b/i);
  const negative = take('negation',/^(?:do not|never|don't)\b/i);
  if (negative && !scope) delete fields.negation; // research ablation only
  const token = raw.slice(pos).match(/^[a-z]+\b/i)?.[0]?.toLowerCase();
  if (lexicon.has(token)) {
    take('action',/^[a-z]+/i, word => classify ? classify(word.toLowerCase()) : lexicon.get(token));
    take(null,/^taking\b/i);
  }
  if (negative && !fields.action) invalid();
  if (!take('name',/^[a-z][a-z-]{1,59}(?=\s|$|\()/i) || !supportedName(fields.name.value)
    || lexicon.has(fields.name.value.toLowerCase())) invalid();
  if (take(null,/^\(ingredient\s+/i)) {
    if (!take('ingredient',/^[a-z][a-z-]+/i) || !take(null,/^\)/)) invalid();
  }
  if (take(null,/^\(id\s+/i)) {
    if (!take('identity',/^[a-z0-9-]+/i) || !take(null,/^\)/)) invalid();
  }
  if (take(null,/^strength\s+/i)) {
    if (!take('strength',/^\d+(?:\.\d+)?\s*(?:mcg|mg|g|ml|units?)\b/i) || !take(null,/^,/)) invalid();
  }
  if (take(null,/^from\s+/i)) {
    if (!take('previous',/^\d+(?:\.\d+)?\s*(?:mcg|mg|g|ml|units?)\b/i) || !/^to\s+/i.test(raw.slice(pos))) invalid();
  }
  const target = take(null,/^to\s+/i);
  const dose = take(null,/^dose\s+/i);
  if ((target || fields.previous) && fields.action?.value !== 'change') invalid();
  const amount = take(dose ? 'dose' : 'quantity',/^\d+(?:\.\d+)?/);
  if ((target || dose) && !amount) invalid();
  if (amount && (!validAmount((fields.dose || fields.quantity).value)
    || !take('unit',/^(?:mcg|mg|g|ml|units?|tablets?|capsules?)\b/i))) invalid();
  take('route',/^(?:by mouth|orally|oral|topically|topical|po|iv|im|subcutaneously)\b/i);
  take('frequency',/^(?:(?:once|twice|three times) (?:daily|weekly|a day|a week)|daily|weekly|every day|as needed|bid|tid|q\d{1,2}h)\b/i);
  take('duration',/^for [1-9]\d{0,2} (?:days?|weeks?|months?)\b/i);
  take('date',/^(?:(?:on|effective) \d{4}-\d{2}-\d{2}|tomorrow|today|after discharge)\b/i);
  if (fields.date && /\d/.test(fields.date.value) && !validDate(fields.date.value.slice(-10))) invalid();
  if (take(null,/^,\s*(?=then )/i)) {
    if (!take('taper',/^then (?:stop|\d+(?:\.\d+)? (?:mg|mcg|g) for \d+ days?)\b/i)) invalid();
  }
  take('condition',/^(?:if|unless) [a-z -]{2,80}$/i);
  if (fields.condition && /\b(stop|hold|restart|change|continue|start|discontinue|never|then|and|or)\b/i.test(fields.condition.value)) invalid();
  if (pos !== raw.length || (!fields.action && !amount)) invalid();
  for (const key of ['strength','previous','taper']) {
    const number = fields[key]?.value.match(/\d+(?:\.\d+)?/)?.[0];
    if (number && !validAmount(number)) invalid();
  }
  return fields;
}

export function extract(text, {split = true, scope = true, classify} = {}) {
  if (typeof text !== 'string' || text.length > 2000 || /[\r\n]/.test(text) || suspicious(text)) return [];
  const line = text.replace(/\.\s*$/, '');
  const mentions = [];
  let start = 0;
  try {
    if (split) {
      const boundaries = /;\s*|\.\s+|,?\s+(?:and|but)\s+/gi;
      for (const match of line.matchAll(boundaries)) {
        if (mentions.length >= 31) invalid();
        mentions.push(clause(line.slice(start,match.index),start,{scope,classify}));
        start = match.index + match[0].length;
      }
    }
    mentions.push(clause(line.slice(start),start,{scope,classify}));
    // A shared verb or amount cannot be distributed safely across names.
    if (mentions.length > 1 && mentions.some(m => !m.action ||
      (['start','change','continue'].includes(m.action.value) && !m.quantity && !m.dose))) invalid();
    validateMentions(text,mentions);
    return mentions;
  } catch (error) {
    if (error instanceof SyntaxError) return [];
    throw error;
  }
}

// Only locally reproducible proposals can enter the human review queue.
// Exact reproduction is intentionally stricter than checking substring offsets.
export function draft(text, source, candidate = extract(text)) {
  validateMentions(text,candidate);
  if (JSON.stringify(candidate) !== JSON.stringify(extract(text))) throw new Error('Unsupported proposal');
  return annotate(text,candidate,source);
}
