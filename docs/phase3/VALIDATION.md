# Independent validation status and protocol 3.0

MedDelta compares dated records and proposes source spans for human review. The research question concerns errors and abstention in transcription. No treatment decisions or patient outcomes are involved.

Three individual professional enquiries went to two Chennai pharmacy practice contacts and a US faculty contact through the owner's account. They requested a brief planning exchange only. No attachments, predictions, personal records or annotation assignments were sent. Keep addresses and messages outside the repository. There are no confirmed reviewers, registered credentials checked for this study, participant outcomes, independent annotations, measured correction times or ethics approvals to report. Previous draft language in Phase 2 describes that milestone.

## Before study enrollment

Obtain a written institutional ethics committee determination for participation, timing and expert judgments, even if the sources are fictional. The [ICMR National Ethical Guidelines](https://ethics.ncdirindia.org/asset/pdf/ICMR_National_Ethical_Guidelines.pdf), section 4.8.3, reserve exemption decisions to the committee. Consult each site's local requirements, including international collaboration and data transfers. An informal enquiry does not establish exemption. Pause enrollment, research interviews, data collection and sharing until determination, site authorization and informed consent are recorded.

The coordinator verifies identity, affiliation and role via institutional channels and pharmacist registration with the relevant council where required. Screen conflicts, prior access to software and supervision relationships before assignment. Do not label faculty as registered on affiliation alone. Separate authors, dual reviewers, adjudicator, data custodian and developers.

## Proposed onboarding

Use the [author instructions and pharmacist handbook](../phase2/REVIEW_KIT.md) with the [field specification](../phase2/SCHEMA.md). The coordinator should distribute a stand-alone copy of the relevant sections only. Estimate 15 minutes for orientation, 30–45 minutes for 12 fictional practice lines and a separate 10-minute debrief. These are planning estimates. Confirm any subsequent workload separately. No compensation or authorship promise.

1. Practice on development text only. Preserve the original, zero-based UTF-16 offsets and exclusive ends. For two explicitly listed ingredients capture the contiguous literal ingredient phrase. Capture the whole stated taper tail. Do not infer missing dates, split combination doses, reconcile contradictions or infer that a negated event occurred. Code ambiguity with a reason. Never add advice.
2. Independent authors must work from a separate brief, supply original fictional wording and declare provenance and permitted reuse. Do not expose the practice examples to authors. Separate author groups, template families and near duplicates before freezing a new evaluation version. Store independent originals, reviewed labels and the custodian-only blinded split separately, outside Git. Preserve each original and hash before any analysis.
3. The coordinator runs `node scripts/reviewer.mjs prepare SOURCE.jsonl NEW_DIRECTORY` in protected storage. Check the blank forms contain only random code, text, null decision, empty mentions and reason. Send identical blank copies separately through an approved secure channel. Keep the mapping, contact details and consents separately encrypted. No email attachments with decisions. Do not reveal predictions or other ratings.
4. Lock both independent responses. Run `node scripts/reviewer.mjs agreement FORMS A B`. Report exact records, name-span F1, decision agreement and Cohen's kappa with undefined denominators explicit. A third reviewer independently labels disagreements before considering rationales. Preserve dissent and exclusions. Lock the final labels and preregister comparisons before opening any predictions.
5. Only in a separate approved correction study, randomize system order and use disjoint cases per reviewer to avoid recall. Record active seconds excluding breaks, additions, deletions, edits and abstentions per record. Compare paired case-level differences with reviewer and family clustering. Report missingness. Do not equate machine error counts to reviewer effort.

## Confidentiality

Use coded identifiers, least privilege, encrypted institutional storage and a named custodian. No patient data, external AI services, personal cloud sync or forwarding. Stop on accidental disclosure, isolate the material and notify the custodian per site incident policy. Record access and deletion. Agree exact retention, withdrawal cutoff and publication permissions in the ethics submission. Destroy linkage separately under approved policy. No public release of individual responses by default.

The [12-form exercise](practice-forms.jsonl) prepared from development families tests the packet mechanics only. Public exposure to developer materials compromises masking. Exclude exposed cases and keep this exercise out of evaluation.
