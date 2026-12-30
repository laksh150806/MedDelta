import {isDeepStrictEqual as equal} from 'node:util';
import {aligned, FIELDS} from '../../dist/nlp/schema.js';

const ratio = (n,d) => d ? n/d : null;
const fraction = (correct,total) => ({correct,total,rate:ratio(correct,total)});
const anchor = m => m.name.start + ':' + m.name.end;
const temporal = ['date','duration','taper'];
const label = m => m ? m.action?.value ?? 'listed' : 'absent';
function count(matrix, target, prediction) {
  matrix[target] ??= {};
  matrix[target][prediction] = (matrix[target][prediction] ?? 0) + 1;
}

export function score(rows, predict) {
  let predicted = 0, entities = 0, matches = 0, exact = 0, covered = 0, wrong = 0;
  let positives = 0, falseAccept = 0, unsupported = 0, evidence = 0, alignedCount = 0;
  let negatives = 0, scope = 0, timed = 0, timeExact = 0, fieldCount = 0, fieldMatches = 0;
  const fields = Object.fromEntries(FIELDS.map(k => [k,{correct:0,total:0}]));
  const actionConfusion = {}, decisionConfusion = {}, errors = [], categories = {};
  for (const {id,category,text,gold} of rows) {
    const output = predict(text);
    const target = new Map(gold.map(m => [anchor(m),m]));
    const result = new Map(output.map(m => [anchor(m),m]));
    if (output.length !== result.size) throw new Error('Repeated predicted name span');
    const same = equal(gold,output);
    const stats = categories[category] ??= {total:0,exact:0,covered:0};
    stats.total++;
    stats.exact += Number(same);
    stats.covered += Number(!!output.length);
    entities += gold.length;
    predicted += output.length;
    if (same) exact++;
    if (gold.length) positives++;
    if (output.length) {
      covered++;
      if (!same) wrong++;
      if (!gold.length) falseAccept++;
    }
    count(decisionConfusion,gold.length?'extract':'withhold',output.length?'extract':'withhold');
    const differences = new Set();
    let unsupportedHere = false;
    for (const key of new Set([...target.keys(),...result.keys()])) {
      const expected = target.get(key), actual = result.get(key);
      count(actionConfusion,label(expected),label(actual));
      if (expected && actual) matches++;
      for (const field of FIELDS) {
        const ref = expected?.[field], pred = actual?.[field];
        const agrees = equal(ref,pred);
        if (ref && field !== 'name') {
          fields[field].total++;
          fieldCount++;
          if (agrees) { fields[field].correct++; fieldMatches++; }
        }
        if (pred) {
          evidence++;
          if (aligned(text,field,pred)) alignedCount++;
          if (!agrees) unsupportedHere = true;
        }
        if (!agrees) differences.add(field);
      }
      if (actual && expected && ['negation','condition','uncertainty'].some(k=>expected[k] && !actual[k])) {
        unsupportedHere = true;
      }
    }
    if (unsupportedHere) unsupported++;
    if (gold.some(m => m.negation)) {
      negatives++;
      if (gold.length === output.length && gold.every(m => {
        const p = result.get(anchor(m));
        return p && equal(p.negation,m.negation) && equal(p.action,m.action);
      })) scope++;
    }
    if (gold.some(m => temporal.some(k => m[k]))) {
      timed++;
      if (gold.length === output.length && gold.every(m => {
        const p = result.get(anchor(m));
        return p && temporal.every(k => equal(p[k],m[k]));
      })) timeExact++;
    }
    if (!same) errors.push({id,kind:!output.length?'miss':!gold.length?'false-accept':'mismatch',fields:[...differences]});
  }
  delete fields.name;
  const n = rows.length;
  return {
    total:n, entities:{matched:matches,predicted,reference:entities,precision:ratio(matches,predicted),
      recall:ratio(matches,entities),f1:ratio(2*matches,predicted+entities)},
    fields:fraction(fieldMatches,fieldCount), byField:fields, exact:fraction(exact,n),
    positiveExact:fraction(covered-wrong,positives),negationScope:fraction(scope,negatives),
    temporal:fraction(timeExact,timed),evidenceAlignment:fraction(alignedCount,evidence),
    abstention:fraction(n-covered,n),wrongCovered:fraction(wrong,covered),
    falseAcceptance:fraction(falseAccept,n-positives),unsupported:fraction(unsupported,covered),
    actionConfusion,decisionConfusion,categories,errors,
  };
}
