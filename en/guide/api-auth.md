---
title: API & auth
description: 3m-ui · API & auth
---

# API & auth

## API & authentication

The HTTP API is served under `/api/v1`. Login returns a JWT bearer token, and protected routes require an `Authorization: Bearer <token>` header.

While `must_change_password` is set, only the password change route and a limited set of authentication routes are available.

### OpenAPI

The machine-readable specification is served at `GET /api/v1/openapi.yaml`, which requires a JWT on most installations.

### Listeners and users: asynchronous core apply

Creating, updating or deleting a listener returns once the panel database has been written, while Mihomo `ApplyConfig` runs in the background with a debounce of about 400 ms. A user create or update that changes credentials follows the same pattern. A `201` or `200` response therefore does not mean that the core has finished reloading; a synchronous reload uses the node reload or core restart endpoints documented in the OpenAPI specification.

A complete node is created in one step with `POST /api/v1/nodes/one-click` and a JSON body such as `{"protocol":"vless","name":"optional"}`, which creates the inbound, a bound user and the subscription links. `POST /api/v1/nodes/quick`, with the alias `/listeners/quick`, suffices when only a protocol and a name are required.

### Dashboard process usage

`GET /api/v1/dashboard` includes host metrics together with per-process samples:

- `panel`, the 3m-ui process, with `pid`, `cpu_percent`, `memory_used` and `memory_percent`.
- `core`, the managed Mihomo process, with the same fields; the values are zero while the core is stopped.

`memory_used` uses the same basis as the system card. Inside a container it is the cgroup working set, computed as `memory.current` minus `inactive_file`, divided between the two processes by PSS from `/proc/<pid>/smaps_rollup`. PSS divides every shared page by the number of processes that map it, so shared libraries are not counted twice across the two rows, and an unreadable `smaps_rollup` makes the weight fall back to RSS. When neither the cgroup nor PSS can be read, the rows report RSS and derive their percentage from total system memory.

CPU percentages are short-interval deltas, and the first sample after a gap may be close to zero. The full specification is in `GET /api/v1/openapi.yaml`.

### Tunnel Health Watchdog

The tunnel health monitor exposes its settings, live status and manual probe through dedicated endpoints under `/api/v1/tunnel-health`, and the machine-readable specification is in the OpenAPI document:

- `GET/PUT /api/v1/tunnel-health/settings` reads and saves the monitor settings; saving applies them to the running monitor immediately.
- `GET /api/v1/tunnel-health/status` returns the consecutive failure count, the cumulative restart count and the timestamps of the last probe, restart and error.
- `POST /api/v1/tunnel-health/test` runs a single probe and reports the result without triggering a restart or requiring a running core.

Configuration details, probe criteria and restart behaviour are described in [Tunnel Health Watchdog](./tunnel-health).

## GitHub OAuth

When OAuth is enabled, `GET /api/v1/auth/oauth/github/start` redirects to GitHub, and the callback issues the same JWT as password login, with the browser redirected to `/login?oauth_token=...`. The admin settings are available at `GET/PUT /api/v1/auth/oauth/github/settings`.
