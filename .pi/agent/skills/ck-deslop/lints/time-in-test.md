# time-in-test

The test waits for real time to pass or reads the real clock.
The key names the item containing the clock call (sometimes a shared test helper), or the file if there is no such item.
Follow the calls in `notes` to the assertion they serve.
What does the test need to establish: completion, a time-dependent rule, or interaction with a real clock?

- **Completion:** wait for the result of the work or a signal that it has finished, then assert on the outcome.
  A timeout can bound a failing wait; neither its expiry nor advancing an unrelated test clock proves the work completed.
- **Time as data:** use a fixed timestamp if the test only needs an example date.
  For expiry or scheduling behavior, control the clock the code actually uses and advance it across the boundary under test.
  Prefer an existing clock or scheduler over a new public hook.
- **Real-time integration:** if the real timer or clock is the contract under test, identify what a fake would stop verifying and make the case for retaining that coverage.

A shorter sleep still guesses at completion.
Moving the same wait into a non-test helper or switching to an unrecognized timer can clear the finding while the test still depends on timing.
Check that the test would still fail if the work never completed or the time rule were wrong.
