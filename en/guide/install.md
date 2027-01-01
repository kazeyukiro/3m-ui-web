---
title: Install, upgrade & recovery
---

# Install, upgrade & recovery

3m-ui offers two full install paths: the Linux one-line script and the pre-built Docker image. Both ship the same panel and pinned Mihomo core with the same first-boot initialisation. The default install, `3m-ui update` and Docker `latest` all follow the stable channel.

## Linux one-line install

A full package supports Linux amd64 and arm64 and requires root, systemd or OpenRC, plus GitHub access. Go, Node and system `libsqlite3` are not needed. Where download or extraction tools are missing, the installer adds them through the host package manager (`apt`, `dnf`/`yum`, `apk`, `pacman`, `zypper`), so Debian/Ubuntu, Fedora/RHEL, Alpine, Arch and openSUSE install directly. **Update now** in the panel reuses the same path and works on those distributions too.

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

To review the script or pass parameters, download it first and run it locally:

```bash
curl -fsSLo install.sh https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh
sudo env PANEL_PORT=8080 sh install.sh --yes
```

Environment variables must precede the `sh` that runs the script; setting them before `curl` on the left of the pipe does not pass them to the installer.

The default port is `8080`. Once the panel port and node ports are open, open the `Panel URL` printed at the end of the installation. A fresh install gets a random path prefix (`server.web_path`, 32 hexadecimal characters); requesting the bare address returns 404, and **Access info** in the `sudo 3m-ui` menu prints the prefix again. Installation prints the `admin` account and a random initial password, which must be changed at first login; if lost, `sudo 3m-ui reset-admin` generates a new one and invalidates existing sessions. Passwords are never written to config files or the install result.

An existing configuration is preserved on reinstall: accounts, passwords, ports and keys stay in place and only program files are updated; the administrator is not reset. The port of an installed panel changes with `sudo 3m-ui config port 9000`; with panel SSL enabled, the actual listener ports are controlled by SSL settings and must be adjusted in the panel.

When migrating from an older install script, run the one-line install above once so the snapshot and restore flows match this document; older `3m-ui update` builds lack these backup guarantees.

### AI prompt install

Paste the whole prompt into ChatGPT, Claude or Cursor: the assistant runs read-only checks first and installs only after you confirm, sending commands one at a time when it cannot run them directly. It should only help run the official script and must never rewrite it into commands of unknown origin. Full prompts and notes are on the [AI install prompt](./ai-install-prompt) page.

The plain-text prompt can be piped into the clipboard without copying a long block by hand:

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | pbcopy        # macOS
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | xclip -sel clip # Linux X11
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | wl-copy       # Linux Wayland
```

The prompt only directs the assistant to the official script above; every download is verified against `SHA256SUMS`.

Test / pre-release channel (optional, not the default):

```text
Add to the base requirements: only if the user explicitly asks for a pre-release/test build, use:
sudo env THREE_M_UI_CHANNEL=pre sh -c 'curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sh'
or, once installed: sudo 3m-ui update pre
The stable release remains the default.
```

The full pre-release prompt can be appended to the main prompt; see [AI install prompt](./ai-install-prompt#testing-pre-release-channel-optional-not-default).

### HTTPS and public access

After changing the password at first login, configure panel HTTPS under **Settings → Certificates / SSL** with an existing certificate or a new one.

- Single domain: HTTP-01 by default; public port 80 must be reachable.
- Wildcard `*.example.com`: **DNS-01** with a Cloudflare API Token (Zone → DNS → Edit); see [Panel SSL / ACME](./ssl-cert).
- Public IP: a Let's Encrypt `shortlived` certificate (160 hours, about six days, renewed by the panel; ports 80 and 443 must be reachable).
- Manual paths: fullchain and privkey, for example certbot files.

An existing Nginx or Caddy can stay in front: bind the panel to `127.0.0.1` and let the proxy serve HTTPS. Installation needs no domain, and an open HTTP port does not mean HTTPS is enabled.

Place self-managed certificates under `/etc/3m-ui/` or `/var/lib/3m-ui/` so backups include them with the database and keys. DNS records, validation ports, firewall rules and cloud security groups must match the validation method.

SSL settings take effect only after the panel restarts, since `ListenTLS` is read at startup. Set `public_url` to the base URL clients use, including a non-default port: subscription links, OAuth callbacks and share links are generated from it.

### Versions and channels

Tags such as `v1.2.3` are immutable releases; `v1.3.0-rc.1` is a candidate that must be selected explicitly. The versions below illustrate only the format; replace them with tags that exist in Releases.

```bash
sudo sh install.sh v1.2.3
sudo 3m-ui update v1.2.3

