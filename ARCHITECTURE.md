# MedDelta architecture and repository audit

## v0.10 evidence and custody

[API changes](docs/phase6/READINESS.md) · [Trust boundaries](docs/phase6/SECURITY.md). Browser OCR can group existing tokens by geometry. The developer context endpoint rebuilds an earlier submission prefix for inspection only. Current graph decisions remain tied to current link IDs. SQLite schema 3 checks metadata integrity before projecting role-specific state. The signed offline research simulation is outside the service. No web endpoint exposes sealed reference labels.

## v0.9 local research platform

The [architecture decision](docs/phase5/ARCHITECTURE.md) and [versioned API](docs/phase5/API.md) describe optional loopback processing, encrypted SQLite aggregates and revisions, append-only evidence sources, immutable run records and role projections. The original browser mode and older research artifacts remain separate.

## v0.8 longitudinal evidence

The [graph contract and layout workflow](docs/phase4/ENGINE.md) live in `dist/longitudinal/`. The review explorer exposes interval uncertainty, conflicts and pending documentary judgments. The legacy engine remains isolated. The server checks loopback host headers and the local transformer has a bounded stream reader. See [data boundaries](docs/phase4/PRIVACY.md).

## v0.7 hybrid architecture

1. Local document sessions retain original line text, corrections and available page references. Optional quarter turns and grayscale contrast use a downsampled horizontal ink projection to estimate ±6° skew at half-degree steps. Inverse-transform the four corners of the OCR box to a bounding region in the original rendered OCR raster. `originalRegion` is approximate and can be null. `scanTransform` records dimensions and applied angle. Native PDF coordinates and original image pixels can differ. Mixed pages still need manual inspection.
2. The frozen comparison engine is unchanged. The workspace now shares an expanded generic-name filter with the research rules. This can suppress legitimate names and still miss generic expressions. The experimental `dist/hybrid/worker.js` receives a document identifier, text and OCR flag. It rejects suspicious input, more than 15,000 characters or 128 nonblank lines. The UI terminates it after 15 seconds. Same-origin weights are verified before parsing. No clinical lookup or remote fallback.
3. `constrained` extends the v1 clauses with reversible phrase substitutions for selected schedules, dates, two-word names, ingredients and taper tails. Edits must map back to literal offsets. `corroborate` checks tagger output against this result. Span disagreement, invalid schema or missing qualifiers withhold the whole line. The experimental name-only gate runs in research comparisons only.
4. `meddelta-proposal-v1` accompanies each original line and source. Every proposed field carries the raw substring, zero-based half-open UTF-16 offsets, documentId, one-based line, method, model version, alignment, uncertainty and confirmation. Actions preserve the verb separately from its canonical interpretation. Omitted fields are missing. Unverified, hedged and role-ambiguous fields need human judgment. A line decision is copied to all fields and saved under `extractionReview.hybridReview` with the parent reviewer, source snapshot and available source location. Neither agreements nor confirmations feed comparison events. Existing OCR and expanded review gates still apply.
5. The research runner exposes strict, linear, trigram, clauses, transformer, expanded, name-only and full agreement as text-to-spans functions. The optional language model supplies only a frozen copy trace to an offline adapter. All scorers consume the same span contract. The standalone identity module ranks literal, edit-distance and phonetic candidates with formulation and strength conflict penalties. Only one conflict-free literal winner can be suggested. Every result preserves the original and requires confirmation. Synthetic identity associations are excluded from real records.

