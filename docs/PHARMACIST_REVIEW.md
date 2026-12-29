# Pharmacist annotation rubric and independent review procedure

Draft P1, for protocol review. No reviewer has been recruited or validated by this document. Give reviewers this document and the source-only packet. Withhold performance summaries, implementation details, developer labels, predictions and other judgments until both reviews are locked.

## Task

Choose one documentary label for the target across the supplied records. Do not infer a current treatment, appropriate dose, intent from recency alone, or what a person should take. Read all records in document-date order. Assess medicine identity, written amount and unit, route, schedule, action, negation, conditions, timing and completeness. Retain all contradictory evidence.

| Label | Use when | Evidence to cite |
| --- | --- | --- |
| `unresolved` | Material ambiguity prevents a decision. Examples include an invalid ordering date, incomplete regimen, conditional hold or uncertain medicine identity. Clear language remains judgeable even when hard for software. | Problematic passage or date and what is missing. |
| `conflict` | Supported instructions disagree without an explicit explanation, including same-date contradictions with unknown order. A later change alone cannot erase an earlier unexplained difference. | Both conflicting passages, dates and any later relevant text. |
| `stopped` | The last applicable explicit target instruction is a stop without unresolved conflict or a later restart. | Stop text and subsequent relevant records. |
| `missing` | At least one latest record omits a previously documented target and there is no applicable explicit stop. | Last mention and latest record date and contents establishing scope. |
| `change` | The record explicitly explains a changed regimen or restart and no discrepancy remains. | Before and after lines, including the explicit action. |
| `new` | The only target mention first appears in the latest supplied evidence. Actual initiation remains unknown. | Earlier scope and first mention. |
| `consistent` | Supported regimens agree on comparable amount, route and frequency. Equivalent SI masses and synonymous schedules may agree. | At least two matching mentions and any conversion rationale. |

Use the table from the top down for overlapping findings. Flag ambiguous priority decisions for adjudication. Distinguish a clear disagreement from missing information. A negated action alone cannot supply missing fields. Never equate strength with administered dose, mass with volume, or unspecified with a known route by assumption. A lone explicit instruction may require context. Document uncertainty in free text.

## Collection and masking

1. A coordinator assigns random reviewer codes, confirms qualifications outside the lab, obtains consent, records prior exposure and conflicts, and specifies who can access the identity key, retention deadline and withdrawal process. Use two independent pharmacists and a third adjudicator where possible. Disclose any shortfall.
2. For v1, distribute the [source-only packet](meddelta-review-pack.pdf) and [blank CSV](../dist/validation/blank-review.csv) privately or use the local lab. Practice on eight packets. Clarify definitions before evaluation. Freeze the rubric version and record amendments. Practice is excluded from evaluation. Do not use the public lab for confidential external sets.
3. Review the 24 evaluation packets separately without discussion or prediction reveal. For each, record reviewer code, role, case ID, one label, rationale, uncertainty and citations such as `r1:0, r1:2, r2:1`. Zero denotes a date. Text lines are one-based. Cite both sides of transitions. Record exclusions and reasons separately. A missing judgment is never an abstention.
4. Save the initial export before comparison. The lab can reopen its JSON format. CSV is for manual use. Check completeness, readability and dataset digest. Preserve raw exports, their SHA-256 digests, rubric version and UTC receipt times in restricted storage. Never commit identities or annotations. Manual files need an exposure log. Lab roles and times are self-reported or client-generated.
5. Lock both reviews before any discussion. Use the first saved pre-exposure judgment per reviewer and case for the primary paired analysis. Record accidental exposure and exclude compromised entries from the masked analysis. Report missing, excluded and revised counts, plus sensitivity to including exposed entries separately. File history cannot establish actual blinding.
6. Calculate raw agreement, a seven-label cross-tabulation and unweighted Cohen’s kappa before adjudication. Use `(observed − chance)/(1 − chance)` with chance from the marginal label proportions. Report undefined if no pairs or chance equals one. Report class imbalance and paired denominators.
7. A third pharmacist reviews disputed packets from the sources before seeing the two rationales. Record an adjudication row with case ID, both originals, decision or unresolved disagreement, rationale, citations, adjudicator code, date, exposure and protocol version. Retain dissent. Do not coerce a label to obtain consensus. Keep unadjudicated cases out of the primary adjudicated denominator and disclose them.
8. Freeze a separately versioned reference file and lock it before inspecting predictions. Never replace developer references or individual judgments. Report reviewer qualifications in aggregate, review conditions, disagreements, amendments and limitations. External authorship, masked review and clinical effectiveness are separate questions.
