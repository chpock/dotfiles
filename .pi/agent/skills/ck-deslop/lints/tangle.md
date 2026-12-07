# tangle

Here the circle is between definitions: a type with its methods and fields counts as one member; standalone functions and constants can be members too.
The lint reports a circle written across modules, or one with more than seven members even in a single module.
“Written across” includes both where members live and where the references tying them together are written.

Use `members`, `written in` (when present), and the `knows` notes to trace a path back to its start.
A reference can be to a type or a value, not just a call.
Which named fact or operation requires the return dependency?

- If two participants know each other only to sequence work, let their caller coordinate them.
  A timer can return the IDs that are due; the caller tells the scheduler which tasks to wake.
- If one member mixes two responsibilities, separate the part the other member actually needs.
- If the members and their ties form one small concept, keeping them together in one module may be clearer.

Moving a definition into the parent can clear `module-cycle` while the same definitions still depend on one another.
For a large circle already in one module, rearranging files cannot substitute for breaking a dependency.
