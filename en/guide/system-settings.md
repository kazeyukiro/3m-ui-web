---
title: System settings
description: 3m-ui · System settings
---

# System settings

Panel **System settings** groups the operational options, most of which are stored in the database; `config.yaml` usually does not need to be edited.

## Setting groups

Common groups:

- Panel / UI (port, listen address, public URL, language and theme); see [Custom CSS](./custom-css) for interface styles
- Access profile, Telegram
- Security & backup (password, two-factor, GitHub OAuth, backup & restore)
- Subscription page
- Certificates / SSL
- Proxy & Geo (GeoIP / GeoSite, Cloudflare WARP, certificate and reverse-proxy templates)
- Traffic reset and history retention, including the retention period and global history cleanup; see [Traffic history and live rates](./traffic-history)
- System ops (panel restart, panel updates, tunnel health watchdog)
- About

SSL and listener-related options usually take full effect only after the panel process has been restarted.

## Cloudflare WARP

One-click registration builds a Mihomo outbound YAML fragment, after **WireGuard** or **MASQUE** has been selected. The YAML is copied to the clipboard where the browser allows it and is shown in a themed dialog. MASQUE requires a Mihomo build that supports `type: masque`.

The API is `POST /api/v1/system/templates/warp/register?mode=wireguard|masque|both`. The result is not injected into routing templates; the YAML is pasted into a client or a manual outbound. See also [Cloudflare WARP](./warp).

## System ops (restart & update)

The **System ops** section, under Settings → System ops, provides panel management from the web UI without SSH access. It also contains the [tunnel health watchdog](./tunnel-health), which restarts the core when the tunnel becomes unavailable.

### Restart panel

**Restart now** restarts the 3m-ui panel process gracefully. The panel calls `os.Exit(0)`, and `Restart=always` in the systemd unit starts it again. The page polls `/api/v1/health` and reloads once the panel is back, typically after two or three seconds.

This is used after a configuration change that requires a restart, or when the panel behaves unexpectedly.

API: `POST /api/v1/system/restart`

### Panel update

The latest 3m-ui release is checked automatically when the System ops page is opened. Both the stable channel (`/releases/latest`) and the pre-release channel (`/releases/tags/pre`) are queried at the same time.

The page shows:

- **Current version**: the installed version with a channel badge, cyan for Stable and purple for Pre-release.
- **Channel**: a segmented control that switches between Stable and Pre-release, with the latest tag of each channel shown in the option.
- **Latest version**: the latest version in the selected channel.
- An **Update available** badge in green, or an **Up to date** badge in grey.
- Collapsible release notes taken from the GitHub release body of the selected channel.

**Check for updates** repeats the check. **Update now**, enabled only when an update is available, runs `update.sh` in the background for the selected channel: the panel downloads that release, replaces itself and restarts. The page polls the health endpoint with a timeout of 120 seconds, while an update usually takes 30 to 60 seconds.

**Switching channels:** on Stable, selecting Pre-release and choosing **Update now** downloads the latest pre-release build and moves the panel to the pre channel; on Pre-release, selecting Stable returns to the latest stable release. `update.sh` records the channel in `/usr/local/lib/3m-ui/CHANNEL`.

When GitHub is unreachable, for example because of a firewall, the panel shows a fallback hint: *"Cannot check for updates (GitHub API unreachable). Update via SSH: 3m-ui update"*.

Pre-release URL: [https://github.com/kazeyukiro/3m-ui/releases/tag/pre](https://github.com/kazeyukiro/3m-ui/releases/tag/pre)

## Logs API

- Core: `GET /api/v1/mihomo/logs`
- Panel: `GET /api/v1/system/panel-logs`

The **Logs** page shows each stream on a separate tab. The OpenAPI document is served at `GET /api/v1/openapi.yaml`, which requires authentication, and its source is `backend/internal/docs/openapi.yaml` in the main repository.
