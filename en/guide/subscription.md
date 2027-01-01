---
title: Subscriptions
description: 3m-ui · Subscriptions
---

# Subscriptions

Each user has a subscription URL of the form:

`/api/v1/client/sub/<token>`

With a custom `server.sub_path`, `<sub_path>/<token>` also serves subscriptions; target list and short-path rules are in [Subscription formats & target](./subscription-formats).

Common formats:

- No parameter and an unmatched or Clash/Mihomo User-Agent: Mihomo YAML.
- `?target=v2ray` or `?target=base64`: share links in standard Base64.
- `?target=shadowrocket`: Clash/Mihomo `proxies:`-only YAML filtered and normalized for Shadowrocket; also returned for a plain URL with a Shadowrocket User-Agent.
- `?target=singbox`: sing-box JSON.
- `?target=loon`, `?target=surge` or `?target=quanx`: native Loon, Surge and Quantumult X output generated locally without subconverter. Unsupported protocols or out-of-set values degrade to `# <node>: <reason>` comments; `quanx` writes the `[server_local]` section header. Headerless QX targets such as `?target=qx-nodes` do not exist; they return HTTP 400.

Without `?target=`, the format follows the User-Agent; the target list, UA matching order and Apple client matrix are in [Subscription formats & target](./subscription-formats).

The panel public URL should be reachable by clients; otherwise copied links carry the wrong hostname or port. A bare host is completed from the request scheme and port; see [Panel config](./panel-config).

Routing rules in a subscription come from client configuration or routing templates; the server does not forward traffic, and the server inbound typically ends in a rule such as `MATCH,DIRECT`.

`sub_pull_limit` is enforced on the user subscription path (HTTP 429 with `Retry-After: 3600` once the 24-hour limit is reached). See [Users & traffic](./users-traffic).

## Subscription information page

Appending `?html=1` to a user subscription URL opens the subscription information page:

`https://<panel-domain>/api/v1/client/sub/<token>?html=1`

`?target=html` and `?target=page` do the same; `?format=info` returns JSON metadata instead of HTML. The page is only available for user subscription tokens; a single-listener AccessToken never renders it.

Browser access: the panel serves the page when `Accept` starts with `text/html` and contains no `application/`. Typical browsers also send `application/xhtml+xml`, so a bare link usually returns YAML or Base64 by User-Agent; pass `?html=1` for the page. A result in Shadowrocket format (explicit `?target=shadowrocket`, the short path or UA detection) does not follow this rule and still returns Shadowrocket YAML.

The built-in page is single-file HTML, readable without JavaScript, with language switching, copy toasts and notice toggles with JavaScript:

| Section | Contents |
|---------|----------|
| Header | Page title (default `3m-ui 订阅`) and Chinese/English switch buttons |
| Notice block | Managed notices; pinned items carry the `open` class and a pin badge |
| QR card | Encodes the bare subscription URL without `?target=` (including `web_path`), so the scanning client fetches a format for its own User-Agent. Caption mentions Mihomo / Clash / sing-box, plus Shadowrocket when the user has links Shadowrocket can use |
| One-tap import | Two `<a href>` buttons: One-tap import Clash / Mihomo (Chinese: 一键导入 Clash / Mihomo) and One-tap import Shadowrocket (Chinese: 一键导入 Shadowrocket（小火箭）). No sing-box deep-link button. The Shadowrocket button appears only when the user has links Shadowrocket can use |
| Copy buttons | Copy Shadowrocket subscription link (`?target=shadowrocket`, likewise only when the user has usable Shadowrocket links), Copy V2Ray / Base64 link (`?target=v2ray`) and Copy link (bare subscription URL) |
| Account summary | Traffic usage and remaining, expiry, upload and download totals, IP limit, days remaining, etc. |
| Node list | One row per share-link URI with a protocol badge, fragment name and metadata, a per-node copy button and the raw URI text, plus a "Copy all" button. Nodes without share links are marked "YAML configuration"; clicking expands a note and the node's Mihomo YAML (`proxies:` only), copied by the "Copy YAML configuration" button. "Copy all" copies share links only and, when YAML nodes exist, reports "Copied {n} node links; {m} YAML-only nodes were not included". With no share links to copy, it only reports "No node links to copy. Import the Clash / Mihomo subscription." |
| Traffic trend | Collapsible history card with `1h`, `24h` (default active), `7d` and `30d` range buttons backed by `HistoryURL`; see [Traffic history and live rates](./traffic-history) |

The node list includes every node of the default Mihomo subscription, so protocols without share URIs (such as Naive) are listed and marked "YAML configuration".

The CSP header carries per-response sha256 hashes for inline scripts without `unsafe-inline`, so inline scripts in both the built-in page and custom themes run.

### Interface language

The page has Chinese and English strings and resolves its language in this order:

1. The `?lang=zh` or `?lang=en` URL parameter (highest priority).
2. The `3m-ui-sub-lang` localStorage key, written when a header language button is clicked.
3. `navigator.language` (or `userLanguage`): values starting with `zh` select Chinese, everything else selects English.

`?lang=` is read by the page script; pass it with `?html=1`:

`https://<panel-domain>/api/v1/client/sub/<token>?html=1&lang=en`

Only `zh` and `en` are accepted; other values are ignored and fall through. Clicking a language button switches the page immediately and stores the choice, but reopening a URL with `?lang=` follows the parameter again. Use a URL without `?lang=` for a persistent manual choice.

