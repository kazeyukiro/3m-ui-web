---
title: Inbounds
description: 3m-ui · Inbounds
---

# Inbounds

Inbound listeners are created from the panel, and the protocol model follows the official Mihomo `listeners` (VLESS, VMess, Trojan, Shadowsocks, Hysteria2, TUIC and others).

## One-click node

One-click node is intended for first-time operators: a node type (VLESS + REALITY, Hysteria 2, AnyTLS or ShadowQUIC) is selected and created in a single step. The panel then creates the inbound, a dedicated proxy user bound to it and the subscription link. The port, password, REALITY keys and TLS certificate are generated automatically, and the result dialog lists the subscriptions per client together with a QR code. ShadowQUIC can be imported only by Mihomo and Clash Meta, so the client list contains only the entries that work.

The API is `POST /api/v1/nodes/one-click`. When the generated link contains a private or loopback address, the dialog asks for a public address to be set under Settings → Network first.

## Quick create

**Quick create** covers the case where only a protocol and a name are required: the panel allocates a free port and supplies credentials and REALITY/TLS defaults. No proxy user is created, which suits setups that already manage subscriptions per user. The full edit form is used when finer control is needed.

## How saves work

Create, update and delete write to the panel database first and return immediately. Applying the Mihomo configuration is debounced in the background, with a delay of about 400 ms, in the same way as user credential synchronisation. A successful UI response therefore does not mean that the core has finished reloading; the result should be confirmed through the runtime status or a connectivity check after a short wait. An activation failure is logged without rolling back the panel record, and the configuration has to be corrected and reloaded.

The API comprises `POST /api/v1/nodes`, `POST /api/v1/nodes/quick` and `POST /api/v1/nodes/one-click`, the first two with aliases under `/listeners`. The OpenAPI document is served at `GET /api/v1/openapi.yaml`.

## Certificates

- For the panel: domain ACME, a short-lived IP certificate, or a manual PEM.
- For nodes: self-signing, upload, or applying one certificate to many nodes, using a PEM body, an allowlisted certificate file path or the panel certificate.

The batch certificate API is `POST /api/v1/nodes/batch/certificate`.

## Traffic multiplier

`traffic_multiplier`, which defaults to 1, multiplies the raw traffic on the node before it counts towards each user's quota. It is set in the node form.

## Same-port TCP/UDP

TCP and UDP listeners may share the same port, and configuration generation accepts that arrangement.

## Protocol and transport limits

Inbound fields map directly onto the Mihomo listener structs, and some combinations that exist in client grammar have no server-side counterpart:

- XHTTP exists only on the VLESS inbound. The VMess and Trojan inbound structs have no xhttp field, so the form does not offer it and a direct submission is rejected with an explanation.
- REALITY applies only to VMess, VLESS and Trojan. The AnyTLS inbound has TLS and wrapper fields such as ShadowTLS, res-tls and JLS, but no reality configuration.
- Loon renders ShadowTLS only for Shadowsocks, through the SIP003 plugin string. VMess, VLESS and every other protocol that carries ShadowTLS are emitted as comments instead, because the client does not implement those fields.
- Surge and Quantumult X have no ShadowTLS parameters, and the sing-box Shadowsocks outbound accepts only obfs-local and v2ray-plugin. Nodes using ShadowTLS are omitted from those subscriptions, and the export result records the reason.

These limits originate in the cores and clients themselves. The panel marks them in the form and rejects fields that cannot take effect when the node is saved, so a profile that imports but cannot connect is not produced.
