# ck-delegation

`ck-delegation` is the primary agent's method for handing work to subagents and deciding whether the returned work meets the original request.
This README explains the design and maintenance decisions.
It is not a required read during delegation.

## Why the parent needs a method

A valid launch can still send an incomplete assignment.
For example, a worker asked to fix repeated computation could change a public interface and demonstrate only that the output looks right.
If the operator required an unchanged interface and counters showing which records were recomputed, the parent needs to pass both requirements and check both on return.
A fresh worker cannot infer them from a file path or its role prompt.

The same problem arises across assignments.
Two reviewers can cover the same obvious defect and miss a separate risk; two independent opinions may deliberately need the very same question.
The parent knows which kind of coverage the task needs.

## How the content was selected

The starting point was the last bundled [0.90.0 skill](https://github.com/nicobailon/pi-subagents/blob/v0.90.0/skills/pi-subagents/SKILL.md) and its guides to [briefs and roles](https://github.com/nicobailon/pi-subagents/blob/v0.90.0/skills/pi-subagents/references/prompting-and-roles.md) and [orchestration](https://github.com/nicobailon/pi-subagents/blob/v0.90.0/skills/pi-subagents/references/orchestration.md).
The comparison used the published `pi-subagents@0.91.0` tool declarations and response hints (`src/extension/core-tools.js`), [role prompts](https://github.com/nicobailon/pi-subagents/tree/v0.91.0/agents), [prompt templates](https://github.com/nicobailon/pi-subagents/tree/v0.91.0/prompts), local instructions and effective role settings.

The distinction is **who needs the information, and when**.
An instruction in a child prompt cannot supply a missing parent decision.
A warning returned after launch cannot prepare the first brief.
A template for a particular command does not govern ordinary requests that never invoke it.
Keep a parent instruction when it closes such a gap; otherwise leave the detail with its existing owner.

| Source or concern | Decision |
| --- | --- |
| Old brief checklist vs. the new launch hint about goal, paths and return value | Retain a self-contained assignment, including prior decisions, exclusions, proof and escalation. No mandatory form for simple tasks. |
| Old coordination recipes | Retain dependency, ownership, review and recovery decisions. Omit fixed reviewer counts, round limits and mandatory tracking tables. |
| Tool names, parameters, workflow syntax, model defaults and run controls | Use the active tool descriptions and the [installed package's reference](../../npm/node_modules/pi-subagents/docs/tool-reference.md) for the corresponding version. The [0.91.0 comparison reference](https://github.com/nicobailon/pi-subagents/blob/v0.91.0/docs/tool-reference.md) explains why copying the old skill would teach rejected calls. |
| Native acceptance checks and review templates | Use supported checks where appropriate. The parent defines what they must prove and verifies any remaining obligations. Keep command-specific procedures in their templates. |
| [Upstream delegation recipe](https://github.com/nicobailon/pi-subagents/blob/v0.91.0/README.md#delegating-by-default) | Do not route by file count or limit verification to a child's citations. Neither establishes the cost of a handoff or the risk of omissions. |
| Standing rules | The [primary profile](../../APPEND_SYSTEM.md#delegation) owns authorization, assignment boundaries, evidence transfer, stage returns, validation of the combined result, acceptance, timeout decisions and special consultations/reporting. [AGENTS.md](../../AGENTS.md) owns shared testing and review rules and the rules for [supervised work](../../AGENTS.md#supervised-work). |
| Adjacent procedures | [ck-task-workflow](../ck-task-workflow/SKILL.md) owns task lifecycle and working paths. [ck-testing](../ck-testing/SKILL.md) owns test design. [Role configuration](../../../docs/pi-subagents.md) owns capabilities, model selection and child catalogs. |

### Why not rely on the release notes alone?

[PR #3343](https://github.com/nicobailon/pi-subagents/pull/3343) removed the skill in favor of a guided tool.
[PR #3460](https://github.com/nicobailon/pi-subagents/pull/3460) removed that teaching layer before release.
[PR #3476](https://github.com/nicobailon/pi-subagents/pull/3476) restored selected reminders, including one about forked reviewers.
The project's [vision](https://github.com/nicobailon/pi-subagents/blob/v0.91.0/VISION.md#what-this-project-refuses) explicitly leaves when to delegate to user or project policy.

The [cold-start results](https://github.com/nicobailon/pi-subagents/blob/v0.91.0/docs/tool-reference.md#cold-start) demonstrate successful launches and outcomes on small tasks with two Claude models.
They do not establish equivalent handoff quality on coupled work or measure the effect of this local skill.

## Loading and maintenance

### When to follow the skill

The [primary profile](../../APPEND_SYSTEM.md#delegation) names five [potential benefits](../../../docs/pi-subagents.md#delegation-and-context-economy) so the coordinator can recognize when to consult the skill **before** deciding whether to delegate.
For example, an independent review might catch a mistaken assumption even when splitting the implementation would save no time.
That possibility calls for [weighing the benefit against the handoff cost](SKILL.md#choose-the-work), not an automatic launch.
The cost comparison does not override a request to delegate or a rule that requires delegation.
The skill still guides the choice of role, assignment, coordination, recovery and acceptance.

### What to load before deciding or continuing

Pi's catalog supplies the skill's location and loading instructions, not its contents.
The coordinator needs the full text of [SKILL.md](SKILL.md) in the current context.
A catalog entry, a summary or a record of an earlier read cannot replace it.
The same question works on first use and later: which instructions are missing now?
The coordinator need not detect when text disappeared or reread material it still has.

The skill calls for relevant sections of [orchestration.md](references/orchestration.md) when coordinating multiple children, dependent stages, independent review or recovery.
A routine single handoff needs none of them.
If that run times out and the full skill text is still present, the coordinator need only load the [recovery section](references/orchestration.md#failure-or-interruption) if it is missing.

A child can finish long after the parent read the skill.
The [primary profile](../../../docs/agents-md/delegation.md#one-coordinator-two-audiences) keeps critical decisions available even then.
For example, the profile specifies when to resume with a revised budget; the skill helps diagnose what expired and estimate the remaining work.

### Maintenance

The local name keeps the method distinct from the old package skill.
[PR #3388](https://github.com/nicobailon/pi-subagents/pull/3388) removed special handling of the old name; the name itself provides no isolation.
The [instruction layers](../../../docs/agents-md/instruction-layers.md#skills-and-context-lifetime) explain child catalogs, forks and context loss.

After an upstream change, compare the **actual published** declarations, reply timing, prompts and role defaults against each parent decision above.
Remove a local reminder when the same decision is reliably covered at the same point, retaining operator-specific constraints.
Keep branch-specific procedures in the reference and update the [skill catalog](../../../docs/pi-subagents.md#selected-skill-catalog) if discovery or assignment changes.
