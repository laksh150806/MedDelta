# Literature, paper outline and accountability

## Focused literature review

This is a targeted reading of published study descriptions, abstracts and model documentation. It is neither systematic nor sufficient to establish novelty. The following sources inform separate design decisions.

- **Medication reconciliation.** [Kwan et al., Annals of Internal Medicine, 2013](https://doi.org/10.7326/0003-4819-158-5-201303051-00006) review reconciliation during transitions of care. Their distinction between medication discrepancies and patient safety outcomes matters here. A transcription benchmark cannot establish prevention of harm.
- **Medication extraction.** [Henry et al., JAMIA, 2020](https://doi.org/10.1093/jamia/ocz166) report the 2018 n2c2 shared task on medications and adverse drug events in electronic records. Concept boundaries and relations are distinct tasks. Here, matching a medication name can coincide with assigning the wrong quantity or polarity. Our fictional data, endpoints and spans preclude direct numerical comparison.
- **Assertion and time.** [Harkema et al., ConText, 2009](https://doi.org/10.1016/j.jbi.2009.05.002) study negation, experiencer and temporal status. Cue scope therefore merits its own evaluation, including contrasts across clauses. [Sun et al., i2b2 temporal relations, 2013](https://doi.org/10.1136/amiajnl-2013-001628) distinguish events, times and their relations. Capturing “after discharge” here does not establish when discharge occurred. Experiencer and cross-document temporal links remain gaps.
- **Biomedical transfer.** [Lee et al., BioBERT, 2020](https://doi.org/10.1093/bioinformatics/btz682) evaluate biomedical pretraining on downstream tasks. [Gu et al., 2021](https://doi.org/10.1145/3458754) study domain-specific pretraining from scratch. Their work motivates testing domain vocabulary and task heads separately. Our small supervised transformer has seen only fictional instructions. No claim about domain pretraining follows.
- **Selective prediction.** [Geifman and El-Yaniv, SelectiveNet, ICML 2019](https://proceedings.mlr.press/v97/geifman19a.html) optimize prediction with a reject option. A fixed agreement gate is a much simpler selection policy. Compare errors among accepted records and across all records with coverage. Future work should compare methods at matched coverage using thresholds fixed on development data alone.

## Working paper outline

**When literal evidence is insufficient for medication instruction extraction**

1. Define documentary support, whole-record abstention and the unproven hypothesis. Review event relations and selective prediction.
2. Describe developer exposure, family construction, pre-training freeze, annotation uncertainty and future independent protocol. Publish permissible digests and exclusions.
3. Specify legacy baselines, rule extensions, BIO decoding, constrained generation, strict evidence agreement and human decision boundary.
4. Predefine positive exact agreement, unsupported coverage tradeoff and family-paired intervals. Report negative results, semantic errors despite alignment, OCR propagation and CPU resources in separate tables.
5. Discuss templating, shared vocabulary, unequal supervision, class imbalance, no clinical population, small generation subset, privacy and uncertainty about external validity.
6. Supply reproducibility, ethics, competing interest, funding, AI use and contribution declarations. A manuscript requires investigator verification and an appropriate scope. Never present exploratory examples as independent validation.

## Contribution record

| Role | Supported contribution | Unverified or outstanding |
|---|---|---|
| Repository owner | Set objectives, clinical and privacy limits, milestone priorities and explicit approvals | Original authorship of individual files, ownership, institutional permissions, personal implementation, analysis and manuscript work require separate documentation |
| AI engineering assistant | Reviewed code, authored changes, generated fictional templates and labels, executed experiments, drafted documentation and sent authorized planning enquiries | No human authorship or pharmacist credentials. Outputs require human review |
| Historical contributors | Git records identified in [rights register](CLEARANCE.md) | Identity, attribution, contribution taxonomy and assignment remain to be verified |
| Independent authors, pharmacists, adjudicators | No completed participation established | Obtain consent and actual roles before crediting any contribution |

The owner should keep a dated engineering log, explain the error analysis in their own words and follow institutional rules on AI-assisted submissions. Do not infer authorship from commits made under a configured identity. No clinical efficacy, novelty or peer review has been established.
