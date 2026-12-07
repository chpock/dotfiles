# ck-deslop

The `deslop` skill uses [deslop-please](https://github.com/deterministic-machines/deslop-please) to review a workspace's architecture or refactor the problems it reports while preserving intended behavior.
The same workflow applies to Python, TypeScript/JavaScript, Go, Rust, and workspaces that mix supported languages.

## Using it in Pi

The `deslop-please` executable must be available on `PATH` in the workspace environment.
The skill lives in `ck-deslop/`; its name in Pi is `deslop`.
Ask Pi for an architectural review or refactor, or invoke the skill explicitly:

- **Review:** `/skill:deslop Review this workspace and propose fixes without editing files.`
- **Refactor:** `/skill:deslop Refactor the reported problems in this workspace without changing its behavior.`

## From scan to fix

### 1. Run the linter

From each relevant workspace root, run the scan as your first `deslop-please` command: `deslop-please --json`, adding `--allow` as described below.
Pass the designated allow file with `--allow <path>`; otherwise add `--allow .deslop-please.allow` if that file exists at the root.
The default scan covers the supported languages detected there.
If the task requires configurations that select different code, each needs its own run.

| Initial scan result | What happens |
| --- | --- |
| All required runs exit `0`, with `ok: true` and no diagnostics | Report no unsuppressed findings for the checked scope and stop. No further skill reading, edits or tests are needed. |
| At least one run exits `1` with `ok: false` and diagnostics; all required runs are usable | Open [the refactoring workflow](refactor.md) and analyze the findings. |
| A required configuration was not scanned, a run failed (including exit `2`), or its status and JSON do not give a usable, consistent result | Report what failed or was not covered and stop before editing. |

### 2. Group findings by the change they need

The agent keeps the full JSON and considers every entry in `diagnostics` before editing.
`count` is the length of that array after exclusions.
Each entry has a check name (`lint`), identifier (`key`), description (`message`), location (`file`, `line`) and supporting details (`notes`).
The key is not necessarily a path, the location can be `null`, and the notes may be empty or mention only some uses; the agent traces the actual definitions and uses in the code.
See the [JSON field reference](refactor.md#json-report).

Different lints can belong to one group when a single design change is the right fix for them.
For example, a long parser file contains decoder logic, and several decoder files already sit beside it in a crowded directory.
Extracting that logic into a decoder submodule and moving those files into it can address both `long-file` and `wide-directory` in one change.
A finding that needs its own fix forms a group of one.
The agent starts with the group with the greatest architectural impact or the largest independent group.

### 3. Choose the change

The design criterion comes from John Ousterhout's *A Philosophy of Software Design*: deep modules offer narrow interfaces.
The practical question is what a caller or maintainer would no longer need to know.
If queue callers index a buffer and advance its head, an operation that removes and returns the next item hides both details.
A getter that returns the same buffer leaves the callers with the same job.

For a review, the agent reports findings and proposed fixes without editing.
For a refactor that restructures modules or changes a contract used by other code, the agent shows the dependencies in a small before-and-after diagram and states what behavior will stay the same.
It obtains agreement before implementing that design, unless it is already approved.

### 4. Verify and repeat

After fixing a group, the agent checks the affected behavior and repeats the full original scan in each required workspace and configuration, with the same allow file.
It groups the *new* results: breaking a `tangle`, for example, can expose a `field-leak` that previously counted as internal.
It continues until no in-scope findings remain except those you explicitly retain.
If only blocked work remains, it reports an incomplete result and what would unblock it.
After code changes, it runs the applicable build and regression tests for the affected behavior.
The final report states what was checked, what changed for callers or maintainers, any retained findings, and any failed or unrun checks.
Commits, pushes and pull requests require separate authorization.

## Exceptions belong to the operator

If a fix would make the design worse, the agent explains the trade-off and leaves the finding open for your decision.
Only an explicit request authorizes creating or changing an allow file.
The agreed checks stay in effect: `--ignore` would hide every finding from a rule, not just the one you chose to retain.
A retained finding that still appears in the report is not a clean scan.

`allow_path` is present only with `--allow` and identifies the file used.
Even on a clean scan, the agent reports a positive `fixed_allowed` as the number of entries for checked rules that matched no finding **in this run**, not the number of fixes.
Confirmed obsolete entries can be removed individually.
`deslop-please --update-allow .deslop-please.allow` is a separate command, used without `--json` or `--allow`: it **replaces the entire file** with all findings for the selected scope, configuration and rules.
That includes previously unallowed findings and drops entries seen only in other runs.

## Where the instructions live

[SKILL.md](SKILL.md) tells the agent how to run the scan and handle the result.
Only findings lead to [refactor.md](refactor.md); for each distinct `lint` in the selected group, the agent reads the corresponding `lints/<lint>.md`.
Each card explains what the check measures, where to look in the code, and how to tell a real fix from one that only clears the warning.
If a reported lint has no card, the agent keeps the finding and checks its meaning before proposing a fix.
This README is not an extra step in a scan.

| Lint card | What it reports |
| --- | --- |
| [module-cycle](lints/module-cycle.md) | Sibling modules use one another's definitions in a circle. |
| [tangle](lints/tangle.md) | A cycle between definitions is written across modules, or has more than seven members even in one module. |
| [field-leak](lints/field-leak.md) | Outside code works on the stored fields of a type that otherwise manages its own state. |
| [shallow-module](lints/shallow-module.md) | Callers use a long list of operations and the boundary shows at least as many functions as it hides. |
| [wide-directory](lints/wide-directory.md) | A directory has more than 15 counted entries: source files and child directories containing source. |
| [long-file](lints/long-file.md) | A source file exceeds 2,000 lines. |
| [time-in-test](lints/time-in-test.md) | A test or test helper reads the real clock or waits for time to pass. |
