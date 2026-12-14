---
title: Subscriptions
description: 3m-ui · Subscriptions
---

# Subscriptions

Each user has a subscription URL of the form:

`/api/v1/client/sub/<token>`

Common formats:

- Default, and Clash Meta: the Mihomo client YAML.
- `?target=v2ray` or `base64`: always Base64-encoded share links, which classic clients require.
- `?target=singbox`: sing-box JSON.
- `?target=loon`, `surge` or `quanx`: native Loon, Surge and Quantumult X configurations, with no subconverter required, where unsupported protocols are emitted as comment lines. `quanx` carries the `[server_local]` header used by Quantumult X when a configuration is imported, while `?target=qx-nodes` omits the header for a subscription.

Without `?target=`, the format follows the User-Agent of the client. The complete target list, the User-Agent detection rules and the protocol matrix for the three Apple clients are documented in [Subscription formats & target](./subscription-formats).

The panel public URL should be an address that clients can reach; otherwise a copied link carries the wrong hostname.

Rules in a subscription come from the client configuration or the routing templates. The server does not force proxying for users, and the server inbound side usually ends in a rule such as `MATCH,DIRECT`.

`sub_pull_limit` is enforced on the user subscription path, as described in [Users & traffic](./users-traffic). TUIC and Hysteria2 share links include the client TLS parameters.

## Subscription information page

Appending `?html=1` to the subscription URL opens the **subscription information page**:

`https://<panel-domain>/api/v1/client/sub/<token>?html=1`

Opening the subscription link directly in a browser returns the client configuration selected from the User-Agent, in YAML or Base64, rather than a web page. `?html=1`, or the equivalent `?target=html`, requests the page, and `?format=info` returns the subscription metadata as JSON.

The page is a mobile-first single-page design that remains fully readable without JavaScript and becomes interactive with it, adding the language switch, copy toasts, collapsible notices and an animated progress bar:

| Section | Contents |
|---------|----------|
| Header | The page title, the username and the Chinese/English switch. |
| Notices | The announcement list managed in the panel, with pinned notices expanded. |
| Import card | A subscription QR code, scanned to import into Mihomo, Clash, sing-box, Shadowrocket and similar clients. |
| One-tap import | **One-tap import Clash / Mihomo**, which launches the client and adds the subscription. |
| Quick row | **Copy V2Ray / Base64 link** and **Copy link**, the latter copying the subscription URL. |
| Account summary | The traffic bar, remaining traffic, expiry, upload and download totals, the IP limit and the days left. |
| Nodes | A coloured protocol badge, the node name, protocol and security metadata such as `gRPC · TLS`, copy and raw-URI controls for each node, and a control that copies all of them. |
| Traffic trend | A collapsible traffic history card with `1h`, `24h`, `7d`, `30d` ranges and interval selection; see [Traffic history and live rates](./traffic-history). |

The CSP header is issued per response with sha256 hashes for the inline scripts and without `unsafe-inline`, so the single-file template continues to work for both the built-in page and a custom theme.

### Interface language

The page provides Chinese and English copy, and the language is resolved in the following order:

1. the `?lang=zh` or `?lang=en` URL parameter, which has the highest priority;
2. the `3m-ui-sub-lang` key in browser local storage, written when the header language buttons are used;
3. the browser language from `navigator.language`, where any value beginning with `zh` selects Chinese and everything else selects English.

`?lang=` is read only by the information page, so it is passed together with `?html=1`:

`https://<panel-domain>/api/v1/client/sub/<token>?html=1&lang=en`

Only `zh` and `en` are accepted, and any other value is ignored so that resolution continues with the next rule. The language buttons in the header switch the language at any time and the choice is remembered, but a `?lang=` parameter always takes precedence and also overwrites the remembered value; it should therefore be removed when a manual switch is to persist.

### One-tap import (deep links)

| Button | Link shape | Clients |
|--------|-----------|---------|
| One-tap import Clash / Mihomo | `clash://install-config?url=<url-encoded subscription URL>` | Clash Meta, FlClash, Stash, … |

The deep link carries `?target=clash`, so the client fetches its native format. It is rendered as a plain `<a href>`, which works without JavaScript; only the guiding toast is then omitted.

sing-box clients use **scan to import** on the import card, or copy the subscription link and paste it manually. `?target=singbox` remains a supported format, as described in [Subscription formats & target](./subscription-formats); only the sing-box deep-link button has been removed from the built-in page.

### Notice block

Notices are maintained under **Settings → Subscription page → Notice block**, one per line:

```
[*]date|title|details
```

- A leading `*` marks the notice as pinned, with its details expanded by default.
- The date may be omitted, leaving `|title|details`.
- Lines starting with `#` are comments and are never shown.
- At most **20** notices are kept, and over-long titles and details are truncated by character.

The legacy single **Announcement** field still serves as a fallback: when the notice block is empty and the legacy field is set, that notice is shown as pinned. The notice block should be adopted, and the legacy field cleared afterwards.

### Subscription page settings

The following items under **Settings → Subscription page** affect the information page:

| Setting | Description |
|---------|-------------|
| Page title | The title shown in the page header. |
| Support link | An optional support link, for example a Telegram account; the built-in page no longer renders it, and only custom templates read `SubSupportURL`. |
| Announcement | A single notice, used as the fallback for the notice block. |
| Notice block | The multi-notice editor, using the format above. |
| Page template | A directory containing a custom HTML template (`index.html` or `sub.html`); an empty value uses the built-in page. |

### Custom templates

The built-in ViewModel only adds fields: every existing field is preserved, and the fields of the new page, such as node name and protocol metadata, notices, deep links, days remaining and the history endpoint `HistoryURL`, are additions, so older custom templates continue to render unchanged. `HistoryURL` already carries the current user's subscription token, so a template can request it directly; the response structure matches the panel history endpoint, as described in [Traffic history and live rates](./traffic-history).
