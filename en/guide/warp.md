---
title: WARP
description: 3m-ui · Cloudflare WARP account and server egress
---

# WARP

## Cloudflare WARP

3m-ui can register a Cloudflare WARP account and keep it across restarts, inject a Mihomo outbound named `WARP`, and route selected domains through it on the server.

## Settings

**Settings → Proxy & Geo → Cloudflare WARP**

1. WireGuard or MASQUE is selected first; WireGuard is recommended for server egress.
2. **Register WARP** creates a device at Cloudflare, stores the account and builds the `WARP` outbound.
3. A YAML preview is optional. **Delete WARP account** removes the row permanently, which avoids the SQLite `UNIQUE(panel_settings.key)` errors that a soft delete would leave behind.

API:

- `GET /api/v1/system/warp` returns the status without secrets.
- `POST /api/v1/system/warp` registers and saves an account.
- `DELETE /api/v1/system/warp` deletes the account.
- `POST /api/v1/system/templates/warp/register` is a legacy endpoint that also saves unless `?nosave=1` is given.

## Server egress

**Routing → Server egress**

1. The WARP domain list takes one domain per line, or a `GEOSITE:name` entry.
2. Additional rules can be added; the default is `MATCH,DIRECT`.
3. **Save → Generate & apply** is required before the domains appear in the served `config.yaml`.

The generator injects a WireGuard outbound named `WARP`, with the Cloudflare peer public key and `allowed-ips`, and prepends `DOMAIN-SUFFIX,…,WARP` rules.

When WARP domains are configured without a saved account, applying the configuration fails with an explicit error.

## Limits

WARP does not guarantee access to streaming or AI services, and the domain list remains under the operator's control.
