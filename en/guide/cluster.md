---
title: Cluster / multi-node
---

# Cluster / multi-node

Cluster registers remote 3m-ui panels, health-checks them and merges their nodes into local user subscriptions as mirrors. The reverse also works: push local nodes to a remote, where they are created disabled with editable name and port.

## Concepts

- A remote panel is another 3m-ui instance, addressed by base URL and API credential.
- A node mirror is a remote listener reflected into local subscription output.
- Push sends selected local listeners to a remote; they are created disabled and can be renamed or re-ported.

## Full workflow

1. Register the remote on the Cluster page under **Add node**, entering the panel URL. **Login** exchanges the remote admin account for a JWT that sync and push depend on; log in again whenever an operation answers 401. The token is stored in the database encrypted with the local credential key (`enc:v1:` prefix), never plaintext and never echoed by list endpoints; legacy plaintext tokens are encrypted in place on first startup after upgrading.
2. **Sync nodes** caches remote listeners locally as mirrors, with their share links and client YAML.
3. On the Users page, select a user, open **Bind nodes**, pick mirrors in the **Remote cluster nodes** multi-select at the bottom of the dialog, and save.
4. The user's subscription link then carries both local listeners and mirrored remote nodes.

## Subscription merge

Once bound, the subscription contains local listeners and mirrored remote nodes in every export format:

| Format | How to get it |
| --- | --- |
| Clash / Mihomo | default subscription output, or `?target=clash` |
| Shadowrocket | `?target=shadowrocket` (auto-detected from the Shadowrocket User-Agent on a bare URL) |
| v2ray / BASE64 | `?target=v2ray` (auto-detected for User-Agents such as v2rayNG) |
| sing-box | `?target=singbox` |
| Loon / Surge / Quantumult X | `?target=loon` / `surge` / `quanx` (Quantumult X output carries `[server_local]`; `?target=qx-nodes` is not supported) |

Mirrored node names carry an `R<remote-id>-` prefix in YAML and sing-box output to avoid local collisions. Base64 share-link lists append the mirror's stored `ShareURI` and `ShareURIsJSON` as-is, keeping upstream URI labels. Mirror URIs still pass each format's protocol filtering. Shadowrocket YAML is built from the mirror's `ClientYAML` proxies. A user bound only to mirrors can still subscribe in formats that handle the mirrored protocols.

## Disable vs delete

- Disabling a remote withdraws its mirrors from all subscriptions immediately; user bindings stay, and nodes return on re-enable without re-binding.
- Deleting a remote removes its mirrors and every user binding pointing at them; no subscription then contains a node from that remote.

::: warning Notes on using Cluster
- Remotes should use HTTPS and API tokens with restricted scope.
- Saved remote tokens are encrypted with the local credential key; changing that key requires logging in to the remotes again. Backup snapshots contain the key and should be kept confidential.
- Health checks skip unreachable remotes, so a single outage does not empty an entire subscription.
- Confirm the port and name conflict policy before a push so existing remote nodes are not overwritten.
- Mirrors marked "remote off" in the binding dialog are excluded from subscriptions until the parent remote is enabled.
:::

Button and field names follow the Cluster page of the current panel build.
