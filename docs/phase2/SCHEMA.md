# Medication annotations · meddelta-spans-v1

The unit is one source line, containing zero or more medication mentions in reading order. This schema records documentary evidence. All dates, quantities and schedules describe what was written. No conversion to a dose, current regimen or effective date is authorized.

## Format and validation

The frozen benchmark uses the compact reference form. A JSONL row contains id, category, family, text and gold. Gold is an array of field maps. A zero-length array requests whole-line abstention. Every present field contains a start offset, exclusive end offset and value. Indices are UTF-16 code units within the untrimmed line, starting at zero. For example, `Stop Vorelo.` has this reference.

```json
[{"action":{"start":0,"end":4,"value":"stop"},"name":{"start":5,"end":11,"value":"Vorelo"}}]
```

Only the action is canonicalized. Recover its original cue using `text.slice(start,end)`. Other values must match this substring exactly. Mentions must be ordered and all spans nonempty and nonoverlapping. One event per mention, one span per field and at most 32 mentions. The browser annotation layer adds context and status.

| Field | Interpretation |
| --- | --- |
| `name` | Required written name, anchored per occurrence. Repetition does not resolve identity. |
| `identity`, `ingredient` | Explicit product identifier and literal active ingredient respectively. No alias inference. Multiple ingredients requiring distinct links exceed this version. |
| `action` | Explicit cue mapped to start, continue, change, stop, hold or restart. A bare list has no action. A negated action remains a mention of that action. |
| `strength`, `dose`, `unit` | Explicitly marked product strength including its unit, stated dosing amount and its unit. |
| `quantity`, `previous` | Role-ambiguous written number with separate unit, and previous amount including unit in an explicit change. No silent strength/dose choice. |
| `route`, `frequency` | Literal route and schedule, including supported PO, IV, IM, BID, TID and interval notation. OD is ambiguous. |
| `duration`, `date` | Verbatim course length and effective-date phrase. Preserve relative expressions without choosing an anchor. Source date stays separate. |
| `taper` | One subsequent step as a verbatim span including “then”. Longer plans need manual interpretation. |
| `condition`, `negation`, `uncertainty` | Full condition, scoped negative cue and hedge. Retain simultaneous modifiers even when one is visually emphasized. |

`dist/nlp/schema.js` validates these structural invariants. `draft` additionally requires a proposed field map to match a fresh local interpretation of the same text. Aligned substrings alone do not prove that a field has the right meaning. The validator is unsuitable as a standalone authorization gate.

## Browser representation

`source` holds documentId, one-based line, document date, OCR indicator and available original location. Location is null when provenance cannot be matched. The annotation stores schema, original line text, mentions and line-level confirmation. Each mention contains fields, a status map and a derived assertion. The states are documented for explicit evidence, ambiguous for a quantity with unresolved role, missing for absent fields and inferred for assertion. The short assertion prioritizes negation, then uncertainty, then condition, then affirmative wording. Check all source cues. A written identifier is unverified. An affirmative assertion does not establish treatment.

In **Source records → Review extraction → Evidence spans**, choose pending, confirmed or rejected per line after checking the complete original. Save with reviewer identity. The decision applies to all mentions on the line. A rejected annotation cannot be partially promoted. The current UI has no span editing. Correct inaccurate text in the source editor or leave the proposal rejected. The parent review holds the source snapshot, attribution and time. A later save archives the earlier review. Source changes invalidate the active review.

Unsupported lines and unsafe or ambiguous identities may yield no span draft. The panel shows the covered line count. The legacy comparison remains isolated from these annotations. A span confirmation alone cannot affect the timeline, including for OCR. A separate matching field confirmation is still required for eligible expanded and OCR instructions.
