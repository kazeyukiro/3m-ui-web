---
title: Panel SSL / ACME
---

# Panel SSL / ACME

Panel HTTPS is configured under **Settings → Certificates / SSL**. The panel has to be restarted after saving, since `ListenTLS` is read at startup. Panel HTTPS and node inbound certificates are separate configurations; the latter is described at the end of this page.

## Panel HTTPS

| Mode | When to use | Notes |
|------|-------------|-------|
| **HTTP-01** (default) | A single domain, with public port **80** reachable. | Standard Let's Encrypt validation. |
| **DNS-01** | A **wildcard** such as `*.example.com`, or a host without port 80. | A **Cloudflare** API token only, in the current build. |
| **IP certificate** | A public IP entered in the domain field. | A short-lived Let's Encrypt certificate, validated through HTTP-01 or TLS-ALPN-01. |
| **Manual PEM** | Paths to an existing fullchain and privkey. | For example `/etc/letsencrypt/live/...`. |

## Auto-renewal

Renewal runs inside the panel process roughly every **6 hours**, so no crontab entry is needed.

| Certificate | Renews when |
|-------------|-------------|
| Domain **HTTP-01** / **DNS-01** | Fewer than **15 days** remain before expiry. |
| **IP certificate** | Fewer than **48 hours** remain, given certificates that live about six days. |
| **Manual PEM** | The certificate is not renewed automatically. |

The ACME engine is **acmez**. HTTP-01 still requires port **80**, and DNS-01 requires a valid API token.

## Wildcard `*.example.com`

1. Set the domain to `*.example.com`, or keep a normal domain and select DNS-01.
2. Select **DNS-01** as the ACME challenge.
3. Choose **Cloudflare** as the DNS provider, with an API token that carries **Zone → DNS → Edit**.
4. A zone name of `example.com` can be supplied when automatic detection fails.
5. After saving and restarting the panel, the certificate covers both `*.example.com` and the apex `example.com`.

Saving with an empty token keeps the stored one, and the API never returns the token.

## HTTP-01 and DNS-01

With **HTTP-01**, the domain must resolve to this host and public port **80** must be reachable for the challenge.

**DNS-01** applies when port 80 is unavailable or a wildcard certificate is required; only **Cloudflare** is supported in the current panel build.

## Certificate chain completion

Browsers and iOS fetch a missing intermediate certificate from the **AIA** extension of the leaf, so a panel that serves only the leaf appears correct in a browser. **Node.js (Mihomo Party), Go and Dart (FlClash)** do not, and fail with `unable to verify the first certificate` or `x509: certificate signed by unknown authority` while downloading a subscription. The short-lived IP certificates from Let's Encrypt use the Gen Y hierarchy, with a leaf, YE1/YR1 and cross-signed roots, and a missing link in that chain breaks verification.

The chain is completed when a certificate is loaded, so clients do not have to fall back to `skip-cert-verify`:

| Order | Source | Requirement |
|-------|--------|-------------|
| ① | `fullchain.cer` / `.pem` / `.crt` / `fullchain` in the certificate directory or under `~/.acme.sh/*/` | The first certificate has to be the same leaf. |
| ② | `ca.cer` / `ca.pem` / `ca.crt` / `chain.pem` / `chain.cer` / `chain.crt` in the same directory | The segment that links to the leaf is used. |
| ③ | Issuer URL from the AIA extension of the leaf | Only http and https are accepted, and the downloaded issuer must pass a signature check. |

Each level is verified link by link, so an incorrect `ca.cer` cannot be spliced in. A chain that is already complete is used unchanged, and a **self-signed** certificate, which has no issuer to append, is used unchanged as well. When all three levels fail, the original PEM is kept and marked `incomplete` instead of preventing the panel from starting. Results are cached briefly, so subscription and status requests do not repeatedly read the disk or fetch an AIA issuer.

Completion applies in three places: the TLS configuration of panel HTTPS, ACME issuers that load a certificate from disk, and certificates applied to listeners in a batch.

### Inspecting chain state

`GET /api/v1/system/ssl/status` (admin JWT) returns `chain_status`:

| Field | Meaning |
|-------|---------|
| `checked` | Whether the chain was inspected. |
| `complete` / `incomplete` | The chain is complete, or still missing an intermediate. |
| `self_signed` | A self-signed certificate, which needs no completion. |
| `certificates` | The number of certificates actually loaded. |
| `source` | The completion source, also returned separately as `chain_source`. |

The state describes the chain that the running process actually loaded rather than a fresh read of the file, so a leaf-only file on disk can still be complete in memory. The API returns machine-readable fields only, and the UI does not display them yet; they are intended for troubleshooting and automation.

### Relationship to `skip-cert-verify`

Once a formal certificate with a complete chain is in use, subscriptions and share links do not need `skip-cert-verify`. It is still set for self-signed certificates, for an IP endpoint without a certificate, for Reality camouflage certificates and for an explicit user override, which always takes precedence.

## Rescue after a bad SSL config

```bash
3m-ui reset-config --panel --yes
systemctl restart 3m-ui
```

The equivalent entry in the SSH `3m-ui` menu can also be used. The panel returns on plain HTTP, and settings are then corrected in the UI.

## Node certificates

Node certificates may be self-signed, uploaded as a path or PEM, or applied to several listeners in a batch. Paths from the panel certificate can also be reused through `from_panel_ssl`. Batch application completes the chain as well; see [Batch apply node certificates](./batch-certificate).

Panel-issued inbound self-signed certificates are valid for 365 days by default. They can be cleared or reissued under Inbounds → Security with a custom CN, SANs and validity (1–398 days). The 398-day ceiling preserves compatibility with Chromium/Cronet (Naive) clients; see [Inbounds](./listeners#panel-issued-self-signed-certificates).

## Operations

- Certificate material should be stored under the panel data directory so that it is included in backups.
- A change to the domain or `web_path` may require the certificate to be reissued and the reverse proxy to be updated.
