# module-cycle

Sibling modules use one another's definitions in a circle.
A use anywhere in a child's subtree counts for that child.
A reference to a type defined by a sibling can complete the circle even when no function calls back.

Follow the `uses` notes from the named source sites to the definitions.
The first tie uses the fewest distinct items, not necessarily the items that are cheapest or right to move.
Which module should a reader be able to understand without knowing the other?

- If a parser uses a limit defined in the calling module, ask who owns that limit.
  A wire-format limit belongs with the parser; a deployment policy belongs with the caller and can be passed in as a value.
- If both modules need a concept that neither owns, put its definition in a lower module named for that concept, so both can use it independently.
- If the lower module needs work performed rather than a value, let its caller supply that operation or coordinate the work above both modules.
- If the modules express one inseparable decision, keeping that decision together can be simpler than inventing an interface between its halves.

Trace the dependency again by what the code actually uses.
Giving callers another path to the same definition through a third module leaves the original dependency in place.
