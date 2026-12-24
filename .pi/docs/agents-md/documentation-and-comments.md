# Subject-focused documentation and code comments

## Purpose

Code comments are part of the project's documentation. They preserve the knowledge a maintainer would otherwise have to reconstruct to understand or safely change the code. Both comments and project documentation must make sense to readers who did not participate in the development conversation.

Two adjacent rules in the global [`AGENTS.md`, Code and validation](../../agent/AGENTS.md#code-and-validation) address different failures. The first determines [when an explanation is needed in the code](#writing-code-comments) and how to keep it useful. The second [separates knowledge of the subject from narration of the task](#the-governing-distinction). Both rules are self-contained; this guide explains their rationale and examples.

## Problem and motivation

An agent uses conversation to explain its actions, report progress, negotiate decisions and tell the operator what remains to be done. Those are useful communication functions, but they do not automatically belong in the code or project documentation produced during the task.

The failure occurs when that conversational frame carries into a maintained artifact. A configuration reference becomes a completion message, a code comment narrates a review exchange, or a design explanation attributes a choice to a request instead of explaining the requirement or constraint it serves.

Typical symptoms include:

- Narration of the current task: “We added this setting” or “The implementation now uses the new parser.”
- Operator attribution: “This is enabled because the operator asked for it.”
- Progress and acceptance statements: “Phase two is complete,” “The review finding is fixed,” or “All checks passed.”
- Task-specific follow-ups: “You still need to reload after our change.”
- References to missing conversational context: “As discussed above” when the discussion exists only in the chat.

These passages age with the task rather than with the system. They can imply that an operation remains outstanding after it has been performed, obscure the actual reason for a constraint, and leave future readers unable to distinguish current behavior from a temporary step in implementation. Passive voice does not solve the problem: “The setting was added as requested” is still a task narrative.

## The governing distinction

The distinction is **subject description versus task-execution narration**, not formal versus conversational prose.

A sentence belongs in a maintained artifact when it helps the intended reader understand or use that artifact's subject. A sentence belongs in a task update or report when it explains what the agent did on the current assignment, what the operator said, what stage is complete, or what that operator still needs to do for this particular change.

| Information | Appropriate destination |
| --- | --- |
| A component's purpose, behavior, interface, invariant or limitation | Relevant code documentation or project guide |
| A mechanism, interaction or design constraint that a maintainer cannot readily infer | A comment where the reader needs that knowledge; a design record can carry the wider rationale |
| A setting's effect, omission behavior, scope or operational requirement | Its configuration reference or relevant operating procedure |
| A requirement or material trade-off underlying a design choice | The relevant design document or decision record |
| The agent's edits, task progress, review disposition or checks performed | Operator communication or a task report |
| A one-time action still needed from the operator to finish the assignment | Operator communication or a task handoff/report |
| A versioned product change, compatibility boundary or migration | Changelog, release notes or migration documentation, according to the artifact's purpose |

Task reports are a separate artifact category, even though they may also use Markdown. This rule distinguishes content and audience; it does not select filesystem destinations. The separate [task-workspace policy](task-workspaces.md#destination-precedence) determines where an otherwise-unassigned report goes, while explicit and legitimate predefined destinations remain authoritative.

## Writing code comments

### What a maintainer would have to reconstruct

The author has just traced the calls, worked through the algorithm and evaluated alternatives. That knowledge can make the result seem obvious. A maintainer opening the file later, including the same author, may see only a series of individually clear operations.

Ask: **What would the reader have to work out again to understand or safely change this code?** A fact can be recoverable from the source and still take considerable effort to reconstruct. A reader might have to simulate a sequence of operations, follow calls across several files or rediscover why an attractive optimization would change behavior.

“Comment only when the reason is non-obvious” permits silence even when an explanation is missing. It also leaves out mechanisms that are hard to follow even when the reasons for using them are obvious. “Add comments wherever” makes an explanation necessary in each such case. The aim is to close gaps in understanding, not to reach a comment count or annotate every function.

### Explain the mechanism at the level the reader needs

An interface comment tells a caller what to expect without having to read the implementation. It can describe purpose, inputs, results, errors or usage. An implementation comment helps the person working on the mechanism itself. One overview before a block can explain how its steps fit together more clearly than a note on each statement.

Consider two examples from [Salvatore Sanfilippo's discussion of Redis comments](https://antirez.com/news/124), both from revision `32e0d237`:

- **How it works.** In [`luaSortArray`](https://github.com/redis/redis/blob/32e0d237/src/scripting.c), comments show the Lua stack at intermediate steps. The reader can see which value a negative stack index selects without replaying every preceding call. Rephrasing each push or pop would leave that work to the reader.
- **Why the order matters.** In [`activeExpireCycle`](https://github.com/redis/redis/blob/32e0d237/src/expire.c), `current_db++` needs no translation. The comment explains that advancing the cursor before processing the current database lets the next call start with the next database even if the current one uses up the time budget.

“Explain why, not what” guards against paraphrasing statements but misses the first example. Clear names and structure help readers follow the operations. They do not necessarily reveal the state those operations produce together or the assumptions shared by several components. Improving the code and documenting what remains implicit serve different needs.

### Explain the constraint behind a surprising choice

Suppose removing a listener during dispatch must not prevent it from receiving the current event. Copying the list on every dispatch looks wasteful until the reader knows what a callback can do:

```ts
// A callback can unsubscribe a later listener. Take a snapshot so the
// removal affects only future events.
for (const listener of [...listeners]) listener(event);
```

“Copy the listeners” repeats the code. “Needed for correctness” asserts a benefit without explaining it. The useful comment connects the callback's behavior to the delivery guarantee. A maintainer can now judge whether a cheaper implementation would preserve that guarantee.

A surprising choice is a reason to check the evidence, not a license to invent a justification. If the reason is unknown, distinguish the observable effect from assumptions about intent. A comment cannot make an actual defect correct.

### Preserve the reason, not the conversation

Comments explain the resulting implementation, not the sequence of attempts that produced it. A rejected alternative can still matter when its concrete limitation explains why an apparently simpler change would be incorrect; retain that limitation rather than the story of trying and rejecting it.

For example, a relevant comment could be:

```ts
// Keep the server alive to retain analysis state between requests.
```

The comment identifies the purpose of the lifetime choice. “We enabled keep-alive after the operator requested persistent analysis” instead records the conversation and leaves the technical requirement less direct.

Removing first-person language is not enough. “The lifetime issue was fixed during review” is still a review-status statement. If no useful explanation remains after removing the narrative, the added comment may be unnecessary.

### Follow project conventions and keep comments accurate

Explicit project rules determine such matters as which interfaces need documentation, where it belongs and what form it takes. Where a rule leaves a question open, look for a consistent pattern in code with the same role. Comments on comparable public methods can show how the project documents return values and errors; an unrelated private helper is weak evidence for that convention.

An isolated example or a lack of nearby comments does not establish a ban. A file full of straightforward operations may have needed no explanation until a change introduced a dependency on callback order. Match the established way of explaining comparable dependencies rather than copying the density of comments.

A stale comment can lead a maintainer to rely on a guarantee that no longer holds. If removing a listener should stop delivery immediately, a promise of delivery for the current event would be misleading, even in an untouched interface comment. Correct or remove explanations the change invalidates, preserving any constraints that still hold. This does not call for unrelated comment cleanup.

## Writing project documentation

A reference explains what the system does, which values or modes are supported, what happens when a setting is omitted, and which constraints affect its use. A conceptual guide explains the model and reasons. A procedure gives repeatable steps for an identified reader goal.

For ordinary product and reference documentation, describe the applicable behavior directly rather than framing every sentence as a change from a previous implementation. Words such as “now,” “new” and “no longer” need a real version or historical purpose; they are not substitutes for stating the contract.

Preserve useful rationale without inventing it. If the conversation establishes a requirement, describe the requirement and its consequences. A request by itself does not establish a technical reason. When the only supported fact is that a value is the selected preference, state it as a preference where relevant or omit an unnecessary explanation; do not fabricate performance, security or compatibility claims.

### Illustrative transformations

The behavior statements below illustrate writing style; they are appropriate only when supported by the system being documented.

| Task-oriented passage | Subject-focused treatment |
| --- | --- |
| “We enabled keep-alive because the operator requested it.” | “Keep-alive retains in-memory analysis results between requests.” |
| “We moved parsing out of render after the reviewer pointed this out.” | “Parsing runs during preparation; rendering reuses the prepared data.” |
| “The implementation now uses the new resolver.” | Describe the resolver's selection rules and inputs directly. |
| “The reviewer finding is fixed and phase two is complete.” | Put the disposition and completion status in the task report, not the product explanation. |
| “You still need to run `/reload` after our change.” | Put this one-time follow-up in the operator update. Describe reload semantics in the relevant operating guide if they are part of that guide's subject. |
| “This follows the decision we discussed above.” | State the actual requirement or decision, or link to its maintained record rather than to an unavailable conversation. |

## Boundaries and legitimate cases

### Operating procedures and reader-directed instructions

The rule does not prohibit instructions addressed to the reader. “After editing the configuration, reload the application” can be a valid operating step when that is the actual activation requirement and the document owns that procedure. An example command is useful when it helps a future reader perform the documented operation.

The distinction is between a repeatable instruction and the current operator's outstanding task. A configuration reference can explain when values take effect; it should not become a deployment checklist tied to the agent's most recent edits. Conversely, a dedicated application/reload procedure should not lose necessary activation steps merely to avoid imperative language.

The command `/reload` and the pronouns “we” and “you” are not forbidden tokens. Their meaning, audience and purpose decide whether the passage belongs. Keyword deletion or conversion to passive voice is not an adequate check.

### Changelogs, migrations and historical documents

Change history is legitimate when history is the subject. Release notes describe versioned changes; migration guides explain differences and required actions; architecture decision records can preserve context, alternatives and consequences. Dated research can retain source dates, investigated versions and factual limitations.

These artifacts still distinguish product or decision history from agent task history. “Version 2 adds a migration command” describes a release; “I completed the migration step from our plan” describes task execution. An architecture decision record preserves the decision and reasoning, not a transcript of the operator-agent exchange.

No blanket prohibition on past tense, version references, issue links, alternatives or decision history follows from the rule. Their relevance depends on the kind of artifact and the information needed to understand it.

### Design rationale and operator requirements

A requirement supplied by the operator may be essential to understanding a design. Preserve its substance: for example, a required retention period, an access boundary or an accepted compatibility constraint. Merely writing “because the operator requested it” records who requested the choice without explaining the choice's purpose.

This is not a requirement to erase useful provenance from a decision record. Stakeholder ownership or an approval can be relevant to that record's purpose. The exclusion concerns narration of the current task conversation in place of subject-relevant explanation.

### Reports and communication

Task reports may describe implementation work, checks actually performed, review findings, unresolved issues and operator follow-ups. Such facts remain important; routing them away from product documentation does not excuse omission or unsupported claims of success.

Product validation instructions and task validation results are different. A test guide explains how to run or interpret a check. A particular run's pass/fail result and its limitations belong in that run's evidence or task report unless the document's explicit subject is those results.

## A practical editorial test

For code, look for missing explanations as well as unnecessary ones. What would a maintainer have to reconstruct, and which comments could lead them to rely on a guarantee the implementation no longer makes? A review confined to newly written comments misses both omissions and stale explanations elsewhere.

For each passage, ask:

1. Can the intended reader understand the passage without the task conversation or the diff?
2. Does it explain the subject, a relevant constraint/reason, or a repeatable procedure?
3. Does its meaning remain valid after this particular task is finished?
4. If it is historical, does the document actually own that history and give the necessary reference point?
5. Is a claimed reason supported by evidence, rather than inferred from the fact that a request was made?
6. Is it free of references to task-storage files, including paths and named-file citations? The [storage-lifetime reference](task-workspaces.md#storage-lifetime-and-durable-artifacts) explains why present availability is insufficient.

A passage that only reports task execution belongs in communication or a task report. A passage with lasting information can be rewritten to preserve that information. An unnecessary added comment can be removed rather than expanded. This is a semantic distinction, not a mechanical ban list, and instructions do not guarantee model compliance.

## Why the rule is short and self-contained

The shared rules keep the maintainer's test, the guard against obvious restatements and the distinction between subject and task together. A fixed length limit could crowd out a necessary explanation. A catalog of comment types could encourage boilerplate or suggest that an unlisted case needs no explanation. The rules instead apply at the point of writing without requiring a separate skill or guide read.

The local [`writing-for-agents` guidance](../../../.agents/skills/writing-for-agents/SKILL.md) favors explicit target behavior, a concrete guardrail where needed, and minimal always-loaded context. Those principles motivate keeping the operative rule in `AGENTS.md` while this reference carries the examples, distinctions and source discussion. The detailed wording remains a local synthesis rather than a quoted external standard.

## Sources and their scope

The following are primary-source examples and writing guidance. Repository instruction files express their own maintainers' conventions, not universal requirements for every project. Their broader rules are not adopted wholesale here.

### Explaining mechanisms, interactions and choices

[Google's C++ guide on function definitions](https://google.github.io/styleguide/cppguide.html#function-definitions) recommends explaining how a tricky function works, for example by outlining the steps or giving the reason for choosing one implementation over another. LLVM discourages [describing individual operations](https://llvm.org/docs/CodingStandards.html#commenting) while asking for [class overviews](https://llvm.org/docs/CodingStandards.html#class-overviews) that explain how a class works. The distinction is the level of explanation.

[Valkey's agent instructions](https://github.com/valkey-io/valkey/blob/unstable/AGENTS.md#code-style) pair non-obvious behavior with rationale. Its [development guide](https://github.com/valkey-io/valkey/blob/unstable/DEVELOPMENT_GUIDE.md#general-style-guidelines) separately describes what callers should learn without reading a function's body. [Grafana](https://github.com/grafana/grafana/blob/main/AGENTS.md#comments) asks what a reader needs to know to change the code safely. The local rule makes that knowledge a reason to add a missing comment, not just a condition for allowing one.

The [uv instructions](https://github.com/astral-sh/uv/blob/main/AGENTS.md) connect a constraint to the code's response. For tests, they suggest explaining a dependency on earlier setup rather than restating the assertion.

### Local conventions and maintenance

[Ruff](https://github.com/astral-sh/ruff/blob/main/AGENTS.md#development-guidelines) asks contributors to check neighboring files for style and explain invariants to a first-time reader. [PEP 8](https://peps.python.org/pep-0008/#comments) warns that comments contradicting the code are worse than no comments and calls for updating them with the code.

Two narrower conventions illustrate the limits of borrowing another project's rules. [Zed](https://github.com/zed-industries/zed/blob/main/AGENTS.md#rust-coding-guidelines) restricts comments to a non-obvious reason. [Raven](https://github.com/EverMind-AI/Raven/blob/main/AGENTS.md#1-code-comments) explicitly prohibits adding an inline comment where neighboring code has none. Neither restriction is a general default here.

### Kodi: comments independent of agent iteration history

[Kodi `AGENTS.md`, Comments](https://github.com/xbmc/xbmc/blob/master/AGENTS.md#comments) says:

> Do not leave comments that only make sense in the context of an agent's iteration history.

It also discourages recounting approaches tried, considered, replaced or removed. Implementation history and review rationale go in commit messages or PR descriptions unless necessary to understand the finished code. Its advice to preserve existing comments outside the change's scope is distinct from the rule about newly written text; the subject-focused rule alone does not authorize unrelated cleanup.

### Projen: separate code explanation from historical narration

[Projen `CLAUDE.md`, Code comments](https://github.com/projen/projen/blob/main/CLAUDE.md#code-comments) states:

> **No history in comments**: Do not narrate past decisions, alternatives considered, or issue numbers. That belongs in commit messages, PR descriptions or ADRs.

This illustrates separation of destinations. Its blanket wording about issue numbers and its other comment-length requirements are project-specific; the local rule instead keeps subject-relevant references and reasoning when they help the reader.

### Cadet: present behavior rather than a description of the diff

[Cadet `AGENTS.md`, Code Comments](https://github.com/vargasjr-dev/mycadet-temp/blob/main/AGENTS.md#code-comments) uses the principle:

> Comments describe the present; PRs describe the history.

Its examples discourage “now uses,” “was previously” and “after the refactor,” and suggest moving comments that only make sense beside the diff into the PR description. The useful distinction is reader independence. Its broad treatment of reasoning as PR material is not a reason to remove necessary rationale from code comments or design documentation.

### A shared AGENTS.md example: concise purpose and rationale

[Bensyverson's `AGENTS.md`, Principles](https://github.com/bensyverson/agents-md/blob/main/AGENTS.md#principles) distinguishes API documentation from implementation comments:

> **Comments say why, not what.** Doc comments state *what* concisely; other comments only explain the non-obvious. No change history in comments. Most code needs none.

The distinction between API contracts and implementation comments is useful. The slogan is too narrow as a general rule: a reader may understand the purpose of an algorithm without being able to follow how it works.

### Google engineering practices: preserve useful reasons and API contracts

[Google, What to look for in a code review — Comments](https://google.github.io/eng-practices/review/reviewer/looking-for.html#comments) emphasizes **why** code exists but also recognizes that readers may need help following a regular expression or complex algorithm. It separately identifies class, module and function documentation as describing purpose, usage and behavior.

This is a necessary complement to “no history”: removing task narration must not remove the reason a constraint exists. The same guide's [Documentation](https://google.github.io/eng-practices/review/reviewer/looking-for.html#documentation) section calls for documentation to remain aligned with code changes.

### Google documentation practices: match the document to its audience

[Google, Documentation Best Practices — Documentation is the Story of Your Code](https://google.github.io/styleguide/docguide/best_practices.html#documentation-is-the-story-of-your-code) distinguishes inline rationale, API contracts, directory orientation, operating instructions and design documents. It identifies future users and maintainers as the audience for API documentation, and treats implemented design documents as archives of decisions rather than substitutes for current references.

The title's “story” refers to useful explanation of the code, not to an agent's work diary. Different artifact types can legitimately describe behavior, procedures or historical decisions.

### Google developer documentation: avoid accidental temporal context

[Google, Timeless documentation](https://developers.google.com/style/timeless-documentation) recommends describing the applicable product behavior without relying on readers knowing earlier or future versions. Words such as “new,” “now” and “currently” can become stale or assume missing context.

It explicitly allows appropriate temporal language in time-stamped and procedural content, including release notes. This supports a relevance test rather than an absolute prohibition on historical wording.
