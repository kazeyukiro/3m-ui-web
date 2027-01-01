---
title: Core updates
---

# Core updates

An official stable or pre-release Mihomo build is selected under **Core → Mihomo updates**; **Restore previous version** returns to the saved binary. Core updates are independent of panel updates, and checking for a new build installs nothing; installation is confirmed manually.

The updater queries roughly the 30 latest GitHub Releases, skipping drafts and assets without a SHA-256 digest. Full installs support Linux amd64 and arm64.

## Channels

- Stable, the default install and update channel, matching the pinned version in the panel release notes.
- Pre-release, selected explicitly; see [Pre-release channel](./dev-channel).

## Behaviour

- Builds are downloaded only from official Mihomo Release assets and verified against their digest.
- The previous binary is kept for rollback before a new core is installed.
- After replacing the core, run **Generate → Validate → Apply** again to confirm that it starts.
- Outbound HTTPS access to GitHub or a mirror is required.

## Relationship to panel updates

- `3m-ui update` and the one-click installer update the panel and its bundled core policy.
- **Core update** in the panel replaces only the Mihomo binary.

The two are not interchangeable. When something breaks, restore the previous core first, or reinstall a known-good release bundle.

::: tip Safety advice
- Stable is preferable outside test deployments.
- Back up the data directory before a major upgrade.
- If the core fails to start, roll back to the previous binary or reinstall the last working release.
:::

## Related

- [Install & upgrade](./install)
- [Core overview](./core)
