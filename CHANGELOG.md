# Changelog

## 0.5.1 · Phase 1 review candidate

- Preserved the original v0.5 commit, frozen cases, references, review kit, scoring module and both reports. Added hash verification for historical and vendor files.
- Split out amount, date, language, temporal and document-reader modules. Kept the browser entry points, model weights, lab protocol and existing review imports.
- Compare equivalent decimal masses exactly. Keep original amounts and units visible. Reject zero, nondecimal and unrepresentable amounts outside 9 integer and 6 fractional digits. Reject more reserved words as names and ambiguous comma punctuation.
- Suggest a continuation only for a tightly scoped negated stop with a complete same-name continuation. Keep OCR and expanded suggestions behind reviewer confirmation.
- Added versioned research reports, alternate dataset input, strict and unreviewed variants, ablations, tests and study procedures. Updated the lab to identify historical downloads and include engine version in comparison exports.
- Removed third-party font requests. Bound the development server to IPv4 loopback, restricted methods and added response protections. Browser tests use element waits compatible with the script policy.
- Updated CI, security guidance, ownership inventory and roadmap. No new project license or external service.

## 0.5.0 · 057cee5

Frozen fictional temporal challenge, developer references, full-history and latest-pair reports, validation lab and reviewer kit. See [original protocol](docs/VALIDATION_PROTOCOL.md).

## Earlier milestones

- `0e21aa8` added local printed OCR, correction provenance and mandatory extraction review.
- `c2da5ae` added PDF selection and page-linked evidence.
- `ea4b644` added the local action classifier and source-linked review.
- `0a76023` added the comparison prototype, tests and documentation following `729f917`.
