export const SCHEMA = 'meddelta-spans-v1';
export const FIELDS = [
  'name', 'identity', 'ingredient', 'action', 'strength', 'dose', 'quantity', 'unit',
  'previous', 'route', 'frequency', 'duration', 'date', 'condition', 'taper',
  'negation', 'uncertainty',
];
export const EVENTS = ['start', 'continue', 'change', 'stop', 'hold', 'restart'];

// Source anchoring checks text integrity. It cannot determine clinical meaning.
export function aligned(text, field, span) {
  return FIELDS.includes(field) && Number.isInteger(span?.start) && Number.isInteger(span?.end)
    && span.start >= 0 && span.end <= text.length && span.end > span.start
    && (field === 'action' ? EVENTS.includes(span.value) : span.value === text.slice(span.start, span.end));
}

export function validateMentions(text, mentions) {
  if (!Array.isArray(mentions) || mentions.length > 32) throw new Error('Invalid mention list');
  let end = 0;
  for (const fields of mentions) {
    if (!fields?.name) throw new Error('Missing name evidence');
    const spans = Object.entries(fields).sort((a,b) => a[1]?.start - b[1]?.start);
    for (const [key, span] of spans) {
      if (!aligned(text,key,span) || span.start < end || Object.keys(span).some(k => !['start','end','value'].includes(k))) {
        throw new Error('Invalid or overlapping field evidence');
      }
      end = span.end;
    }
  }
  return true;
}

export function annotate(text, mentions, source) {
  validateMentions(text, mentions);
  if (!source?.documentId || !Number.isInteger(source.line) || source.line < 1) throw new Error('Missing source');
  return {
    schema:SCHEMA, source, text, confirmation:'pending',
    mentions:mentions.map(fields => ({
      fields,
      status:Object.fromEntries(FIELDS.map(k => [k,
        !fields[k] ? 'missing' : k === 'quantity' ? 'ambiguous' : 'documented'])),
      // Derived interpretation stays separate from the verbatim cues.
      assertion:{status:'inferred', value:fields.negation ? 'negated' :
        fields.uncertainty ? 'uncertain' : fields.condition ? 'conditional' : 'affirmative'},
    })),
  };
}
