# Refactor a group of findings

## JSON report

**One run:** `diagnostics` lists the findings left after exclusions; `count` is its length, and `ok` is `true` when the list is empty.
`fixed_allowed` counts entries in the allow file for checked rules that matched no finding in this run, not confirmed fixes.
`allow_path` gives the file's path and appears only with `--allow`.

**One finding (`diagnostics[]`):** `lint` names the check, `key` identifies the finding, and `message` describes it.
`file` and `line` give its reported location or are both `null` if none is known.
`notes` is an array of strings with supporting details, such as which references form a cycle; it can be empty.

## Find one design problem

Before editing, account for every entry in the `diagnostics` array of each agreed run.
Group findings that are best fixed together by one design change, even if different lints report different symptoms.
Treat a finding that is best fixed on its own as a group of one.
Start with the group whose design has the greatest architectural impact, or the largest independent group.

For each distinct `lint` in the selected group, read `lints/<lint>.md` relative to this skill directory, substituting the exact JSON name.
Use the key as printed; it is not necessarily a file path.
`file` and `line` may be null or point to just one site; `notes` can abbreviate a longer list.
Trace the definitions and their uses in the source, including omitted uses affected by the proposed change.
If there is no card for a reported lint, keep the finding visible and verify its meaning before proposing a fix.

## Choose the change before making it

Aim for **deep modules with narrow interfaces** (*A Philosophy of Software Design*): callers should be able to do their job without learning how the module does its own.
Show the problem at a real caller, test or navigation path: what must someone know today, who should own that decision, and what will they no longer need to know afterward?
Use the project's own terms to name each module's responsibility, the direction of each dependency, and the operations callers actually need.
Check the behavior against existing uses, tests and published contracts; callers outside this workspace may not appear in the report.
Compare plausible designs on the same example and choose the one that removes the architectural cause.
Do not substitute a smaller or safer workaround for the necessary change, even if it clears the finding.

Before a nonlocal change, show the operator a small **before → after** diagram of ownership and dependencies and name the behavior that stays the same.
Get agreement before restructuring unless the proposed design is already approved.
Moving responsibility between modules, splitting or merging modules, or changing a public name, a module path used by other code, or a cross-component contract is nonlocal even if the diff is small.

Include the updates that callers, tests and tools need in the proposed refactor.
Disregard implementation effort when choosing a design or recommending an exception.
To recommend retaining a finding, show what would be worse after the best plausible refactor or which agreed constraint it would violate.
For example, identify a rule that would be scattered across modules, code that would become harder to follow, or extra work the refactor would introduce on a performance-critical path.
Only the operator decides on an exception.
Leave the finding open pending that decision; do not suppress it to finish the group.

For a review-only request, cover all requested groups with findings and proposals, then stop without editing.

## Verify and regroup

For a refactoring request, implement the change for the selected group.
Check the representative caller, test or navigation path again: did the dependency disappear or just move?
Run the affected behavior checks and repeat the full original lint command for each required workspace/configuration, with the same scope and allow file.
Compare the actual uses, not just counts or keys: a move can rename a finding, and breaking a `tangle` can expose a `field-leak` that used to count as internal.
Finish the group before moving to the next unless it is blocked; regroup using the current report.
Continue until fresh runs show no in-scope findings other than those the operator explicitly chose to retain.
If only blocked work remains, report an incomplete result and name what would unblock it.

After code changes, run the repository's regression tests for the affected behavior and the applicable build if the project has one.
Report the scope checked, what changed for callers or maintainers, remaining findings and operator decisions, and any failed or unrun checks.
Call a run clean only when it actually reports no unsuppressed findings; an accepted exception still present in the output is not a clean run.
Use the repository's normal handoff process; commit, push or open a pull request only when explicitly authorized.
