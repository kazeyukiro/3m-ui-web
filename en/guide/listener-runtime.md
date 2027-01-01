---
title: Listener runtime status
---

# Listener runtime status

The Inbounds page shows enablement and actual availability separately. The main badge reports the connectivity check result: pass, fail, checking, untested, unknown or disabled. A listening socket alone is not shown as usable. Selecting a node opens diagnostics; a cached result is reused while valid, otherwise the exported client endpoints are checked. Saving and enabling a node also triggers a check. The drawer separates the stages of socket observation, client configuration, test client start, authentication and proxy access.

Socket polling runs only while the page is visible and never starts a test client. End-to-end results stay in memory for about a minute and are invalidated when the applied configuration, service process or exported client configuration changes. Reading the cache re-exports the current configuration and verifies its hash, which covers public endpoints and valid credentials; no credential-bearing YAML is stored. A failed request sets the display to unknown instead of a stale pass.

## API

The existing authenticated node and listener routes are used:

- `GET /api/v1/nodes/runtime-status` returns the runtime status of all local nodes.
- `POST /api/v1/nodes/:id/check` runs one read-only check for a single node without reusing the cache.
- `/api/v1/listeners` exposes the same aliases.

The list endpoint returns an array, a single check one object. `GET /api/v1/nodes/runtime-status?summary=true` performs the same socket inspection with an empty `endpoints` array, suited to page polling; the drawer or a manual check fetches full endpoints. Omitting `summary=true` keeps the full list; a single check always returns full endpoints.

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
| Applied but unknown (mTLS) | The node requires a client certificate (`require-any` / `require-and-verify`) but no diagnostic client certificate and private key are configured. Reason: `client_certificate_required`; the test client is not started. Add the diagnostic certificate under the node's Security settings and test again. |
| Check passed | Reachability is verified through the exported client path, not a listening port alone. |

## Troubleshooting

1. Confirm that Generate → Validate → Apply has been run.
2. Check the core and panel logs for bind and TLS errors.
3. Verify that the public address, port and certificate match the exported URI.
4. Re-run the check after a credential change to avoid a stale cache.

Field and stage details come from the diagnostics drawer and API responses of the current build.
