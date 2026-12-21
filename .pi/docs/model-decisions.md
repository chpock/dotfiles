# Model-selection decisions

This journal records why model and reasoning choices change over time. Each dated decision separates practical observations, interpretation, the accepted choice and its trade-offs. Later decisions supersede earlier ones explicitly rather than rewriting their rationale.

The [selection guide](model-selection.md) owns the reusable method and links to the current assessment. Dated assessments own published model evidence. [Shared settings](settings.md) and [subagent configuration](pi-subagents.md) own configuration details. A decision's approval does not mean its runtime settings have been applied.

## 2026-10-31 — More reasoning for execution; Sol for routine review

**Status:** Applied to `agent/settings.json` and the configuration guides on 2026-10-31. This sets the baseline for new sessions and launches; it does not switch existing sessions or running children.

**Supersession:** The [2026-11-04 decision](#2026-11-04--luna-executors-and-task-based-model-tiers) replaces the worker/delegate assignments and worker/main parity requirement. The [2026-11-18 decision](#2026-11-18--astra-and-sol-62-successors) subsequently replaces the main model generation and Astra selections; the reasoning-depth and routine-review rationale remain historical grounds for those policies.

### Practical basis

The operator reports repeated gross errors during ordinary work with **GPT-6.1 Sol / high** and considers that profile insufficiently thorough for the main session. This is practical experience with the existing workflow, not a controlled model comparison.

The operator also reports that reviewer is used frequently enough that **GPT-6 Astra** makes routine review too expensive. The goal is to retain a substantial independent review step without paying Astra's resource cost on every review.

### Accepted choices

| Assignment | Previous baseline | Accepted baseline | Motivation |
| --- | --- | --- | --- |
| Main session | `openai-codex/gpt-6.1-sol` / `high` | `openai-codex/gpt-6.1-sol` / `xhigh` | Increase reasoning depth in response to unacceptable errors in normal work, without changing the model. |
| `worker` | Main model / `high` | Same model and thinking as the main baseline: currently Sol 6.1 / `xhigh` | Implementation must have the same model capability and reasoning depth as the main session; delegating work must not weaken its execution profile. |
| `delegate` | Main model / `medium` | Main model / `high` | Use a more thorough profile for small, fully specified tasks while retaining a lower depth than the main session. This is a deliberate depth choice, not an automatic decrement rule. |
| `reviewer` | Astra / `high` | Main model / `max`: currently Sol 6.1 / `max` | Reduce the recurring resource burden of frequent reviews while allocating the selected model's maximum reasoning depth to checking. `max` is distinct from `xhigh`. |

Worker parity concerns model capability and reasoning depth, not identical tools, context or authority. Delegate remains a bounded leaf executor; additional thinking does not expand its task scope.

Astra / `high` remains available for individually justified, completeness-sensitive reviews, such as difficult cross-component contracts, disputed architecture or changes with hard-to-reverse consequences. It is not an automatic second review after Sol. The other role assignments are unchanged.

### Interpretation and accepted trade-offs

- **More thinking is a response to insufficient quality, not a proven diagnosis of every error.** Additional reasoning may help with superficial analysis; it does not by itself repair missing context, misunderstood requirements or omitted validation. No claim is made that `xhigh` eliminates the reported failures.
- **Sol / max is not established as equivalent to Astra.** The [published capability evidence](models-2026-10-17.md#task-specific-capabilities) includes consequential omissions by Sol and does not establish that maximum thinking removes that gap. The routine-review choice accepts this possible loss of completeness in exchange for lower resource weights.
- **Independent review still requires an independent read.** A fresh reviewer context avoids inheriting the author's conclusions, but using the same model for implementation and review may leave shared blind spots. Different models would not guarantee defect detection either.
- **Token weights are not whole-review consumption.** The [dated comparison](models-2026-10-17.md#relative-economic-weights) gives Astra weights of 5× Sol 6.1 for uncached input/output and 10× for cached input. These are Codex credit-rate ratios, not included-subscription depletion ratios or guaranteed savings per accepted review. More reasoning can increase Sol's output consumption; no fixed effort multiplier is assumed.
- **Delegate high is a policy choice, not a separately observed failure threshold.** The reported main-session errors motivate a more careful execution baseline, but do not establish that delegate's bounded tasks were failing at medium. Keeping delegate below the main depth preserves the intended task/depth distinction without claiming that a one-level gap is intrinsically optimal.
- **Worker must not be left on its old thinking value.** Matching the model alone is insufficient: the preceding configuration uses the builtin worker `high`. Applying this decision requires aligning worker thinking with the new main baseline as well.

### Application boundary and reconsideration

The configuration uses native `model: "inherit"` for worker, delegate and reviewer, with fixed role thinking xhigh, high and max respectively. This selects the active parent model, not the `defaultModel` setting; role thinking does not automatically follow a session-level thinking change. Worker matches the selected main baseline. If the parent is temporarily switched to another model or thinking level, launch choices must preserve the intended worker parity and respect the selected model's supported levels.

Before marking the decision applied, update the affected configuration-guide values and runtime settings together and verify the effective model/thinking of newly launched roles. Existing sessions and children do not retroactively adopt new defaults.

Revisit these choices when ordinary use reveals continued gross execution errors, consequential review omissions or unacceptable resource consumption, or when new published evidence materially changes the model comparison. Reconsideration does not require a local benchmark campaign or comparative measurement program.

## 2026-11-04 — Luna executors and task-based model tiers

**Status:** Applied to `agent/settings.json` and the configuration guides on 2026-11-04. The pins apply to new launches; existing children retain their launch-time profiles.

### Practical basis and framework

The operator reports that **GPT-6 Luna / max** performs very well in real use on clearly specified tasks that do not require architectural decisions or codebase-wide design analysis. This is qualitative ordinary-use experience, not a controlled comparison or evidence that Luna/max is equivalent to Sol on every task.

The selected framework is the [pi-subagents task-based model tiering](https://github.com/nicobailon/pi-subagents/blob/main/docs/models.md#recommended-model-tiering-optional): fast workhorse, standard well-scoped, deep but bounded, and taste/intent. Its well-scoped tier explicitly includes implementation and general delegation. Earlier-generation Luna/max examples support the routing principle, not a measured capability claim for Luna 6. The [selection guide](model-selection.md#task-based-model-tiers) owns the reusable framework and transfer limits.

### Accepted choices and supersession

| Assignment | Previous baseline | Accepted baseline | Motivation |
| --- | --- | --- | --- |
| `worker` | Active parent model / fixed `xhigh` | `openai-codex/gpt-6-luna` / `max` | Use the practically successful executor for implementation inside an agreed contract, rather than requiring the same model as the decision-making parent. |
| `delegate` | Active parent model / fixed `high` | `openai-codex/gpt-6-luna` / `max` | Use the same evidenced execution profile for bounded supporting tasks with a defined result. |

This replaces the 2026-10-31 worker-parity requirement and delegate profile. The main remains **Sol 6.1/xhigh**; routine reviewer remains the active parent model/max, normally **Sol 6.1/max**. Scout, oracle, researcher, evidence-auditor and exceptional Astra/high review policy are unchanged. Adopting the tiering framework does not authorize importing every upstream example assignment.

### Role boundary and accepted trade-offs

- **Worker implements; delegate completes a supporting assignment.** Worker retains its implementation/escalation prompt, writer acceptance declaration, default plan/context reads and validation obligations. Delegate executes directly with its short append-mode prompt; it is neither a passive relay nor a nested orchestrator. Its local description no longer claims parent-model inheritance. Prompts, tools, skills, providers and authority are otherwise unchanged.
- **A formal brief does not eliminate hidden decisions.** Both roles must respect the approved scope; worker must inspect actual code and escalate newly exposed product, architecture or scope decisions. An assignment that already needs substantial unresolved analysis should be resolved by the parent/advisor or explicitly launched on a stronger suitable model.
- **The executor pins are independent of the parent.** Switching the main session to Astra or Claude no longer switches worker/delegate. An explicit per-launch exception can select another approved model/effort; no automatic fallback or retry on another model is introduced.
- **Effort does not equal capability.** Luna/max is selected for this task boundary from practical evidence, not because max makes Luna equivalent to Sol or Astra. Escalation, testing and independent review remain necessary; this decision does not establish the rate at which Luna detects hidden gaps.
- **No universal savings or quality claim is made.** The practical reason is task fit. Token weights and effort labels do not establish total consumption per accepted task, and there is no new benchmark or comparative measurement program.

Revisit the executor choice if ordinary use reveals missed consequential gaps, repeated rework or unacceptable validation failures, or if task boundaries or relevant provider capabilities change. Configuration verification establishes the selected model/effort and preserved contracts, not a general model-performance result.

## 2026-11-04 — DeepSeek Flash only for OpenCode Go

**Status:** Applied to `agent/settings.json` and the model-selection scope in [settings.md](settings.md#model-selection-scope) on 2026-11-04.

**Superseded:** The [2026-12-16 decision](#2026-12-16--retire-opencode-and-move-second-opinion-to-copilot) retires OpenCode from the local configuration.

### Basis and accepted choice

The operator intends to use **only DeepSeek V4.1 Flash** through `opencode-go`, motivated by its **$100 monthly included-usage allowance**. The [official usage-limits table](https://opencode.ai/v2/docs/console/go/#usage-limits), checked 2026-11-04, confirms that it is the only model with a $100 Monthly limit in the **Go** plan, with the same limit for Peak and Off-Peak usage. Go Plus and Go Teams have different allowances and are not the basis of this choice.

Retain only **`opencode-go/deepseek-v4.1-flash`** in `enabledModels`; remove the other ten Go entries. Flash was already selected, so the preceding working scope contained eleven Go models. This explicitly replaces the former policy of retaining a selected set of Go models with a $60 Monthly limit. It is a named-model choice, not an instruction to add other models if their allowance later reaches $100.

### Boundaries and reconsideration

- Other providers' selections, main defaults and subagent profiles remain unchanged. This decision does not assign DeepSeek to a role or claim superior model quality.
- `$100` is the provider's included-usage allowance unit, not a subscription charge, an independent guarantee of request capacity or a local spending cap. Shorter-window limits and provider accounting still apply.
- `enabledModels` narrows normal startup/cycling scope. It does not delete other models from the provider catalog or forbid explicit selection. No hide rules, credentials, authentication paths or provider-console options are changed.
- The provider's separate **Extra Usage** option can permit pay-as-you-go fallback after included usage is exhausted; this configuration does not control it.

Reconsider the choice if the operator's intended use or the relevant Go allowance changes. Current settings semantics and the complete selected-model fragment remain owned by [settings.md](settings.md#model-selection-scope).

## 2026-11-04 — Claude 5.5 for Anthropic and Copilot

**Status:** Accepted rationale for the existing `anthropic` and `github-copilot` selections. The six model/provider entries are already configured; main defaults and subagent profiles are unchanged.

### Basis and accepted choice

Retain **Claude Opus 5.5, Sonnet 5.5 and Haiku 5.5** through both providers. The operator selects them as the latest generation within each of these three classes and for their favorable cost relative to preceding versions of the same class: Opus against Opus, Sonnet against Sonnet and Haiku against Haiku, not against every model in the provider catalog.

The [Anthropic model overview](https://platform.claude.com/docs/en/about-claude/models/overview) and [Copilot supported-model list](https://docs.github.com/en/copilot/reference/ai-models/supported-models), checked **2026-11-04**, identify all three 5.5 versions in their current lineups. The [Anthropic pricing table](https://platform.claude.com/docs/en/about-claude/pricing) and [Copilot token-pricing table](https://docs.github.com/en/copilot/reference/copilot-billing/models-and-pricing), checked on the same date, support these specific comparisons in USD per million tokens:

| Class and preceding version | Pricing basis for selecting 5.5 |
| --- | --- |
| Opus 5 | Input/output rates fall from $5/$25 to $4/$20; cache reads fall from $0.50 to $0.20. |
| Sonnet 5 | Input/output remain $2/$10; cache reads fall from $0.20 to $0.10. Sonnet 5.5 is cheaper on reused context, not on every token category. |
| Haiku 4.5 | Input/output fall from $1/$5 to $0.10/$0.50 for prompts up to 100,000 tokens, or $0.50/$2.50 above that threshold; both 5.5 tiers have lower rates than Haiku 4.5. |

### Boundaries and reconsideration

- “Latest and cheapest” is a same-class selection rationale at this date, not a claim that Opus, Sonnet and Haiku cost the same, beat every historical offer, or are the cheapest models across either provider. Other Claude classes, such as Fable, are outside this selection.
- Published token rates support the preference but do not measure whole-task consumption, Anthropic subscription-quota depletion or the exact cost under the operator's Copilot plan. Copilot's token/AI-credit pricing and legacy annual request-based billing are distinct; do not transfer rates between accounting paths without checking the plan.
- The selected provider-qualified IDs remain owned by [settings.md](settings.md#model-selection-scope). This decision neither assigns Claude to a subagent role nor changes authentication, thinking levels or provider-console spending controls.

Revisit the choice when newer same-class models, relevant prices or account terms change; do not retain the “latest” label indefinitely or automatically import a new generation without a selection decision.

## 2026-11-04 — Independent second opinion on DeepSeek Flash

**Status:** Approved and applied to the custom user agent definition, `agent/settings.json` and the primary `agent/APPEND_SYSTEM.md` profile on 2026-11-04. Existing sessions need the updated profile/catalog loaded; already-running children retain their launch configuration.

**Supersession:** The [2026-11-13 decision](#2026-11-13--high-thinking-for-second-opinions) replaces the `max` default with `high` and removes model/effort selection from the primary consultation instructions. The [2026-11-14 consultation-policy decision](agents-md/second-opinion.md) subsequently replaces the broad invocation conditions and expands the mandatory companion roles, retaining the advisory purpose and parent-verification duties. The account below records the original 2026-11-04 choice, not the current invocation criteria.

### Basis and accepted choice

The operator wants frequent additional scrutiny of arguments, reasoning, decisions, alternatives and compromises in any domain, not only architecture or code review. Select **`second-opinion`** on **`opencode-go/deepseek-v4.1-flash` / `max`** as a bounded, inspection-only advisor. The existing [OpenCode Go choice](#2026-11-04--deepseek-flash-only-for-opencode-go) provides the named model and its $100 Go-plan monthly allowance as the resource rationale; this decision assigns that model to the new role without changing the selected-model scope.

The role adapts the upstream oracle's decision discipline, reviewer's evidence requirements and evidence-auditor's source inspection. It may agree when the argument is sound, must distinguish evidence from inference and preferences, and returns material challenges, relevant trade-offs, a recommendation and concrete parent-verification targets. A cheap independent model is an additional viewpoint, not evidence of equivalence to the specialist models or a measured improvement in decision quality.

### Authority, invocation and trade-offs

- The primary profile owns mandatory use for complex or ambiguous questions, material trade-offs and choices between plausible solutions, plus a companion opinion whenever reviewer or oracle is launched. Independent scrutiny supplements those roles rather than replacing them. Their existing profiles remain unchanged.
- The parent must verify material claims and recommendations against primary evidence, the task contract and operator priorities, and account for accepted, rejected and unresolved concerns. Agreement between agents is not proof. New commitments or unsettled operator compromises still require the operator's decision.
- Fresh context avoids importing another agent's verdict as authority, but requires a sufficient question/decision/evidence packet. At the time of this decision, the role retained shared instructions, inspected files and web sources, and had no shell, edit, MCP or nested-delegation tools. The [role guide](pi-subagents.md#independent-second-opinion) describes subsequent capability changes and current permissions. It returns findings for managed persistence; read-only tool selection is not an operating-system sandbox or a ban on framework/cache writes.
- The model and effort are explicit role overrides, independent of the parent provider. Pi 1.4.0's installed Go catalog supports `max` without clamping. This client-side support is not a claim of equal reasoning capability across models or independent measurement of server-side computation.
- Mandatory consultation is an instruction policy, not automatic scheduling or a universal compliance guarantee. Existing project-APPEND replacement and fork-inheritance limitations of the [instruction architecture](agents-md/instruction-layers.md) remain; no loader patch or routing extension is introduced. Missing required opinions are reported for an operator decision, not silently waived or retried on another model.
- Extra consultations, parent verification and optional web research consume resources. The Go allowance is not a per-question cost guarantee or a cap on other configured web-service usage. Maximum thinking does not establish total consumption or recommendation accuracy.

The [role guide](pi-subagents.md#independent-second-opinion) owns current wiring and behavior. Reconsider the profile if practical use reveals too many unsupported objections, missed material issues, excessive parent rework or unacceptable consumption; no comparative benchmark claim is made by installing the role.

## 2026-11-13 — High thinking for second opinions

**Status:** Approved and applied to `agent/settings.json`, `agent/APPEND_SYSTEM.md` and the role guide on 2026-11-13. The new default applies when the updated role configuration is loaded; already-running children retain their launch-time effort.

**Later policy change:** The [2026-11-14 decision](agents-md/second-opinion.md) revises invocation conditions and companion-role coverage without changing the model or thinking selection. Statements below about unchanged consultation conditions describe the scope of the 2026-11-13 change.

### Practical basis and accepted choice

The operator reports that **DeepSeek V4.1 Flash / max** takes too long to answer in ordinary second-opinion use and consumes the included Go allowance faster than planned. These are observations from practical use, not a controlled timing or consumption comparison.

Change the `second-opinion` default from **`max` to `high`**, keeping **`opencode-go/deepseek-v4.1-flash`** and the existing inspection-only role. Its purpose is an additional critical perspective on arguments, assumptions and decisions, not the final authority or a replacement for specialist review. The operator does not consider maximum thinking essential for this supporting role and accepts a lower default depth to improve responsiveness and preserve the planned allowance. This does not establish equal quality at high and max or a guaranteed reduction in elapsed time or usage.

### Configuration ownership and boundaries

- `subagents.agentOverrides.second-opinion.thinking` in `agent/settings.json` owns the default. Ordinary launches obtain model/effort from the role configuration rather than repeating them in the primary instructions.
- Remove the explicit DeepSeek/max launch requirement from `agent/APPEND_SYSTEM.md`; do not replace it with a fixed high requirement. That file continues to own when to consult, the fresh-context brief and independent parent verification, not model/effort selection.
- This supersedes only the original second-opinion default and its launch-time restatement. Mandatory consultation, reviewer/oracle companion opinions, source verification, role authority, tools, skills, providers and all other role profiles remain unchanged.
- Supported explicit launch/project overrides remain available under the existing native precedence rules. No hard ceiling, automatic effort escalation, routing mechanism or fallback is introduced. Existing primary sessions need `/reload` to load the revised instructions and mapping.

The [role guide](pi-subagents.md#independent-second-opinion) owns current wiring. Reconsider high if ordinary use reveals missed material objections or excessive parent rework; do not assume either a measured quality loss or equivalence before observing it.

## 2026-11-14 — Operator-authorized Sonnet consultant

**Status:** Approved and configured in `agent/settings.json`, the custom `consultant` definition and the primary APPEND profile on 2026-11-14. Existing primary sessions need the updated instructions/mapping loaded; configuration is not evidence of a successful model request or permission to make one.

### Basis and accepted choice

The operator wants a strong additional perspective from a separately subscribed provider, with a limited allowance reserved for expressly authorized sessions or tasks. The intended use includes criticism of framing and proposed solutions, blind-spot detection, alternative approaches, and follow-up advice as new facts arrive.

Select **`consultant`** on **`anthropic/claude-sonnet-5-5`**, with default **`medium`** thinking. The choice is the operator's resource and model preference, not a measured equivalence to Astra, superiority over DeepSeek, or quota-saving result. Existing role assignments and the mandatory second-opinion policy remain unchanged.

### Mechanism and accepted trade-offs

- A separate native profile makes the resource identity clear without repeatedly overriding another role's model. Model/effort and capabilities remain in settings; the role file owns the advisory method.
- Parent instructions govern explicit session/task grants, selective invocation and revocation. This is not a programmatic spending guard; approving the configuration is not authorizing use.
- Native retained-session continuation preserves a related consultation across completed answers. A new execution reuses history through `resume`; a permanently running process, extra role-memory mechanism and longer idle timeout are unnecessary.
- Fresh first context and new consultations for unrelated work preserve relevance. Follow-ups carry changed facts and superseded assumptions; history does not replace current source inspection.
- Existing Anthropic authentication is loaded explicitly in the child alongside AFT, Magic Context and Web. No provider-account settings, storage lifetime, cache policy or global launch defaults are changed.
- Continued history can increase prompt consumption and does not guarantee provider-cache hits or availability after temporary-file cleanup.
  Real authentication and quota availability remain separate from source/configuration inspection.
  The configuration test ban in effect at the time excluded runtime tests from this decision.

The [consultant policy guide](agents-md/consultant.md) explains authorization and alternatives; [pi-subagents.md](pi-subagents.md#operator-authorized-consultant) owns concrete settings and native continuation limits. Revisit the profile if ordinary authorized use exposes unsuitable advice, excessive consumption or continuity requirements beyond native retention.

## 2026-11-18 — Astra and Sol 6.2 successors

**Status:** Operator-authorized and applied to `agent/settings.json` and the configuration guides on 2026-11-18. This changes the defaults for new sessions and role launches after configuration refresh, not existing sessions' recorded models or already-running children.

**Later decisions:** The [2026-11-29 decision](#2026-11-29--high-thinking-by-default-for-sol-62) changed the main thinking default to `high`; the [2026-11-30 decision](#2026-11-30--restore-xhigh-for-sol-62) restored `xhigh`. The [2026-12-12 decision](#2026-12-12--astra-63-successor) supersedes the Astra generation only.

### Evidence and selection framework

The operator requests migration to the newly released Astra/Sol generation under the existing [selection procedure](model-selection.md#refresh-workflow). The [2026-11-18 assessment](models-2026-11-18.md) records official release, task-fit, interface and economic evidence separately from these configuration choices. OpenAI released `gpt-6.2-astra` and `gpt-6.2-sol` on 2026-11-17; both already appear under `openai-codex` in the local Pi catalog.

Retain the task-based tiers and the existing split between General-capability main/routine review and Deep-capability bounded analysis. Official guidance supports Sol 6.2 for multistep work and Astra 6.2 for demanding projects; the provider reports improvements over each predecessor. Codex Standard rates are unchanged for Sol versus 6.1, while Astra 6.2 is 20% lower on uncached input/output and 60% lower on cached input than Astra 6. This motivates an in-class successor migration, not a universal quality ranking or a guarantee of lower included-allowance consumption.

### Accepted choices and supersession

| Assignment | Previous selection | New selection |
| --- | --- | --- |
| Main default | `openai-codex/gpt-6.1-sol` / `xhigh` | `openai-codex/gpt-6.2-sol` / `xhigh` |
| `oracle`, `researcher`, `evidence-auditor` defaults | `openai-codex/gpt-6-astra` / `high` | `openai-codex/gpt-6.2-astra` / `high` |
| Routine `reviewer` | Active parent model / fixed `max`, normally Sol 6.1 | Same inheritance and fixed `max`; normally Sol 6.2 when the parent uses the new baseline |
| Individually justified critical review | Explicit Astra 6 / `high` | Explicit Astra 6.2 / `high` |
| Explicit bounded-research / stronger-executor exceptions | Sol 6.1 / `medium` or `xhigh`, according to the approved task | Sol 6.2 with the same selected effort and task boundaries |
| OpenAI working list | Astra 6, Sol 6, Luna 6, Sol 6.1 | Astra 6.2, Sol 6.2, Luna 6 |

This supersedes the main-model ID in the 2026-10-31 decision and its retained references in the 2026-11-04 record, plus the previous Astra generation and old Sol/Astra working-list entries. It does not restore worker/main parity or change the routine-review cost/completeness compromise. Earlier entries and the 2026-10-17 assessment remain dated evidence, not current settings.

### Preserved boundaries and accepted limits

- Keep scout on Luna 6/low, worker and delegate on Luna 6/max, second-opinion on DeepSeek Flash/high, and the operator-authorized consultant on Sonnet 5.5/medium. All thinking fields, prompts, tools, skills, providers, instructions and authorization rules are unchanged. Other providers' existing model selections, including the separately configured Anthropic Fable entry, are preserved.
- Retain xhigh for the main, high for the deep-analysis defaults and max for routine review as deliberate continuations of the existing depth policy. Supported labels do not establish equal computation or quality across generations. The new-integration suggestion to start at medium is not an instruction to discard the prior practical depth decision. Current [task guidance](models-2026-11-18.md#task-specific-capabilities) also recommends Sol 6.2 Extra High for multistep work involving testing and revision, positively supporting the main task class without proving that effort optimal for every question.
- Pi's cached Codex declarations retain 500,000 context for Sol 6.2 and 272,000 for Astra 6.2, with 128,000 maximum output. Do not replace those with the public API's 1,050,000-token limit or modify context/compaction settings as part of this migration. The high/xhigh/max mappings needed here remain distinct and supported.
- Published benchmark improvements and lower Astra token weights do not establish review recall, research accuracy, equal high/max quality or whole-task savings. Exact included-subscription conversion remains unknown; the named Sol 6.1 long-context exemption must not be assumed for Sol 6.2. Long-context Sol usage could cost more included allowance after migration if the exemption does not extend, despite equal published token rates. This possibility is unquantified; the API pricing threshold does not establish the subscription rule. Prefix edits can drop retained reasoning under the new API contract, and the release reports some obstacle-omission behavior. Preserve independent verification and explicit reporting of blocked or unverified work; no claim is made that Pi receives Codex-specific prompt mitigations.
- Removing old IDs from `enabledModels` narrows normal cycling, not the provider catalog or explicit-selection capability. Keep the ChatGPT-sign-in connection; no API-key path, speed tier, fallback model or retry policy is introduced.
- Existing primaries need refreshed settings/instructions; a restored session can retain its old model. Select Sol 6.2 explicitly with `/model` when updating an existing main session, preserving xhigh. Reviewer follows the active parent, not the `defaultModel` field. Retained/resumed children preserve their launch contract; use a fresh child to adopt a new role pin.

Verification for this decision was limited to source, catalog and file inspection under the then-current ban on configuration tests and model-backed test scenarios.
It included no local benchmark, SDK probe or model-access test.
Reconsider the selected depth or generation if ordinary use reveals consequential omissions, repeated rework, changed access or unacceptable allowance consumption; do not add automatic escalation or fallback.

## 2026-11-29 — High thinking by default for Sol 6.2

**Status:** Operator-approved and applied on 2026-11-29. Keep `openai-codex/gpt-6.2-sol` as the main model and change the shared startup `defaultThinkingLevel` from `xhigh` to `high`. Existing sessions may retain their selected effort. No model, model-list or subagent setting changes; reviewer still inherits the active parent's model with fixed `max`.

**Supersession:** The [2026-11-30 decision](#2026-11-30--restore-xhigh-for-sol-62) restored `xhigh` after the operator found `high` inadequate in ordinary use.

**Evidence:** [MyPriors' GPT-6.2 Sol comparison](https://mypriors.com/models/gpt-6.2-sol), accessed 2026-11-29, shows **54.8** for `high` and **55.6** for `xhigh` on its General frontier index, a gain of **0.8 points**. The same page reports lower time per task at `high` (4.6 vs. 5.1 min, from T3 Code sessions) and lower estimated cost per task ($0.030 vs. $0.035, using its subscription pricing method). These are external observations and estimates, not measurements or a forecast of Pi latency, total task cost or Codex allowance consumption on this account.

**Rationale and trade-off:** The operator accepts the small aggregate score difference in exchange for a lighter default in ordinary work. The aggregate does not establish equivalent quality on specific tasks: MyPriors reports **40.2%** at `high` versus **42.8%** at `xhigh` on FrontierCode 2.0-AA, and OpenAI's [task guidance](models-2026-11-18.md#task-specific-capabilities) still recommends Extra High for multistep work involving testing and revision. Keep `xhigh` available for explicit selection when the task warrants it. This supersedes only the main effort choice from 2026-11-18 and does not invalidate the reported failures of Sol 6.1/high recorded on 2026-10-31. Revisit the default if consequential omissions or repeated rework recur in ordinary use. No automatic switching or fallback is introduced.

## 2026-11-30 — Restore xhigh for Sol 6.2

**Status:** Operator-approved and applied. Restore `defaultThinkingLevel` to `xhigh` for the main startup profile. Keep `openai-codex/gpt-6.2-sol`, the working model list, and all subagent profiles unchanged.

**Practical basis:** After changing the default to `high`, the operator reported a sharp drop in the quality of ordinary work and found `high` unsuitable as the main default. The small MyPriors aggregate gap motivated trying `high`, but it was not a reliable basis for keeping it in this workflow. The report supports reverting the local default; it does not isolate the cause of the degradation or establish a ranking against Luna. No automatic switching or fallback is introduced.

## 2026-12-05 — Restore DeepSeek and keep MAI in reserve

**Status:** Operator-approved and applied. Restore `opencode-go/deepseek-v4.1-flash` / `high` as the `second-opinion` default after the temporary switch to GitHub Copilot.

**Reserve:** MAI (`github-copilot/mai-code-2-flash` / `high`) remained a manual alternative when provider allowances made switching useful.
This was a resource choice, not a quality ranking.
Only the role's model field changed; thinking, tool permissions, `enabledModels`, and other roles stayed unchanged.
No automatic fallback was configured.

**Superseded:** The [2026-12-16 decision](#2026-12-16--retire-opencode-and-move-second-opinion-to-copilot) makes MAI the standing choice and retires OpenCode, rather than keeping a manual reserve.

## 2026-12-12 — Astra 6.3 successor

**Status:** Operator-authorized and applied. Replace `openai-codex/gpt-6.2-astra` with `openai-codex/gpt-6.3-astra` in the working list and for `oracle`, `researcher` and `evidence-auditor`, keeping `high`.
Use Astra 6.3 / `high` for the existing, individually justified critical-review override.
Main Sol 6.2 / `xhigh`, routine reviewer `inherit` / `max`, all other role assignments, tools and context settings stay unchanged.

**Basis and trade-offs:** The [December assessment](models-2026-12-12.md) supports Astra 6.3 for demanding diagnosis and research at unchanged Standard token-credit rates versus Astra 6.2.
It does not measure review recall at matched `high` or predict consumption on this account.
Keep `high`: neither the release's `medium` results nor the API guide's `xhigh` recommendation for some research tasks warrants changing the established effort as part of the successor migration.
Scope and verification requirements stay in force; OpenAI reports that the new model sometimes goes beyond the requested scope more often than its predecessor.

**Compatibility:** Pi 1.10.0's bundled Codex model record maps `high` to `high` and retains text/image input, a 272,000-token context, 128,000 maximum output tokens and the existing deferred-Web capability flags.
The signed-in account's Codex catalog listed the exact Astra 6.3 model and `high` on 2026-12-12 with client version 0.177.3, but not with 0.169.0.
Catalog availability is not proof of a successful inference or future quota.
No model request, configuration test, new service tier, persistent reasoning or automatic fallback is part of the change.
The previous Astra ID is removed only from the working selection; retained children keep their launch profile.

## 2026-12-16 — Retire OpenCode and move second-opinion to Copilot

**Status:** Operator-approved and applied. Pin `second-opinion` to `github-copilot/mai-code-2-flash` / `high` on a standing basis.
Remove the last OpenCode model from `enabledModels` and remove the stored `opencode-go` credential with Pi's native logout command.
Do not use OpenCode for future assignments or as a reserve.
MAI remains role-specific and is not added to main-session cycling.

**Practical basis:** The operator reports frequent long delays and request failures through OpenCode Go.
When the primary session needs a second opinion before proceeding, those delays and failures hold up the rest of the work.
This experience motivates dropping the provider, not a claim that MAI is generally more capable or that Copilot will always respond faster.

**Boundaries:** The effort, invocation policy, tools and other roles stay unchanged. There is no automatic fallback.
The local logout does not cancel the subscription, revoke the remote key or change other clients.
It does not rewrite retained child sessions. Start a fresh `second-opinion` rather than resuming a child recorded on OpenCode.
The switch was checked against the Copilot OAuth account's `availableModelIds` and Pi's `high` mapping, without an inference request.
