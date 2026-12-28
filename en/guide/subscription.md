---
title: Subscriptions
description: 3m-ui · Subscriptions
---

# Subscriptions

Each user has a subscription URL of the form:

`/api/v1/client/sub/<token>`

When a custom `server.sub_path` is configured, `<sub_path>/<token>` also serves subscriptions. The full target list and short-path rules are in [Subscription formats & target](./subscription-formats).

Common formats:

- With no parameter and an unmatched or Clash/Mihomo User-Agent: Mihomo YAML.
- `?target=v2ray` or `?target=base64`: share links encoded as standard Base64.
- `?target=shadowrocket`: share links filtered and normalized for Shadowrocket, encoded as Base64 (also returned automatically for a plain subscription URL requested with a Shadowrocket User-Agent).
- `?target=singbox`: sing-box JSON.
- `?target=loon`, `?target=surge` or `?target=quanx`: native Loon, Surge and Quantumult X output generated locally without subconverter. Unsupported protocols or out-of-set values are degraded to `# <node>: <reason>` comments; `quanx` writes the `[server_local]` section header. Headerless QX targets such as `?target=qx-nodes` do not exist in the panel and return HTTP 400.

When `?target=` is omitted, the format follows the client's User-Agent. The complete target list, User-Agent matching order and the Apple client matrix are in [Subscription formats & target](./subscription-formats).

The panel public URL should be reachable by clients; otherwise copied links carry the wrong hostname or port. A bare host is completed from the request's scheme and port; see [Panel config](./panel-config).

Routing rules in a subscription come from **client configuration or routing templates**; the server does not forward traffic on a user's behalf, and the server inbound typically ends in a rule such as `MATCH,DIRECT`.

`sub_pull_limit` is enforced on the user subscription path (returning HTTP 429 with `Retry-After: 3600` once the 24-hour window limit is reached). See [Users & traffic](./users-traffic).

## Subscription configuration templates

**Subscription configuration templates** under **Routing → Client subscription** provide a common Mihomo / Clash YAML skeleton (DNS, sniffing, rule providers and routing rules). A user's actual nodes are filled in when the subscription is fetched.

There are six built-in templates. The first three include fake-ip DNS, a `PROXY` select group and an `AUTO` url-test group; the remaining three are adapted from upstream Mihomo profiles:

