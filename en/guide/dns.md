---
title: DNS settings
description: 3m-ui · DNS control for the panel's Mihomo core
---

# DNS settings

**DNS settings** control name resolution in the panel's Mihomo core only, and changes here do not affect client subscriptions. The controls are found under **Config Engine → General Kernel Settings → DNS settings**.

## Saving and applying

1. Save the values with **Save general settings**, which the panel persists.
2. **Generate & apply** then reloads the core.

Saving alone does not change the running core, and the page reminds the operator to generate, validate and apply afterwards.

## DNS is off by default

On a fresh install DNS is disabled: the Enable DNS switch remains at its default, and the generated configuration contains `dns: {enable: false}`.

::: warning Read this before upgrading
- Before this feature was introduced, the DNS section came from the default template, which enabled DNS with `fake-ip` and built-in resolvers.
- DNS now follows these settings, and the default is off.
- A DNS configuration that was already saved in the panel continues to be used and is not switched off implicitly.
:::

DNS has to be enabled explicitly when `fake-ip`, `nameserver-policy`, `fallback` or `respect-rules` are relied on, for example for domain-based routing or per-domain resolvers. WARP domain routing and global routing are unaffected; see [How it interacts with other configuration](#how-it-interacts-with-other-configuration).

The form is first shown with DNS off, in `fake-ip` mode, listening on `0.0.0.0:1053`, with `quic://unfiltered.adguard-dns.com`, `https://cloudflare-dns.com/dns-query`, `tls://8.8.8.8` and `9.9.9.10` as the primary nameservers. Any field left empty falls back to the core default.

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
| Default nameserver | `default-nameserver` | IP addresses are used, which resolve the hostnames of DNS servers; encrypted DNS is supported. |
| Nameserver | `nameserver` | UDP, TCP, DoT, DoH, DoQ, `system` and `DHCP`; `#proxy` and `&params` remain part of the address. |
| Fallback | `fallback` | Used together with fallback filtering. |
| Proxy server nameserver | `proxy-server-nameserver` | Resolves the hostnames of proxy nodes; required when `respect-rules` is enabled. |
| Direct nameserver | `direct-nameserver` | The resolvers used for direct egress. |
| Direct nameserver follows policy | `direct-nameserver-follow-policy` | enabled / disabled / core default |

### Domain resolver policies

| Field | YAML key | Notes |
|-------|----------|-------|
| Nameserver policy | `nameserver-policy` | A domain, `geosite:` or `rule-set:` entry mapped to one resolver or a list of them. |
| Proxy server nameserver policy | `proxy-server-nameserver-policy` | Requires `proxy-server-nameserver`. |

### Fake-IP

| Field | YAML key | Values |
|-------|----------|--------|
| Fake-IP range | `fake-ip-range` | CIDR, e.g. `198.18.0.1/16` |
| Fake-IP range (IPv6) | `fake-ip-range6` | CIDR, e.g. `fdfe:dcba:9876::1/64` |
| Fake-IP filter mode | `fake-ip-filter-mode` | `blacklist` / `whitelist` / `rule` |
| Fake-IP filter | `fake-ip-filter` | One entry per line; in `rule` mode the entries are rules such as `DOMAIN,example.com,real-ip` or `MATCH,fake-ip`. |
| Disable Fake-IP mapping | `fake-ip-disable-mapping` | enabled / disabled / core default. Applies to `fake-ip` mode only: when enabled the core keeps no IP-to-domain mapping cache, which lowers memory use and disables reverse lookups that depend on it. |
| Fake-IP TTL (seconds) | `fake-ip-ttl` | Empty = core default |

### Fallback filtering

| Field | YAML key | Values |
|-------|----------|--------|
| GeoIP filtering | `fallback-filter.geoip` | enabled / disabled / core default |
| GeoIP code accepted | `fallback-filter.geoip-code` | e.g. `CN` |
| Filtered IP ranges | `fallback-filter.ipcidr` | One CIDR per line |
| Domains using fallback | `fallback-filter.domain` | One per line |
| Fallback geosite set | `fallback-filter.geosite` | Deprecated by Mihomo; `nameserver-policy` is preferred. |
| Lazy fallback query | `fallback-lazy-query` | enabled / disabled / core default |

## Validation

Values are validated on save, and an HTTP 400 response names the offending field:

- `enhanced-mode` must be `fake-ip` or `redir-host`, `cache-algorithm` must be `lru` or `arc`, and `fake-ip-filter-mode` must be `blacklist`, `whitelist` or `rule`.
- `listen` must be written as `host:port`, with a port between 1 and 65535.
- `fake-ip-range` and `fake-ip-range6` must be valid CIDR blocks of the matching IP version.
- Every policy entry requires a domain and a resolver, given as a string or a non-empty list.
- `respect-rules` requires `proxy-server-nameserver`.
- Every `fallback-filter.ipcidr` entry must be a valid CIDR block.

## How it interacts with other configuration

- DNS saved in the panel overrides a `dns:` section in a custom fragment, regardless of fragment order, and hand-written DNS in a fragment is dropped without warning. Such a section has to be moved here if it should apply to the server core.
- WARP enables DNS: with WARP domain routing or global routing in use, the generated configuration enables DNS even when the switch is off.
- Server DNS settings are never exported to subscriptions; the resolution used by a subscription is configured on the client side.

## Related

- Where server traffic goes: [Outbounds](./outbounds.md).
- Server rules and WARP: [Routing](./routing.md) and [WARP](./warp.md).
