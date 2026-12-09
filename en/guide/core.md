---
title: Core
description: 3m-ui · Core
---

# Core

3m-ui manages a pinned **Mihomo** binary, which is started, stopped, restarted and updated from the **Core** page or through `systemctl` and the `3m-ui` commands.

- Full install packages and Docker images include the pinned core. Only advanced installations that use the panel binary alone require a compatible core supplied by the operator.
- The panel API may be briefly unreachable while the core reloads. Nodes and users are usually already written to the database at that point, so waiting and refreshing is sufficient.

## Runtime logs

The **Logs** page has two tabs, backed by different APIs:

| Tab | API | Content |
|-----|-----|---------|
| **Mihomo core** | `GET /api/v1/mihomo/logs` | Core process stdout and stderr, held in an in-memory ring buffer. |
| **Panel process** | `GET /api/v1/system/panel-logs` | Panel `log` output for ACME, startup and errors, prefixed with `[panel]`. |

An admin JWT is required, and the two streams are not merged into a single endpoint.

## Updating the Mihomo core

**Core → Mihomo updates** selects an official stable or Pre release, and **Restore previous version** returns to the saved binary. Mihomo is updated independently of the panel. Updates are manual, and checking for releases never installs one. The 30 most recent GitHub releases are queried, with drafts and artifacts without a SHA-256 digest excluded. Linux **amd64**, on baseline v1, and **arm64** are supported.

Downloads come only from `MetaCubeX/mihomo` on GitHub. Each release asset is verified against its GitHub-provided SHA-256 digest, its executable version is checked, and its configuration is tested against the current configuration. All of this happens before the existing core is stopped. Downloads are limited to 64 MiB compressed and 128 MiB decompressed, with timeouts on the request and the validation.

For a running core, the updater verifies the existing listeners, stops the old process, starts the candidate and then verifies the new process together with the known local listening sockets. A failed switch restores the previous executable and running state. When the core was stopped, it remains stopped after installation, and only the executable and its configuration are validated. Public connectivity, firewall rules and protocol handshakes are not tested by an update, and local socket inspection does not cover unsupported listener transports. An older release may reject configuration fields it does not know, in which case validation rejects the update before the running core is stopped. See also [Core updates](./core-updates).

## Persistent selection and recovery

The bundled `mihomo.binary` remains an immutable fallback. Managed binaries are stored in `cores/` beside `config.yaml`, normally `/var/lib/3m-ui/mihomo/cores/`. The directory contains:

- `mihomo-<sha256>`, the executables of the active and previous versions;
- `selection.json`, schema 1, with the version and checksum records for both;
- `job.json`, the most recent update result or interrupted job;
- `update.lock`, an advisory exclusive lock used by updates and deployment tooling.

The initial bundled core is copied into this directory before the first switch, so the previous version survives later panel and image upgrades. The selected version is recorded atomically, and only after validation and runtime checks have succeeded; a restart during an unfinished switch therefore selects the previously committed version. A corrupted or missing selected binary is reported rather than silently replaced by the version bundled with the image, and the directory can be restored from a backup to recover damaged selection metadata.

The standard Docker data volume already includes this directory, so no Docker socket, root permission or writable image filesystem is needed. The volume should be preserved when containers are recreated. Native installations must keep the directory writable and executable for the panel service, and the supplied systemd unit already allows writes in the data directory; a `noexec` data mount prevents core updates. A data directory should not be shared between several panel instances.

Panel upgrades must support selection schema 1 and preserve the selected binary. `distribution/core-update.json` declares the storage contract for deployment tools. Before a panel is replaced, a deployment tool can hold `flock(LOCK_EX)` on `cores/update.lock` across its backup, switch and runtime checks, during which the in-panel updater reports a conflict. The entire core configuration directory, including both binaries and the selection metadata, should be backed up. The active core version and the local listener states should be verified after deployment, separately from the HTTP health check of the panel.

## API

All endpoints require the existing administrator authentication.

| Method | Endpoint | Result |
| --- | --- | --- |
| GET | `/api/v1/mihomo/releases` | Recent stable and Pre releases with usable platform artifacts and release notes |
| GET | `/api/v1/mihomo/update` | Capability, persistence and rollback state, and the latest job |
| POST | `/api/v1/mihomo/update` | JSON `{"version":"v1.19.31"}`; returns HTTP 202 with the accepted job |
| POST | `/api/v1/mihomo/update/rollback` | Returns HTTP 202 with a job restoring the previous version |

POST accepts a version only, never an arbitrary download URL or executable path. A concurrent update, or a deployment lock, returns HTTP 409. GET `/mihomo/update` is polled until the job reports `succeeded` or `failed`, and closing the page does not cancel it. A failed job reports its failure stage, the error and the `rolled_back` result. Start, stop, restart and configuration changes are rejected during an update, so a queued action cannot be applied unexpectedly once the switch completes. User and listener-binding changes that have already been committed are reconciled after an update, whether it succeeds or fails, by generating fresh configuration from the latest database; their API response may still report the temporary busy error. A manual rollback does not require a healthy core: the saved target is validated, and its listeners are checked after it has started.

## Official Pre builds

The dropdown labels the official `Prerelease-Alpha` channel as **Pre** and shows the concrete `alpha-<commit>` build. Stable remains the default, and Pre requires an explicit selection. Other prerelease channels and alternative Go builds are excluded, and release lists are cached for one minute. Installation resolves the rolling tag again and rejects a changed build rather than installing a different one silently. The archive checksum and the executable version must match the resolved metadata. The selected build and its content hash are persisted, so restart and rollback retain that exact executable even after the upstream Pre release has changed.

POST accepts the displayed build, for example `{"version":"alpha-dca26db"}`, rather than the rolling tag. When the build has been replaced, the release list has to be refreshed. A Pre version may reject an existing configuration, and the usual validation and recovery checks apply to switches between stable and Pre as well.

## Custom core path

`THREE_M_UI_MIHOMO_BINARY=/absolute/path/to/mihomo` selects an external core. Compatibility and backups then become the operator's responsibility; a full release package only guarantees the version listed in its manifest.
