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

## GitHub OAuth

GitHub can optionally be used for panel login, configured under **Settings → Security & backup → GitHub OAuth**.

1. Create a GitHub OAuth App with the callback URL `https://<public_url>/api/v1/auth/oauth/github/callback`.
2. Enter the Client ID and Secret, together with the GitHub usernames allowed to bind on first login.
3. Enable the provider; the login page then shows **Continue with GitHub**.

Password login remains available. The full procedure is in [GitHub OAuth](./github-oauth).
