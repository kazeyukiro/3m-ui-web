---
title: Backup & restore
description: 3m-ui · Backup & restore
---

# Backup & restore

## Panel backup & restore

**Settings → Security & backup → Download backup** exports a zip archive containing the SQLite database, a Mihomo configuration snapshot and metadata. **Restore backup** accepts such an archive or a raw `.db` file.

After a successful upload the panel exits with `os.Exit(0)`, and `Restart=always` in the systemd unit starts it again with the new database. The page polls `/api/v1/health` and reloads once the panel reports healthy, so no restart over SSH is required.

Before the database file is replaced, its SQLite magic header (`"SQLite format 3\0"`) is validated, so corrupt or unrelated uploads are rejected with HTTP **400** rather than 500. Stale `-journal`, `-wal` and `-shm` sidecars are removed so that an older state cannot be restored inadvertently.

::: danger Backup and restore
- A backup can contain keys, bot tokens and 2FA secrets, and should be treated as a confidential file.
- The panel restarts itself after a restore, so logging in again should wait until it has come back.
- Online backups use SQLite `VACUUM INTO`, which produces a self-contained and consistent snapshot without freezing writes; a full-machine restore should nevertheless begin with a CLI snapshot.
:::

## On-disk install snapshots

`3m-ui update` and the install scripts write tarballs to:

```
/var/lib/3m-ui/backups/

```

The directory can grow to several gigabytes. **Settings → Security & backup** lists the snapshots with their total size, where each can be handled as follows:

- a single snapshot can be deleted;
- a cleanup run can keep the newest *N* entries, delete entries older than *D* days, or both.

When both `keep` and `older_than_days` are set, the newest `keep` entries are preserved even if they exceed the age threshold, and age-based deletion applies only to entries outside that window. A set of backups that all exceed the threshold therefore cannot be removed in full.

### API

```
# List on-disk backups
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/backups

# Cleanup: keep last 3, also drop anything older than 7 days
# (both rules apply; the newest 3 survive even when older than 7 days)
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"keep":3,"older_than_days":7}' \
  https://panel.example.com/api/v1/system/backups/cleanup

# Delete one by name
curl -X DELETE -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/backups/20260920T152614Z-100903.tar.gz

# Restart panel after config changes (no SSH needed)
curl -X POST -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/restart
```

A full machine restore additionally requires `/etc/3m-ui`, `listener-certs/` and `mihomo/`.

## CLI

```bash
3m-ui backup
3m-ui restore <snapshot.tar.gz>
```
