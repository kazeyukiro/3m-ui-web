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

- The panel port should be listening and not blocked by a firewall.
- After a password change the new password is required. Changing the password, enabling or disabling TOTP and running `reset-admin` all rotate `session_version`, so old sessions on other devices fail with `401` and need a fresh login.
- If the browser keeps asking for a login after upgrading: older builds kept the session in `sessionStorage`, while the new build uses an `HttpOnly` cookie only; signing in once resolves it.
- Mihomo configuration validation errors surface when listeners are applied. The offending fields have to be corrected and the configuration applied again.
- A network error during a create or delete, with the list already updated, is expected: the panel writes to the database first and applies Mihomo in the background. Refreshing the list after a second or two shows the final state, and the save has not failed.
- A full disk usually comes from install snapshots accumulating in `/var/lib/3m-ui/backups`. They are pruned from **Settings → Security & backup**, or through `POST /system/backups/cleanup`; see [Backup & restore](./backup-restore).
- An update that rolled back is reported by `GET /api/v1/mihomo/update`, which names the failed stage and the error. Before the running core is stopped, the updater validates the candidate executable, its version and the current configuration; a failed switch restores the previous binary and running state.
- SSL failures generally reduce to ports 80 and 443, DNS resolution, or a mismatch between IP mode and domain mode.

## Web UI unreachable: SSH rescue

When access to the web UI has been lost, for example because the panel is bound to `127.0.0.1`, the port is wrong or the SSL configuration is broken, `3m-ui reset-config` over SSH restores safe defaults. The panel restarts in plain HTTP mode, after which settings can be re-applied from the browser.

### Quick rescue (most common)

```bash
sudo 3m-ui reset-config --panel --yes
# stop → clear server.listen + disable SSL → restart in HTTP mode
```

The panel is then reachable at `http://<server-ip>:<port>/`, over HTTP rather than HTTPS, and the SSL, `public_url` and access profile settings can be re-applied from the UI. A broken SSL setup does not require reinstalling the system.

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

The menu guides through scope selection and confirmation, then stops the service, runs the binary and restarts the panel automatically.

### What it never touches

- Users, listeners, traffic records and credentials are left unchanged.
- The SSL domain and certificate paths are kept; only the `Enabled` flag is cleared, so SSL can be re-enabled from the UI once the underlying problem is fixed.
- The server port is preserved, so a rescue over SSH does not require reading the YAML first.

### Re-enable SSL after rescue

Open the panel over HTTP, go to **Settings → Certificates / SSL**, resolve the underlying problem, such as a wrong domain or unreachable ports 80 and 443, and enable SSL again. The domain and certificate files remain in the database, so the switch alone is sufficient.
