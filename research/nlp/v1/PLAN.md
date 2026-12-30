# Pre-implementation plan for the fictional challenge

Freeze the 40 development and 20 evaluation families before implementing the new pipeline. Both splits were constructed here and are visible to the developer. Use development labels only for learning. No pharmacist judgments. The six substitutions per pattern share names and wording, so report family counts and avoid significance or clinical claims.

Compare whole-line strict and existing linear-model suggestions with clause rules and a lightweight cue learner. Remove splitting and negation separately. Run all methods on all rows. One exact record requires every mention, field, raw offset and action to match, including expected empty outputs. Also count correct nonempty records, abstentions, errors among covered, unsupported fields, name span micro P/R/F1, field attachment, negation, time and evidence alignment. Include confusion counts and adverse examples. Measure CPU timing and memory separately from deterministic reports.

Gold contains one field map per named event in source order. Each field has a half-open UTF-16 range and value. Only action values are canonical labels. Other values are exact source strings. Absent keys are missing. A bare quantity is role-ambiguous. Preserve uncertainty and negation cues and attach a complete taper tail verbatim. Empty gold means withhold the entire line. Unknown, misleading or incomplete identity can justify abstention. A partial instruction with a clear event may retain missing fields. No treatment choices.

Do not tune after inspecting evaluation scores. A new challenge, independent author or adjudication requires a new version.
