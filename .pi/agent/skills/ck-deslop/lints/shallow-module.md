# shallow-module

The tool checks non-test packages and non-test modules that have at least one non-test child module.
Use the counts in the report, not the number of names the module makes public.
Of the functions it counts, those used by non-test code outside the boundary are **shown**; the rest are **hidden**.
The lint requires more than seven shown functions, at least as many shown as hidden, and a long list: more than seven groups, or more than seven functions in a group.
Methods and related standalone functions can appear in the same group.
The counts exclude functions the tool recognizes as simple wrappers; a call through a forwarder counts as a use of the function it reaches.

Start with the lists in `notes`, then read the callers of the listed functions.
Which steps does a caller assemble into one job?
Which choices genuinely need to be independent?

- If callers repeat the same lookup, availability check and update, consider one operation that performs the update under the same rules.
  Compare a real caller before and after: which ordering rule can it now forget?
- If different clients use separate sets of operations for unrelated jobs, give each coherent responsibility a home.
  If a public contract requires independent operations, preserve that choice instead of combining them into a mode switch.

A facade forwarding each old method leaves the caller's job unchanged.
Adding dummy private functions can improve the ratio, and flattening a module's last child can take that module out of the check; neither simplifies the caller's job.
