---
title: Quick start
description: 3m-ui · Install-to-client walkthrough for beginners
---

# Quick start

Starting from a fresh Linux server, install the panel, create a working node and import it into a client. Only one installation command is needed; everything else happens in the browser.

## Or hand it to an AI assistant

With an AI assistant such as ChatGPT, Claude or Cursor, paste the whole text below: it runs read-only checks first, waits for your confirmation before running the official installer, then helps create a node and import it into a client. See [AI install prompt](./ai-install-prompt) for the full notes.

```text
Please install 3m-ui (a Mihomo server web management panel) on this Linux server. I am a beginner: explain in plain English, keep jargon to a minimum, and give me only one step at a time when I need to act.

If you cannot run commands on this server directly, send me the commands one at a time, say where to paste them, and wait for my output before continuing; do not dump all commands at once.

1. Read-only checks (do not change the system yet; the only exception is installing curl if missing)
Run each check and show the actual output, then tell me in one or two plain sentences whether the server is ready and what to watch out for.
- Permissions: confirm the current user is root or can use sudo; if not, stop and explain.
- Architecture: uname -m. x86_64 maps to amd64 and aarch64 maps to arm64, which can use the full bundle (panel + Mihomo core); other architectures need --no-mihomo and a core you supply — stop and tell me first.
- Init system: systemd if /run/systemd/system exists and systemctl works; otherwise openrc if rc-service is available; if neither, stop.
- Existing install: command -v 3m-ui, and whether /etc/3m-ui and /var/lib/3m-ui exist. If already installed, only sudo 3m-ui update is allowed; never reinstall over it.
- Port: use ss -ltn to check whether 8080 is in use. If it is, do not kill the process; tell me who owns it, pick a free port, and use curl ... | sudo env PANEL_PORT=<free port> sh for the install command (that variable only affects a new install).
- Network: curl -fsSI --max-time 8 https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh and whether github.com is reachable. If either fails, stop and report; do not switch mirrors or use a third-party script.
- If curl is missing, say so before installing it; do not upgrade unrelated packages.

2. Wait for my confirmation, then install
Summarise the checks in plain language and list the ports to open (the panel port, plus node ports needed for nodes created later), then pause until I reply "install".
Run exactly this line, unchanged and without splitting it:
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
Forbidden: rewriting or proxying the URL, adding undocumented flags, switching to a third-party mirror, running sudo su first, disabling the firewall or SELinux, editing SSH config, deleting /etc/3m-ui or the database.

3. Verify after installation (tell me the key output)
- From the install output, note the Panel URL, Initial administrator (admin) and Initial password. Tell me the initial password only here, and remind me not to post it publicly; if it is lost, run sudo 3m-ui reset-admin.
- Run sudo 3m-ui status and confirm the service is running (Status: running); run sudo 3m-ui healthcheck (no output and exit code 0 means healthy) and sudo 3m-ui version.
- Tell me clearly: open Panel URL in a browser (http://SERVER_IP:8080/RANDOM/). The random path must be kept; opening http://SERVER_IP:8080/ returns 404, which is normal — do not change the config or reinstall because of it. If the address is lost, run sudo 3m-ui and choose "Access info" from the menu.
- Explain the next steps in plain language:
  - Open Panel URL in a browser, sign in with admin and the initial password, and change the password when prompted.
  - Click the "One-click node" card at the top of the dashboard, choose VLESS + REALITY (recommended, no domain or certificate needed), leave the name empty or fill it in, then click "Create and get link".
  - In the result dialog choose a client (Mihomo / Clash, sing-box, v2rayN / v2rayNG, etc.), copy the subscription link or scan the QR code, import it, select the node and test the connection.
  - If the page will not open or the client cannot connect, first check that the cloud security group / host firewall allows the panel port and the node's actual port (allocated in 10000–60000; allow TCP/UDP as the protocol requires), and check the public address under Settings → Network. Only tell me which ports to open; do not change firewall or security-group rules yourself.

4. On failure
Run sudo 3m-ui logs first and work from the error, then give simple troubleshooting steps. Do not invent commands, reinstall over the problem, or switch to an unofficial source. To change the panel port after installation, use sudo 3m-ui config port <PORT>. Only if the panel is unreachable and the cause is unclear, consider sudo 3m-ui reset-config --panel --yes — explain beforehand that it stops the service and clears the listen and SSL settings.

Docs: https://3m-ui.top/en/guide/quick-start · https://3m-ui.top/en/guide/ai-install-prompt · https://github.com/kazeyukiro/3m-ui
```

