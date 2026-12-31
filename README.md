# MedDelta

A working medication-record comparison prototype. Open dated source records, inspect evidence-backed differences, add reviewer notes, and export a JSON report. The default workspace processes records in browser memory. A separate optional research lab saves fictional work to an encrypted local SQLite store.

![MedDelta medication review workspace with fictional sample records](docs/preview.png)

**v0.10.0-rc.1 research prototype** on `phase-6-research-reliability`. Main is at v0.9.0. Use fictional records only. Clinical effectiveness and independent performance are unknown.

[Phase 6 report](docs/phase6/ACCEPTANCE.md) · [Manuscript](docs/phase6/MANUSCRIPT.md) · [Installation and release gates](docs/phase6/READINESS.md) · [Study protocol](docs/phase6/PROTOCOL.md) · [Security assessment](docs/phase6/SECURITY.md) · [Redistribution blockers](docs/phase6/RIGHTS.md)

**Detect rows and columns (experimental)** preserves source boxes for review. In 93 controlled fictional rows this option recovered 50 correct associations and accepted zero wrong ones. The default recovered 54 correct associations with four errors. Inspect every source. No operating mode establishes treatment, clinical safety or the correctness of a model output.

[Study and data card](docs/phase3/STUDY.md) · [Model cards and CPU measurements](docs/phase3/MODELS.md) · [Validation and ethics](docs/phase3/VALIDATION.md) · [Literature](docs/phase3/ACADEMIC.md) · [Rights status](docs/phase3/CLEARANCE.md)

**Explore evidence timeline** opens a local view of the current records. Expand a source to inspect highlighted text, dates and offsets. Filter relationships by conflict or uncertainty. Check both transcriptions before recording a documentary link. Try incomplete dates in the separate fictional exercise. The protected export can include this review. Legacy JSON omits the longitudinal decisions.

[Engineering acceptance](docs/phase4/ACCEPTANCE.md) · [Preliminary paper](docs/phase4/PAPER.md) · [Temporal engine](docs/phase4/ENGINE.md) · [Review protocol](docs/phase4/PROTOCOL.md) · [Privacy](docs/phase4/PRIVACY.md) · [Rights](docs/phase4/RIGHTS.md)

**Phase 3 local experiment.** Save a fictional record such as “Do not stop Zelve; hold Norevo.” Open **Source records → Review extraction → Hybrid evidence check**. Run the local transformer and inspect literal offsets. A saved decision stays outside the comparison. On the developer challenge the expanded rules recovered 163/200 positive lines and full agreement recovered 58/200. The hybrid remains experimental.

Use **Password-protected copy** to encrypt a review or save a decrypted JSON copy locally. **Export review**, validation exports and source arrays are plaintext. The local lab offers installation-bound encrypted backups. The optional OCR enhancement can erase faint text. Compare every selected line against its original.

[Status and results](PROJECT_STATUS.md) · [Architecture](ARCHITECTURE.md) · [Research plan](RESEARCH_PLAN.md) · [Roadmap](MASTER_ROADMAP.md) · [Security](SECURITY.md) · [Ownership audit](docs/OWNERSHIP_AND_LICENSES.md) · [Changelog](CHANGELOG.md)

**Hosted demo:** https://meddelta-review.lakshnagori1508.chatgpt.site (private to the project owner). The hosted version may differ from this branch.

## Local research lab

On a private Linux workstation, run `npm run platform` with Node 22.24.0. Visit `http://127.0.0.1:3217/lab/index.html`. Copy the contents of `~/.meddelta5/operator.token` into the local token field and choose **Create workspace**. Save the issued developer token privately before dismissing it. Try the fictional three-document sample, search the derived links and run a comparison. No cloud account or npm dependencies required. The separate port 3000 workspace does not write to this database.

[Acceptance report](docs/phase5/ACCEPTANCE.md) · [API and simulations](docs/phase5/API.md) · [Architecture](docs/phase5/ARCHITECTURE.md) · [Methods and results](docs/phase5/PAPER.md) · [Security and rights](docs/phase5/SECURITY.md)

The multi-document rules matched 368/384 complete fictional edge sets. At equal coverage the hybrid had no observed error advantage. The original Phase 5 calibration study produced a single pooled bin per method. OCR associations remain unreliable. Simulation only. No license grant or public release.

## Run locally

Use Node.js 22.24.0 for the verified configuration. Start browser-only mode with

```sh
git clone --branch phase-6-research-reliability https://github.com/laksh150806/MedDelta.git
cd MedDelta
npm start
```

