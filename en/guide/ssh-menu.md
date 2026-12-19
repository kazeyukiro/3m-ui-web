---
title: SSH management menu
description: 3m-ui · SSH management menu (acme.sh / language switch / command reference)
---

# SSH management menu

Running `3m-ui` on the server opens the management menu, which is the main rescue entry point when the web panel is unreachable.

```bash
3m-ui            # interactive menu
3m-ui help       # command-line usage
```

The menu is a numbered text interface: a number is entered and confirmed with Enter. The legacy `a` key for uninstall and `0` key for exit remain available, and `q` or `Q` also exits.

## Menu items

| # | Action | # | Action |
|---|--------|---|--------|
| 1 | Install / Repair | 15 | Reset admin password |
| 2 | Update to latest | 16 | Reset-config (SSH rescue) |
| 3 | Update to version | 17 | Healthcheck |
| 4 | Status | 18 | BBR |
| 5 | Start | 19 | Geo update info |
| 6 | Restart | 20 | Firewall hint |
| 7 | Stop | 21 | **SSL certificate helper (acme.sh)** |
| 8 | Enable / Disable autostart | 22 | Backup |
| 9 | Logs | 23 | Update 3m-ui (incl. scripts) |
| 10 | Version | 24 | **Language** |
| 11 | Access info | `a` | Uninstall |
| 12 | Change port | `0` | Exit |
| 13 | Set public_url | | |
| 14 | Paths / subscription port | | |

Menus 2 and 3 ask for confirmation before updating (default no). Menus 5, 6 and 7 report success or failure explicitly after starting, restarting or stopping the service instead of returning silently. Menu 19, **Geo update info**, only points to the Geo database update entry under Settings → Proxy & Geo; the script does not download or update files itself.

## Access info, ports and address validation

- Menu 11, **Access info**, reads the effective SSL settings from the panel database: with SSL enabled it shows the HTTPS listener, the ACME/HTTP listener and the domain, notes that the real listeners are controlled by the panel's SSL settings, and generates an HTTPS access example from the SSL domain when `public_url` is unset.
- With panel SSL enabled, menu 12, **Change port**, refuses the change: `server.port` is only the HTTP fallback port at that point and editing it does not move the real listeners. Adjust them under Settings → SSL in the panel, or disable SSL first and then change the HTTP port.
- Menu 13 validates `public_url` before writing: it must start with `http://` or `https://` and include a host, may carry a port (1–65535) and path, and rejects whitespace, quotes, backslashes, `?`, `#` and userinfo.
- Menu 14 accepts only an empty value, an IP address or a hostname for `listen`; IPv6 must be a bare address without brackets, and ports, schemes or whitespace are rejected.

## SSL certificate helper (acme.sh)

