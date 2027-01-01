---
title: Troubleshooting
description: 3m-ui · Troubleshooting
---

# Troubleshooting

```bash
systemctl status 3m-ui
journalctl -u 3m-ui -n 100 --no-pager
```

## Common symptoms

- The panel port should be listening and open in the firewall.
- After a password change the new password is required. Changing the password, toggling TOTP and running `reset-admin` rotate `session_version`, so old sessions on other devices fail with `401` and need a fresh login.
- If the browser keeps asking for a login after upgrading: older builds kept the session in `sessionStorage`, the new build uses an `HttpOnly` cookie only; signing in once resolves it.
- Mihomo validation errors surface when listeners are applied: correct the offending fields and apply again.
- A network error during a create or delete, with the list already updated, is expected: the panel writes the database first and applies Mihomo in the background. Refresh the list after a second or two; the save has not failed.
- A full disk usually comes from install snapshots piling up in `/var/lib/3m-ui/backups`. Prune them under Settings → Security & backup or via `POST /system/backups/cleanup`; see [Backup & restore](./backup-restore).
- A rolled-back update is reported by `GET /api/v1/mihomo/update`, which names the failed stage and the error. Before stopping the running core, the updater validates the candidate executable, its version and the current configuration; a failed switch restores the previous binary and running state.
- SSL failures usually come down to ports 80/443, DNS resolution, or an IP/domain mode mismatch.

## Web UI unreachable: SSH rescue

When the web UI is unreachable, because the panel is bound to `127.0.0.1`, the port is wrong or the SSL configuration is broken, `3m-ui reset-config` over SSH restores safe defaults. The panel restarts in plain HTTP mode and settings can be re-applied from the browser.

### Quick rescue (most common)

```bash
sudo 3m-ui reset-config --panel --yes
# stop → clear server.listen + disable SSL → restart in HTTP mode
```

The panel is then reachable at `http://<server-ip>:<port>/`, over HTTP rather than HTTPS; SSL, `public_url` and access profile can be re-applied from the UI. A broken SSL setup does not require reinstalling.

### Scope flags

| Flag | What it resets |
| --- | --- |
| `--panel` *(default)* | `server.listen` is reset to `:<port>` and ACME/SSL is disabled; the port is preserved. |
| `--access` | `public_host`, `access_sni` and `access_alpn` are cleared on all listeners. |
| `--public` | `server.public_url` is cleared, and subscriptions fall back to the request host. |
| `--all` | All three scopes above are applied. |
| `--yes` / `-y` | The interactive `y/N` prompt is skipped, for use in rescue scripts. |

### Interactive menu

```bash
sudo 3m-ui        # open the menu, choose option 16
```

The menu guides through scope selection and confirmation, then stops the service, runs the binary and restarts the panel.

### What it never touches

- Users, listeners, traffic records and credentials are left unchanged.
- The SSL domain and certificate paths are kept; only the `Enabled` flag is cleared, so SSL can be re-enabled from the UI once the underlying problem is fixed.
- The server port is preserved, so an SSH rescue needs no YAML check first.

### Re-enable SSL after rescue

Open the panel over HTTP, go to Settings → Certificates / SSL, fix the underlying problem (wrong domain, unreachable 80/443) and enable SSL again. The domain and certificate files remain in the database, so the switch alone suffices.
