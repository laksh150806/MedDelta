# Responsible release review · 0.10 engineering candidate

MedDelta is a local research prototype. All inputs must be fictional. Never use its output to choose, change or assess treatment. No clinical study or independent assessment has established fitness for use. Nothing here authorizes distribution.

| Area | State | Evidence and condition for progression |
|---|---|---|
| Engineering | Candidate, local only | [Checks](ACCEPTANCE.md), pinned assets and numerical replay. Require another clean checkout at any future release commit, migration and recovery checks on supported hosts, and owner review before integration. |
| Security | Internal tests passed, external review pending | [Reviewer package](SECURITY.md). Resolve open advisory and build questions. Review role trust, rollback, key management and offline custody with qualified reviewers. |
| Licensing | Blocked | [Rights register](RIGHTS.md), [attributions](../../THIRD_PARTY_NOTICES.md), [SBOM](../../sbom.cdx.json). Verify student IP, generated materials, decoder revisions and compiled native dependencies. No project license yet. |
| Academic | Prepared | [Manuscript](MANUSCRIPT.md). Obtain qualified supervision, methodology review, a written determination and appropriate contribution and disclosure decisions. |
| Independent validation | Pending | [Protocol](PROTOCOL.md). No enrolled participants or locked independent records. Requires institutional process, consent, separate custody, registration and qualified blinded judgments. |
| Distribution | Blocked | No binaries, packages, public SDK, hosted release or distribution bundle. Require rights review, explicit authorization, reproducible signed artifacts, supported-platform statement, privacy review, reporting channel and honest limits on all claims. |

## Reproduce locally

Use a private Linux account with Node 22.24.0 (experimental built-in SQLite), Python 3.12, Playwright for Python 1.62, system Chromium 156 and DejaVu Sans. Check versions against the test environment. No npm runtime packages. Work from a clean trusted checkout with ports 3000 and 3217 free.

```sh
git clone --branch v0.10.0-rc.1 https://github.com/laksh150806/MedDelta.git
cd MedDelta
git rev-parse HEAD
npm run verify
npm run browser:check
git status --porcelain
```

Verify the printed commit against the tag's peeled SHA. The final status should be empty. Compare metrics and digests, not elapsed times. CI and local checks replay pinned observations and recalculate statistics. For fresh image recognition, separately run `npm start` and then, from a second shell in the checkout, run the following with a new private directory. Require system Tesseract 5.5.0, Leptonica 1.84.1 and the pinned English fast file in [capture.py](../../research/phase6/capture.py). Rendering, glyphs, Chromium version, architecture and OCR builds can affect equality. Keep mismatches for investigation.

```sh
out=$(mktemp -d)
python3 research/phase6/capture.py "$out"
node research/phase6/check.mjs "$out"
```

Use `http://127.0.0.1:3000` for in-memory inspection. Alternatively `npm run platform` exposes the optional [lab and token procedure](../phase5/API.md) on `http://127.0.0.1:3217/lab/index.html`. Never expose or forward either port. Keep the installation folder out of Git and cloud sync. Protect the host key and installation-specific backup. Validate recovery separately before a migration. Plaintext downloads remain sensitive. [Privacy, storage, withdrawal and recovery limits](SECURITY.md).

## API and version policy

The private package version identifies the target milestone. The Git suffix marks a candidate. Pre-1.0 minor versions may introduce documented incompatible changes. Patch versions should preserve behavior and wire formats. Preserve historical results under new experiment IDs. Changes to incompatible public schemas require a new schema identifier and migration or explicit rejection. No independent SDK support commitment.

Keep [v1](../phase5/API.md) request headers, validation and error codes. Add two POST operations through the same adapter.

| Operation | Scope and JSON body | Response and limits |
|---|---|---|
| `context` | Developer, `{"id":"<current link ID>"}` | `{link, barriers, earlier}`. The optional prefix analysis returns source-backed earlier proposal, through-document ID, dependency IDs, current reasons and submission-order assumption. Null when unavailable. Never confirmation. |
| `withdraw` | Current simulated non-developer role, `{"revision":3}` using current revision | `{revision,result:{withdrawn:true}}`. Retires the role and removes dependent judgments. Author withdrawal removes the bank. Externally held copies need separate deletion. |

Database schema 3 authenticates metadata and expires role grants. Upgrading revokes prior simulation grants. The developer and operator credentials are long-lived. Idle browser logout does not invalidate those credentials. Keep the separate [custody library](../../research/phase6/custody.mjs) off the developer host in any future approved study. Its test keys and simulations prove no institutional independence.

## Dataset and model cards

- **Reliability study 1.** AI-assisted fictional English page designs, four development and 16 evaluation pages, 93 evaluation rows. [Plan](../../research/phase6/PLAN.md), [layouts](../../research/phase6/layouts.json), [pins](../../research/phase6/pins.json), [analysis](MANUSCRIPT.md). Separate by layout, shared vocabulary. No handwriting, photographs of real records or independent samples. Preserve damaged originals, pre-damage labels and failure cases.
- **Chains-1 reuse.** [Manifest](../../research/phase5/manifest.json). 128 development and 384 challenge histories. Inspected previously. Calibration uses development only. No independent holdout or individual probabilities. See [earlier cards](../phase5/PAPER.md).
- **OCR.** Tesseract.js with English integer weights and optional geometry-1 regrouping. Native fast is a controlled comparator only. Confidence scores are engine outputs. Decimal errors, dropped or displaced fields and incorrect associations require inspection. No silent correction. Keep legacy default given lost coverage.
- **Longitudinal rules and md-token-1.** Deterministic evidence constraints remain primary. [Original model card](../phase3/MODELS.md), [CPU comparison](../../research/phase6/comparison.json) and [isolated training procedure](SECURITY.md). Different parameter bytes, same measured task behavior in one replay. No external clinical model, tuning on independent labels or guarantee of transfer. Rights and model attribution remain separate from project licensing.

## Future publication options

These are venue checks for supervisor discussion only. Recheck calls, eligibility, costs, anonymity and policies at submission time. No submission, fees or author commitments.

- [ACL Rolling Review](https://aclrollingreview.org/cfp) fits selective clinical NLP. Current long and short content limits are eight and four pages. Include required limitations, appropriate ethics discussion, references and a review-safe reproducibility package. Address dataset independence before proposing generalization.
- [AMIA Annual Symposium](https://amia.org/education-events/amia-2026-annual-symposium/call-participation) fits informatics and error analysis. The 2026 call is a historical example. Papers used a prescribed format and five to ten pages including tables, figures, acknowledgments and references. Avoid simultaneous consideration elsewhere. Check the next call.
- [JOSS](https://joss.readthedocs.io/en/latest/submitting.html) could suit reusable research software only after an OSI-approved license, sustained public development evidence over at least six months, research use, versioned releases, public issue and contribution history and AI disclosure. Current readiness insufficient.

See [contribution rules](../../CONTRIBUTING.md) and [citation metadata](../../CITATION.cff).
