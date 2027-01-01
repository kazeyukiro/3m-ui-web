---
title: DNS settings
description: 3m-ui · DNS control for the panel's Mihomo core
---

# DNS settings

DNS settings control name resolution in the panel's Mihomo core only; changes do not affect client subscriptions. Controls: Config Engine → General Kernel Settings → DNS settings.

## Saving and applying

1. Save the values with Save general settings, which writes them to the panel database.
2. Generate & apply then reloads the core.

Saving alone does not change the running core; the page prompts for generate, validate and apply.

## DNS is off by default

On a fresh install DNS is disabled: the Enable DNS switch keeps its default, and the generated configuration contains `dns: {enable: false}`.

::: warning Read this before upgrading
- Before this feature, the DNS section came from the default template: DNS enabled, with `fake-ip` and built-in resolvers.
- DNS now follows these settings, and the default is off.
- A DNS configuration saved earlier in the panel is still used and is not switched off implicitly.
:::

Enable DNS by hand when `fake-ip`, `nameserver-policy`, `fallback` or `respect-rules` are needed, for example for domain-based routing or per-domain resolvers. WARP domain routing and global routing are unaffected; see [How it interacts with other configuration](#how-it-interacts-with-other-configuration).

The form first opens with DNS off, `fake-ip` mode, listening on `0.0.0.0:1053`, primary nameservers `quic://unfiltered.adguard-dns.com`, `https://cloudflare-dns.com/dns-query`, `tls://8.8.8.8` and `9.9.9.10`. Empty fields fall back to the core default.

## Fields

### Basic

| Field | YAML key | Values |
|-------|----------|--------|
| Enable DNS | `enable` | on / off |
| Listen address | `listen` | `host:port`, e.g. `0.0.0.0:1053`; empty = core default |
| Enhanced mode | `enhanced-mode` | `redir-host` / `fake-ip` |
| Resolve IPv6 (AAAA) | `ipv6` | enabled / disabled / core default |
| Cache algorithm | `cache-algorithm` | `lru` / `arc` |
| Prefer HTTP/3 for DoH | `prefer-h3` | enabled / disabled / core default |
| Use hosts from config | `use-hosts` | enabled / disabled / core default |
| Use system hosts | `use-system-hosts` | enabled / disabled / core default |
| Respect rules | `respect-rules` | enabled / disabled / core default |

### Resolvers (one per line)

| Field | YAML key | Notes |
|-------|----------|-------|
| Default nameserver | `default-nameserver` | IP addresses, used to resolve the hostnames of DNS servers; encrypted DNS supported. |
| Nameserver | `nameserver` | UDP, TCP, DoT, DoH, DoQ, `system`, `DHCP`; `#proxy` and `&params` stay part of the address. |
| Fallback | `fallback` | Used with fallback filtering. |
| Proxy server nameserver | `proxy-server-nameserver` | Resolves proxy-node hostnames; required with `respect-rules`. |
| Direct nameserver | `direct-nameserver` | Resolvers used for direct egress. |
| Direct nameserver follows policy | `direct-nameserver-follow-policy` | enabled / disabled / core default |

### Domain resolver policies

| Field | YAML key | Notes |
|-------|----------|-------|
| Nameserver policy | `nameserver-policy` | A domain, `geosite:` or `rule-set:` entry mapped to one resolver or several. |
| Proxy server nameserver policy | `proxy-server-nameserver-policy` | Requires `proxy-server-nameserver`. |

### Fake-IP

| Field | YAML key | Values |
|-------|----------|--------|
| Fake-IP range | `fake-ip-range` | CIDR, e.g. `198.18.0.1/16` |
| Fake-IP range (IPv6) | `fake-ip-range6` | CIDR, e.g. `fdfe:dcba:9876::1/64` |
| Fake-IP filter mode | `fake-ip-filter-mode` | `blacklist` / `whitelist` / `rule` |
| Fake-IP filter | `fake-ip-filter` | One entry per line; in `rule` mode, rules such as `DOMAIN,example.com,real-ip` or `MATCH,fake-ip`. |
| Disable Fake-IP mapping | `fake-ip-disable-mapping` | enabled / disabled / core default. `fake-ip` mode only: when enabled the core keeps no IP-to-domain cache, lowering memory use and disabling dependent reverse lookups. |
| Fake-IP TTL (seconds) | `fake-ip-ttl` | Empty = core default |

### Fallback filtering

| Field | YAML key | Values |
|-------|----------|--------|
| GeoIP filtering | `fallback-filter.geoip` | enabled / disabled / core default |
| GeoIP code accepted | `fallback-filter.geoip-code` | e.g. `CN` |
| Filtered IP ranges | `fallback-filter.ipcidr` | One CIDR per line |
| Domains using fallback | `fallback-filter.domain` | One per line |
| Fallback geosite set | `fallback-filter.geosite` | Deprecated by Mihomo; use `nameserver-policy`. |
| Lazy fallback query | `fallback-lazy-query` | enabled / disabled / core default |

## Validation

Validation runs on save; an invalid request returns HTTP 400 naming the field:

- `enhanced-mode` must be `fake-ip` or `redir-host`, `cache-algorithm` must be `lru` or `arc`, and `fake-ip-filter-mode` must be `blacklist`, `whitelist` or `rule`.
- `listen` must be `host:port`, with a port between 1 and 65535.
- `fake-ip-range` and `fake-ip-range6` must be valid CIDR blocks of the matching IP version.
- Every policy entry requires a domain and a resolver, as a string or a non-empty list.
- `respect-rules` requires `proxy-server-nameserver`.
- Every `fallback-filter.ipcidr` entry must be a valid CIDR block.

## How it interacts with other configuration

- Panel DNS overrides a `dns:` section in a custom fragment regardless of fragment order; hand-written DNS in a fragment is dropped silently. Move it here to apply to the server core.
- WARP enables DNS: with WARP domain routing or global routing in use, the generated configuration enables DNS even with the switch off.
- Server DNS settings are never exported to subscriptions; subscription resolution is configured on the client side.

## Related

- Where server traffic goes: [Outbounds](./outbounds.md).
- Server rules and WARP: [Routing](./routing.md) and [WARP](./warp.md).
