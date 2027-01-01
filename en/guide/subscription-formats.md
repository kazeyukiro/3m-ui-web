---
title: Subscription formats & target
---

# Subscription formats & target

The standard subscription URL is `/api/v1/client/sub/{token}`. With `server.sub_path` set, the panel also mounts `<sub_path>/{token}` while keeping the original path; the compatibility routes `/sub/{token}` and `/api/client/sub/{token}` remain available. With a hidden entry (`server.web_path`), subscription URLs must carry that prefix.

`?target=` selects the output format. Without it, the format follows the request's `User-Agent`, falling back to Mihomo YAML.

## `?target=` values

| target | Body | Content-Type |
|--------|------|--------------|
| omitted / fallback (`mihomo` / `clash` / `meta`) | Mihomo YAML with `proxies`, policy groups and rules | `text/yaml` |
| `v2ray` / `base64` | Share links joined by newline, then standard Base64; always encoded | `text/plain` |
| `uri` / `raw` | The same share links; Base64 when "encrypt URI list" is on, plaintext otherwise | `text/plain` |
| `shadowrocket` | Filtered and normalized Clash/Mihomo YAML, `proxies:` only | `text/yaml` |
| `singbox` / `sing-box` / `sfa` / `sfm` | sing-box JSON with default DNS, TUN, route and node outbounds | `application/json` |
| `loon` | Loon node section starting with `[Proxy]` | `text/plain`, `.conf` filename |
| `surge` | Surge mini profile with `[General]`, `[Proxy]`, `[Proxy Group]` and `[Rule]` | `text/plain`, `.conf` filename |
| `quanx` / `quantumult` / `qx` | Quantumult X `[server_local]` section; the three spellings are equivalent | `text/plain`, `.conf` filename |
| `html` / `page` | Subscription information page (user subscription tokens only) | `text/html` |

All bodies are UTF-8. Further rules:

- "Encrypt URI list" defaults to on and affects only `uri` and `raw`. `?encrypt=0` (or `false`) forces plaintext, `?encrypt=1` (or `true`) forces Base64; `v2ray`, `base64` and `shadowrocket` ignore both the toggle and the parameter.
- A Mihomo YAML request with `?raw=true` still returns `text/yaml`.
- An unknown `target` returns 400 with `{"error": "unsupported subscription target: <target>"}`. The panel neither falls back to YAML nor calls an external subconverter.

## Fixed-format short paths

Some clients request fixed paths. The panel registers the following routes, each also accepting a trailing `/`:

| Path (relative to site root; after `web_path` when set) | Output |
|------|--------|
| `/api/v1/client/json/{token}`, `/json/{token}` | `singbox` |
| `/api/v1/client/clash/{token}`, `/clash/{token}` | `clash` |
| `/api/v1/client/v2ray/{token}`, `/v2ray/{token}` | `v2ray` |
| `/api/v1/client/shadowrocket/{token}`, `/shadowrocket/{token}` | `shadowrocket` |

A custom `sub_path` registers only `<sub_path>/{token}` and its traffic history route, not these short paths. Loon, Surge and Quantumult X have no short path and use a normal subscription URL with `?target=`.

The information page QR code, quick links and the `?format=info` `links` object use `<scheme>://<host><web_path><subscription path>/{token}` as their base URL (`web_path` is recovered from the `X-Web-Path` request header). `links.json` and `links.clash_path` always point to `/api/v1/client/json/{token}` and `/api/v1/client/clash/{token}`.

## Differences for single-listener AccessTokens

The token in a subscription path accepts either a user `sub_token` or a single-listener AccessToken:

- An AccessToken supports two outputs: `shadowrocket` (or a Shadowrocket User-Agent), and YAML (`mihomo`/`clash`/`meta`, `?raw=true`, or the default when the UA matches nothing). Explicit `v2ray`, `singbox`, `loon`, `surge` or `quanx` returns 400; `target=html` also returns 400, and `?html=1` does not render the information page.
- AccessToken responses omit user-level headers such as `Subscription-Userinfo`. Expired tokens return 410; disabled tokens return 404.

