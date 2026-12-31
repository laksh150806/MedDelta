# When agreement is insufficient: longitudinal medication evidence under uncertainty

Preliminary supervisor-review manuscript. AI-assisted work. No submission, authorship allocation, institutional endorsement or novelty claim.

## Abstract

Does agreement between a transformer and evidence-linked temporal rules improve reliability beyond familiar constructions? We studied fictional histories, controlled images and deliberate input perturbations. The primary generalization question remains unanswered because independently authored and annotated data are unavailable. The rule-based approach recovered 528/544 directed reference edges in a previously inspected synthetic benchmark. A neural gate reduced recovery to 460/544. On new controlled layouts, geometric regrouping reduced character error and prevented four observed incorrect accepted associations but lost correct associations. The changes in coverage, failures and evidence traceability are more informative than isolated agreement scores.

## Background and hypotheses

[Daliri et al.](https://doi.org/10.1016/j.sapharm.2020.05.022) studied longitudinal reconciliation at admission, discharge and after discharge. A documentary relation is a narrower outcome. [Henry et al.](https://doi.org/10.1093/jamia/ocz166) describe shared evaluation of medication extraction. [Sun et al.](https://doi.org/10.1136/amiajnl-2013-001628) separate temporal relation evaluation from identifying mentions. [Allen](https://doi.org/10.1145/182.358434) motivates interval ordering. Partial calendar bounds can support a sequence without identifying administration or establishing which instruction is clinically valid.

[Smith](https://doi.org/10.1109/ICDAR.2007.4376991) describes Tesseract. Recognizing individual tokens leaves dose attachment uncertain. [Geifman and El-Yaniv](https://proceedings.mlr.press/v97/geifman19a.html) motivate comparing risk alongside coverage. [Niculescu-Mizil and Caruana](https://www.cs.cornell.edu/~alexn/papers/calibration.icml05.crc.rev3.pdf) motivate monotone calibration. [Guo et al.](https://proceedings.mlr.press/v70/guo17a.html) discuss calibration of neural outputs. Common logits for temperature scaling are unavailable across our rule and neural pipelines. We checked these bibliographic records against Crossref and the academic hosts. The review is focused and non-systematic.

- H1. A spatial consistency gate reduces wrong automatic medication–amount associations. Lost correct associations may offset that benefit.
- H2. Evidence and chronology barriers preserve precision under unfamiliar histories while retaining useful coverage. Real independent generalization remains to be evaluated.
- H3. Transformer agreement adds complementary signal at matched coverage. Earlier developer results do not establish this advantage.

## Data and methods

**Historical progression.** The preserved v0.5 full-history benchmark matched 20/24 developer packets. Phase 1 reached 21/24 in the revised strict path. Phase 2 introduced a separate 360-line study. In Phase 3 expanded deterministic rules recovered 163/200 positive lines versus 58/200 under full agreement. In Phase 4 document-order reasoning recovered 151/200 positive probes, misclassified 16 and withheld 33. Effective ordering recovered 159 and withheld 41. [Phase 5](../phase5/PAPER.md) used longer histories. These denominators represent different tasks. They cannot be joined into a learning curve.

**Evidence and time.** Documents retain original words, offsets, source IDs, date precision and source kind. The graph orders conservative intervals within written-name groups, rejects cycles, retains conflicting edges and propagates reasons for uncertainty. An omitted item cannot establish discontinuation. A date of creation alone cannot establish supersession. Partial dates, conflicting effective dates, look-alikes and incompatible routes or units require caution. Full and incremental builds were checked on all 384 challenge histories and 50 seeded synthetic sequences with 5–28 documents. An unrelated 24-document append preserved the original checked link.

Of 544 expected directed edges, the previous rules missed eight earlier holds after a later same-day conflict and eight after an unanchored relative restart. We now expose the previously available analysis by rebuilding the submission prefix ending at the latest supplied endpoint. All 16 prior proposals can be inspected with source support and a link to their current withholding reasons. Prefix order is submission order only. Historical status is excluded from decisions. We retained the original 528/544 finding. A separate eight formulation omissions also remain unresolved.

**Controlled OCR.** [Design](../../research/phase6/PLAN.md) frozen before the new grouping implementation. Four layouts reserved for development and 16 evaluation pages grouped into 15 designs, with the continuation pair clustered. All were AI-assisted fictional English examples with similar content. Chromium drew text and recorded expected rectangles before rendering damage. Original and prepared PNGs remain locally reproducible. The stored observations include hashes, transforms, word boxes, raw lines and confidence. Three paths:

1. Legacy automatic layout over browser Tesseract.js 6.0.1, core 6.1.2, integer English LSTM.
2. Same tokens with geometry-1. Cluster rows, split horizontal gaps and repeated action cues, group left margins, require consistently aligned name and amount cells across the body, retain fragments when uncertain. A 75-point minimum confidence and malformed-number flags gate the automatic scoring proposal. This threshold is heuristic. User review remains mandatory in the UI.
3. System Tesseract 5.5.0 with tessdata_fast 4.1.0 in sparse-text mode, then the same regrouping and gate. This is a second local recognition configuration, sharing the Tesseract family. Engine, training artifact and segmentation change together. No causal attribution to weights alone.

Page edit distance includes all observed text including headers against target medication text. Exact line uses reference position. Localize by greedy maximum positive intersection over union (IoU) against the synthetic row rectangle, one output per target. Missing matches contribute zero IoU. Measure literal name presence and first numeric-unit field in localized text, then require a unique well-formed start tuple for an association. Count excess accepted outputs as errors. An erased glyph is evaluated against its original text. Reading order compares pairs of localized lines. The downstream probe appends a later explicit hold after a correctly recovered tuple under hypothetical transcription confirmation. This is a constrained end-to-end recovery proxy with an oracle gate, not an independent temporal safety estimate. No actual document was auto-confirmed.

## Completed OCR experiment

[Raw observations](../../research/phase6/observations.json) · [Per-page scores](../../research/phase6/ocr.json) · [Paired analysis](../../research/phase6/summary.json)

| Evaluation metric | Legacy | Geometry | Native fast + geometry |
|---|---:|---:|---:|
| Character edits / 1,773 | 331 (18.67%) | 227 (12.80%) | 236 (13.31%) |
| Word edits / 372 | 88 (23.66%) | 49 (13.17%) | 60 (16.13%) |
| Exact line / 93 | 43 | 42 | 45 |
| Name / 93 | 72 | 87 | 87 |
| Amount and unit / 93 | 63 | 51 | 45 |
| Mean row IoU | .622 | .538 | .506 |
| Concordant localized pairs | 178/178 | 225/225 | 225/225 |
| Accepted / 93 | 58 | 50 | 45 |
| Incorrect / accepted | 4/58 | 0/50 | 0/45 |
| Abstentions / 93 | 35 | 43 | 48 |
| Correct associations / 93 | 54 | 50 | 45 |
| Downstream hold recoveries / 93 | 54 | 50 | 45 |

At 4,000 paired bootstrap draws over 15 design clusters, seed 611, the difference in correct associations per row versus legacy was −4.30 percentage points [−33.33, +25.77] for geometry and −9.68 [−41.11, +22.68] for native fast. These descriptive intervals condition on a small, deliberately selected set. Layout diversity is limited. Three legacy incorrect associations involved vertically displaced dose columns and one involved decimal damage. Geometry recovered all 15 triple-column and sparse targets previously missed. It lost five borderless, five repeated-row and six continuation associations. Other cases include uneven shading, faded text, merged headers, small and irregular inputs. Perfect conditional ordering hides missing rows. The stricter option remains experimental. The earlier 21/54 automatic and 24/54 supplied-layout results remain a separate benchmark.

Browser recognition averaged 514 ms wall, 0.911 aggregate CPU seconds per evaluation page. Sampled summed browser RSS reached 614,924 KiB and may double count shared pages. Native invocation averaged 311 ms wall and 0.399 CPU seconds. Child high-water RSS reached 35,860 KiB. Sampling scope and startup differ. These measurements exclude subsequent JavaScript scoring. See the [historical CPU profile](../../research/phase5/profile.json) for warm graph inference.

## Completed selective-prediction study

[Results, thresholds and perturbations](../../research/phase6/selective.json). Reused inspected chains-1 with 16 development and 48 evaluation families. Eight correlated variants per family. We count caution indicators for incompleteness, source kind, unresolved catalogue identity, ambiguous chronology, dependencies, conflict, unfamiliar name and tag/decision disagreement. Indicators can be correlated. Rank is ordinal. Fit isotonic bins on accepted development probes only. The ranking draws on deterministic evidence even when scoring neural proposals. It therefore tests selective routing, not a new standalone neural classifier. Fixed SHA-256 ties, seed 606.

| Method | Focused agreement /384 | Full edge sets /384 | Accepted | Wrong accepted | Missed positives /168 | Errors at 131 accepted | Brier / ECE |
|---|---:|---:|---:|---:|---:|---:|---|
| History | 384 | 368 | 168 | 0 | 0 | 0 | 0 / 0 |
| Neural decoder | 229 | 169 | 131 | 59 | 96 | 59 | .0992 / .0992 |
| Hybrid | 358 | 324 | 142 | 0 | 26 | 0 | 0 / 0 |

All incorrect acceptances were on expected-withhold cases. Matched coverage is 34.11%, with different cases per method. The hybrid removed 26 correct positives without reducing observed error. The earlier inherited rules made seven errors at this count under the prior ranking. Its denominator and ranking are preserved separately.

### Reliability diagram data

| Method | Development fit | Observed covered correctness | Interpretation |
|---|---:|---:|---|
| History | 1 | 168/168 | One bin |
| Hybrid | 1 | 142/142 | One bin |
| Neural | 0 | 13/72 | Extreme underestimation |
| Neural | 1 | 59/59 | Sparse deterministic agreement |

The earlier neural single-bin Brier was .2476 and ECE .0104. The new neural split reduces Brier while increasing calibration error. Leave-one-development-family-out fitted ranges were zero on observed ranks. This reflects template purity and deterministic overlap. It does not establish transportable calibration. A neural cutoff of −1 accepted 59/384 probes with no observed errors. Relaxing to −2 accepted 73 with one error. At full neural coverage 59/131 were wrong. No individual probability or formal risk guarantee is supported. Only explicit uncertainty reasons are exposed.

Changing a written name consistently to one unfamiliar name changed 0 history, 21 neural and 10 hybrid decisions. Marking the second source as OCR removed all 168 deterministic and 142 hybrid acceptances but changed no neural proposals. Removing its creation date left eight history proposals. A one-character discrepancy removed every accepted proposal. Perturbations can change the intended label, so these are sensitivity counts only. A separate CPU trial with different model bytes gave identical tags and mentions on 1,480 documents and identical neural and hybrid reports. See [comparison](../../research/phase6/comparison.json).

## Proposed independent study, limitations and disclosure

Follow the [prospective protocol](PROTOCOL.md) only after institutional determination and consent. Independently sourced records, reviewer isolation, prespecified grouping and an external custodian are essential. No human outcome, external review, clinical effect, safety or generalization has been measured. Shared parser conventions, reuse of previously visible examples, artificial rendering, sparse positive classes, same-vocabulary families, unmodeled formulation differences, counterfactual confirmation, repeated synthetic variants and model selection bias remain major threats. The primary future outcome is conditional documentary error with coverage reported jointly.

Laksh Nagori supplied direction, constraints, authorization and historical ownership declarations. AI assistance produced engineering changes, study scaffolding, synthetic records, scripts, experiments and draft text. Contributions require human verification and qualified authorship decisions. No claim of novelty or acceptance.

Reproduce from the engineering tag using [release and model cards](READINESS.md). The release checklist also assesses potential future venues. This manuscript is for supervisor review only.
