---
title: Subscription formats & target
---

# Subscription formats & target

The standard per-user subscription URL is `/api/v1/client/sub/{token}`. When `server.sub_path` is set, the panel also mounts `<sub_path>/{token}` while keeping the original path. Compatibility routes `/sub/{token}` and `/api/client/sub/{token}` are registered as well. When a hidden entry prefix (`server.web_path`) is configured, subscription URLs must include it.

Appending `?target=` selects the output format. When `target` is omitted, the format is chosen from the request's `User-Agent`, falling back to Mihomo YAML when no keyword matches.

## `?target=` values

| target | Body | Content-Type |
|--------|------|--------------|
| omitted / fallback (`mihomo` / `clash` / `meta`) | Mihomo YAML (`proxies`, policy groups and rules) | `text/yaml; charset=utf-8` |
| `v2ray` / `base64` | Share links joined by newlines and encoded as standard Base64; always encoded | `text/plain; charset=utf-8` |
| `uri` / `raw` | The same share links; Base64 when the "encrypt URI list" setting is on, plaintext when it is off | `text/plain; charset=utf-8` |
| `shadowrocket` | Share links filtered and normalized for Shadowrocket, standard Base64; always encoded | `text/plain; charset=utf-8` |
| `singbox` / `sing-box` / `sfa` / `sfm` | sing-box JSON with default DNS, TUN and route settings plus node outbounds | `application/json; charset=utf-8` |
| `loon` | Loon node lines beginning with `[Proxy]` | `text/plain; charset=utf-8` (`.conf` filename) |
| `surge` | Surge mini profile containing `[General]`, `[Proxy]`, `[Proxy Group]` and `[Rule]` | `text/plain; charset=utf-8` (`.conf` filename) |
| `quanx` / `quantumult` / `qx` | Quantumult X node section containing only `[server_local]`; all three spellings emit identical output | `text/plain; charset=utf-8` (`.conf` filename) |
| `html` / `page` | Subscription information page HTML (proxy-user subscription tokens only) | `text/html; charset=utf-8` |

Additional rules:

- The **encrypt URI list** toggle in the subscription page settings defaults to on and affects only `target=uri` and `target=raw`. `?encrypt=0` (or `false`) forces plaintext, and `?encrypt=1` (or `true`) forces Base64. Neither `v2ray`, `base64` nor `shadowrocket` is affected by this toggle or parameter.
- Adding `?raw=true` to a request that reaches the Mihomo YAML branch also returns the YAML document as `text/yaml`.
- Any `target` not listed above returns **HTTP 400** with `{"error": "unsupported subscription target: <target>"}`. Unknown targets are not treated as YAML, and no external subconverter is called.

## Fixed-format short paths

The panel registers the short paths some clients request by hardcoded convention (trailing-slash variants are also registered):

| Path (relative to site root; place after `web_path` when set) | Forced target |
|---------------------------------------------------------------|---------------|
| `/api/v1/client/json/{token}`, `/json/{token}` | `singbox` |
| `/api/v1/client/clash/{token}`, `/clash/{token}` | `clash` |
| `/api/v1/client/v2ray/{token}`, `/v2ray/{token}` | `v2ray` |
| `/api/v1/client/shadowrocket/{token}`, `/shadowrocket/{token}` | `shadowrocket` |

A custom `sub_path` registers only `<sub_path>/{token}` (and its traffic history route), not these fixed-format short paths. Formats without a short path, such as Loon, Surge and Quantumult X, are requested with a normal subscription URL plus `?target=`.

The QR code and quick links on the subscription information page, as well as the `links` object returned by `?format=info`, build their base URL as `<scheme>://<host><web_path><subscription path>/{token}` (`web_path` is recovered from the `X-Web-Path` request header). The subscription path is the configured `sub_path`, or `/api/v1/client/sub` when none is set. The `json` and `clash_path` entries in `links` are fixed-format short paths and still use `/api/v1/client/json/{token}` and `/api/v1/client/clash/{token}`.

## Differences for single-listener AccessTokens

A token in a subscription path can be either a user `sub_token` or a single-listener AccessToken, and the two follow different code paths:

