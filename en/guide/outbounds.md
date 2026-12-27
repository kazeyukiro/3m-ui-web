---
title: Outbounds
description: 3m-ui · Outbound proxies for the panel's Mihomo process
---

# Outbounds

**Listeners** determine how users reach Mihomo, while **Outbounds** define the `proxies:` section of the serving Mihomo process, and therefore how traffic leaves the host.

The three scopes are independent and never overwrite each other:

| Scope | Where | Affects |
|-------|-------|---------|
| Inbounds | Inbounds page | How users connect |
| **Server outbounds** | **Outbounds + Routing → Server egress** | **How the panel's Mihomo process reaches the internet** |
| Client subscription | Routing → Client subscription | Only the user's subscription YAML |

Outbound definitions exist only on the server side; nodes for client subscriptions are produced by the subscription generator.

## Supported protocols

The supported protocols are those of inbound management plus WireGuard and OpenVPN: Shadowsocks, Snell, VMess, VLESS, Trojan, Hysteria2, TUIC v4/v5, ShadowQUIC, AnyTLS, Mieru, Sudoku, TrustTunnel, HTTP, SOCKS, WireGuard and OpenVPN.

The UI writes the names used by Mihomo: Shadowsocks becomes `ss`, SOCKS becomes `socks5`, and both TUIC versions become `tuic` with their own credentials. WireGuard accepts either a single root peer or a structured peer list.

## The form

**Basic connection** fields come first. The optional parameters for protocol, transport, TLS, dial, multiplexing and WireGuard are grouped below, using the Mihomo field names; the catalogue follows the option structs of the bundled Mihomo v1.19.36.

Optional booleans have three states: enabled, disabled or the Mihomo default. Clearing an optional field restores the core default rather than writing `false`.

## OpenVPN

The OpenVPN outbound maps to the core's `openvpn` outbound. Beyond the common server address and port, a definition must satisfy the following rules:

- `ca` is required and must be an inline PEM certificate block.
- Authentication is either a client certificate pair (`cert` and `key`, both PEM and both required) or `username`, normally with `password`.
- `tls-auth`, `tls-crypt` and `tls-crypt-v2` are mutually exclusive. The static key for `tls-auth` or `tls-crypt` must be 256 bytes of hexadecimal data after the BEGIN/END lines and comments are removed.
- Closed value sets follow the core: `proto` is udp or tcp (including the aliases the core accepts), `dev` is limited to tun, and `cipher`, `data-ciphers`, `data-ciphers-fallback`, `auth`, `comp-lzo` and `key-direction` accept only the listed values.
- `ping`, `ping-restart`, `tran-window`, `handshake-timeout` and `mtu` must be non-negative integers. `ip-stack.mode` accepts auto, gvisor or mips, and the congestion controller accepts cubic, reno, bbr or bbr3.

These checks run when the outbound is saved, so a definition that would prevent the core from starting is rejected instead of written to the database. Certificates, keys, the CA and the three TLS static keys are entered in multi-line text areas; closed sets use selects. `OpenVPNOption` has no smux field, so the form does not offer one.

## Save and apply

1. The outbound is saved on the Outbounds page and persisted in the panel database.
2. An enabled outbound is selected as the target under **Routing → Server egress**, and the routing is saved.
3. **Apply** then generates, validates and reloads Mihomo.

Saving alone does not change the running core. Only enabled outbounds are written to the generated YAML, and disabled ones remain editable in the database.

## Rename and reference protection

Renaming is atomic: server rule targets, group members, rule-provider download proxies and the `dialer-proxy` references of other outbounds are updated together, while matching domains, regular expressions and client subscription configuration are left unchanged.

Deletion and disabling are blocked while references remain. The request then fails with 409, and the error lists where the references are, for example `dialer-proxy of chain2`; they have to be removed first.

## WARP

A WARP account registered under **Settings → Proxy & Geo** appears automatically as a single `WARP` outbound, enabled and read-only. Registration remains in Settings; the outbound list never exposes the private key or the Cloudflare token, and links back to Settings for account management.

The account cannot be deleted while rules, groups, providers, dialer references, WARP domains or global WARP still use it. The configuration is applied again after the account has been deleted.

## Connection test

Every outbound has a **Test connection** button on desktop and mobile, which opens diagnostics with the result, request duration, endpoint, target and each test stage.

- It reuses the isolated Mihomo client and the fixed HTTP 204 targets of the inbound test.
- The saved settings are tested, including required dialer proxies and groups, as well as WARP managed in Settings.
- Applying the configuration is not required, and the serving core is never reloaded.
- Credentials and WARP keys remain on the server and are never returned in the result.
- Results describe the route from this server to the test targets, not to every destination.
- Refreshing the page or changing the outbound clears the displayed result.
- Disabled outbounds cannot be tested.

::: tip Wrong credentials do not silently bypass
With an incorrect password the result is `unavailable`, and the node rejects the authentication; traffic does not fall through to a direct connection. A `dialer-proxy` chain behaves the same way, since a two-hop chain logs `CONNECT <second hop>` at the first hop, which shows that the first hop is actually used.
:::

::: warning Test reports `client_start_failed`
The Mihomo binary used by the test must live under one of the allowed prefixes (`/usr/local/lib/3m-ui/`, `/usr/local/bin/`, `/usr/bin/`, `/opt/`). A core installed in a temporary directory produces this error, and the test works again once it has been moved into one of those paths.
:::

