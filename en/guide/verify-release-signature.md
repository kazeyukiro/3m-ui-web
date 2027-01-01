---
title: Verify signatures
description: 3m-ui · Verify signatures
---

# Verify signatures

## Verify release signatures

Official release assets include checksums and workflow-produced signatures. Verify downloads against `SHA256SUMS` and the Sigstore steps in the release notes before installing in production.

## About the `SHA256SUMS.pem` encoding

`SHA256SUMS.pem` is base64 text in cosign's output format, not a readable PEM certificate. `cosign verify-blob` accepts it as is, without decoding; the installer does the same when `THREE_M_UI_VERIFY_COSIGN=1` is set.

Inspecting with a PEM-only tool such as `openssl x509` requires decoding first:

```bash
base64 -d SHA256SUMS.pem > SHA256SUMS.cert.pem
openssl x509 -in SHA256SUMS.cert.pem -noout -text
```
