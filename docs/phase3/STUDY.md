# Challenge v2 dataset card and experiment registry

## Design

**p3-study-1** tests whether hybrid agreement reduces unsupported interpretations while preserving coverage. The [plan and inputs](../../research/phase3/challenge/PLAN.md) were committed at b1f9de2 before fitting the tagger. Developer-authored, AI-assisted fictional English, 64 templates with eight correlated substitutions each. No patient source, independent authors, clinician labels or external data grant. Code and data rights remain under review. Never use these associations as a drug directory.

Development has 128 lines in 16 families, including 32 withhold. The challenge has 384 in 48 other families, including 184 withhold and 240 names on 200 positive lines. Explicit markup generates reference spans independently of predictions. Empty gold requests whole-line abstention. A combination ingredient phrase and a taper tail are each one span. Only BMP characters are used. No exact line repeats across the four v1/v2 splits. Families differ but constructions, vocabulary and substitution values overlap. Challenge design and failure modes were visible to the developer. Rules reflect that knowledge. The new schedule rules in particular are close to the templates. There was no post-scoring tuning. This measures regression performance and has substantial author bias. Independent authoring, pharmacist labels and a sealed evaluation set are all outstanding.

Run `npm run verify` with Node 22 and Python 3.12. [Study JSON](../../research/phase3/study.json) pins source and artifact hashes, reports per-field metrics, decision and action confusion matrices, family counts and error IDs. [Timing](../../research/phase3/profile.json) is observational. Reprofile with `node research/phase3/study.mjs --profile > /tmp/profile.json`. The Qwen adapter scores the archived trace. See [model cards](MODELS.md) to rerun inference.

## Main comparison

Name precision, recall and F1 require exact boundaries. Fields count correct values and offsets on 760 reference non-name fields. Exact includes correct abstentions. Positive is exact among 200 extractable lines. Scope requires the negation and corresponding action. Time includes dates, duration and taper. See [scorer](../../research/nlp/metrics.mjs) for exact eligibility.

| Method | Name P / R / F1 | Fields | Exact /384 | Positive | Scope /40 | Time /72 |
|---|---|---:|---:|---:|---:|---:|
| Historical strict | .383 / .075 / .125 | 72 | 173 | 18 | 0 | 0 |
| Linear | .443 / .146 / .219 | 116 | 175 | 35 | 0 | 0 |
| Phase 2 clauses | .709 / .517 / .598 | 331 | 226 | 93 | 32 | 24 |
| Trigram | .696 / .487 / .574 | 295 | 211 | 78 | 32 | 24 |
| Transformer | .340 / .675 / .452 | 374 | 149 | 65 | 23 | 13 |
| Expanded rules | .985 / .812 / .890 | 633 | 344 | 163 | 32 | 46 |
| Rules + name agreement | .977 / .350 / .515 | 244 | 244 | 62 | 25 | 6 |
| Full agreement | .976 / .333 / .497 | 231 | 240 | 58 | 22 | 6 |

| Method | Coverage | Abstain /384 | Incorrect / covered | False accepts /184 | Unsupported /384 | Incorrect fields / emitted | Wrong name lines |
|---|---:|---:|---:|---:|---:|---:|---:|
| Strict | 12.2% | 337 | 29/47 | 29 | 29 | 124/214 | 29 |
| Linear | 20.6% | 305 | 44/79 | 44 | 44 | 154/305 | 44 |
| Clauses | 37.5% | 240 | 51/144 | 51 | 51 | 168/623 | 51 |
| Trigram | 35.7% | 247 | 59/137 | 51 | 59 | 176/588 | 51 |
| Transformer | 60.4% | 152 | 167/232 | 100 | 167 | 573/1109 | 163 |
| Expanded rules | 43.2% | 218 | 3/166 | 3 | 3 | 12/840 | 3 |
| Name agreement | 16.7% | 320 | 2/64 | 2 | 2 | 7/335 | 2 |
| Full agreement | 15.6% | 324 | 2/60 | 2 | 2 | 7/318 | 2 |

Unsupported means an emitted field inconsistent with reference or a missing safety modifier on a matched mention. Here the count equals incorrect covered lines for each full-set method. All emitted spans passed the alignment check, which checks canonical action vocabulary instead of verb meaning. No accepted medication name was absent from its source. Wrong-name lines measure semantic hallucination against developer labels, including boundary errors. These metrics cannot establish clinical correctness.