Open http://localhost:3000. No package installation, API key, database, or paid service is needed. The local server binds to 127.0.0.1 and uses local assets and system fonts.

## Test

```sh
npm run verify
```

Verification uses Node 22 and Python 3.12. With Python Playwright, system Chromium and ports 3000 and 3217 free, run `npm run browser:check` for all nine Chromium suites. Stop any previous server first. The runner starts and stops its own server. Standard verification needs no PyTorch or external weights.

## Evidence review

Open **Source records → Review extraction → Evidence spans** to inspect names, actions, units, dates, conditions and negation against source offsets. Confirm or reject the interpretation separately. These annotations stay out of the comparison. **Export counts only** omits records, citations and reviewer text. Full downloads are unencrypted.

[Schema and workflow](docs/phase2/SCHEMA.md) · [Dataset and results](docs/phase2/RESULTS.md) · [Reviewer materials](docs/phase2/REVIEW_KIT.md) · [Local model feasibility](docs/phase2/LOCAL_AI.md)

Run `npm run nlp:check` to verify the frozen 360-line fictional challenge, `npm run nlp:stress` for additional failure probes, and `npm run nlp:profile` for machine-specific timing and memory. With port 3000 free and Playwright installed, `npm run browser:check` starts and stops its own local server.

## What works

- Four fictional sample cases and editable dated records.
- Plain-text, PDF, PNG, JPEG, and WebP import (documents/images up to 10 MB; PDFs up to 10 pages).
- Local printed-English OCR with editable transcriptions and mandatory field confirmation.
- Raw OCR text, user corrections, original image coordinates, and source file hashes retained in exports.
- PDF page preview, explicit line selection, and original-file page references.
- A built-in fictional printed scan and a two-page typed PDF to try without supplying a document.
- A strict parser plus expanded extraction using a local action classifier and field rules.
- A review screen to correct and explicitly confirm expanded extracted fields.
- Source-linked extraction history, reviewer identity, and timestamps.
- Chronological comparison with exact source text and line numbers.
- Explicit changes, unexplained conflicts, omissions, matching instructions, and explicit stops.
- Per-medicine review notes and a complete JSON export.
- Unsupported lines remain visible and make the comparison provisional.
- A Validation lab with 32 fictional packets, source citations, independent judgments, and export/reopen.
- Prediction exposure and revision history, plus a reproducible full-history vs latest-pair benchmark.

## Important scope

This combines a deterministic comparison engine with a small action classifier trained on synthetic phrases. **It is not a clinically validated product or a general medical AI.** It does not diagnose, choose treatment, check interactions, establish a current medication list, or tell someone what medication to take. Fictional examples are not prescribing guidance.

The parser supports one instruction per line, for example:

```text
Continue Metformin 500 mg orally once daily.
Change Metformin 500 mg orally twice daily.
Stop Cetirizine.
```

Matching uses the exact normalized medicine name, not brand-to-ingredient resolution. Comparison recognizes exact g/mg/mcg mass equivalence and retains the written amount and unit. Positive decimals can have up to nine integer and six fractional digits. Written amounts are not automatically classified as strength or administered dose. Expanded wording such as `Please increase Metformin to 500 mg by mouth twice a day.` can be reviewed using **Source records → Review extraction**. Expanded suggestions and all instructions in OCR-derived records do not enter the comparison until the reviewer confirms them. OCR can omit or misread content; a completeness warning remains after field confirmation. Unsupported qualifiers can lead to rejection or misinterpretation. Inspect every source line. Missing route information remains unspecified. Document dates order evidence; clinical effective dates are not inferred. A later instruction does not automatically resolve an earlier conflict. Reviewer notes do not modify the original findings or certify safety.

Use only fictional records. Exported files contain source text and notes. There is no server-side patient database or analytics. The site host still receives ordinary page requests.

## Architecture

