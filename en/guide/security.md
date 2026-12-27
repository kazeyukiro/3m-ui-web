---
title: Security
description: 3m-ui · Security
---

# Security

- The admin password is changed at first login.
- JWT and credential secrets in the configuration should be unique.
- Panel port exposure should be restricted, and HTTPS used in production.
- The panel hides its entry point behind a **random path (web_path)**, so the bare domain returns 404 (see [Panel config](./panel-config)).
- SSH and `reset-admin` / `reset-config` remain available as rescue options.

## Sessions and login

- Browser sessions use the `3m_ui_session` cookie with `HttpOnly` and `SameSite=Lax` (`Secure` over HTTPS); the token is no longer written to `sessionStorage` or `localStorage`.
- Cookie-authenticated state-changing requests from the browser must carry the `X-3m-UI-Client: web` header as a CSRF guard; API clients can still use `Authorization: Bearer <token>`.
- When HTTPS is terminated by a reverse proxy, pass `X-Forwarded-Proto: https` so that the panel marks the cookie `Secure`.
- Failed logins are limited to 8 per 15 minutes and password changes to 3 per 15 minutes per client IP.
- Changing the password, enabling or disabling TOTP and running `3m-ui reset-admin` all increment `session_version`, immediately invalidating old sessions on other devices; password changes and TOTP toggles rotate a fresh cookie for the current browser.
- `POST /api/v1/auth/logout` only clears the cookie. The JWT is stateless; to invalidate every session, change the password, run `reset-admin` or replace `jwt.secret`.

## TOTP recovery codes

After TOTP is enabled, a set of single-use recovery codes can be generated under **Settings → Security** for sign-in when the authenticator device is unavailable.

- Each batch contains 10 codes. They are shown in full once, at generation time; only hashes are stored, and plaintext codes are never returned by the API or shown again.
- A code is consumed on first use. Other codes in the same batch remain valid.
- A recovery code can be typed directly into the two-factor field on the login page or submitted as the `recovery_code` field; failed attempts count towards the login rate limit.
- Regenerating a batch invalidates the previous one. Disabling TOTP clears all remaining codes.
- Viewing the remaining count, regenerating and revoking require the admin password; regeneration also requires a valid current TOTP code.
- Revocation invalidates every unused code immediately. The authenticator continues to work normally.

Recovery codes belong to the individual user, and plaintext codes are not part of backup exports.

## Secrets and credentials

- First initialisation generates a separate JWT secret and credential key (32-byte hex each).
- Remote API tokens saved for Cluster nodes are encrypted with the credential key before being stored in the database (`enc:v1:` prefix); legacy plaintext rows are migrated in place at startup. After changing the credential key, saved remote tokens cannot be decrypted and the remote panel has to be logged in again.
- Backup snapshots include the configuration, keys, database and certificates, and should be treated as confidential.

## GitHub OAuth

GitHub can optionally be used for panel login, configured under **Settings → Security & backup → GitHub OAuth**.

1. Create a GitHub OAuth App with the callback URL `https://<public_url>/api/v1/auth/oauth/github/callback`.
2. Enter the Client ID and Secret, together with the GitHub usernames allowed to bind on first login.
3. Enable the provider; the login page then shows **Continue with GitHub**.

Password login remains available. The full procedure is in [GitHub OAuth](./github-oauth).