- An AccessToken supports only two outputs: `target=shadowrocket` (or a Shadowrocket User-Agent) returns that listener's filtered Shadowrocket Base64 link list; otherwise Mihomo YAML is generated, and it is served only when `target` is `mihomo`/`clash`/`meta` or `?raw=true`.
- Specifying `v2ray`, `singbox`, `loon`, `surge`, `quanx` or any other non-YAML target for an AccessToken returns **400**. `target=html` also returns 400, and `?html=1` does not render the information page (it still falls through to the YAML/Shadowrocket rules or a 400 response).
- AccessToken responses do not carry user-level headers such as `Subscription-Userinfo`. An expired AccessToken returns **410** (`subscription expired`), while a disabled AccessToken is not found and returns **404**.

`?format=info` returns JSON:

- For a user `sub_token`: `username`, `remark`, `enabled`, `blocked`, `online`, `traffic_used`, `traffic_limit`, `upload_bytes`, `download_bytes`, `expire_time`, `ip_limit` and a `links` object. `links` contains `mihomo` (the bare base URL without query parameters), `clash`, `v2ray`, `shadowrocket`, `singbox`, `loon`, `surge`, `quanx`, `html`, `info`, plus the root-level short paths `json` and `clash_path`.
- For an AccessToken: only `name`, `enabled`, `listener_id` and `expire_at`.

## Status codes and response headers

Common status codes on user subscriptions:

| Status | Meaning |
|--------|---------|
| 200 | Subscription body or information page returned |
| 400 | Unsupported `target` value |
| 403 | User credential is not active (`IsCredentialActive` is false, for example disabled or expired) |
| 404 | Token not found, or its user record does not exist |
| 410 | AccessToken has expired |
| 422 | Proxy export failed, a protocol cannot be represented, or no compatible share links remain after filtering |
| 429 | User `sub_pull_limit` reached (maximum pulls within a 24-hour window); response includes `Retry-After: 3600` |

User subscription bodies carry `Cache-Control: no-store` and the following headers:

- `Subscription-Userinfo`: `upload=…; download=…; total=…`, with `; expire=<unix seconds>` appended when an expiry time is set. `expire` is omitted for non-expiring users.
- `Profile-Update-Interval`: update interval in hours from the subscription page setting `UpdateHours`, defaulting to 12.
- `Profile-Title`: `base64:` followed by the Base64-encoded title. A custom page title is used first; while the title is still the default `3m-ui Subscription`, the user's remark is used, falling back to the username.
- `Profile-Web-Page-Url`: the `WebPageURL` setting when non-empty, otherwise the user's own `?html=1` information page URL.
- `Support-Url` and `Announce`: written when the page's Support URL and legacy single Announcement fields are non-empty.

## User-Agent auto-detection

When `?target=` is omitted, the User-Agent is lowercased and tested with substring matching in the order below (earlier entries win):

| UA contains | Resolved target |
|-------------|-----------------|
| `clash`, `mihomo`, `stash`, `meta`, `clashmeta`, `verge`, `flclash`, `prizmdotdev` | `mihomo` (YAML) |
| `surge` | `surge` |
| `quantumult` | `quanx` |
| `loon` | `loon` |
| `shadowrocket` | `shadowrocket` |
| `sing-box`, `sfa`, `sfm`, `sfi`, `singbox` | `singbox` |
| `v2ray`, `v2rayng`, `v2rayn`, `streisand`, `hiddify`, `nekobox`, `nekoray`, `v2box`, `passwall`, `napsternet`, `foxray` | `v2ray` |
| anything else | `mihomo` (YAML) |

Custom User-Agent overrides change the detected format. For a stable result, use a URL with an explicit `?target=`.

## Shadowrocket subscription

Shadowrocket's native **Subscribe** server type consumes a Base64-encoded list of share links. Both `?target=shadowrocket` and a Shadowrocket User-Agent return this format rather than Mihomo YAML.

### Link sources and protocol filtering

The Shadowrocket list collects nodes from three sources:

1. **Bound local listeners**: generated via `ClientURIsWithCredentials` / `protocol.ExportShareURIs`, with a Mihomo proxy-map fallback (`proxyMapToShadowrocketURI`) for protocols without a legacy share URI (such as Mieru) and for TLS-enabled HTTP / SOCKS / Mixed listeners.
2. **Remote cluster mirrors**: preserves all stored primary and additional share URIs (`ShareURI` and `ShareURIsJSON`) first, falling back to converting `ClientYAML` proxy maps only when no share URIs are stored.
3. **External subscription links** (user `ExternalLinks`): fetched via `mergeExternalSubscriptionLinks` (the same Clash/Mihomo YAML source used by Clash and sing-box) and converted into Shadowrocket-compatible URIs.

