# Research plan and reproducibility

## Phase 6 · reliability and prospective evaluation

[Design](research/phase6/PLAN.md) · [Measured findings](docs/phase6/MANUSCRIPT.md) · [Independent protocol](docs/phase6/PROTOCOL.md). Run `npm run phase6:check`. Shared vocabulary, reused developer examples and limited layout clusters preclude generalization claims. Calibration bins are experimental summaries. Obtain institutional determination, separate custody and consent before any participant work.

## Phase 5 · multi-document chains

[Pre-inference design](research/phase5/PLAN.md) · [Manifest](research/phase5/manifest.json) · [Analysis and threats to validity](docs/phase5/PAPER.md) · [Reviewer simulation](docs/phase5/API.md). Run `npm run phase5:check`. Keep developer evaluation separate from independent authors and blinded adjudication. Preserve negative comparisons, one-bin calibration and the CPU training mismatch. Only synthetic simulation is authorized. Any new evaluation requires a new dataset version.

## Phase 4 · longitudinal evidence

[Prior design](research/phase4/PLAN.md) · [Frozen manifest](research/phase4/manifest.json) · [Paper and uncertainty intervals](docs/phase4/PAPER.md) · [Protocol](docs/phase4/PROTOCOL.md) · [Blinded worksheet](docs/phase4/HANDBOOK.md)

The unit is a pair of fictional sources. Preserve the exploratory findings, error IDs, matched-coverage policy and all historical data. Independent evidence requires separately governed sources and approvals. No reviewer assignments have commenced.

## Phase 3 study and future validation

The [pre-training plan](research/phase3/challenge/PLAN.md), [dataset card and experiment registry](docs/phase3/STUDY.md), [model records](docs/phase3/MODELS.md) and [literature and paper outline](docs/phase3/ACADEMIC.md) document the hypothesis, paired results and limitations. Keep the v2 challenge closed to tuning. Agreement reduced unsupported counts but lost coverage. Improved rules had lower conditional error than agreement. No evidence supports a claim of clinical benefit or novelty.

[Validation protocol](docs/phase3/VALIDATION.md) and [draft consent](docs/phase3/PARTICIPATION.md) separate institutional review, individual permission and reuse. No human endpoints are available. Future independent work requires fresh authors, adjudication, blinded custody, prespecified primary outcomes and authorized data handling.

## v0.6 span extraction protocol

Read the [frozen plan](research/nlp/v1/PLAN.md), [method and results](docs/phase2/RESULTS.md), [schema](docs/phase2/SCHEMA.md), [independent validation kit](docs/phase2/REVIEW_KIT.md) and [feasibility review](docs/phase2/LOCAL_AI.md). The plan and input hashes predate the extractor. The development team authored both splits. These are software measurements. Preserve v1, its failure probes and all older outputs. A future independent corpus must be separately governed, registered and evaluated once by a custodian.

Run `npm run nlp:check` to reconstruct all rows, check their hashes, fit the development cue learner, score all six methods and compare deterministic JSON. `npm run nlp:profile` measures hardware-dependent observations separately. `npm run nlp:stress` reports the additional post-implementation stress test. The legacy reproducibility commands below remain available.

## Historical Phase 1 protocol

**Phase 1 is a recovery and regression study.** The developer authored the v1 challenge after inspecting the implementation. Phase 1 explicitly examined its errors. Even independent re-annotation cannot turn those inputs into an unseen test set. No pharmacist validation, clinical effectiveness, superiority or novelty has been established.

## Questions to register before independent testing

1. Does retaining complete history reduce unsupported resolutions relative to the latest pair at comparable coverage?
2. Does exact mass comparison reduce false conflicts without merging different dimensions, routes or quantities?
3. How do model-assisted wording and narrowly scoped negation affect abstention and wrong non-abstaining decisions?
4. How much evidence is lost between source pages, reviewed text, structured fields and final findings? The current automated benchmark covers text only.

## Reproduce

Run `npm run verify` on Node 22+. This checks ten pinned historical files, both vendor inventories, tests and current report freshness. `npm run evaluate` and `npm run benchmark` regenerate only the tracked v2 reports under `research/reports`. Review diffs, keep failures and preserve past releases in Git. A score threshold is not used to decide freshness.

For the original code and reports use a clean detached worktree from a full clone.

```sh
git worktree add --detach ../MedDelta-v05 057cee5ac020f91c449cb7947765b04dd1a8ef3c
(cd ../MedDelta-v05 && npm test && npm run evaluate:check && npm run benchmark:check)
git worktree remove ../MedDelta-v05
```

