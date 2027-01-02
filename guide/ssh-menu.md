---
title: SSH 管理菜单
description: 3m-ui · SSH 管理菜单（acme.sh 证书 / 语言切换 / 命令参考）
---

# SSH 管理菜单

在服务器上执行 `3m-ui` 打开管理菜单；面板无法访问时，这是最常用的救援入口。

```bash
3m-ui            # 交互式菜单
3m-ui help       # 命令行用法
```

菜单为编号文本界面，输入数字后回车执行。原有 `a`（卸载）与 `0`（退出）继续可用；`q` 或 `Q` 也可退出。

## 菜单项

| 编号 | 功能 | 编号 | 功能 |
|------|------|------|------|
| 1 | 安装 / 修复 | 15 | 重置管理员密码 |
| 2 | 更新到最新 | 16 | SSH 救援重置面板配置 |
| 3 | 更新到指定版本 | 17 | 健康检查 |
| 4 | 运行状态 | 18 | BBR |
| 5 | 启动 | 19 | Geo 更新说明 |
| 6 | 重启 | 20 | 防火墙放行提示 |
| 7 | 停止 | 21 | **SSL 证书助手（acme.sh）** |
| 8 | 开机自启 开/关 | 22 | 备份 |
| 9 | 日志 | 23 | 更新 3m-ui（含管理脚本） |
| 10 | 版本 | 24 | **语言 / Language** |
| 11 | 访问信息 / URI | `a` | 卸载 |
| 12 | 修改面板端口 | `0` | 退出 |
| 13 | 设置 public_url | | |
| 14 | 路径 / 订阅端口 | | |

菜单 2、3 更新前要求确认（默认否）。菜单 5、6、7 在启动、重启或停止后明确显示成功或失败，不再静默返回。菜单 19「Geo 更新说明」只给出 Geo 数据库更新入口（系统设置 → 反代与 Geo），不在脚本中下载或更新。

## 访问信息、端口与地址校验

- 菜单 11「访问信息 / URI」读取数据库中的 SSL 配置：启用 SSL 时显示 HTTPS 监听、ACME/HTTP 监听与域名，并提示实际监听由面板 SSL 设置控制；未设置 `public_url` 时按 SSL 域名生成示例。
- 启用面板 SSL 后，菜单 12「修改面板端口」拒绝修改：`server.port` 只是 HTTP 回退端口，修改不改变实际监听。请在面板「系统设置 → SSL」调整，或先关闭 SSL 再改 HTTP 端口。
- 菜单 13 校验 `public_url`：必须以 `http://` 或 `https://` 开头、含主机名，可带端口（1–65535）与路径；不接受空白、引号、反斜杠、`?`、`#` 或 userinfo。
- 菜单 14 校验 `listen`：只接受空值、IP 或主机名；IPv6 用裸地址（不带方括号），不接受端口、协议、空白等字符。

## SSL 证书助手（acme.sh）

