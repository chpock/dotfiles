# wide-directory

The directory has more than 15 immediate entries counted by the tool: source files it reads, plus child directories containing such files below them.
Tests count.
The key is the directory; the location, if present, is a declaring file, not the item to fix.

List the directory itself; `notes` can abbreviate the names.
Which files would a maintainer look for together to understand one feature or change one rule?
Before moving files, check which code depends on them and how the project finds its source files and tests.

Group files under a name that answers that question, following the language's module conventions.
If a group forms a module, expose only the operations its callers need and keep the rest inside.
Update internal references as files move.
Preserve test discovery and any module path that consumers rely on as a stable interface, unless the operator approves changing that contract.
A test runner may look only in specific locations: verify that the same tests still run after a move.

Alphabetical buckets, or a `helpers/` folder with no shared responsibility, lower the count at the cost of a second place to search.
If a flat layout is itself a discovery contract and no useful grouping preserves it, explain that constraint rather than moving files just to reach 15.
