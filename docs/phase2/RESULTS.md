# Biomedical NLP experiment · v0.6.0

[Scoring plan](../../research/nlp/v1/PLAN.md) · [Manifest](../../research/nlp/v1/manifest.json) · [Machine-readable results](../../research/nlp/results.json) · [Resource measurements](../../research/nlp/profile-linux.json)

## Data card

The 360 developer-authored fictional lines are six variants of 60 manually specified patterns. The development split has 40 families, 240 lines, 204 named events and 60 withhold labels. Evaluation has 20 families, 120 lines, 114 named events and 36 withhold labels. Variants share vocabulary, quantities and clinical constructions. The developer knew the evaluation patterns. There was no external author, sealed independent test or pharmacist review.

`research/nlp/build.mjs` expands marked-up templates into exact offsets independently of the parser. The split reserves constructions such as contrastive negation, a three-medication list, date plus change, fronted conditions, course cessation, corrupted units and document directives. The builder rejects exact duplicates and cross-split reuse of a field-order pattern after labels and slot contents are removed. This mechanical check does not establish semantic independence. Simple forms concentrate in development, so this is a deliberately challenging split with strong distribution shift. The stress set is separate.

The data and plan were committed at `3615a74` before implementation. Methods were committed at `7a187a4` before running evaluation. The application adds safeguards derived from later stress probes. They are excluded from the locked experiment. Do not replace these measurements with adjusted scores.

## Methods and metrics

The strict adapter uses v0.5.1 parsing. Linear adds its existing unigram/bigram logistic action model and field rules, without simulated human review. Both reconstruct source offsets from eligible fields. Clauses uses a full-consumption cursor with boundaries, scoped modifiers, an action lexicon, typed amounts and bounded date/schedule patterns. Trigram keeps that grammar and candidate vocabulary, replacing action decisions with nearest development cue by character-trigram Dice overlap. A tie across classes or similarity below 0.42 abstains. This is a constrained classifier experiment. It cannot discover arbitrary new verbs. Two diagnostic ablations remove negation retention or clause segmentation individually.

Name spans match exactly per line. Micro precision is matches over predictions, recall is matches over references and F1 is twice matches divided by the sum of both counts. Field accuracy counts correct value and offsets attached to the right name over all present reference fields excluding names. Extra fields affect exactness and unsupported counts. Exact requires ordered deep equality, including empty decisions. Scope requires every name, action and negative cue to match on lines with a reference negation. Time requires every name and date, duration and taper attachment on time-positive lines. Source alignment checks in-bounds offsets and literal equality except canonical actions, where only valid labels and offsets are checked.

A wrong covered line is any nonempty output without exact agreement. Unsupported is a proxy for a predicted field absent or different at its name anchor or loss of a reference negation, condition or uncertainty on a predicted mention. Omission of other fields can cause inexactness without unsupported output. Neither measure estimates harm. Confusion matrices have reference rows and prediction columns, with absent names explicit. Null means an undefined denominator. Action confusion alone misses polarity errors.

## Evaluation observations

| Method | Exact /120 | Positive exact /84 | Entities P / R / F1 | Fields /396 | Scope /12 | Time /48 | Aligned | Abstain | Wrong / covered | Unsupported / covered |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Strict | 36 | 0 | – / 0 / 0 | 0 | 0 | 0 | – | 120 | 0/0 | 0/0 |
| Linear | 36 | 0 | – / 0 / 0 | 0 | 0 | 0 | – | 120 | 0/0 | 0/0 |
| Clauses | 114 | 78 | 1 / .947 / .973 | 378 | 12 | 42 | 486/486 | 42 | 0/78 | 0/78 |
| Trigram | 96 | 60 | 1 / .789 / .882 | 270 | 12 | 24 | 360/360 | 60 | 0/60 | 0/60 |
| No scope | 102 | 66 | 1 / .947 / .973 | 366 | 0 | 42 | 474/474 | 42 | 12/78 | 12/78 |
| No splitting | 90 | 54 | 1 / .474 / .643 | 252 | 6 | 36 | 306/306 | 66 | 0/54 | 0/54 |

All methods withheld the 36 designated empty lines. For clauses the decision matrix is 78 extract/extract, six extract/withhold, zero withhold/extract and 36 withhold/withhold. See the JSON for per-action matrices, per-field and category counts and case errors. There are no evaluation examples for explicit identity codes or strength fields. Do not infer their accuracy from this table.

## Errors and stress tests

- On development, strict matched 90/240 and linear 108/240. Both absorbed “dose” into names on six cases. Rules and trigram matched 240/240, reflecting the grammar’s design. Evaluating legacy methods only on the complex split gives no selective precision estimate.
- The clause cursor missed all six after-discharge cases with timing before frequency. Trigram additionally missed families involving Resume, Initiate and Maintain. These misses illustrate the cost of rejecting unseen action cues. Removing splitting lost 24 correct records. Removing negation still aligned every emitted span while producing 12 unsupported covered records.
- `npm run nlp:stress` exercises 20 additional developer-written probes after implementation. Raw clauses matched 13/20, accepted 4/12 withhold cases and missed three of eight positives. Generic terms such as “temporarily” and “everything” passed as names. The workspace now suppresses these examples in both pathways. This targeted mitigation has no independent accuracy estimate. Alternate-day schedules, “in two weeks” and nightly changes remain unsupported.
- Use counts rather than confidence claims. Within-family substitutions are correlated. Only 20 evaluation constructions and two negative-scope families limit interpretation. No images, bilingual records, unidentified author effects or real clinical outcomes were measured.

## Reproduction and resources

Run `npm run verify`, `npm run nlp:stress` and `npm run nlp:profile`. `npm run nlp` rebuilds the deterministic JSON. Timing is a separate observation. Each method ran in a fresh process using Node 22.24.0 on Linux x64, AMD EPYC 9V45, two CPU quota equivalents and 8 GiB cgroup memory. After 20 warm-up passes, 100 passes over 120 lines produced 12,000 measurements per method.

| Method | Median µs | p95 µs | Peak process RSS KiB |
| --- | ---: | ---: | ---: |
| Strict | 1.803 | 2.204 | 60,700 |
| Linear | 2.153 | 4.917 | 60,908 |
| Clauses | 4.016 | 7.431 | 65,076 |
| Trigram | 6.230 | 12.429 | 65,256 |
| No scope | 4.106 | 7.752 | 64,772 |
| No splitting | 4.386 | 9.464 | 65,068 |

RSS includes runtime, datasets, method setup and timing arrays. Timings exclude model fitting, disk, browser rendering, OCR, validation and human review. These short repeated calls are sensitive to JIT, clock overhead and CPU scheduling. No external model was benchmarked.
