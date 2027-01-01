---
title: NAT & ports
description: 3m-ui · NAT & ports
---

# NAT & ports

The panel port (default 8080) and every listener port must be reachable from clients.

- Allow the matching TCP port, and UDP where the protocol requires it, in the cloud security group or host firewall.
- On home broadband or behind NAT, forward ports on the router.
- With panel HTTPS, ACME validation usually also needs inbound port 80, 443, or both.

A node's access address can differ from the panel domain; set the public host and port on the listener.

`public_url` sets the domain or IP in subscription links. When the panel is served on a domain with a non-default port, include the port (for example `https://panel.example.com:25555`); a bare host takes the scheme from the request and, when the hosts match, the request port.
