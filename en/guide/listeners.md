---
title: Inbounds
description: 3m-ui · Inbounds
---

# Inbounds

Inbound listeners are created from the panel, and the protocol model follows the official Mihomo `listeners` (VLESS, VMess, Trojan, Shadowsocks, Snell, Hysteria2, TUIC v4/v5, ShadowQUIC, AnyTLS, Mieru, Sudoku, TrustTunnel, Naive, HTTP and SOCKS).

## Add and edit dialog

Creation and editing share one dialog. Tabs are derived from the fields available to the selected protocol: Basics, Protocol and Advanced are always shown, while Stream and Security appear only when that protocol has settings in the corresponding section. No blank tab is displayed.

| Tab | Contents |
|-----|----------|
| Basics | Enabled state, remark (the listener name), deploy target, protocol, bind address, port, traffic multiplier, and the UDP switch where the protocol supports it. |
| Protocol | Protocol-specific settings, such as the VLESS flow, the Shadowsocks cipher and password, and the Hysteria2 bandwidth. |
| Stream | Transports available to the current protocol and their parameters; see [Stream tab](#stream-tab). |
| Security | Security layer and certificates: TLS, REALITY, ShadowTLS, ResTLS, JLS, TLS Mirror and Realm. |
| Advanced | Public host and port, SNI, client fingerprint and ALPN. HTTP and SOCKS inbounds omit the last three. A note below explains sniffing: Mihomo listeners have no per-node sniffing fields, and domain sniffing is handled by the panel-wide sniffer configuration. |

The deploy target is fixed to the local panel. Each 3m-ui instance manages its own host, so every inbound is created locally.

When validation fails on submit, the dialog switches to the tab containing the first invalid field and shows the message beneath it.

Changing the protocol clears protocol-specific settings and applies the new protocol's defaults; for VLESS the default REALITY target `www.un.org:443` is filled in again. The remark, port, bind address, enabled state, UDP switch, traffic multiplier, public host and port, SNI, client fingerprint and ALPN belong to the node and are retained.

## Stream tab

The Stream tab lists the transports the current protocol supports, and only one stream transport can be active. Switching clears fields owned by the previous transport, so saved configurations carry no stale `ws`, `grpc`, `xhttp`, `mkcp` or `mekya` keys.

| Protocol | Transports | Other parameters on the tab |
|----------|------------|-----------------------------|
| VLESS | TCP, WebSocket, gRPC, XHTTP | XHTTP options. XTLS Vision (`xtls-rprx-vision`) applies to TCP only and is cleared when another transport is chosen |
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

Hysteria2 `obfs: webrtc` is a mihomo Alpha obfuscation mode, and `obfs-password` is required whenever any `obfs` is enabled. The `webrtc` client handshake problem was fixed in mihomo Alpha `65f9593` (`fix: webrtc-obfs client handshake race with concurrent ReadFrom`), so use an Alpha core that includes that fix. The form shows this note when `webrtc` is selected. `webrtc` nodes are included in mihomo / Clash subscriptions and in the default and V2Ray / Base64 share links; sing-box, Surge, Loon and Shadowrocket subscriptions skip the node, and the Surge, Loon and Quantumult X output explains why in a comment.

- mKCP listens on UDP. The port must be open for UDP, and mKCP cannot be combined with WebSocket, gRPC or Mekya.
- Mekya inbounds run over TCP. The exported `mekya-opts` has no inbound field for `url`, so the converter leaves it empty and it has to be filled in on the client.
- When several Shadowsocks transport wrappers are enabled, only one `plugin` is exported and the tab lists the ones that are overridden. A mismatch between the two ends prevents connections, so enable one wrapper only.
- Naive and TrustTunnel certificates and private keys are configured on the Security tab: Naive requires them when UDP is checked and may run plaintext with TCP only; TrustTunnel always requires them.
- TrustTunnel's `network` is written to the server configuration, so checking UDP enables HTTP/3.

## One-click node

One-click node covers the first-time case. After a node type (VLESS + REALITY, Hysteria 2, AnyTLS or ShadowQUIC) is chosen, the panel creates the inbound and a dedicated proxy user bound to it, and generates the subscription link. The port, password, REALITY keys and TLS certificate are generated automatically, and the result dialog lists the subscriptions per client together with a QR code. When Shadowrocket is chosen as the client, the subscription link carries `?target=shadowrocket` and an **Import into Shadowrocket** button appears below the QR code, linking to `shadowrocket://add/<URL-encoded subscription URL>`. ShadowQUIC can be imported by Mihomo, Clash Meta and Shadowrocket, so the client list contains only the entries that work.

The API is `POST /api/v1/nodes/one-click`. When the generated link contains a private or loopback address, the dialog asks for a public address to be set under Settings → Network first.

## Quick create

**Quick create** requires only a protocol and a name: the panel allocates a free port and supplies credentials and REALITY/TLS defaults. No proxy user is created, which suits deployments that already manage subscriptions per user. The full edit form is used when finer control is needed.

## Save and apply

Create, update and delete write to the panel database first and return immediately. Applying the Mihomo configuration is debounced in the background, with a delay of about 400 ms, in the same way as user credential synchronisation. A successful UI response therefore does not mean that the core has finished reloading; the result should be confirmed through the runtime status or a connectivity check after a short wait. An activation failure is logged without rolling back the panel record, and the configuration has to be corrected and reloaded.

The API comprises `POST /api/v1/nodes`, `POST /api/v1/nodes/quick` and `POST /api/v1/nodes/one-click`, the first two with aliases under `/listeners`. The OpenAPI document is served at `GET /api/v1/openapi.yaml`.

## Certificates

- For the panel: domain ACME, a short-lived IP certificate, or a manual PEM.
- For nodes: self-signing, upload, or applying one certificate to many nodes, using a PEM body, an allowlisted certificate file path or the panel certificate.

The batch certificate API is `POST /api/v1/nodes/batch/certificate`.

### Panel-issued self-signed certificates

The TLS area of the Security tab provides two operations for self-signed certificates issued by the panel:

- **Clear self-signed cert**: available only when the current certificate was generated by the panel; externally issued or manually uploaded PEM certificates are rejected. Saving removes the certificate-store entry together with the `.crt` / `.key` images on disk. If the protocol requires TLS, a new self-signed pair is generated afterwards.
- **Generate custom self-signed cert**: takes a primary domain (CN), additional SANs (domains or IP addresses, comma-separated) and a validity period, issues a panel certificate with `O=3m-ui` and `ECDSA P-256`, and fills the certificate and private key fields. Validity ranges from 1 to 398 days, with 365 days as the default; out-of-range values return HTTP 400. The issued certificate can be inspected for CN, SANs, validity and whether it was issued by the panel.

The 398-day ceiling comes from Chromium/Cronet: Cronet-based Naive clients reject certificates valid for more than 398 days (`cert validity too long`). The panel therefore defaults to 365 days; see [Naive inbound](#naive-inbound).

Both operations use `POST /api/v1/listeners/generate`, with `kind` set to `inspect-certificate` or `self-signed-cert` (fields `primary`, `hosts`, `days`). The `_clear_self_signed_cert` flag used when saving an inbound is internal to the panel and never written into the Mihomo configuration.

## Client certificate authentication (mTLS) and connection test

Nodes that support TLS client authentication can set `client-auth-type` and `client-auth-cert` in the Security settings:

- `client-auth-type`: `verify-if-given` verifies a certificate only when one is presented; `require-any` demands a certificate; `require-and-verify` demands and verifies it. Availability depends on the protocol listener field allowlist.
- `client-auth-cert`: trusted client CA certificate, given as a PEM body or file path.

The panel does not keep the real client private key, so the connection test takes a separate **diagnostic client certificate**. Fill in the client certificate and private key (PEM body or file path) under "Connection test client certificate (mTLS)" in the Security settings. Both must be filled in together or both left empty, and the fields are offered only for protocols whose schema supports `client-auth-type`:

- They are used only by the isolated Mihomo client started for the connection test, injected as the outbound TLS `certificate` / `private-key` pair.
- They are stored only in the panel database; they are never written to the server listener configuration and never appear in subscriptions, share links or exported client YAML.
- For `require-any` and `require-and-verify` nodes without a diagnostic certificate, the connection test reports unknown (`client_certificate_required`) instead of misreporting a failed connection. `verify-if-given` does not require it.
- The test keeps the certificate verification behaviour of the exported client: panel-generated self-signed certificates skip verification, while other certificates are verified against system CAs by the isolated client. For a server certificate issued by a private CA, use a certificate the test client trusts, such as a panel self-signed or public ACME certificate.

## Traffic multiplier

`traffic_multiplier`, which defaults to 1, multiplies the raw traffic on the node before it counts towards each user's quota. It is set in the node form.

## Same-port TCP/UDP

TCP and UDP listeners may share the same port, and configuration generation accepts that arrangement.

## Snell inbound

Snell is a plaintext protocol; TLS is provided by the shadow-tls, res-tls or jls-config wrapper. The fields match the official Mihomo `listeners/snell`:

| Field | Notes |
|-------|-------|
| `psk` | Required. `version: 6` requires 12 to 255 bytes. |
| `version` | 1–6. When omitted the core treats it as 4; the form defaults to 4. |
| `mode` | `version: 6` only: `default`, `unshaped` or `unsafe-raw`, and it must match the client. Setting it on other versions is rejected. |
| `obfs-opts` | `version` 1–5 only: mode `http` or `tls`, with `mode` and `host` set together. Version 6 replaces simple obfs with PSK-derived traffic shaping, so the form disables the field. |
| `udp` | UDP over TCP, enabled by default when a Snell inbound is created. |
| `shadow-tls` / `res-tls` / `jls-config` | At most one may be enabled; the core also rejects more than one at startup. |

The panel applies these rules on save, and the messages match the core's own startup errors, so a configuration that cannot take effect is not written. Version 6 `mode` is exported in client YAML and share links; v1–v5 exports omit the field.

## Naive inbound

Naive is a Chromium/Cronet-based HTTP/QUIC tunnel protocol. Its fields follow the official Mihomo `listeners/naive`: `users` (at least one `username` / `password` pair), `network`, `congestion-controller`, `certificate`, `private-key`, `cwnd`, `bbr-profile`, `ech-key` and `client-auth-type`.

- `network` takes `tcp`, `udp` or both: `tcp` provides HTTPS (HTTP/2, HTTP/1.1), and `udp` provides QUIC (HTTP/3). Enabling `udp` requires a certificate and private key; a tcp-only listener may omit both for plaintext HTTP/1.1 on trusted networks.
- Panel-generated self-signed certificates are valid for **365 days**. Chromium-based clients (Mihomo / sing-box Naive uses Cronet) reject certificates valid for more than 398 days with `cert validity too long`, so multi-year self-signed certificates are not used.
- The stable Mihomo bundled by default includes Naive inbounds starting from **`v1.19.36`**, so the built-in core runs Naive directly. Stable builds up to `v1.19.35` do not include it; on an older core, switch to a `Prerelease-Alpha` build, upgrade under **Core management** to `v1.19.36` or later, or point `THREE_M_UI_MIHOMO_BINARY` at an external binary.
- Firewall rules must match `network`: open TCP for `tcp` and UDP for `udp` (QUIC).
- On client export, an empty or IP `sni` is replaced by the certificate SAN, so a self-signed certificate is verified against the identity it carries.

### Subscription and client export for Naive

Naive has no standard upstream share-URI scheme, and the panel does not invent one: `NaiveCompiler.BuildShare` produces only `ClientYAML` (`type: naive`) with an empty `Share.URI`, and `ClientURIs` has no `naive` branch. The distribution consequences are:

- **Formats that carry Naive**: Mihomo / Clash Meta YAML (`?target=mihomo`, including AccessToken YAML), sing-box JSON (`?target=singbox`), and Shadowrocket YAML (`?target=shadowrocket`, including Shadowrocket User-Agent detection), which delivers `type: naive` nodes in a Clash/Mihomo `proxies:`-only YAML document. sing-box requires TLS on `naive` outbounds, so plaintext HTTP-mode nodes (tcp-only without a certificate) are skipped there, and the client needs a sing-box build with `with_naive_outbound`.
- **Formats that do not carry Naive**: the share-link lists (`?target=v2ray` / `base64` / `uri` / `raw`) and the subscription information page's node list omit Naive. Loon, Surge and Quantumult X profiles are built from the same share-link list, so they contain neither a Naive line nor a Naive skip comment.
- **Empty-list errors**: when a user is bound only to listeners without share URIs, URI-list-based endpoints return HTTP 422. Users who also have compatible nodes receive the remaining links normally with status 200. The Shadowrocket subscription returns HTTP 422 only when no Shadowrocket-compatible nodes remain.
- **Single-node API**: `GET /api/v1/nodes/{id}/uri` returns an empty `uris` array for Naive and supplies the Mihomo client YAML in `client_yaml` (address, port, `username`, `password`, SNI or self-signed `ca`, etc.). The admin Share → URI tab renders only `uris` and shows an error-free empty-state hint; read `client_yaml` via the API or a YAML subscription when configuring a client manually.

The full matrix is documented in [Subscription formats & target](./subscription-formats#how-naive-nodes-behave-across-clients).

## Protocol and transport limits

Inbound fields map directly onto the Mihomo listener structs, and some combinations that exist in client grammar have no server-side counterpart:

- XHTTP exists only on the VLESS inbound, mKCP and Mekya only on VMess, and WebSocket and gRPC on VLESS, VMess and Trojan. The form lists transports per protocol and rejects unsupported ones on direct submission.
- REALITY applies only to VMess, VLESS and Trojan. The AnyTLS inbound has TLS and wrapper fields such as ShadowTLS, res-tls and JLS, but no reality configuration.
- Loon renders ShadowTLS only for Shadowsocks, through the SIP003 plugin string. VMess, VLESS and every other protocol that carries ShadowTLS are emitted as comments instead, because the client does not implement those fields.
- Surge and Quantumult X have no ShadowTLS parameters, and the sing-box Shadowsocks outbound accepts only obfs-local and v2ray-plugin. Nodes using ShadowTLS are omitted from those subscriptions, and the export result records the reason.

These limits originate in the cores and clients themselves. The panel marks them in the form and rejects fields that cannot take effect when the node is saved, so a profile that imports but cannot connect is not produced.