[RxNorm terms](https://www.nlm.nih.gov/research/umls/rxnorm/docs/termsofservice.html) require a UMLS license for the full set and source-specific checks for proprietary terminology. The [ABDM Medicine Codes value set](https://nrces.in/ndhm/fhir/r4/ValueSet-ndhm-medicine-codes.html) references SNOMED CT and Common Drug Codes for India. Verify applicable territorial, affiliate, national extension and redistribution rights before importing any data. No real mappings are included.

## v0.6.0 additions

The [v0.5.1 architecture audit](#runtime-paths) below remains the foundation. The application version now lives in `dist/nlp/workspace.js`. The legacy engine and validation lab keep the pinned 0.5.1 algorithm identifier so the historical v2 reports still reproduce.

- `dist/nlp/extract.js` separates explicit clause boundaries, advances a cursor over modifiers, action, name, amount and time, and rejects unmatched text. Each span remains relative to the original line. Multiple action mentions can conflict. No logic resolves their intent.
- `dist/nlp/schema.js` defines the [field contract](docs/phase2/SCHEMA.md) and checks offsets and field domains. `workspace.js` adds conservative identity and directive checks to the legacy app and span path. `review-panel.js` creates text nodes, reads separate decisions and stores spanReview under extractionReview. Existing eligibility gates govern legacy comparison events. No new model inference enters the timeline.
- `research/nlp/` is outside the web root. It holds the frozen data generator, development-only cue fit, ablations, scoring, profiles, source-only packet generator and external-corpus adapter. `scripts/reviewer.mjs` handles private review forms offline. The legacy temporal lab continues to use its own format and fixed split.
- Current debt includes narrow English tokenization, manual identity screening, single-step taper tails, coarse whole-line review and redundant legacy fields. A production candidate needs separate testing of correction burden and authorization boundaries.

Phase 1 reviewed the six-commit history through `057cee5`, 286 tracked paths at that revision, and the changes in v0.5.1. The browser is the processing boundary. `dist/` is checked-in application source, including generated weights and vendored files. There is no bundling step. Keep the directory intact.

## Runtime paths

1. `server.js` serves static assets from `dist/` over loopback. `index.html` and `app.js` own the medication workspace. `validation.html` and `validation/lab.js` own a separate tab and session. Neither workspace writes a database.
2. Plain text enters the editor directly. `documents.js` dispatches PDF and image previews. `pdf-import.js` loads local PDF.js, checks signatures and limits, and renders selected pages. `pdf-layout.js` reconstructs lines from positioned text, warns on ambiguous layout and orders selected evidence. `ocr.js` handles raster inputs and a cancellable `ocr-worker.js` supervisor. The nested Tesseract worker uses bundled English weights. Canvas coordinates describe the rendered OCR image.
3. Selection and visual acknowledgment produce dated documents with IDs, title, text and optional `sourceImport`. `provenance.js` links matching text to a file digest, page, line and optional OCR box. Text edits lose exact page links. Original bytes live in the tab. Unread content and OCR warnings keep findings provisional.
4. `engine.js` exposes the stable `parseRecord` and `compareRecords` API. A matching valid confirmation takes precedence. All other OCR lines require review. Strict whole-line grammar accepts a narrow action, ASCII name, positive decimal, unit, optional route and schedule, or a stop with a name. Unsupported lines become issues. `dates.js` checks calendar dates. `language.js` rejects reserved tokens in name positions.
5. `extraction.js` builds separate drafts. A strict match supplies fields directly. Otherwise pattern matching isolates the cue and fields. `classifier.js` applies exported multinomial logistic regression to cue unigram/bigram counts. A score below 0.6, non-finite score or incompatible stop leaves the action blank. Scores are uncalibrated. `review.js` checks the source snapshot, line, reviewer, time and field domains. Corrections retain suggested fields. Editing a record invalidates the active confirmation and notes are reset on recalculation.
6. `temporal.js` consumes parsed events and issues. Events group by case-insensitive normalized name and sort by document date, ID and line. Equal dates with different signatures conflict. An explicit change, stop or start following a stop can explain a transition. An earlier unexplained conflict persists. Priority is conflict, latest omission without stop, explicit stop, change, single mention, agreement. Missing dates or fewer than two records block comparison. Other issues mark every item provisional. No treatment state is inferred.
7. `amounts.js` represents positive amounts with at most nine integer and six fractional digits. This keeps the existing numeric export round-trippable. For comparison only, integer decimal shifts map g, mg and mcg to millionths of a microgram. Volume and activity remain separate. Route and frequency remain part of the signature. There is no concentration, formulation or dose conversion.
8. `validation/benchmark.js` retains the v1 labels, scoring, frozen adapter and validation. Any issue, blocked result or missing target yields an abstention. `review-state.js` validates imports and preserves revisions. `research/` and `scripts/` run outside the served tree. The lab uses the current strict engine and exports its version with comparison results. The downloadable original benchmark stays historical.

## Extension contracts

| Extension | Entry and obligations | Contract tests |
| --- | --- | --- |
| Document format | Register a unique lowercase extension and `open(file, {signal, onProgress})` with `createDocumentReader`. Check bytes and size in the reader. Return file, SHA-256, type, pageCount, pages, render and destroy. Add explicit UI selection, warning and provenance support for a new type. | `pdf`, `ocr`, `phase1` and browser suites |
| Local model | Pass `{classify}` to `extractionDraft` or `suggestLine`. A synchronous cue classifier returns action, numeric score and modelVersion. Preserve uncertainty, raw text and reviewer gates. Async models will need a separate cancellable interface. | `extraction`, `phase1` and model parity |
| Temporal policy | `compareTimeline(docs, parsed, options)` consumes parallel arrays of documents and validated `{events, issues}`. Preserve event source IDs, date, line, key, action, amount/unit, route and frequency. Add research alternatives in `research/methods.mjs` before changing production behavior. | `engine`, `phase1` and `research` |
| Evaluation | Version the method definition and report. Use a new dataset directory and ID. Keep the runner separate from the lab and the review gate. | `validation`, `research` and `npm run verify` |

## Debt and limits

- **High, evidence quality.** Exact names can split aliases and merge different formulations. The name grammar can absorb unknown qualifiers. A missing route and an explicit one can conflict. Date order is documentary. A comparison of selected lines can omit relevant evidence. Address these with curated counterexamples, review and abstention before increasing coverage.
- **High, research validity.** Small synthetic cue families share vocabulary. Development and temporal examples overlap in construction. Rules have seen the v1 errors. Lab counts and packet navigation assume the 8/24 split. Only the CLI accepts other datasets. Keep the independent test outside the app.
- **High, privacy and distribution.** See [security](SECURITY.md) and [ownership](docs/OWNERSHIP_AND_LICENSES.md). Static hosting must supply its own headers. Do not put private corpora in `dist`.
- **Medium, maintainability.** `app.js` combines DOM templates, mutable state, source lifetimes and async cancellation. Some field grammars, provenance handling and scoring projections remain duplicated. The timeline repeatedly filters all events per key. Retain the current small input limits, extract UI controllers incrementally, and profile larger histories before optimizing.
- **Medium, reproducibility.** Optional training pins scikit-learn only. Python transitives, browser binaries, fixture fonts, PDF printing and CI action tags can drift. The still-manual browser suite covers Chromium. Re-run after vendor updates and add other engines before release.

[Project status](PROJECT_STATUS.md) records the verification environment. [Research plan](RESEARCH_PLAN.md) explains evaluation boundaries.
