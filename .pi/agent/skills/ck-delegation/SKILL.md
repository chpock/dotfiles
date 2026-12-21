---
name: ck-delegation
description: Primary agent only. Use for subagent selection, assignments, coordination, recovery and acceptance.
---

# Delegation

## Choose the work

Identify the result a child could return and what you would do differently with it.
When delegation is neither requested nor required, weigh that benefit against the cost of briefing, waiting, checking and integrating the result.
In that case, work directly if the overhead outweighs the benefit on a trivial task or the handoff would repeat most of the work without independent value.

Choose the smallest assignment that answers the question or delivers a checkable change.
If an unresolved decision controls the implementation, seek the evidence needed to settle it rather than asking a writer to choose implicitly.
Select the role by its current description and capabilities. Look up unfamiliar roles with the available delegation tools.
Check that the role can access the inputs, perform the assigned actions and return the required evidence.
For a long assignment, identify the first result that could change the next step and make it the stopping point.

For multiple children, dependent stages, independent review or recovery after a timeout, failure or interruption, read the relevant sections of [orchestration.md](references/orchestration.md) before acting.

## Brief the child

Write for a reader who has not seen the conversation.
Include what matters for this assignment, in the task or in accessible material you point to directly:

- **Outcome:** the question to answer or behavior to change, and the result you need back.
- **Starting point:** working directory, target state (such as an uncommitted diff or a revision range), relevant files, sources and earlier decisions.
  Distinguish approved constraints from hypotheses to check.
- **Authority:** what the child may inspect or change, what must stay untouched, and which uncertainty or blocker requires it to stop and ask.
- **Acceptance:** what would demonstrate success, how to check it, and what evidence, limitations and deliverables to return.
  Identify who will run checks outside the child's capabilities.

For required tool output, include short results directly.
For larger inputs, reuse an accessible report or provide a readable handoff artifact under the applicable storage and disclosure rules.
If those rules prevent the required handoff, surface the conflict rather than substituting a summary.

Specify the necessary constraints and leave implementation choices within them to the child.
Before dispatch, ask: could the child satisfy this wording yet violate a known decision or leave the key claim unverified?
Close that gap before launching.

## Accept the result

Compare the actual output and any changes with the assignment, including exclusions.
Check that the evidence covers the requested behavior on the intended state.
Inspect beyond cited locations when omissions or indirect effects could change the conclusion.

Separate a missing proof from a failed requirement.
Obtain the missing evidence or correct the defect within scope; keep unresolved parts explicit and block only work that depends on them.
Use the verified result in the parent task and check the integrated outcome before claiming completion.
