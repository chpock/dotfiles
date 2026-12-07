# long-file

The named source file exceeds 2,000 lines, including tests, comments and blank lines.
The location is line 1 and there are no notes: the count tells you where to look, not where to cut.

Outline the file and identify declarations that share a rule, state or reason to change.
Trace the data and calls across a candidate split: could a reader understand each part without following its private details into the other?

- Move a cohesive responsibility to its own module, or to an existing module that already owns it.
  Keep the public entry point when its callers still need the same contract.
- In a test suite, split by behavior under test.
  Keep each subject's setup and assertions together and check that the runner still discovers the cases.
- If the file is generated, locate the maintained source.
  If a single representation or externally required layout explains its size, evaluate that constraint before proposing a split.

A `part2` file, deleting explanatory comments, or compressing code into fewer lines gives the reader no better place to find a change.