`?format=info` returns JSON. For a user token: `username`, `remark`, `enabled`, `blocked`, `online`, `traffic_used`, `traffic_limit`, `upload_bytes`, `download_bytes`, `expire_time`, `ip_limit`, plus `links` (addresses for every `target` and the root short paths `json`, `clash_path`). For an AccessToken: `name`, `enabled`, `listener_id`, `expire_at`.

## Status codes and response headers

| Status | Meaning |
|--------|---------|
| 200 | Subscription body or information page returned |
| 400 | Unsupported `target` |
| 403 | User not active (disabled or expired) |
| 404 | Token or user not found |
| 410 | AccessToken expired |
| 422 | Export failed, protocol cannot be represented, or no usable links remain after filtering |
| 429 | `sub_pull_limit` reached (pulls per 24-hour window), with `Retry-After: 3600` |

Content responses always carry `Cache-Control: no-store`, plus:

- `Subscription-Userinfo`: `upload=…; download=…; total=…`, with `; expire=<unix seconds>` when an expiry time is set.
- `Profile-Update-Interval`: interval in hours from `UpdateHours`, default 12. `Profile-Title`: `base64:` plus the encoded title, preferring a custom page title, then the remark while the title is still `3m-ui Subscription`, then the username. `Profile-Web-Page-Url`: `WebPageURL` when set, otherwise the user's `?html=1` URL.
- `Support-Url`, `Announce`: written when the corresponding settings are non-empty.

## User-Agent auto-detection

Without `?target=`, the UA is lowercased and matched by substring in table order; the first hit wins:

| UA contains | target |
|-------------|--------|
| `clash`, `mihomo`, `stash`, `meta`, `clashmeta`, `verge`, `flclash`, `prizmdotdev` | `mihomo` (YAML) |
| `surge` | `surge` |
| `quantumult` | `quanx` |
| `loon` | `loon` |
| `shadowrocket` | `shadowrocket` |
| `sing-box`, `sfa`, `sfm`, `sfi`, `singbox` | `singbox` |
| `v2ray`, `v2rayng`, `v2rayn`, `streisand`, `hiddify`, `nekobox`, `nekoray`, `v2box`, `passwall`, `napsternet`, `foxray` | `v2ray` |
| anything else | `mihomo` (YAML) |

Custom request headers change detection. For a fixed format, use a URL with `?target=`.

## Shadowrocket subscription

`?target=shadowrocket`, the Shadowrocket short path and Shadowrocket UA detection all return a `proxies:`-only Clash/Mihomo YAML document (`text/yaml; charset=utf-8`) without `proxy-groups` or `rules`; routing stays with the client's local configuration. User-level headers are still written.

Node sources match the other formats: bound local listeners, remote cluster mirrors (`R<id>-` prefix) and external subscription links. Filtering and field normalization follow Sub-Store `producers/shadowrocket.js` (`4e08f54f`):

- Protocols without verified support are skipped: `tsubasa`, `tailscale`, `openvpn`, `gost-relay`, `zerotier`, `masque-surge`, `easytier`, plus the auxiliary `tunnel` and `hysteria2-realm` listeners.
- `ss` with `v2ray-plugin` allows only `websocket`, `quic`, `http2`, `mkcp` and `grpc`.
- `snell` allows v1–v6; configurations enabling both `shadow-tls` and `obfs` are skipped.
- `shadowquic` differs from Sub-Store: Sub-Store `4e08f54f` still filters it, but in a real-device test on 2027-01-01 Shadowrocket listed the ShadowQUIC node (shown as `SHADOWQUIC / CUBIC / NATIVE`) and passed its latency test at 102ms. ShadowQUIC is therefore emitted unchanged in Mihomo field form. The screenshot does not show the Shadowrocket version.
- Hysteria2 with `obfs: webrtc` is skipped, since neither Sub-Store nor Shadowrocket's official channels record support. If only such nodes remain, the endpoint returns 422 and points to `?target=mihomo`.

