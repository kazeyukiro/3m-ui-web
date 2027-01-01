---
title: Site splitting and blocking
description: 3m-ui · Split and block sites with routing rules
---

# Site splitting and blocking

The panel uses custom Mihomo rules to route traffic by destination and block sites. Rules are edited on the Routing page in one of two scopes, stored separately:

| Tab | Takes effect on | Where it goes |
|-----|-----------------|---------------|
| Client subscription | The devices using the subscription | Into the `proxy-groups` and `rules` of the Mihomo/Clash subscription |
| Server egress | The panel's own Mihomo process | Decides which outbound carries traffic after it enters a node |

The scope depends on whose traffic is to be blocked: rules for the operator's own devices go in Client subscription, and rules for traffic through the panel in Server egress.

## Blocking a site

Mihomo drops a matching connection when its target is `REJECT`. A single domain is blocked with exact or suffix matching:

```text
DOMAIN,ads.example.com,REJECT
DOMAIN-SUFFIX,tracker.example.com,REJECT
```

A whole category is blocked with a GEOSITE category, such as the built-in advertisement list:

```text
GEOSITE,category-ads-all,REJECT
```

Rules are evaluated from top to bottom and stop at the first match. The fallback `MATCH` rule must follow every blocking rule; an earlier placement prevents those rules from matching.

The Client subscription scope provides a Sample ad domains → REJECT template as a starting point. Batch import, at the top right of the rule editor, accepts several lines at once and reports line numbers and reasons for rejected lines. Rule types and parameters follow the [official mihomo documentation](https://wiki.metacubex.one/config/rules).

## Splitting traffic between outbounds

Splitting points a domain at a policy group instead of `REJECT`:

```text
DOMAIN-SUFFIX,example.com,My Node
GEOSITE,netflix,Streaming Group
MATCH,DIRECT
```

Policy groups are maintained in the section above the rule editor, and nodes are added under Outbounds. Server-side outbound nodes are maintained in the same place and only selected as rule targets on the Routing page. Every rule target must exist; a misspelled target is rejected when the configuration is generated.

## How rules reach clients

Rules saved in the Client subscription scope enter that user's subscription. Clients receive them at the next subscription refresh, with no change on the device. Policy-group members are replaced with the nodes of that subscription, and server-only fields are removed.

Rules in the Server egress scope affect only the panel's Mihomo process and never reach a client subscription. The two scopes are stored independently and never copied into each other.

Update Geo data under System settings → Proxy & Geo before using GEOSITE or GEOIP rules.

## See also

- [Routing](./routing.md): fields of both scopes, batch-import details, and rule providers
- [Outbounds](./outbounds.md): where the nodes used as rule targets come from
- [DNS settings](./dns.md): resolution behaviour of the panel's Mihomo core