## Storage and custom fragments

Definitions are stored in `panel_settings[server-routing].proxies`, with `disabledOutboundNames` as panel-only metadata alongside them, and no table or schema migration is added. The generator writes the enabled list, including an empty list when the last outbound has been removed.

Hand-written proxies in a custom fragment prevent generation: when an enabled fragment contains a non-empty `proxies:` section, generation fails and names the fragment:

```
custom config "hand-written" defines proxies — move these entries to 出站管理 and remove the fragment's proxies before applying
```

Those nodes have to be moved into Outbounds, and the `proxies:` section removed from the fragment. Existing server-routing definitions owned by the panel are unaffected.

## API

All endpoints require panel authentication and use `/api/v1`:

| Method | Endpoint | Behaviour |
| --- | --- | --- |
| GET | `/config/server-outbounds` | Lists `{proxy, enabled, managed}` entries, including a configured WARP account. |
| POST | `/config/server-outbounds` | Creates a `{proxy, enabled}` entry. |
| PUT | `/config/server-outbounds?name=existing` | Edits or renames an entry. |
| DELETE | `/config/server-outbounds?name=existing` | Deletes an unreferenced entry. |
| POST | `/config/server-outbounds/enabled` | Sets `{names: [...], enabled: boolean}` in one operation. |
| POST | `/config/server-outbounds/connection-check?name=existing` | Tests the saved settings and dialer dependencies, returning state, timing and diagnostic steps. |
| PATCH | `/config/server-routing` | Updates routing fields while preserving outbound definitions and disabled state. |

Names in query parameters must be URL encoded. An invalid definition returns 400, a missing entry 404 and a dependency conflict 409. The routing PATCH accepts `rules`, `proxyGroups`, `warpDomains`, `warpGlobal` and `ruleProviders`, and omitted fields remain unchanged; the full-replacement PUT is still available.

> When a script calls the API, `proxy` fields should be sent flat, directly on the `proxy` object, without an `options` wrapper. A nested payload is accepted without error, but fields such as `dialer-proxy` then land in an `options:` sub-block that Mihomo ignores, and a two-hop chain degrades to one hop without warning. The frontend and the OpenAPI schema both send flat fields.

## Server outbound subscription sources

The **Proxy providers** section below Outbounds imports an external HTTP(S) subscription as a Mihomo `proxy-providers` entry for server-side groups to reference.

- Each source has a name, URL, update interval, download proxy and optional `filter` / `exclude-filter` regular expressions. Names must not collide with existing outbounds, groups or reserved names.
- Once saved and applied, the generated provider uses `type: http`, a fixed cache path of `./proxy-providers/<name>.yaml`, `proxy: DIRECT`, a 10 MiB size limit and health checks. A node named `DIRECT` is excluded by default so a direct entry in the subscription cannot be mistaken for a proxy.
- **Fetch now** calls `PUT /providers/proxies/{name}` on the core to refresh the provider without waiting for the interval.
- A select group referencing providers lists them under `use` and sets `empty-fallback: REJECT`. When a provider returns no nodes, the core rejects the connection instead of falling back to `COMPATIBLE` (direct), which would leak traffic.
- Runtime members are read from `GET /config/server-outbound-groups/:name/runtime`. A node in a select group can be switched from the panel dropdown via `PUT /config/server-outbound-groups/:name/select`. Selection changes the running core only and does not rewrite saved group configuration.

Related endpoints: `GET /config/proxy-providers/status`, `PUT /config/proxy-providers/:name/update`, `GET /config/server-outbound-groups/:name/runtime` and `PUT /config/server-outbound-groups/:name/select`. `PATCH /config/server-routing` accepts `proxyProviders` to update sources without touching existing outbounds.

## VPNGate residential egress

The VPNGate card on the Outbounds page searches [VPNGate](https://www.vpngate.net/) public servers by country, ISP or keyword and imports them as server outbounds.

- The implementation stays lightweight: VPNGate certificate profiles are carried by Mihomo's native `openvpn` outbound. No SoftEther or OpenVPN daemon is installed, no TUN/TAP interface is created, and the system routing table is not modified.
- The server list comes from the official CSV endpoint, sorted by Score and cached for 10 minutes. The list endpoint returns summaries only, never private keys or OpenVPN Base64 profiles.
- The CSV has no ISP column. When an ISP filter is used, the panel resolves IP ownership through `ip-api.com` in batches and caches the result for 24 hours. A lookup failure is reported as `isp_lookup_error` in the UI; ISP values are never guessed.
- On import, each selected IP's OpenVPN profile is decoded and parsed, checked with the same validation as a manually added outbound, and saved under `vpngate-<country-code>-<IP>` with a numeric suffix when a name already exists. Imported outbounds are enabled by default.
- Import only stores definitions. **Apply** is required before they take effect on the server, and the **Test connection** button above can verify reachability. VPNGate nodes are run by volunteers, so availability and bandwidth vary and individual failures are normal.

Related endpoints: `GET /api/v1/vpngate/servers` (`country`, `isp`, `keyword`, `limit`, `refresh`) and `POST /api/v1/vpngate/import` (`ips`, or `country` / `isp` / `keyword` with `count`).
