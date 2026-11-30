# Context cleanup in Pi

Use **`/ctx-cleanup`** or **Ctrl+Shift+L** when you finish a task and want to start another in the same Pi session. It saves typing two Magic Context commands; it does not start a new session or clear the transcript.

The extension lives at [`agent/extensions/ctx-cleanup.ts`](../../agent/extensions/ctx-cleanup.ts). Pi discovers it from the user extensions directory. If you already have a session open, run `/reload` after current work finishes, or start a fresh Pi session. No settings changes are required. Ctrl+L still opens the model selector.

## What it does

1. `/ctx-wrapup 1` asks Magic Context to summarize older history. The `1` targets a short unsummarized tail, not an exact limit: Magic Context can keep more messages to preserve a safe boundary.
2. `/ctx-flush` forces Magic Context to process its pending removals. It does not discard the summaries or remove arbitrary messages from the remaining tail.

Pi runs `flush` after `wrapup` returns, even if `wrapup` was skipped, partially completed, or failed. Read the two Magic Context statuses for the outcome. Changes to the model's context take effect when Magic Context applies them to a subsequent request; the shortcut does not send a follow-up prompt.

## How it works

The command and shortcut share a handler. It requires an idle interactive Pi session with no pending agent messages, both Magic Context commands registered, and Pi's default input editor in focus with no visible overlay. If an interactive check fails, Pi shows a message and submits neither command.

Pi 1.6.1 does not expose an extension API that runs another extension's slash command and lets the caller await it. This extension instead borrows the live TUI through a temporary empty widget, checks the focused component, then calls the existing editor's `onSubmit` twice. In Pi 1.6.1 the normal editor input loop awaits each command handler before taking the next submission. The editor stays in place and the shortcut leaves any draft intact. The two commands enter the editor's history, just as when submitted by hand.

The extension relies on the interactive editor path in Pi 1.6.1. It does not submit anything in noninteractive modes, and it does not patch Pi or Magic Context. If a custom editor is active or an update changes the editor interface, use the two Magic Context commands directly.

If the shortcut is unavailable, use `/ctx-cleanup`. Check `/hotkeys` for a binding conflict. Your terminal must report Ctrl+Shift+L separately from Ctrl+L; if it drops Shift, the chord may open Pi's model selector instead.
