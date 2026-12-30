# Can temporal evidence reduce errors when linking medication instructions?

Preliminary engineering manuscript · v0.8.0 candidate · fictional records only

## Abstract

We evaluated documentary links between pairs of fictional records. A constrained graph used effective dates and partial calendar bounds, and withheld ambiguous relationships. Relative to a document-date ablation, it matched 343 versus 335 of 384 reference labels. It emitted 159 relationships with no observed disagreement and missed 41 positive cases. At 127 accepted cases, neural prioritization and a deterministic ranking recovered identical counts. The limited, developer-visible construction of the challenge prevents inference to clinical practice.

## Motivation and prior work

Medication histories span different settings. [Daliri et al.](https://doi.org/10.1016/j.sapharm.2020.05.022) studied reconciliation at admission, discharge and after discharge. [Kwan et al.](https://doi.org/10.7326/0003-4819-158-5-201303051-00006) reviewed reconciliation as a patient safety strategy. Both motivate separating documentary discrepancies from patient outcomes. Our unit is a proposed relationship between statements.

[Henry et al.](https://doi.org/10.1093/jamia/ocz166) distinguish medication extraction and relations. [Harkema et al.](https://doi.org/10.1016/j.jbi.2009.05.002) motivate checking negation and temporal scope. [Sun et al.](https://doi.org/10.1136/amiajnl-2013-001628) distinguish clinical events, dates and their relations. [Allen](https://doi.org/10.1145/182.358434) supplies a foundation for interval relations. We implement a small subset with closed calendar bounds and explicit ambiguity, without a full interval constraint solver.

[ERASER](https://doi.org/10.18653/v1/2020.acl-main.408) motivates distinguishing human-interpretable rationales from faithful decisions. A correctly copied span can still represent the wrong medication. [Nelson et al.](https://doi.org/10.1136/amiajnl-2011-000116) describe normalized clinical drug names in RxNorm. Our artificial catalogue cannot stand in for a terminology service. [SelectiveNet](https://proceedings.mlr.press/v97/geifman19a.html) motivates joint reporting of coverage and conditional error. Our scores are ordinal heuristics. No calibrated probabilities or trained reject heads are assumed.

[Smith](https://doi.org/10.1109/ICDAR.2007.4376991) describes Tesseract. [Kim et al.](https://doi.org/10.1016/j.mcpdig.2024.09.001) illustrate the use of image-derived medication text with downstream language processing. We assess the effect of ordering errors separately from character recognition. The software does not generate treatment advice. These targeted references extend the [prior review](../phase3/ACADEMIC.md). No systematic search or novelty finding is claimed.

## Questions and methods

H1. Does checking temporal evidence reduce wrong documentary links while retaining coverage compared with using record dates for ordering? H2. Does agreement from a small supervised transformer improve selection at matched coverage? Both are exploratory.

The [plan](../../research/phase4/PLAN.md) and [labels](../../research/phase4/families.txt) were frozen at edb8c68 before graph implementation. Each case has two sources and one target class. A positive target is a documentary transition, repetition or contradiction, never a confirmed change in therapy. Generic text, ambiguous identity, negated or conditional instructions, unreadable layouts and insufficient information usually require withholding. Names are synthetic labels. Coincidental matches do not imply real drug identities.

There are 128 development pairs from 16 families, 64 withhold, and 384 challenge pairs from 48 distinct families, 184 withhold. Each family uses eight substitutions. The build checks repeated source pairs and family IDs. The authoring process uses shared vocabulary, date slots and semantic motifs across families. There is no independent evaluation corpus. Software development and template construction used AI assistance. No pharmacist supplied labels.

All configurations share the same proposal extraction. Document order uses creation dates for pair ordering while retaining uncertainty screens. Effective time uses the [graph rules](ENGINE.md). Among cases with one cross-source candidate, the neural gate requires matching name text and offsets on both sides. Ranking prioritizes ordered links and paired explicit dates. Neural reranking adds three points for matched name evidence. Ties use SHA-256 of case ID. No gold label contributes to a rank. This is a fixed selection experiment. Name agreement has no demonstrated probabilistic interpretation.

## Findings

| Pair method | Exact /384 | Positive /200 | Accepted | Coverage | Wrong / accepted | False accepts /184 | Abstained positives |
|---|---:|---:|---:|---:|---:|---:|---:|
| Document date | 335 | 151 | 167 | 43.49% | 16/167 | 0 | 33 |
| Effective graph | 343 | 159 | 159 | 41.41% | 0/159 | 0 | 41 |
| Neural gate | 311 | 127 | 127 | 33.07% | 0/127 | 0 | 73 |
| Rule rank, matched | 311 | 127 | 127 | 33.07% | 0/127 | 0 | 73 |
| Neural rank, matched | 311 | 127 | 127 | 33.07% | 0/127 | 0 | 73 |

False acceptance counts only proposals on expected-withhold cases. Wrong accepted includes wrong relationship classes on positives. The historical JSON field `falseRejects` counts abstentions on positive cases. Across 200 positives, the document-date baseline correctly classified 151 (75.5%), abstained on 33 and accepted 16 with the wrong class. Thus 49/200 positives were missed or incorrectly handled. All 167 accepted cases were positive and 16/167 were wrong (9.58%). The other 184 cases all required withholding and were correctly withheld. Total abstentions were 217/384. Exact agreement was (151 + 184)/384. For the effective graph 41/200 positives were withheld and none misclassified. For each gate and matched configuration 73/200 were withheld and none misclassified. Fixed-policy family-paired percentile intervals use 4,000 draws of 48 families with replacement, seed 804. Changes below are percentage points. These descriptive intervals condition on the observed families and selection sets. They do not quantify author bias or unseen construction types.

| Pair | Exact change [95% interval] | Coverage change | Wrong per case change |
|---|---|---|---|
| Graph minus date | +2.08 [0, 6.25] | −2.08 [−6.25, 0] | −4.17 [−10.42, 0] |
| Gate minus graph | −8.33 [−16.67, −2.08] | −8.33 [−16.67, −2.08] | 0 [0, 0] |
| Neural minus rule rank at 127 | 0 [−10.94, 10.94] | 0 [−10.94, 10.94] | 0 [0, 0] |

Equal full-sample coverage can differ within bootstrap draws because the selected families differ. A zero-width interval is a feature of resampling zero observed errors. It does not bound future failures. There was no demonstrated advantage from neural ranking. The graph traded eight additional abstained positives for removing 16 wrong classifications. Intervals for graph improvement include zero.

**Error taxonomy.** The graph recovered 40/56 stops, 16/32 restarts, 16/24 holds, 8/8 repetitions, 16/16 amount changes, 16/16 frequency changes, 15/16 tapers and 32/32 same-day contradictions. It withheld eight examples in each of five families involving differing route specificity, reversed effective chronology, later retrospective reporting, prior cessation followed by “today”, and parallel clauses. One decimal taper failed. These are exposed errors. Preserve the labels and investigate under a new development protocol.

### Separate mention experiment

All eight v2 methods were replayed unchanged. For equal acceptance at 40/384, each method's covered set was thinned by case hash. This controls the count, without modeling confidence or forcing the same cases. The 40-line comparison is exploratory. Entity F1 retains the full 240-name denominator. Alignment counts include canonical action labels validated against an allowed vocabulary.

| Method | Full exact /384 | Full abstained positives | Matched positive exact /200 | Wrong /40 | False accepts | Name F1 | Fields /760 | Aligned / emitted |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Strict | 173 | 182 | 17 | 23 | 23 | .121 | 68 | 182/182 |
| Linear | 175 | 165 | 17 | 23 | 23 | .121 | 50 | 149/149 |
| Phase 2 clauses | 226 | 107 | 23 | 17 | 17 | .203 | 80 | 167/167 |
| Trigram | 211 | 114 | 18 | 22 | 19 | .189 | 69 | 164/164 |
| Transformer | 149 | 68 | 11 | 29 | 15 | .194 | 72 | 192/192 |
| Expanded rules | 344 | 37 | 39 | 1 | 1 | .315 | 154 | 201/201 |
| Name agreement | 244 | 138 | 38 | 2 | 2 | .354 | 155 | 214/214 |
| Full agreement | 240 | 142 | 38 | 2 | 2 | .354 | 155 | 214/214 |

[Results JSON](../../research/phase4/results.json) contains exact precision and recall, matched and full results, confusions, case errors, paired draws summarized by intervals and cumulative risk–coverage coordinates. The [original comparison](../phase3/STUDY.md) remains immutable. Different tasks and denominator definitions preclude pooling scores.

### Identity and OCR

On 28 fictional queries with 17 reference candidates, top rank recovered 17/17. The strict suggestion policy emitted six correct candidates, missed eleven positive cases and withheld all eleven expected ambiguities. It confirmed zero identities. These figures reflect the exact toy catalogue and target design. Look-alike and sound-alike names intentionally suppress even some literal matches.

[Controlled scan measurements](../../research/phase4/ocr.json) used seven layouts, four repeated source lines per condition, DejaVu Sans, Chromium 156 and bundled Tesseract. The table with complete instructions in cells has a column-major reference. The name and amount table has a row-major reference. Processing uses a supplied orientation and intended reading order. The program does not independently discover the correct interpretation of every page.

| Fixture | Raw → processed exact lines /4 | Raw → processed character error | Raw → processed word error |
|---|---|---|---|
| Clean | 4 → 4 | 0 → 0 | 0 → 0 |
| Faded | 4 → 4 | 0 → 0 | 0 → 0 |
| Skew | 2 → 4 | .024 → 0 | .143 → 0 |
| Upside down | 0 → 4 | .892 → 0 | 1 → 0 |
| Columns | 0 → 4 | .337 → 0 | .286 → 0 |
| Ruled layout | 2 → 4 | .337 → 0 | .286 → 0 |
| Name and amount | 4 → 4 | 0 → 0 | 0 → 0 |

Downstream clause equality against parsing the original had the same counts as exact lines here. Joined page edit rates include ordering changes. Both numeric strings survived even when their source lines were merged. All four proposed name and amount associations stayed provisional. No observed regression on these controlled fixtures. Phase 3 enhancement lost the faded page. The new guard skipped enhancement there. Faint text mixed with dark ink, irregular gutters and disconnected rows remain untested risks.

## Resources, reproducibility and limitations

Node 22.24.0 on Linux x86-64, AMD EPYC 9V45, CPU only. Five measured passes per configuration following warmup, 1,920 pairs each. Document order median/p95 0.0188/0.0653 ms, graph 0.0195/0.0458 ms and neural gate 0.0877/0.2663 ms. Observed throughput was 35,462, 45,743 and 9,421 cases/s respectively. Combined process peak RSS 94,404 KiB includes all models, scoring and setup. Model storage 179,347 bytes. Browser mobile emulation measured 33.4 ms median and 70.3 ms maximum from opening the panel to two animation frames across 15 opens of the demonstration case. These measurements do not describe real phone performance.

Run `npm run verify` and `npm run browser:check`. Use `node research/phase4/evaluate.mjs --profile` to remeasure CPU performance. With the local server running, use `python scripts/ocr4.py` to produce a new OCR observation on stdout. See [pinned inputs](../../research/phase4/manifest.json), [timings](../../research/phase4/profile.json) and [engineering details](ENGINE.md). Timing is observational and excluded from deterministic equality checks.

The study largely covers two-record English cases, repeats slots, assumes predetermined labels and cannot represent arbitrary clinical timelines. Longer chains are covered by software tests. Eligibility rules can hide difficult cases. The task does not measure patient safety, clinical effects, reviewer workload, generalization to real charts or independent evidence quality. No human study has commenced. See [protocol](PROTOCOL.md). Owner scope and decisions guided the work. AI assistance performed engineering, synthetic generation, experiments and manuscript drafting. Author contributions, research supervision and institutional permission must be verified before submission.
