# Threat model and data handling · v0.8 candidate

Use only fictional documents. Data owners retain the files. No patient uploads, telemetry, remote inference, hidden analytics, participant enrollment or correspondence through the software. Installed browser extensions, operating system and synced download folders are outside the application's trust boundary.

| Boundary | Controls | Residual risk |
|---|---|---|
| Local origin | Bind IPv4 loopback. Accept localhost and 127.0.0.1 authority only. Read-only GET/HEAD, same-origin connections and workers, denied framing, no device permissions or caching by the development server. No content logs. | A malicious local process, hostile browser extension or compromised same-origin bundle can subvert these controls. Do not expose this server to a network or proxy. |
| Source bytes | PDF and image validation, 10 MiB input cap, ten PDF pages, bounded text and rendered dimensions. XFA disabled, local fonts/decoders, OCR timeout and worker teardown. | A decompressor may allocate before dimensions are validated. A malicious file can still hang a renderer. Use a patched browser, separate profile and trusted fictional fixtures. Never follow embedded document links. |
| OCR and evidence | Reading order changes require explicit choice. Display original text, cell provenance and warnings. Never rewrite digit or unit corruption automatically. | Visually convincing substitutions, faint or merged text and incorrect cell associations can survive checks. Recheck the complete original, including omitted pages. |
| Generated content | No tools or generated advice. Model stream capped at 179,347 bytes before SHA-256 verification. Malformed or conflicting evidence withholds. Candidate and graph display uses text nodes. | A literal name or verb can have the wrong role. Shared model and rule errors remain possible. No clinical conclusion follows from agreement. |
| Graph input | Bounds, unique IDs, Map-based grouping and canonical reconstruction against trusted sources. No browser graph import. External decisions cannot populate the comparison. | A forged source cannot be authenticated by regenerating its derived claims. Reviewer codes are self-asserted. A check is a recorded judgment. |
| Persistence | Active files and notes stay in tab memory. No intentional browser storage. Edits invalidate decisions. Source blob references are released when unused. Private packet tooling requires paths outside the checkout. | Browser crash state, memory snapshots, file history and local metadata can survive. No secure wipe guarantee. Reviewer scripts assume trusted directories and OS access controls. |

## Export handling

Use a unique high-entropy passphrase. The existing MDX1 format derives a nonextractable AES-256-GCM key with PBKDF2-SHA256, 600,000 iterations and a new random 16-byte salt per export. A fresh 12-byte nonce and authenticated four-byte version protect each encrypted payload with a 128-bit authentication tag. Invalid size, header, password or authentication stops recovery. This is implementation testing only. There is no independent cryptographic certification, sender authentication or recovery service. The file reveals its size.

Password-protected copies include the active longitudinal review when opened. Decryption writes readable JSON and never executes or imports its contents. Legacy full and validation exports remain plaintext. Counts can identify a small case. Prefer no export. If needed, use encrypted local storage, no sync, separate passphrase delivery and a named custodian. Do not paste report contents into logs, issues or external services. Close the tab after inspection. Delete unnecessary downloads and account for backup retention.

## Incident response

Stop processing, isolate the device or artifact, notify the authorized project and institutional contact and preserve minimal non-sensitive reproduction details. Rotate affected secrets if applicable. Report privately using GitHub private vulnerability reporting when enabled. Otherwise request a private channel from the maintainer without describing the defect publicly. Supply the revision, platform, expected and actual behavior and a minimal fictional fixture. Do not send records, personal data, credentials or keys. Fixes require regression tests, integrity review and a fresh clone check. No response-time guarantee.
