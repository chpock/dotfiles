# Paragraphs and source line breaks

The [Working style section of the shared `AGENTS.md`][rules] sets the convention for plans, reports, and documentation.
A paragraph boundary tells the reader that the point has changed.
A source line gives a reviewer a place to comment on a single claim.

## Why paragraph length alone is not enough

Suppose an agent adds an exception to a decision in a plan.
The exception belongs with the decision,
but appending it to an already long physical line can hide it from the next reader.

In its default mode for local text files, [AFT 0.68.1][aft-read] clips physical lines longer than 2,000 UTF-8 bytes.
It stops at a character boundary and adds `... (truncated)` to its output.
Even a request for just [line 74 of AFT's OpenCode playbook][aft-example] stops mid-word.
The rest is still in the file, but `startLine` and `endLine` select lines, not positions within a line.
Visual wrapping in an editor does not change that result.

## Why small edits can produce large diffs

An agent may keep adding conditions and exceptions to the same paragraph as a plan or report evolves.
If the paragraph occupies one source line, adding a phrase or correcting two words replaces that whole line.
A line-based diff then shows the paragraph twice: first as a deletion, then as an addition.

With breaks at sentence or clause boundaries, an appended sentence can appear as a single added line.
A wording correction marks just the affected lines,
so a reviewer can see which claim changed without comparing two copies of the paragraph.

## Where to put an addition

Keep a reason in the same paragraph as the decision it explains.
A separate action belongs in a new paragraph or list item.
In this plan, each sentence starts on its own source line:

```markdown
Keep the old index until its replacement is ready.
Readers still need it while the new index is being built.

Verify that new requests use the replacement index.
```

In ordinary [CommonMark prose][soft-break], the first newline is a soft break;
the blank line starts a second paragraph.
If a renderer displays single newlines as visible breaks, a source wrap changes what the reader sees.
A project may also require one source line per paragraph.

Within those constraints, match the wrapping of nearby prose when it follows a consistent pattern.
For example, if a README section keeps each multi-sentence paragraph on one source line,
wrap an added paragraph the same way.
That convention affects line breaks, not where a new point begins.

A single short sentence gives no evidence of how the author wraps longer paragraphs.
When no pattern is clear, start each sentence on a new source line and break long sentences at natural clause boundaries.
This default applies to additions as well as new documents,
so a plan can keep the benefits of small changes as work progresses.

Apply wrapping only to new or revised prose where it preserves the intended layout and meaning.
A verbatim quotation, code sample, URL, table row, or intentional hard break keeps its form,
even if `read` cannot display the entire line.

## Alternatives and trade-offs

- **Count sentences and keep each paragraph on one source line.**
  [Vercel Labs][vercel] specifies two to four sentences per paragraph and one line per paragraph in the source.
  Even two long sentences can exceed a reader's line limit, and an arbitrary cut can separate a decision from its reason.
  The useful criterion is [one topic per paragraph][google], not a sentence quota.
- **Wrap at a fixed column.**
  This makes raw text fit a narrow window,
  but inserting a word can shift every subsequent line of the paragraph in a diff.
  [Prisma Next][prisma] removed roughly 70-column wrapping from seven files for that reason.
  That is an objection to mechanical reflow, not to breaking between sentences.
- **Break at sentences and clauses.**
  [Grafana Tempo][tempo] adopted [semantic line breaks][sembr] for new and edited prose
  so reviewers can comment on individual claims in dense, AI-assisted writing.
  [Dart's website instructions][dart] combine semantic breaks with a soft 80-character target.
  The local rule uses sentence and clause boundaries as a fallback without prescribing a width or reformatting untouched text.

## Why the rule is in the shared instructions

Both primary and delegated agents write these documents, so the two rules sit beside the work-language rule.
A [formatting skill][sembr-skill] is useful when reformatting is itself the task,
but an ordinary one-sentence edit also needs the convention.
No skill invocation, linter, or change to AFT is required.

[rules]: ../../agent/AGENTS.md#working-style
[aft-read]: https://github.com/cortexkit/aft/blob/v0.68.1/crates/aft/src/commands/read.rs
[aft-example]: https://github.com/cortexkit/aft/blob/v0.68.1/docs/design/opencode-v2-plugin-playbook.md?plain=1#L74
[soft-break]: https://spec.commonmark.org/0.31.2/#soft-line-breaks
[vercel]: https://github.com/vercel-labs/writing-guidelines/blob/main/AGENTS.md
[google]: https://developers.google.com/tech-writing/one/paragraphs
[prisma]: https://github.com/prisma/prisma-next/commit/93c8955c408cb365b02f5492e4926ded4856d5b4
[tempo]: https://github.com/grafana/tempo/blob/ba3e64e8692d1cfd02b22760ed24874fc8d3492d/.agents/guidance/writing.md
[sembr]: https://sembr.org/
[dart]: https://github.com/dart-lang/site-www/blob/main/AGENTS.md#line-breaks
[sembr-skill]: https://github.com/sembr/skills/blob/main/skills/sembr-reformat/SKILL.md
