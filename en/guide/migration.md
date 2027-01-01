---
title: Migrate from another panel
description: 3m-ui · Migrate from another panel
---

# Migrate from another panel

3m-ui reads backups exported by 3x-ui and s-ui and appends their users and nodes to the current panel.

> Import only appends data and never replaces or overwrites the existing database; a timestamped backup is created automatically before the import starts.

## Supported backups

- 3x-ui: classic v2 (`inbounds.settings.clients`) and the split-table v3 layout (`client_records` / `client_inbounds`).
- s-ui: the `clients`, `inbounds` and `tls` tables.
- Containers: a raw `.db`, `.zip`, `.gz` or `.tar.gz`. A backup produced by this panel is detected and redirected to Restore.
- Xray configuration: a `config.json` with top-level `inbounds` or `outbounds`, used to import server outbounds, groups and routing rules.

## What can be migrated

| Item | Notes |
| --- | --- |
| Users | Username, credentials, traffic limit, used traffic, IP limit, expiry, enabled flag, remark and group. |
| Nodes | Protocol, port and listen address, plus a best-effort mapping of REALITY, WS, gRPC, XHTTP and TLS. |
| Bindings | The relations between users and nodes. |
| Traffic | Upload and download bytes, and the traffic limit. |
| Server outbounds | Proxy outbounds parsed from Xray `outbounds` and `xrayTemplateConfig` under `settings`, written to Outbounds. |
| Groups | Xray `routing.balancers` mapped to Mihomo `url-test` or `load-balance` groups, members resolved by selector prefix. |
| Routing rules | Xray `routing.rules` mapped for domain, IP, GEOIP, GEOSITE, port and network conditions; `freedom` and `blackhole` targets become `DIRECT` and `REJECT`. |
| Conversion log | Records each mapping, strategy approximation, rename, skip and non-expressible field; shown in preview and results and available for download. |
| Skipped | Unsupported protocols such as WireGuard, and inbounds without a port, listed with a reason. |

## Import steps

1. Under **Settings → Security & backup**, open **Migrate from another panel** and choose a backup.
2. Review the preview: source, user, node and binding counts, warnings, skipped entries and the node list.
3. Read the four notes under **Please read before importing**, then click **Confirm import**.
4. Check the created counts, any conflict renames and the pre-import backup filename in the result.
5. Verify each imported node on the Inbounds page, then enable it manually.

### Importing Xray outbounds and routing

Uploading `config.json`, or a 3x-ui backup containing `xrayTemplateConfig`, adds parsed server outbounds, groups, routing rules and a conversion log to the preview.

- Addresses follow Xray's real fields: `settings.vnext[].address` or `settings.servers[]`; transport sits under `streamSettings`, and output uses Mihomo keys such as `ws-opts`, `grpc-opts`, `xhttp-opts` and `reality-opts`. VMess outbounds explicitly receive `alterId: 0`.
- In `routing.balancers`, a `strategy.type` of `random` or `leastPing` maps to `url-test`; the rest map to `load-balance`, with the difference noted in the log.
- Rule ports and `network` are appended as `AND` conditions; a `freedom` or `blackhole` target is rewritten to `DIRECT` or `REJECT`. Fields Mihomo cannot express directly, such as `userEmail`, `inboundTag` and `sourceIP`, go to the conversion log instead of being dropped silently.
- Imported rules are inserted before the existing `MATCH` rule, keeping `MATCH` last. Duplicate outbound and group names receive an `_imported` suffix, and member references are rewritten to match.
- Outbounds and routing reach the database first; **Apply** is still required before they enter the running Mihomo.

Both the preview and result dialogs offer **Download conversion log**, backed by `GET /api/v1/system/backup/migrate/log`, which returns `migration-conversion-log.txt`. The import result exposes `outbounds_created`, `rules_created` and `conversion_log` for scripted checks.

## Important notes

- Imported nodes arrive disabled with status `inactive`, so an unreviewed listener never goes live.
- 3x-ui and s-ui run on Xray or sing-box, whereas 3m-ui runs on Mihomo; node configurations are best-effort mappings and require manual checking.
- Naive inbounds from s-ui / sing-box migrate as native `naive` listeners instead of being downgraded to `http`: `network` maps to Mihomo's list form and `quic_congestion_control` maps to `congestion-controller`. Source certificates are stored as file paths and not imported; the panel self-signs on enable when QUIC is used.
- Subscription URLs (`sub_token`) are regenerated, so clients must import their subscription again.
- Duplicate usernames, node names and UUIDs are renamed or regenerated automatically; existing rows are never overwritten.
- A preview writes nothing; an import runs in one transaction, so a failed step leaves no partial records.
- The automatic backup is written to `backups/pre-migration-*.zip` beside the database and can be used to roll back.

## Restore guard

Restore replaces the whole database, so uploading another panel's backup there would destroy the installation. The entry point detects 3x-ui and s-ui backups and returns HTTP **400**, pointing to migration import instead.

## API

Both endpoints require an administrator JWT and take the multipart field `database`.

```
POST /api/v1/system/backup/migrate/preview
POST /api/v1/system/backup/migrate/import
```

A preview is read-only and masks credentials; an import only appends. Field definitions are in `openapi.yaml` and in the preview returned on the settings page.
