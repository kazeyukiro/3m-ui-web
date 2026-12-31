---
title: Cluster / multi-node
---

# Cluster / multi-node

Remote 3m-ui panels can be registered, health-checked and merged into a user's subscription.

## Concepts

- A remote panel is another 3m-ui instance, addressed by base URL and API credential.
- A node mirror is a remote listener reflected into local subscription output.
- Push sends selected local listeners to a remote panel; it is disabled by default and renames or re-ports nodes as needed.

## Full workflow

1. Register the remote on the Cluster page under **Add node**, entering the panel URL. **Login** then signs in with the remote admin account and obtains a JWT, which both sync and push depend on; the login has to be repeated whenever an operation answers 401. The token is stored in the database encrypted with the local credential key (`enc:v1:` prefix), never in plaintext and never echoed by list endpoints; legacy plaintext tokens are encrypted in place on the first startup after upgrading.
2. **Sync nodes** caches the remote listeners locally as mirrors, together with their share links and client YAML.
3. On the Users page, select a user and open **Bind nodes**. The lower part of the dialog, **Remote cluster nodes**, is a multi-select of mirrors; the mirrors to distribute are chosen there and saved.
4. The subscription link of that user then carries both local listeners and mirrored remote nodes.

## Subscription merge

Bound users receive local listeners together with mirrored remote nodes in every export format:

| Format | How to get it |
| --- | --- |
| Clash / Mihomo | default subscription output, or `?target=clash` |
| Shadowrocket | `?target=shadowrocket` (auto-detected from the Shadowrocket User-Agent on a bare URL) |
| v2ray / BASE64 | `?target=v2ray` (auto-detected for User-Agents such as v2rayNG) |
| sing-box | `?target=singbox` |
| Loon / Surge / Quantumult X | `?target=loon` / `surge` / `quanx` (Quantumult X output carries `[server_local]`; `?target=qx-nodes` is not supported) |

Mirrored node names carry an `R<remote-id>-` prefix in YAML and sing-box output to keep them distinct from local nodes. Base64 share-link lists append the mirror's stored `ShareURI` and `ShareURIsJSON` as-is, keeping their upstream URI labels. Mirror URIs are still subject to each format's protocol filtering (for example, unsupported schemes and TUIC v4 token links are removed before a Shadowrocket list is built; mirrors that store only `ClientYAML` are also converted from their proxy maps for Shadowrocket). A user bound only to mirrors can subscribe in formats whose pipeline can represent the mirrored protocols.

## Disable vs delete

- Disabling a remote withdraws its mirrors from every subscription immediately. User bindings are kept, and the nodes return automatically once the remote is enabled again, without re-binding.
- Deleting a remote removes its mirrors and every user binding that points at them, after which no subscription contains a node from that remote.

::: warning Notes on using Cluster
- Remotes should use HTTPS and API tokens with restricted scope.
- Saved remote tokens are encrypted with the local credential key; changing that key requires logging in to the remotes again. Backup snapshots contain the key and should be kept confidential.
- Health checks skip unreachable remotes, so a single outage does not empty an entire subscription.
- The port and name conflict policy should be confirmed before a push, so that existing remote nodes are not overwritten.
- Mirrors marked "remote off" in the binding dialog are excluded from subscriptions until the parent remote is enabled again.
:::

Button and field names follow the Cluster page of the current panel build.
