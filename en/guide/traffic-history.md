---
title: Traffic history and live rates
description: 3m-ui · Traffic history and live rates
---

# Traffic history and live rates

At the end of each collection cycle (5 seconds by default), the panel computes upload and download increments per user. A non-zero increment is added to account usage and written to the `traffic_records` table, keyed by user and time, for history charts and range queries; cycles without traffic produce no rows. Live rates take the difference between two successful collections, scaled by elapsed time into bytes per second.

History and live rates are maintained separately from account usage. Purging history only deletes rows from `traffic_records`; used traffic, upload and download totals, quota checks and the `Subscription-Userinfo` response header stay unchanged.

## Where it appears

- **Traffic → Traffic history**: at the top of the Traffic page, select a user to see upload and download curves. Ranges are `1h`, `6h`, `24h`, `7d` and `30d`; the interval is automatic or any value allowed for that range. The first load selects the user with the highest used traffic; the chart refreshes after history is cleared.
- **Traffic → Traffic by user**: the user table shows upload rate and download rate columns in bytes per second. **Clear history** on a row removes only that user's records.
- **Settings → Traffic reset**: besides the monthly reset day, offers **History retention (days)** and **Clear all traffic history**. A retention value of `0` keeps history indefinitely; the maximum is `3650`.
- **Subscription information page**: the built-in page adds a collapsible **Traffic trend** card below the account summary, with `1h`, `24h`, `7d` and `30d` and the same interval choices as the panel. Custom templates can read the ViewModel's `HistoryURL` to query the history endpoint directly.

## Live rates

Each user object from `GET /api/v1/traffic/users` includes `upload_rate` and `download_rate` in bytes per second. Rates use the actual interval between two successful collections and are cleared when a collection fails; a rate not updated for more than 30 seconds reads `0`. The fields are informational and not used for billing.

## History queries

The panel and subscription-token history endpoints share one set of query parameters and one response structure.

### Parameters

| Parameter | Values | Default | Notes |
|-----------|--------|---------|-------|
| `range` | `1h`, `6h`, `24h`, `7d`, `30d`, `90d` | `24h` | Extends backwards from the current time. |
| `interval` | `auto`, or `<n>m`, `<n>h`, `<n>d` | `auto` | Minimum interval is `1m`. |

`auto` picks a fixed interval per range, keeping about 60 to 120 points:

| `range` | `auto` interval |
|---------|-----------------|
| `1h` | `1m` |
| `6h` | `5m` |
| `24h` | `15m` |
| `7d` | `2h` |
| `30d` | `6h` |
| `90d` | `24h` |

Buckets align downwards to interval multiples from the Unix epoch; empty buckets between `from` and `to` are zero-filled, so `points` is always continuous. A response holds at most 1500 points; a range and interval combination beyond that returns `400`.

### Response

```json
{
  "user_id": 1,
  "range": "24h",
  "from": "2026-12-14T00:00:00Z",
  "to": "2026-12-15T00:00:00Z",
  "interval_seconds": 900,
  "points": [
    { "time": "2026-12-14T00:00:00Z", "upload_bytes": 1024, "download_bytes": 4096 },
    { "time": "2026-12-14T00:15:00Z", "upload_bytes": 0, "download_bytes": 0 }
  ],
  "total_upload_bytes": 1024,
  "total_download_bytes": 4096
}
```

`total_upload_bytes` and `total_download_bytes` sum the buckets in the window and are not lifetime totals. `time`, `from` and `to` are UTC.

### Endpoints

| Method and path | Authentication | Notes |
|-----------------|----------------|-------|
| `GET /api/v1/traffic/history?user_id=1&range=24h&interval=auto` | Admin token | Missing or invalid `user_id` returns `400`, an unknown user `404`, invalid parameters `400`. |
| `DELETE /api/v1/traffic/history?user_id=1` | Admin token | Deletes one user's history and returns `{ "deleted": n }`. |
| `DELETE /api/v1/traffic/history` | Admin token | Deletes all history and returns `{ "deleted": n }`. |
| `GET /api/v1/client/sub/<token>/traffic/history` | Subscription token | Returns history for the token's user; an unknown token returns `404`, a disabled user `403`, invalid parameters `400`, and the response carries `Cache-Control: no-store`. |

The subscription-token endpoint never accepts `user_id`. Besides `/api/v1/client/sub/<token>/traffic/history`, the same handler is registered at `/sub/<token>/traffic/history` and `/api/client/sub/<token>/traffic/history`; with a custom `sub_path`, the path is `<sub_path>/<token>/traffic/history`.

```bash
# Panel query and cleanup
curl -H "Authorization: Bearer <token>" \
  "https://panel.example.com/api/v1/traffic/history?user_id=1&range=24h&interval=auto"

curl -X DELETE -H "Authorization: Bearer <token>" \
  "https://panel.example.com/api/v1/traffic/history?user_id=1"

# Query from a subscription template
curl "https://panel.example.com/api/v1/client/sub/<sub_token>/traffic/history?range=7d&interval=1h"
```

## Cleanup and retention

Manual cleanup runs per user or globally, hard-deleting rows from `traffic_records` and cannot be undone.

Automatic cleanup is controlled by the setting `traffic_retention_days`: `0` disables it; above `0`, the scheduler cleans once on its first tick after startup and then every 10 minutes, removing rows earlier than the current time minus N × 24 hours. Invalid values act as `0`; values above `3650` are capped at `3650`.

The setting is read and written through the panel settings endpoint as a string:

```bash
# Read current settings
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/panel-settings

# Keep the last 7 days of history
curl -X PUT -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"traffic_retention_days":"7"}' \
  https://panel.example.com/api/v1/panel-settings
```

## See also

- [Users & traffic](./users-traffic)
- [Per-node traffic & multiplier](./node-traffic)
- [Subscriptions](./subscription)
- [System settings](./system-settings)
