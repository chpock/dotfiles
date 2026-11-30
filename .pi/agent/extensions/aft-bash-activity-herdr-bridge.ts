import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function aftBashActivityHerdrBridge(pi: ExtensionAPI): void {
  if (process.env.HERDR_ENV !== "1" || !process.env.HERDR_PANE_ID || !process.env.HERDR_SOCKET_PATH) return;

  pi.events.on("aft-bash:background-activity", (payload: unknown) => {
    const active = payload !== null && typeof payload === "object" && !Array.isArray(payload)
      ? (payload as { active?: unknown }).active
      : undefined;
    if (typeof active !== "boolean") {
      throw new TypeError("aft-bash:background-activity requires a boolean active field");
    }

    pi.events.emit("herdr:busy", { active });
  });
}
