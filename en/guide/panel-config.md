---
title: Panel config
description: 3m-ui · Panel config
---

# Panel config

The main configuration file is `/etc/3m-ui/config.yaml`, and the data directory defaults to `/var/lib/3m-ui`.

The listen port is changed through the `3m-ui` menu entry **Change panel port**, or by editing the configuration and restarting the service:

```bash
systemctl restart 3m-ui
```

Once panel SSL is enabled, `server.port` is only the HTTP fallback port and the actual listeners are controlled by the panel's SSL settings: the menu refuses to change the port directly, and `3m-ui config port` does not move the real listeners either. Adjust them under **Settings → SSL** in the panel, or disable SSL first and then change the HTTP port.

`public_url` is the base for subscription links, OAuth callbacks, Telegram subscription links and subscription information page links. It is set under **System settings → Panel / Appearance**, for example `https://panel.example.com`, and normalized on save to `scheme://host[:port][/path]`:

- A bare host or `host:port` takes the scheme of the current request (`X-Forwarded-Proto` takes precedence).
- A host without a port inherits the port the panel is accessed on when the request host matches. Saving `example.com` from `https://example.com:25555` therefore yields links under `https://example.com:25555/...`.
- An explicit port, or a public host different from the request host, is used as given and no port is added.
- Values containing whitespace, an out-of-range port or a scheme other than `http`/`https` are rejected.

Write the port out when the panel is not on 80 or 443. When set through the SSH menu the value must start with `http://` or `https://` and include a host; it may carry a port and path and rejects whitespace, quotes, backslashes, `?`, `#` and userinfo. The `PUBLIC_URL` (or `THREE_M_UI_PUBLIC_URL`) environment variable takes precedence over the configuration.

## Hidden panel path (web_path)

So that internet-wide scans are less likely to find the panel, the first install generates a random URL path prefix, for example `/0ae9800469b5635b911a5b94ac616e22`, and writes it to `server.web_path` in `/etc/3m-ui/config.yaml`.

- The panel UI and API are reachable only below that path, for example `https://panel.example.com/<random>/`.
- The bare domain returns 404 and does not reveal the panel.
- Public endpoints such as client subscriptions under `/api/v1/client/...`, the health checks `/api/v1/health` and `/healthz` remain reachable on the bare domain by design.

The management command prints the full access URL, including IP, port and random path:

```bash
# The panel address is printed on first install or under Access info in the 3m-ui menu
3m-ui status        # Service status and version
3m-ui config show   # full config, including server.web_path
```

The installer prints the same `Panel URL` line on completion, and the panel can be opened directly from it.

The path is changed by editing the configuration and restarting:

```bash
# Change to a custom path (e.g. /secret), or set "" to serve from the domain root
# server:
#   web_path: "/secret"
systemctl restart 3m-ui
```

`THREE_M_UI_WEB_PATH`, or its short form `WEB_PATH`, overrides the configuration value; an empty string serves the panel from the domain root.

> When nginx is used as a reverse proxy, it should forward to the panel listen address, for example `http://127.0.0.1:8080`. The panel handles the random path prefix itself, so the prefix is not repeated in the nginx configuration.

## TFO / MPTCP in the config engine

On the **Config Engine** page:

| Where | Mihomo keys | Scope |
|-------|-------------|-------|
| **General Kernel Settings** | `inbound-tfo` / `inbound-mptcp` | Server Mihomo inbounds only; never written into client subscriptions |
| **Proxy Configuration** | `tfo` / `mptcp` | Client outbound flags ([Mihomo docs](https://wiki.metacubex.one/config/proxies/#tfo)); booleans, not `inbound-*` |

**Mode** is not edited in General Kernel Settings, and both keys apply to TCP only. The API is `GET/POST /api/v1/config/visual`.

## Same port for TCP and UDP

A listener may use the same port for TCP and UDP, and configuration generation accepts this as well.
