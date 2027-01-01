---
title: Panel config
description: 3m-ui · Panel config
---

# Panel config

The main configuration file is `/etc/3m-ui/config.yaml`; the data directory defaults to `/var/lib/3m-ui`.

Change the listen port from the `3m-ui` menu entry Change panel port, or edit the configuration and restart:

```bash
systemctl restart 3m-ui
```

Once panel SSL is enabled, `server.port` is only the HTTP fallback port and the actual listeners follow the panel's SSL settings: the menu refuses a direct change, and `3m-ui config port` does not move them either. Adjust them under Settings → SSL, or disable SSL first and change the HTTP port.

`public_url` is the base for subscription links, OAuth callbacks, Telegram subscription links and subscription information page links. Set it under System settings → Panel / Appearance, e.g. `https://panel.example.com`; it is normalized on save to `scheme://host[:port][/path]`:

- A bare host or `host:port` takes the current request scheme (`X-Forwarded-Proto` first).
- A host without a port inherits the access port when the request host matches; saving `example.com` from `https://example.com:25555` yields links under `https://example.com:25555/...`.
- An explicit port, or a public host differing from the request host, is used as given without adding a port.
- Values with whitespace, an out-of-range port or a scheme other than `http`/`https` are rejected.

Write the port out when the panel is not on 80 or 443. Through the SSH menu the value must start with `http://` or `https://` and include a host; it may carry a port and path, and rejects whitespace, quotes, backslashes, `?`, `#` and userinfo. The `PUBLIC_URL` (or `THREE_M_UI_PUBLIC_URL`) environment variable overrides the configuration.

## Hidden panel path (web_path)

To make internet-wide scans less likely to find the panel, the first install generates a random URL path prefix such as `/0ae9800469b5635b911a5b94ac616e22` and writes it to `server.web_path` in `/etc/3m-ui/config.yaml`.

- The panel UI and API are reachable only below that path, for example `https://panel.example.com/<random>/`.
- The bare domain returns 404 and does not reveal the panel.
- Public endpoints such as client subscriptions under `/api/v1/client/...` and the health checks `/api/v1/health`, `/healthz` stay reachable on the bare domain by design.

The management command prints the full access URL with IP, port and random path:

```bash
# The panel address is printed on first install or under Access info in the 3m-ui menu
3m-ui status        # Service status and version
3m-ui config show   # full config, including server.web_path
```

The installer prints the same `Panel URL` line on completion; open the panel from that address.

The path is changed by editing the configuration and restarting:

```bash
# Change to a custom path (e.g. /secret), or set "" to serve from the domain root
# server:
#   web_path: "/secret"
systemctl restart 3m-ui
```

`THREE_M_UI_WEB_PATH` (short form `WEB_PATH`) overrides the configuration; an empty string serves the panel from the domain root.

> With nginx as a reverse proxy, forward to the panel listen address, e.g. `http://127.0.0.1:8080`. The panel handles the random path prefix itself, so it need not appear in the nginx configuration.

## TFO / MPTCP in the config engine

The Config Engine page has two switches:

| Where | Mihomo keys | Scope |
|-------|-------------|-------|
| **General Kernel Settings** | `inbound-tfo` / `inbound-mptcp` | Global, applies to server Mihomo inbounds only; never written into client subscriptions |
| **Proxy Configuration** | `tfo` / `mptcp` | Client outbound flags ([Mihomo docs](https://wiki.metacubex.one/config/proxies/#tfo)); booleans, not `inbound-*` |

Mode is not edited in General Kernel Settings, and both keys apply to TCP only. The API is `GET/POST /api/v1/config/visual`.

## Same port for TCP and UDP

A listener may use one port for both TCP and UDP, and configuration generation accepts this too.