Fields are normalized by the same rule set, covering VMess `aead`/`servername`/`cipher`, VLESS and direct-TLS Shadowsocks, TUIC/Hysteria2 `alpn` and `fast-open`, Snell `shadow-tls`, WireGuard keepalive keys and CIDRs, AnyTLS `disable-reuse`, `ws`/`http` transport parameters, and general cleanup of `tls`, `fingerprint`, `dialer-proxy` and similar keys; duplicate names get `-2`, `-3`. A Naive inbound with `udp` in `network` and a certificate writes `protocol: quic` and `quic: true`; remote and external nodes get `quic: true` only when `protocol: quic` is already present.

No usable nodes returns 422 with the skip reasons; partial skips return 200 with the remainder. A `text/html` `Accept` still yields YAML for this target; the information page requires `?html=1`.

The panel Share page import button, the node creation dialog and the built-in information page all use `shadowrocket://add/<URL-encoded ?target=shadowrocket URL>`. When a user has no compatible nodes, the information page hides the Shadowrocket button and QR hint.

## How Naive nodes behave across clients

Naive has no unified upstream share-URI scheme, and the panel does not invent one: `NaiveCompiler.BuildShare` emits only `ClientYAML` (`type: naive`), `Share.URI` is always empty, and `ClientURIs` reports `naive` as unsupported. Formats therefore differ:

| Format / entry point | Behaviour |
|----------------------|-----------|
| `mihomo` / `clash` / `meta` (including AccessToken) | Emits a `type: naive` node with `username`, `password`, `sni`, `protocol` (when not default `https`) and `ca` for self-signed certificates |
| `singbox` | Emits a native `naive` outbound. sing-box requires TLS, so plaintext `tcp`-only nodes without a certificate are skipped; the client needs the `with_naive_outbound` build tag |
| `v2ray` / `base64` / `uri` / `raw` | No URI is generated and the node is absent; a user bound only to such URI-less listeners gets 422 |
| `shadowrocket` | Emits `type: naive` in the `proxies:` YAML; with QUIC enabled, writes `protocol: quic` and `quic: true` |
| Information page node list | Built from the Base64 share links, so Naive is not listed; the QR code encodes the full subscription URL, so a YAML-capable client scanning it still receives Naive |
| `loon` / `surge` / `quanx` | Built from the share-link list, where Naive is already missing: no node line and no skip comment. A user bound only to `loon`-unsupported protocols gets 422 |
| Share page URI tab, `/nodes/{id}/uri` | `uris` is empty while `client_yaml` holds the usable YAML; the URI tab renders only `uris` and shows `could not build share links for this protocol/config` |

To use a Naive node in a client that does not consume Mihomo YAML, add it manually from the parameters in `client_yaml`.

## sing-box version handling

Exported fields switch with the target core version. The order is `?sbver=`, the `User-Agent` version, then legacy. The parser reads the leading `major.minor`, so `1.14` and `1.14.4` are equivalent; modern applies when major > 1, or major is 1 and minor is at least 14. An unparsable `?sbver=` is not an error and falls back to the UA (`sing-box` or `singbox` followed by a version, covering `SFA (sing-box 1.14.4; …)` and `sing-box/<version>`); if neither parses, legacy is used.

Modern output writes `http_clients` and `route.default_http_client`; legacy omits both so 1.12 and 1.13 cores do not reject the file with `unknown field`. The compatibility floor is sing-box 1.12.0.

```
https://example.com/api/v1/client/sub/<token>?target=singbox&sbver=1.14
```

`sbver` applies to sing-box output only. Do not pass `sbver=1.14` for a core older than 1.14, or it will reject `http_clients`.

Outbound fields follow the official closed sets: Snell accepts only `version` `4` or `6`, skipping other nodes; Hysteria2 `obfs` accepts only `salamander` and `gecko`, skipping `webrtc`; TUIC `congestion_control` accepts `cubic`, `new_reno` and `bbr`, `udp_relay_mode` accepts `native` and `quic` (falling back to `native`); Naive writes only `username`, `password`, `quic`, `quic_congestion_control` and a restricted `tls` object, without `alpn`, `utls` or `reality`.

