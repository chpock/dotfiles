# Subagent contribution reporting

## Purpose and ownership

The report helps the operator answer two questions:

- **Which option should we choose?** The operator needs to see the alternatives, the evidence and the arguments on each side, including those the primary agent rejected. The operator may know something the agents missed or attach different weight to a trade-off.
- **What did each consultation contribute?** The operator needs to distinguish a new idea or argument, an independent check and a repetition of supplied information. Across consultations, these distinctions help the operator decide whether to change how subagents are used or which models they use.

The operative instructions live in [`agent/APPEND_SYSTEM.md`, Subagent contribution reporting](../../agent/APPEND_SYSTEM.md#subagent-contribution-reporting). This guide explains their purpose and operation; it is not another rule source or a required read before every consultation. The [instruction-layer guide](instruction-layers.md#content-ownership) explains primary/shared ownership.

The reporting duty belongs to the primary agent requesting analysis, design, research, or review from any subagent. Its scope is defined by the requested work, not by a particular role such as `second-opinion` or `consultant`. A child can describe its own output, but it cannot reliably reconstruct the parent's earlier options, determine everything the parent already knew, or attribute a synthesis assembled from several responses.

## The problem the report addresses

A final recommendation can hide how the choice narrowed. If the primary agent adopts one advisor's proposal and omits the earlier alternatives, the operator cannot reconsider them or tell who supplied the decisive argument. A list of advisors' conclusions has the opposite problem: it leaves the operator to reconstruct the comparison and the primary agent's judgment.

[Assessing advice](delegation.md#assessing-subagent-advice) determines what the parent can rely on. Reporting explains what each subagent contributed and how the parent used it. A parent could correctly attribute a recommendation and still act on a false premise. It could also verify a new fact but omit the alternative that fact ruled out. The operator needs both the assessment and the comparison.

[Review handling](../../agent/AGENTS.md#review-handling) already requires checking findings and reporting the outcome and rationale for each. A proposed alternative need not be a finding: two designs can both meet the requirements. The operator still needs to know why the primary agent prefers one. Conversely, explaining a preference does not discharge the duty to verify an actual finding.

Novelty, correctness, usefulness, and completeness are different properties. A reviewer can confirm the original conclusion by checking an assumption the parent had not verified. Repeating the assumption leaves it unverified. An unsupported new claim still needs assessment. A partial response may contain a useful discovery while leaving the assigned question unresolved. A failed run alone does not establish a defect in the agent's instructions.

## How the instructions work

### Before consultation: preserve the starting position

The baseline is a concise decision summary recorded before requesting advice: the current position, considered alternatives, key known evidence, and rationale. It is kept in the conversation or an existing task record, not reconstructed later from the final recommendation.

A tentative position remains tentative. Exploratory work can start without a preferred solution; the report states that absence instead of inventing a recommendation or a ranking of alternatives. The baseline is an account of the actual starting point, not a requirement to complete the investigation before seeking help.

The record concerns proposals, evidence, and short reasons, rather than a transcript of internal reasoning. Earlier alternatives remain traceable through later revisions and successive consultations. Their status can change without erasing their existence.

### After assessment: explain contributions and the outcome

The primary agent presents three parts in this order:

| Part | Information it preserves |
| --- | --- |
| **Before** | The primary agent's initial position, reasons, key evidence and considered alternatives, including those later dropped. If there was no position yet, say so. |
| **Contributions** | Each named subagent's new options, evidence, arguments or objections, what it independently checked and what it merely repeated. Rejected contributions and disagreements remain visible. |
| **Synthesis** | How all distinct options compare, what the primary agent recommends or rejects and why, which contributions informed its conclusions and what changed or stayed the same. |

The subagent's name identifies the source. The parent compares the actual reply with what it already knew and what it supplied to that subagent. That comparison does not require a recap of the assignment, role or model in the report.

For example, if the parent supplies two options and an advisor prefers the second, the advisor did not originate that option. A new reason for preferring it belongs to the advisor. If the advisor's conclusion conflicts with its own supporting argument, reporting just the conclusion would hide information the operator needs to assess the advice.

Matching contributions can be grouped, with all contributors named. Different assessments remain visible rather than being flattened into apparent agreement. If multiple advisors supply the same new finding, grouping avoids repetition without assigning exclusive credit to whichever response arrived first.

The parent may construct a further option from several inputs. The report identifies that synthesis as the parent's and names the contributions it uses, rather than assigning the whole result to one advisor. Gaps in the starting record, attribution or assessment remain explicit.

For example, a report on a hypothetical import could read:

1. **Before:** I preferred one request per record so I could tell which records failed. Sending all records together would reduce the request count, but I did not know the service's limits or how it reported failures.
2. **Contributions:** `researcher` found a documented limit of 100 records per request and a separate result for each record. `reviewer` independently confirmed the limit in the server code. `second-opinion` repeated my concern about failures without checking it or adding information.
3. **Synthesis:** I now recommend batches of up to 100 records. A single request cannot cover a larger import. Batching adds grouping logic but reduces the request count compared with individual requests, and the per-record results still identify failures.

### No new information and incomplete work

Every consulted subagent is accounted for, including one that adds no new information. Confirmation of known information can be reported as such without being called either a new discovery or a useless result.

Incomplete or failed work is reported separately from an assessed no-new-information result. When a partial response contains a usable finding, both the contribution and the remaining limitation are visible. Failure to obtain an assessment is not evidence that the assessment found nothing.

The following are illustrative reporting cases, not measurements or reports from executed consultations:

| Case | What the report communicates |
| --- | --- |
| An advisor proposes a new option that violates a verified requirement | The option, its source, and why it was rejected; the proposal remains visible. |
| An advisor supplies new evidence supporting the original recommendation | The new evidence and its source, while stating that the recommendation is unchanged. |
| An advisor independently checks a supplied claim and confirms it | Name the advisor, what it checked and what it confirmed. Credit any new evidence even if the conclusion is unchanged. |
| An advisor repeats the supplied reasoning without checking it or adding new information | Name the advisor and identify the repetition. Agreement alone does not establish an independent check. |
| Two advisors independently report the same new issue | One grouped issue credited to both, with any disagreement about its significance preserved. |
| An advisor returns one usable finding but cannot finish the assigned inspection | The finding and its disposition, plus the incomplete coverage; neither replaces the other. |
| A consultation fails before producing an assessment | No assessment was obtained; no finding of correctness or completeness is inferred. |

### Timing and operator decisions

The comparison appears in the next operator-facing response after the results have been assessed. It can accompany an already-needed response rather than requiring a separate message or approval round for every consultation.

The operator sees it before the parent acts on changes that require approval under the existing [Working style](../../agent/AGENTS.md#working-style) and [Review handling](../../agent/AGENTS.md#review-handling) rules. Confirmed defects within current authorization remain governed by those rules; reporting creates no additional approval gate for every fix.

## Why this form was selected

Starting with **Before** lets the operator assess the primary agent's judgment before seeing the advice. The **Contributions** section shows what the consultations added. **Synthesis** asks for more than a description of the final state: the parent weighs all the options, connects specific contributions to its conclusions and explains its choices. The order matters; the report need not use a fixed table or repeat an argument under each advisor's name.

Full transcripts or a compulsory separate idea journal would add volume and maintenance without necessarily making the decision easier to steer. The selected form preserves distinct options and arguments in concise summaries, groups repetition without losing attribution, and works in the conversation or an existing task record.

The [shared and primary instructions](instruction-layers.md#content-ownership) reach the primary agent together. The reporting section therefore explains what to show about the choice itself without repeating or pointing back to the shared rules for findings. Those rules apply to findings regardless of who raised them. Reporting an alternative neither establishes that its supporting claims are true nor authorizes a change of constraints.

## Boundaries and activation

- Reporting does not change [second-opinion invocation conditions](second-opinion.md), required companions, role permissions, models, or the authority to approve decisions.
- The policy does not require additional consultations, compulsory rankings, a new persistent journal, or a quantitative novelty score. Newness is not a proxy for quality, and reporting a limitation does not diagnose its cause.
- This is a parent coordination instruction, not a scheduler hook or a change to context storage. No claim of information loss through compaction is needed to explain the reporting problem.
- An existing task record remains subject to the [task-storage lifetime policy](task-workspaces.md). This reporting rule does not extend retention guarantees.
- The formulation is intended to improve visibility and steerability. It is not evidence of measured improvements in model behavior or decision quality; practical usefulness is assessed through ordinary work.
- Existing primary sessions need `/reload` to load the revised instructions. The [project-APPEND replacement and fork boundaries](instruction-layers.md#project-append-replacement) still apply.
