---
title: Users & traffic
description: 3m-ui · Users & traffic
---

# Users & traffic

### Quick create

**Quick create** on the Users page accepts an optional username, which is generated when left empty, together with an optional **Bind all nodes** flag; a password and UUID are generated as well. The plain credentials are shown once in a dialog.

The corresponding API is `POST /api/v1/users/quick` with a body of `{ "username"?: string, "bind_all_listeners"?: boolean, "remark"?: string }`, and the response contains `{ user, password, uuid }`. A full create remains `POST /api/v1/users`. The OpenAPI document is served at `GET /api/v1/openapi.yaml`.

### Traffic and limits

- A user carries a total traffic quota, an expiry date, an IP limit and a subscription pull limit, together with related fields.
- Per-node accounting applies the multiplier of each node during billing.
- Online status is derived from core connections, so a brief offline state during a reload is expected.

### Limit fields

| Field | Meaning |
|-------|---------|
| `ip_limit` | `0` means unlimited concurrent source IPs. When set, the panel polls Mihomo connections about every **5 seconds** and closes connections from excess IPs; handshakes are not blocked. |
| `sub_pull_limit` | `0` means unlimited. This is the maximum number of successful subscription downloads over a **rolling 24 hours**; requests beyond it return **429**. |

### Live rates and history

The **Traffic** page shows upload and download rates per user in bytes per second and provides a history chart at the top of the page with selectable ranges and intervals. Records are stored in the `traffic_records` table, can be queried by time range and purged, and purging leaves used traffic and quotas unchanged. Parameters, endpoints and retention are covered in [Traffic history and live rates](./traffic-history).

### Per-node traffic & multiplier

Each node carries a traffic multiplier, which defaults to 1. Raw bytes on that node multiplied by the multiplier are added to the user's `traffic_used`.

**Node traffic** on the Users page shows raw and billed usage per node; the API is `GET /api/v1/users/{id}/node-traffic`.

### User fields (summary)

| Field | Notes |
|-------|--------|
| Username | Unique; the name becomes available again after a hard delete. |
| Remark | Display name, and the fallback for the subscription title. |
| Enabled | When disabled, authentication and subscription requests fail. |
| Traffic limit | Bytes; `0` means unlimited. |
| Traffic used | Cumulative upload and download, with multipliers applied where relevant. |
| Expiry | Optional; the cycle and renewal fields follow the current UI. |

Device and security options follow the fields present in the current panel build; where a field has been removed or renamed, the Release notes take precedence.
