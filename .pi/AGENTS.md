# Local Pi configuration

## Model switches

Before changing a configured model, including a temporary switch or a subagent model, confirm that the exact `provider/model` is available in Pi for the account and authentication method in use. For GitHub Copilot OAuth, check the account's `availableModelIds` without exposing credentials. An entry in the general model catalog or `enabledModels` does not confirm access. Check availability without sending a model request. If you cannot confirm it, leave the setting unchanged and report what blocked the check.

## Testing this Pi configuration

- Within the authorized task, prefer native diagnostics when they answer the question.
  You may create and run isolated, model-free behavioral checks, including regression checks for confirmed defects.
  Keep temporary state separate from live sessions and configuration.
- Use `ck-testing` to identify the independent requirement, the failure the check can detect and the observable result.
  Omit checks that merely confirm source wording, repeat settings or inflate coverage.
  Exercise the real mechanism for integration claims. Report what remains unverified if you cannot observe it.
- For testing, obtain explicit operator approval for each applicable category: real model calls, spending or quota use, external side effects, or creation of persistent test infrastructure.
  Approval for one does not authorize the others. If the effects are uncertain, resolve them before running the check.