| ID | Purpose | Rule source |
|----|---------|-------------|
| `builtin-cn` | Direct routing for mainland China domains and IPs | Built in |
| `builtin-ru` | RU direct routing | Built in |
| `builtin-ir` | IR direct routing | Built in |
| `builtin-myclash` | Full split routing with region, media, AI and ad groups and rule providers | [AIsouler/MyClash](https://github.com/AIsouler/MyClash) `Config/mihomoConfig.yaml` |
| `builtin-echs` | Multi-subscription routing with sub-rules, regional failovers and download balancers | [echs-top/proxy](https://github.com/echs-top/proxy) `mihomo.yaml` |
| `builtin-yixuan` | Region-based routing with Hong Kong, China, Singapore, Japan, US and exclusion groups | [YiXuanZX/rules](https://github.com/YiXuanZX/rules) `mihomo.yaml` |

The three adapted templates are prepared for subscription clients. Only standard Mihomo keys are retained; overwrite script variables, `proxies`, `proxy-providers`, `listeners` and TUN settings (including auto-route and DNS hijack) are removed, and `mixed-port` is set to `7890`. Policy suffixes that send name resolution through proxy groups are stripped from DNS server entries, `default-nameserver` contains pure IP addresses only, and rule-provider `proxy` and `path-in-bundle` fields are dropped so rule sets download directly without a startup dependency cycle. `include-all`, `include-all-providers` and `use` are normalized to `include-all-proxies`, and JavaScript regular expressions are rewritten for Go RE2; the low-ratio node expression using negative lookarounds is split into `filter` and `exclude-filter`. Health-check groups without a probe URL use `https://captive.apple.com`, the fake-ip range is normalized to `198.18.0.1/16`, and default selectors prefer a group containing all subscriber nodes. Rule-provider cache paths are isolated under `./ruleset/myclash/`, `./ruleset/echs/` and `./ruleset/yixuan/`. When a group's `filter` matches none of the subscriber nodes, rendering writes `REJECT` so the configuration remains valid for Mihomo without an unintended direct route. Clients must be able to reach the upstream URLs declared in `rule-providers`.
- Custom templates can be entered as YAML or fetched from a download URL. A built-in template can be copied into a custom entry for editing; the built-in entries themselves are read-only.
- Saving sanitizes the template: top-level `proxies`, `proxy-providers` and `listeners` are removed, references to concrete nodes inside groups are replaced with `include-all-proxies: true`, and `filter` / `exclude-filter` regular expressions are checked. Removed content is reported as warnings.
- Rendering expands the current user's nodes into an explicit `proxies` list according to `filter`, `exclude-filter` and `exclude-type`, leaving the other template fields intact. With no active template, the default subscription output is unchanged.
- Templates apply only to Mihomo / Clash YAML; `singbox`, `loon`, `surge`, `quanx`, `v2ray` and other native formats are unaffected.
- To preview one template, append `?template=<id>` to the subscription URL, for example `?template=builtin-cn`.
- A template with a source URL can refresh on an `auto_hours` schedule or on demand with **Fetch from link**. Downloads are limited to HTTP(S) and 2 MiB, and private or loopback addresses are blocked as an SSRF guard.

Template state lives in `panel_settings[subscription_profile_templates]`. Management endpoints under `/api/v1/sub-templates` are `GET ""` (list), `POST /active` (select active), `POST ""` (create), `PUT /:id` (edit), `DELETE /:id` (delete), `POST /fetch-url` (preview from link) and `POST /:id/fetch` (refresh from link).

## Subscription information page

Appending `?html=1` to a user subscription URL opens the **subscription information page**:

`https://<panel-domain>/api/v1/client/sub/<token>?html=1`

`?target=html` and `?target=page` do the same, and `?format=info` returns JSON metadata instead of HTML. The information page is only available for user subscription tokens; a single-listener AccessToken never renders it.

Browsers opening a bare subscription link: the panel also serves the HTML page when the `Accept` header starts with `text/html` and contains no `application/`. Typical browsers include values such as `application/xhtml+xml`, so opening the bare link usually returns YAML or Base64 according to the User-Agent. Pass `?html=1` explicitly for the page.

The built-in page is a single-file HTML document that stays readable without JavaScript and adds language switching, copy toasts and notice toggles with JavaScript:

| Section | Contents |
|---------|----------|
| Header | Page title (default `3m-ui 订阅`) and Chinese/English switch buttons |
| Notice block | Managed notices; pinned items carry the `open` class and a pin badge |
| QR card | Encodes the **bare subscription URL without `?target=`** (including `web_path`), so the scanning client fetches a format for its own User-Agent. Caption text mentions Mihomo / Clash / sing-box / Shadowrocket |
| One-tap import | Two `<a href>` buttons: **One-tap import Clash / Mihomo** (Chinese: 一键导入 Clash / Mihomo) and **One-tap import Shadowrocket** (Chinese: 一键导入 Shadowrocket（小火箭）). No sing-box deep-link button is rendered |
| Copy buttons | **Copy Shadowrocket subscription link** (`?target=shadowrocket`), **Copy V2Ray / Base64 link** (`?target=v2ray`) and **Copy link** (bare subscription URL) |
| Account summary | Traffic usage and remaining, expiry, upload and download totals, IP limit, days remaining, etc. |
| Node list | One row per share-link URI with a protocol badge, fragment name and metadata, a per-node copy button and the raw URI text, plus a "copy all" button |
| Traffic trend | Collapsible history card with `1h`, `24h` (default active), `7d` and `30d` range buttons backed by `HistoryURL`; see [Traffic history and live rates](./traffic-history) |

The node list is populated from the decoded `GenerateUserBase64Subscription` links. Consequently, **protocols without share URIs (such as Naive, HTTP and SOCKS) do not appear in the node list**, even though they are included in the `?target=mihomo` YAML.

The Content-Security-Policy header carries per-response sha256 hashes for the inline scripts without `unsafe-inline`, so inline scripts in both the built-in template and custom themes run.

### Interface language

The page has Chinese and English strings and resolves its language in this order:

1. The `?lang=zh` or `?lang=en` URL parameter (highest priority).
2. The `3m-ui-sub-lang` localStorage key, written when a header language button is clicked.
3. `navigator.language` (or `userLanguage`): values starting with `zh` select Chinese, everything else selects English.

`?lang=` is read by the page script, so pass it together with `?html=1`:

`https://<panel-domain>/api/v1/client/sub/<token>?html=1&lang=en`

Only `zh` and `en` are accepted; other values are ignored and fall through to the next rule. Clicking a language button switches the current page immediately and stores the choice, but reopening a URL that still contains `?lang=` follows the parameter again. Use a URL without `?lang=` for a persistent manual choice.

### One-tap import (deep links)

The two deep links rendered by the built-in template (`base` is the bare subscription URL):

| Button (English / Chinese) | Link form | Inner subscription parameter |
|----------------------------|-----------|------------------------------|
| One-tap import Clash / Mihomo / 一键导入 Clash / Mihomo | `clash://install-config?url=<url.QueryEscape(base + "?target=clash")>` | `?target=clash` |
| One-tap import Shadowrocket / 一键导入 Shadowrocket（小火箭） | `shadowrocket://add/<url.QueryEscape(base + "?target=shadowrocket")>` | `?target=shadowrocket` |

Both are plain `<a href>` elements, so clicking them works without JavaScript (only the toast is omitted). `SingboxDeepLink` (`sing-box://import-remote?url=...` with encoded inner query) remains available in the ViewModel for custom templates, but the built-in HTML does not render a sing-box button. sing-box users can paste the `?target=singbox` link manually.

### Notice block

Notices are edited under **Settings → Subscription page → Notice block**, one per line. The parser (`parseNotices`) accepts:

```
date|title|details
*date|title|details
|title|details
```

- A leading `*` marks the notice as pinned (the `*` is stripped and surrounding whitespace trimmed). Square brackets are not part of the syntax; do not write `[*]`.
- Each line is split on `|` into at most three fields: three fields map to date, title and details; two fields map to date and title (not title and details); one field is the title. To omit the date, write `|title|details`.
- Empty lines and lines starting with `#` after trimming are skipped. Lines whose title and details are both empty are dropped.
- At most the first **20** entries are kept. Newlines and tabs are replaced with spaces and each field is truncated by Unicode rune count: date at most 24 characters, title at most 120 and details at most 500.

The legacy single **Announcement** (`Announce`) field is the fallback: when the notice block is empty and the legacy field is non-empty, it is displayed as one pinned title-only notice.

### Subscription page settings and custom templates

Items under **Settings → Subscription page** that affect the information page:

| Setting | Description |
|---------|-------------|
| Page title | Page heading. A custom value also sets `Profile-Title`; an empty or default title makes `Profile-Title` fall back to the user's remark or username |
| Support link | Written to the `Support-Url` response header. The built-in HTML does not render it; custom templates can read `SubSupportURL` |
| Announcement | Legacy single notice; written to the `Announce` response header and used as notice-block fallback |
| Notice block | Multi-line notice text in the format above |
| Encrypt URI list | Whether `target=uri` / `raw` outputs Base64 by default; on by default |
| Page template | Custom theme directory (`theme_dir`); empty selects the built-in page |

A custom template directory must be an absolute subdirectory of `/var/lib/3m-ui/themes`, `/etc/3m-ui/themes` or `/usr/local/share/3m-ui/themes` (`sanitizeThemeDir` and `allowedThemeRoots` reject anything else). The loader looks for `index.html` and then `sub.html` in that directory and parses it with Go's `html/template`, executing it against `ViewModel`. When the directory is empty or contains neither file, it falls back to the built-in template.

The ViewModel is extended additively and includes fields such as `URIItems` (`Name`, `Meta`, `Protocol`, `ProtocolKey`, `URI`, `Index`), `Notices`, `SubShadowrocketURL`, `ShadowrocketDeepLink`, `SingboxDeepLink` and `HistoryURL`. `HistoryURL` already contains the user's subscription token and returns the same JSON structure as the panel history endpoint.
