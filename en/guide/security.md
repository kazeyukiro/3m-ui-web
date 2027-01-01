---
title: Security
description: 3m-ui · Security
---

# Security

- Change the admin password at first login.
- Keep the JWT and credential secrets in the configuration unique.
- Restrict panel port exposure, and use HTTPS in production.
- The panel hides its entry point behind a random path (web_path); the bare domain returns 404 (see [Panel config](./panel-config)).
- SSH, `reset-admin` and `reset-config` remain available as rescue options.

## Sessions and login

- Browser sessions use the `3m_ui_session` cookie with `HttpOnly` and `SameSite=Lax` (`Secure` over HTTPS); the token is no longer written to `sessionStorage`/`localStorage`.
- Cookie-authenticated browser writes must carry the `X-3m-UI-Client: web` header as a CSRF guard; API clients may still use `Authorization: Bearer <token>`.
- When a reverse proxy terminates HTTPS, pass `X-Forwarded-Proto: https` so the panel marks the cookie `Secure`.
- Failed logins are limited to 8 per 15 minutes and password changes to 3 per 15 minutes per client IP.
- Changing the password, toggling TOTP and running `3m-ui reset-admin` increment `session_version`, immediately invalidating old sessions on other devices; password changes and TOTP toggles rotate a fresh cookie for the current browser.
- `POST /api/v1/auth/logout` only clears the cookie. The JWT is stateless; to invalidate every session, change the password, run `reset-admin` or replace `jwt.secret`.

## TOTP recovery codes

With TOTP enabled, single-use recovery codes can be generated under Settings → Security for sign-in when the authenticator is unavailable.

- 10 codes per batch, shown in full once at generation time; only hashes are stored, and plaintext codes are never returned by the API or shown again.
- A code is consumed on first use; other codes in the batch remain valid.
- A code can be typed into the two-factor field at login or submitted as the `recovery_code` field; failed attempts count towards the login rate limit.
- Regenerating a batch invalidates the previous one; disabling TOTP clears all codes.
- Viewing the remaining count, regenerating and revoking require the admin password; regeneration also requires a valid current TOTP code.
- Revocation invalidates every unused code immediately; the authenticator still works.

Recovery codes are stored per user, and plaintext codes are not part of backup exports.

## Secrets and credentials

- First initialisation generates a separate JWT secret and credential key (32-byte hex each).
- Remote API tokens saved for Cluster nodes are encrypted with the credential key before being stored (`enc:v1:` prefix); legacy plaintext rows are encrypted in place at startup. After changing the credential key, saved remote tokens cannot be decrypted and the remote panel must be logged in again.
- Backup snapshots include the configuration, keys, database and certificates, and should be kept confidential.

## GitHub OAuth

GitHub accounts can optionally be used for panel login, configured under Settings → Security & backup → GitHub OAuth.

1. Create a GitHub OAuth App with the callback URL `https://<public_url>/api/v1/auth/oauth/github/callback`.
2. Enter the Client ID and Secret together with the GitHub usernames allowed to bind on first login.
3. Enable the provider; the login page then shows Continue with GitHub.

Password login remains available. The full procedure is in [GitHub OAuth](./github-oauth).
