---
title: Tsubasa Inbound and Outbound
description: 3m-ui · Tsubasa v2 Streams on mihomo Alpha
---

# Tsubasa Inbound and Outbound

Tsubasa v2 Streams is a UDP stream transport introduced in the Mihomo Alpha branch on 29 December 2026 (commits `3f82d2bf` and `6d6c306d`). From the same commit, 3m-ui supports both the Tsubasa inbound listener and the corresponding outbound fields in client subscriptions.

## Core version requirement

Tsubasa is available only in `Prerelease-Alpha` builds; **stable `v1.19.36` does not include it**. The verified build is `Mihomo Meta alpha-6d6c306 linux amd64 with go1.26.12` (built 29 December 2026, 15:43 UTC, tags `with_gvisor`). To use Tsubasa in the panel, switch to the `Prerelease-Alpha` channel in Core management and upgrade the core. A saved Tsubasa listener does not run under a stable core.

## Protocol scope

- Both the inbound and outbound carry **Streams TCP and UDP** only, using the wire v2 format.
- The inbound detects plain UDP, obfs and QUIC looks on the same port. A multi-port value such as `15300-15307` shares sessions and advertises up to 64 ports to clients.
- The original `tsubasa-tun` transports IP packets only and `tsubasa-client` forwards UDP payloads only; neither supports Streams and neither can be used with this inbound. The `yamabiko` client requires `tcp = true` and `udp = true` under `[streams]`.
- To connect the outbound to an original server, run `tsubasa-tun -mode server` with `-streams` (`streams = true` in its configuration file). The original `tsubasa-server` supports fixed-destination UDP forwarding only and cannot be used with this outbound.

## Credentials and panel behaviour

The inbound accepts a shared `password`, a `users` map of usernames to passwords, and `peers` entries that allow multiple passwords per username with rotation (`refuse` retires an individual password). These forms may coexist; `users` plus `peers` are limited to 64 credentials and passwords must not repeat. A `refuse` entry denies all credentials of that username and requires a non-empty reason.

- On creation, the panel generates a 32-character shared password when the field is left blank.
- Once panel users are bound, the listener compiles to a `users` map and drops the shared password; bound users become the single credential source.
- The advanced JSON editor accepts `users`, `peers`, `refuse`, `window`, `conn-window`, `look-site` and the detailed FEC parameters.
- The Protocol tab exposes the shared password, MTU, datagram policy, maximum send rate and obfuscation prefix. The Stream tab provides the UDP FEC switch. Tsubasa has no TLS certificate fields and no WS, gRPC or XHTTP transport layer.

## Inbound fields

Fields mirror `TsubasaOption` in Mihomo's `listener/inbound/tsubasa.go`. Common fields `name`, `type`, `listen` and `port` are managed by the panel.

| Field | Type | Description |
|-------|------|-------------|
| `password` | string | Shared secret; optional when `users` or `peers` are configured. |
| `users` | map | Username-to-password mapping. |
| `refuse` | map | Username-to-reason mapping; the reason must not be empty. |
| `peers` | array | Extra credentials `{username, password, refuse}` for password rotation. |
| `idle` | duration | Idle timeout for ordinary sessions, default `2m`; resumable sessions are kept for at most `24h`. |
| `window` | string | IPv4 total packet lengths to avoid, e.g. `340-560`, including IP and UDP headers. |
| `policy` | string | `auto`, `padup` or `split`, default `auto`. |
| `mtu` | integer | Maximum outer UDP payload, `508`–`65507`, default `1452`. |
| `conn-window` | size | Total receive window per connection, at least `256K`; server default `64M`. |
| `stream-window` | size | Per-stream receive window, starting at 1/4 of the connection window and growing up to 1/2. |
| `stream-send-buffer` | size | Send buffer per stream. |
| `max-rate` | rate | Aggregate stream send rate shared by all clients, with `k`, `M` or `G` units; unlimited by default. |
| `tail-repair`, `reorder`, `cc`, `fec`, `harq` | boolean | Tail repair, datagram reordering, in-stream congestion control, UDP FEC and extra repair requests. |
| `reorder-hold`, `reorder-depth` | duration / integer | Maximum wait for a missing datagram and reorder depth (rounded up to a power of two). |
| `fec-gen`, `fec-min`, `fec-max`, `fec-flush`, `fec-adapt`, `fec-target` | integer / duration / float | Group FEC parameters: source packets per group, repair bounds, flush and adaptation intervals, and target residual loss. |
| `obfs-prefix` | string | Obfuscated response prefix, `none` or `tls`. |
| `look-site` | string | HTTP/3 host used for site sampling and QUIC fallback: `auto`, `host:port` or `none`. |