菜单 21 调用 [acme.sh](https://github.com/acmesh-official/acme.sh)，用于申请、部署与续期证书：

| # | 功能 |
|---|------|
| 1 | 安装 / 更新 acme.sh |
| 2 | **申请证书**（先选验证方式，见下） |
| 3 | 部署证书文件到 `/etc/3m-ui/certs/` 并重载面板 |
| 4 | 证书列表 |
| 5 | **查看证书详情** |
| 6 | 续期指定域名 |
| 7 | 续期全部证书 |
| 8 | 吊销证书 |
| 9 | 导出 PFX（Windows / IIS） |
| 10 | 从 acme.sh 移除证书 |
| 11 | 设置默认 CA |
| 12 | 打印命令（供手动执行） |
| 13 | 返回 |

证书安装目录为 `/etc/3m-ui/certs/`，文件名 `域名.key`、`域名.crt`。

### 关于许可证

3m-ui 与 acme.sh 均采用 GPL-3.0。3m-ui 不内置 acme.sh 源码，而是在菜单中驱动机器上独立安装的 acme.sh（默认 `~/.acme.sh/acme.sh`），需要时代为安装。acme.sh 因此可独立升级，两者版权与许可证各自独立。


若系统没有 `crontab` 或 `fcrontab`，acme.sh 因无法配置自动续期而默认拒绝安装。菜单先说明原因并请求确认，确认后以 `--force` 继续，完成后提醒证书不会自动续期；此时需自行添加定时任务，每天调用 `acme.sh --cron`。官方与 Gitee 镜像行为一致。

面板自身的 HTTPS 建议用「系统设置 → 证书 / SSL」中的内置 ACME；此集成主要用于为节点或反向代理签发证书。

### 选择证书颁发机构（CA）

申请证书（菜单 2）需先选择 CA：

| 选项 | `--server` 短名 | 说明 |
|------|----------------|------|
| Let's Encrypt | `letsencrypt` | 使用最广泛。 |
| Let's Encrypt (staging) | `letsencrypt_test` | 测试端点，不占用正式签发额度。 |
| ZeroSSL | `zerossl` | acme.sh 的默认 CA。 |
| SSL.com | `sslcom` | 商业 CA。 |
| Google Trust Services | `google` | Google 运营的 CA。 |
| Google (staging) | `googletest` | 测试端点。 |
| Actalis | `actalis` | 意大利的 CA。 |

选择「返回」沿用 acme.sh 默认 CA，v3 起为 ZeroSSL。IP 证书例外，菜单固定用 Let's Encrypt。

ZeroSSL 要求 ACME 账户绑定邮箱。首次选择且无邮箱时，菜单提示输入并执行 `acme.sh --register-account --server zerossl`，注册成功后继续申请；已保存邮箱的账户不再询问。

> Buypass 已于 2025-10-31 终止证书服务，ACME 端点不可用，菜单已移除该选项。旧证书需改用上表中的 CA 重新签发。

### 验证方式

菜单 2 先选验证方式，对应 `--issue` 参数：

| 方式 | 参数 | 适用 |
|------|------|------|
| standalone | `--standalone` | 要求 80 端口空闲；前置反向代理时可用 `--httpport` 改监听端口。 |
| DNS API | `--dns dns_cf` | 用于通配符证书或 80 端口不可用；需先导出对应服务商的 API 凭据。 |
| webroot | `--webroot /var/www/html` | 已有站点目录，不占用端口。 |
| nginx | `--nginx` | 由 acme.sh 自动修改 nginx 配置验证。 |
| apache | `--apache` | 同 nginx，用于 Apache。 |
| TLS-ALPN | `--alpn` | 80 端口被占用但 443 可用，可用 `--tlsport` 改端口。 |

各服务商 DNS API 名称（如 `dns_cf`、`dns_ali`、`dns_dp`、`dns_aws`、`dns_gd`、`dns_ovh`）见 [acme.sh dnsapi 列表](https://github.com/acmesh-official/acme.sh/wiki/dnsapi)。

### standalone 与 TLS-ALPN 的前置依赖

standalone 与 TLS-ALPN 由 acme.sh 自带的临时服务验证，依赖 socat 或 python（python、python2、python3 均可）。两者均无时，acme.sh 先完成账号注册，到验证阶段才报错退出。菜单在签发前检查，缺失时说明原因并给出安装命令：

```bash
# Debian / Ubuntu
apt install -y socat
# RHEL / CentOS
dnf install -y socat
# Arch
pacman -S socat
```

也可安装 python3 代替 socat。

### IP 证书

acme.sh 可为 IP 签发证书：将 IP 填入「域名或 IP 地址」输入框，对应 `-d 1.2.3.4`，见 [wiki/ipcert](https://github.com/acmesh-official/acme.sh/wiki/ipcert)。

限制（RFC 8738）：IP 标识符不能通过 DNS 验证，只能用 http-01 或 tls-alpn-01，因此可用 standalone、webroot、nginx、apache 与 TLS-ALPN。输入为 IP 却选择 DNS API 时菜单直接拒绝并提示，不会等到填完 API 凭据后在 CA 端失败。

IP 证书目前仅 Let's Encrypt 可签发，必须使用 `shortlived` 配置，有效期约 6 天。菜单将 CA 固定为 Let's Encrypt，并补上 `--certificate-profile shortlived --days 3`；选择其他 CA 时在申请前提示并退出。

### 高级选项

申请时逐项询问以下可选项，均可回车跳过：

| 选项 | 参数 | 说明 |
|------|------|------|
| staging 测试环境 | 自动切换测试端点 | 选择后服务器切换到对应 staging 端点（Let's Encrypt 或 Google）；其它 CA 无 staging 端点，菜单直接拒绝，避免误签正式证书。 |
| 密钥长度 | `-k` | `2048` / `3072` / `4096` / `8192` / `ec-384` / `ec-521`；`ec-256` 会先警告并要求确认 |
| DNS 传播等待 | `--dnssleep` | 额外等待秒数；acme.sh 默认通过 DoH 轮询。 |
| 提前续期天数 | `--days` | 默认 30 天，IP 证书固定 3 天；可填负数，按 notAfter 倒推。 |
| 调试级别 | `--debug 0-3` | 排错时使用。 |
| OCSP Must-Staple | `--ocsp-must-staple` | 要求服务端支持 stapling。 |
| 首选证书链 | `--preferred-chain` | 例如 `ISRG Root X1`。 |
| EAB 凭据 | `--eab-kid` / `--eab-hmac-key` | 部分 CA 要求，必须成对填写。 |

取值不合法时（如 `-k 1024`、`--debug 9`、EAB 只填一半）菜单立即拒绝，不传给 acme.sh。

acme.sh 3.1.8 起不再推荐 `ec-256`，未加 `--force` 直接拒绝。选中后菜单说明原因并请求二次确认，确认后追加 `--force`；已有 `ec-256` 证书续期时改用 `ec-384` 密钥。其余密钥长度直接传给 acme.sh。

ECC 证书由 acme.sh 存放在 `<域名>_ecc` 目录。菜单在续期、部署、吊销和导出时自动补上 `--ecc`，无需区分。

### 证书管理

| 操作 | 实际命令 | 说明 |
|------|---------|------|
| 续期全部 | `--renew-all` | 可选择「出错即停」（`-se`）。 |
| 吊销 | `--revoke` | 可选原因 0–10。**吊销不可撤销**，证书立即失效。 |
| 导出 PFX | `--to-pkcs12` | 必须填写密码并附加 `--password`，供 Windows / IIS 使用；留空时 openssl 交互输入并失败。 |
| 移除 | `--remove` | 先从 acme.sh 列表移除，不吊销；随后询问是否删除残留密钥与证书文件，删除后同名域名才可重新申请。 |
| 设置默认 CA | `--set-default-ca --server <CA>` | 写入配置后，后续命令无需再指定 `--server`。 |

### 查看证书详情

菜单 5 显示证书主题、颁发者与有效期起止，并提示是否 30 天内到期。信息由 `openssl x509` 读取，未安装时给出提示。证书已部署到 `/etc/3m-ui/certs/` 时，查看详情不依赖 acme.sh；仅当面板目录中找不到时才回退到 acme.sh 存储目录。随后可选择查看：

| 选项 | 说明 |
|------|------|
| 证书 PEM（含公钥） | 打印完整的证书 PEM 文本。 |
| 公钥 PEM | 用 `openssl x509 -pubkey` 提取公钥。 |
| 私钥 PEM | 打印私钥，操作前会警告并确认，默认不执行。 |

私钥会完整显示在屏幕上，可能留在终端回滚缓冲区或日志中，因此默认不显示；未经确认不输出。

私钥按 acme.sh 的存储布局查找：优先面板部署目录，其次 `<域名>/`（RSA）与 `<域名>_ecc/`（ECC，acme.sh 默认类型）。通配符、IP 地址、IDN 等域名在目录名中原样保留，均可找到。输入域名需与申请时一致，区分大小写。

### 安装源

首次安装先询问邮箱，再选择来源；在来源处返回直接取消，不提示开始安装：

| 选项 | 说明 |
|------|------|
| 官方 `get.acme.sh` | 网络通畅时的默认选项。 |
| Gitee 镜像 | **中国大陆服务器推荐**，GitHub 归档经常超时，acme.sh 自身也会提示 Install-in-China。 |

已安装时直接升级（`--upgrade`），不再询问邮箱与来源。

### 自动续期

acme.sh 依赖 crontab 自动续期。无 `crontab` 时安装被拒绝，菜单询问是否用 `--force` 继续；但证书不会自动续期，需自行添加定时任务，每天执行 `acme.sh --cron`。建议先安装 cron：

```bash
# Debian / Ubuntu
apt install -y cron
# RHEL / CentOS
yum install -y cronie
```

## 语言切换

菜单使用中文、英文两套独立文案，不再中英混排。

```bash
3m-ui lang           # 查看当前语言
3m-ui lang zh        # 中文
3m-ui lang en        # English
3m-ui lang auto      # 忽略已保存的设置，按系统 locale 重新检测
```

也可用菜单「24. 语言 / Language」或环境变量临时覆盖：

```bash
THREE_M_UI_LANG=en 3m-ui
```

优先级从高到低：环境变量、已保存的设置、系统 locale 自动检测。`THREE_M_UI_LANG=auto` 或 `3m-ui lang auto` 忽略已保存的设置，从 `LC_ALL`、`LC_MESSAGES`、`LANG` 重新检测：`zh*` 中文、`en*` 英文，未设置或无法识别时回退中文。设置存于 `/etc/3m-ui/menu.conf`，不写入 `config.yaml`（属面板程序）。

## 非交互命令

菜单之外的子命令行为不变，可用于脚本与 cron：

```bash
3m-ui status | start | restart | stop | enable | disable
3m-ui logs [-f] | clear-logs | version | healthcheck
3m-ui backup | restore <snapshot.tar.gz>
3m-ui reset-admin
3m-ui reset-config --panel --yes     # 重置 listen/SSL，重启后 HTTP 访问
3m-ui reset-config --all --yes       # 全量重置（含 public_url）
3m-ui update [vX.Y.Z|pre] | channel stable|pre [--update]
```

## 说明

- 放行防火墙端口前二次确认，避免扩大公网暴露面。
- 面板配置错误导致 Web 无法打开时，用「16. SSH 救援重置面板配置」恢复 HTTP 访问。

菜单 9「日志」下可选「查看日志」或「清空日志」。清空日志需确认，会清空面板日志、Mihomo 日志和 OpenRC 服务日志文件，不影响流量统计和用户数据；`3m-ui clear-logs` 作用相同。
