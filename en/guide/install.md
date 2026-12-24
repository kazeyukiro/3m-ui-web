---
title: Install, upgrade & recovery
---

# Install, upgrade & recovery

3m-ui can be installed in two ways: with the Linux one-line script, or from the pre-built Docker image. Both provide the panel and a pinned Mihomo core, and both run the same first-boot initialisation. The default install, `3m-ui update` and the Docker `latest` tag all follow the stable channel.

## Linux one-line install

A full package supports Linux amd64 and arm64 and requires root, systemd or OpenRC, and network access to GitHub. Go, Node and a system `libsqlite3` are not needed. Where download or extraction tools are missing, the installer adds them through the host package manager, covering `apt`, `dnf`/`yum`, `apk`, `pacman` and `zypper`, so Debian, Ubuntu, Fedora, RHEL, Alpine, Arch and openSUSE can be installed on directly. **Update now** in the panel reuses the same upgrade path and therefore works on those distributions as well.

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

To review the script or pass parameters, download it first and run it locally:

```bash
curl -fsSLo install.sh https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh
sudo env PANEL_PORT=8080 sh install.sh --yes
```

Environment variables must be placed before the `sh` that runs the script; setting them before `curl` on the left side of the pipe does not pass them to the installer.

The default port is `8080`. Once the panel port and the ports used by the nodes are open, open the `Panel URL` printed at the end of the installation. A fresh install receives a random path prefix (`server.web_path`, 32 hexadecimal characters); requesting the bare address without it returns 404, and **Access info** in the `sudo 3m-ui` menu prints the prefix again. Installation prints the `admin` account and a random initial password, which must be changed at first login. If the password is lost, `sudo 3m-ui reset-admin` generates a new one and invalidates existing sessions. Passwords are never written to configuration files or to the install result.

An existing configuration is preserved when the installer is run again: accounts, passwords, ports and keys are left in place, and only program files are updated. The administrator is not reset. The port of an installed panel can be changed with `sudo 3m-ui config port 9000`; once panel SSL is enabled, the actual listener ports are controlled by the SSL settings and must be adjusted in the panel.

When migrating from an older install script, run the one-line install above once so that the snapshot and restore flows match this document. Older `3m-ui update` builds do not provide the backup guarantees described here.

### AI prompt install

Paste the whole prompt into ChatGPT, Claude or Cursor; the assistant runs read-only checks first, installs only after you confirm, and if it cannot run commands directly it sends them one at a time. The assistant should only help run the official script and must not rewrite it into commands of unknown origin. The full prompts and usage notes are on the [AI install prompt](./ai-install-prompt) page.

Rather than copying a long block by hand, the plain-text prompt can be piped into the clipboard:

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | pbcopy        # macOS
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | xclip -sel clip # Linux X11
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | wl-copy       # Linux Wayland
```

The prompt only directs the assistant to the official script above, and every download is verified against `SHA256SUMS`.

Test / pre-release channel (optional, not the default):

```text
Add to the base requirements: only if the user explicitly asks for a pre-release/test build, use:
sudo env THREE_M_UI_CHANNEL=pre sh -c 'curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sh'
or, once installed: sudo 3m-ui update pre
The stable release remains the default.
```

The full pre-release prompt can be appended to the main prompt; see [AI install prompt](./ai-install-prompt#testing-pre-release-channel-optional-not-default).

### HTTPS and public access

After the password has been changed at first login, panel HTTPS is configured under **Settings → Certificates / SSL**, either by requesting a certificate or by supplying an existing one.

- Single domain: HTTP-01 by default, which requires public port 80 to be reachable.
- Wildcard `*.example.com`: **DNS-01** with a Cloudflare API Token (Zone → DNS → Edit); see [Panel SSL / ACME](./ssl-cert).
- Public IP: a Let's Encrypt `shortlived` certificate (160 hours, about six days, renewed automatically by the panel; ports 80 and 443 must be reachable).
- Manual paths: fullchain and privkey, for example files issued by certbot.

An existing Nginx or Caddy can be kept in front of the panel by binding it to `127.0.0.1` and letting the proxy serve HTTPS. A domain is not required for installation, and an open HTTP port does not by itself mean HTTPS is enabled.

Self-managed certificates should be placed under `/etc/3m-ui/` or `/var/lib/3m-ui/` so that they are included in backups together with the database and keys. DNS records, validation ports, firewall rules and cloud security groups must match the access method in use.

SSL settings take effect only after the panel is restarted, because `ListenTLS` is read at startup. `public_url` should be set to the base URL that clients use, including the port when it is not 80 or 443: subscription links, OAuth callbacks and share links are all generated from it.

### Versions and channels

Tags such as `v1.2.3` are immutable releases, while `v1.3.0-rc.1` is a candidate that must be selected explicitly. The versions below only illustrate the format and should be replaced with tags that actually exist in Releases.

```bash
sudo sh install.sh v1.2.3
sudo 3m-ui update v1.2.3

