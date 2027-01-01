---
title: Per-node traffic & multiplier
---

# Per-node traffic & multiplier

## Traffic multiplier

Each listener can carry a traffic multiplier (`traffic_multiplier`), applied to a user's quota as:

```text
billed = actual_bytes × node_multiplier
```

With a multiplier of `1.5`, 1 GiB transferred counts as 1.5 GiB against `traffic_limit`; the billed value is rounded to the nearest integer.

## Behaviour

- The multiplier defaults to `1`. Values of zero or below are treated as `1`; values above `100` are limited to `100`.
- Per-node statistics show raw and billed usage where the data is available.
- A change applies only to later accounting. Historical rows keep the raw and billed bytes recorded at the time and are not recalculated.
- Quota already consumed by a user is not rewritten.

## Per-node stats

Node and user traffic statistics come from Mihomo connection data. A core reload or incomplete protocol fields can leave them briefly missing; after checking the listener configuration and user bindings, view the dashboard or Users statistics again.

## Tips

- Higher multipliers suit costly transit nodes, while `1` suits local or unmetered capacity.
- With user traffic limits and expiry, they support package-based quotas.
