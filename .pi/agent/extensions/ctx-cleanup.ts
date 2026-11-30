import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

const focusProbe = "ctx-cleanup-focus-probe";
const cleanupSteps = [["ctx-wrapup", "/ctx-wrapup 1"], ["ctx-flush", "/ctx-flush"]] as const;

function getEditorSubmit(ctx: ExtensionContext): ((text: string) => void) | undefined {
  let submit: ((text: string) => void) | undefined;
  // The widget factory receives the live TUI without replacing the input editor.
  ctx.ui.setWidget(focusProbe, (tui) => {
    if (!tui.hasOverlay() && "getFocusedComponent" in tui && typeof tui.getFocusedComponent === "function") {
      const editor: unknown = tui.getFocusedComponent();
      if (editor && typeof editor === "object"
        && "onExtensionShortcut" in editor
        && "onSubmit" in editor && typeof editor.onSubmit === "function") {
        submit = editor.onSubmit.bind(editor);
      }
    }
    return { render: () => [], invalidate() {} };
  }, { placement: "belowEditor" });
  ctx.ui.setWidget(focusProbe, undefined);
  return submit;
}

export default function ctxCleanup(pi: ExtensionAPI): void {
  function queueCleanup(ctx: ExtensionContext): void {
    if (ctx.mode !== "tui" || !ctx.hasUI) {
      ctx.ui.notify("Context cleanup requires interactive Pi.", "warning");
      return;
    }
    if (!ctx.isIdle() || ctx.hasPendingMessages()) {
      ctx.ui.notify("Wait for Pi to finish before running context cleanup.", "warning");
      return;
    }
    const commands = pi.getCommands();
    for (const [name] of cleanupSteps) {
      if (!commands.some((command) => command.name === name && command.source === "extension")) {
        ctx.ui.notify(`Context cleanup requires /${name} from Magic Context.`, "error");
        return;
      }
    }
    const submit = ctx.ui.getEditorComponent() === undefined ? getEditorSubmit(ctx) : undefined;
    if (!submit) {
      ctx.ui.notify("Focus Pi's default input editor before running context cleanup.", "warning");
      return;
    }
    // Normal editor submissions go through Pi's serial input loop; sendUserMessage bypasses it.
    for (const [, text] of cleanupSteps) submit(text);
  }

  const description = "Compact context with /ctx-wrapup 1, then run /ctx-flush";
  pi.registerCommand("ctx-cleanup", {
    description,
    handler: async (args, ctx) => {
      if (args.trim()) {
        ctx.ui.notify("Usage: /ctx-cleanup", "warning");
        return;
      }
      queueCleanup(ctx);
    },
  });
  pi.registerShortcut("ctrl+shift+l", { description, handler: queueCleanup });
}
