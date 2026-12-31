---
title: Share / Subscription
description: 3m-ui · Share / Subscription
---

# Share / Subscription

The Share page is organised per user. Once a user is selected, two tabs are offered: `?tab=sub` for the subscription and `?tab=uri` for per-node URIs. The selected user and tab are recorded in `?user=<id>&tab=...` in the URL so a link can open that view directly (`tab` accepts only `sub` or `uri` and defaults to `sub`).

## Subscription tab

The subscription tab renders the following links with `CopyField` inputs (labels use the active locale's translation; English labels shown):

| Label (English) | Link form | QR code shown inline |
|-----------------|-----------|----------------------|
| `Mihomo / Clash YAML` | Bare subscription URL (no `target`) | Yes (`qr` prop) |
| `Shadowrocket subscription` (Chinese: Shadowrocket（小火箭）订阅) | `?target=shadowrocket` | Yes (`qr` prop); an **Import into Shadowrocket** button (Chinese: 一键导入 Shadowrocket) below the QR code links to `shadowrocket://add/<URL-encoded subscription URL>` |
| `V2Ray / Base64` | `?target=v2ray` | No |
| `Sing-box JSON` | `?target=singbox` | No |
| `Loon` | `?target=loon` | No |
| `Surge` | `?target=surge` | No |
| `Quantumult X` | `?target=quanx` | No |
| `share.subHtml` label | `?html=1` | No |

Each `CopyField` is a read-only input with a copy button. Items with `qr` render a 160px `<QRCode>` directly below the input at all times; there is no toggle button. The page offers only one Quantumult X entry (`?target=quanx`, with `[server_local]`). A `?target=qx-nodes` link does not exist.

The base subscription URL (`shareUrl`) comes from the user record, and targeted links append `?target=<value>` (`&target=` when the URL already has a query string).

The format follows `?target=`. Without it, the `User-Agent` decides (including Shadowrocket mapping to the Base64 subscription). User subscription responses carry `Subscription-Userinfo` for traffic and expiry. See [Subscription formats & target](./subscription-formats).

## URI tab

The URI tab lists the user's bound nodes (`GET /api/v1/users/{id}/nodes`). Expanding a node on demand calls `GET /api/v1/nodes/{id}/uri`; every returned URI is shown in a copyable input with a QR code under the first one. When no node is bound, the page asks for listeners to be bound on the Users page first.

For protocols without share URIs such as Naive, the `/uri` endpoint returns an empty `uris` array. The tab does not display the `client_yaml` field; instead it shows the endpoint's `hint` (`no active users bound to this listener; bind users in User Management` when there are no credentials, otherwise `could not build share links for this protocol/config`). Call the API directly when you need `client_yaml` or the manual connection parameters.

## Other actions

- **Export all subscription links**: the header button calls `GET /api/v1/users/export-links`. The API itself returns JSON (`{"items": [...], "count": N}`). Each item contains `id`, `username`, `remark`, `group`, `tags`, `enabled`, `sub_token` and five subscription URLs: `subscription`, `subscription_clash`, `subscription_v2ray`, `subscription_shadowrocket` and `subscription_singbox` (no Loon, Surge or Quantumult X URLs). The frontend then joins `username`, `group` (empty string when null) and `subscription` with tabs into TSV text and copies it to the clipboard, showing a success toast with `count`. The button calls `exportUserLinks()` without arguments, so it does not pass the page's current user search or group filter to the API.
- **Rotate subscription token**: calls `POST /api/v1/users/{id}/subscription/rotate` to issue a new `sub_token` and refresh the view, invalidating the old subscription URL.

Share links and URIs contain credentials and are equivalent to account secrets; they should not be published.
