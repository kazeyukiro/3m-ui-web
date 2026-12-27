---
title: Migrate from another panel
description: 3m-ui · Migrate from another panel
---

# Migrate from another panel

3m-ui can read backups exported by 3x-ui and s-ui and append their users and nodes to the current panel.

> Import only appends data and never replaces or overwrites the existing database. A timestamped backup is created automatically before the import starts.

## Supported backups

- 3x-ui, classic v2 (`inbounds.settings.clients`) and the split-table v3 layout (`client_records` and `client_inbounds`).
- s-ui, with the `clients`, `inbounds` and `tls` tables.
- Container formats: a raw `.db`, `.zip`, `.gz` or `.tar.gz`. A backup produced by this panel is recognised and redirected to Restore.
- Xray configuration files: a `config.json` with top-level `inbounds` or `outbounds`, used to import server outbounds, groups and routing rules.

## What can be migrated

| Item | Notes |
| --- | --- |
| Users | Username, credentials, traffic limit, used traffic, IP limit, expiry, enabled flag, remark and group. |
| Nodes | Protocol, port and listen address, with a best-effort mapping of REALITY, WS, gRPC, XHTTP and TLS. |
| Bindings | The relations between users and nodes. |
| Traffic | Upload and download bytes, and the traffic limit. |
| Server outbounds | Proxy outbounds parsed from Xray `outbounds` and `xrayTemplateConfig` in `settings`, written to Outbounds. |
| Groups | Xray `routing.balancers` mapped to Mihomo `url-test` or `load-balance` groups, with members resolved by selector prefix. |
| Routing rules | Xray `routing.rules` mapped for domain, IP, GEOIP, GEOSITE, port and network conditions; `freedom` and `blackhole` targets become `DIRECT` and `REJECT`. |
| Conversion log | Records each mapping, strategy approximation, rename, skip and non-expressible field; shown in preview and results and available for download. |
| Skipped | Unsupported protocols such as WireGuard, and inbounds without a port, are listed with a reason. |

## Import steps

1. Under **Settings → Security & backup**, choose a backup in the **Migrate from another panel** section.
2. The preview shows the source, the user, node and binding counts, warnings, skipped entries and the node list.
3. The four notes under **Please read before importing** should be read before **Confirm import** is used.
4. The result reports the created counts, any automatic renames and the filename of the pre-import backup.
5. Every imported node should then be checked on the Inbounds page and enabled manually.

### Importing Xray outbounds and routing

Uploading `config.json`, or a 3x-ui backup containing `xrayTemplateConfig`, adds server outbounds, groups, routing rules and a conversion log to the preview.

- Addresses follow Xray's actual fields: `settings.vnext[].address` or `settings.servers[]`, with transport under `streamSettings`. The output uses Mihomo keys such as `ws-opts`, `grpc-opts`, `xhttp-opts` and `reality-opts`. VMess outbounds explicitly receive `alterId: 0`.
- In `routing.balancers`, `strategy.type` of `random` or `leastPing` maps to `url-test`; other strategies map to `load-balance`, with the difference recorded in the log.
- Rule ports and `network` are appended as `AND` conditions. A `freedom` or `blackhole` target is rewritten to `DIRECT` or `REJECT`. Fields Mihomo cannot express directly, such as `userEmail`, `inboundTag` and `sourceIP`, are written to the conversion log instead of being dropped silently.
- Imported rules are inserted before the existing `MATCH` rule so that `MATCH` stays last. Duplicate outbound and group names receive an `_imported` suffix, and group member references are updated to match.
- Outbounds and routing are written to the database, and **Apply** must be run before they take effect in the running Mihomo process.

Both the preview and result dialogs offer a **Download conversion log** button backed by `GET /api/v1/system/backup/migrate/log`, which returns `migration-conversion-log.txt`. The import result also exposes `outbounds_created`, `rules_created` and `conversion_log` for scripted checks.

## Important notes

- Imported nodes arrive disabled with status `inactive`, so an unreviewed listener never goes live.
- 3x-ui and s-ui run on Xray or sing-box, whereas 3m-ui runs on Mihomo. Node configurations are best-effort mappings and have to be checked manually.
- Naive inbounds from s-ui / sing-box migrate as native `naive` listeners instead of being downgraded to `http`: `network` maps to Mihomo's list form and `quic_congestion_control` maps to `congestion-controller`. Source certificates are stored as file paths and are not imported; the panel self-signs on enable when QUIC is used.
- Subscription URLs (`sub_token`) are regenerated, so clients have to import their subscription again.
- Duplicate usernames, node names and UUIDs are renamed or regenerated automatically; existing rows are never overwritten.
- A preview writes nothing, and an import runs in a single transaction, so a failure cannot leave partial data behind.
- The automatic backup is written to `backups/pre-migration-*.zip` beside the database and can be used to roll back.

## Restore guard

Restore replaces the entire database, so a backup from another panel uploaded there would destroy the installation. The endpoint therefore detects 3x-ui and s-ui backups and returns HTTP **400** with a pointer to migration import.

## API

Both endpoints require an administrator JWT and accept the multipart field `database`.

```
POST /api/v1/system/backup/migrate/preview
POST /api/v1/system/backup/migrate/import
```

A preview is read-only and masks credentials, while an import appends data. All fields are documented in `openapi.yaml` and shown in the Settings preview.
