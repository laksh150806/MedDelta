# Selective reconstruction of medication histories from fictional documents

Preliminary methods manuscript for academic review. No clinical, novelty, independent validation or publication claim.

## Abstract

We tested whether conservative dependency handling limits unsupported documentary relationships and whether transformer agreement adds value at equal coverage. On 384 synthetic histories, a revised deterministic method matched all 384 selected relationship labels but only 368 complete edge sets. It recovered 528 of 544 reference edges. At 131 accepted probes it made zero observed errors, tied with the hybrid method. The transformer-based decoder made 59. Separate OCR experiments recovered only 24 of 54 expected medication–amount–unit associations with supplied layouts. Template dependence, narrow labels and degenerate calibration severely limit interpretation.

## Context and hypotheses

[Daliri et al.](https://doi.org/10.1016/j.sapharm.2020.05.022) studied medication reconciliation across admission, discharge and post-discharge. [Henry et al.](https://doi.org/10.1093/jamia/ocz166) distinguish medication entities and relations in the n2c2 task. [Sun et al.](https://doi.org/10.1136/amiajnl-2013-001628) evaluate temporal relations in clinical text. [Allen](https://doi.org/10.1145/182.358434) motivates interval comparisons. We use closed calendar bounds and forward uncertainty propagation, a small subset of temporal reasoning. [Smith](https://doi.org/10.1109/ICDAR.2007.4376991) describes Tesseract. A transcription error can survive a literal span check.

[Geifman and El-Yaniv](https://proceedings.mlr.press/v97/geifman19a.html) motivate evaluation with a reject option. [Niculescu-Mizil and Caruana](https://www.cs.cornell.edu/~alexn/papers/calibration.icml05.crc.rev3.pdf) study probability calibration including isotonic regression. [Guo et al.](https://proceedings.mlr.press/v70/guo17a.html) investigate temperature scaling for neural networks. We have no shared class logits across methods and use monotone pooling of an ordinal score. Bibliographic details were checked against Crossref, proceedings or author-hosted papers. This targeted reading does not establish novelty.

H1 proposes that ambiguity barriers improve graph reliability at a cost in accepted evidence. H2 proposes that transformer corroboration lowers error at matched coverage. Both remain unproven in independent data. The [earlier experimental record](../phase4/PAPER.md) includes strict, linear, clause, expanded, neural and agreement approaches. Preserve the Phase 3 finding of 163/200 positive lines for expanded rules versus 58/200 for full agreement. Earlier generation results do not justify user-facing language-model extraction.

## Dataset card and methods

[chains-1](../../research/phase5/manifest.json) was frozen at 2b9a77e before Phase 5 inference implementation. [Design](../../research/phase5/PLAN.md), [reference templates](../../research/phase5/families.txt) and [builder](../../research/phase5/build.py). AI-assisted developer construction, fictional data only. Eight name/amount substitutions per family. Development has 16 families and 128 histories. Challenge has 48 families and 384 histories, comprising 168 three-document, 152 four-document, 48 five-document and 16 eight-document histories. No exact document-array duplicates across splits or shared complete slot sequences. Atomic wording and candidate names recur. No claim of semantic independence, clinical representativeness, pharmacist review or external reuse permission. Character offsets are UTF-16. No independent evaluation set exists.

Cases cover starts, holds, restarts, stop cycles, dose or schedule changes, two simultaneous medications across sources, spelling variants, incompatible routes, missing documents, unsafe directives, OCR provenance, partial and absent dates, retroactive claims, reversed creation order and same-day conflicts. Each source normally contains one targeted event. Histories can have other names. No true patient timeline is assumed. Reference authors selected directed supported edges plus one ordered document pair per history as the probe. Withhold is correct when that pair has no reference edge. Scoring uses a literal tuple of source ID, name, name offset and action for events. Amounts and other fields affect relations but are outside that tuple. Exact edges require the full directed labeled set, excluding withheld candidates. Extra and missing edges both fail. A citation passes if the linked source slice equals the quoted line. This tests copying only.

- **Inherited** uses the existing effective-date engine over all sources, including its original uncertainty rules.
- **History** additionally propagates competing neighbours and date reversal barriers. It preserves contradictions, leaves unsupported pairs unresolved and never derives a stop from omission. See [algorithm](ARCHITECTURE.md).
- **Neural** uses the pinned local md-token-1 transformer for name and action extraction with a deliberately limited decoder over the last written same-name mention and document dates. The decoder has no contradiction class. Results confound decoder and tagger and do not estimate a general neural upper bound.
- **Hybrid** requires exact neural event tuple corroboration of both endpoints of the deterministic proposal. No training on the challenge. Provenance is retained in the graph, with no operational effect from study predictions.

## Probe results

168 positive probes and 216 reference abstentions. Positive accuracy divides exact accepted positives by 168. All erroneous accepted predictions here were on reference abstentions. Wrong-class accepted positives were zero for every method. Missed positives therefore equal abstained positives here.

| Method | Exact /384 | Positive exact /168 | Accepted | Abstained | Coverage | Incorrect accepted | Missed positives | Conditional error |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Inherited | 376 | 168 | 176 | 208 | 45.83% | 8 | 0 | 4.55% |
| History | 384 | 168 | 168 | 216 | 43.75% | 0 | 0 | 0% |
| Neural | 229 | 72 | 131 | 253 | 34.11% | 59 | 96 | 45.04% |
| Hybrid | 358 | 142 | 142 | 242 | 36.98% | 0 | 26 | 0% |

## Whole histories and error analysis

Micro counts below are hits / predicted, with reference denominators in the headings. For these outputs, endpoint-only directed edge hits equal labeled hits. Zero predicted contradictions means undefined precision. All 48 contradictory edges come from correlated template variants.

| Method | Exact nodes /384 | Exact edges /384 | Events (1464) | Edges (544) | Contradictions (48) | Valid linked citations |
|---|---:|---:|---:|---:|---:|---:|
| Inherited | 376 | 352 | 1456/1456 | 528/552 | 48/48 | 1104/1104 |
| History | 376 | 368 | 1456/1456 | 528/528 | 48/48 | 1056/1056 |
| Neural | 262 | 169 | 1322/1323 | 350/507 | 0/0 | 1014/1014 |
| Hybrid | 255 | 324 | 1315/1315 | 460/460 | 44/44 | 920/920 |

History edge precision/recall were 100%/97.06%. Neural edge precision/recall were 69.03%/64.34%. The hybrid reduced recall to 84.56% versus history. Inherited added two stop links per same-day duplicate and retained a restart after reversed dates. History suppressed those 24 extra edges but both methods withheld 16 earlier holds in conflict-late and relative histories. Eight formulation events containing “cream” were missing. These failures were retained.

[Post hoc diagnostic](../../research/phase5/diagnostics.json) compared 1,656 same-name event pairs against a separate calendar implementation for this vocabulary, including unresolved pairs. Both rule methods matched 1,640, comprising 1,328 before, 80 after, 104 unknown, 72 overlap and 56 same-day. The 16 missing pairs involve omitted events. Neural/hybrid comparisons above measure directed proposal endpoints only. Incremental and batch history objects were identical for all 384 challenge histories. This is a consistency test.

## Selective prediction, reliability and uncertainty

The rank sums available action fields, equal written names of at least four characters, day precision, explicit dates and non-OCR sources at the two endpoints. It is an ordinal heuristic. Its identity indicator misses look-alikes and formulation uncertainty. Evidence quality, date precision, identity and OCR indicators are retained separately in the error records. Fixed score cutoffs, highest first, give the following accepted/error counts.

| Minimum score | Inherited | History | Neural | Hybrid |
|---|---:|---:|---:|---:|
| 7 | 8/0 | 8/0 | 0/0 | 0/0 |
| 6 | 16/0 | 16/0 | 8/8 | 0/0 |
| 5 | 160/8 | 152/0 | 111/53 | 128/0 |
| 3 | 176/8 | 168/0 | 131/59 | 142/0 |

The top neural tier failed all eight probes. A stricter cutoff need not reduce observed risk. Ties use SHA-256 of seed 506 and case ID. The [full curves and confusion matrices](../../research/phase5/results.json) and interactive lab expose each prefix. Matching fixes count, not case mix. At 131/384 (34.11%) accepted the errors were 7 inherited, 0 history, 59 neural and 0 hybrid. Exact agreement including abstentions was respectively 333, 347, 229 and 347. No incremental neural benefit observed.

Paired family bootstrap, 2,000 draws with replacement, 2.5th and 97.5th empirical percentiles. Absolute probe agreement differences in percentage points versus inherited are below. Resampling uses fixed decisions and counts without refitting or repeating threshold selection.

| Method | Full difference [interval] | Equal-count difference [interval] |
|---|---:|---:|
| History | +2.08 [0, +6.25] | +3.65 [+0.78, +8.07] |
| Neural | −38.28 [−51.30, −26.04] | −27.08 [−40.89, −13.80] |
| Hybrid | −4.69 [−11.98, +2.60] | +3.65 [−4.17, +11.20] |

Development-only isotonic regression of covered correctness pooled to **one constant bin per method**. Development success counts were 64/64, 64/64, 28/50 and 50/50. The reliability plots therefore show only one point each. Challenge Brier score / absolute calibration error weighted by bin size were 0.04545/0.04545 inherited, 0/0 history, 0.24765/0.01038 neural and 0/0 hybrid. Neural agreement 72/131 is close to its 0.56 mean despite many errors. Calibration is uninformative for individual cases. Extrapolation below the development range uses the lowest fitted level. No calibrated clinical probabilities or prospective risk guarantees.

## Layout experiment

[Fourteen page conditions](../../research/phase5/ocr.json), local Tesseract and Chromium 156.0.8078.79. The [script](../../scripts/ocr5.py) renders fictional canvas layouts and the first pages of one image-only and one digital PDF. For the two-page table the second page is rotated and explicitly corrected. Automatic and supplied layouts use identical orientation correction and OCR lines. A gap/alignment heuristic chooses table, columns or original. The comparison supplies the known layout mode without supplying cell contents. No automatic clinical repair. Count exact target lines in reading order after filtering non-target margins using reference vocabulary. Count exact literal medication, amount and unit triples when a line yields only one such pattern. This is a reference-aided diagnostic, not an end-to-end parser test. Ambiguous rows and absent OCR remain misses. No independent labels or patient scans.

| Input | Exact lines automatic → supplied | Triples automatic → supplied |
|---|---:|---:|
| Borderless | 0 → 1 /4 | 0 → 1 /4 |
| Staggered | 0 → 0 /4 | 0 → 0 /4 |
| Merged header and repeated rows, two pages | 8 → 8 /8 | 8 → 8 /8 |
| Low resolution and uneven illumination | 0 → 0 /8 | 0 → 0 /8 |
| Faded | 0 → 1 /4 | 0 → 1 /4 |
| Three columns | 0 → 0 /6 | 0 → 0 /6 |
| Two columns | 4 → 4 /4 | 4 → 4 /4 |
| Decimal damage | 0 → 1 /4 | 0 → 1 /4 |
| Two-page table | 5 → 5 /8 | 5 → 5 /8 |
| Scanned and digital PDF pages | 5 → 5 /5 | 4 → 4 /4 |
| Total | 22 → 25 /55 | 21 → 24 /54 |

No measured regression between these modes. Low resolution produced “05mg” and “25 meg”, the gradient returned no text and the three-column layout combined several cells. No unexpected *recognized* exact-pattern triples appeared. Malformed strings can escape that counter. Do not equate it with absence of association errors. OCR, box coordinates, confidence, transforms and PNG digests are retained. The generator saves original PNGs locally outside version control. No clinical inference from OCR. Phase 4’s adverse contrast evidence remains applicable.

## Compute and reproduction

[Measured warm pass](../../research/phase5/profile.json), Node 22.24.0, Linux x64 AMD EPYC 9V45. Inherited/history/neural/hybrid took 0.090/0.337/0.221/0.506 ms wall per history. Aggregate CPU time 69.5/237.5/143.3/296.2 ms. Cumulative process peak RSS 63,500/79,608/79,608/79,608 KiB, shared sequential process, not isolated model cost. The optional model file is 179,347 bytes. Training replay and the failed upgrade are in the [security appendix](SECURITY.md).

Run `npm run verify` for frozen reports, tests and hashes. Run `npm run browser:check` with system Chromium and Python Playwright. To repeat OCR start `npm start` in another terminal and use `python3 scripts/ocr5.py > /tmp/meddelta-ocr-repeat.json` with DejaVu Sans. Compare PNG digests, platform, recognition outputs and per-case counts. Different browser, rendering and system builds may change results. Use [API v1](API.md) to run exploratory variants and export reports separately. Do not rewrite frozen files.

## Review design, limitations and contribution

Follow the [institutional review protocol](../phase4/PROTOCOL.md) before human work. Use independent authors for new histories, two qualified blinded reviewers, a separate third judgment, locked originals, conflict and exposure logs, voluntary consent, adjudication and missingness reporting. Pre-register sampling and primary outcomes. Record correction time separately. Estimate observed agreement and Cohen’s κ with uncertainty appropriate to clustered histories. Only simulated workflows have been tested.

The largest threats are developer-selected probes, overlapping vocabulary, a small number of templates, known parser conventions, limited OCR sources, an asymmetric decoder and the absence of independent experts. The challenge cannot resolve generalization, treatment appropriateness, clinical utility or novelty. The owner supplied project direction, approval decisions, constraints and historical ownership declarations. AI assistance produced implementation, fixtures, reference construction, analyses and draft prose. No participant, academic authorship, institutional endorsement or independent review is inferred.
