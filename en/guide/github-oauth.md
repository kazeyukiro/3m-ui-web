---
title: GitHub OAuth
---

# GitHub OAuth

GitHub OAuth can optionally be used for admin panel login; password login and TOTP remain available.

## Setup

1. On GitHub, open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set the **Authorization callback URL** to:

   `https://<panel-public-domain>/api/v1/auth/oauth/github/callback`

   The value is `public_url` plus that fixed path, falling back to the request host when unset, and must match the GitHub App registration exactly. A bare host in `public_url` takes the scheme and port of the current request.

3. In the panel, open **Settings → Security & backup → GitHub OAuth**:
   - Enter the **Client ID** and **Client Secret**.
   - **Allowed GitHub usernames** (`allowed_logins`, comma-separated, case-insensitive) authorise binding a local admin at first login.
   - Enable the provider and save.

4. The login page then offers **Sign in with GitHub**.

## Binding rules

- An already linked `github_id` logs directly into its user; the allowlist does not apply.
- An unlinked account requires its GitHub login in `allowed_logins`; otherwise it is rejected.
- If a local user of the same name exists, ignoring case, the account is linked and login proceeds.
- With no such user and exactly one `admin`, the account links to that administrator.
- Any other case is rejected: create an admin with the GitHub login name, or link the account manually first.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/auth/oauth/github` | Public: whether OAuth is enabled |
| GET | `/api/v1/auth/oauth/github/start` | Redirect to GitHub authorization |
| GET | `/api/v1/auth/oauth/github/callback` | Callback; success redirects to `/login?oauth_code=...`, failure to `/login?oauth_error=...` |
| POST | `/api/v1/auth/oauth/github/exchange` | Redeems the one-time login code with `{"code":"..."}`; sets the `HttpOnly` session cookie and returns `token` to non-web clients |
| GET/PUT | `/api/v1/auth/oauth/github/settings` | Admin read/write of the config |

The callback hands only a one-time code to the page, so the JWT never appears in the redirect URL, proxy access logs or browser history. The code is valid for 90 seconds and redeemable once; after expiry the GitHub login must be restarted.

::: warning Notes
- OAuth can be disabled at any time, falling back to password login with optional TOTP.
- Keep the panel URL stable. Changing the host, `public_url` or `web_path` breaks the callback until the GitHub App settings are updated.
- The panel server must be able to reach `github.com` and `api.github.com`.
:::
