# MedDelta project status

## Phase 6 · engineering review

Phase 5 fast-forwarded to main at 087a33a, tagged v0.9.0. The separate Phase 6 branch adds optional layout regrouping, source-linked explanations of withheld evidence, integrity protection for stored metadata and an offline simulation of sealed evaluation. [Results and remaining decisions](docs/phase6/ACCEPTANCE.md) · [Release gates](docs/phase6/READINESS.md). No independent performance data, institutional determination or project license. Earlier entries record historical states.

## Phase 5 · v0.9.0 engineering review

Approved Phase 4 integrated on main at 10a20a8, tagged v0.8.0. The separate `phase-5-local-platform` branch adds optional local persistence, multi-document evidence queries, experiments and simulation roles. [Acceptance and open gates](docs/phase5/ACCEPTANCE.md) · [Benchmark findings](docs/phase5/PAPER.md) · [Operational limits](docs/phase5/SECURITY.md). No Phase 5 merge, public release, independent validation or Phase 6 work. Entries below are historical snapshots.

## Phase 4 · v0.8.0 review candidate

Main and v0.7.0 point to 0cbeab7 following explicit owner approval and a fresh acceptance run. Development continues separately on `phase-4-temporal-evidence`. The new [graph](docs/phase4/ENGINE.md) matched 343/384 developer cases, including 159/200 positive pairs. Matched coverage yielded no observed neural gain. The new 512 fictional pairs, traceable layout controls, protected review and blinded protocol are documented in [acceptance](docs/phase4/ACCEPTANCE.md) and the [paper](docs/phase4/PAPER.md).

No clinical validation, human outcomes, release license or academic appointment is established. Six prior enquiries were checked privately. Terms and conditions for ownership and distribution remain under [review](docs/phase4/RIGHTS.md). The following entries are historical milestone snapshots.

## Phase 3 · v0.7.0 development candidate

Owner-approved fast-forwards preserved v0.5.0, v0.5.1 and v0.6.0 on main. [Technical review and rights register](docs/phase3/CLEARANCE.md). The Phase 2 gate passed 97 tests and five browser suites. Phase 3 passes 112 tests and six Chromium suites, including a real local transformer, isolated decisions and protected export. No changes to historical datasets or reports. No Phase 3 merge or Phase 4 authorization.

- [Study](docs/phase3/STUDY.md) covers 512 new fictional lines, 384 challenge cases, eight full comparisons and 48 constrained generation trials. Expanded rules performed best. Full agreement sacrificed substantial coverage. OCR enhancement harmed the faded fixture.
- [Implementation](ARCHITECTURE.md) and [model cards](docs/phase3/MODELS.md) document a small trained transformer, an offline Qwen experiment and exclusions. No pretrained clinical extraction model was cleared for integration.
- [Independent validation](docs/phase3/VALIDATION.md) remains pending after three planning enquiries. No participant study, response rate or correction-time estimate. [Academic scope](docs/phase3/ACADEMIC.md). Release and Apache licensing remain blocked on ownership and redistribution evidence.

## Historical Phase 2 delivery

The branch `phase-2-biomedical-nlp` descends from the verified Phase 1 revision `ee4a35b`. [Acceptance review](docs/phase2/ACCEPTANCE.md) recommends a research-prototype merge subject to owner approval. Both approved branches have since merged. No pharmacist review or clinical validation has occurred.

- **Verification** covered 97 Node tests, five Chromium suites, both legacy report checks, pinned historical and vendor hashes and the new reproducibility check. No new runtime packages. No private records used.
- **Workflow** adds a separate evidence panel, raw offsets, pending/confirmed/rejected decisions and a counts-only download. [Schema](docs/phase2/SCHEMA.md). Complex annotations do not enter timeline calculations.
- **Research** covers 240 development and 120 evaluation lines from 60 fictional families. Clause rules matched 114/120 including 36 empty decisions. They abstained on 42 lines. The trigram experiment matched 96/120. Both legacy systems abstained throughout this challenge split. Supplemental stress testing exposed four false accepts and three misses in 20 cases. [Full metrics and limitations](docs/phase2/RESULTS.md).
- **Review gate** requires consideration of false accepts, limited English syntax, synthetic data dependence, independent authoring and reviewer permissions, and outstanding ownership and licensing questions. [Reviewer kit](docs/phase2/REVIEW_KIT.md) and [local model feasibility](docs/phase2/LOCAL_AI.md). No external weights or endorsements obtained.

The remaining tables describe the original recovery work and use the legacy comparison protocol.

This is a browser-local software research prototype. The supplied cases are fictional, the reference labels are developer proposals and pharmacist review is pending.

## Historical Phase 1 recovery and verification

