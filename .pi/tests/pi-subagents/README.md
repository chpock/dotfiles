# Offline Pi subagent regression checks

Run this opt-in suite after changing Pi, pi-subagents, the shared child extensions, or role and instruction settings.
It checks the local policy described in [pi-subagents configuration](../../docs/pi-subagents.md) without sending a model request.

## Run

```sh
cd "$HOME/.pi"
sh tests/pi-subagents/run                       # full suite
sh tests/pi-subagents/run inventory             # role discovery and preflight only
sh tests/pi-subagents/run worker researcher     # inventory, then selected runtime cases
sh tests/pi-subagents/run --isolation-only      # sandbox and teardown checks only
```

The full suite checks discovery and preflight for all nine roles, then assembles `reviewer`, `worker`, `delegate`, `researcher`, and `oracle` in separate sandboxes.
You can name any of these five runtime cases for a focused run.
Normal runs print the scope and selected versions, followed by case reports in JSON, and stop at the first case that is not `pass`.
An `Unavailable:` message can appear instead of a case report if the setup or runner fails before it can produce one.
Use a full run after diagnosing a change; a partial pass does not cover omitted cases.

The suite uses the following exit codes; an external interruption is not a suite result.

| Exit | Meaning |
| --- | --- |
| `0` | All checks in the requested scope passed. For `--isolation-only`, the success, deliberate error, and timeout probes all behaved as expected and their namespaces were removed. |
| `1` | The invocation or required evidence was unavailable: for example, unsupported inputs, an incompatible runtime interface, a missing observation, timeout, cleanup failure, or unaccounted stderr. |
| `2` | A case reported `violation`: the observed result disagreed with the local policy. The report names the phase and differences. This does not by itself establish an upstream defect. |

## Supported local installation

Use the physical managed `~/.pi` directory on Linux with working user namespaces and `/usr/bin/bwrap`.
The launcher uses the installed managed Node when present, otherwise a supported system Node in `/usr/bin`.
It selects the installed Pi release and uses local npm packages; it does not install anything.
Before discovery, `/usr/bin/npm` must report the system default `/usr/lib/node_modules` inside the clean sandbox.
The launcher does not run npm on the host, and refuses npm executable and prefix environment overrides and project or global npm config files in the supported locations.
The suite never reads or mounts the user's `~/.npmrc`.
Reports mark its prefix as `unobserved`; a pass does not establish discovery parity for a user-configured npm root.
After changing an npm prefix, use `subagent_agents` in live Pi to verify the effective role origins.
The supported local discovery inputs also include `/w/projects/pi-toolview/package.json`.
Extra discovery roots or overrides, unsupported links and nested project boundaries in admitted discovery trees, and unsupported project or legacy AFT configuration are refused rather than silently omitted.
Skill projection includes nonhidden Markdown files directly in admitted skill roots and nested `SKILL.md` files.

Runtime cases use the same logical home and working directory in a private filesystem and process namespace with no network route.
The launcher admits local settings and discovery resources as limited read-only inputs and writes generated state only in the sandbox.
It does not mount live sessions, credential stores, host sockets, MCP server configuration, or existing indexes.
There is no fallback to running a case outside the sandbox.

For AFT, a separate isolated step reads the selected user `cortexkit/aft.jsonc` under `$XDG_CONFIG_HOME` or `~/.config`.
The runtime receives only registration inputs: `disabled_tools` and the Bash boolean or `bash.background`, including the Pi override under `harnesses.pi`.
It distinguishes an absent file, an omitted key, and an explicit empty list.
The installed AFT extension applies its own defaults and overrides; this is not a check of the complete AFT configuration.

## What a pass establishes

Discovery identifies the effective role definitions and their origins within the supported inputs.
Preflight resolves the launch policy against local model metadata, including reviewer inheritance from two different synthetic parent identities.
Preflight also checks that the effective pi-subagents permission rules allow the required tools without approval.
For `worker` and `delegate`, capture verifies the actual `aft_move` and `aft_delete` handlers exist without calling either tool.
Only the five named runtime cases assemble child sessions.
They observe instruction routing, skill catalogs, registered tool origins, active and callable tools, and tool declarations in the first normalized request.
The observer stops before provider code without issuing a model-selected tool call.

`delegate` checks the append route.
`researcher` invokes only the local `web_enable` loader after checking the effective permission rules, then checks the resulting grants.
`oracle` opens a synthetic Pi branch and checks retention of the prior turn, routing of the child's own instructions, and the distinction between inherited declarations and executable grants.
The suite does not check a later Web turn, tool backend readiness, MCP or supervisor exchanges, provider encoding or account access, detached runner parity, or model behavior.
It does not compare against live discovery beyond the admitted inputs; use `subagent_agents` in Pi to inspect live role origins separately.

## Diagnose a change

1. Start with the reported versions, case, phase, and named differences.
   For setup or teardown failures, start with `--isolation-only`.
   For an origin or resolved permission difference, run `inventory` and compare the winner and preflight output with the configured role and documented policy.
2. If preflight passes but a runtime case fails, rerun that case.
   Compare registrations and their origins, active and callable sets, and request declarations separately.
   AFT may omit a tool at registration even if the role allows it.
   A Web tool can be registered but deliberately inactive, and a fork can declare a parent tool without granting execution.
3. For `unavailable`, check the installed interfaces and the scenario prerequisites before changing the test.
   A model without the required deferred-Web capabilities does not establish the deferred case.
   The adapter recognizes a known fork-only preflight diagnostic and a known AFT stderr notice; neither is required.
   A new diagnostic is not safe to ignore just because it uses a familiar code or prefix.
   Use the installed source to determine what it means; the report does not echo unaccounted stderr or dump requests.
4. Change `policy.mjs` only when the intended role policy changes.
   If an installed interface changes but the requirement remains, update the observation in `adapter.mjs` or the relevant isolation code and show that the affected check still rejects the corresponding failure.
   Do not weaken a check to match a new baseline.
   Rerun the full suite after resolving the difference.
