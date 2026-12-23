---
title: NAT & ports
description: 3m-ui · NAT & ports
---

# NAT & ports

Both the panel port, which defaults to **8080**, and every listener port must be reachable from clients.

- The matching TCP port, and UDP where the protocol requires it, must be allowed in the cloud security group or firewall.
- On home broadband or behind NAT, the ports are forwarded on the router.
- When panel HTTPS is enabled, ACME validation usually also requires inbound port 80, port 443, or both.

A node's access address may differ entirely from the panel domain; the public host and port are set on the listener itself.

`public_url` determines the domain or IP that subscription links contain. When the panel is served on a domain with a non-default port, include the port (for example `https://panel.example.com:25555`); a bare host takes the scheme from the request and, when the hosts match, the request port.