Collected links are filtered against the verified protocol rules (grounded in Sub-Store `shadowrocket.js` / `uri.js`, Xboard `Shadowrocket.php`, and `enfein/mieru`):

- Allowed URI schemes: `ss`, `ssr`, `vmess`, `vless`, `trojan`, `hysteria`, `hysteria2`, `hy2`, `tuic`, `anytls`, `snell`, `mierus`, `mieru`, `socks`, `socks5`, `socks5+tls`, `http`, `https`, `wireguard`, `wg`.
- `tuic://` links must carry `uuid:password` (TUIC v5); bare-token TUIC v4 links are dropped.
- `snell://` links accept versions 1–6 and skip the unsupported `shadow-tls` + `obfs` combination.
- Protocols without a verified Shadowrocket URI format or unsupported by Shadowrocket are dropped: while newer Shadowrocket builds support `naive` (2.2.79+ with UoT), `trusttunnel` (2.2.81/2.2.82+; allowed in Sub-Store `shadowrocket.js` Clash YAML output), and `sudoku` (2.2.92+), `?target=shadowrocket` emits a Base64 URI list and none of `naive`, `sudoku`, `trusttunnel`, `shadowquic`, or `tsubasa` has a verified Shadowrocket share-URI spec (Sub-Store `uri.js` emits none of them). Use `?target=mihomo` (Clash YAML) or `?target=sing-box` for those nodes. Auxiliary `tunnel` / `hysteria2-realm` listeners are also skipped.

If no links remain after filtering, the endpoint returns **422** with an explanatory error (including alternative targets when protocols have no share URI). If only some links are skipped, the endpoint returns 200 with the remaining links.

Effect of the `Accept` header: when the result is the Shadowrocket format (explicit `?target=shadowrocket`, a Shadowrocket short path, or a User-Agent detected as Shadowrocket), the Base64 subscription is returned even if `Accept` starts with `text/html` and contains no `application/`. Pass `?html=1` explicitly for the information page.

### Parameter normalization and naming

Each accepted link is normalized. Apart from the Shadowsocks and Snell conversions listed below, its userinfo and `host:port` are left unchanged:

- When `allowInsecure` is absent, a truthy (`1` / `true` / `yes`) `insecure`, `allow_insecure` or `skip-cert-verify` parameter causes `allowInsecure=1` to be added.
- When `sni` is absent and `peer` is present, `sni=<peer value>` is added (`peer` itself is kept).
- On Hysteria2 links (`hysteria2` or `hy2`), `up` and `down` values carrying an `Mbps` suffix (such as `100 Mbps`) are converted to plain numbers and also emitted as `upmbps` and `downmbps`.
- Shadowsocks (`ss`) SIP002 links: if the userinfo contains `+` or `/`, it is decoded and re-encoded as URL-safe Base64 (`-`, `_`). If the link has a `plugin` parameter and no `/` after `host:port`, a `/` is appended.
- Snell (`snell`) links carrying a `psk` parameter are rewritten into Shadowrocket form: `psk` is removed from the query; if `obfs` is set and not `none`, it becomes `plugin=obfs-local;obfs=<mode>` (plus `;obfs-host=<value>` when `obfs-host` is present), and `obfs` and `obfs-host` are removed. With `version=5` or a plugin, the output is `snell://<Base64(chacha20-ietf-poly1305:<psk>)>@<host:port>`; otherwise it is `snell://<Base64(chacha20-ietf-poly1305:<psk>@<host:port>)>`, followed by the remaining query parameters.
- TUIC (`tuic`) links that have `congestion_control` but no `congestion_controller` get `congestion_controller=<congestion_control value>`.
- VMess (`vmess`) links: standard nodes stay in Base64 JSON form (display name from fragment or `ps`, mirroring `allowInsecure` into `skip-cert-verify: true`); nodes with REALITY (`tls: "reality"` or non-empty `pbk`, with `aid` 0) are rewritten to Xray query-URI form `vmess://<uuid>@<host>:<port>?type=...&security=reality&pbk=...&sid=...&sni=...&fp=...&allowInsecure=1#<name>`.
- Mieru (`mieru` / `mierus`) links: panel `mieru://user:pass@host:port?transport=...#name` links are normalized to the official simple sharing link `mierus://<user>:<pass>@<host>?port=<port>&protocol=<TCP|UDP>&profile=<name>` (with `profile` deduplicated in the shared name namespace and no `#fragment`).
- SOCKS5 (`socks5`) and HTTP/HTTPS links: plain `socks5://` is normalized to `socks://[<Base64(user:pass)>@]<host>:<port>#<name>`; TLS-enabled listeners emit `socks5+tls://` or `https://` with `sni` and `allowInsecure=1`.
- Display-name deduplication: the fragment (for VMess, the display name determined above) is URL-decoded and shares one namespace with VMess `ps` values. Duplicates try `name-2`, `name-3` and skip names already taken (for example, with `HK` and `HK-2` present, the next `HK` becomes `HK-3`). For non-VMess links the result is re-encoded into the fragment, and links without a fragment do not gain one; for VMess links it is written to the JSON `ps`.

