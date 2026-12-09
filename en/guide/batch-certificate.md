---
title: Batch apply node certificates
---

# Batch apply node certificates

**Nodes → batch certificate** applies one PEM certificate and private key to several listeners that already use TLS, or to TLS-native protocols such as TUIC, Hysteria2 and AnyTLS.

## Behaviour

- Only the selected listeners are updated, and the others are left unchanged.
- The panel writes `certificate` and `private-key` into the configuration of each listener, and Mihomo reloads after the configuration has been generated, validated and applied.
- During application the panel completes the certificate chain, looking first for a fullchain in the same directory, then for a `ca` or `chain` file there, and finally for the issuer through AIA; see "Certificate chain completion" in [Panel SSL / ACME](./ssl-cert).
- Share links and subscriptions take the SNI from this material. A formal certificate with a complete chain no longer needs `skip-cert-verify`, which is still set for self-signed certificates, for an IP endpoint without a certificate, for Reality and for an explicit override.
- A protocol without `certificate` and `private-key` fields, namely ShadowQUIC, Shadowsocks, Snell, mieru and sudoku, is skipped and listed under `skipped` rather than counted as a failure. ShadowQUIC encrypts with QUIC and disguises its handshake through `jls-upstream.addr`, while Shadowsocks and Snell obtain TLS from the shadow-tls, res-tls or jls-config wrapper; none of them loads a certificate.
- A pure REALITY listener accepts these fields but discards them when the configuration is generated, since REALITY uses the certificate of the target site rather than a local one.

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
- both file paths, for the certificate and the private key, within allowed directories such as `/etc/letsencrypt/` and `/var/lib/3m-ui/`;
- `from_panel_ssl: true`, which reuses the manual certificate paths configured for panel SSL.

Response example:

```json
{
  "updated": [1, 2],
  "skipped": [{ "id": 3, "name": "node-5", "protocol": "shadowquic", "reason": "protocol_does_not_use_certificate" }],
  "failed": [{ "id": 4, "name": "...", "error": "..." }]
}
```

An entry in `skipped` means that the protocol has no certificate fields and the listener was left untouched, while an entry in `failed` means that the write or the validation failed.

## Requirements

- A valid certificate and private key in PEM form, or paths that the panel can read.
- The listener protocol must expose `certificate` and `private-key`; a protocol without them is skipped rather than reported as an error.

## Relationship to panel SSL

Panel HTTPS is described in [Panel SSL / ACME](./ssl-cert). Batch certificates apply to node inbound certificates, and the two configurations are independent, except that `from_panel_ssl: true` reuses the manual certificate paths of the panel.

## After apply

1. **Generate / validate / apply** the configuration so that the core reloads.
2. Refresh the client subscriptions so that URIs carry the new SNI and certificate verification result.