The deep link URL-encodes the inner address:

```
sing-box://import-remote?url=https%3A%2F%2Fexample.com%2Fapi%2Fv1%2Fclient%2Fsub%2F<token>%3Ftarget%3Dsingbox%26sbver%3D1.14
```

## Apple clients (Loon / Surge / Quantumult X)

All three are generated locally without an external subconverter:

1. `GenerateUserShareLinks` yields the user's share URIs (the same source as `v2ray`, including remote mirror URIs).
2. `parseShareURI` parses each line, accepting `ss`/`shadowsocks`, `vmess`, `vless`, `trojan`, `hysteria2`/`hy2`, `tuic`, `anytls`, `snell`, `mieru`, `shadowquic`, `sudoku` and `trusttunnel`; other schemes or parse failures become `# unparsable share link skipped: …`.
3. Names are deduplicated in order (`-2`, `-3`). Unsupported protocols or out-of-set parameters emit `# <name>: <reason>` instead of a node line; only rendered nodes join the Surge policy group.
4. Output is `text/plain; charset=utf-8` with a `.conf` filename and the user subscription headers.

Local `http://` and `socks5://` inbounds produce links, but `parseShareURI` does not accept those schemes, so they become skip comments. Naive has no share URI and never enters this pipeline. Mirror links keep their upstream labels in the Base64 list and the three profiles; the `R<id>-` prefix appears only in YAML and JSON object names.

### Protocol support matrix

Results assume typical parameters. Out-of-set combinations become `#` comments rather than being silently dropped, and the listener must be able to export a share URI to enter the pipeline.

| Protocol | Loon | Surge | Quantumult X |
|----------|------|-------|--------------|
| Shadowsocks | Supported; cipher and simple-obfs name (`none`/`http`/`tls`) must be in the closed set | Supported; cipher in the official set (including `2022-blake3-*`, AES-GCM, ChaCha20), obfs `http`/`tls` | Supported as `shadowsocks=`; plugin `obfs-local` only, and not combined with TLS/REALITY |
| VMess | `tcp`/`ws`/`http`/`grpc`/`xhttp`; cipher must be in the closed set | TCP and WS only; no REALITY, gRPC, XHTTP, HTTP or ShadowTLS; cipher limited to `aes-128-gcm` or `chacha20-ietf-poly1305` | Supported; `method` limited to `none`, `aes-128-gcm`, `chacha20-poly1305`; transport limited to TCP, WS and plaintext HTTP |
| VLESS | Supported (including REALITY); `flow` limited to `xtls-rprx-vision` | TCP/WS/gRPC/XHTTP, subject to the rules below | Supported with `method=none`; transport limited to TCP, WS and plaintext HTTP; no gRPC/XHTTP |
| Trojan | Supported (including REALITY); `tcp`/`ws`/`http`/`grpc`/`xhttp` | TCP/TLS and WS only; the rest degrade | TLS or REALITY; WS requires TLS |
| Hysteria2 | Supported; obfs `salamander`/`gecko`; always writes `server-ports` | Supported as on the left; port hopping writes `port-hopping` | Degraded to a comment |
| TUIC v4 / v5 | Degraded to a comment | Supported: v4 as `tuic` with `token=`, v5 as `tuic-v5` with `uuid=`/`password=` | Degraded to a comment |
| AnyTLS | Supported (including REALITY); non-TCP degrades | Supported; non-TCP degrades | Supported on TCP only |
| Snell | v4/v5 only, obfs `none`/`http` | v1–v6, `psk` required | Degraded to a comment |
| Mieru | TCP with both username and password | Degraded to a comment | Degraded to a comment |
| ShadowQUIC / Sudoku / TrustTunnel | Degraded to a comment | Degraded to a comment | Degraded to a comment |
| ShadowTLS wrapper | Shadowsocks only, version 2 or 3 | All degrade | All degrade |

