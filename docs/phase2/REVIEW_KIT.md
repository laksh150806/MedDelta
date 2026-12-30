# Independent authoring and blinded review kit

Draft for owner and ethics review. No participant has been recruited. The two emails below are unsent. Do not share this repository or its results with blinded authors or reviewers during collection.

## Coordinator checklist

1. Define the purpose, data owner, access list, participation terms, retention and destruction dates, funding, qualifications, disclosure of conflicts and any required institutional approval. Obtain explicit permission before recruitment. Use fictional records by default. Authorized de-identified material still requires a disclosure review.
2. Give independent authors only the task, author instructions and [schema](SCHEMA.md). Keep prediction code, reported failures, v1 patterns and developer labels inaccessible. Record prior exposure and separate author, reviewer, adjudicator and model developer roles.
3. Use a separate pilot to calibrate the handbook. Freeze its version and a sampling plan before evaluation. Set the sample size by expected disagreement, family clustering and desired precision. Balance broad phenomena without deriving prompts from system errors. Record exclusions and provenance.
4. Generate one packet locally, preserve its digest and give each of two qualified reviewers an individual copy of the same blank forms. Supply an approved editor or manual worksheet. Keep the mapping, originals and contact details separate. Restrict the directory and encrypt its storage. Distribute no prediction, family, split, reference or author information. Randomized codes do not mask clues within the text.
5. Reviewers return locked files separately. Confirm no prior prediction exposure, check citations, preserve hashes, record start/end times and protocol deviations. Verify qualification outside the software. Exclude unmasked cases from primary masked analysis and report counts. Never replace a reviewer’s original file.
6. Freeze paired judgments and agreement before adjudication. A third qualified reviewer first annotates disputed sources without prior labels, then considers both rationales. Record the final spans, decision, source citations, reason, adjudicator code, UTC time and dissent. If still disputed, retain as unresolved disagreement outside the primary denominator. Report exclusions separately from legitimate withhold labels.
7. Lock the adjudicated version, scoring code, training digest and primary endpoints before opening predictions. Have the custodian run evaluation locally. Treat all post-exposure analysis as exploratory. Record data rights separately for any publication. A clinical claim requires a different study.

## Independent author instructions

Create realistic **fictional** medication-document lines in your own wording. Do not copy patient records, textbooks or project examples. Include ordinary entries, multiple mentions, omissions, conflicting actions, conditional and ambiguous wording, relative timing and text-layer errors when appropriate. A sentence need not be answerable. Avoid patient identifiers, real facility metadata and personal contacts. Do not provide treatment advice.

Submit JSONL with a unique opaque `id`, verbatim `text`, non-identifying `family` and `category`. Maintain a private record of construction, locale, author group, source permission and intended ambiguity. Keep related rewrites, shared document sources and author groups together. Independently review near-duplicates before assigning splits. Only the custodian can access the evaluation labels.

## Pharmacist handbook and onboarding

You are identifying what the document says. Do not judge treatment suitability. Read the complete line before selecting text. Work independently. Keep the source unchanged and mark all unsupported passages. If a term could be a name or a qualifier, explain that ambiguity. Do not silently distribute one dosage between multiple named medicines. Do not use online lookups or upload any source.

- Choose `extract` when one or more unambiguous medicine mentions and their stated fields can be linked safely. Use one mention for each separate instruction, including repeated or conflicting mentions. Never infer treatment status from order.
- Choose `withhold` when identity or action scope is indecipherable, an amount is corrupted, a directive is document noise, or extracting only a fragment would conceal another ambiguous clause. Leave mentions empty. State why. An unfinished assignment has a null decision and is excluded until completed.
- Use zero-based, end-exclusive UTF-16 positions. Preserve original casing and punctuation within field spans. Annotate names first, then verbs, quantities, route, schedule, course, time and modifiers. Use [field definitions](SCHEMA.md). Record negation separately from the action word. Leave unspecified fields absent. Only assign active ingredients or identity codes written in the source.
- Cite uncertainty, missing evidence and interpretation in `reason`. State the boundaries of any condition or taper. Never invent a clinical date for a relative phrase. Request adjudication when the schema cannot represent a distinction.
- Practice on the schema’s fictional example and a new coordinator-supplied pilot. Confirm you can preserve Unicode text, cite offsets, distinguish a withheld record from a missing review and save a readable copy. Ask the coordinator to clarify definitions before the study. Record any prior access to predictions immediately.

A manual worksheet can contain code, decision, mention number, field, exact phrase, start, end, action label and rationale. The coordinator may transcribe it to JSONL with a second-person check. Keep reviewer codes in separate custody metadata.

## Local tools and agreement

```sh
node scripts/reviewer.mjs prepare ../controlled/source.jsonl ../controlled/new-packet
node scripts/reviewer.mjs agreement ../controlled/new-packet/forms.jsonl ../controlled/A.jsonl ../controlled/B.jsonl
```

The preparation command writes blank `forms.jsonl` with random codes and shuffled order plus a coordinator-only `private-key.jsonl`. Send only copies of the forms through an approved channel. The key is an ID mapping, not encryption. Fill `decision`, `mentions` and `reason`. The mentions array uses the same format as gold in the schema. The browser validation lab is for the original temporal protocol and cannot import these forms.

The agreement command joins by code, rejects edited source text, invalid spans, incomplete assignments and duplicates, and reports binary extract/withhold agreement, exact full mention agreement, symmetric name-span F1 and disputed codes. Unweighted Cohen’s kappa is observed minus expected agreement divided by one minus expected agreement, using reviewer marginals. Undefined denominators return null. Compute intervals by sampling whole families under a predefined analysis plan. Report prevalence and missingness. Agreement does not certify correctness.

For adjudicated data, use a new versioned directory with `evaluation.jsonl` in the compact reference format and `manifest.json` containing schema, new id, authorship, referenceStatus and sha256 of the exact JSONL bytes. Use opaque ASCII alphanumeric, hyphen or underscore IDs, categories and family codes up to 64 characters. Never include participant identities. Run `node scripts/nlp-external.mjs ../controlled/sealed-v2` and repeat with `--check`. The runner rejects v1 text and family collisions and checks method hashes. It cannot detect all leakage. Reports under ignored `artifacts/` contain codes and errors. Treat them as sensitive even though verbatim sources are omitted.

## Unsent invitations

### Pharmacist reviewer

Subject — Invitation to review fictional medication-document annotations

Dear [Name],

I am preparing a research study on how software interprets medication records. Would you be interested in independently marking medication names, instructions, uncertainty and supporting words in fictional examples? You would not be asked to advise patients or endorse the software. Participation is voluntary. Before you decide, I can provide the approved information sheet, expected time, confidentiality arrangements, compensation terms if applicable, and withdrawal procedure.

Please let me know about any conflicts or prior exposure to the project. Do not send patient records.

[Coordinator and approved contact]

### Independent author

Subject — Invitation to write fictional medication-record examples

Dear [Name],

Would you be interested in writing original fictional examples for an independently authored medication-document study? We are seeking varied wording and realistic ambiguity. To protect the study design, authors would work without reviewing software predictions or prior test cases. We would agree on scope, time, attribution, reuse rights and data handling before any work begins.

Please do not include real patient information. Participation is voluntary.

[Coordinator and approved contact]