### One-tap import (deep links)

The built-in template renders two deep links (`base` is the bare subscription URL):

| Button (English / Chinese) | Link form | Inner subscription parameter |
|----------------------------|-----------|------------------------------|
| One-tap import Clash / Mihomo / 一键导入 Clash / Mihomo | `clash://install-config?url=<url.QueryEscape(base + "?target=clash")>` | `?target=clash` |
| One-tap import Shadowrocket / 一键导入 Shadowrocket（小火箭） | `shadowrocket://add/<url.QueryEscape(base + "?target=shadowrocket")>` | `?target=shadowrocket` |

Both are plain `<a href>` elements, so clicks work without JavaScript (only the toast is lost). `SingboxDeepLink` (`sing-box://import-remote?url=...`, inner query encoded too) remains in the ViewModel for custom templates, but the built-in HTML renders no sing-box button; sing-box users can paste the `?target=singbox` link manually.

### Notice block

Notices are edited under Settings → Subscription page → Notice block, one per line. The parser (`parseNotices`) accepts:

```
date|title|details
*date|title|details
|title|details
```

- A leading `*` marks the notice pinned (the `*` is stripped and whitespace trimmed). Square brackets are not syntax; do not write `[*]`.
- Each line splits on `|` into at most three fields: three give date, title and details; two give date and title (not title and details); one gives the title. To omit the date, write `|title|details`.
- Empty lines and lines starting with `#` after trimming are skipped; lines with both title and details empty are dropped.
- At most the first 20 entries are kept. Newlines and tabs are removed and each field is truncated by Unicode rune count: date at most 24 characters, title 120, details 500.

The legacy Announcement (`Announce`) field is the fallback: when the notice block is empty and the legacy field is non-empty, it is shown as one pinned title-only notice.

### Subscription page settings and custom templates

Items under Settings → Subscription page that affect the information page:

| Setting | Description |
|---------|-------------|
| Page title | Page heading. A custom value also sets `Profile-Title`; an empty or default title makes `Profile-Title` fall back to the user's remark or username |
| Support link | Written to the `Support-Url` response header. The built-in HTML does not render it; custom templates can read `SubSupportURL` |
| Announcement | Legacy single notice; written to the `Announce` header and used as notice-block fallback |
| Notice block | Multi-line notice text in the format above |
| Encrypt URI list | Whether `target=uri` / `raw` outputs Base64 by default; on by default |
| Page template | Custom theme directory (`theme_dir`); empty selects the built-in page |

A custom template directory must be an absolute subdirectory of `/var/lib/3m-ui/themes`, `/etc/3m-ui/themes` or `/usr/local/share/3m-ui/themes` (`sanitizeThemeDir` and `allowedThemeRoots` reject anything else). The loader checks `index.html` then `sub.html` and parses them with Go's `html/template` against `ViewModel`; an empty directory or neither file falls back to the built-in page.

The ViewModel is additive: alongside existing fields it includes `URIItems` (`Name`, `Meta`, `Protocol`, `ProtocolKey`, `URI`, `Index`, `YAML`, `NoShareLink`), `Notices`, `SubShadowrocketURL`, `ShadowrocketDeepLink`, `SingboxDeepLink`, `HistoryURL`, `RemainBytesH` (remaining traffic; empty when unlimited), `IsUnlimited` (no traffic limit), `UploadBytesH` (upload), `DownloadBytesH` (download), `HasExpiry` (expiry is set), `IsExpired` (expired), `DaysLeft` (whole days until expiry; ≤ 0 when expired), `NodeCount` (number of nodes listed), `ClashDeepLink` (Clash import link), and `HasShadowrocketLinks` (user has Shadowrocket-compatible nodes), available to custom templates. `HistoryURL` already contains the user's subscription token and returns the same JSON structure as the panel history endpoint.

- `URIItems` (`[]URIItem`): `YAML` (`string`) is the Mihomo configuration of a node without a share link, in which case `URI` is empty; `NoShareLink` (`bool`) is `true` when the node can only be imported through the configuration subscriptions. Nodes with share links have an empty `YAML` and `NoShareLink` set to `false`.
- `Links` (`[]string`) contains only the URIs of nodes with share links; the complete list is in `URIItems`, which custom templates can iterate to show every node.
- Each entry in `Notices` (`[]NoticeItem`) has `Date`, `Title` and `Desc` (`string`), and `Pinned` (`bool`).
- Existing fields: `Username` (username), `Remark` (remark), `Enabled` (enabled), `Online` and `IsOnline` (online), `TrafficUsed` (traffic used), `TrafficLimit` (traffic limit), `UploadBytes` / `DownloadBytes` (uploaded / downloaded bytes), `TrafficUsedH` (formatted traffic used), `TrafficLimitH` (formatted traffic limit, ∞ when unlimited), `TrafficPct` (usage percentage, 0–100; 0 when unlimited or unknown), `ExpireTime` (expiry, UTC), `IPLimit` (IP limit), `SubURL` (base subscription URL), `SubV2RayURL` (`?target=v2ray` subscription URL), `SubTitle` (title from the subscription page settings), `SubSupportURL` (support link), `Announce` (legacy announcement), `PageTitle` (page heading) and `SubQRDataURI` (PNG QR code data URI of `SubURL`).
