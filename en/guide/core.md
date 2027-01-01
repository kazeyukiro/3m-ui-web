---
title: Core
description: 3m-ui · Core
---

# Core

3m-ui manages a pinned **Mihomo** binary. Start, stop, restart and update it from the **Core** page, or through `systemctl` and the `3m-ui` commands.

- Full install packages and Docker images include the pinned core; advanced installations with the panel binary alone need a compatible core from the operator.
- The panel API may be briefly unreachable while the core reloads. Node and user changes are usually already in the database, so a refresh is enough.

## Runtime logs

The **Logs** page has two tabs, backed by different APIs:

| Tab | API | Content |
|-----|-----|---------|
| **Mihomo core** | `GET /api/v1/mihomo/logs` | Core process stdout and stderr, held in an in-memory ring buffer. |
| **Panel process** | `GET /api/v1/system/panel-logs` | Panel `log` output for ACME, startup and errors, prefixed with `[panel]`. |

An admin JWT is required; the two streams are not merged.

## Updating the Mihomo core

**Core → Mihomo updates** selects an official stable or Pre release, and **Restore previous version** returns to the saved binary. Core updates are independent of panel updates and are manual; checking for releases never installs one. The updater queries the 30 most recent GitHub releases, excluding drafts and artifacts without a SHA-256 digest; Linux amd64 (baseline v1) and arm64 are supported.

Downloads come only from `MetaCubeX/mihomo` on GitHub. Each asset is verified against its GitHub-provided SHA-256 digest, its executable version is checked, and its configuration is tested against the current one. All of this happens before the existing core is stopped. Downloads are limited to 64 MiB compressed and 128 MiB decompressed, with timeouts on the request and the validation.

For a running core, the updater verifies the current listeners, stops the old process, starts the candidate, then verifies the new process and the known local listening sockets; a failed switch restores the previous executable and running state. A stopped core stays stopped after installation, with only the executable and configuration validated. Updates do not test public connectivity, firewall rules or protocol handshakes, and local socket inspection does not cover unsupported listener transports. An older release may reject unknown configuration fields, and validation then rejects the update before a running core is stopped. See [Core updates](./core-updates).

## Persistent selection and recovery

The bundled `mihomo.binary` remains an immutable fallback. Managed binaries are stored in `cores/` beside `config.yaml`, normally `/var/lib/3m-ui/mihomo/cores/`. The directory contains:

- `mihomo-<sha256>`, the executables of the active and previous versions;
- `selection.json`, schema 1, with the version and checksum records for both;
- `job.json`, the most recent update result or interrupted job;
- `update.lock`, an advisory exclusive lock used by updates and deployment tooling.

The bundled core is copied into this directory before the first switch, so the previous version survives later panel and image upgrades. The selected version is written atomically and only after validation and runtime checks succeed; a restart during an unfinished switch selects the previously committed version. A corrupted or missing selected binary is reported, not silently replaced by the version bundled with the image, and damaged selection metadata is recovered by restoring the directory from backup.

The standard Docker data volume includes this directory, so no Docker socket, root permission or writable image filesystem is needed; keep the volume when recreating containers. Native installations must keep the directory writable and executable for the panel service, which the supplied systemd unit already permits; a `noexec` data mount prevents core updates. Do not share a data directory between panel instances.

Panel upgrades must support selection schema 1 and preserve the selected binary; `distribution/core-update.json` declares that storage contract for deployment tools. Before replacing a panel, a deployment tool can hold `flock(LOCK_EX)` on `cores/update.lock` across its backup, switch and runtime checks, during which the in-panel updater reports a conflict. Back up the whole core configuration directory, including both binaries and the selection metadata, and verify the active core version and local listener states after deployment, separately from the panel HTTP health check.

## API

All endpoints require the existing administrator authentication.

| Method | Endpoint | Result |
| --- | --- | --- |
| GET | `/api/v1/mihomo/releases` | Recent stable and Pre releases with usable platform artifacts and release notes |
| GET | `/api/v1/mihomo/update` | Capability, persistence and rollback state, and the latest job |
| POST | `/api/v1/mihomo/update` | JSON `{"version":"v1.19.31"}`; returns HTTP 202 with the accepted job |
| POST | `/api/v1/mihomo/update/rollback` | Returns HTTP 202 with a job that restores the previous version |

POST takes a version only, never an arbitrary download URL or executable path; a concurrent update or deployment lock returns HTTP 409. Poll GET `/mihomo/update` until the job reports `succeeded` or `failed`; closing the page does not cancel it. A failed job reports the failure stage, error and `rolled_back` result. Start, stop, restart and configuration changes are rejected during an update so queued actions cannot apply after the switch. Committed user and listener-binding changes are reconciled after an update, successful or not, from the latest database; their API response may still report the temporary busy error. A manual rollback needs no healthy core: the saved target is validated and its listeners checked after start.

## Official Pre builds

The dropdown labels the official `Prerelease-Alpha` channel as Pre and shows the concrete `alpha-<commit>` build. Stable stays the default and Pre needs an explicit selection; other prerelease channels and alternative Go builds are excluded. Release lists are cached for one minute. Installation resolves the rolling tag again and rejects a changed build rather than silently installing another; the archive checksum and executable version must match the resolved metadata. The selected build and its content hash are persisted, so restart and rollback retain that exact executable even after the upstream Pre release changes.

POST accepts the displayed build, for example `{"version":"alpha-dca26db"}`, rather than the rolling tag. When the build has been replaced, the release list has to be refreshed. A Pre version may reject an existing configuration, and the usual validation and recovery checks apply to switches between stable and Pre as well.

## Custom core path

`THREE_M_UI_MIHOMO_BINARY=/absolute/path/to/mihomo` selects an external core. Compatibility and backups then become the operator's responsibility; a full release package only guarantees the version listed in its manifest.
