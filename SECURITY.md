# Privacy, security and clinical safety

## v0.10 candidate

Use the [current assessment and private reporting instructions](docs/phase6/SECURITY.md), [simulation-only protocol](docs/phase6/PROTOCOL.md) and [distribution restrictions](docs/phase6/RIGHTS.md). Protect the installation and pre-migration backup. Role expiry does not protect operator or developer keys. Do not expose the service, use real records, run untrusted models or send sensitive details in public issues. Earlier version notes are historical where superseded.

## v0.9 optional local service

Use fictional material only. [Threat model, privacy, data handling, advisory ranges and reproduction](docs/phase5/SECURITY.md). The optional lab persists data in a private local directory. No internet exposure or shared accounts. Protect tokens, host keys, exports and backups. Simulated roles cannot establish independent review. The default browser-only app continues to use the controls below. Do not run the historical training or image generators directly.

## v0.8 security guidance

Use only fictional documents. See the [threat model, data handling and private reporting procedure](docs/phase4/PRIVACY.md) and [dependency and advisory review](docs/phase4/RIGHTS.md). New graph decisions are excluded from legacy plaintext downloads. Use password protection for the active longitudinal review. A decrypted copy remains sensitive. Historical PyTorch and Pillow environments have reported advisories. Isolate them and do not load unknown checkpoints or use them for document ingestion.

## v0.7 controls and residual risk

**Password-protected copy** encrypts full medication JSON locally with Web Crypto. MDX1 stores a four-byte version, random 16-byte salt, random 12-byte nonce and AES-256-GCM ciphertext including a 128-bit tag. The version is authenticated. PBKDF2-SHA256 uses 600,000 iterations. Use a unique high-entropy passphrase and keep it separately. Files are capped at 32 MiB. Decryption saves plaintext locally without importing the report. Default full review, validation lab and reviewer forms remain plaintext. Keep sensitive downloads off shared and synced folders. Password protection cannot secure an active tab, malicious extensions, weak passphrases or a compromised device. No secure erasure guarantee.

Worker checks, source constraints and isolated human decisions limit unintended execution and timeline effects. A grammatically valid string can still misidentify medication. Do not enable the research generator for user documents. Local model bytes and experimental artifacts are digest checked. A digest cannot authenticate a compromised repository or native dependency. Use a trusted revision, separate least-privileged offline environment and reviewed binaries. Worker termination is a resource bound, not an OS sandbox. Parser vulnerabilities, oversized decoded inputs, document prompt injection, misleading columns and numeric OCR errors remain risks.

The npm bulk advisory check returned no entries for the four exact [inventory](sbom.cdx.json) packages at review. This excludes embedded transitives, WebAssembly internals, fonts and optional native research packages. Recheck before deployment. The CI workflow runs integrity, syntax, tests and deterministic report replay on main and its pull requests. Browser suites, OCR measurements, training and generation require separate runs. No automatic deployment.

## v0.6 safeguards and remaining hazards

Full medication and lab exports are unencrypted. The UI warns before download. Full medication exports now include annotation decisions and source offsets in addition to prior review data. Use **Export counts only** to omit text, dates, hashes, names, evidence and reviewer attribution. Counts for a small case can still be sensitive. Inspect the downloaded file and do not treat it as anonymized.

The workspace rejects likely document directives and vague identities before comparison or span review. This is a limited heuristic. A maliciously worded line can still resemble a valid instruction. New review content uses text nodes, bounded line lengths, checked source spans and a separate decision gate. Unrecognized clauses cause abstention. Proposed span maps must reproduce a local draft. A matching span does not ensure clinical meaning. There is no model tool access, credential use for inference or autonomous action.

Offline reviewer tools process plaintext. Use trusted, access-controlled paths outside the project and never point them at web roots or shared folders. Do not use names in filenames, codes or categories. Keep mapping keys and responses separate, verify original forms and protect metadata. The stress study and additional browser tests are documented in [results](docs/phase2/RESULTS.md). See the [updated dependency review](docs/OWNERSHIP_AND_LICENSES.md).

MedDelta is a local research prototype. Use fictional material or appropriately authorized de-identified records only. Never enter identifying patient data. A reviewer must check original records and resolve uncertainty outside the tool. There is no prescribing, diagnosis, interaction check or verified current medication list.

## Handling boundary

