---
title: SSH 管理菜单
description: 3m-ui · SSH 管理菜单（acme.sh 证书 / 语言切换 / 命令参考）
---

# SSH 管理菜单

在服务器上执行 `3m-ui` 即可打开管理菜单。面板无法访问时，这是最常用的救援入口。

```bash
3m-ui            # 交互式菜单
3m-ui help       # 命令行用法
```

菜单采用传统的**编号文本形式**，输入数字后回车即可执行。原有的 `a`（卸载）和 `0`（退出）继续可用；输入 `q` 或 `Q` 也可直接退出。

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

菜单 2、3 在更新前会要求确认（默认否）。菜单 5、6、7 在启动、重启或停止后会明确显示成功或失败，不再无提示返回。菜单 19「Geo 更新说明」只显示 Geo 数据库的更新入口（系统设置 → 反代与 Geo），不会在脚本中下载或更新文件。

## 访问信息、端口与地址校验

- 菜单 11「访问信息 / URI」读取面板数据库中的实际 SSL 配置：启用 SSL 时分别显示 HTTPS 监听、ACME/HTTP 监听与域名，并提示实际监听由面板 SSL 设置控制；未设置 `public_url` 时按 SSL 域名生成 HTTPS 访问示例。
- 启用面板 SSL 后，菜单 12「修改面板端口」会拒绝修改：此时 `server.port` 只是 HTTP 回退端口，修改它不会改变实际监听。请到面板「系统设置 → SSL」调整，或先在面板关闭 SSL 再修改 HTTP 端口。
- 菜单 13 设置 `public_url` 时会校验：必须以 `http://` 或 `https://` 开头、包含主机名，可带端口（1–65535）与路径；不接受空白、引号、反斜杠、`?`、`#` 或 userinfo。
- 菜单 14 设置 `listen` 时只接受空值、IP 或主机名；IPv6 使用裸地址（不带方括号），不接受端口、协议、空白等字符。

## SSL 证书助手（acme.sh）

