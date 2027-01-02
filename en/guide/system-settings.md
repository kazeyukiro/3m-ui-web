---
title: System settings
description: 3m-ui · System settings
---

# System settings

Most operational options live under System settings and are stored in the database; `config.yaml` usually needs no edit.

## Setting groups

Groups:

- Panel / UI (port, listen address, public URL, language and theme); interface styles in [Custom CSS](./custom-css)
- Access profile, Telegram
- Security & backup (password, two-factor, GitHub OAuth, backup & restore)
- Subscription page
- Certificates / SSL
- Proxy & Geo (GeoIP / GeoSite, Cloudflare WARP, certificate and reverse-proxy templates)
- Traffic reset and history retention: global reset, retention period and clearing all history; see [Traffic history and live rates](./traffic-history)
- System ops (panel restart, panel updates, tunnel health watchdog)
- About

SSL and listener options usually take full effect only after the panel process restarts.

## Cloudflare WARP

One-click registration builds a Mihomo outbound YAML fragment. Choose **WireGuard** or **MASQUE** first; the YAML is copied to the clipboard where the browser allows it and shown in a themed dialog. MASQUE requires a Mihomo build with `type: masque` support.

The API is `POST /api/v1/system/templates/warp/register?mode=wireguard|masque|both`. Nothing is injected into routing templates; paste the YAML into a client or a manual outbound. See also [Cloudflare WARP](./warp).

## System ops (restart & update)

The System ops section, under Settings → System ops, manages the panel from the web UI without SSH. It also contains the [tunnel health watchdog](./tunnel-health), which restarts the core when the tunnel becomes unavailable.

### Restart panel

Restart now restarts the panel process gracefully. The panel calls `os.Exit(0)` and systemd's `Restart=always` brings it back; the page polls `/api/v1/health` and reloads once the panel returns, typically after two or three seconds.

Use it after a configuration change that requires a restart, or when the panel misbehaves.

API: `POST /api/v1/system/restart`

### Panel update

Opening the System ops page checks the latest 3m-ui release on GitHub, querying both the stable channel (`/releases/latest`) and the pre-release channel (`/releases/tags/pre`).

The page shows:

- **Current version**: the installed version and channel badge, cyan for Stable, purple for Pre-release.
- **Channel**: a segmented control switching between Stable and Pre-release, each option showing that channel's latest tag.
- **Latest version**: the newest version in the selected channel.
- An **Update available** badge in green, or an **Up to date** badge in grey.
- The selected channel's GitHub release notes, collapsible.

**Check for updates** re-runs the check. **Update now**, enabled only when an update exists, runs `update.sh` in the background for the selected channel: the panel downloads that release, replaces itself and restarts. The page polls the health endpoint with a 120-second timeout; an update usually takes 30 to 60 seconds.

**Switching channels:** on Stable, selecting Pre-release and **Update now** downloads the latest pre-release build and moves the panel to the pre channel; on Pre-release, selecting Stable returns to the latest stable release. `update.sh` records the channel in `/usr/local/lib/3m-ui/CHANNEL`.

When GitHub is unreachable, for example behind a firewall, the panel shows a fallback hint: *"Cannot check for updates (GitHub API unreachable). Update via SSH: 3m-ui update"*.

Pre-release URL: [https://github.com/kazeyukiro/3m-ui/releases/tag/pre](https://github.com/kazeyukiro/3m-ui/releases/tag/pre)

## Logs API

- Core: `GET /api/v1/mihomo/logs`
- Panel: `GET /api/v1/system/panel-logs`

The two tabs of the Logs page map to these endpoints. The OpenAPI document is served at `GET /api/v1/openapi.yaml` (authentication required); its source is `backend/internal/docs/openapi.yaml` in the main repository.

## Log cleanup

**Clear** on the Logs page asks for confirmation, then empties the panel logs and Mihomo logs and truncates the OpenRC service log file in place (`/var/log/3m-ui/3m-ui.log`, or `<data dir>/logs/3m-ui.log` on older installs). The result shows how much was cleared. Traffic statistics and user data are not affected.

**System Settings → Traffic reset → Log cleanup** controls automatic cleanup:

- **Retention (days)**: removes logs older than this; default 7. 0 disables age-based cleanup.
- **Max log file size (MB)**: when the service log file exceeds this, about the newest half is kept; default 10. 0 disables the size limit.
- Checked once a minute. Under systemd, logs go to journald and follow journald's own limits.

API:

- `POST /api/v1/system/logs/clear`: clears now and returns removed line counts and per-file results.
- `GET /api/v1/system/logs/cleanup`: reads the policy and current log sizes.
- `PUT /api/v1/system/logs/cleanup`: saves the policy, body `{"retention_days":7,"max_size_mb":10}`.
