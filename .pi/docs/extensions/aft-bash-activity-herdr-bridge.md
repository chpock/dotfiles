# AFT Bash activity → Herdr bridge

[`aft-bash-activity-herdr-bridge.ts`](../../agent/extensions/aft-bash-activity-herdr-bridge.ts) forwards activity from the [pi-aft-bash-activity package](https://github.com/chpock/pi-aft-bash-activity) to the local [`herdr-agent-state.ts`](../../agent/extensions/herdr-agent-state.ts). This keeps Herdr from announcing that Pi is done while the tracker still knows about a background AFT task. The bridge does not track tasks, poll AFT, or call Herdr directly.

## Setup

Pi loads the tracker from the installed npm package via `npm:pi-aft-bash-activity` in the [`packages` setting](../settings.md#package-selection).
Pi discovers the separate local bridge in `~/.pi/agent/extensions/`.
The tracker monitors background AFT Bash tasks; the bridge forwards its activity events to the local Herdr integration and does nothing outside Herdr.

After changing either extension, start a new Pi session in Herdr or run `/reload` once current work finishes. Keep only one tracker and one bridge loaded. Keep the Herdr consumer as a user extension and the tracker as a package: in Pi 1.6.1, that order gives the consumer its shutdown event before the tracker emits a final release.

The local Herdr consumer already listens for `herdr:busy`. The stock Herdr 0.9.3 Pi integration (v9) does not. A Herdr reinstall or update can overwrite the local consumer, so verify its support for `herdr:busy` if pane activity stops reflecting AFT tasks.

## Event mapping

At load time, the bridge checks `HERDR_ENV=1`, `HERDR_PANE_ID`, and `HERDR_SOCKET_PATH`, then subscribes to `aft-bash:background-activity`, an event from `pi-aft-bash-activity`, not from AFT itself. It requires a boolean `active` field and emits `herdr:busy` with the same boolean. It rejects malformed payloads rather than turning them into releases. The local consumer combines this hold with other sources of activity.

`true` means that the tracker has at least one candidate. `false` releases only the tracker's hold; it does not establish that all Bash processes have exited. Pi's bus does not replay earlier events, and the tracker does not rediscover running tasks after `/reload`.
