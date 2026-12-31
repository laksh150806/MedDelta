# Third-party notices and boundaries

## Phase 6 component changes

See the [current register and component notices](docs/phase6/RIGHTS.md). Preserve the OFL and Apache texts with the replaced assets. Historical notices are retained for earlier Git revisions.

## Phase 4 attribution history

The [Phase 4 rights register](docs/phase4/RIGHTS.md) records Liberation 1.07.4, exact QuickJS engine provenance, the wrapper revision and English language data checks. Preserve [QuickJS](docs/phase4/notices/QuickJS.txt), [Mozilla wrapper](docs/phase4/notices/MozillaQuickJS.txt) and [Naptha](docs/phase4/notices/Naptha.txt) terms with all original licenses. The previous register below is retained for historical context. Redistribution review remains open.

Retain all bundled licenses, copyright, attribution and warranty text intact. [Dependency register](docs/OWNERSHIP_AND_LICENSES.md) and [browser inventory](sbom.cdx.json) accompany this file. This summary is not a substitute for those terms.

| Location | Attribution and retained terms |
| --- | --- |
| dist/vendor/pdfjs | Mozilla PDF.js contributors, pdfjs-dist 6.4.299, Apache-2.0 in LICENSE. CMaps © Adobe Systems, redistribution terms in cmaps/LICENSE. ICC profile CC0 in iccs/LICENSE. |
| standard_fonts under PDF.js | PDFium authors, LICENSE_FOXIT. Unmodified Liberation Sans 2.1.5 © Google and Red Hat, SIL OFL 1.1 in LICENSE_LIBERATION. |
| wasm under PDF.js | PDFium JBIG2 and Mozilla wrappers, OpenJPEG contributors and Mozilla qcms. Keep all six LICENSE_* files. QuickJS binaries removed in Phase 6. |
| dist/vendor/tesseract | Tesseract.js 6.0.1 and core 6.1.2, Apache-2.0, LICENSE-tesseract.md and LICENSE-core. Preserve both bundled JS license files including MIT and BSD notices. English weights from upstream tessdata_best 4.1.0 converted to integers with combine_tessdata 5.5.0, Apache-2.0 in LICENSE-tessdata. |
| Research-only tools | Python, NumPy, scikit-learn, PyTorch, llama.cpp, llama-cpp-python, Playwright, browser and fixture tools retain upstream terms. No third-party model weights, executable runtimes or terminology databases are bundled by Phase 3. |

Do not redistribute unresolved assets on the basis of this inventory. Obtain full upstream notices, corresponding sources and written clearance as applicable before release.

[Model and tokenizer records](docs/phase3/MODELS.md) distinguish the first-party fictional transformer from the optional Qwen CPU experiment and excluded biomedical models. [Dataset provenance and trace limitations](docs/phase3/STUDY.md) apply to template sources, generated labels, model output excerpts, OCR fixtures and study artifacts. No separately transferable rights in earlier contributions, project names or future human annotations are asserted.

## Phase 5 · optional local research service

[Node.js v22.24.0 notices](https://github.com/nodejs/node/blob/v22.24.0/LICENSE) include upstream terms for embedded components. The measured runtime reports [SQLite](https://sqlite.org/copyright.html) 3.54.1. The optional Linux replay helper uses system [libseccomp](https://github.com/seccomp/libseccomp) under LGPL-2.1 terms. These are operator-supplied tools. No runtime binary is included. The optional CPU trial wheel declares multiple licenses, recorded from its metadata in the [inventory](research/phase5/inventory.json). Do not redistribute the trial environment. Existing vendor and research obligations remain in force. See the [updated component and advisory review](docs/phase5/SECURITY.md).
