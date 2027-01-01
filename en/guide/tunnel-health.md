---
title: Tunnel Health Watchdog
description: 3m-ui · Tunnel Health Watchdog
---

# Tunnel Health Watchdog

The tunnel health watchdog restores connectivity when the tunnel is down while the proxy process still runs. The panel probes over HTTP at a fixed interval and restarts the Mihomo core once consecutive failures reach the threshold. The feature is off by default; saved settings apply immediately, with no panel restart.

## Before enabling

A restart disconnects every connected client and briefly interrupts proxy service while the core returns. Enable the watchdog only with that impact in mind. Set the failure threshold high enough that a transient problem at the probe target does not trigger a restart.

## Settings

Configure under Settings → System ops → Tunnel Health Watchdog:

| Setting | Description | Default | Range |
|---------|-------------|---------|-------|
| Enable tunnel health monitor | Probe at the interval; restart the core after repeated failures | Off | — |
| Probe URL | Target reachable while the tunnel is healthy | `https://www.cloudflare.com/cdn-cgi/trace` | Any valid HTTP(S) URL |
| Probe through proxy | Optional local inbound through which the probe is routed | Empty | `http` / `https` / `socks5` / `socks5h` proxy URL |
| Interval (s) | Seconds between probes | 30 | 1–86400 |
| Timeout (s) | Timeout per probe | 10 | 1–300 |
| Failures | Consecutive failures before a restart | 3 | 1–1000 |
| Cooldown (s) | Minimum seconds between two restarts | 300 | 1–86400 |

Values outside the allowed range fall back to the defaults, as does a blank probe URL.

## Probe criteria

- Each probe is an HTTP GET. A status below 500 counts as success: 400–499 still count as a healthy tunnel, since a changed probe path should not read as a dead tunnel; 500 and above count as failure.
- Network errors, TLS errors and timeouts count as failures.
- The probe can go through the optional proxy URL; only the four schemes above are supported, and any other scheme causes failure.
- A successful probe clears the consecutive failure counter.

## Restart behavior

- Probing and restarting happen only while the core is running. When the core is stopped manually, the monitor neither probes it nor starts it.
- A restart is triggered once consecutive failures reach the threshold. It goes through the standard entry point of the core service and respects the existing constraints: the core-update busy guard, configuration validation and lifecycle serialisation.
- A successful restart is followed by a cooldown in which further failures do not trigger another restart, preventing a restart loop.
- The consecutive failure counter resets whenever settings change, so adjusting the threshold alone does not immediately cause a restart.

## Status and manual probe

The card shows the last probe and restart times, the consecutive failure count and the total restart count. Test probe runs one probe and reports the outcome and elapsed time. A manual test triggers no restart and needs no running core, so the URL and proxy configuration can be verified before enabling the monitor.

Status fields:

| Field | Meaning |
|-------|---------|
| `enabled` | Whether the monitor is enabled |
| `interval` | Current probe interval (seconds) |
| `consecutive_failures` | Current consecutive failure count |
| `total_restarts` | Total number of restarts |
| `last_probe` | Time of the last probe (RFC 3339) |
| `last_restart` | Time of the last restart (RFC 3339) |
| `last_error` | Error from the last probe or restart |

## API

Settings are stored as JSON under `tunnel_health` in the database and read and written through dedicated endpoints; saving applies them to the running monitor immediately.

```bash
# Read settings
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/tunnel-health/settings

# Save settings
curl -X PUT -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"enabled":true,"url":"https://www.cloudflare.com/cdn-cgi/trace","proxy_url":"","interval":30,"timeout":10,"failures":3,"cooldown":300}' \
  https://panel.example.com/api/v1/tunnel-health/settings

# Read live status
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/tunnel-health/status

# Run a manual probe (the request body may specify the URL, proxy and other parameters)
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"url":"https://www.cloudflare.com/cdn-cgi/trace"}' \
  https://panel.example.com/api/v1/tunnel-health/test
```

## See also

- [System settings](./system-settings)
- [Core overview](./core)
