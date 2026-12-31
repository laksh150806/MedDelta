# Ownership and dependency audit

## Current rights decision

Read the [Phase 6 component register](phase6/RIGHTS.md) and [current notices](../THIRD_PARTY_NOTICES.md) first. Earlier asset and ownership statements below reflect their original revisions. Project licensing remains conditional and distribution is blocked.

## Phase 2 supplement

No project license selected. No additional runtime dependencies or third-party weights integrated. Phase 2 adds developer-authored fictional templates, generated references, scripts, original rules and a cue learner trained in memory. Confirm contribution rights and permitted academic AI assistance before distribution. Obtain explicit reuse and publication rights for any external annotations.

The npm registry bulk advisory endpoint returned HTTP 200 with an empty object for the exact four package versions listed below during this review. The query included only package names and versions. This is a point-in-time result with limited coverage. Bundled codec libraries, browser components, scripts, training tools and components outside npm still require advisory monitoring. Keep the existing notice, font and weight questions open. See the [model catalogue assessment](phase2/LOCAL_AI.md). Metadata tags do not authorize use or redistribution.

Scope covers the project at `057cee5` and Phase 1. This inventory supports owner review. It grants no rights and makes no legal determination. **No project license has been chosen or applied.** Public visibility and `private: true` in package.json do not grant a general redistribution license.

## Ownership register

| Material | Evidence | Outstanding owner action |
| --- | --- | --- |
| Original code, UI, icon, prose and Git history | One initial commit attributed to `ln4771`, five to `MedDelta Project`. A project-local identity does not establish authorship. | Confirm actual contributors, institutional and employer rules, prior agreements, AI assistance disclosure, third-party snippets and authority to license. Record written decisions before redistribution. |
| Templates, Python training, browser weights and parity fixtures | Synthetic cues in `data/` and reproducible training script. No external clinical corpus recorded. | Confirm template origin and permission for derived artifacts. Keep provenance and model card with weights. |
| Temporal sources, proposed judgments, guides and reports | Developer-authored fictional packets, manifest, generated CSV/HTML, duplicate PDF copies. | Preserve attribution and version history. Obtain consent, use/publication terms and retention agreements for any future annotations. No reviewer approval exists. |
| Demo files, OCR and PDF fixtures, screenshots | Generator scripts reference ReportLab, Pillow and system DejaVu Sans. Screenshots and print exports may contain font renderings or embedded subsets. | Confirm asset origins, fonts and screenshot rights. Do not assume a rendered image and a distributed font binary have identical obligations. |
| Future records and external models | No authorization established by this audit. | Require an explicit usage basis, de-identification review, necessary ethics approval and permission for evaluation, storage and publication. Check model and tokenizer terms separately. |

## Runtime components

There are no declared npm runtime or development dependencies. The browser ships actual third-party binaries and scripts. npm dependency scans alone would miss them. Preserve the `dist/vendor` files and notices together.

| Dependency | Recorded terms and evidence | Follow-up before release |
| --- | --- | --- |
| PDF.js `pdfjs-dist@6.4.299` | Apache-2.0 in `pdfjs/LICENSE`, provenance in `VENDOR.json` | Preserve attribution, license and applicable notices. Document changes. Check upstream security releases. |
| CMaps, ICC, standard fonts | Adobe redistribution conditions in `cmaps/LICENSE`, CC0 in `iccs/LICENSE`, PDFium/Foxit BSD-style notice and Liberation GPL v2 with exceptions in `standard_fonts/LICENSE_*` | Review binary font redistribution and source obligations. The document embedding exception alone does not settle redistributing TTF files. |
| PDF codecs, color and scripting assets | `wasm/LICENSE_*` covers PDFium JBIG2 BSD-style terms, Apache PDF.js JBIG2, OpenJPEG BSD-2-style terms and MIT-style qcms notices. QuickJS JS/WASM is shipped without a clearly named dedicated notice in this tree. | Confirm exact QuickJS build, upstream license and notice chain. Resolve gaps with upstream before packaging. |
| `tesseract.js@6.0.1` and `tesseract.js-core@6.1.2` | Apache-2.0, `LICENSE-tesseract.md` and `LICENSE-core`. Bundled JS license comments include MIT and BSD-3-Clause. | Preserve both minified notice files. Review transitive runtime terms, WASM components and any missing full notices. |
| `@tesseract.js-data/eng@1.0.0` | Package declares MIT. `4.0.0_best_int/eng.traineddata.gz` is attributed to upstream tessdata_best with Apache-2.0 text in `LICENSE-tessdata`. | Verify the actual weight lineage and redistribution terms separately from packaging. Obtain any missing MIT notice. |
| UI fonts | v0.5 requested DM Sans and Manrope from Google. The updated app uses local fallbacks without hosting those fonts. | Check prior exported material separately. |

## Development tools

- Node.js 22+ and npm run scripts. Node includes MIT and other notices. No Node binary is bundled. CI uses GitHub checkout and setup-node v4 actions (MIT, moving major tags).
- Optional training uses scikit-learn 1.8.0 (BSD-3-Clause). Observed NumPy 2.3.5 and SciPy 1.17.0 (BSD-style plus bundled libraries), joblib 1.5.3 and threadpoolctl 3.6.0 (BSD-style). Review wheel-specific notices before shipping any environment.
- Python Playwright 1.62.0 (Apache-2.0), Chromium 156 (BSD-style and many component licenses), Pillow 13.0.0 (HPND-style), ReportLab 4.4.9 (BSD-style) and DejaVu fonts (Bitstream Vera terms and additions) are test or fixture tools. Browser and generator environments are not locked. Their licenses are separate from the project decision.

## Verification and release checklist

`npm run integrity:check` recomputes SHA-256 for 203 PDF.js and 12 Tesseract files. During Phase 1, `npm pack --ignore-scripts` for the four exact versions above and a member-by-member SHA-256 comparison matched 203, 5, 3 and 3 files respectively. The remaining file is the separately supplied Apache license text for tessdata. No vendor files were changed. This checks byte correspondence only.

Before distribution, record the owner decision, prepare consolidated notices and source offers where applicable, resolve the font, QuickJS and trained-data questions, lock toolchains, enumerate bundled transitives, check current advisories, and sign off the exact release inventory. Repeat on every vendor or model update.
