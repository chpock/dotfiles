# Operator-authorized consultant

## Purpose

`consultant` provides an additional independent expert perspective on difficult questions: criticism of the problem framing and proposed solution, missing constraints, plausible alternatives, and revision as evidence changes. Its provider has a limited subscription allowance that the operator wants to allocate deliberately.

The distinction from `second-opinion` is resource governance, not a claim that the two roles must have unrelated intellectual jobs. Second opinions support frequent additional scrutiny under their existing invocation policy. The consultant is an invited resource for selected work, not a mandatory third reviewer or a final authority. A different model can add useful perspective without guaranteeing better or more independent conclusions.

## Ownership

| Location | Responsibility |
| --- | --- |
| [Primary APPEND: Consultant](../../agent/APPEND_SYSTEM.md#consultant) | Operative rules for authorization, selective use and continuation. |
| [Consultant role](../../agent/agents/consultant.md) | Advisory method, treatment of follow-up evidence, response shape, and inspection-only authority. |
| [Subagent configuration](../pi-subagents.md#operator-authorized-consultant) and [`agent/settings.json`](../../agent/settings.json) | Selected model/thinking, providers, permissions, context, and native continuation mechanics. |
| [Primary APPEND: Delegation](../../agent/APPEND_SYSTEM.md#delegation), [shared AGENTS](../../agent/AGENTS.md#review-handling) and [consultation reporting](subagent-contribution-reporting.md) | Assessment of advice, finding dispositions, application of [prior review decisions](instruction-layers.md#decisions-on-review-findings) within scope, and attribution of advisory contributions. |

This guide explains the policy and its rationale; it is not a second operative instruction body. Parent coordination belongs in APPEND, following the [instruction-layer design](instruction-layers.md#primary-append_systemmd), rather than in every child's shared AGENTS context.

## Authorization scope

Natural-language instructions express the permission; there is no command phrase or persistent enable/disable switch to memorize. The examples below illustrate the APPEND rule.

| Operator instruction | Meaning |
| --- | --- |
| “Use consultant in your work.” | Session-scoped authorization until revoked. |
| “Use consultant for task X.” | Authorization for needed consultations during X, not neighboring tasks; exhausted when X ends. |
| “Do not use consultant for this task.” | A task-specific exclusion, including within a broader session grant. |
| “Stop using consultant.” | Revokes permission for further requests in the affected scope, including follow-ups. |
| “Create/configure the consultant profile.” | Permission to configure the role, not to use it. |

Authorization applies to the `consultant` role. Extending it to the underlying model could prompt the parent to compare model assignments on every delegation. For example, `reviewer` [inherits the parent's model](../pi-subagents.md#model-and-thinking-choices). The parent can request a review without checking whether that model matches the consultant's.

Before the first call under each grant, the parent briefly states the scope. If the operator authorized one task but the parent announces session-wide use, the operator can correct the misunderstanding before the call consumes any allowance.

The parent resolves any uncertainty from the original instruction or with the operator. Within a clear grant, the parent selects useful consultations without seeking approval for each call. A retained conversation is not a standing permission.

The same authorization rule covers both starting a consultation and continuing one, so APPEND needs no separate revocation rule. Revocation alone requires no action on a run already in progress. The operator accepts that the run may finish and consume more of the allowance. An explicit request to [stop the run](../pi-subagents.md#continuing-a-consultation) is a separate instruction.

## Selective use without losing blind-spot detection

The operator decides whether to authorize `consultant`. The parent decides which questions merit a call. Even with permission for the whole session, each consultation addresses a specific question. For example, the parent might ask which of two designs meets a compatibility requirement. Evidence that a supported client lacks a required feature could change the answer and justify a follow-up. Repeating an unchanged review until advisors agree spends the allowance without establishing correctness.

The parent need not first identify a specific blind spot. Requiring a suspected defect would make the consultant least useful when the parent's confidence hides a flawed premise. The assignment can ask whether the question itself, its constraints, or the proposed direction are right.

A consultant session preserves the conversation, including the reasoning behind earlier advice. For a related question, the parent supplies new facts and changed constraints and identifies which assumptions no longer hold. In the compatibility example, the consultant needs to know that the earlier assumption about client support was wrong. Unrelated work starts fresh to avoid carrying over irrelevant premises. An explicitly requested independent reassessment starts fresh even on the same question, so the earlier answer does not frame the new assessment.

APPEND specifies when to reuse the session. The [tool descriptions](../../agent/npm/node_modules/pi-subagents/docs/tool-reference.md#the-nine-tools) already tell the parent when to steer or resume and which run ID to use next. A [resume](../pi-subagents.md#continuing-a-consultation) starts a new run in the same session. If the session is unavailable, the parent tells the operator because a new session lacks the original exchange.

Within an active grant, the consultant can advise on questions the parent might otherwise put to `oracle`. The [second-opinion rule](../../agent/APPEND_SYSTEM.md#independent-second-opinion) names a specific role. For example, a design with interdependent decisions still requires `second-opinion` even if `consultant` has already reviewed it. Calling `consultant` alone does not trigger a mandatory second opinion.

The general rules for [assessing subagent advice](delegation.md#assessing-subagent-advice), [handling findings](../../agent/AGENTS.md#review-handling) and [reporting contributions](subagent-contribution-reporting.md) already cover consultant advice. Repeating them in the Consultant section would add no duty and could leave two versions to reconcile when a general rule changes.

## Selected mechanism and alternatives

| Option | Assessment |
| --- | --- |
| **Separate native role plus parent instructions** | **Selected:** a stable name, explicit model/resource identity, scoped permission, and native retained-session continuation without a new execution mechanism. |
| Override `oracle` or `second-opinion` with the other model | Technically supported and traceable, but mixes differently governed resources under one role name. |
| Programmatic launch gate | Could enforce covered calls more strongly, but adds a separate authorization lifecycle and must cover continuations, revocation, and alternate launch paths. Not selected. |
| Persistent `enable`/`disable` changes | Native management changes user/project settings, not a grant limited to one session or task. |
| Fresh conversation for every question | Loses consultative continuity and requires repeated reconstruction of the decision context. |
| One conversation for all work | Carries unrelated premises and growing context between tasks, weakening both relevance and independence. |
| Permanently active process, extra memory, or longer run timeouts | Unnecessary for native saved-session continuation; these mechanisms address different lifecycles. |

The name `consultant` describes an invited advisor without ranking opinions or encoding a vendor. `third-opinion` implies an ordinal review pipeline; `advisor` already aliases the bundled `oracle`. `counsel` and `perspective` were plausible naming alternatives, but neither is an additional role.

## Guarantees and limitations

- Authorization is model-followed instruction policy, not a technical spending barrier.
  Neither model availability nor role discovery grants permission.
- The [project APPEND replacement and fork limits](instruction-layers.md#project-append-replacement) still apply. A trusted project APPEND replaces the user profile instead of automatically merging its consultant policy; this implementation adds no loader or enforcement hook.
- Advisory access does not confer approval, execution, or nested-delegation authority. The tool allowlist excludes shell and source-writing tools, but the shared MCP gateway is not mechanically read-only; role instructions prohibit mutating services. Runtime persistence and provider caches are separate from model-authorized file editing.
- Saved conversation is not guaranteed provider-cache reuse, lower quota consumption, or unlimited retention. The configured model and provider do not prove successful account authentication or available quota.
- No per-call budget cap, subscription-account change, provider fallback, cache keepalive, or storage relocation is part of this policy. Ordinary use remains subject to the configured providers and native runtime limits.

The [model decision](../model-decisions.md#2026-11-14--operator-authorized-sonnet-consultant) records the model/effort choice. The [role guide](../pi-subagents.md#operator-authorized-consultant) records its concrete settings and source contracts.
