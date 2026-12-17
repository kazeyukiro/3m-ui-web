---
title: Quick start
description: 3m-ui · A beginner walkthrough from installation to client import
---

# Quick start

This page is for first-time 3m-ui users: starting from a fresh Linux server, install the panel, create a working node and import it into a client. You only run one installation command; everything else happens in the browser.

## Before you start

- A Linux server (amd64 or arm64) with root access and systemd or OpenRC, for example Debian / Ubuntu, Fedora / RHEL, Alpine, Arch or openSUSE.
- The server can reach GitHub to download the release package and the pinned Mihomo core.
- Your cloud provider's security group or local firewall allows the panel port. The panel listens on TCP `8080` by default and the port can be changed after installation; the node you create later uses its own port, which must also be allowed.
- A proxy client such as Mihomo / Clash Meta, Clash, sing-box, v2rayN / v2rayNG, Loon, Surge or Quantumult X. Different protocols support different clients, and the result dialog only lists the compatible ones.

You do not need to install Go, Node.js or a database beforehand. The panel is a single binary with the frontend assets and SQLite driver built in.

## Step 1: Install the panel

Log in to the server over SSH and run:

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

The script downloads and verifies the release, installs the panel, the pinned Mihomo core and the system service, then starts the panel. When it finishes, the terminal prints something like:

```text
Panel URL: http://203.0.113.10:8080/a1b2c3d4e5f6.../
Initial administrator: admin
Initial password: <randomly generated password>
```

Write down the `Panel URL` and the initial password. The random segment in the address is the `web_path` prefix generated on first install; requesting the bare root returns 404, which is expected. If you lose the address, run `sudo 3m-ui status` on the server to see it again.

The initial password is shown once on first install and is never written to the configuration file. If it is lost, run `sudo 3m-ui reset-admin` to generate a new one; existing sessions become invalid immediately.

If the page will not open, first check that your cloud security group allows the panel port (TCP 8080 by default). The installer does not change cloud security-group rules.

## Step 2: Sign in and change the password

Open the `Panel URL` in a browser and sign in with the username `admin` and the initial password printed by the installer. On first login you are asked to change the password; after saving it you reach the dashboard.

The dashboard shows host resources, the runtime state of the panel and Mihomo core, and traffic overview cards. There are no nodes yet, so continue with the next step.

## Step 3: Create a node in one click

The **One-click node** card at the top of the dashboard is the easiest way to get started:

1. Click **Create and get link** on the right side of the card; this opens the creation dialog.
2. Choose a node type. **VLESS + REALITY** is recommended by default and needs no domain or certificate; Hysteria 2, AnyTLS and ShadowQUIC are also available.
3. The node name can be left empty; the panel generates one automatically.
4. Click **Create and get link** at the bottom of the dialog.

The panel then does the following automatically:

- Creates an enabled inbound, generating the protocol, port, password and keys; the port is a free value allocated between `10000` and `60000`.
- Creates a dedicated user bound to that node and generates a subscription token.
- Generates subscription links for each client format.

When creation finishes, the result dialog shows the dedicated username, the subscription link, a QR code and an expandable **Single-node links** section. If the result page warns that the link points to a private or loopback address, set the public address under **Settings → Network** first and copy the link again.

## Step 4: Import into a client

1. In the result dialog, choose your client from the **Client** dropdown, such as Mihomo / Clash Meta, sing-box or v2rayN / v2rayNG.
2. Copy the **Subscription link** or scan the QR code below it.
3. Import the subscription in your client and update it, select the new node and enable the proxy, then open any website to confirm connectivity.

Protocol support varies by client. ShadowQUIC, for example, currently works only with Mihomo / Clash Meta, and the result dialog hides the other clients automatically. If your client does not support subscriptions, expand **Single-node links** and copy the node URI instead.

## Step 5: Check that the node works

Creation writes to the database and returns immediately, while Mihomo merges the configuration in the background, usually within about 400 ms. After a moment, confirm the node:

- Open **Inbounds** to check the node's runtime status; when a status looks wrong you can trigger a connection test directly.
- If the client cannot connect, check in order:
  - Whether the cloud security group and system firewall allow the node's actual port; if the protocol uses UDP, allow both TCP and UDP.
  - Whether the public address under **Settings → Network** is correct. If the result page warned about a private or loopback address, other devices cannot reach it.
  - Whether the client supports the selected protocol.
  - Whether the panel service is healthy: run `sudo 3m-ui status` on the server.

More troubleshooting steps are in [Troubleshooting](./troubleshoot).

## Next steps

- For multiple users, traffic limits, expiry dates or subscription pull limits: open **Users**, or read [Users & traffic](./users-traffic) and [User limits](./users-limits).
- To serve the panel over HTTPS or bind a domain: read [SSL certificates](./ssl-cert).
- To adjust node parameters, transport or security layers: read [Inbounds](./listeners).
- Before reinstalling or migrating, back up first: read [Backup and restore](./backup-restore).
- Day-to-day management: `sudo 3m-ui status` shows the status, and `sudo 3m-ui` opens the interactive management menu.
