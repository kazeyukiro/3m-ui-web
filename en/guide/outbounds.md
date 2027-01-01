---
title: Outbounds
description: 3m-ui · Outbound proxies for the panel's Mihomo process
---

# Outbounds

Listeners decide how users reach Mihomo; Outbounds define the serving Mihomo process's `proxies:` section, and thus how traffic leaves.

The three scopes are independent and never overwrite each other:

| Scope | Where | Affects |
|-------|-------|---------|
| Inbounds | Inbounds page | How users connect |
| **Server outbounds** | **Outbounds + Routing → Server egress** | **How the panel's Mihomo process reaches the internet** |
| Client subscription | Routing → Client subscription | Only the user's subscription YAML |

Outbound definitions serve the server only; client subscription nodes come from the subscription generator.

## Supported protocols

Supported protocols match inbound management plus WireGuard and OpenVPN: Shadowsocks, Snell, VMess, VLESS, Trojan, Hysteria2, TUIC v4/v5, ShadowQUIC, AnyTLS, Mieru, Sudoku, TrustTunnel, HTTP, SOCKS, WireGuard and OpenVPN.

The UI uses Mihomo's names: `ss`, `socks5`, and `tuic` for both TUIC versions with their own credentials. WireGuard takes a single root peer or a structured peer list below.

## The form

Basic connection fields come first; optional parameters for protocol, transport, TLS, dial, multiplexing and WireGuard are grouped below under Mihomo field names, following the bundled Mihomo v1.19.36 option structs.

Optional booleans are tri-state: enabled, disabled or the Mihomo default. Clearing one restores the core default rather than writing `false`.

## OpenVPN

The OpenVPN outbound maps to the core `openvpn` outbound. Beyond the server address and port, it must satisfy:

- `ca` is required and must be an inline PEM certificate block.
- Authentication is either a client certificate pair (`cert` and `key`, both PEM, both required) or `username`, usually with `password`.
- `tls-auth`, `tls-crypt` and `tls-crypt-v2` are mutually exclusive. The static key for `tls-auth` or `tls-crypt` must be 256 bytes of hex after the BEGIN/END lines and comments are removed.
- Closed sets follow the core: `proto` is udp or tcp (including core aliases), `dev` is tun only, and `cipher`, `data-ciphers`, `data-ciphers-fallback`, `auth`, `comp-lzo` and `key-direction` take only listed values.
- `ping`, `ping-restart`, `tran-window`, `handshake-timeout` and `mtu` must be non-negative integers; `ip-stack.mode` takes auto, gvisor or mips, and congestion control takes cubic, reno, bbr or bbr3.

These checks run on save, so a definition that would stop the core starting is rejected instead of written to the database. Certificates, keys, the CA and the three TLS static keys use multi-line text areas; closed sets use selects. `OpenVPNOption` has no smux field, so the form omits it.

## Save and apply

1. The outbound is saved on the Outbounds page and persisted in the panel database.
2. An enabled outbound is selected as the target under Routing → Server egress, and the routing is saved.
3. Apply then generates, validates and reloads Mihomo.

Saving alone does not change the running core. Only enabled outbounds go into the generated YAML; disabled ones stay editable in the database.

## Rename and reference protection

Renaming is atomic: server rule targets, group members, rule-provider download proxies and other outbounds' `dialer-proxy` references update together, while matching domains, regular expressions and client subscription configuration stay unchanged.

Deletion and disabling check references first; if any remain, the request fails with 409 and the error lists where they are, for example `dialer-proxy of chain2`. Remove them first.

## WARP

A WARP account registered under Settings → Proxy & Geo appears as a single `WARP` outbound, enabled and read-only. Registration stays in Settings; the outbound list never exposes the private key or Cloudflare token and links back to Settings for management.

The account cannot be deleted while rules, groups, providers, dialer references, WARP domains or global WARP still use it; delete it, then apply again.

## Connection test

Every outbound has a Test connection button on desktop and mobile, opening diagnostics with the result, duration, endpoint, target and test stages.