菜单 **21** 会直接调用 [acme.sh](https://github.com/acmesh-official/acme.sh)，用于申请、部署和续期证书：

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

证书安装目录为 `/etc/3m-ui/certs/`，文件名为 `域名.key` 与 `域名.crt`。

### 关于许可证

3m-ui 与 acme.sh 均采用 **GPL-3.0**。即便如此，3m-ui 仍然**不内置 acme.sh 源码**，而是在菜单中驱动机器上独立安装的 acme.sh（默认位于 `~/.acme.sh/acme.sh`），需要时由菜单代为安装。这样 acme.sh 可以独立升级，两个项目的版权归属和许可证也各自独立，互不牵连。


若系统没有 `crontab` 或 `fcrontab`，acme.sh 默认会因无法配置自动续期而拒绝安装。菜单会先说明原因并请求确认，确认后使用 `--force` 继续安装，并在完成后提醒证书不会自动续期；此时需要自行添加定时任务，每天调用 `acme.sh --cron`。官方与 Gitee 镜像两种安装源行为一致。

面板自身的 HTTPS 仍推荐使用「系统设置 → 证书 / SSL」中的内置 ACME；这里的集成主要用于为节点或反向代理签发证书。

### 选择证书颁发机构（CA）

申请证书（菜单 2）时需要先选择 CA：

| 选项 | `--server` 短名 | 说明 |
|------|----------------|------|
| Let's Encrypt | `letsencrypt` | 使用最广泛。 |
| Let's Encrypt (staging) | `letsencrypt_test` | 测试端点，不占用正式签发额度。 |
| ZeroSSL | `zerossl` | acme.sh 的默认 CA。 |
| SSL.com | `sslcom` | 商业 CA。 |
| Google Trust Services | `google` | Google 运营的 CA。 |
| Google (staging) | `googletest` | 测试端点。 |
| Actalis | `actalis` | 意大利的 CA。 |

选择「返回」会沿用 acme.sh 当前的默认 CA，v3 起为 ZeroSSL。IP 证书是例外，菜单会固定使用 Let's Encrypt。

ZeroSSL 要求 ACME 账户先绑定邮箱。首次选择 ZeroSSL 且账户还没有邮箱时，菜单会提示输入邮箱并自动执行 `acme.sh --register-account --server zerossl`，注册成功后再继续申请证书；已经保存过邮箱的账户不会重复询问。

> Buypass 已于 2025-10-31 终止证书服务，ACME 端点不再可用，菜单已移除该选项。仍在使用旧证书的用户，请改用上表中的 CA 重新签发。

### 验证方式

菜单 2 需要先选择验证方式，对应 acme.sh 的 `--issue` 参数：

| 方式 | 参数 | 适用 |
|------|------|------|
| standalone | `--standalone` | 要求 80 端口空闲；前置有反向代理时，可用 `--httpport` 修改监听端口。 |
| DNS API | `--dns dns_cf` | 用于通配符证书或 80 端口不可用的情况，需要先导出对应服务商的 API 凭据。 |
| webroot | `--webroot /var/www/html` | 已有站点目录，不占用端口。 |
| nginx | `--nginx` | 由 acme.sh 自动修改 nginx 配置完成验证。 |
| apache | `--apache` | 与 nginx 方式类似，用于 Apache。 |
| TLS-ALPN | `--alpn` | 80 端口被占用但 443 可用，可用 `--tlsport` 修改端口。 |

各服务商的 DNS API 名称（如 `dns_cf`、`dns_ali`、`dns_dp`、`dns_aws`、`dns_gd`、`dns_ovh`）见 [acme.sh dnsapi 列表](https://github.com/acmesh-official/acme.sh/wiki/dnsapi)。

### standalone 与 TLS-ALPN 的前置依赖

standalone 和 TLS-ALPN 由 acme.sh 自带的临时服务完成验证，该服务依赖 socat 或 python（python、python2、python3 均可）。两者都不存在时，acme.sh 会先完成账号注册，直到验证阶段才报错退出。菜单在签发前检查；缺失时直接说明并给出安装命令：

```bash
# Debian / Ubuntu
apt install -y socat
# RHEL / CentOS
dnf install -y socat
# Arch
pacman -S socat
```

也可以安装 python3 代替 socat。

### IP 证书

acme.sh 支持为 IP 地址签发证书：将 IP 填入「域名或 IP 地址」输入框即可，对应 `-d 1.2.3.4`，见 [wiki/ipcert](https://github.com/acmesh-official/acme.sh/wiki/ipcert)。

**限制（RFC 8738）**：IP 标识符**不能通过 DNS 方式验证**，只能使用 http-01 或 tls-alpn-01。可用的方式因此是 standalone、webroot、nginx、apache 和 TLS-ALPN。输入为 IP 却选择了 DNS API 时，菜单会直接拒绝并提示，不会等到填完 API 凭据后才在 CA 端失败。

IP 证书目前只有 Let's Encrypt 可以签发，且必须使用 `shortlived` 配置，有效期约 6 天。菜单会自动将 CA 固定为 Let's Encrypt，并补上 `--certificate-profile shortlived --days 3`；选择其他 CA 时会在申请前提示并退出。

### 高级选项

申请时还会逐项询问以下可选项，**均可直接回车跳过**：

| 选项 | 参数 | 说明 |
|------|------|------|
| staging 测试环境 | 自动切换测试端点 | 选择后会把服务器切换为对应的 staging 端点（Let's Encrypt 或 Google）；其它 CA 没有 staging 端点，菜单会直接拒绝，避免误签正式证书。 |
| 密钥长度 | `-k` | `2048` / `3072` / `4096` / `8192` / `ec-384` / `ec-521`；`ec-256` 会先警告并要求确认 |
| DNS 传播等待 | `--dnssleep` | 额外等待的秒数，acme.sh 默认已通过 DoH 自动轮询。 |
| 提前续期天数 | `--days` | 默认 30 天，IP 证书固定为 3 天；可填负数，表示按 notAfter 倒推续期时间。 |
| 调试级别 | `--debug 0-3` | 排错时使用。 |
| OCSP Must-Staple | `--ocsp-must-staple` | 要求服务端支持 stapling。 |
| 首选证书链 | `--preferred-chain` | 例如 `ISRG Root X1`。 |
| EAB 凭据 | `--eab-kid` / `--eab-hmac-key` | 部分 CA 要求，**必须成对填写**。 |

取值不合法时（例如 `-k 1024`、`--debug 9`、EAB 只填一半），菜单会立即拒绝，不会传给 acme.sh。

acme.sh 3.1.8 起不再推荐 `ec-256`，未加 `--force` 时直接拒绝。菜单在选中该值后说明原因并请求二次确认，确认后追加 `--force`；已有 `ec-256` 证书在续期时会改用 `ec-384` 密钥。其余密钥长度直接传给 acme.sh。

ECC 证书由 acme.sh 存放在 `<域名>_ecc` 目录下。菜单在续期、部署、吊销和导出时会自动补上 `--ecc`，无需手动区分。

### 证书管理

| 操作 | 实际命令 | 说明 |
|------|---------|------|
| 续期全部 | `--renew-all` | 可选择「出错即停」（`-se`）。 |
| 吊销 | `--revoke` | 可选择原因 0–10。**吊销不可撤销**，证书立即失效。 |
| 导出 PFX | `--to-pkcs12` | 必须填写密码并附加 `--password`，供 Windows / IIS 使用；留空时 openssl 会进入交互输入并失败。 |
| 移除 | `--remove` | 先从 acme.sh 列表移除，不吊销；之后会询问是否删除残留的密钥与证书文件，删除后同名域名才能干净地重新申请。 |
| 设置默认 CA | `--set-default-ca --server <CA>` | 写入配置后，后续命令无需再指定 `--server`。 |

### 查看证书详情

菜单 5 显示证书的主题、颁发者和有效期起止，并提示是否在 30 天内到期。信息通过 `openssl x509` 读取，系统未安装 openssl 时会给出提示。如果证书已部署到 `/etc/3m-ui/certs/`，查看详情不依赖 acme.sh 是否已安装；只有面板目录中找不到时才回退到 acme.sh 的存储目录。随后可以选择查看具体内容：

| 选项 | 说明 |
|------|------|
| 证书 PEM（含公钥） | 打印完整的证书 PEM 文本。 |
| 公钥 PEM | 用 `openssl x509 -pubkey` 从证书中提取公钥。 |
| 私钥 PEM | 打印私钥，操作前会警告并要求确认，默认不执行。 |

私钥会完整显示在屏幕上，并可能留在终端回滚缓冲区或日志中，因此默认不显示；未经确认不会输出任何私钥内容。

私钥按 acme.sh 的实际存储布局查找：面板部署目录优先，其次是 `<域名>/`（RSA）和 `<域名>_ecc/`（ECC，acme.sh 的默认类型）。通配符、IP 地址、IDN 等证书的域名在目录名中原样保留，因此都能正确找到。输入域名时需要与申请时保持一致，且区分大小写。

### 安装源

首次安装时会先询问邮箱，再选择安装来源；在来源选择处返回会直接取消，不会提示开始安装：

| 选项 | 说明 |
|------|------|
| 官方 `get.acme.sh` | 网络通畅时的默认选项。 |
| Gitee 镜像 | **中国大陆服务器推荐**，GitHub 归档经常超时，acme.sh 自身也会提示 Install-in-China。 |

已经安装过时直接执行升级（`--upgrade`），不再询问邮箱与来源。

### 自动续期

acme.sh 依赖 crontab 自动续期证书。系统没有 `crontab` 时安装会被拒绝，此时菜单会询问是否用 `--force` 继续；**但证书不会自动续期**，需要自行添加定时任务，每天执行 `acme.sh --cron`。建议先安装 cron：

```bash
# Debian / Ubuntu
apt install -y cron
# RHEL / CentOS
yum install -y cronie
```

## 语言切换

菜单提供中文和英文两套**完全独立**的文案，不再中英混排在同一行。

```bash
3m-ui lang           # 查看当前语言
3m-ui lang zh        # 中文
3m-ui lang en        # English
3m-ui lang auto      # 忽略已保存的设置，按系统 locale 重新检测
```

也可以选择菜单中的「24. 语言 / Language」，或用环境变量临时覆盖：

```bash
THREE_M_UI_LANG=en 3m-ui
```

优先级从高到低为：**环境变量、已保存的设置、系统 locale 自动检测**。`THREE_M_UI_LANG=auto` 或 `3m-ui lang auto` 会忽略已保存的设置，直接从 `LC_ALL`、`LC_MESSAGES`、`LANG` 重新检测：识别 `zh*` 为中文、`en*` 为英文，未设置或无法识别时回退中文。设置保存在 `/etc/3m-ui/menu.conf`，**不会写入 `config.yaml`**，后者属于面板程序。

## 非交互命令

菜单之外的子命令行为保持不变，可以安全用于脚本和 cron：

```bash
3m-ui status | start | restart | stop | enable | disable
3m-ui logs [-f] | version | healthcheck
3m-ui backup | restore <snapshot.tar.gz>
3m-ui reset-admin
3m-ui reset-config --panel --yes     # 重置 listen/SSL，重启后 HTTP 访问
3m-ui reset-config --all --yes       # 全量重置（含 public_url）
3m-ui update [vX.Y.Z|pre] | channel stable|pre [--update]
```

## 说明

- 放行防火墙端口前会二次确认，避免误扩大公网暴露面。
- 面板配置错误导致 Web 无法打开时，使用「16. SSH 救援重置面板配置」恢复 HTTP 访问。
