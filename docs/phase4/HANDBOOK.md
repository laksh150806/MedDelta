# Fictional document pair worksheet

For approved, consenting reviewers only. Work independently in the provided secure location. Use the complete wording and distinguish the date on the record from the date of the instruction. Record only what the documents support. No online lookup, patient material or treatment judgments.

Keep each code, document ID, date and text unchanged. Record one primary relationship for the same explicitly identified medication. When a single primary relationship cannot be established, withhold and explain. A missing assignment stays null. You may skip any item. Do not infer a stop from omission or assume the last page wins.

| Decision | Meaning |
|---|---|
| stops | An explicit cessation follows a documented positive instruction. |
| holds | A temporary suspension is documented. |
| restarts | Resumption follows a suspended or stopped instruction. |
| amount | Comparable written amounts change without a separate schedule change. |
| schedule | Frequency changes for an otherwise comparable instruction. |
| taper | A staged schedule is explicitly stated. |
| repeats | The documented instruction is repeated. |
| contradicts | Incompatible explicit statements concern the same day without defensible precedence. |
| withhold | Ordering, identity, amount or action is unresolved, unsupported or outside the choices. |

Use document dates only as evidence of recording order. Explain relative expressions and conditions without resolving them into dates or asserting that a condition was satisfied. If two names could refer to different entities, do not merge them. Distinguish strength from dose. Preserve conflicting evidence and flag OCR uncertainty. For a compound case with multiple equally plausible labels explain the ambiguity.

For each nonempty decision give a short reason. For positive relationships cite both sources in A then B order. Each evidence entry requires id (A or B), start, end and text. Offsets are zero-based UTF-16 with an exclusive end. The exact substring must match. Cite enough context to capture scope and date cues. Document missing evidence in the reason when withholding. Keep the returned JSONL unchanged except for decision, evidence and reason. Do not include personal details. Use your approved contact route for questions or withdrawal.
