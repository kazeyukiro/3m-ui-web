---
title: "User limits: IP and subscription pull"
---

# User limits: IP and subscription pull

Two limit fields are stored on each proxy user, available on the Users page and through the API.

## IP limit (`ip_limit`)

The field caps the number of concurrent source IPs in core connection statistics. The panel polls Mihomo connections about every 5 seconds and closes connections from excess IPs; the limit applies after connections are established and never blocks handshakes.

- `0` or empty means unlimited.
- A positive integer sets the maximum number of distinct source IPs.

## Subscription pull limit (`sub_pull_limit`)

The field limits how often a subscription token can be fetched, reducing repeated refreshes after a token leak and pressure from abnormal client retries. Successful downloads are counted over a rolling 24-hour window; requests beyond the limit return `429`.

The HTML subscription page and client subscription downloads both count towards the limit.

## Related capabilities

- Traffic quota, expiry, first-use start and periodic reset: see [Users & traffic](./users-traffic).
- Per-node multiplier billing: see [Per-node traffic & multiplier](./node-traffic).

## Quick create

Quick create under Users (`POST /api/v1/users/quick`):

- The username may be left empty, in which case it is generated.
- A password and UUID are generated and shown once, in the response or dialog.
- Bind all nodes is optional.

## Related APIs

- User CRUD accepts `ip_limit` and `sub_pull_limit` on create and update.
- Subscriptions are served publicly at `/api/v1/client/sub/{token}` and its aliases.
