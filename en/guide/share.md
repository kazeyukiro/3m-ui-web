---
title: Share / Subscription
description: 3m-ui · Share / Subscription
---

# Share / Subscription

The Share page is organised per user. Once a user has been selected, two tabs are offered, `?tab=sub` for the subscription and `?tab=uri` for per-node URIs. The selection is recorded in `?user=<id>`, so a link can open the page in that state.

## Subscription tab

The tab lists the user's subscription links, each of which can be copied or rendered as a QR code: `Mihomo / Clash YAML`, `V2Ray / Base64`, `Sing-box JSON`, `Loon`, `Surge`, `Quantumult X profile (import configuration)`, `Quantumult X nodes (add subscription)`, and the subscription information page at `?html=1`.

The two Quantumult X links serve identical node lines. `?target=quanx` begins with `[server_local]` for import as a configuration, whereas `?target=qx-nodes` carries no header and is used as a remote resource when a subscription is added; Quantumult X rejects a document with a section header in that position as `Response invalid`.

The format follows `?target=`. When the parameter is absent, the `User-Agent` decides: Clash and Mihomo receive YAML, v2rayNG receives Base64, sing-box receives JSON, and Loon, Surge and Quantumult X receive their native formats, with Quantumult X taking the `[server_local]` node section. Traffic and expiry information is returned in the `Subscription-Userinfo` response header.

## URI tab

The tab lists the nodes bound to the user and requests share URIs on demand through `GET /api/v1/nodes/{id}/uri`; the first URI is also rendered as a QR code. When no node is bound, the page asks for listeners to be bound on the Users page first. The bound list itself comes from `GET /api/v1/users/{id}/nodes`.

## Other actions

- **Export all subscription links** copies `username`, `group` and `subscription` to the clipboard as TSV through `GET /api/v1/users/export-links`.
- **Refresh list** and **Rotate subscription token** use `POST /api/v1/users/{id}/subscription/rotate`.

Share links and URIs contain credentials and are equivalent to account secrets; they should not be published.
