---
title: Routing
description: 3m-ui · Client subscription and server egress
---

# Routing

The Routing page has two scopes:

| Tab | Stored as | Affects |
|-----|-----------|---------|
| **Client subscription** | `visual-config` | The user's Mihomo/Clash subscription YAML only, in `proxy-groups` and `rules` |
| **Server egress** | `server-routing` | The panel's Mihomo process, once traffic has reached a listener |

## Batch import (both scopes)

Both tabs share the Batch import button at the top right of the rule editor.

1. Paste one rule per line; lines starting with `#` are comments, blank lines are skipped.
2. Parse & preview checks each line against the [official mihomo rule documentation](https://wiki.metacubex.one/config/rules); an unknown rule type is reported, not guessed:
   - accepted rules are shown normalised, e.g. `GEOIP,CN` becomes `GEOIP,cn`, a bare IP gains `/32`, and `NETWORK,udp` becomes `NETWORK,UDP`;
   - a rejected line is reported with its line number and reason, and the rest of the batch is still parsed;
   - duplicates within the batch are discarded.
3. Confirmed rules are inserted before the trailing MATCH rule; anything after MATCH never matches. Existing rules are skipped and reported.

A single import is limited to 5000 rules. Every target (`PROXY`, a group name, etc.) must exist; a misspelled target is rejected by the core at Generate & apply.

Rule types and parameters follow the official documentation: 37 types, including the `AND`, `OR`, `NOT` and `SUB-RULE` logic rules. `no-resolve` and `src` apply only to rules that test the target IP, such as `IP-CIDR`, `IP-SUFFIX`, `GEOIP`, `IP-ASN` and `RULE-SET`. Previews are served by `POST /api/v1/config/rules/parse`, which writes nothing.

::: warning RULE-SET caveat
`RULE-SET,<name>,<TARGET>` refers to a rule provider in the same configuration. In the server-egress scope, first declare a provider of the same name under Rule providers (rule-set) below; it takes effect on Save → Generate & apply. The client-subscription generator emits only `rules`, never `rule-providers`, so in the client scope the client's own configuration must define the provider; otherwise the core reports `rule set [<name>] not found`. This is mihomo behaviour, unrelated to import validation.
:::

## Client subscription

- Community templates (YiXuanZX, echs-top and AIsouler) replace rules and groups rather than appending.
- The subscription in the client has to be updated after saving.
- These rules are never merged into the served `config.yaml`.

GEOSITE and GEOIP templates require MetaCubeX geodata, updated under Settings → Proxy & Geo.

## Server egress

No community templates here. WARP domains, available once WARP is registered in Settings, are combined with custom rules; the default remains `MATCH,DIRECT`.

The outbounds these rules point at are managed under [Outbounds](./outbounds.md); this page only selects them as targets. Core DNS behaviour is described in [DNS settings](./dns.md).

## Server egress detail

This scope controls how traffic leaves the VPS after a user has connected to a node.

- The default is `MATCH,DIRECT`, sending all egress directly from the host, as in earlier versions.
- Mihomo rules can be added, with optional `proxies` and `proxy-groups`, such as a WARP outbound created in Settings.
- Save → Generate & apply reloads the core.
- API: `GET/PUT /api/v1/config/server-routing`, with a body such as `{ "proxies": [], "proxyGroups": [], "rules": ["MATCH,DIRECT"], "warpDomains": [], "ruleProviders": [] }`.
- Without a `MATCH,...` line, the panel appends `MATCH,DIRECT`.

GEOIP and GEOSITE on the server side also require local Geo data.

## Config engine

Generate & apply rebuilds the listeners and writes the server egress into the served configuration; client rules remain confined to subscriptions.

Cloudflare WARP is registered under Settings; see [WARP](./warp.md).

## Rule providers (rule-set)

The server-egress scope can declare Mihomo `rule-providers` ([documentation](https://wiki.metacubex.one/config/rule-providers/)).

1. Open Routing → Server egress → Rule providers → Add rule provider.
2. Save → Generate & apply writes the `rule-providers:` section, default path `./rule-providers/{name}.{format}` under the Mihomo `-d` directory.
3. Reference the provider as `RULE-SET,<name>,<TARGET>`.
4. Hot update: `PUT /providers/rules/{name}` on the core.

The API takes `ruleProviders` in the `server-routing` body and provides `PUT /api/v1/config/rule-providers/{name}/update` and `GET /api/v1/config/rule-providers/status`.