| Area | Original v0.5 | Phase 1 |
| --- | --- | --- |
| Revision | `057cee5ac020f91c449cb7947765b04dd1a8ef3c` on main at recovery, no release tag found | Descendant review branch `phase-1-recovery`. No history rewritten. |
| Automated checks | All 63 tests passed. Both report check commands matched the original bytes. | 79 passed including the original 63. New gates cover historical and vendor integrity, research isolation, decimal mass comparison, negation, document dispatch and server behavior. |
| Chromium | PDF, OCR and validation passed before changes | All three passed again. Additional paired-negation review and export test passed. |
| Architecture | Browser modules with parsing and comparison in the same engine | Stable public engine API with separate timeline, amount, date, language, local document and classifier interfaces. |
| Evidence | One developer-authored temporal challenge and synthetic extraction report | Original files pinned. Current v2 reports, alternative dataset runner and five temporal variants. No independent dataset collected. |
| Privacy | In-memory records, bundled PDF/OCR, external fonts and all-interface development server | Fonts use local fallbacks. Loopback-only development server and restrictive browser headers. Plaintext exports remain sensitive. |

Verification used Linux, Node 22.24.0 and 24.22.3, Python 3.12.14, Playwright 1.62.0 and system Chromium 156.0.8078.79. Browser checks used fictional fixtures, real bundled inference, desktop and mobile widths. They covered selection, error recovery, cancellation, OCR correction and confirmation, page evidence, exposure history and export/reopen. The browser tests use fictional reviewer entries solely to exercise software. Rebuilding the action classifier with scikit-learn 1.8.0 in a separate directory reproduced the weights and parity fixture byte for byte.

## Results on supplied material

Synthetic extraction is unchanged across versions. Strict coverage was 0/30 on expanded templates. Suggested fields matched 30/30, action cues matched 10/10 and 16/16 unsupported examples were rejected. These are ten related template families and a limited rejection set. See [historical](docs/evaluation.json) and [updated](research/reports/extraction-v2.json) results.

Temporal evaluation uses 24 packets. All methods also matched and covered 8/8 practice packets. Exact agreement includes matches on insufficient evidence. Coverage excludes all abstentions.

| Run | Exact | Covered | Correct among covered | Wrong covered | Unsupported resolutions |
| --- | ---: | ---: | ---: | ---: | ---: |
| v0.5 original full | 20/24 | 16/24 | 15/16 | 1 | 0/14 |
| v0.5 original pair | 18/24 | 16/24 | 13/16 | 3 | 2/14 |
| Current strict full | 21/24 | 16/24 | 16/16 | 0 | 0/14 |
| Current strict pair | 19/24 | 16/24 | 14/16 | 2 | 2/14 |
| Current strict without mass conversion | 20/24 | 16/24 | 15/16 | 1 | 0/14 |
| Unreviewed expansion without paired negation | 23/24 | 18/24 | 18/18 | 0 | 0/14 |
| Unreviewed expansion with paired negation | 24/24 | 19/24 | 19/19 | 0 | 0/14 |

**Interpretation.** E16 was a literal g/mg mismatch. E22 and E23 already had useful suggestions but the strict adapter never accepts unconfirmed expanded wording. E24 needed a scoped interpretation of a negated stop followed by a complete continuation. All three remain strict abstentions. Only the research runner scores unreviewed suggestions. Five other abstentions agree with unresolved references. E01 and E02 still show lost conflict history in the pair baseline. The team examined these failures before changing the parser. Treat updated scores as regression checks on exposed cases. They cannot establish generalization, clinical safety or research novelty.

[Historical temporal report](dist/validation/benchmark-report.json) · [Current temporal report](research/reports/temporal-v2.json) · [Reproduction and dataset contract](RESEARCH_PLAN.md)

## Review decisions and remaining risks

- Review compatibility of stricter numeric, wording and server rules. No hosted instance was changed. See [architecture and debt](ARCHITECTURE.md) and [change log](CHANGELOG.md).
- Confirm contributor rights, institutional restrictions, trained-data provenance, font redistribution and bundled notices. [Ownership audit](docs/OWNERSHIP_AND_LICENSES.md). Apache-2.0 conditionally approved, pending clearance.
- Review [security and safety](SECURITY.md). Untrusted files, manual review errors, exact-name ambiguity, plaintext exports and incomplete evidence remain significant risks. Other browsers and real-world document accuracy are unverified.
- Approve or revise the [draft review procedure](docs/PHARMACIST_REVIEW.md). Independent authorship, qualified review, adjudication, data permissions and a locked evaluation remain outstanding.
- Review the v0.7 findings before deciding on the [next milestone](MASTER_ROADMAP.md).
