---
title: Routing
description: 3m-ui · Client subscription and server egress
---

# Routing

The **Routing** page has two scopes:

| Tab | Stored as | Affects |
|-----|-----------|---------|
| **Client subscription** | `visual-config` | The Mihomo/Clash subscription YAML only, in `proxy-groups` and `rules` |
| **Server egress** | `server-routing` | The panel's Mihomo process, once traffic has reached a listener |

## Batch import (both scopes)

Both tabs share one **Batch import** button in the top-right corner of the rule editor.

1. Paste one Mihomo rule per line. Lines starting with `#` are comments, and blank lines are skipped.
2. **Parse & preview** checks every line against the [official mihomo rule documentation](https://wiki.metacubex.one/config/rules) and reports an unknown rule type rather than guessing:
   - accepted rules are shown normalised, for example `GEOIP,CN` becomes `GEOIP,cn`, a bare IP gains `/32`, and `NETWORK,udp` becomes `NETWORK,UDP`;
   - a rejected line is reported with its line number and reason, and the rest of the batch is still parsed;
   - duplicates within the batch are discarded.
3. Confirmed rules are inserted immediately before the trailing MATCH rule, since anything after MATCH never matches. Rules that already exist are skipped and reported.

A single import is limited to **5000** rules. Every rule target, such as `PROXY` or a group name, must exist; a misspelled target is rejected by the core at **Generate & apply**.

Rule types and parameters follow the official documentation: 37 rule types, including the `AND`, `OR`, `NOT` and `SUB-RULE` logic rules. The `no-resolve` and `src` parameters are accepted only on rules that test the target IP, such as `IP-CIDR`, `IP-SUFFIX`, `GEOIP`, `IP-ASN` and `RULE-SET`. Previews are served by `POST /api/v1/config/rules/parse`, which never persists anything.

::: warning RULE-SET caveat
`RULE-SET,<name>,<TARGET>` refers to a rule provider **within the same configuration**. In the server-egress scope a provider of the same name is declared under **Rule providers (rule-set)** below, and it takes effect on **Save → Generate & apply**. The client-subscription generator emits only the `rules` section and never `rule-providers`, so a RULE-SET rule in the client scope requires the configuration of the client to define the provider already; otherwise the core reports `rule set [<name>] not found`, which is mihomo behaviour rather than a problem with import validation.
:::

## Client subscription

- Community templates (YiXuanZX, echs-top and AIsouler) supply groups and rules for the client YAML. Switching a template replaces the existing rules and groups rather than appending to them.
- The subscription in the client has to be updated after saving.
- These rules are never merged into the served `config.yaml`.

GEOSITE and GEOIP templates require MetaCubeX geodata, which is updated under **Settings → Proxy & Geo**.

## Server egress

This tab offers no community templates. **WARP domains**, available once WARP has been registered in Settings, are combined with custom rules, and the default remains `MATCH,DIRECT`.

The outbounds that these rules point at are managed on the [Outbounds](./outbounds.md) page, and this tab only selects one as the target. The DNS behaviour of the core is described in [DNS settings](./dns.md).

## Server egress detail

This scope controls how traffic **leaves the VPS** after a user has connected to a node.

- The default is `MATCH,DIRECT`, which sends all egress directly from the host, as in earlier versions.
- Mihomo rules can be added, together with optional `proxies` and `proxy-groups`, such as a WARP outbound created in Settings.
- **Save → Generate & apply** reloads the core.
- The API is `GET/PUT /api/v1/config/server-routing`, with a body such as `{ "proxies": [], "proxyGroups": [], "rules": ["MATCH,DIRECT"], "warpDomains": [], "ruleProviders": [] }`.
- When no `MATCH,...` line is present, the panel appends `MATCH,DIRECT`.

GEOIP and GEOSITE rules on the server side also require local Geo data.

## Config engine

**Generate & apply** rebuilds the listeners and writes the server egress into the served configuration. Community rules for clients remain confined to subscriptions.

Cloudflare WARP is registered under **Settings**; see [WARP](./warp.md).

## Rule providers (rule-set)

The server-egress scope can declare Mihomo `rule-providers` ([documentation](https://wiki.metacubex.one/config/rule-providers/)).

1. Open **Routing → Server egress → Rule providers → Add rule provider**.
2. **Save → Generate & apply** writes the `rule-providers:` section, with the default path `./rule-providers/{name}.{format}` under the Mihomo `-d` directory.
3. Reference the provider with a rule such as `RULE-SET,<name>,<TARGET>`.
4. A hot update is performed with the Mihomo endpoint `PUT /providers/rules/{name}`.

The API takes `ruleProviders` in the `server-routing` body and provides `PUT /api/v1/config/rule-providers/{name}/update` and `GET /api/v1/config/rule-providers/status`.
