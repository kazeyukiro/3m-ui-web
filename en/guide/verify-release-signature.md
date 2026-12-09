---
title: Verify signatures
description: 3m-ui · Verify signatures
---

# Verify signatures

## Verify release signatures

Official release assets include checksums, and signatures where they are published. Downloads should be verified before installation on a production host.

## About the `SHA256SUMS.pem` encoding

`SHA256SUMS.pem` is base64-encoded text in cosign's output format rather than a directly readable PEM certificate. `cosign verify-blob` accepts the file as it is, without decoding, and the installer uses it the same way when `THREE_M_UI_VERIFY_COSIGN=1` is set.

Inspection with a PEM-only tool such as `openssl x509` requires decoding the file first:

```bash
base64 -d SHA256SUMS.pem > SHA256SUMS.cert.pem
openssl x509 -in SHA256SUMS.cert.pem -noout -text
```
