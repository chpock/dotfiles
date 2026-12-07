---
name: deslop
description: Use deslop-please when asked to deslop a codebase, review its architecture or module design, or refactor reported problems without changing intended behavior.
---

# Check the workspace

From each relevant workspace root, run the scan as your first `deslop-please` command: `deslop-please --json`, adding `--allow` as described below.
Keep the default language selection (all supported languages detected in that workspace) unless the task calls for a subset.
If the configuration changes which code is analyzed, check each required configuration.
Pass that workspace's designated allow file with `--allow <path>`; otherwise use `--allow .deslop-please.allow` if the file exists at its root.
Create or change an allow file only at the operator's explicit request.
Do not add `--ignore` to clear findings.

Keep each command's exit status and complete JSON; capture large reports before displaying a summary.
If `fixed_allowed` is positive, report how many allow entries did not match **in that run**, not how many were fixed.
The operator can remove confirmed obsolete entries individually.
Suggest `deslop-please --update-allow .deslop-please.allow` (without `--json` or `--allow`) only if the operator wants to replace the entire file with all current findings for the selected scope, configuration and rules.
The replacement includes findings that were not previously allowed and drops entries seen only in other runs.

- **Incomplete or failed check** (a required configuration was not covered, exit `2` or another unexpected status, missing JSON, or a status/report mismatch): report the coverage gap or the failed command and error; stop before editing.
- **All required runs exited `0`** (`ok: true`, no diagnostics): report no unsuppressed findings for the scope, configuration and allow file used.
  Stop here; this check needs no edits, tests or further skill reading.
- **At least one usable run exited `1`** (`ok: false`, with diagnostics) and the rest are usable: read [refactor.md](refactor.md) to address the findings together.