- It reuses the inbound test's isolated Mihomo client and fixed HTTP 204 targets.
- The saved outbound settings are tested, including required dialer proxies and groups, and WARP managed in Settings.
- Applying is not required, and the serving core is never reloaded.
- Credentials and WARP keys stay on the server and never appear in the result.
- Results cover the route from this server to the test targets, not every destination.
- Refreshing or changing the outbound clears the result.
- Disabled outbounds cannot be tested.

::: tip Wrong credentials do not silently bypass
With a wrong password the result is `unavailable` and the node rejects authentication; traffic does not fall through to a direct connection. A `dialer-proxy` chain behaves the same: a two-hop chain logs `CONNECT <second hop>` at the first hop, showing traffic passes through the chain, not only the last hop.
:::

::: warning Test reports `client_start_failed`
The Mihomo binary used by the test must live under an allowed prefix (`/usr/local/lib/3m-ui/`, `/usr/local/bin/`, `/usr/bin/`, `/opt/`). A core in a temporary directory triggers this error; move it into one of those paths to recover.
:::

## Storage and custom fragments

Definitions live in `panel_settings[server-routing].proxies`, with `disabledOutboundNames` as panel-only metadata alongside; no new table or schema migration. The generator writes the enabled list, including an empty list when the last outbound is removed.

Hand-written proxies in a custom fragment block generation: when an enabled fragment has a non-empty `proxies:` section, generation fails and names the fragment:

```
custom config "hand-written" defines proxies — move these entries to 出站管理 and remove the fragment's proxies before applying
```

Move these nodes to Outbounds and remove the fragment's `proxies:` section; panel-owned server-routing definitions are unaffected.

## API

All endpoints require panel authentication under `/api/v1`:

| Method | Endpoint | Behaviour |
| --- | --- | --- |
| GET | `/config/server-outbounds` | Lists `{proxy, enabled, managed}` entries, including a configured WARP account. |
| POST | `/config/server-outbounds` | Creates a `{proxy, enabled}` entry. |
| PUT | `/config/server-outbounds?name=existing` | Edits or renames an entry. |
| DELETE | `/config/server-outbounds?name=existing` | Deletes an unreferenced entry. |
| POST | `/config/server-outbounds/enabled` | Sets `{names: [...], enabled: boolean}` in one operation. |
| POST | `/config/server-outbounds/connection-check?name=existing` | Tests the saved settings and dialer dependencies, returning state, timing and diagnostic steps. |
| PATCH | `/config/server-routing` | Updates routing fields while preserving outbound definitions and disabled state. |

Query parameter names must be URL encoded. An invalid definition returns 400, a missing entry 404 and a reference conflict 409. Routing PATCH accepts `rules`, `proxyGroups`, `warpDomains`, `warpGlobal` and `ruleProviders`; omitted fields stay unchanged, and full-replacement PUT remains available.

> When calling from a script, send `proxy` fields flat, directly on the `proxy` object with no `options` wrapper. A nested payload is accepted without error, but fields such as `dialer-proxy` then land in an `options:` sub-block Mihomo ignores, and a two-hop chain degrades to one hop silently. The frontend and OpenAPI schema both send flat fields.

## VPNGate residential egress

The Outbounds page's VPNGate card searches [VPNGate](https://www.vpngate.net/) public servers by country, ISP or keyword and imports them as server outbounds.

- The list comes from the official CSV endpoint, sorted by Score and cached for 10 minutes; the list endpoint returns summaries only, never private keys or OpenVPN Base64 profiles.
- The CSV has no ISP column. With an ISP filter, the panel resolves IP ownership through `ip-api.com` in batches and caches it for 24 hours; lookup failures show `isp_lookup_error` and ISP values are never guessed.
- On import, each selected IP's OpenVPN profile is decoded, parsed and validated like a manually added outbound, then saved as `vpngate-<country-code>-<IP>` with a numeric suffix on duplicates; imported outbounds are enabled by default.
- Import only stores definitions; Apply is required before they take effect, and Test connection verifies reachability. VPNGate nodes are run by volunteers, so availability and bandwidth vary and individual failures are normal.

Related endpoints: `GET /api/v1/vpngate/servers` (`country`, `isp`, `keyword`, `limit`, `refresh`) and `POST /api/v1/vpngate/import` (`ips`, or `country`/`isp`/`keyword` with `count`).
