---
title: Inbounds
description: 3m-ui · Inbounds
---

# Inbounds

Create inbound listeners from the panel. The protocol model follows Mihomo's official `listeners` (VLESS, VMess, Trojan, Shadowsocks, Hysteria2, TUIC, and more).

## One-click node

For first-time operators: pick a node type (VLESS + REALITY, Hysteria 2, AnyTLS, ShadowQUIC) and click once. The panel creates the inbound, a dedicated proxy user bound to it, and the subscription link. Port, password, REALITY keys and TLS certificates are generated automatically, and the result dialog shows per-client subscriptions and a QR code. ShadowQUIC can only be imported by Mihomo / Clash Meta, so the client list keeps just the workable entries.

API: `POST /api/v1/nodes/one-click`. If the generated link uses a private or loopback address, the dialog asks you to set a public address under Settings → Network first.

## Quick create

Use **Quick create** when you only need **protocol + name** — the panel allocates a free port and fills credentials / REALITY–TLS defaults. It does not create a proxy user, which suits panels that already manage subscriptions per user. Use the full edit form for fine-grained control.

## How saves work

Create / update / delete write the panel database first and return success immediately. Mihomo config application is **debounced in the background** (about 400ms), same idea as user credential sync. A successful UI response does not mean the core has finished reloading — wait a moment, then confirm with runtime status / connectivity checks. Activation failures are logged and do not roll back the panel record; fix the config and reload.

API: `POST /api/v1/nodes`, `POST /api/v1/nodes/quick`, `POST /api/v1/nodes/one-click` (the first two also have aliases under `/listeners`). OpenAPI: `GET /api/v1/openapi.yaml`.

## Certificates

- Panel SSL: domain ACME, IP short-lived certificate, or manual PEM
- Nodes: self-sign, upload, or **apply one certificate to many nodes** (PEM body, allowlisted certificate file paths, or reuse panel SSL)

Batch certificate API: `POST /api/v1/nodes/batch/certificate`.

## Traffic multiplier

Field `traffic_multiplier` (default 1): raw traffic on this node × multiplier counts toward each user's quota. Configure it in the node form.

## Same-port TCP/UDP

TCP and UDP listeners may share the same port; config generation allows coexistence too.

## Protocol and transport limits

Inbound fields map directly onto Mihomo's listener structs. Some combinations exist in client grammar but not on the server:

- XHTTP is implemented only on the VLESS inbound. VMess and Trojan have no xhttp field in their inbound structs, so the form does not offer it and a direct submission is rejected with an explanation.
- REALITY applies only to VMess, VLESS and Trojan. The AnyTLS inbound has TLS and wrapper fields such as ShadowTLS, res-tls and JLS, but no reality-config.
- Loon renders ShadowTLS only for Shadowsocks, through the SIP003 plugin string. VMess, VLESS and any other protocol carrying ShadowTLS are skipped as comments (the client does not implement those fields).
- Surge and Quantumult X have no ShadowTLS parameters, and the sing-box Shadowsocks outbound accepts only obfs-local and v2ray-plugin. Nodes with ShadowTLS are left out of those subscriptions, and the export result states why.

These limits come from the cores and clients themselves. The panel marks them in the form and rejects fields that cannot take effect at save time, so it does not produce a profile that imports but cannot connect.
