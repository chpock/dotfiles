# Coordinating delegated work

## Multiple children

For each assignment, identify the question, the evidence or change it owns, and how its result will be used.
Parallelize work that can start from the same known state without relying on a sibling's unfinished output.
Keep coupled changes together when dividing them would force separate writers to negotiate the same decision.

For complementary checks, give each child a distinct failure mode or evidence source.
For independent opinions on the same question, supply the same relevant primary evidence without giving either agent the other's verdict.
Make the purpose of the overlap explicit in the briefs.

Before concurrent edits, assign exclusive ownership of each affected component or contract and isolate writers in separate working directories.
Include the parent and any shared mutable resources, such as a generated file outside both checkouts.
Serialize conflicting work when isolation is unavailable.
Agree on shared interfaces and identify who will combine the changes before writers start.

## Dependent stages

Identify which result unlocks each next step and what would invalidate it.
Pass forward the verified output, its source state, relevant decisions and remaining limits.
If a later step needs the actual changes, make sure they are present in its working copy; a report from another checkout is insufficient.

After integration, check the shared behavior that no individual assignment could establish.
If an input or decision changed, revisit the dependent conclusions and checks that relied on it.

## Review and correction

For independent review, start with fresh context and give the reviewer the original requirements, allowed deviations and exact work to inspect.
Ask for evidence that distinguishes a concrete defect from an optional improvement, including what was not inspected.

Apply the standing review rules before sending work back.
Give the writer the accepted defects, expected behavior and evidence needed to close them.
For a follow-up review, identify the earlier findings, the changes since review and the behavior those changes could also affect.
Expand the review when the fix invalidates a broader assumption.

End the loop when required checks and review are satisfied and no required fix remains.
Pause when further work needs a decision or would exceed an agreed limit.
Report unmet requirements separately from optional work.

## Failure or interruption

Establish what happened before choosing a recovery action:

- **Launch refused or runner never started:** identify the rejected input or missing prerequisite.
  Confirm no work ran before retrying under the runtime's guidance.
- **Execution started or state uncertain:** inspect run status, the working copy, artifacts and any external effects.
  Preserve partial work and distinguish it from pre-existing changes.
  Confirm the previous writer has stopped before assigning its files again.
- **Timeout:** distinguish an expired wait while work continues from a run deadline, a tool timeout or a provider error.
  For a run deadline, compare completed work with what remains. Resolve blockers instead of repeatedly extending the budget.
  When more time is justified, size the new budget for the remaining work and checks.
- **Provider, model or tool unavailable:** report the exact failure and affected work.
  A failure does not authorize another model, broader permissions or a different execution mechanism.

For a live child, clarify the blocker in place.
If the child is no longer running, prefer an eligible continuation when its history still applies, subject to role-specific rules.
When a fresh assignment is appropriate, give it the verified partial state and remaining work, including actions that must not be repeated.
If ownership or side effects remain uncertain, pause the affected work and report what would resolve the uncertainty.
