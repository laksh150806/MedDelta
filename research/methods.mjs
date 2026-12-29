// Node-only experiments. Never mark a model output as a human confirmation.
import {parseRecord} from '../dist/engine.js';
import {compareTimeline} from '../dist/temporal.js';
import {suggestLine} from '../dist/extraction.js';
import {validFields} from '../dist/review.js';
import {predictCase} from '../dist/validation/benchmark.js';

export const methods = {
  full: {history: 'full', extraction: 'strict', normalizeMass: true},
  pair: {history: 'pair', extraction: 'strict', normalizeMass: true},
  literal: {history: 'full', extraction: 'strict', normalizeMass: false},
  expanded: {history: 'full', extraction: 'unreviewed', normalizeMass: true, negation: true},
  withoutNegation: {history: 'full', extraction: 'unreviewed', normalizeMass: true, negation: false},
};

function experimentRecord(doc, options) {
  const {events, issues} = parseRecord(doc);
  if (options.extraction === 'strict') return {events, issues};
  const remaining = [];
  for (const issue of issues) {
    // Never suppress document-level warnings, date problems or missing evidence.
    const fields = issue.line > 0 && suggestLine(issue.text, options).fields;
    if (!validFields(fields)) {
      remaining.push(issue);
      continue;
    }
    const {action, name, amount, unit, route, frequency} = fields;
    events.push({
      docId: doc.id, date: doc.date, line: issue.line, source: issue.text,
      name, key: name.toLowerCase(), action, extraction: 'unreviewed',
      ...(action === 'stop' ? {} : {amount, unit, route, frequency}),
    });
  }
  return {events, issues: remaining};
}

export function runMethod(packet, method) {
  if (!Object.hasOwn(methods, method)) throw new Error('Unknown method');
  if (method === 'full' || method === 'pair') return predictCase(packet, method);
  const options = methods[method];
  const docs = packet.records;
  const result = compareTimeline(docs, docs.map(d => experimentRecord(d, options)), options);
  const item = result.items.find(i => i.key === packet.target.toLowerCase());
  const label = result.blocked || result.issues.length || !item ? 'unresolved' : item.status;
  const evidence = (item?.events || []).map(e => ({
    recordId: e.docId, line: e.line, text: e.source, extraction: e.extraction || 'strict',
  }));
  const aligned = evidence.filter(e =>
    docs.find(d => d.id === e.recordId)?.text.split('\n')[e.line - 1]?.trim() === e.text
  ).length;
  return {
    label, rawStatus: item?.status ?? null, abstained: label === 'unresolved',
    recordsUsed: docs.map(d => d.id),
    issues: result.issues.map(i => ({recordId: i.docId, line: i.line, reason: i.reason})),
    evidence, sourceTextAligned: aligned, sourceTextCount: evidence.length,
  };
}
