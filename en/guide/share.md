---
title: Share / Subscription
description: 3m-ui · Share / Subscription
---

# Share / Subscription

The Share page is organised per user. After selecting a user, two tabs are offered: `?tab=sub` for the subscription and `?tab=uri` for per-node URIs. The user and tab are recorded in `?user=<id>&tab=...`, so a link opens that view directly (`tab` accepts only `sub` or `uri`, default `sub`).

## Subscription tab

The subscription tab lists these links with `CopyField` (labels use the active locale; English labels shown):

| Label (English) | Link form | QR code shown inline |
|-----------------|-----------|----------------------|
| `Mihomo / Clash YAML` | Bare subscription URL (no `target`) | Yes (`qr` prop) |
| `Shadowrocket subscription` (Chinese: Shadowrocket（小火箭）订阅) | `?target=shadowrocket` | Yes (`qr`); an Import into Shadowrocket button (Chinese: 一键导入 Shadowrocket) below the QR code links to `shadowrocket://add/<URL-encoded subscription URL>` |
| `V2Ray / Base64` | `?target=v2ray` | No |
| `Sing-box JSON` | `?target=singbox` | No |
| `Loon` | `?target=loon` | No |
| `Surge` | `?target=surge` | No |
| `Quantumult X` | `?target=quanx` | No |
| `share.subHtml` label | `?html=1` | No |

Each `CopyField` is a read-only input with a copy button. Items with `qr` always render a 160px `<QRCode>` below the input; there is no toggle. Quantumult X has one entry (`?target=quanx`, with `[server_local]`); no `?target=qx-nodes` link exists.

The base URL (`shareUrl`) comes from the user record; targeted links append `?target=<value>` (`&target=` when a query string exists).

The format follows `?target=`; without it the `User-Agent` decides (Shadowrocket maps to the YAML subscription). User subscription responses carry `Subscription-Userinfo` for traffic and expiry. See [Subscription formats & target](./subscription-formats).

## URI tab

The URI tab lists the user's bound nodes (`GET /api/v1/users/{id}/nodes`). Expanding a node calls `GET /api/v1/nodes/{id}/uri`; each returned URI appears in a copyable input, with a QR code under the first. With no bound node, the page asks for binding on the Users page.

For protocols without share URIs such as Naive, `/uri` returns an empty `uris` array. The tab does not show `client_yaml`; it shows the endpoint's `hint` (`no active users bound to this listener; bind users in User Management` with no credentials, otherwise `could not build share links for this protocol/config`). Call the API directly for `client_yaml` or manual parameters.

## Other actions

- Export all subscription links: the header button calls `GET /api/v1/users/export-links`. The API returns JSON (`{"items": [...], "count": N}`); each item has `id`, `username`, `remark`, `group`, `tags`, `enabled`, `sub_token` and five subscription URLs: `subscription`, `subscription_clash`, `subscription_v2ray`, `subscription_shadowrocket` and `subscription_singbox` (no Loon, Surge or Quantumult X URLs). The frontend joins `username`, `group` (empty string when null) and `subscription` with tabs into TSV, copies it to the clipboard and shows a toast with `count`. The button calls `exportUserLinks()` with no arguments, so it passes no current user search or group filter.
- Rotate subscription token: calls `POST /api/v1/users/{id}/subscription/rotate`, issuing a new `sub_token`, refreshing the view and invalidating the old URL.

Share links and URIs contain credentials, equivalent to account secrets; do not publish them.
