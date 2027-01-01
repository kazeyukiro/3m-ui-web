---
title: Inbounds
description: 3m-ui · Inbounds
---

# Inbounds

Inbound listeners follow the official Mihomo `listeners` protocol model: VLESS, VMess, Trojan, Shadowsocks, Snell, Hysteria2, TUIC v4/v5, ShadowQUIC, AnyTLS, Mieru, Sudoku, TrustTunnel, Naive, HTTP and SOCKS.

## Add and edit dialog

Creation and editing share one dialog. Tabs follow the protocol's fields: Basics, Protocol and Advanced always show; Stream and Security only when the protocol has settings for them. No blank tab is shown.

| Tab | Contents |
|-----|----------|
| Basics | Enabled state, remark (node name), deploy target, protocol, bind address, port, traffic multiplier, and the UDP switch where the protocol supports it. |
| Protocol | Protocol parameters, such as VLESS Flow, the Shadowsocks cipher and password, and Hysteria2 bandwidth. |
| Stream | Transports available to the current protocol and their parameters; see [Stream tab](#stream-tab). |
| Security | Security layer and certificates: TLS, REALITY, ShadowTLS, ResTLS, JLS, TLS Mirror and Realm. |
| Advanced | Public host and port, SNI, client fingerprint and ALPN. HTTP and SOCKS inbounds omit the last three. A note below explains sniffing: Mihomo listeners have no per-node sniffing fields, and domain sniffing is handled by the panel-wide sniffer configuration. |

The deploy target is fixed to the local panel. Each 3m-ui instance manages its own host only, so every inbound is created locally.

On a validation failure, the dialog switches to the tab with the first invalid field and shows the message beneath it.

Changing the protocol clears protocol settings and applies the new protocol's defaults; for VLESS the default REALITY target `www.un.org:443` is filled in again. The remark, port, bind address, enabled state, UDP switch, traffic multiplier, public host and port, SNI, client fingerprint and ALPN belong to the node and are kept.

## Stream tab

The Stream tab lists the protocol's transports; only one stream transport can be active. Switching clears other transports' fields, so saved configurations keep no stale `ws`, `grpc`, `xhttp`, `mkcp` or `mekya` keys.

| Protocol | Transports | Other parameters on the tab |
|----------|------------|-----------------------------|
| VLESS | TCP, WebSocket, gRPC, XHTTP | XHTTP options. XTLS Vision (`xtls-rprx-vision`) applies to TCP only and is cleared when another transport is selected |
| VMess | TCP, WebSocket, gRPC, mKCP, Mekya | mKCP and Mekya options |
| Trojan | TCP, WebSocket, gRPC | None |
| Shadowsocks | Fixed TCP (optional UDP) | simple-obfs, KCP Tun and mux options |
| Snell | Fixed TCP | Version 6 uses `mode` (`default`, `unshaped`, `unsafe-raw`); v1–v5 use simple-obfs (`http`, `tls`), with mode and host set together |
| Hysteria2 | Fixed QUIC (UDP) | Obfuscation mode (`salamander` / `gecko` / `webrtc`) and password; `gecko` also exposes maximum and minimum packet sizes |
| TUIC, ShadowQUIC | Fixed QUIC (UDP) | None; parameters are on the Protocol tab |
| Mieru | TCP or UDP | None |
| Sudoku | Fixed TCP, HTTPMask enabled by default | HTTPMask switch, mode (`legacy`, `stream`, `poll`, `auto`, `ws`) and path prefix |
| Naive | TCP, UDP or both | QUIC congestion-control fields appear once UDP is checked |
| TrustTunnel | TCP, UDP or both | QUIC congestion-control fields appear once UDP is checked |
| AnyTLS, HTTP, SOCKS | No stream transport layer | A note describing the protocol's native transport |

Hysteria2 `obfs: webrtc` is a mihomo Alpha obfuscation mode; `obfs-password` is required whenever any `obfs` is enabled. The `webrtc` client handshake issue was fixed in mihomo Alpha `65f9593` (`fix: webrtc-obfs client handshake race with concurrent ReadFrom`), so use an Alpha core with that fix; the form shows this note when `webrtc` is selected. `webrtc` nodes are written to mihomo / Clash subscriptions and to default, V2Ray / Base64 links; sing-box, Surge, Loon and Shadowrocket subscriptions skip them, and Surge, Loon and Quantumult X output explains why in a comment.

- mKCP listens on UDP. Open the port for UDP, and do not combine mKCP with WebSocket, gRPC or Mekya.
- Mekya inbounds run over TCP. The exported `mekya-opts` has no inbound field for `url`, so the converter leaves it empty; fill it in on the client.
- When several Shadowsocks transport wrappers are enabled, only one `plugin` is exported and the tab lists the overridden ones. A mismatch prevents connection, so enable one wrapper only.
- Naive and TrustTunnel certificates and private keys are set on the Security tab: Naive requires them when UDP is checked and may run plaintext with TCP only; TrustTunnel always requires them.
- TrustTunnel's `network` is written to the server configuration, and checking UDP enables HTTP/3.

## One-click node

One-click node is for first-time setup. After choosing a node type (VLESS + REALITY, Hysteria 2, AnyTLS, ShadowQUIC), the panel creates the inbound, a dedicated proxy user bound to it and the subscription link; port, password, REALITY keys and TLS certificate are generated automatically, and the result page lists subscriptions and QR codes per client. With Shadowrocket selected, the subscription link carries `?target=shadowrocket`, and an Import into Shadowrocket button below the QR code points to `shadowrocket://add/<URL-encoded subscription URL>`. Mihomo / Clash Meta and Shadowrocket can import ShadowQUIC, so the result page filters out the other clients.

The API is `POST /api/v1/nodes/one-click`. When the link points to a private or loopback address, the result page asks for a public address under Settings → Network.

## Quick create

Quick create requires only a protocol and a name: the panel allocates a free port and fills in credentials and REALITY/TLS defaults without creating a proxy user, which suits deployments that manage subscriptions per user. Use the full form for finer control.

## Save and apply

Create, update and delete write to the panel database first and return immediately. Applying the Mihomo configuration is debounced in the background with about a 400 ms delay, and user credential sync works the same way. A successful response does not mean the core has reloaded; confirm later with runtime status or a connectivity check. Activation failures are only logged without rolling back the panel record; fix the configuration and reload.

The API is `POST /api/v1/nodes`, `POST /api/v1/nodes/quick` and `POST /api/v1/nodes/one-click`, the first two with aliases under `/listeners`. The OpenAPI document is `GET /api/v1/openapi.yaml`.

## Certificates

- For the panel: domain ACME, a short-lived IP certificate or a manual PEM.
- For nodes: self-signing, upload, or applying one certificate to multiple nodes, from a PEM body, an allowlisted path or the panel SSL certificate.

The batch certificate API `POST /api/v1/nodes/batch/certificate`.

### Panel-issued self-signed certificates

The TLS area of the Security tab manages self-signed certificates issued by the panel:

- Clear self-signed cert: only available when the current certificate was issued by the panel; external or manually uploaded PEM certificates are rejected. Saving removes the certificate-store entry and the `.crt` / `.key` images on disk; if the protocol requires TLS, a new self-signed pair is generated afterwards.
- Generate custom self-signed cert: takes a primary domain (CN), additional SANs (domains or IPs, comma-separated) and a validity period, issues a panel certificate with `O=3m-ui` and `ECDSA P-256` and fills the certificate and private key fields. Validity is 1–398 days, default 365; out-of-range values return 400. The issued certificate exposes CN, SANs, validity and whether it is panel-issued.

The 398-day ceiling comes from Chromium/Cronet: Cronet-based Naive clients reject certificates valid for more than 398 days (`cert validity too long`), so the default is 365 days; see [Naive inbound](#naive-inbound).

The API is `POST /api/v1/listeners/generate`, with `kind` `inspect-certificate` (read info) or `self-signed-cert` (generate, fields `primary`, `hosts`, `days`). The `_clear_self_signed_cert` flag on inbound save is internal to the panel and never written to the Mihomo configuration.

## Client certificate authentication (mTLS) and connection test

Nodes that support TLS client authentication can set `client-auth-type` and `client-auth-cert` in Security settings:

- `client-auth-type`: `verify-if-given` verifies only when a certificate is presented, `require-any` demands one, `require-and-verify` demands and verifies it. Availability depends on the protocol listener field allowlist.
- `client-auth-cert`: trusted client CA certificate, as a PEM body or file path.

The panel does not keep the real client private key, so the connection test needs a separate diagnostic client certificate: fill in the certificate and private key (PEM body or file path) under "Connection test client certificate (mTLS)" in Security settings. Both are required together or left empty, and only protocols supporting `client-auth-type` offer them:

- Used only by the isolated Mihomo client started for the connection test, injected as the outbound TLS `certificate` / `private-key`.
- Stored only in the panel database; never written to the server listener configuration and never shown in subscriptions, share links or exported client YAML.
- For `require-any` and `require-and-verify` nodes without a diagnostic certificate, the connection test reports unknown (`client_certificate_required`) rather than a failed connection; `verify-if-given` does not require one.
- The test uses the exported client's verification behaviour: panel self-signed certificates skip verification, and others are verified against system CAs by the isolated client. For a private-CA server certificate, use one the test client trusts, such as a panel self-signed or public ACME certificate.

## Traffic multiplier

`traffic_multiplier` (default 1) in the node form multiplies raw node traffic before it counts towards the user quota.

## Same-port TCP/UDP

TCP and UDP listeners can share one port, and configuration generation accepts both.

## Snell inbound

Snell is a plaintext protocol; TLS is provided by the shadow-tls, res-tls or jls-config wrapper. Fields match the official Mihomo `listeners/snell`:

| Field | Notes |
|-------|-------|
| `psk` | Required. `version: 6` requires 12–255 bytes. |
| `version` | 1–6; when omitted the core treats it as 4, and the form defaults to 4. |
| `mode` | `version: 6` only: `default`, `unshaped` or `unsafe-raw`; must match the client. Setting it on other versions is rejected. |
| `obfs-opts` | `version` 1–5 only: mode `http` or `tls`, with `mode` and `host` set together. Version 6 replaces simple obfs with PSK-derived traffic shaping, so the form disables the field. |
| `udp` | UDP over TCP, enabled by default when a Snell inbound is created. |
| `shadow-tls` / `res-tls` / `jls-config` | At most one may be enabled; the core also rejects more than one at startup. |

The panel validates these rules on save, and messages match the core's startup errors, so a configuration that cannot take effect is not written. Version 6 `mode` is exported in client YAML and share links; v1–v5 omit the field.

## Naive inbound

Naive is a Chromium/Cronet-based HTTP/QUIC tunnel protocol; fields match Mihomo `listeners/naive`: `users` (at least one `username`/`password`), `network`, `congestion-controller`, `certificate`, `private-key`, `cwnd`, `bbr-profile`, `ech-key` and `client-auth-type`.

- `network` takes `tcp`, `udp` or both: `tcp` is HTTPS (HTTP/2, HTTP/1.1) and `udp` is QUIC (HTTP/3). Enabling `udp` requires a certificate and private key; a tcp-only listener may omit both and run plaintext HTTP/1.1 on trusted networks.
- Panel self-signed certificates are valid for 365 days. Chromium-based clients (Mihomo / sing-box Naive uses Cronet) reject certificates valid for more than 398 days (`cert validity too long`), so multi-year self-signed certificates are not used.
- The default stable Mihomo includes Naive inbounds from `v1.19.36`, so the built-in core runs them directly. Stable builds up to `v1.19.35` do not; with an older core, switch to a `Prerelease-Alpha` build, upgrade under Core management to `v1.19.36` or later, or point `THREE_M_UI_MIHOMO_BINARY` at an external binary.
- Firewall rules must match `network`: open TCP for `tcp` and UDP for `udp` (QUIC).
- On client export, an empty or IP `sni` is replaced by the certificate SAN, so verification matches the certificate.

### Subscription and client export for Naive

Naive has no standard upstream share-URI scheme, and the panel does not invent one: `NaiveCompiler.BuildShare` emits only `ClientYAML` (`type: naive`), `Share.URI` is empty, and `ClientURIs` has no `naive` branch. Differences:

- Formats that carry Naive: Mihomo / Clash Meta YAML (`?target=mihomo`, including AccessToken YAML), sing-box JSON (`?target=singbox`) and Shadowrocket YAML (`?target=shadowrocket`, including UA detection; delivered as `type: naive` in a `proxies:`-only YAML). sing-box requires TLS on `naive` outbounds, so plaintext tcp-only nodes without a certificate are skipped, and the client needs the `with_naive_outbound` build.
- Formats that do not carry Naive: the share-link lists (`?target=v2ray` / `base64` / `uri` / `raw`) omit Naive. Loon, Surge and Quantumult X profiles are built from the same list, so they contain neither a Naive line nor a skip comment. The information page node list includes Naive, marked "YAML configuration".
- Empty-list errors: a user bound only to URI-less listeners gets HTTP 422 from URI-list endpoints; users with other compatible nodes are unaffected. The Shadowrocket subscription returns HTTP 422 only when no compatible node exists.
- Single-node API: `GET /api/v1/nodes/{id}/uri` returns an empty `uris` for Naive and the Mihomo client YAML in `client_yaml` (address, port, `username`, `password`, SNI or self-signed `ca`, etc.). The admin Share → URI tab renders only `uris` and shows a hint that links cannot be built; read `client_yaml` or a YAML subscription when configuring a client manually.

See [Subscription formats & target](./subscription-formats#how-naive-nodes-behave-across-clients) for the full protocol trade-offs.

## Protocol and transport limits

Inbound fields map directly onto Mihomo listener structs; some client-grammar combinations have no server-side counterpart:

- XHTTP exists only on the VLESS inbound, mKCP and Mekya only on VMess, and WebSocket and gRPC on VLESS, VMess and Trojan. The form lists transports per protocol and rejects unsupported ones at validation.
- REALITY applies only to VMess, VLESS and Trojan. The AnyTLS inbound has TLS and wrapper fields such as ShadowTLS, res-tls and JLS, but no reality configuration.
- Loon renders ShadowTLS only for Shadowsocks through the SIP003 plugin string; VMess, VLESS and other protocols with ShadowTLS are only emitted as comments, because the client does not implement those fields.
- Surge and Quantumult X have no ShadowTLS parameters, and the sing-box Shadowsocks outbound accepts only obfs-local and v2ray-plugin; nodes with ShadowTLS are omitted from those subscriptions, and the export result records the reason.

These limits originate in the cores and clients themselves. The panel marks them in the form and rejects fields that cannot take effect on save, so a profile that imports but cannot connect is not produced.
