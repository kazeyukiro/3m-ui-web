---
title: Batch apply node certificates
---

# Batch apply node certificates

**Nodes → batch certificate** applies one PEM certificate and private key to several TLS-enabled listeners or TLS-native protocols such as TUIC, Hysteria2 and AnyTLS.

## Behaviour

- Only the selected listeners are updated; the rest stay unchanged.
- The panel writes `certificate` and `private-key` into each listener's configuration; Mihomo reloads once it has been generated, validated and applied.
- During application the panel completes the chain: fullchain in the same directory, then a `ca` or `chain` file there, then the issuer through AIA. See "Certificate chain completion" in [Panel SSL / ACME](./ssl-cert).
- Share links and subscriptions take their SNI from this material. A formal certificate with a complete chain no longer needs `skip-cert-verify`, still set for self-signed certificates, an IP endpoint without a certificate, Reality and an explicit override.
- A protocol without `certificate` and `private-key` fields — ShadowQUIC, Shadowsocks, Snell, mieru, sudoku — is skipped and listed under `skipped`, not counted as a failure. ShadowQUIC encrypts with QUIC and disguises its handshake through `jls-upstream.addr`; Shadowsocks and Snell get TLS from the shadow-tls, res-tls or jls-config wrapper. None of them loads a certificate.
- A pure REALITY listener accepts these fields but discards them at generation, since REALITY uses the target site's certificate rather than a local one.

## API

`POST /api/v1/nodes/batch/certificate` (admin JWT)

```json
{
  "ids": [1, 2, 3],
  "certificate": "-----BEGIN CERTIFICATE-----...",
  "private_key": "-----BEGIN PRIVATE KEY-----...",
  "cert_file": "/etc/letsencrypt/live/example.com/fullchain.pem",
  "key_file": "/etc/letsencrypt/live/example.com/privkey.pem",
  "from_panel_ssl": false
}
```

Exactly one of the following is required:

- the PEM strings themselves;
- both file paths, certificate and private key, within allowed directories such as `/etc/letsencrypt/` and `/var/lib/3m-ui/`;
- `from_panel_ssl: true`, reusing the manual certificate paths configured for panel SSL.

Response example:

```json
{
  "updated": [1, 2],
  "skipped": [{ "id": 3, "name": "node-5", "protocol": "shadowquic", "reason": "protocol_does_not_use_certificate" }],
  "failed": [{ "id": 4, "name": "...", "error": "..." }]
}
```

`skipped` means the protocol has no certificate fields and the listener was left untouched; `failed` means the write or validation failed.

## Requirements

- A valid certificate and private key in PEM form, or paths the panel can read.
- The listener protocol must expose `certificate` and `private-key`; a protocol without them is skipped, not reported as an error.

## Relationship to panel SSL

Panel HTTPS is described in [Panel SSL / ACME](./ssl-cert). Batch certificates apply to node inbound certificates; the two configurations are independent, except that `from_panel_ssl: true` reuses the panel's manual certificate paths.

## After apply

1. **Generate / validate / apply** the configuration so the core reloads.
2. Refresh client subscriptions so URIs carry the new SNI and certificate verification result.