Menu **21** drives [acme.sh](https://github.com/acmesh-official/acme.sh) for issuing, deploying and renewing certificates:

| # | Action |
|---|--------|
| 1 | Install / update acme.sh |
| 2 | **Issue a certificate** (a validation method is chosen first, see below) |
| 3 | Deploy certificate files to `/etc/3m-ui/certs/` and reload the panel |
| 4 | List certificates |
| 5 | **Show certificate details** |
| 6 | Renew one domain |
| 7 | Renew all certificates |
| 8 | Revoke a certificate |
| 9 | Export PFX (Windows / IIS) |
| 10 | Remove a cert from acme.sh |
| 11 | Set the default CA |
| 12 | Print commands (run manually) |
| 13 | Back |

Certificates are written to `/etc/3m-ui/certs/` as `<domain>.key` and `<domain>.crt`.

### Licensing note

Both 3m-ui and acme.sh are licensed under **GPL-3.0**, and 3m-ui nevertheless does not bundle acme.sh source. The menu drives an independently installed acme.sh on the host, by default `~/.acme.sh/acme.sh`, and can install it on demand. acme.sh can therefore be upgraded on its own, and the licences and copyright holders of the two projects stay independent.


If `crontab` / `fcrontab` is unavailable, acme.sh refuses to install by default because it cannot register auto-renewal. The menu explains this and asks for confirmation, then proceeds with `--force` and warns afterwards that certificates will not renew automatically; add your own scheduled job to run `acme.sh --cron` daily. Both the official source and the Gitee mirror behave the same way.

HTTPS for the panel itself continues to use the built-in ACME under Settings → Certificates / SSL. The integration mainly serves certificates for nodes or a reverse proxy.

### Choosing a certificate authority (CA)

Issuing a certificate, menu 2, asks for the CA first:

| Option | `--server` short name | Notes |
|--------|----------------------|-------|
| Let's Encrypt | `letsencrypt` | The most widely used |
| Let's Encrypt (staging) | `letsencrypt_test` | Test endpoint, does not count against rate limits |
| ZeroSSL | `zerossl` | **acme.sh default** |
| SSL.com | `sslcom` | Commercial CA |
| Google Trust Services | `google` | Google's CA |
| Google (staging) | `googletest` | Test endpoint |
| Actalis | `actalis` | Italian CA |

Going back keeps the CA that acme.sh defaults to, ZeroSSL since v3. IP certificates are the exception, since the menu fixes the CA to Let's Encrypt.

ZeroSSL requires an email on the ACME account. On the first ZeroSSL issuance without a saved email, the menu prompts for one and runs `acme.sh --register-account --server zerossl` before continuing; accounts that already have an email are not asked again.

> Buypass ended its certificate service on 2025-10-31, and its ACME endpoint no longer works, so the option has been removed. A Buypass certificate should be reissued from one of the CAs above.

### Validation methods

Menu 2 asks how the challenge should be solved, matching the `--issue` flags of acme.sh:

| Method | Flag | When to use |
|--------|------|-------------|
| standalone | `--standalone` | Port 80 is free; `--httpport` changes the port when a reverse proxy is in front. |
| DNS API | `--dns dns_cf` | Wildcard certificates, or a host without port 80; the API credentials of the provider are exported first. |
| webroot | `--webroot /var/www/html` | An existing site directory, which needs no port. |
| nginx | `--nginx` | acme.sh edits the nginx configuration to solve the challenge. |
| apache | `--apache` | The same, for Apache. |
| TLS-ALPN | `--alpn` | Port 80 is in use but 443 is free; `--tlsport` changes the port. |

The DNS API names, such as `dns_cf`, `dns_ali`, `dns_dp`, `dns_aws`, `dns_gd` and `dns_ovh`, are listed in the [acme.sh dnsapi wiki](https://github.com/acmesh-official/acme.sh/wiki/dnsapi).

### Prerequisites for standalone and TLS-ALPN

standalone and TLS-ALPN use acme.sh's built-in challenge server, which depends on socat or python (python, python2 or python3). With neither present, acme.sh registers the account first and only fails at the challenge stage. The menu checks beforehand and, when neither is found, explains the requirement and prints the install command:

```bash
# Debian / Ubuntu
apt install -y socat
# RHEL / CentOS
dnf install -y socat
# Arch
pacman -S socat
```

python3 can be installed instead of socat.

### IP certificates

acme.sh can issue a certificate for an IP address: the address is entered at the "Domain or IP address" prompt and becomes `-d 1.2.3.4`, as described in [wiki/ipcert](https://github.com/acmesh-official/acme.sh/wiki/ipcert).

**Restriction (RFC 8738):** an IP identifier cannot be validated over DNS, only through http-01 or tls-alpn-01. The standalone, webroot, nginx, apache and TLS-ALPN methods are therefore available. When an IP has been entered and the DNS API method is selected, the menu refuses immediately rather than collecting API credentials that the CA would reject.

Let's Encrypt is currently the only CA that issues IP certificates, and only under the `shortlived` profile of about six days. The menu fixes the CA to Let's Encrypt and adds `--certificate-profile shortlived --days 3`; selecting another CA stops before issuance with an explanatory message.

### Advanced options

During issuance the menu asks for the following optional values, each of which is skipped by pressing Enter:

| Option | Flag | Notes |
|--------|------|-------|
| Staging server | Switches the test endpoint | Selecting it switches the server to the matching staging endpoint (Let's Encrypt or Google); CAs without a staging endpoint are refused so a production certificate is never issued by mistake. |
| Key length | `-k` | `2048` / `3072` / `4096` / `8192` / `ec-384` / `ec-521`; `ec-256` warns first and asks for confirmation |
| DNS propagation wait | `--dnssleep` | Additional seconds to wait; acme.sh already polls through DoH by default. |
| Renew-before days | `--days` | Defaults to 30, and to 3 for IP certificates. A negative value counts back from notAfter. |
| Debug level | `--debug 0-3` | Enabled for troubleshooting. |
| OCSP Must-Staple | `--ocsp-must-staple` | Requires stapling support on the server. |
| Preferred chain | `--preferred-chain` | e.g. `ISRG Root X1` |
| EAB credentials | `--eab-kid` / `--eab-hmac-key` | Required by some CAs, and both values must be supplied. |

Invalid values, such as `-k 1024`, `--debug 9` or an incomplete EAB pair, are rejected immediately rather than passed to acme.sh.

Since acme.sh 3.1.8, `ec-256` is no longer recommended and is refused without `--force`. After the value is selected, the menu explains why and asks for a second confirmation; on confirmation it appends `--force`. An existing `ec-256` certificate is moved to an `ec-384` key when it is renewed. Other key lengths are passed through unchanged.

acme.sh stores ECC certificates under `<domain>_ecc`, and the menu adds `--ecc` automatically when renewing, deploying, revoking or exporting, so the two kinds need not be distinguished.

### Certificate management

| Action | Actual command | Notes |
|--------|----------------|-------|
| Renew all | `--renew-all` | Stops at the first error when `-se` is given. |
| Revoke | `--revoke` | An optional reason from 0 to 10; revocation is irreversible and takes effect immediately. |
| Export PFX | `--to-pkcs12` | A password is required and passed with `--password` for Windows and IIS; when left empty, openssl prompts interactively and fails. |
| Remove | `--remove` | Removes it from the acme.sh list without revoking, then asks whether to delete the leftover key and certificate files so the same domain can be issued cleanly again. |
| Set default CA | `--set-default-ca --server <CA>` | Saved in the configuration, so later commands need no `--server`. |

### Showing certificate details

Menu 5 prints the subject, the issuer and the validity window, and warns when the certificate expires within 30 days. The file is read with `openssl x509`, and a missing openssl binary is reported. If the certificate has been deployed to `/etc/3m-ui/certs/`, viewing it does not require acme.sh to be installed; the acme.sh store is only consulted when the panel copy is missing. The menu then offers the certificate material itself:

| Option | Notes |
|--------|-------|
| Certificate PEM | Prints the complete certificate in PEM form. |
| Public key PEM | Extracts the public key with `openssl x509 -pubkey`. |
| Private key PEM | Prints the private key, after a warning and a confirmation that defaults to no. |

A private key is printed in full and may remain in the terminal scrollback or in logs, so it is never shown without confirmation.

The private key is looked up in the order in which acme.sh stores it: first the copy deployed into the panel, then `<domain>/` for RSA and `<domain>_ecc/` for ECC, the default type of acme.sh. Wildcards, IP addresses and IDN names are kept verbatim in the directory name, so every certificate type resolves; the domain has to be entered exactly as it was issued, including letter case.

### Install source

The first install asks for an email and then where to fetch acme.sh from; going back at the source picker cancels immediately without claiming an installation has started:

| Option | Notes |
|--------|-------|
| Official `get.acme.sh` | The default when the network works. |
| Gitee mirror | **Recommended for servers in mainland China**, since the GitHub archive often times out; acme.sh itself prints its Install-in-China hint. |

When acme.sh is already installed, the menu upgrades it directly (`--upgrade`) without asking for an email or a source.

### Automatic renewal

acme.sh renews certificates through crontab. When `crontab` is missing, the installation is refused, and the menu then offers to continue with `--force`; certificates are not renewed automatically in that case, and a daily cron job running `acme.sh --cron` has to be added. Installing cron beforehand is recommended:

```bash
# Debian / Ubuntu
apt install -y cron
# RHEL / CentOS
yum install -y cronie
```

## Language switch

The menu uses two separate string tables, Chinese and English, rather than a single combined line.

```bash
3m-ui lang           # show the current language
3m-ui lang zh        # Chinese
3m-ui lang en        # English
3m-ui lang auto      # ignore the saved value and re-detect from the locale
```

**24. Language** in the menu selects the language as well, and a single run can be overridden:

```bash
THREE_M_UI_LANG=en 3m-ui
```

The order of precedence is the environment variable, then the saved setting, then automatic detection from the locale. `THREE_M_UI_LANG=auto` or `3m-ui lang auto` ignores the saved setting and re-detects from `LC_ALL`, `LC_MESSAGES` and `LANG`: `zh*` selects Chinese, `en*` selects English, and an unset or unrecognised locale falls back to Chinese. The setting is stored in `/etc/3m-ui/menu.conf` and is never written to `config.yaml`, which belongs to the panel binary.

## Non-interactive commands

The subcommands are unchanged and can be used from scripts and cron:

```bash
3m-ui status | start | restart | stop | enable | disable
3m-ui logs [-f] | version | healthcheck
3m-ui backup | restore <snapshot.tar.gz>
3m-ui reset-admin
3m-ui reset-config --panel --yes     # reset listen/SSL, serve over HTTP after restart
3m-ui reset-config --all --yes       # full reset (incl. public_url)
3m-ui update [vX.Y.Z|pre] | channel stable|pre [--update]
```

::: tip Notes
- Firewall ports are opened only after confirmation, so an accidental keypress cannot widen the public exposure.
- When a faulty panel configuration makes the web UI unreachable, **16. Reset-config (SSH rescue)** returns the panel to HTTP.
:::
