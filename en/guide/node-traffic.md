---
title: Per-node traffic & multiplier
---

# Per-node traffic & multiplier

## Traffic multiplier

Each listener can carry a traffic multiplier (`traffic_multiplier`), which is applied to a user's quota as:

```text
billed = actual_bytes × node_multiplier
```

With a multiplier of `1.5`, for example, 1 GiB transferred is counted as 1.5 GiB against `traffic_limit`. The billed value is rounded to the nearest integer.

## Behaviour

- The multiplier defaults to `1`. Values of zero or below are treated as `1`, and values above `100` are limited to `100`.
- Per-node statistics show both raw and billed usage where the data is available.
- A change applies only to future accounting. Historical rows retain the raw and billed bytes recorded at the time and are not recalculated.
- Quota already consumed by a user is not rewritten.

## Per-node stats

Node and user traffic statistics are derived from Mihomo connection data. A core reload, or protocol fields that are incomplete, can leave them briefly empty; the listener configuration and user bindings should be checked, after which the dashboard and Users page can be observed again.

## Tips

- Higher multipliers suit expensive transit nodes, while `1` suits local or unmetered capacity.
- Combined with user traffic limits and expiry, they support package-style plans.
