---
title: GitHub OAuth
---

# GitHub OAuth

GitHub OAuth can optionally be used for admin panel login. Password login and TOTP remain available.

## Setup

1. On GitHub, open **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Set the **Authorization callback URL** to:

   `https://<panel-public-domain>/api/v1/auth/oauth/github/callback`

   The value is the panel's `public_url` followed by that fixed path, falling back to the request host when `public_url` is unset, and it must match the GitHub App registration exactly.

3. In the panel, open **Settings → Security & backup → GitHub OAuth**:
   - Enter the **Client ID** and **Client Secret**.
   - **Allowed GitHub usernames** (`allowed_logins`, comma-separated and case-insensitive) authorise the binding of a local admin at first login.
   - Enable the provider and save.

4. The login page then offers **Sign in with GitHub**.

## Binding rules

- A `github_id` that is already linked logs directly into its user, and the allowlist does not apply.
- An unlinked account requires its GitHub login to appear in `allowed_logins`; otherwise the login is rejected.
- When the login is allowed and a local user of the same name exists, ignoring case, the account is linked and the login proceeds.
- When no such user exists and the system has exactly one `admin`, the account is linked to that administrator.
- Any other case is rejected; an admin matching the GitHub login has to be created, or the account linked manually first.

## API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/auth/oauth/github` | Public: whether OAuth is enabled |
| GET | `/api/v1/auth/oauth/github/start` | Redirect to GitHub authorization |
| GET | `/api/v1/auth/oauth/github/callback` | Callback; success redirects to `/login?oauth_token=...`, failure to `/login?oauth_error=...` |
| GET/PUT | `/api/v1/auth/oauth/github/settings` | Admin read/write of the configuration |

::: warning Notes
- OAuth can be disabled at any time to fall back to password login with optional TOTP.
- The panel URL should remain stable. Changing the host, `public_url` or `web_path` breaks the callback until the GitHub App settings are updated.
- The panel server must be able to reach `github.com` and `api.github.com`.
:::