# Opt into the rolling test channel; the choice persists for later updates.
sudo env THREE_M_UI_CHANNEL=pre 3m-ui update

# Return to the stable update channel.
sudo env THREE_M_UI_CHANNEL=stable 3m-ui update
```

**Stable** is the default channel for installation, `3m-ui update` and Docker `latest`. **Pre** is a separate rolling pre-release channel that must be selected explicitly and remains in effect until it is switched back. When no stable release is available, installation fails instead of falling back to `pre`. Nothing upgrades automatically: the target version is downloaded only when an update command is run.

A fork that publishes its own releases selects the release source explicitly:

```bash
sudo env THREE_M_UI_REPO=YOUR_OWNER/3m-ui sh install.sh
```

The source is stored in the install directory and reused by later updates. Docker pulls images from the same release repository, for example `ghcr.io/YOUR_OWNER/3m-ui:v1.2.3`. Downloading the original script from a fork does not change the default download URL.

Every release download is verified against `SHA256SUMS` and aborts on a mismatch. Where `cosign` is installed, setting `THREE_M_UI_VERIFY_COSIGN=1` additionally requires workflow signature verification.

### Custom core and advanced layout

A full install uses `/usr/local/lib/3m-ui/mihomo` and does not adopt a global `/usr/local/bin/mihomo` silently. A core path that already exists in the configuration is preserved.

`--no-mihomo` installs or updates the panel only, for deployments with an external core or on architectures that ship just the standalone panel binary. A new install can point to another binary with `THREE_M_UI_MIHOMO_BINARY=/absolute/path/to/mihomo`. Custom cores are validated and backed up by the operator; a release package only guarantees the version pinned in its manifest.

### Management and backup

```bash
sudo 3m-ui status
sudo 3m-ui version
sudo 3m-ui logs
sudo 3m-ui restart
sudo 3m-ui backup
sudo 3m-ui update
sudo 3m-ui reset-config --panel --yes   # rescue broken SSL / listen bind
```

`backup` pauses the service briefly, writes a full snapshot to `/var/lib/3m-ui/backups/` and then restores the previous run state. The directory can grow large and is cleaned from **Settings → Security & backup**, or through `POST /api/v1/system/backups/cleanup`. A snapshot contains the panel binaries, the bundled core, management scripts, service definitions, configuration, encryption keys, the database and its sidecars, Mihomo data and certificates; earlier snapshots are not included recursively. See [Backup & restore](./backup-restore).

An update downloads and verifies the package first, then stops the service to take a consistent snapshot, replaces the binaries and runs initialisation together with HTTP/HTTPS health checks. A failed update attempts to restore the whole snapshot, including the database and keys from before the migration; when that recovery also fails, the usable snapshot path is printed.

```bash
# Replace with the absolute path actually created; the command takes another backup of the current state first.
sudo 3m-ui restore /var/lib/3m-ui/backups/ACTUAL-SNAPSHOT.tar.gz
```

A snapshot can only be restored to the original install paths. Restoring a different version requires the snapshot taken from that version; an older binary should not be substituted on the assumption that the database can be downgraded. Important snapshots should be copied to another machine, and recovery should be rehearsed periodically.

Automatic snapshots cover the configuration and data directories of this install. When the configured database, core configuration or certificates actually reside in another shared directory, the script reports those paths and stops before shutting down rather than reporting a successful backup. Such storage should be moved into the managed directories, or backed up and updated manually. External core binaries are never replaced.

Symbolic links inside the certificate, core and ACME directories are resolved and checked. Nested directory symlinks and broken links cannot be captured automatically and must be replaced by real files and directories inside the managed tree.

```bash
sudo 3m-ui uninstall          # keep config, data, keys and certificates
sudo 3m-ui uninstall --purge  # after explicit confirmation, remove all persisted content of this install
```

## Docker

Use the `docker-compose.yml` published in the Releases of this repository and keep a fixed Compose directory; changing the project name otherwise creates a second, empty set of volumes.

```bash
docker compose up -d
docker compose logs 3m-ui
```

The image contains the panel and the matching Mihomo core. First boot generates the configuration and keys and prints a random initial password to the logs once. Only the password hash is written to the database, so the first-boot log can be rotated according to local retention policy once the password has been changed. Configuration, data and logs are kept on named volumes whose permissions the image prepares. Restarting or recreating the container never regenerates the account or the keys.

The image runs as a non-root user. Ordinary listeners require neither `privileged` nor `NET_ADMIN`. Hosts that restrict ports below 1024 accept a high port instead, or `NET_BIND_SERVICE` for deployments that need the low port; features such as TUN require their own capability setup. Deleting the persistent volume loses the database and certificates even when the image is still available.

### Network and versions

The default Compose file uses the Linux host network. New listeners bind directly to host ports without recreating the container, while port conflicts, firewall rules and security groups remain the operator's responsibility.

A bridge network requires the separate standalone template:

```bash
docker compose -f docker-compose.bridge.yml up -d
```

The bridge template publishes only the panel, on `127.0.0.1:8080`; public access needs a reverse proxy or a changed binding. Every node needs its own TCP and UDP mappings, and the template includes a port-range example. The host and bridge templates should not be combined.

A release tag is pinned in a `.env` file next to the Compose file:

```dotenv
THREE_M_UI_IMAGE=ghcr.io/kazeyukiro/3m-ui:v1.2.3
```

The example should be replaced with a tag that has actually been published. The default `latest` follows stable only, while `pre` is intended for active testing. A fork's image repository matches its release repository.

### Docker upgrade, backup, and restore

Upgrading replaces the image; the host install script does not run inside the container. The new image is pulled first, after which the service is stopped and the persistent directories are backed up:

```bash
docker compose pull
docker compose stop
mkdir -p backups
chmod 700 backups
docker compose run --rm --no-deps --user 0 --entrypoint sh \
  -v "$PWD/backups:/backup" 3m-ui -c \
  'umask 077; tar -czf /backup/before-upgrade.tar.gz /etc/3m-ui /var/lib/3m-ui'
