# Delegation and subagent use

The [primary profile](../../agent/APPEND_SYSTEM.md#delegation) sets delegation policy.
The [shared instructions](../../agent/AGENTS.md#supervised-work) govern work under another agent's supervision.
The [rationale below](#supervised-work) explains how to check the current assignment, when to ask for a decision and what to return at an agreed stop.
The [ck-delegation guide](../../agent/skills/ck-delegation/README.md) explains how the primary agent turns those rules into assignments and verifies results, including what remains in pi-subagents.
Runtime configuration belongs in the [pi-subagents configuration guide](../pi-subagents.md).

## One coordinator, two audiences

The primary agent coordinates all nine [configured roles](../pi-subagents.md#single-coordinator).
Even `delegate` and `worker` execute their own assignments without launching another agent.
Giving each fresh child the parent's delegation rules would spend context on actions it cannot take and invite confusion about who owns acceptance.
Every child needs the rules for supervised work, even on a short assignment.

“You” in the primary profile addresses the primary agent, including when a [fork](instruction-layers.md#fork-is-not-fresh-context-isolation) retains that profile alongside the child's own instructions.
“You alone” identifies decisions the primary must keep.
Preventing children from launching other agents does not prevent the primary from treating a reviewer's verdict as acceptance without checking the evidence.
The primary can delegate a check while retaining [responsibility for the combined result](#validating-the-combined-result).

The primary needs permission and selection criteria before deciding whether to delegate.
It may need to check a result or recover from a timeout long after it read the skill.
The [system instructions](instruction-layers.md#skills-and-context-lifetime) therefore keep the authorization and opt-out, assignment boundaries, writer isolation, evidence requirements, stage returns, acceptance and timeout decisions available even if the skill text leaves context.
The skill explains how to apply them, including how to look up a role, choose a stopping point, package inputs and distinguish different kinds of timeouts.

## When to use subagents

The instruction to use available native Pi subagents proactively unless the operator opts out gives the primary permission to act without a separate request for approval.
It calls for using subagents, not just offering to use them.
When delegation is optional, the [selection criteria](../../agent/skills/ck-delegation/SKILL.md#choose-the-work) weigh the benefit against the cost of the handoff.

“Native Pi subagents” names the intended executors.
The same launch tool can also start [external runners](../../agent/npm/node_modules/pi-subagents/docs/tool-reference.md#external-cli-agent-profiles), and [peer sessions](#peer-sessions) use a separate coordination channel.
The permission covers only work already authorized for the task.
For example, a request for diagnosis alone allows the primary to delegate investigation, not a repair.
Separate restrictions such as [consultant authorization](consultant.md#authorization-scope) still apply.

## Assignment boundaries and writer isolation

The [assignment brief](../../agent/skills/ck-delegation/SKILL.md#brief-the-child) answers three distinct questions: where does the work stop, what may the child do, and what would demonstrate success?
For example, the task may end at reproducing a fault, before any repair.
The child may have permission to change a test fixture but not the implementation.
Acceptance may require a repeatable command and the observed failure on a specific revision.
The child's tool list cannot tell it where to stop, and “return findings” does not say what evidence to supply.

Clear assignments alone cannot isolate concurrent writes.
Two agents editing different components can still overwrite the same generated file, even in separate checkouts, if both write to a shared destination.
The [isolation procedure](../../agent/skills/ck-delegation/references/orchestration.md#multiple-children) accounts for the parent's writes as well as the children's and calls for serializing conflicting work when isolation is unavailable.

## Validating the combined result

The [testing rules](../../agent/AGENTS.md#testing) apply to all agents, whether they work independently or under supervision.
The limit on which checks an executor may run belongs under [Supervised work](../../agent/AGENTS.md#supervised-work).
Putting that condition above the general rules could make testing appear to depend on having a supervisor.

A narrow assignment can affect consumers through dependencies or contracts, even when their files do not change.
The executor selects checks for those risks and runs only those within its authority.
It reports every required check that failed or was not run, whatever the reason.
Accepting the risk of a gap does not supply the missing evidence.

Two changes can each satisfy their own checks and still violate an assumption they make about each other.
The checks may also predate the combination they are supposed to cover.
Making every executor repeat the entire validation effort would duplicate work without necessarily exercising that interaction.

The [primary agent](../../agent/APPEND_SYSTEM.md#delegation) remains responsible for validating the combined result.
It can delegate a check, but still has to establish that the evidence covers the relevant interaction in the resulting state.
The [acceptance procedure](../../agent/skills/ck-delegation/SKILL.md#accept-the-result) distinguishes missing evidence from a failed requirement.

## Assessing subagent advice

### Why the rule follows the work

A parent can ignore a useful objection because it already has an answer.
It can also accept a familiar answer too readily because a second agent reached it.
Either way, a mistaken assumption can survive the consultation, even if the parent accurately summarizes the reply.

The reason for asking can vary.
A researcher may answer a specific question about a library version.
A [required second opinion](second-opinion.md#why-the-selected-formulation-fits-the-goal) may uncover a version the parent did not even think to check.
Once that version matters to the answer, the parent needs evidence about it in either case.

The [assessment rule](../../agent/APPEND_SYSTEM.md#delegation) therefore applies to analysis, design, research and review from **any** subagent.
Keeping it only under `second-opinion` would leave the same claim subject to different instructions depending on who made it.
Putting the rule in each role prompt would ask the authors of the advice to do the parent's job.
The parent is responsible for weighing the reply alongside the wider requirements, the operator's priorities and the other available evidence.

For example, a worker may return both a requested change and a recommendation to change a public contract.
The parent [validates the change](#validating-the-combined-result) and assesses the recommendation separately.
If the child only carried out an agreed change, the parent still checks whether it meets the assignment.
That handoff alone calls for neither a new consultation nor a [report on advisory contributions](subagent-contribution-reporting.md#purpose-and-ownership).

### Checking facts and weighing advice

Consider a proposal to replace individual requests with a client library's batch operation.
The subagent says the library supports batches and recommends using them to reduce the request count.
The task requires identifying each failed record so that only those records are retried.

The parent checks the claim against the contract or implementation of the version actually in use.
Two agents may have read the same documentation for a newer release or repeated an assumption from the brief.
Their agreement does not establish what the installed version supports.

An independent check can use a source the subagent cited.
The parent needs to establish for itself whether that source supports the claim under the relevant conditions.
It can do so directly or examine the evidence from an already authorized focused check.
The [permission to delegate checks](#validating-the-combined-result) still applies: independence concerns the basis for the judgment, not who ran the check.
The advice itself grants no permission to run a new test or expand the investigation.

Even if the library supports batches, the proposal depends on a further assumption: the caller can tell which records failed.
That factual premise needs checking even if the subagent never stated it explicitly.
The recommendation also depends on how the operator weighs fewer requests against other costs, such as extra waiting time.
A feature list cannot settle that choice.

| Evidence or decision | Effect on the assessment |
| --- | --- |
| The operation reports only a batch failure, with no way to identify individual failures. | Accept the claim about batch support but reject the proposed replacement as it stands. It cannot meet the retry requirement. |
| The contract does not describe partial failure and the available observations cover only successful batches. | Leave the concern open. Success does not establish how failures are reported, and missing evidence does not prove the operation unsuitable. |
| The caller can match each failure to its record. The operator has already prioritized fewer requests within a latency limit the proposal meets. | The evidence resolves the retry concern and supports the recommendation. Apply the settled priority rather than asking the operator to decide it again. |
| Both approaches meet the requirements, but fewer requests mean longer waits and the acceptable trade-off is unsettled. | Present the consequences and seek the operator's decision. The subagent's preference cannot settle the priority. |

### What changes after assessment

“Form or reassess” covers two starting points.
Research may supply the first basis for a conclusion; a review may challenge one the parent already holds.
The parent considers what follows from the verified facts and which alternatives still meet the task requirements.
The same conclusion can stand for a better reason, or a single overlooked constraint can change it.
Neither adopting the advice nor repeating the whole investigation is a condition of a useful consultation.

A concern is material when resolving it could change the conclusion, the recommended action or a decision the operator needs to make.
For each such concern the parent records what it accepted, rejected or left open and why.
For example, “keep individual requests” could mean that batching violates a requirement or that the evidence is still insufficient.
The latter leaves a specific question to investigate [within the authorized scope](../../agent/skills/ck-delegation/SKILL.md#accept-the-result).
The parent states what remains unknown rather than asking the operator to decide a fact.
Relaxing the retry requirement would change a commitment and needs [operator approval](../../agent/AGENTS.md#working-style), even if every advisor recommends it.

[Review handling](../../agent/AGENTS.md#review-handling) still applies to each actual finding.
It does not turn every alternative design into a defect.
The [contribution report](subagent-contribution-reporting.md#after-assessment-explain-contributions-and-the-outcome) shows the operator who contributed what and how the parent reached its conclusion.
It can contain the reasons and remaining gaps without a separate journal.
Attribution alone cannot establish that a claim is true, and checking a claim does not explain why the parent preferred one valid option over another.

## Peer sessions

### When coordination helps

The [local policy](../../agent/APPEND_SYSTEM.md#pi-intercom) distinguishes three uses of `intercom` described in the [package guide](../../agent/npm/node_modules/pi-intercom/README.md#install):

- Sessions working in parallel on the same codebase can agree on who will change a shared component.
- A session familiar with a reference implementation can explain why it uses a particular approach, even if nobody is changing that implementation.
- Sessions working on different projects can coordinate a change to a library they both use.

Only the first case depends on parallel work in the same codebase.
Sharing a directory alone is no reason to interrupt another session.
For unrelated codebases, trivial questions or work that can proceed independently, the agent skips the exchange, not the work.

### When a reply is necessary

Pi's [skill catalog](instruction-layers.md#skills-and-context-lifetime) tells the agent how to load the [pi-intercom skill](../../agent/npm/node_modules/pi-intercom/skills/pi-intercom/SKILL.md) before coordinating.
The skill covers details such as choosing a recipient and replying to a pending question.
The [choice between `send` and `ask`](../../agent/npm/node_modules/pi-intercom/README.md#send-vs-ask) depends on whether the sender needs a reply to proceed.
For example, the sender can use `send` to request background information while checking another part of the problem.
An `ask` waits for a reply, so using it for a routine notification would delay the sender unnecessarily.

### Coordination and supervision

Supervision is a relationship within an assignment.
The supervisor sets the bounds of the work and receives the result; the executor works within those bounds.
A native child has that relationship with its parent.
A separate Pi session can have the same relationship with a coordinator, even though it runs as a primary session.
The same [testing](../../agent/AGENTS.md#testing) and [supervised work](../../agent/AGENTS.md#supervised-work) rules apply in both cases.
Sharing a workspace, exchanging information or asking a peer for advice does not by itself establish supervision.

An executor in a separate session contacts its coordinator through [pi-intercom](../../agent/APPEND_SYSTEM.md#pi-intercom).
Native children use [their supervisor channel](instruction-layers.md#decisions-and-delegated-authority) instead.
The channel determines how to ask, not whose approval is needed.
The guidance to avoid unnecessary peer coordination does not cancel a required supervisor decision.
An agent can be technically capable of a step and still lack permission to take it.

## Stages in long delegations

A child can finish one part of a long assignment and spend the rest of the run trying to start the next.
If the parent receives only a final report, it may miss the chance to correct a mistaken assumption between stages.

The [delegation rule](../../agent/APPEND_SYSTEM.md#delegation) puts each boundary where the parent can verify a result independently.
The [delegation skill](../../agent/skills/ck-delegation/SKILL.md#choose-the-work) helps the parent choose the first such result that could change the next step.
For example, the child stops after reproducing a failure and returns the command, revision and observed behavior instead of starting a repair.
The parent can then check whether the reproduction matches the reported problem before anyone spends time fixing it.

Each handoff costs time, but gives the parent a chance to change course while the decision still matters.
The child stops at the agreed boundary; the parent need not wait for the operator to approve each stage.
If evidence is missing, only [work that depends on it](../../agent/skills/ck-delegation/SKILL.md#accept-the-result) must wait.
The parent [continues other authorized work](../../agent/skills/ck-task-workflow/SKILL.md#complete-or-hand-off) and asks the operator for any decision outside its authority.

Waiting for the next handoff can leave a stall or a change of direction unnoticed for the rest of the stage.
The executor's [agreed progress updates](#progress-and-stopping-points) give the supervisor a chance to intervene sooner.

### Why a status update is not a stage result

In **pi-subagents 0.90.0 and 0.91.0**, `contact_supervisor(reason: "progress_update")` reports status without asking for a reply.
`delivered: true` means the child queued the update, not that the parent model received or acknowledged it.
The [supervisor channel](../../agent/npm/node_modules/pi-subagents/src/intercom/native-supervisor-channel.js) removes these requests without starting a parent turn.
In 0.91.0 the [background runner](../../agent/npm/node_modules/pi-subagents/src/runs/background/subagent-runner.js) updates the run status after a successful call using [a short preview of the first line](../../agent/npm/node_modules/pi-subagents/src/shared/reported-progress.js).
More frequent updates therefore cannot substitute for returning the result.

## Supervised work

The [shared rules](../../agent/AGENTS.md#supervised-work) apply to assignments of any length.
The supervisor and executor work from the same [assignment brief](../../agent/skills/ck-delegation/SKILL.md#brief-the-child):
what result is needed, what may change, which decisions are already settled and what evidence will support acceptance.
The supervisor can leave implementation choices open while fixing the boundaries of the assignment.
The executor may know more about the technical problem than the supervisor without knowing how the work fits into the larger task.

### Why an early question is worth the interruption

The supervisor may already have the missing evidence, have ruled out an alternative, or have assigned that part of the work elsewhere.
Further technical investigation cannot reliably recover that context.
If the executor guesses, each subsequent decision can be locally reasonable and still take the work further from the requested result.

A question can interrupt the supervisor and delay the executor.
The operator accepts this cost because a short exchange can eliminate an entire line of work before it starts.
Late correction consumes time and tokens first on the unwanted solution and then on reviewing and undoing it.
The investigation and its results also occupy context needed for the actual task.
If the divergence goes unnoticed, the operator may have to monitor the work and intervene personally.

These costs explain the policy; the executor need not estimate them to decide when to ask.
“Avoid potentially unnecessary work” gives little guidance to an agent that already considers its plan necessary.
“Ask if the assignment is ambiguous” also misses cases where the instructions are clear but the executor silently adopts another goal or method.

### Authority at the current stage

The overall goal explains what the work should eventually achieve.
The assignment determines which part belongs to this executor now.
A summary can preserve the goal while omitting a stopping point or a decision reserved to someone else.

For example, the supervisor may need evidence that a problem exists before deciding how to resolve it.
Even a correct solution delivered alongside the evidence can be premature:
the supervisor loses the chance to check the premise or choose another approach before the work is done.
Accepting the solution later does not mean the executor had permission to start it earlier.

The same distinction applies to responsibilities that span stages.
The final result may require independent review while the supervisor retains responsibility for arranging it.
If a standing requirement appears to conflict with that division of work,
the executor [raises the conflict](instruction-layers.md#decisions-and-delegated-authority) with the supervisor.
Clarifying who must arrange the review avoids both duplicating it and silently omitting a required check.

### Checking scope and approach

The executor checks the planned outcome, affected areas and verification method against the [current stage](#authority-at-the-current-stage), even when confident.
The executor's own plan can already contain a mistaken assumption.
Measuring progress against that plan alone can make work on the wrong objective look successful.

The comparison matters at the start and whenever the plan changes.
For example, a measurement may expose a constraint that the proposed approach cannot meet.
The executor can report the conflict and ask for a decision without first developing a solution.
It can suggest an alternative, but estimating or prototyping it may already be a separate investigation,
even if the work leaves the final deliverable untouched.

| Question | How the work can diverge | Why the distinction matters |
| --- | --- | --- |
| What result is due, and for how long? | Evidence needed for a current decision becomes a permanent capability. | Preventing future problems may be useful, but it adds an objective and a commitment to maintain the result. |
| What else would change or become dependent on this work? | A local need leads to a change in a shared contract or in behavior outside the assignment. | The original result may be correct while unrelated consumers inherit new assumptions or costs. |
| What would the proposed verification actually establish? | An indirect signal replaces the agreed observation, or the conditions of the check change to prove a second property. | A passing result can answer a different question. Agreement in one case does not establish that the methods are equivalent. |

A broad check required for final acceptance is not automatically part of the current stage.
Running it early can introduce unrelated failures that draw the executor away from the assigned question.
It may also leave that question unanswered: more passing cases cannot show whether a check would detect a particular violation.

Even an intentional failure can test the wrong distinction.
Suppose the assignment calls for detecting “mismatched results.”
Removing a result can show that a check detects the wrong count.
Swapping two distinct results preserves the count and tests whether the check detects a result assigned to the wrong input.
The agreed examples may settle which mismatch matters.
If the intended distinction remains unclear, the executor asks the supervisor before choosing a test.

The scope of the result, the scope of verification and the division of responsibility can differ.
An assignment can cover many cases while requiring the executor to verify only a specified subset directly.
It can also require broad evidence without authorizing a permanent change.
If the brief leaves that division unclear, asking who owns the remaining work helps prevent omissions and duplicate effort.

“Which requirement would go unmet or unverified without this step?” can expose a gap, but the answer does not decide what to do.
A necessary step may be outside the executor's authority.
An optional idea may save work or produce a better result.
Discarding the idea would deprive the supervisor of that choice.
Fully developing it before asking would incur the very cost the supervisor might have declined.
This is why proposing a change and pursuing it have different authorization requirements.

### Research permission and clarification

Uncertainty about a technical fact is often the subject of the assignment.
Uncertainty about the intended result, ownership or permission calls for the supervisor's judgment.
The same investigation can be explicitly assigned in one case and a separate, unrequested line of research in another.
Relevance to the wider goal does not establish permission.

| Situation | Response and reason |
| --- | --- |
| The assignment explicitly asks the executor to resolve a technical question. | Investigate within the agreed limits. Not knowing the answer at the outset is not a reason to send the question back. |
| The executor wants to pursue research the assignment did not explicitly request. | Ask for permission first, even if the research seems useful and the tools are available. |
| Following the instructions produces an error or an unexpected result. | Ask for clarification. The supervisor may correct a premise or supply missing information immediately. No independent fix or repeat attempt is required before asking. |
| The agreed method is clear and applicable. | Follow it. A different method is a proposal, not a substitute justified by confidence in its success. |
| A change to the agreed scope or approach would help. | Explain what would change and why. Obtain approval before pursuing the alternative, including research or design work on it. |
| It is unclear whether a step is needed or authorized. | Ask the supervisor and wait for clarification before that step. A preference for asking would leave the executor free to proceed on the very assumption that needs resolving. |

A finding that answers the assigned question is distinct from an error in carrying out the instructions.
If the finding contradicts a premise that further work depends on, the executor raises the contradiction before proceeding with that work.
Conversely, a failure that prevents the intended observation leaves an evidence gap.
It does not establish that the behavior under examination failed, that the prescribed method is unsuitable or that the executor exceeded its scope.
Being able to imagine a workaround does not remove the obligation to clarify an error or unexpected result.

### What a decision changes

A useful question identifies the decision that would change the next step.
For example, “Does this assignment require an ongoing commitment, or only evidence for the current decision?”
This gives the supervisor a choice without requiring either agent to develop both alternatives.

An anticipated obstacle is a reason to raise a concern, not evidence that the prescribed approach failed.
A later obstacle cannot retroactively justify an earlier departure.
Likewise, a later requirement changes the assignment going forward; it does not prove an earlier omission.

The reply must resolve the relevant question within the [supervisor's authority](instruction-layers.md#decisions-and-delegated-authority).
Silence, a delivery acknowledgement or a [status update](#why-a-status-update-is-not-a-stage-result) cannot supply approval.
The decision covers the agreed change, not adjacent work or decisions reserved to the operator.
The wait concerns the dependent step; it does not create an approval round for every implementation detail or progress report.

An executor still makes [implementation decisions within the agreed design](../../agent/AGENTS.md#working-style) independently.
The brief need not list every step.
A more efficient way to meet the same obligations can be an ordinary implementation choice when the method is open.
The same choice requires agreement when it replaces a prescribed approach.

The amount of work is a poor measure of scope.
A small change can alter an agreed constraint, while a maintainable solution can take more effort than a shortcut.
Keeping the assignment focused gives no reason to compromise the architecture or the quality of the evidence.

### Progress and stopping points

The supervisor [sets the stopping points](#stages-in-long-delegations) so that each result can inform the next decision.
The executor reports progress as agreed and returns the result at each stop.
These exchanges serve different purposes:

- **Progress:** an update while work is underway can expose a mistaken assumption before the executor invests further effort.
  The assignment may call for updates at intervals or on specific events.
  No single interval suits every assignment.
  A routine update requires no reply before already authorized work continues.
  A question that needs clarification goes to the supervisor when it arises, not at the next scheduled update.
- **Handoff:** at an agreed stop, the executor returns what it established, the evidence the supervisor can inspect and any gaps.
  Silence alone cannot tell the supervisor whether the executor finished, got stuck or is waiting for a decision.
  Continuing past the stop deprives the supervisor of the opportunity to make that decision.

For example, all completed checks may pass while a required condition never occurred.
“All checks passed” hides that gap.
“The ordinary case passed; the exceptional case never occurred” identifies what remains unverified.
The supporting observations let the supervisor assess the result and decide what to do next.
Reporting a gap does not turn an incomplete stage into a completed one or authorize the executor to abandon remaining assigned work.

“Report the result and continue” and “return the result for inspection before continuing” both require a report.
Only the second makes the next step depend on the supervisor's decision.

## Run timeouts and continuation

The [primary profile](../../agent/APPEND_SYSTEM.md#delegation) owns the continuation decision and revised budget requirement.
The [recovery procedure](../../agent/skills/ck-delegation/references/orchestration.md#failure-or-interruption) helps distinguish an expired wait from a run deadline or a failure elsewhere.

### Problem and motivation

A delegated task can outlast its assigned runtime while still making useful progress. If the parent interprets that timeout as evidence that the subagent mechanism is broken, it may abandon delegation, take over unfinished work unnecessarily, or restart without using the child's accumulated context.

This confuses an exhausted time budget with a technical failure. Increasing the default timeout can reduce interruptions, but it does not correct the inference: the same mistake remains possible when the longer deadline expires.

### Rationale for the rule

In pi-subagents 0.91.0 the [background runner](../../agent/npm/node_modules/pi-subagents/src/runs/background/subagent-runner.js) can mark a run `failed` when its deadline expires.
That status says the run did not finish successfully, not why the work took so long.
An expired [wait](../../agent/npm/node_modules/pi-subagents/src/runs/background/subagent-wait.js) can leave the child running.
Timeouts in a tool or model request and failures during setup also need separate diagnosis.

The parent compares completed work and partial results with what remains.
If the child made no useful progress, the parent investigates why rather than repeatedly extending the deadline.
If the time budget was underestimated, the parent specifies a revised `timeoutMs` when resuming the child.
The new budget covers the remaining work and checks instead of relying on defaults.

The parent identifies the child's latest run, then the runtime checks whether it can resume that run.
Each successful [resume](../../agent/npm/node_modules/pi-subagents/docs/tool-reference.md#subagent_resume) continues the saved conversation under a new run ID.
If resuming run A creates run B, the next request uses B, not A or the ID of another child that finished more recently.
If the runtime refuses to resume B, the rule does not authorize falling back to A.

### Scope

The rule concerns interpretation and recovery after a run timeout. It neither prescribes a fixed duration nor changes timeout configuration. Existing delegation authority and task boundaries still apply; a timeout alone does not invalidate the chosen delegation approach.

## Tool-output handoffs

### Authoritative instruction

The [primary profile](../../agent/APPEND_SYSTEM.md#delegation) owns the standing handoff rule.
Even a precise assignment can leave a child unable to inspect the evidence it needs.
The separate handoff rule concerns what the receiving child can actually read, not just what the parent can locate.
It grants neither delegation authority nor new tools.

### Problem and motivation

A tool result available to one session is not automatically an input to another. A path returned by the tool can identify session-private storage rather than a file the receiving agent can read. A shared working directory and a parent-child relationship do not themselves transfer access.

AFT's protected bash-task store illustrates this boundary: its ordinary output-read exception is tied to the native session that owns the task. A fresh AFT-backed child can therefore be refused the parent's stdout even when both sessions use the same project directory. Ordinary task reports can remain readable, and a child using native Pi readers has a different access path. The restriction is not evidence that every subagent is unable to read every tool result or external file.

### Rationale and scope

Short output needs no file. An existing readable report needs no duplicate; a dedicated handoff artifact is useful when required evidence otherwise exists only in session-private output. Keep the underlying tool-managed records in their established location rather than mirroring the tool store.

The assignment determines the evidence boundary. A summary or excerpt can be sufficient for a bounded question, but it does not satisfy a request to inspect the complete original output. In that case the handoff preserves the full output unchanged; selecting only favorable lines would prevent the reviewer from looking for omitted contradictions. A recorded digest does not replace access to the bytes needed to verify it, nor does an exported file itself prove that it is identical to the origin.

Existing destination, disclosure and copying constraints still apply. If they prevent a required handoff, surface that conflict rather than silently weakening the review or bypassing the access policy. A child missing required evidence reports the gap to its parent within its existing authority; a read-only role does not acquire permission to create the artifact, rerun commands or change tools.

### Failure cases without the rule

| Handoff assumption | Possible consequence |
| --- | --- |
| A private stdout path is sufficient because parent and child share a project. | The child reaches an access refusal instead of the evidence; escalation and re-export interrupt the review. |
| A path readable by one role is readable by every role. | Different tool implementations are mistaken for a universal access contract; a reported limitation may go untested. |
| A parent's selected observations replace requested full output. | Omitted failures or contradictions cannot be inspected independently, while the review may appear more complete than it is. |
| A blocked read is an instruction to retry through other readers or widen permissions. | An evidence-transfer problem becomes an unauthorized change to the protection boundary. |

### Evidence and limits

Native tool-managed output retains its own expiry rules. A handoff artifact in task storage follows the [task-storage lifetime](task-workspaces.md#storage-lifetime-and-durable-artifacts); accessibility during the task is not a post-completion retention guarantee.

A motivating incident recorded one AFT-backed `grep` refusal. The paired native-reader child did not attempt stdout, so its asserted inability was not a second demonstrated denial. The exact historical AFT build was not pinned.

The mechanism is source-confirmed in [AFT v0.64.0's private-store floor](https://github.com/cortexkit/aft/blob/v0.64.0/crates/aft/src/access_policy.rs#L647-L815) and [session-owned artifact checks](https://github.com/cortexkit/aft/blob/v0.64.0/crates/aft/src/bash_background/registry.rs#L2202-L2309), with the same relevant ownership boundary inspected in v0.63.5. This is a workflow rule, not an AFT permission grant or a promise that every chosen artifact path is readable. Tool/backend changes require separate authorization.