The [v0.5 inventory](research/v0.5.json) pins the original outputs, packet, guide, CSV, labels, manifest and scorer. See [original protocol](docs/VALIDATION_PROTOCOL.md) and [current results](PROJECT_STATUS.md). Report hashes detect changed files. They cannot authenticate a dataset or establish who authored it.

## Versioned methods

`synthetic-extraction-v2` repeats the development task with source and input hashes, field matches, cue predictions and unsupported examples. Three examples per cue are correlated. Treat families as units. The strict parser sees no supported complete examples in this expansion set. This does not measure general strict performance.

`temporal-experiments-v2` reuses `temporal-review-1` scoring. Each method gets only the target and source documents. The runner joins proposed labels for scoring. It records hashes, scope, configuration, per-case evidence, issues and metrics by split.

| Method | Comparison |
| --- | --- |
| `full` | Current strict pipeline over all records. Browser lab comparator. |
| `pair` | Same pipeline on the latest two by date then ID, unless invalid dates require abstention. History ablation. |
| `literal` | Full history without mass normalization. Current parser, so it is not a historical replay. |
| `expanded` | Full history plus eligible unreviewed suggestions, including paired negation. Node-only diagnostic. No simulated confirmations. |
| `withoutNegation` | Same experiment with the paired-negation rule disabled. |

Any remaining source issue, blocked comparison or absent target yields `unresolved`. This counts as an abstention and agrees exactly only with an unresolved reference. Report coverage and wrong covered counts alongside exact agreement and agreement among covered. Report conflict precision and recall, confusion matrices and unsupported resolutions among conflict, missing or unresolved references. The proxy counts outputs of consistent, change, stopped or new. Source alignment checks exact cited text at the cited line. It cannot judge reasoning or missed evidence. Undefined rates are null.

## New datasets

Use only fictional or explicitly authorized de-identified material in a private local directory outside the served tree. Never patch v1. The CLI expects three UTF-8 JSON files and schemaVersion 1 on each. Follow the shapes in `dist/validation`.

| File | Required content |
| --- | --- |
| `cases.json` | New versioned `id`, authorship, nonempty cases. Each has unique id, split (`development` or `evaluation`), family, target and two or more records. Each record has only id, title, date and text. Use ISO document dates or deliberately invalid strings when testing abstention. |
| `reference-labels.json` | Matching datasetId, reference status, one label per case with caseId, label, rationale and evidence array of recordId and line. Use the [rubric](docs/PHARMACIST_REVIEW.md). |
| `manifest.json` | Matching datasetId, status, frozenOn, splitPolicy and `files` mapping the two filenames to lowercase SHA-256 digests of exact bytes. Record authorship, authorization, grouping, exclusions and prior exposure in a separate controlled data card. |

```sh
npm run benchmark -- --dataset ../private-corpus-v2
npm run benchmark -- --dataset ../private-corpus-v2 --check
```

The first command writes a content-addressed report under ignored `artifacts/`. The second recomputes it and compares the bytes. Reports may contain source passages. The CLI checks identity, hashes, labels, evidence, duplicate packets, normalized cross-split packet overlap, family separation and record fields. It cannot certify independence, detect every paraphrase or prevent leakage through authorship. An empty split yields zero counts and undefined rates. The alternate-dataset software test uses a fictional fixture only.

## Prospective study design

- After review, ask an independent curator to author cases without model outputs. Predefine inclusion, exclusion, document count, target selection, class mix and source quality. Stratify by negation, timing, confusable quantities, missing evidence and history length. Keep all variants from one source, person, template and author group together. Check near duplicates against training, v1 and development material manually and computationally.
- Separate calibration, development and sealed evaluation. Have a custodian hold the unseen cases and labels outside Git. Freeze protocol, primary measure, minimum coverage, sample-size rationale, model digests, seeds, code commit and analysis before release to a locked runner. Use the [independent review procedure](docs/PHARMACIST_REVIEW.md). No target performance thresholds have been justified yet.
- Primary planned comparison is paired unsupported-resolution rate difference for full versus pair, with coverage and wrong covered counts as guardrails. Choose sample size from pilot prevalence, desired interval width and family clustering. Report paired 95% intervals by resampling independent families with a recorded seed. When too few independent groups exist, present descriptive counts only. Mark additional analyses exploratory and record all runs.
- Evaluate extraction field precision/recall, negation scope and abstention separately from reconciliation. For document studies, score character and word errors, number/unit errors, evidence omission, correction time and post-review findings against independently double-transcribed sources. Separate raw, reviewed and reference-text paths. Do not conflate browser smoke tests with accuracy.
- Once results are inspected, classify subsequent tuning on that set as development and acquire a fresh holdout. Compare prior literature and public baselines before any novelty claim. Publish only material cleared for redistribution, with negative findings and uncertainty.
