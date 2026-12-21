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

## What can be migrated

| Item | Notes |
| --- | --- |
| Users | Username, credentials, traffic limit, used traffic, IP limit, expiry, enabled flag, remark and group. |
| Nodes | Protocol, port and listen address, with a best-effort mapping of REALITY, WS, gRPC, XHTTP and TLS. |
| Bindings | The relations between users and nodes. |
| Traffic | Upload and download bytes, and the traffic limit. |
| Skipped | Unsupported protocols such as WireGuard, and inbounds without a port, are listed with a reason. |

## Import steps

1. Under **Settings → Security & backup**, choose a backup in the **Migrate from another panel** section.
2. The preview shows the source, the user, node and binding counts, warnings, skipped entries and the node list.
3. The four notes under **Please read before importing** should be read before **Confirm import** is used.
4. The result reports the created counts, any automatic renames and the filename of the pre-import backup.
5. Every imported node should then be checked on the Inbounds page and enabled manually.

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
