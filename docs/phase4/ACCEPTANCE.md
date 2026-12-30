# Phase 4 engineering acceptance

## Integration gate

Verified origin laksh150806/MedDelta and the ordered history v0.5.0 → ee4a35b → a10ab3e → 0cbeab7d9eff9228963111f699befe712223d7ef. The v0.7.0-rc.1 tag peeled to the requested Phase 3 tip. Reviewed worker isolation, model loading, source mapping, numeric warnings, encrypted round trip and authentication, graph boundaries, scorer logic, dataset generation, hashes and documentation. Reconciled full and pilot denominators against the raw labels and reported errors. The pilot consists of 48 cases, 25 positive, 30 names and 95 reference fields. The full v2 challenge has 384, 200, 240 and 760 respectively. Verified the Qwen GGUF and browser artifact hashes. No blocking engineering regression identified. This was AI-assisted code review, with no claim of independent clinical or security certification.

A fresh clone passed 112 automated tests and all six Chromium suites. Training reproduced the same 179,347-byte artifact from 368 development examples. After local fast-forward the main suite passed again. Remote main and annotated engineering tag v0.7.0 were verified at 0cbeab7. No merge commit, history rewrite or distributable release. Phase 4 branches from this exact revision.

## Current evidence

- [Architecture and model decisions](ENGINE.md), [preliminary manuscript](PAPER.md), [observations and statistics](../../research/phase4/results.json).
- [Rights and supply chain](RIGHTS.md), [threat model](PRIVACY.md), [independent protocol](PROTOCOL.md).
- `npm run verify` runs the historical and Phase 4 checks with Node 22 and Python 3.12. No package download or model runtime is required. `npm run browser:check` starts a temporary local server on port 3000 with Python Playwright and Chromium. Keep that port free. The browser tests and optional experiments are distinct from CI.
- Reproduce from a clean checkout of `phase-4-temporal-evidence`. Compare `git rev-parse HEAD` to the remote branch and candidate tag. Keep timing output outside Git. Use `git diff v0.7.0 -- research/nlp research/reports research/phase3 dist/vendor` to verify immutable prior inputs. Preserve test and model failures in future versions.

## Limits and next decision

The owner approved Phase 3 integration, internal and external supervision exploration, local model research and continued pharmacist outreach. New academic messages and any Phase 4 merge require separate owner approval. Licensing is conditional. No paid services, patient collection, research participation, independent validation, institutional supervision, compensation or treatment recommendations. No release distribution while rights remain unresolved.

A future Phase 5 could test longer histories and new source families at matched coverage, obtain formal supervision, complete rights clearance and pursue properly authorized independent validation. The current branch contains no Phase 5 implementation.
