---
title: WARP
description: 3m-ui · Cloudflare WARP account and server egress
---

# WARP

## Cloudflare WARP

3m-ui registers a Cloudflare WARP account, keeps it across restarts, injects a Mihomo outbound named `WARP`, and routes selected domains through it on the server.

## Settings

Settings → Proxy & Geo → Cloudflare WARP

1. Choose WireGuard (recommended for server egress) or MASQUE.
2. Register WARP creates the Cloudflare device, stores the account and builds the `WARP` outbound.
3. YAML preview is optional. Delete WARP account removes the row permanently, avoiding the SQLite `UNIQUE(panel_settings.key)` errors a soft delete leaves behind.

API:

- `GET /api/v1/system/warp` returns the status without secrets.
- `POST /api/v1/system/warp` registers and saves an account.
- `DELETE /api/v1/system/warp` deletes the account.
- `POST /api/v1/system/templates/warp/register` is a legacy endpoint that also saves unless `?nosave=1` is given.

## Server egress

Routing → Server egress

1. WARP domains: one per line, or a `GEOSITE:name` entry.
2. Other rules can be added; default `MATCH,DIRECT`.
3. Save → Generate & apply is required before domains reach the served `config.yaml`.

The generator injects a WireGuard outbound `WARP` with the Cloudflare peer public key and `allowed-ips`, and prepends `DOMAIN-SUFFIX,…,WARP` rules.

With WARP domains configured but no saved account, applying the configuration fails with an explicit error.

## Limits

WARP does not guarantee access to streaming or AI services; the domain list stays under the operator's control.