Out-of-set values degrade the whole line rather than falling back to defaults. Surge additionally validates VLESS per official combinations: WS rejects REALITY, gRPC requires TLS or REALITY and rejects Vision, Vision is allowed only with TLS, REALITY or VLESS Encryption, and WS and XHTTP require VLESS Encryption; a non-empty `encryption` must start with `mlkem768x25519plus.`, `flow` is limited to `xtls-rprx-vision` and `xtls-rprx-vision-udp443`, `sid` is at most 16 hex digits, `security=reality` or a present `pbk` requires a non-empty `pbk`, `mode` is `gun`/`multi` for gRPC and `auto`/`packet-up`/`stream-up`/`stream-one` for XHTTP; HTTPUpgrade, mKCP and similar transports degrade outright, and a non-empty `ws-path` must start with `/`.

Surge always writes the `3m-ui` `select` group (members: `DIRECT` plus every rendered node) and the `FINAL,3m-ui` rule, with an empty `[General]` header. Quantumult X writes only `[server_local]`, never `[general]`, `[dns]`, `[policy]` or `[filter_local]`; each line carries `udp-relay=true` and `tag=`, `ss` is written as `shadowsocks=`, REALITY as `reality-base64-pubkey` / `reality-hex-shortid`, and ALPN as `tls-alpn=`.

## Share links (URI)

Local share URIs are built in `backend/internal/node/uri_builders.go` and `uri_extended.go`, dispatched by `ClientURIs`. Query keys are written when configured unless noted.

| Protocol | scheme | Main parameters |
|----------|--------|-----------------|
| Shadowsocks | `ss://` | SIP002; plugin in `plugin` |
| Snell | `snell://` | No userinfo; `psk` (required), `version` (default `4`), `obfs`, `obfs-host`, `mode`, `udp`; `shadow-tls-*` with ShadowTLS |
| VLESS | `vless://` | UUID userinfo; `type`, `security`, `sni`, `flow`, `encryption`, `fp` (`chrome` when TLS and unset), `pbk`, `sid`, `packetEncoding`, `path`, `host`, `serviceName`, `mode`, `alpn`; ShadowTLS writes `shadow-tls-password`, `shadow-tls-version` (and non-empty `shadow-tls-sni`) and sets `security=tls` |
| VMess | `vmess://` | Base64 v2rayN JSON object |
| Trojan | `trojan://` | Password userinfo; `type`, `security`, `sni`, `fp`, `pbk`, `sid`; ShadowTLS as with VLESS |
| Hysteria2 | `hysteria2://` | Password userinfo; `sni` (defaults to connect host), `alpn` (default `h3`), `obfs`, `obfs-password`, `insecure`/`allowInsecure` (`1` when skipping verification), and `up`/`down` when bandwidth is set |
| TUIC v4 / v5 | `tuic://` | v4 token, v5 `uuid:password`; `sni`, `alpn`, `congestion_control`, `udp_relay_mode`, `insecure`/`allow_insecure`/`allowInsecure` |
| AnyTLS | `anytls://` | `sni`, `insecure`/`allowInsecure`, `fp`, and idle-session parameters (`idle_session_check_interval`, `idle_session_timeout`, `min_idle_session`) |
| ShadowQUIC / Mieru / Sudoku / TrustTunnel | same-named schemes | No upstream standard; the panel's established shapes apply (e.g. `mieru://user:pass@host:port?portRange=…`), for this panel and compatible parsers |

- Hysteria2 links carry no fixed `/` path segment; the query string follows `?` directly.
- A port range or combination that a single URI cannot express returns an error instead of picking one port.
- `ClientURIs` does not support `naive`, `http` or `socks`, returning `URI export is not supported for listener protocol …`.
- Multi-user Shadowsocks listeners issue per-user secrets. When `users` cannot be matched to the panel username, no key is guessed: share links fail and the YAML subscription keeps the server-side setting.
- `ExternalLinks` accepts only `http://`/`https://` and merges fetched Clash/Mihomo `proxies` into Mihomo YAML and Shadowrocket subscriptions (with SSRF protection and a 2 MiB limit), not into Base64 link lists. Remote mirror `ShareURI` and `ShareURIsJSON` enter both the YAML and link-list pipelines.
