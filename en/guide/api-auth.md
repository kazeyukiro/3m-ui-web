---
title: API & auth
description: 3m-ui · API & auth
---

# API & auth

## API & authentication

The HTTP API is served under `/api/v1` and offers two session types:

- Browser (bundled Web UI): after `POST /api/v1/auth/login` succeeds, the session JWT is written to a `3m_ui_session` cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`; `Secure` over HTTPS or when `X-Forwarded-Proto: https` is present, valid for 24 hours). The Web UI sends `X-3m-UI-Client: web` on every request, and the login response no longer includes `token`. Cookie-authenticated state-changing requests (`POST` / `PUT` / `PATCH` / `DELETE`) must carry that header, or the server returns `403 missing web client header` as a CSRF guard; `GET` / `HEAD` / `OPTIONS` are exempt. On boot the page restores the session with `GET /api/v1/auth/me`; signing out calls `POST /api/v1/auth/logout` to clear the cookie.
- API clients (scripts, cluster remotes and similar): `POST /api/v1/auth/login` without `X-3m-UI-Client: web` still returns `token` in the response body; protected routes take `Authorization: Bearer <token>` and need no custom header.

The JWT is stateless: logout only clears the cookie and does not revoke the token on the server. Changing the password, enabling or disabling TOTP and running `3m-ui reset-admin` each increment `session_version`, invalidating every previously issued session (`401`); password and TOTP operations also issue a fresh session for the current request (a new cookie for browsers, a new `token` in the response body for API clients).

While `must_change_password` is set, only the password change route and a few authentication routes are available.

### OpenAPI

The machine-readable specification is at `GET /api/v1/openapi.yaml`; admin routes require a JWT, via the browser cookie or `Authorization: Bearer`.

### Listeners and users: asynchronous core apply

Listener create, update and delete return once the panel database is written, while Mihomo `ApplyConfig` runs in the background with a debounce of about 400 ms; user creates or updates that change credentials behave the same way. A `201` or `200` response does not mean the core has reloaded; for a synchronous reload use the node reload or core restart endpoints in the OpenAPI document.

`POST /api/v1/nodes/one-click` creates a complete node from a JSON body such as `{"protocol":"vless","name":"optional"}`: the inbound, a bound user and the subscription links. Use `POST /api/v1/nodes/quick` (alias `/listeners/quick`) when only a protocol and a name are needed.

### Dashboard process usage

`GET /api/v1/dashboard` includes host metrics and per-process samples:

- `panel`: the 3m-ui process, with `pid`, `cpu_percent`, `memory_used` and `memory_percent`.
- `core`: the managed Mihomo process, same fields; zero while the core is stopped.

`memory_used` uses the same basis as the system card: inside a container it is the cgroup working set (`memory.current` minus `inactive_file`), divided between the two processes by PSS from `/proc/<pid>/smaps_rollup`. PSS splits every shared page by the number of mapping processes, so the two rows do not double-count shared libraries; an unreadable `smaps_rollup` falls back to RSS weights. When neither cgroup nor PSS can be read, both rows report RSS with percentages of total system memory.

CPU values are short-interval deltas; the first sample after a gap may be close to zero. Full specification: `GET /api/v1/openapi.yaml`.

### Tunnel Health Watchdog

The tunnel health monitor exposes settings, status and manual probe under `/api/v1/tunnel-health`; the specification is in OpenAPI:

- `GET/PUT /api/v1/tunnel-health/settings` reads and saves the monitor settings; saving applies them to the running monitor immediately.
- `GET /api/v1/tunnel-health/status` returns the consecutive failure count, the cumulative restart count and the timestamps of the last probe, restart and error.
- `POST /api/v1/tunnel-health/test` runs a single probe and reports the result without triggering a restart or requiring a running core.

Probe criteria and restart behaviour are described in [Tunnel Health Watchdog](./tunnel-health).

## Internal API groups

The embedded specification at `GET /api/v1/openapi.yaml` covers authentication, listeners, users and tunnel health, plus the following management endpoints, all requiring an administrator JWT:

| Group | Endpoints | Notes |
| --- | --- | --- |
| TOTP recovery codes | `GET/POST/DELETE /auth/totp/recovery`, `POST /auth/totp/setup`, `POST /auth/totp/enable`, `POST /auth/totp/disable` | Generate and revoke single-use codes. `POST /auth/login` accepts `totp_code` and `recovery_code`; `GET /auth/me` reports the remaining count. |
| Panel migration | `POST /system/backup/migrate/preview`, `POST /system/backup/migrate/import`, `GET /system/backup/migrate/log` | Accepts 3x-ui, s-ui backups and Xray `config.json`; imports outbounds, groups and routing rules, and downloads the conversion log. |
| VPNGate | `GET /vpngate/servers`, `POST /vpngate/import` | List public servers and import native `openvpn` server outbounds. Apply the configuration afterwards. |

## GitHub OAuth

When OAuth is enabled, `GET /api/v1/auth/oauth/github/start` redirects to GitHub. The callback keeps the JWT out of the URL: on success it redirects to `/login?oauth_code=<one-time code>` (valid for 90 seconds, redeemable once), and the Web UI immediately calls `POST /api/v1/auth/oauth/github/exchange` with `{"code":"..."}` to redeem the session, whereupon the server sets the `3m_ui_session` cookie; non-web clients receive `token` in the exchange response. Success returns `username` and `must_change_password`; failure redirects to `/login?oauth_error=...`. The admin settings are available at `GET/PUT /api/v1/auth/oauth/github/settings`.