# Opt into the rolling test channel; the choice persists for later updates.
sudo env THREE_M_UI_CHANNEL=pre 3m-ui update

# Return to the stable update channel.
sudo env THREE_M_UI_CHANNEL=stable 3m-ui update
```

Stable is the default channel for installation, `3m-ui update` and Docker `latest`; Pre is a separate rolling pre-release channel, selected explicitly and kept until switched back. When no stable release exists, installation fails rather than falling back to `pre`. Nothing upgrades automatically: the target version is downloaded only when an update command runs.

A fork publishing its own releases selects the release source explicitly:

```bash
sudo env THREE_M_UI_REPO=YOUR_OWNER/3m-ui sh install.sh
```

The source is stored in the install directory and reused by later updates. Docker pulls images from the same release repository, such as `ghcr.io/YOUR_OWNER/3m-ui:v1.2.3`; downloading the original script from a fork does not change the default download URL.

Every release download is verified against `SHA256SUMS` and aborts on a mismatch. Where `cosign` is installed, `THREE_M_UI_VERIFY_COSIGN=1` additionally requires workflow signature verification.

### Custom core and advanced layout

A full install uses `/usr/local/lib/3m-ui/mihomo` and does not adopt a global `/usr/local/bin/mihomo` automatically; a core path already set in the configuration is preserved.

`--no-mihomo` installs or updates the panel only, for deployments with an external core or architectures that ship just the standalone panel binary; a new install can point elsewhere with `THREE_M_UI_MIHOMO_BINARY=/absolute/path/to/mihomo`. Custom cores are validated and backed up by the operator; a release package guarantees only its manifest version.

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

`backup` pauses the service briefly, writes a full snapshot to `/var/lib/3m-ui/backups/`, then restores the previous run state. The directory can grow large and is cleaned under **Settings → Security & backup** or through `POST /api/v1/system/backups/cleanup`. A snapshot holds the panel binaries, bundled core, management scripts, service definitions, configuration, encryption keys, the database and sidecars, Mihomo data and certificates; earlier snapshots are not included recursively. See [Backup & restore](./backup-restore).

An update downloads and verifies the package, stops the service to take a consistent snapshot, then replaces the binaries and runs initialisation and HTTP/HTTPS health checks. A failed update attempts to restore the whole snapshot, including the database and keys from before the migration; if that also fails, the usable snapshot path is printed.

```bash
# Replace with the absolute path actually created; the command takes another backup of the current state first.
sudo 3m-ui restore /var/lib/3m-ui/backups/ACTUAL-SNAPSHOT.tar.gz
```

A snapshot restores only to the original install paths. Restoring a different version requires a snapshot from that version; do not substitute an older binary assuming the database can be downgraded. Copy important snapshots to another machine and rehearse recovery periodically.

Automatic snapshots cover the configuration and data directories of this install. When the configured database, core configuration or certificates reside in another shared directory, the script reports those paths and stops before shutting down rather than reporting success; move such storage into the managed directories, or back it up and update it manually. External core binaries are never replaced.

Symbolic links inside the certificate, core and ACME directories are resolved and checked; nested directory symlinks and broken links cannot be captured automatically and must be replaced by real files and directories in the managed tree.

```bash
sudo 3m-ui uninstall          # keep config, data, keys and certificates
sudo 3m-ui uninstall --purge  # after explicit confirmation, remove all persisted content of this install
```

## Docker

Use the `docker-compose.yml` from this repository's Releases and keep a fixed Compose directory; otherwise a changed project name creates a second, empty set of volumes.

```bash
docker compose up -d
docker compose logs 3m-ui
```

The image contains the panel and the matching Mihomo core. First boot generates the configuration and keys, prints a random initial password to the logs once, and stores only its hash in the database, so the first-boot log can be rotated under local retention policy after the password changes. Configuration, data and logs use named volumes whose permissions the image prepares; restarting or recreating the container never regenerates the account or keys.

The image runs as a non-root user; ordinary listeners need neither `privileged` nor `NET_ADMIN`. Hosts restricting ports below 1024 accept a high port, or `NET_BIND_SERVICE` where the low port is required; TUN and similar features need their own capabilities. Deleting the persistent volume loses the database and certificates even if the image remains.

### Network and versions

The default Compose file uses the Linux host network: new listeners bind directly to host ports without recreating the container, while port conflicts, firewall rules and security groups remain the operator's job.

A bridge network requires the separate standalone template:

```bash
docker compose -f docker-compose.bridge.yml up -d
```

The bridge template publishes only the panel on `127.0.0.1:8080`; public access needs a reverse proxy or a changed binding. Every node needs its own TCP and UDP mappings; the template includes a port-range example. The host and bridge templates cannot be combined.

A release tag is pinned in a `.env` file next to the Compose file:

```dotenv
THREE_M_UI_IMAGE=ghcr.io/kazeyukiro/3m-ui:v1.2.3
```

Replace the example tag with a published one. `latest` follows stable only, while `pre` is for active testing; a fork's image repository matches its release repository.

### Docker upgrade, backup, and restore

Upgrading replaces the image; the host install script does not run inside the container. Pull the new image, then stop the service and back up the persistent directories:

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

Use a different backup filename each time, since `before-upgrade.tar.gz` in the example is overwritten. Certificates and core configuration must live inside those two persistent directories. Record the image tag or digest the backup belongs to; recovery stops the service, points `.env` back at that image and restores the snapshot:

```bash
docker compose stop
docker compose run --rm --no-deps --user 0 --entrypoint sh \
  -v "$PWD/backups:/backup:ro" 3m-ui -c \
  'tar -tzf /backup/before-upgrade.tar.gz >/dev/null &&
   find /etc/3m-ui /var/lib/3m-ui -mindepth 1 -maxdepth 1 -exec rm -rf {} \; &&
   tar -xzf /backup/before-upgrade.tar.gz -C /'
