---
title: API & auth
description: 3m-ui · API & auth
---

# API & auth

## API & authentication

The HTTP API is served under `/api/v1` and supports two kinds of session:

- **Browser (bundled Web UI)**: after `POST /api/v1/auth/login` succeeds, the session JWT is written to a cookie named `3m_ui_session` (`HttpOnly`, `SameSite=Lax`, `Path=/`; `Secure` over HTTPS or when `X-Forwarded-Proto: https` is present, valid for 24 hours). The Web UI sends `X-3m-UI-Client: web` on every request, and the login response no longer includes `token`. Cookie-authenticated state-changing requests (`POST` / `PUT` / `PATCH` / `DELETE`) must carry `X-3m-UI-Client: web`, otherwise the server answers `403 missing web client header` as a CSRF guard; `GET` / `HEAD` / `OPTIONS` are exempt. On boot the page restores the session with `GET /api/v1/auth/me`; signing out calls `POST /api/v1/auth/logout` to clear the cookie.
- **API clients (scripts, cluster remotes, and so on)**: `POST /api/v1/auth/login` without `X-3m-UI-Client: web` still returns `token` in the response body; protected routes accept `Authorization: Bearer <token>` and do not need the custom header.

The JWT is stateless, so logout only clears the cookie and does not revoke the token on the server. Changing the password, enabling or disabling TOTP and running `3m-ui reset-admin` each increment `session_version`, which invalidates every previously issued session (`401`); password and TOTP operations also issue a fresh session for the current request (a new cookie for browsers, a new `token` in the response body for API clients).

While `must_change_password` is set, only the password change route and a limited set of authentication routes are available.

### OpenAPI

The machine-readable specification is served at `GET /api/v1/openapi.yaml`; admin routes require a JWT, either via the browser cookie or `Authorization: Bearer`.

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

## Internal API groups

The machine-readable specification embedded in the panel is served at `GET /api/v1/openapi.yaml`. Besides authentication, listeners, users and tunnel health, it documents the following management endpoints; all require an administrator JWT:

| Group | Endpoints | Notes |
| --- | --- | --- |
| TOTP recovery codes | `GET/POST/DELETE /auth/totp/recovery`, `POST /auth/totp/setup`, `POST /auth/totp/enable`, `POST /auth/totp/disable` | Generate and revoke single-use codes. `POST /auth/login` accepts `totp_code` and `recovery_code`; `GET /auth/me` reports the remaining count. |
| Panel migration | `POST /system/backup/migrate/preview`, `POST /system/backup/migrate/import`, `GET /system/backup/migrate/log` | Accepts 3x-ui, s-ui backups and Xray `config.json`; imports outbounds, groups and routing rules, and downloads the conversion log. |
| Subscription templates | `/sub-templates`, `/sub-templates/active`, `/sub-templates/fetch-url`, `/sub-templates/{id}`, `/sub-templates/{id}/fetch` | Manage built-in, custom and URL-sourced templates. User subscription URLs accept `?template=<id>`. |
| Server subscription sources | `/config/proxy-providers/status`, `/config/proxy-providers/{name}/update`, `/config/server-outbound-groups/{name}/runtime`, `/config/server-outbound-groups/{name}/select` | Inspect and refresh Mihomo `proxy-providers`, read group runtime state and switch select groups; `PATCH /config/server-routing` accepts `proxyProviders`. |
| VPNGate | `GET /vpngate/servers`, `POST /vpngate/import` | List public servers and import native `openvpn` server outbounds. Apply the configuration afterwards. |

## GitHub OAuth

When OAuth is enabled, `GET /api/v1/auth/oauth/github/start` redirects to GitHub. The callback no longer puts the JWT in the URL: on success it redirects to `/login?oauth_code=<one-time code>` (valid for 90 seconds and redeemable once), and the Web UI immediately calls `POST /api/v1/auth/oauth/github/exchange` with `{"code":"..."}` to redeem the session, at which point the server sets the `3m_ui_session` cookie. For non-web clients the exchange response includes `token`. A successful exchange returns `username` and `must_change_password`; failures redirect to `/login?oauth_error=...`. The admin settings are available at `GET/PUT /api/v1/auth/oauth/github/settings`.