- `dist/engine.js`: strict parsing, compatibility API and sample cases. See `dist/temporal.js` for history rules and `dist/amounts.js` for exact mass comparison.
- `dist/app.js`: browser workflow, extraction review, evidence panels, editing, notes, exports.
- `dist/extraction.js`, `dist/review.js`: suggestions, field validation, and review provenance.
- `dist/classifier.js`, `dist/action-model.js`: local model inference and exported weights.
- `scripts/train_action_model.py`: optional model training.
- `scripts/evaluate.mjs`: reproducible synthetic development evaluation.
- `dist/pdf-import.js`, `dist/pdf-layout.js`: local PDF reading and conservative layout reconstruction.
- `dist/ocr.js`, `dist/ocr-worker.js`: bounded local image decoding and cancellable printed-English OCR.
- `dist/provenance.js`: original-file page references, OCR correction evidence, and review gating.
- `dist/vendor/pdfjs`, `dist/vendor/tesseract`: pinned PDF/OCR assets, English weights, integrity metadata, and upstream licenses.
- `scripts/smoke_pdf.py`, `scripts/smoke_ocr.py`: real browser integration checks using fictional fixtures.
- `dist/index.html`, `dist/styles.css`: responsive interface.
- `tests/engine.test.js`: core behavioral checks.
- `dist/validation/`: frozen cases, proposed reference labels, benchmark, review-state validation, and reviewer UI.
- `scripts/benchmark.mjs`: reproducible temporal benchmark with source/data hashes.
- `scripts/smoke_validation.py`: browser checks for judgments, exports, and exposure history.
- `server.js`: dependency-free development server.

## Next research milestone

After institutional determination, permission and participant consent, use the [span review kit](docs/phase2/REVIEW_KIT.md) and [temporal review protocol](docs/PHARMACIST_REVIEW.md) to collect independent judgments and plan a fresh, separately authored holdout. A constrained CPU generation experiment is available for frozen fictional inputs only. Handwriting, multilingual extraction, and broader medication matching remain future work.

See [PROJECT_BRIEF.md](PROJECT_BRIEF.md) for scope, evaluation design, prior work, and the semester plan.


## Model and evaluation

The included model runs locally with no paid service. To reproduce the development evaluation:

```sh
npm run evaluate
npm run evaluate:check
```

Optional retraining (Python 3.11+):

```sh
python -m pip install -r requirements-training.txt
python scripts/train_action_model.py
npm test
npm run evaluate
```

Read [the model card](docs/MODEL_CARD.md) before interpreting the results. The small synthetic benchmark exercises supported constructions; its scores do not establish real-world or clinical performance.

## Try PDF import

Choose **Add record → Try a sample PDF**, select the medication lines on each page, and acknowledge the visual check. Enter the document date, save, then review the extracted fields. PDFs stay in the browser tab.

Read [PDF import behavior and limits](docs/PDF_IMPORT.md). Original PDF bytes are not part of exported JSON reports.

## Try photo and scanned-PDF import

Choose **Add record → Try a printed scan → Read this page with OCR**. Correct the text beside the image, select the medication instructions, and acknowledge the visual check. Save with a document date, then confirm the structured fields in the review screen that opens.

PNG, JPEG, WebP, and scanned PDF pages work with the same local OCR engine. Printed English only; handwriting is not supported. See [the OCR workflow, evidence, limits, and tests](docs/OCR_IMPORT.md).


## Validation lab and temporal benchmark

Open **Validation lab** from the medication workspace (it opens in a separate tab), or visit `/validation.html`. Review the eight practice packets and then the 24 evaluation packets, citing source text and recording a label and explanation. Export to retain the review; **Reopen review** restores the lab's own JSON format. These are separate from medication-workspace exports. Predictions stay hidden until you choose to compare. Revealing them records exposure; subsequent revisions retain earlier judgments.

The hosted lab is owner-private. For an outside reviewer, run the repository locally or share the [printable review pack](docs/meddelta-review-pack.pdf) and [blank CSV](dist/validation/blank-review.csv). No sharing settings are changed by this feature. The guide and packet contain no expected answers.

```sh
npm run benchmark
npm run benchmark:check
```

**Historical v0.5 results.** On the 24 developer-authored evaluation packets, full history matches **20/24** proposed labels and the latest-pair baseline matches **18/24**. Both provide non-abstaining findings on **16/24** packets. The full-history method has **one wrong non-abstaining finding** (equivalent units), versus three for the baseline. Five abstentions correctly match insufficient-evidence labels; three miss clear expanded wording. These constructed cases are not independent clinical validation, and the reference labels still need pharmacist review.

Read [the protocol, metrics, known failures, and reviewer procedure](docs/VALIDATION_PROTOCOL.md). The [complete benchmark report](dist/validation/benchmark-report.json) preserves every result. The comparison algorithm was not tuned on this evaluation during v0.5.

**Phase 1 regression.** Current strict full history matches 21/24 with 16/24 covered. Expanded predictions in the Node-only experiment remain unreviewed. The browser still requires confirmation. See [all variants, limitations and failure analysis](PROJECT_STATUS.md). The current commands write to `research/reports/`. To reproduce the exact original reports, use the [detached worktree instructions](RESEARCH_PLAN.md).
