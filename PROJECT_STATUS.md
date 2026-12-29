# MedDelta project status

**v0.5.1 Phase 1 review candidate. Phase 2 has not started.** This is a browser-local software research prototype. The supplied cases are fictional, the reference labels are developer proposals and pharmacist review is pending.

## Recovery and verification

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
- Confirm contributor rights, institutional restrictions, trained-data provenance, font redistribution and bundled notices. [Ownership audit](docs/OWNERSHIP_AND_LICENSES.md). No project license selected.
- Review [security and safety](SECURITY.md). Untrusted files, manual review errors, exact-name ambiguity, plaintext exports and incomplete evidence remain significant risks. Other browsers and real-world document accuracy are unverified.
- Approve or revise the [draft review procedure](docs/PHARMACIST_REVIEW.md). Independent authorship, qualified review, adjudication, data permissions and a locked evaluation remain outstanding.
- After Phase 1 review, consider the v0.6 development taxonomy, negative examples and field-level baselines in the [roadmap](MASTER_ROADMAP.md).
