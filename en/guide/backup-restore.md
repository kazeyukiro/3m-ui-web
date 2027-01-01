---
title: Backup & restore
description: 3m-ui · Backup & restore
---

# Backup & restore

## Panel backup & restore

**Settings → Security & backup → Download backup** exports a zip with the SQLite database, a Mihomo configuration snapshot and metadata. **Restore backup** accepts that archive or a raw `.db` file.

After a successful upload the panel exits (`os.Exit(0)`) and systemd's `Restart=always` restarts it with the new database. The page polls `/api/v1/health` and reloads once the panel reports healthy, so no restart over SSH is needed.

Before the database file is replaced, its SQLite magic header (`"SQLite format 3\0"`) is validated, so corrupt or unrelated uploads are rejected with HTTP 400, not 500. Stale `-journal`, `-wal` and `-shm` sidecars are removed so an older state cannot be restored inadvertently.

::: danger Backup and restore
- A backup can contain keys, bot tokens and 2FA secrets, and should be kept confidential.
- The panel restarts itself after a restore; wait until it is back before logging in again.
- Online backups use SQLite `VACUUM INTO`, producing a self-contained, consistent snapshot without freezing writes; a full-machine restore should still begin with a CLI snapshot.
:::

## On-disk install snapshots

`3m-ui update` and the install scripts write tarballs to:

```
/var/lib/3m-ui/backups/

```

The directory can grow to several gigabytes. **Settings → Security & backup** lists the snapshots and their total size, with these actions:

- a single snapshot can be deleted;
- a cleanup run can keep the newest *N* entries, delete entries older than *D* days, or both.

When both `keep` and `older_than_days` are set, the newest `keep` entries survive even beyond the age threshold, and age-based deletion applies only outside that window. Backups that all exceed the threshold are therefore never removed in full.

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

A full machine restore also needs `/etc/3m-ui`, `listener-certs/` and `mihomo/`.

## CLI

```bash
3m-ui backup
3m-ui restore <snapshot.tar.gz>
```
