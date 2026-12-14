---
title: Listener runtime status
---

# Listener runtime status

The Inbounds page distinguishes between a node that is enabled and one that is actually reachable. The main badge reports the result of a connectivity check, which is one of pass, fail, checking, untested, unknown or disabled. **A listening socket on its own is not shown as usable.** Selecting a node opens the diagnostics drawer; a cached result is reused while it is still valid, and otherwise a check runs against the exported client endpoints. Saving and enabling a node also triggers a check. The drawer separates the stages of socket observation, client configuration, test client start, authentication and proxy access.

Lightweight socket polling runs only while the page is visible and never starts a test client. End-to-end results are kept in memory for about one minute and are invalidated when the applied configuration, the service process or the exported client configuration changes. Reading the cache re-exports the current configuration and verifies its hash, which covers public endpoints and valid credentials; no credential-bearing YAML is stored in the cache. A failed request clears the display to unknown rather than leaving a stale green state.

## API

The existing authenticated node and listener routes are used:

- `GET /api/v1/nodes/runtime-status` returns the runtime status of all local nodes.
- `POST /api/v1/nodes/:id/check` runs one fresh read-only check for a single node.
- `/api/v1/listeners` exposes the same aliases.

The list endpoint returns an array, and a single check returns one object. `GET /api/v1/nodes/runtime-status?summary=true` performs the same socket inspection but returns an empty `endpoints` array, which suits page polling; full endpoints are fetched when the drawer is opened or a manual check is run. Omitting `summary=true` keeps the full list. A single check always returns full endpoints.

Full response example:

```json
{
  "id": 1,
  "state": "listening",
  "reason": "sockets_bound",
  "checked_at": "2026-01-01T00:00:00Z",
  "endpoints": []
}
```

## Common status meanings

| Status tendency | Meaning |
|----------|------|
| Enabled but unavailable | The configuration has not been applied, the core is not running, a port conflict exists, or the check failed. |
| Applied but unknown | The panel cannot reach the core API, or the check request failed. |
| Applied but unknown (mTLS) | The node requires a client certificate (`require-any` / `require-and-verify`) but no diagnostic client certificate and private key are configured. The reason is `client_certificate_required`, and the test client is not started. Add the diagnostic certificate under the node's Security settings and test again. |
| Check passed | Reachability has been verified through the exported client path rather than a listening port alone. |

## Troubleshooting

1. Confirm that **Generate → Validate → Apply** has been run.
2. Check the core and panel logs for bind and TLS errors.
3. Verify that the public address, port and certificate match the exported URI.
4. Re-run the check after a credential change to avoid a stale cache.

Field and stage details are documented by the diagnostics drawer and the API responses of the current build.