docker compose up -d
```

Back up the current volumes before a restore as well. The command above verifies the archive is readable, then clears both managed directories so stale WAL sidecars cannot mix into the restore. `docker compose down` keeps the volumes; `docker compose down -v` deletes them.

A lost administrator password is reset with:

```bash
docker compose exec 3m-ui /usr/local/bin/3m-ui reset-admin
```

## Maintaining the release set

The pinned Mihomo version, architecture asset names and SHA-256 values live in `distribution/mihomo.env`; changing that file produces a new bundled core and requires a fresh install with compatibility checks. Native and Docker builds share the manifest.

Release and candidate workflows build from tags and refuse to overwrite published versions; rolling `pre` is a separate channel. Images publish to `ghcr.io/<current owner>/<current repo>`; on the first release an administrator must allow public pulls for the package.

Release validation should cover both architectures, first boot, a running core, login and password change, node creation, a live proxy connection, an update that preserves data, and a snapshot restore; a successful compile does not prove a clean server installs.

## Subscription path and port

The optional `server.sub_path` (for example `/sub`) and `server.sub_port` can be set in `/etc/3m-ui/config.yaml`, or through `THREE_M_UI_SUB_PATH` and `THREE_M_UI_SUB_PORT`. The legacy `/api/v1/client/sub/:token` route continues to work.

## Independent core updates

The **Core** page supports manual updates and rollback of official stable and Pre Mihomo builds on Linux amd64 and arm64. The selected version stays in the existing data directory and survives panel upgrades. Validation, recovery and deployment are covered in [Core updates](./core-updates).

## Frontend compression and caching

At startup the panel gzip-compresses embedded text assets once and serves them compressed when the client accepts it. Hashed JS and CSS use `Cache-Control: public, max-age=31536000, immutable`, while HTML and non-hashed assets use `no-cache` with ETags so new deployments are detected. Identity and gzip responses carry separate validators and set `Vary: Accept-Encoding`. No reverse-proxy compression or writable asset directory is needed. Missing `/assets/` paths return an uncached 404 instead of the SPA HTML.

## Frontend stack (panel UI)

The embedded Web UI uses React and Ant Design, with icons from Lucide (`lucide-react`, wrapped in `frontend/src/icons.tsx`). Building the panel binary runs `npm ci` or `npm install` then `npm run build` under `frontend/`.

The overview is a grey canvas with floating cards for resources, traffic and connections, polls roughly every two seconds and separates TCP from UDP. Feature search sits in the sidebar on desktop and the top bar on mobile; Ctrl/Cmd+K opens it. The bundled Mihomo version is pinned in `distribution/mihomo.env` (currently v1.19.36; the bundled stable core supports Naive inbounds from this version).