### Import entry points

- In Shadowrocket, tap `+` on Home, choose `Subscribe` as Type, and paste the `?target=shadowrocket` link (or a normal subscription URL fetched with Shadowrocket's User-Agent).
- The panel's Share page lists the dedicated Shadowrocket link and its QR code (encoding the `?target=shadowrocket` URL), with an **Import into Shadowrocket** button (Chinese: 一键导入 Shadowrocket) below the QR code.
- In the **One-click node** result dialog, choosing Shadowrocket as the client gives a subscription link with `?target=shadowrocket`, and the same import button appears below the QR code.
- These buttons link to `shadowrocket://add/<URL-encoded subscription URL>` with `?target=shadowrocket` inside.
- The subscription information page has a **一键导入 Shadowrocket（小火箭）** button and a **Copy Shadowrocket subscription link** button. When none of the user's share links passes the Shadowrocket filtering above, the built-in information page renders neither button, and the QR caption does not list Shadowrocket.

## How Naive nodes behave across clients

Naive inbound settings follow Mihomo's `listeners/naive`, but client export has one deliberate constraint: **Naive has no standard upstream share-URI scheme, and the panel does not invent one.** `NaiveCompiler.BuildShare` produces only `ClientYAML` (a `type: naive` Mihomo proxy block) with an empty `Share.URI`, a rule enforced by a unit test, and `ClientURIs` returns an unsupported-protocol error for `naive`.

As a result, different subscription formats treat Naive differently:

| Format / entry point | Naive behaviour |
|----------------------|-----------------|
| `mihomo` / `clash` / `meta` YAML (including AccessToken YAML) | Exports a `type: naive` proxy with `username`, `password`, `sni`, `protocol` (when not default `https`), and `ca` for self-signed certificates |
| `singbox` (sing-box JSON) | Exported as a native `naive` outbound. sing-box requires TLS, so plaintext HTTP-mode nodes (`protocol: http`, no certificate) are skipped. The client must be a sing-box build with `with_naive_outbound` |
| `v2ray` / `base64` / `uri` / `raw` | No URI is generated, so the node is absent from the list; when a user is bound only to listeners without share URIs, the request returns **422** |
| `shadowrocket` | Never contains a Naive URI. Mixed bindings deliver the other protocols normally; a user bound only to protocols without share URIs receives **422** with an alternative-format hint |
| Subscription information page node list | Built from the Base64 share links above, so Naive is not listed. The QR code encodes the plain subscription URL, so scanning it from a YAML-capable client still retrieves Naive |
| `loon` / `surge` / `quanx` | Also built from the share-link list, so Naive is missing before those renderers run: no Naive line and no comment line for it appear. Users bound only to such protocols get **422** |
| Share page URI tab / `/nodes/{id}/uri` | The API returns an empty `uris` array and a populated `client_yaml` string. The admin URI tab renders only `uris` and shows the hint `could not build share links for this protocol/config` |

To use a Naive node in a client that does not subscribe to Mihomo YAML, add it manually from the parameters in `client_yaml`. The Shadowrocket Base64 subscription does not carry Naive nodes.

## sing-box version handling

The sing-box exporter chooses between two document styles in this order: `?sbver=` query value, `User-Agent` version, then the legacy style:

- The version parser reads leading `major.minor` digits, so `1.14` and `1.14.4` are equivalent. The modern style is selected when major > 1 or major == 1 and minor >= 14.
- An unparsable `?sbver=` does not cause an error; it falls back to the User-Agent (`sing-box` or `singbox` followed by a version, covering `SFA (sing-box 1.14.4; ...)` and `sing-box/<version>`). If neither yields a version, the legacy style is used.
- Modern documents write explicit `http_clients` and `route.default_http_client`; legacy documents omit them so 1.12 / 1.13 cores do not reject the file with `json: unknown field`. The document compatibility floor is sing-box 1.12.0; versions 1.11 and earlier are not supported.

Example:

```
https://example.com/api/v1/client/sub/<token>?target=singbox&sbver=1.14
```

`sbver` is read only while rendering sing-box subscriptions and has no effect on other targets. Do not force `sbver=1.14` for a core older than 1.14, since it would reject the document for `http_clients`.

Outbound field constraints:

- Snell: `version` accepts only `4` or `6`; missing or other versions cause the node to be skipped. Version 4 writes `obfs_mode` (`none` or `http`) and `obfs_host`; version 6 writes an in-set `mode` (`default` / `unshaped` / `unsafe-raw`).
- Hysteria2: `obfs` is written only for `salamander` or `gecko`; out-of-set obfuscation values are omitted.
- TUIC: `congestion_control` is emitted only for `cubic` / `new_reno` / `bbr` and omitted otherwise; `udp_relay_mode` accepts `native` / `quic` and falls back to `native` otherwise.
- Naive: writes `username`, `password`, `quic`, an in-set `quic_congestion_control` and a restricted `tls` object, omitting general TLS fields such as `alpn`, `utls` and `reality`.

The sing-box deep link must URL-encode the inner subscription URL as a whole, for example:

```
sing-box://import-remote?url=https%3A%2F%2Fexample.com%2Fapi%2Fv1%2Fclient%2Fsub%2F<token>%3Ftarget%3Dsingbox%26sbver%3D1.14
```

## Apple clients (Loon / Surge / Quantumult X)

All three are generated locally by the panel without an external subconverter and share one assembly pipeline:

1. Obtain the user's share URIs through `GenerateUserShareLinks` (the same source as `v2ray` Base64, including remote mirror URIs).
2. Parse each line with `parseShareURI`, which accepts `ss`/`shadowsocks`, `vmess`, `vless`, `trojan`, `hysteria2`/`hy2`, `tuic`, `anytls`, `snell`, `mieru`, `shadowquic`, `sudoku` and `trusttunnel`. Lines with another scheme or a parse error become `# unparsable share link skipped: …`.
3. Deduplicate names in order (`-2`, `-3` suffixes). Unsupported protocols or out-of-set parameters emit `# <node name>: <reason>` instead of a node line, and only rendered nodes are referenced by Surge's policy group.
4. Serve as `text/plain; charset=utf-8` with a `.conf` filename and the user subscription headers.

Because the pipeline starts from share URIs, local protocols without share URIs (such as Naive) never reach it. Local HTTP and SOCKS inbounds generate `http://` and `socks5://` links, but `parseShareURI` does not recognize these schemes, so they are written as skip comments. Mirror links keep the labels in their upstream URIs in Base64 and these native profiles; the `R<remote ID>-` prefix applies to YAML and JSON object names.

### Protocol support matrix

The table below shows results for typical parameter combinations. Unsupported combinations become `#` comment lines rather than being silently removed, provided the listener can produce a share URI to enter the pipeline.

| Protocol | Loon | Surge | Quantumult X |
|----------|------|-------|--------------|
| Shadowsocks | Supported; cipher must be in Loon's set, simple-obfs name limited to `none`/`http`/`tls` | Supported; cipher must be in the official set (including `2022-blake3-*`, AES-GCM and ChaCha20), simple-obfs limited to `http` / `tls` | Supported as `shadowsocks=`; plugin must be `obfs-local` and cannot be combined with `security=tls/reality` |
| VMess | Supported; cipher in Loon's set, transports `tcp`/`ws`/`http`/`grpc`/`xhttp` | TCP (default) and WS only; no REALITY, gRPC, XHTTP, HTTP or ShadowTLS; cipher only `aes-128-gcm` or `chacha20-ietf-poly1305` (values such as `auto` degrade to comments) | Supported; `method` limited to `none` (empty/`auto`/`zero` map to `none`), `aes-128-gcm` and `chacha20-poly1305`; TCP, WS (`obfs=ws/wss`) and plaintext HTTP (`obfs=http`) |
| VLESS | Supported (including REALITY); non-empty `flow` must be `xtls-rprx-vision`; transports as VMess | TCP/WS/gRPC/XHTTP subject to the VLESS matrix below | Supported with `method=none` (`flow` as `vless-flow`); TCP, WS and plaintext HTTP only (no gRPC/XHTTP) |
| Trojan | Supported (REALITY writes `over-tls=true`); transports `tcp`/`ws`/`http`/`grpc`/`xhttp` | TCP/TLS and WS only; REALITY, gRPC, XHTTP and HTTP degrade to comments | TLS or REALITY only; non-TLS/REALITY Trojan degrades to a comment; WS requires TLS |
| Hysteria2 | Supported (obfs `salamander` / `gecko`, others degrade; always writes `server-ports` for ranges or the main port) | Supported (obfs `salamander` / `gecko`; writes `port-hopping` when hopping is configured) | Commented out (`sample.conf` defines no syntax for it) |
| TUIC v4 / v5 | Commented out | Supported: v4 as `tuic` with `token=`, v5 as `tuic-v5` with `uuid=` and `password=`; `alpn` defaults to `h3` | Commented out |
| AnyTLS | Supported (including REALITY `public-key`/`short-id`); non-TCP transports degrade | Supported; non-TCP transports degrade | Supported on TCP only; writes `over-tls=true` or REALITY fields |
| Snell | v4 / v5 only, `obfs` only `none` / `http` | v1–v6, `psk` required; `http`/`tls` obfs for v1–v3 and `http` only for v4/v5 (renderer writes `obfs` only when valid) | Commented out (renderer returns empty) |
| Mieru | Supported on TCP transport with non-empty username and password positionals | Commented out | Commented out |
| ShadowQUIC / Sudoku / TrustTunnel | Commented out | Commented out | Commented out |
| ShadowTLS wrapper | Supported only for Shadowsocks at version 2 or 3; all other protocols degrade | Every ShadowTLS node degrades to a comment | Every ShadowTLS node degrades to a comment |

For parameters with a closed value set (SS ciphers and obfs, VMess ciphers, Loon Hysteria2 obfs, Surge `flow`/`sid`/`mode`, Loon XHTTP `mode`, and similar fields), an out-of-set value degrades the whole line to a comment rather than dropping the parameter and falling back to a default. A non-empty Surge `ws-path` must start with `/`.

### Surge VLESS combination rules

Surge VLESS combinations are checked against the rules below; failing combinations become comment lines:

| Transport | Allowed security | Vision (`flow`) requirement |
|-----------|------------------|-----------------------------|
| TCP / RAW (`""`/`tcp`/`raw`/`none`) | none, TLS, REALITY | requires one of TLS, REALITY or VLESS Encryption |
| WebSocket (`ws`) | none, TLS (no REALITY) | requires VLESS Encryption; non-empty `path` must start with `/` |
| gRPC (`grpc`) | TLS or REALITY required | Vision not supported |
| XHTTP (`xhttp`/`splithttp`) | none, TLS, REALITY | requires VLESS Encryption |

Additional checks:

- A non-empty `encryption` value other than `none` must start with `mlkem768x25519plus.`.
- `flow` accepts only `xtls-rprx-vision` or `xtls-rprx-vision-udp443`; non-empty `sid` must be at most 16 hexadecimal digits; when `security=reality` or `pbk` is present, `pbk` must be non-empty.
- `mode` is restricted to `gun` / `multi` for gRPC and `auto` / `packet-up` / `stream-up` / `stream-one` for XHTTP.
- HTTPUpgrade, mKCP and other transport values are rejected outright.

The Surge profile always writes a `select` policy group named `3m-ui` in `[Proxy Group]` with members `DIRECT` plus every rendered node (quoted), followed by `FINAL,3m-ui` in `[Rule]`. `[General]` is an empty section header. Commented-out nodes are never referenced by the group.

### Quantumult X output boundaries

`?target=quanx` (and aliases `quantumult` and `qx`) writes only `[server_local]`, with `udp-relay=true` and `tag=` on each line. `renderQuanXNode` maps `ss` to `shadowsocks=`, sets `method=none` on VLESS (`flow` becomes `vless-flow=`), writes REALITY as `reality-base64-pubkey` and `reality-hex-shortid`, and encodes ALPN as hex of length-prefixed entries (`tls-alpn=`).

The output never contains `[general]`, `[dns]`, `[policy]` or `[filter_local]`.

## Share links (URI)

Local share URIs are built in `backend/internal/node/uri_builders.go` and `uri_extended.go` and dispatched by `ClientURIs`. Schemes and the main query keys they write are listed below (keys are written when configured unless noted otherwise):

| Protocol | scheme | userinfo and main parameters |
|----------|--------|------------------------------|
| Shadowsocks | `ss://` | SIP002 encoding; plugin in `plugin` |
| Snell | `snell://` | No userinfo; query carries `psk` (required, error when missing), `version` (defaults to `4`), `obfs`, `obfs-host`, `mode`, `udp`; plus `shadow-tls-*` when ShadowTLS is enabled |
| VLESS | `vless://` | UUID userinfo; `type`, `security`, `sni`, `flow`, `encryption`, `fp` (`chrome` by default when `security=tls` and unset), `pbk`, `sid`, `packetEncoding`, `path`, `host`, `serviceName`, `mode`, `alpn`; with ShadowTLS it also writes `shadow-tls-password` / `shadow-tls-version` (plus non-empty `shadow-tls-sni`) and sets `security=tls` |
| VMess | `vmess://` | Base64-encoded JSON object (v2rayN form) with address, port, UUID, cipher and transport/TLS fields |
| Trojan | `trojan://` | Password userinfo; `type`, `security`, `sni`, `fp`, `pbk`, `sid`, etc.; ShadowTLS fields are written in the same way as VLESS |
| Hysteria2 | `hysteria2://` | Password userinfo; `sni` (falls back to connect host), `alpn` (defaults to `h3`), `obfs`, `obfs-password`, `insecure` / `allowInsecure` (`1` when skipping verification); configured `up` / `down` bandwidth strings are written too. Form: `hysteria2://<password>@<host>:<port>?...` with no extra path segment |
| TUIC v4 / v5 | `tuic://` | Token-only userinfo for v4, `uuid:password` for v5; `sni`, `alpn`, `congestion_control`, `udp_relay_mode`, `insecure` / `allow_insecure` / `allowInsecure`, etc. |
| AnyTLS | `anytls://` | `sni`, `insecure` / `allowInsecure`, `fp` and configured idle-session keys (`idle_session_check_interval`, `idle_session_timeout`, `min_idle_session`) |
| ShadowQUIC / Mieru / Sudoku / TrustTunnel | `shadowquic://`, `mieru://`, `sudoku://`, `trusttunnel://` | No upstream link standard; keep the panel's established shapes (e.g. `mieru://user:pass@host:port?portRange=…`) for this panel and compatible parsers |

Notes:

- `hysteria2URIs` builds links via `query(base, params)`, which appends `?` directly to `hysteria2://<password>@<host>:<port>` (no `/?` path segment). Configured `up` / `down` strings are included.
- When a listener port is a range or list and cannot be represented as a single share URI, `ClientURIs` returns an error rather than picking one port.
- `ClientURIs` does not support `naive`, `http` or `socks`; calling it for those returns `URI export is not supported for listener protocol …`.
- Multi-user Shadowsocks listeners export a per-user secret. When the `users` map has multiple entries and none matches the panel username, no key is guessed: the share link fails, while the Mihomo YAML keeps the server-side setting.
- `ExternalLinks` (external subscription merging) accepts only `http://` / `https://` URLs and fetches Clash/Mihomo YAML to merge its `proxies` into the **Mihomo YAML subscription** (with SSRF protection and a 2 MiB body limit). External subscriptions are not merged into Base64 link lists such as `v2ray` or `shadowrocket`. `ShareURI` and `ShareURIsJSON` saved on remote mirrors, however, enter both the YAML and link-list pipelines.