Sleeping sessions share an estimated `64 MiB` memory budget; when the budget or session limit is reached, the least recently active sessions are reclaimed first. Site sampling and ordinary QUIC fallback are forwarded through `INNER` and controlled by routing rules.

## Outbound fields

Fields mirror `TsubasaOption` in Mihomo's `adapter/outbound/tsubasa.go`. Required fields are `name`, `type: tsubasa`, `server`, `port` and `password`.

Common optional fields: `udp`, `paths` (1–16 paths per direction), `also` (additional addresses of the same server), `servers` (independent backups sharing the password), `keepalive` (default `15s`, or `27s` under the QUIC look when configured at or above `15s`), `hop` (default `15m` under the QUIC look), `mtu`, `window`, `policy`, `conn-window`, `stream-window`, `stream-send-buffer`, `max-rate`, `tail-repair`, `reorder`, `reorder-hold`, `reorder-depth`, `fec` and `fec-*` settings, `harq`, `cc`, `obfs`, `obfs-prefix`, `autotune`, `look`, `look-name`, `hello`, `rests`, and `dialer-proxy`. Calibration fields are `calibrate`, `calibrate-sizes`, `calibrate-min`, `calibrate-max`, `calibrate-repeat`, `calibrate-timeout`, `calibrate-interval` and `pmtu`.

Validation rules include: `obfs` and `look` are mutually exclusive; `obfs-prefix` requires `obfs`; `autotune` requires `obfs` and a positive interval; `rests` and `look-name` require `look: quic`; `dialer-proxy` must support UDP.

## Subscription export and sharing

Tsubasa has no standard upstream share URI scheme, so the panel does not invent one:

- `GET /api/v1/nodes/{id}/uri` returns an empty `uris` array and provides the `type: tsubasa` Mihomo client YAML in `client_yaml`.
- Mihomo / Clash Meta YAML subscriptions export the node with `server`, `port`, `password`, `udp: true` and the transport fields shared by the listener and outbound schemas.
- When the listener sets an `obfs-prefix` other than `none`, client export emits both `obfs: true` and the same `obfs-prefix`, satisfying the core check `obfs-prefix requires obfs`.
- `look-site` is a listener-only field and is not written to client configurations.
- `?target=v2ray` / `base64` / `uri` / `raw` share links, and Shadowrocket, Loon, Surge, Quantumult X and sing-box subscriptions do not include Tsubasa nodes.

## Real-machine verification

Verified on 30 December 2026 in an isolated environment with the `alpha-6d6c306` binary:

1. The listener YAML generated by `GenerateListenersForExport` and the client YAML generated by `TsubasaCompiler.BuildShare` each passed `mihomo -t`.
2. With both ends running, an HTTPS request through the client `mixed-port` was logged as `tsubasa-in` on the client and `DIRECT` on the server; the Cloudflare trace reported egress IP `85.149.212.28` and `https://captive.apple.com` returned HTTP 200.
3. The first run revealed that setting `obfs-prefix: tls` on the listener produced a client export without `obfs: true`, which the core rejected with `tsubasa: obfs-prefix requires obfs`. After correcting the export mapping, both configuration validation and the tunnel check passed.
