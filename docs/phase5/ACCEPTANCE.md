# MedDelta v0.9.0 engineering acceptance

**Recommendation** — Review the [Phase 5 branch](https://github.com/laksh150806/MedDelta/tree/phase-5-local-platform) as a local fictional-data research prototype. Keep the deterministic history engine as the primary baseline. The evidence supports reproducible engineering tests and exposes failures in graph recovery, calibration and layout association. No clinical, independent-validation, novelty or distribution claim. Phase 5 remains outside main.

## 5A · Integration and denominator audit

Verified laksh150806/MedDelta and the ancestry through ee4a35b, a10ab3e and 0cbeab7. The v0.8.0-rc.1 tag peeled to [b1d332e](https://github.com/laksh150806/MedDelta/commit/b1d332ea426c20f43aba4ae420701f2d6cb0ab4c). Reviewed source, graph regeneration and offsets, date barriers and conflict propagation, candidate identity rules, OCR regions, authenticated export, local boundaries, score calculations and vendor integrity. The clean candidate passed 134 tests, seven Chromium suites and frozen evaluations. No blocking regression surfaced. Fast-forwarded main in order, clarified the denominator in [10a20a8](https://github.com/laksh150806/MedDelta/commit/10a20a8b79c481724ebe937a99cf3a4371599b5c), verified main and established [v0.8.0](https://github.com/laksh150806/MedDelta/tree/v0.8.0) there. No history rewrite. The branch starts at that accepted milestone.

The [corrected Phase 4 table](../phase4/PAPER.md) now distinguishes 151 correct positives (75.5% of 200), 33 abstained positives and 16 incorrectly classified accepted positives. The latter two sum to 49 incorrectly handled positives. The 167 accepted cases include all 16 wrong classes. All 184 negatives were withheld, yielding 217 total abstentions and 335/384 exact labels. No reference, result file or historical vendor asset changed.

## 5B–5E · Engineering and evaluation

| Area | Previous capability | Candidate and limits |
|---|---|---|
| Persistence | Tab memory and manual exports | Optional Node loopback service, SQLite migrations, encrypted revisioned aggregates, workspace capabilities, audit, deletion, plaintext source interchange and authenticated same-installation backup. Browser-only mode remains available. |
| Longitudinal reasoning | Multi-source pair comparisons with date bounds | Incremental updates by written name, stable source IDs, competing orders, dependencies, contradiction barriers and review retirement. Omission never implies a stop. Unsupported formulations remain a gap. |
| Evidence access | In-tab explorer | Query written names, sources, time intervals, conflicts, unresolved candidates, dependencies and review states. Inspect changes and exact spans. Text transcriptions enter the lab explicitly. Binary files remain in browser workflows. |
| Experiments | Command-line studies | Local experiment registry with immutable completed records, seed, version and configuration hashes, hardware, timings, reruns, plots, error tables and JSON reports. Shared v1 client, no published SDK. |
| Review | Separate worksheets and guides | Simulated author, two randomized independent assignments and third vote before adjudication. Server-sliced evidence, immutable judgments, uncertainty, correction effort and paired agreement. Operator-controlled host cannot provide independent custody. |

[Architecture](ARCHITECTURE.md) · [API and operation guide](API.md) · [Study design](../../research/phase5/PLAN.md) · [Manifest](../../research/phase5/manifest.json) · [Manuscript and complete results](PAPER.md) · [Raw scores](../../research/phase5/results.json) · [Diagnostics](../../research/phase5/diagnostics.json) · [Hardware profile](../../research/phase5/profile.json)

The frozen AI-assisted challenge includes 128 development histories and 384 evaluation histories in separate template families. Each has 3–8 documents. Shared atomic wording and eight correlated substitutions per family preclude an independence claim. The selected probe is one directed relationship per history. Scoring the whole retained edge set is stricter.

| Configuration | Exact probe /384 | Exact edge set /384 | Positive hits /168 | Accepted | Wrong accepted | Errors at 131 accepted |
|---|---:|---:|---:|---:|---:|---:|
| Inherited rules | 376 | 352 | 168 | 176 | 8 | 7 |
| History | 384 | 368 | 168 | 168 | 0 | 0 |
| Transformer with simple decoder | 229 | 169 | 72 | 131 | 59 | 59 |
| Hybrid | 358 | 324 | 142 | 142 | 0 | 0 |

History matched 528/544 gold edges and all 48 contradictions. Its 16 missed edges were earlier holds. It missed eight formulation mentions. All 384 incremental graph builds matched batch reconstruction. Relative to inherited rules, the change in probe agreement was +2.08 percentage points with a family bootstrap interval of 0 to +6.25. At matched coverage it was +3.65 points with an interval of +0.78 to +8.07. Matching accepts different cases. The hybrid sacrificed 26 positives without an observed error advantage. All isotonic fits produced a single bin. The study supplies no individual correctness probability or risk guarantee.

On [14 OCR page conditions](../../research/phase5/ocr.json), automatic versus supplied layouts recovered 22 versus 25 of 55 target lines and 21 versus 24 of 54 medication–amount–unit associations. Poor lighting, low resolution and combined cells remain important failure modes. The repeat in the clean clone matched SHA-256 d813dfe896076c823180e5a90d7e550733e2d09e1aee121b04a7980b28378028. The script saves original rendered pages locally. No OCR auto-correction or clinical conclusions.

## 5F · Private coordination and governance

Five approved individualized academic enquiries were checked in Sent. Two conditional contacts remain on hold for lack of current appointment and suitability evidence. No inferred delivery or supervision. The existing daily pharmacist monitor now covers the six verified threads. No duplicate task, automatic responses or follow-ups. Thread IDs, professional contact records, drafts, portal routing and personal checklists remain private outside Git. There was no participant research.

The SRMIST Kattankulathur programme office and faculty adviser are the routes to request the current CINTEL project circular, guide eligibility, registration dates and co-guide permissions. The current coordinator, precise requirements, student IP and publication conditions could not be verified publicly. A medical research routing office was identified. It provides no ethics determination. Obtain a written institutional decision, qualified investigator and required consents before independent review. Follow the [protocol](../phase4/PROTOCOL.md). The [preliminary manuscript](PAPER.md) discloses AI assistance, negative results and limitations and is intended for qualified review.

## 5G · Privacy, security and rights

[Threat model, advisories and rights](SECURITY.md) · [CycloneDX inventory](../../sbom.cdx.json) · [Notices](../../THIRD_PARTY_NOTICES.md). Optional historical dependencies remain isolated. PyTorch 2.9.1 CPU reproduced the 179,347-byte model. The verified 2.16.0 CPU trial differed by checksum and was excluded. Pillow 13.0.0 and ReportLab reproduced 12 fixtures in isolation. Neither training nor fixture packages are required to run the lab. Node SQLite is experimental in the verified version. Backups need the installation key. Keep the service off networks.

Owner declarations cover historical aliases to the owner's knowledge. Institutional rights, generated artifacts, corresponding font source, QuickJS build attribution, native decoder inclusion and Tesseract packaging still require clearance. No Apache grant, binary distribution, hosted deployment or GitHub Release.

## 5H · Verification and checkpoints

A fresh GitHub clone of the implementation at bee8b62 passed 152/152 automated tests and eight Chromium suites. Checks cover historical digests, 215 vendor asset hashes, benchmark regeneration, proof and identity constraints, independent locks, isolation and migrations, stale writes, tamper rejection, API permissions and report replay. Chromium 156.0.8078.79 exercised review, PDF, OCR, validation, spans, hybrid, longitudinal and platform workflows. Eight mobile lab searches including Playwright overhead and two frames took 100.1 ms median and 114 ms maximum. History averaged 0.337 ms per challenge history in a warm Node process. Cumulative process peak reached 79,608 KiB. Hardware-specific observations only.

To reproduce, check out [v0.9.0-rc.1](https://github.com/laksh150806/MedDelta/tree/v0.9.0-rc.1) and run `npm run verify` and `npm run browser:check` from the root with the [documented prerequisites](../../README.md). See [the manuscript](PAPER.md) for the separate OCR and isolated training procedures. Run [the local lab](API.md) with `npm run platform`.

| Checkpoint | Commit |
|---|---|
| Storage | [3e9f9bf](https://github.com/laksh150806/MedDelta/commit/3e9f9bf807afbb519ab0965dc621f4510b079b2a) |
| Pre-inference freeze | [2b9a77e](https://github.com/laksh150806/MedDelta/commit/2b9a77e78f7b9d4a71a89a568ea8a0a705f1f8b4) |
| Incremental graph | [5fd9bff](https://github.com/laksh150806/MedDelta/commit/5fd9bff9a09d130e0445ecd665904de1907f44be) |
| Comparisons and OCR | [97257ff](https://github.com/laksh150806/MedDelta/commit/97257ff7e036d59d92a5dad94c1178336029517c) |
| API and role boundaries | [438929c](https://github.com/laksh150806/MedDelta/commit/438929c844469cf8463fed446235388b787fbfc1) |
| Browser lab | [cee34ca](https://github.com/laksh150806/MedDelta/commit/cee34caf108188490b955a10b416da0c284f5e5a) |
| Isolation and inventory | [391fd15](https://github.com/laksh150806/MedDelta/commit/391fd155340e19f5e67edaabeedf977ed887103b) |
| Study and reproducibility | [bee8b62](https://github.com/laksh150806/MedDelta/commit/bee8b6260c094f7d2a67c2879af17fae7b8216b4) |

**Owner decisions still required.** Review the [branch diff](https://github.com/laksh150806/MedDelta/compare/v0.8.0...phase-5-local-platform) before any merge. Resolve institutional IP and third-party obligations before licensing or distribution. Secure supervision and written ethics routing before human work. A possible Phase 6 would prioritize independent custody, new family-disjoint histories with denser ambiguity, OCR association safeguards and usable calibration. Phase 6 has not started.
