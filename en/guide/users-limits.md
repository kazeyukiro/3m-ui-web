---
title: "User limits: IP and subscription pull"
---

# User limits: IP and subscription pull

The following controls are stored on each proxy user and are available on the Users page and through the API.

## IP limit (`ip_limit`)

The limit caps the number of **concurrent source IPs** observed in the core connection statistics. The panel polls Mihomo connections roughly every five seconds and closes connections from excess IPs; handshakes are not blocked.

- `0` or empty means unlimited.
- A positive integer sets the maximum number of distinct source IPs.

## Subscription pull limit (`sub_pull_limit`)

This limit controls how often a user's subscription token may be fetched, which reduces the impact of leaked tokens, aggressive refresh loops and misbehaving clients. Successful downloads are counted over a rolling 24-hour window, and requests beyond the limit return `429`.

Both the HTML subscription page and client subscription downloads count towards the limit.

## Related capabilities

- Traffic quota, expiry, first-use start and periodic reset are described in [Users & traffic](./users-traffic).
- Per-node multiplier billing is described in [Per-node traffic & multiplier](./node-traffic).

## Quick create

The Users page offers **Quick create**, also available as `POST /api/v1/users/quick`:

- The username may be left empty, in which case it is generated.
- A password and UUID are generated and shown once, in the dialog and in the response.
- **Bind all nodes** is optional.

## Related APIs

- User CRUD accepts `ip_limit` and `sub_pull_limit` on create and update.
- Subscriptions are served publicly at `/api/v1/client/sub/{token}` and its aliases.
