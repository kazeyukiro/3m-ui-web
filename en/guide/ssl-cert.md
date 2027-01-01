---
title: Panel SSL / ACME
---

# Panel SSL / ACME

Panel HTTPS is configured under **Settings → Certificates / SSL**; the panel must be restarted after saving, since `ListenTLS` is read at startup. Panel HTTPS and node inbound certificates are separate configurations; the latter is covered at the end.

## Panel HTTPS

| Mode | When to use | Notes |
|------|-------------|-------|
| **HTTP-01** (default) | A single domain, with public port **80** reachable. | Standard Let's Encrypt validation. |
| **DNS-01** | A **wildcard** such as `*.example.com`, or a host without port 80. | A **Cloudflare** API token only, in the current build. |
| **IP certificate** | A public IP entered in the domain field. | A short-lived Let's Encrypt certificate, validated through HTTP-01 or TLS-ALPN-01. |
| **Manual PEM** | Paths to an existing fullchain and privkey. | For example `/etc/letsencrypt/live/...`. |

## Auto-renewal

Renewal runs inside the panel process roughly every 6 hours; no crontab entry is needed.

| Certificate | Renews when |
|-------------|-------------|
| Domain **HTTP-01** / **DNS-01** | Fewer than **15 days** remain before expiry. |
| **IP certificate** | Fewer than **48 hours** remain, since these certificates live about six days. |
| **Manual PEM** | The certificate is not renewed automatically. |

The ACME engine is acmez; HTTP-01 requires port 80, DNS-01 requires a valid API token.

## Wildcard `*.example.com`

1. Set the domain to `*.example.com`, or keep a normal domain and select DNS-01.
2. Select DNS-01 as the ACME challenge.
3. Choose Cloudflare as the DNS provider, with an API token carrying Zone → DNS → Edit.
4. A zone name of `example.com` can be supplied when automatic detection fails.
5. After saving and restarting the panel, the certificate covers `*.example.com` and the apex `example.com`.

An empty token on save keeps the stored one; the API never returns the token.

## HTTP-01 and DNS-01

HTTP-01 needs the domain to resolve to this host and public port 80 to be reachable.

DNS-01 applies when port 80 is unavailable or a wildcard is required; the current build supports Cloudflare only.

## Certificate chain completion

Browsers and iOS fetch a missing intermediate from the leaf's AIA extension, so a panel serving only the leaf appears correct in a browser. Node.js (Mihomo Party), Go and Dart (FlClash) do not, and fail with `unable to verify the first certificate` or `x509: certificate signed by unknown authority` while downloading a subscription. Let's Encrypt short-lived IP certificates use the Gen Y hierarchy — leaf, YE1/YR1 and cross-signed roots — where any missing link breaks verification.

The chain is completed when a certificate is loaded, so clients need no `skip-cert-verify` fallback:

| Order | Source | Requirement |
|-------|--------|-------------|
| ① | `fullchain.cer` / `.pem` / `.crt` / `fullchain` in the certificate directory or under `~/.acme.sh/*/` | The first certificate must be the same leaf. |
| ② | `ca.cer` / `ca.pem` / `ca.crt` / `chain.pem` / `chain.cer` / `chain.crt` in the same directory | The segment that links to the leaf is used. |
| ③ | Issuer URL from the AIA extension of the leaf | Only http and https are accepted, and the downloaded issuer must pass a signature check. |

Each level is verified link by link, so an incorrect `ca.cer` cannot be spliced in. A complete chain is used as is; so is a self-signed certificate, which has no issuer to append. If all three levels fail, the original PEM is kept and marked `incomplete`, and the panel still starts. Brief caching keeps subscription and status requests from rereading the disk or refetching the AIA issuer.

Completion applies in three places: panel HTTPS TLS configuration, ACME issuers loading a certificate from disk, and certificates applied to listeners in a batch.

### Inspecting chain state

`GET /api/v1/system/ssl/status` (admin JWT) returns `chain_status`:

| Field | Meaning |
|-------|---------|
| `checked` | Whether the chain was inspected. |
| `complete` / `incomplete` | The chain is complete, or still missing an intermediate. |
| `self_signed` | A self-signed certificate, which needs no completion. |
| `certificates` | The number of certificates actually loaded. |
| `source` | The completion source, also returned separately as `chain_source`. |

The state describes the chain the running process loaded, not a fresh read of the file, so a leaf-only file can still be complete in memory. The API returns machine-readable fields only; the UI does not display them yet, and they are meant for troubleshooting and automation.

### Relationship to `skip-cert-verify`

With a formal certificate and complete chain, subscriptions and share links no longer need `skip-cert-verify`. It is still set for self-signed certificates, an IP endpoint without a certificate, Reality camouflage certificates and an explicit user override, which always takes precedence.

## Rescue after a bad SSL config

```bash
3m-ui reset-config --panel --yes
systemctl restart 3m-ui
```

The same entry in the SSH `3m-ui` menu is also available. The panel returns on plain HTTP so settings can be corrected in the UI.

## Node certificates

Node certificates may be self-signed, uploaded as a path or PEM, or batch-applied to several listeners. Paths from the panel certificate can be reused through `from_panel_ssl`. Batch application completes the chain as well; see [Batch apply node certificates](./batch-certificate).

Panel-issued inbound self-signed certificates default to 365 days. They can be cleared or reissued under Inbounds → Security with a custom CN, SANs and validity (1–398 days). The 398-day ceiling keeps Chromium/Cronet (Naive) clients compatible; see [Inbounds](./listeners#panel-issued-self-signed-certificates).

## Operations

- Certificate material belongs under the panel data directory so backups include it.
- A change to the domain or `web_path` may require reissuing the certificate and updating the reverse proxy.
