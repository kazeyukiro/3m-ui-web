---
title: Core updates
---

# Core updates

An official stable or pre-release Mihomo build can be selected under **Core → Mihomo updates**, and **Restore previous version** rolls back to the saved binary. Both actions are independent of updating the panel program itself. Checking for a new build does not install it; installation is confirmed manually.

The updater queries approximately the latest 30 GitHub Releases and skips drafts as well as assets without a SHA-256 digest. Full installs support the **amd64** and **arm64** Linux architectures.

## Channels

- Stable, the default install and update channel, which matches the version pinned in the panel release notes.
- Pre-release, which has to be selected explicitly; see [Pre-release channel](./dev-channel).

## Behaviour

- Builds are downloaded only from official Mihomo Release assets and verified against their digest.
- The previous binary is kept available for rollback before a new core is installed.
- After the core has been replaced, run **Generate → Validate → Apply** again to confirm that it starts.
- Outbound HTTPS access to GitHub, or to a mirror, is required.

## Relationship to panel updates

- `3m-ui update` and the one-click installer update the panel together with its bundled core policy.
- **Core update** inside the panel replaces only the Mihomo binary.

The two operations are not interchangeable. When something breaks, restore the previous core first, or reinstall a known-good release bundle.

::: tip Safety advice
- Stable is preferable unless the deployment is meant for testing.
- Back up the data directory before a major upgrade.
- If the core fails to start, roll back to the previous binary or reinstall the last working release.
:::

## Related

- [Install & upgrade](./install)
- [Core overview](./core)
