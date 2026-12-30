import {unclearName} from '../hybrid/proposals.js';
import {parseRecord as legacyParse} from '../engine.js';
import {compareTimeline} from '../temporal.js';
import {extractionDraft as legacyDraft} from '../extraction.js';
import {reviewMatches} from '../review.js';
import {sourceLocation, needsOcrReview} from '../provenance.js';
import {draft, suspicious} from './extract.js';

export const VERSION = '0.7.0';
// General words and field markers can fit the legacy name grammar. They are
// never sufficient identification. This screen is not a drug dictionary.
const vague = /\b(?:temporarily|permanently|everything|something|nothing|medicine|medicines|drug|drugs|pills?|vitamins?|supplements?|medication|medications|it|this|that|immediately|unknown|unsure|unclear|example|pending|dose|strength|possibly|pause|restarting|discharge|effective)\b/i;
const unsafeName = name => unclearName(name) || vague.test(name);
const reason = 'Possible directive, field label or ambiguous identity. Check the original manually.';

export function parseRecord(doc) {
  const parsed = legacyParse(doc);
  const unsafe = suspicious(doc.text);
  parsed.events = parsed.events.filter(e => {
    if (!unsafe && !unsafeName(e.name)) return true;
    parsed.issues.push({docId:doc.id, line:e.line, text:e.source, reason});
    return false;
  });
  return parsed;
}

export function compareRecords(docs) {
  return compareTimeline(docs,docs.map(parseRecord));
}

export function extractionDraft(doc) {
  const unsafe = suspicious(doc.text);
  return legacyDraft(doc).map(row =>
    unsafe || (row.fields && unsafeName(row.fields.name)) ?
      {...row,blocked:true,confirmed:false,fields:null,reason} : row);
}

export function spanDrafts(doc) {
  if (suspicious(doc.text)) return [];
  const prior = reviewMatches(doc,doc.extractionReview) ? doc.extractionReview.spanReview : null;
  return doc.text.split('\n').flatMap((text,index) => {
    if (!text.trim()) return [];
    const line = index+1;
    const entry = draft(text,{
      documentId:doc.id, line, date:doc.date, ocr:needsOcrReview(doc),
      location:sourceLocation(doc,line,text.trim()),
    });
    if (!entry.mentions.length || entry.mentions.some(m => unsafeName(m.fields.name.value))) return [];
    const previous = prior?.find(r => r.source.line === line && r.text === text);
    if (previous && JSON.stringify(entry.mentions) === JSON.stringify(previous.mentions)) {
      entry.confirmation = previous.confirmation;
    }
    return [entry];
  });
}

export function countsOnly(result) {
  const counts = {};
  for (const item of result.items) counts[item.status] = (counts[item.status] || 0)+1;
  return {application:'MedDelta',version:VERSION,scope:'Aggregate counts only. May still be sensitive.',
    blocked:result.blocked,issues:result.issues.length,counts};
}
