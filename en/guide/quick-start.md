---
title: Quick start
description: 3m-ui · Quick start
---

# Quick start

The dashboard reports host resources together with the CPU and memory consumed by the **panel** and the **Mihomo core** process.

1. Install with the one-click script on a clean Linux host.
2. Open the panel and sign in with the credentials printed by the installer.
3. Change the admin password when prompted.
4. In **Inbounds**, choose **One-click node** and pick a type; the panel then creates the inbound, a dedicated account and the subscription link. **Quick create** covers the case where only a protocol and a name are needed. A save returns once the database write has completed, and Mihomo reloads in the background shortly afterwards.
5. Copy the subscription link from the result dialog and import it into a client. Accounts under Users are needed only when several users or traffic limits are involved.

Detailed procedures are given in [Install](/en/guide/install) and [Listeners](/en/guide/listeners).
