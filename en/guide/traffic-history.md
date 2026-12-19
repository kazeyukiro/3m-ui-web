---
title: Traffic history and live rates
description: 3m-ui · Traffic history and live rates
---

# Traffic history and live rates

At the end of each collection cycle (5 seconds by default), the panel computes the upload and download increments for every user. When a user has a non-zero increment, it is added to the account usage and written to the `traffic_records` table, keyed by user and time, where it serves the history charts and range queries; cycles without traffic produce no rows. Live rates come from the difference between two successful collections, divided by the elapsed time and expressed in bytes per second.

History and account usage are maintained separately. Purging history deletes rows from `traffic_records` only; it does not change a user's used traffic, upload and download totals or quota checks, and it does not affect the `Subscription-Userinfo` response header.

## Where it appears

- **Traffic → Traffic history**: at the top of the Traffic page, select a user to see upload and download curves. Ranges are `1h`, `6h`, `24h`, `7d` and `30d`; the aggregation interval can be automatic or any value allowed for the selected range. On first load the user with the highest used traffic is selected. The chart refreshes automatically after history is cleared.
- **Traffic → Traffic by user**: the user table has upload rate and download rate columns in bytes per second. **Clear history** on a row removes that user's records only.
- **Settings → Traffic reset**: in addition to the monthly reset day, provides **History retention (days)** and **Clear all traffic history**. A retention value of `0` keeps history indefinitely, and the maximum is `3650` days.
- **Subscription information page**: the built-in page adds a collapsible **Traffic trend** card below the account summary, offering `1h`, `24h`, `7d` and `30d` with the same interval choices as the panel. Custom templates can read the `HistoryURL` field of the ViewModel and query the history endpoint directly.

## Live rates

Each user object returned by `GET /api/v1/traffic/users` includes `upload_rate` and `download_rate` in bytes per second. The values are calculated over the actual interval between two successful collections rather than an assumed cycle. They are cleared when a collection fails, and a rate that has not been updated for more than 30 seconds reads `0`. The fields are informational and are not used for billing.

## History queries

The panel endpoint and the subscription-token endpoint accept the same parameters and return the same structure.

### Parameters

| Parameter | Values | Default | Notes |
|-----------|--------|---------|-------|
| `range` | `1h`, `6h`, `24h`, `7d`, `30d`, `90d` | `24h` | The window ends at the current time and extends backwards. |
| `interval` | `auto`, or `<n>m`, `<n>h`, `<n>d` | `auto` | The minimum interval is `1m`. |

`auto` selects a fixed interval per range so that the response contains roughly 60 to 120 points:

| `range` | `auto` interval |
|---------|-----------------|
| `1h` | `1m` |
| `6h` | `5m` |
| `24h` | `15m` |
| `7d` | `2h` |
| `30d` | `6h` |
| `90d` | `24h` |

Buckets are aligned downwards to multiples of the interval from the Unix epoch. Empty buckets between `from` and `to` are filled with zeros, so `points` is always a continuous series. A response is limited to 1500 points; a range and interval combination that exceeds the limit returns `400`.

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

`total_upload_bytes` and `total_download_bytes` are the sums of the buckets in the requested window, not the user's lifetime totals. `time`, `from` and `to` are UTC timestamps.

### Endpoints

| Method and path | Authentication | Notes |
|-----------------|----------------|-------|
| `GET /api/v1/traffic/history?user_id=1&range=24h&interval=auto` | Admin token | A missing or invalid `user_id` returns `400`, an unknown user returns `404` and invalid parameters return `400`. |
| `DELETE /api/v1/traffic/history?user_id=1` | Admin token | Deletes the history of one user and returns `{ "deleted": n }`. |
| `DELETE /api/v1/traffic/history` | Admin token | Deletes all history and returns `{ "deleted": n }`. |
| `GET /api/v1/client/sub/<token>/traffic/history` | Subscription token | Returns history for the user the token belongs to. An unknown token returns `404`, a disabled user returns `403`, invalid parameters return `400`, and the response carries `Cache-Control: no-store`. |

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

Manual cleanup works per user or globally. Both forms hard-delete rows from `traffic_records`, and the operation cannot be undone.

Automatic cleanup is controlled by the panel setting `traffic_retention_days`. A value of `0` disables it. When the value is greater than `0`, the scheduler runs a cleanup on the first tick after startup and then every 10 minutes, removing rows whose timestamp is earlier than the current time minus N × 24 hours. Invalid values are treated as `0`, and values above `3650` are capped at `3650`.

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