| Data | Lifetime and exposure | Required care |
| --- | --- | --- |
| Typed lines, PDF/image bytes, OCR, fields, notes | In browser memory. Temporary object URLs support preview. OCR caching is disabled. Reload discards application state. A separately opened file tab, browser restoration, extensions, sync, screenshots or OS swap can retain data. | Use a trusted device and fresh browser profile. Disable sync and unnecessary extensions. Close original-file tabs and clear downloads. Reload is no guarantee of secure erasure. |
| Medication JSON | Plaintext records, filenames, stable hashes, selected source text, OCR originals/corrections, coordinates, prior reviews, names, times and notes. Original file bytes excluded. | Inspect metadata and free text. A digest can link exports. Restrict access, encrypt storage and agree deletion dates before collection. Never attach to a public issue. |
| Lab JSON and CSV | Reviewer identity, judgments, revisions, exposure and citations. A comparison export can include evidence text. Lab imports are size limited to 1 MiB and validated against dataset and schema. | Use reviewer codes. Treat clocks, self-reported roles and files as untrusted. Archive original signed-off copies separately. Open manually filled CSV as text to avoid spreadsheet formula evaluation. |
| Research inputs and reports | Node reads local files. Reports can include verbatim evidence and model outputs. `artifacts/` also receives browser screenshots. | Keep restricted files outside the checkout and web root. Git ignores are fallible. Check staged paths and erase temporary copies on schedule. |
| Network | The local app fetches scripts, bundled fonts for PDF rendering, workers, sample documents and lab data from its own origin. No upload endpoint, analytics or model API. Hosts can log normal requests and IPs. | Prefer the local server. Do not put content in URLs. No claim about a separately hosted build. |

## Controls and residual risks

- The development server binds IPv4 loopback, accepts GET/HEAD, resolves real paths inside `dist`, blocks framing and form submissions, suppresses referrers and MIME sniffing and restricts script execution to local assets plus WebAssembly. Inline styles remain for templates. Local processes can still read static files. There is no authentication, production TLS or access-control service. Other hosts need equivalent protections. The former Google Fonts import was removed.
- Render source content through text nodes or escaped templates. Keep imported reviews limited to known fields. The lab trusts bundled case IDs and a same-origin manifest. A compromised origin can replace code and hashes together. CI verifies pinned historical and vendor bytes. Hash checks alone establish neither authenticity nor safe behavior.
- PDF and image files are untrusted. The app limits each file to 10 MiB, PDFs to 10 pages, images to 24 MP and 12,000 pixels per side, OCR to 500 lines and 120 seconds per page, and selected text to 15,000 characters. PDF rendering and OCR have cancellation paths. Some decoding occurs before size checks on decoded content. Resource exhaustion, browser and WASM decoder defects remain possible. Use current browsers and trusted fixtures. Do not expose an upload service.
- Review files can be edited and histories reset. No signatures, verified credentials or tamper-proof audit log exist. A large session can exceed the reopen limit. Verify reopening saved copies before deleting working material.
- The review covered application code, dependencies, manifests, Git paths, data flow and automated fictional workflows. No formal security certification, penetration testing, exhaustive secret search, CVE clearance or regulatory determination was performed.

## Failure modes to check before relying on any finding

| Hazard | Current mitigation | Residual risk and response |
| --- | --- | --- |
| Lost decimals, OCR swaps or missing lines | Visual selection, raw OCR and required field review, provisional warnings | Check name, number, unit, route, schedule, action and completeness on each page. Transcribe again when uncertain. |
| Negated stop, taper, conditional or future instruction | Limited grammar, paired-negation draft only, ambiguous content flagged | Unknown language may be mistaken for a name. Keep unresolved and cite the whole passage. |
| Equivalent mass mistaken for disagreement or vice versa | Exact decimal shifts for mass only | Strength, dose, salt, form and concentration remain ambiguous. Never infer equivalence between volume, mass and units. |
| Omission, alias or date interpreted as treatment change | Conflict persistence, missing-selection labels, date checks | Exact-name matching and document chronology can mislead. Check for missing records, aliases, supersession and effective dates manually. |
| Overconfident reviewer or high model score | Confirmation, warning display, traceable sources and review history | Confirmation can be wrong. The research-only expansion bypasses review for scoring and must stay outside the application. |

## Reporting

Use GitHub private vulnerability reporting if enabled, or contact the owner privately through an agreed channel. Include the version, browser, impact and a minimal fictional reproduction. Exclude real documents, tokens, reviewer identities and sensitive logs. If disclosure is suspected, stop processing, restrict affected copies, notify the responsible owner and follow the institution's incident procedure. Reproduce with a fictional fixture and add regression tests before resuming.