## Before you start

- A Linux server (amd64 or arm64) with root access and systemd or OpenRC; Debian / Ubuntu, Fedora / RHEL, Alpine, Arch and openSUSE are supported.
- The server can reach GitHub to download the release package and the pinned Mihomo core.
- Your cloud security group or local firewall allows the panel port. The panel listens on TCP `8080` by default, changeable after installation; the node created later uses its own port, which must also be allowed.
- A proxy client such as Mihomo / Clash Meta, Clash, sing-box, v2rayN / v2rayNG, Loon, Surge or Quantumult X.

No Go, Node.js or database install is needed: the panel is a single binary with the frontend assets and SQLite driver built in.

## Step 1: Install the panel

Log in to the server over SSH and run:

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

The script downloads and verifies the release, installs the panel, the pinned Mihomo core and the system service, then starts the panel. The terminal then prints something like:

```text
Panel URL: http://203.0.113.10:8080/a1b2c3d4e5f6.../
Initial administrator: admin
Initial password: <randomly generated password>
```

Write down the `Panel URL` and the initial password. The random segment is the `web_path` prefix generated on first install; requesting the bare root returns 404, which is expected. If the address is lost, run `sudo 3m-ui` and choose **Access info** from the menu.

The initial password is shown once on first install and is not written to the configuration file. If it is lost, run `sudo 3m-ui reset-admin` to generate a new one; existing sessions become invalid immediately.

If the page will not open, check first that the cloud security group allows the panel port (TCP 8080 by default). The installer does not change cloud security-group rules.

## Step 2: Sign in and change the password

Open the `Panel URL` in a browser and sign in with `admin` and the initial password printed by the installer; on first login you must change the password, then the dashboard opens.

The dashboard shows host resources, the panel and Mihomo core state, and a traffic overview. No nodes exist yet, so continue with the next step.

## Step 3: Create a node in one click

The **One-click node** card at the top of the dashboard creates a node directly:

1. Click **Create and get link** on the right side of the card; this opens the creation dialog.
2. Choose a node type. VLESS + REALITY is recommended by default and needs no domain or certificate; Hysteria 2, AnyTLS and ShadowQUIC are also available.
3. The node name can be empty; the panel generates one automatically.
4. Click **Create and get link** at the bottom of the dialog.

The panel then does the following automatically:

- Creates an enabled inbound with a generated protocol, port, password and keys; the port is a free value allocated between `10000` and `60000`.
- Creates a dedicated user bound to that node and generates a subscription token.
- Generates subscription links for each client format.

When creation finishes, the result dialog shows the dedicated username, the subscription link, a QR code and an expandable **Single-node links** section. If the link points to a private or loopback address, set the public address under **Settings → Network** and copy the link again.

## Step 4: Import into a client

1. Choose your client in the **Client** dropdown, such as Mihomo / Clash Meta, sing-box or v2rayN / v2rayNG.
2. Copy the **Subscription link** or scan the QR code below it.
3. Import and update the subscription in your client, select the new node, enable the proxy, then open any website to confirm connectivity.

Protocol support varies by client: ShadowQUIC currently works with Mihomo / Clash Meta and Shadowrocket, and the result dialog hides the other clients. If your client does not support subscriptions, expand **Single-node links** and copy the node URI instead.

## Step 5: Check that the node works

Creation writes to the database and returns immediately, while Mihomo merges the configuration in the background, usually in about 400 ms. Then confirm the node:

- Open **Inbounds** to check the node state; when a status looks wrong, trigger a connection test directly.
- If the client cannot connect, check in order:
  - Whether the cloud security group and system firewall allow the node's actual port; if the protocol uses UDP, allow both TCP and UDP.
  - Whether the public address under **Settings → Network** is correct; a private or loopback address cannot be reached by other devices.
  - Whether the client supports the selected protocol.
  - Whether the panel service is healthy: run `sudo 3m-ui status` on the server.

More troubleshooting is in [Troubleshooting](./troubleshoot).

## Next steps

- Multiple users, traffic limits, expiry dates or subscription pull limits: open **Users**, or read [Users & traffic](./users-traffic) and [User limits](./users-limits).
- HTTPS access or a domain: read [SSL certificates](./ssl-cert).
- Node parameters, transport or security layers: read [Inbounds](./listeners).
- Before reinstalling or migrating, back up first: read [Backup and restore](./backup-restore).
- Day-to-day management: `sudo 3m-ui status` shows the status, and `sudo 3m-ui` opens the management menu.