docker compose up -d
docker compose ps
```

A different backup filename should be used each time, since `before-upgrade.tar.gz` in the example is overwritten. Certificates and the core configuration should reside inside those two persistent directories. The image tag or digest that a backup belongs to should be recorded; recovery stops the service, points `.env` back at that image and restores the snapshot as a whole:

```bash
docker compose stop
docker compose run --rm --no-deps --user 0 --entrypoint sh \
  -v "$PWD/backups:/backup:ro" 3m-ui -c \
  'tar -tzf /backup/before-upgrade.tar.gz >/dev/null &&
   find /etc/3m-ui /var/lib/3m-ui -mindepth 1 -maxdepth 1 -exec rm -rf {} \; &&
   tar -xzf /backup/before-upgrade.tar.gz -C /'
docker compose up -d
```

The current volumes should also be backed up before a restore. The command above first verifies that the archive is readable, then clears the existing contents of the two managed directories so that stale WAL sidecars cannot mix into the restored result. `docker compose down` keeps the volumes, whereas `docker compose down -v` deletes them.

A lost administrator password is reset with:

```bash
docker compose exec 3m-ui /usr/local/bin/3m-ui reset-admin
```

## Maintaining the release set

The pinned Mihomo version, architecture asset names and SHA-256 values are defined in `distribution/mihomo.env`. Changing that file produces a new bundled core and requires a fresh install together with core compatibility checks. Native full packages and Docker builds share the same manifest.

Release and candidate workflows build from tags and refuse to overwrite published versions. Rolling `pre` is a separate channel. Images are published to `ghcr.io/<current owner>/<current repo>`; on the first release an administrator must set the package visibility so that the public can pull it.

Release validation should cover both architectures, first boot, a running core, login and password change, node creation, a live proxy connection, an update that preserves data, and a snapshot restore. A successful compile alone does not prove that a clean server can be installed on.

## Subscription path and port

The optional `server.sub_path` (for example `/sub`) and `server.sub_port` can be set in `/etc/3m-ui/config.yaml`, or through `THREE_M_UI_SUB_PATH` and `THREE_M_UI_SUB_PORT`. The legacy `/api/v1/client/sub/:token` route continues to work. `public_url` should be set to the base URL used by clients, including a non-default port.

## Independent core updates

The **Core** page supports manual updates and rollback of official **stable** and **Pre** Mihomo builds on Linux amd64 and arm64. The selected version is kept in the existing data directory and survives panel upgrades. Validation, recovery and deployment integration are described in [Core updates](./core-updates).

## Frontend compression and caching

At startup the panel gzip-compresses the embedded text assets once and serves the compressed form when the client accepts it. Hashed JS and CSS are served with `Cache-Control: public, max-age=31536000, immutable`, while HTML and non-hashed assets use `no-cache` with ETags so that new deployments are detected. Identity and gzip responses carry separate validators and set `Vary: Accept-Encoding`. No reverse-proxy compression setting or writable asset directory is required. Missing `/assets/` paths return an uncached **404** instead of the SPA HTML.

## Frontend stack (panel UI)

The embedded Web UI is built with **React and Ant Design**, with icons from **Lucide** (`lucide-react`, wrapped in `frontend/src/icons.tsx`). Building the panel binary runs `npm ci` or `npm install` followed by `npm run build` under `frontend/`.

The overview is a grey canvas with floating cards for resources, traffic and connections, polls roughly every two seconds and separates TCP from UDP connections. Feature search is available in the sidebar on desktop and in the mobile header, with **Ctrl/Cmd+K** as a shortcut. The bundled Mihomo version is pinned in `distribution/mihomo.env` (currently **v1.19.36**; the bundled stable core supports Naive inbounds from this version).