**The hybrid hypothesis remains unproven.** Agreement still accepted “saline-substitute” twice, missed all 24 schedule cases and 16 unfamiliar forms and recovered only 2/24 unknown-name cases. It withheld all 40 adversarial and 32 OCR corruption lines. Expanded rules accepted the same generic expression three times. Adding the neural gate eliminated one error at a cost of 105 correct positive records. Covered error rose from 1.8% to 3.3%. Removing field agreement recovered four positives at unchanged false accepts.

Paired changes in percentage points for full agreement minus comparator, descriptive 95% percentile intervals from 4,000 seeded resamples of 48 whole families. Each family has equal weight. Unsupported uses all lines as denominator. No multiple-testing correction or inference to other populations.

| Comparator | Exact | Coverage | Unsupported |
|---|---|---|---|
| Clauses | +3.6 [−11.2, 18.2] | −21.9 [−35.7, −8.6] | −12.8 [−22.4, −5.2] |
| Transformer | +23.7 [12.5, 36.2] | −44.8 [−56.8, −32.8] | −43.0 [−55.7, −31.0] |
| Expanded rules | −27.1 [−39.1, −15.9] | −27.6 [−39.6, −16.7] | −0.26 [−0.78, 0] |
| Name agreement | −1.0 [−2.9, 0] | −1.0 [−3.1, 0] | 0 [0, 0] |

**stress-20** replays the previously seen Phase 2 probes. Clauses scored 13/20 with four false positives. Expanded rules reached 20/20. Full agreement reached 14/20 with zero false positives and only 2/8 positives recovered. This is targeted repair. These scores concern the span methods. The workspace adds generic-name filtering around the unchanged legacy engine. The expanded parser is not the production comparison algorithm.

## Separate experiments

**copy-48** uses the first substitution in each challenge family. Qwen yielded 23 invalid or unalignable records counted as abstentions. Raw copies had 23 lines with an unmatched or missing name in a proposed object. After validation, 25/48 covered, 9/48 exact, 1/25 positive exact, 24/25 covered incorrect, 15/23 false accepts, 22/25 unsupported, 15 wrong-name lines, 41/61 fields incorrect despite perfect structural alignment. Name P/R/F1 .385/.333/.357. Fields 10/95, scope 0/5, time 0/9. It proposed the verb “Stop” as a name and accepted 4/5 adversarial lines. Same-subset exact scores were 30 for clauses, 20 transformer, 43 expanded and 32 hybrid. First substitutions may be unrepresentative. No model text enters the application.

**identity-20** uses ten invented catalogue entries. On 14 resolvable inputs top rank was correct 13 times, literal conflict-free suggestions 10/14, all six ambiguous or incompatible inputs withheld. Including correct abstentions gives 16/20. Reversed ingredient order failed. Three spelling/OCR variants remained candidates only. No identity was confirmed or merged. This tiny developer fixture has no real drug mappings.

**ocr-12** uses [four rendered lines](../../scripts/ocr-study.py) per condition. With `npm start` running, use `python scripts/ocr-study.py > /tmp/ocr.json`. [Observed output](../../research/phase3/ocr.json) compares character and whitespace-token edit rates over joined page text, and downstream clause equality against parsing each original at the same index. Rotation correction was selected manually. Clean input used DejaVu Sans. This small repeated fixture cannot estimate scanner performance.

| Input | CER raw → processed | WER raw → processed | Clause matches /4 |
|---|---|---|---|
| Clean | 0 → 0 | 0 → 0 | 4 → 4 |
| Faded and blurred | 0 → 1 | 0 → 1 | 4 → 0 |
| 4° skew | .024 → 0 | .143 → 0 | 2 → 4 |
| 180° rotation | .892 → 0 | 1 → 0 | 0 → 4 |
| Columns | .337 → .337 | .286 → .286 | 0 → 0 |
| Table | .337 → .337 | .286 → .286 | 2 → 2 |

Both numeric-unit strings survived even in merged columns, showing why substring checks miss association errors. Both were lost on the raw rotated and processed faded inputs. Table segmentation, automatic orientation, handwriting and robust faint-text recovery remain open. No reviewer correction effort measured.
