---
title: 安装、升级与恢复
---

# 安装、升级与恢复

3m-ui 有两种完整安装方式：Linux 一键安装脚本，以及预构建的 Docker 镜像。两者包含相同的面板与固定版本的 Mihomo，首次初始化流程也一致。默认安装、`3m-ui update` 与 Docker 的 `latest` 标签都跟随稳定版通道。

## Linux 一键安装

完整安装包支持 Linux amd64 与 arm64 架构，运行环境需要 root 权限、systemd 或 OpenRC，以及能够访问 GitHub 的网络，不依赖 Go、Node 或系统 libsqlite3。宿主机缺少下载或解压工具时，脚本会调用其包管理器补齐，已覆盖 `apt`、`dnf`/`yum`、`apk`、`pacman` 和 `zypper`，因此 Debian/Ubuntu、Fedora/RHEL、Alpine、Arch 与 openSUSE 均可直接安装。面板中的「立即更新」复用同一套升级流程，在上述发行版上同样有效。

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

如需先检查脚本内容或指定参数，可下载到本地后执行：

```bash
curl -fsSLo install.sh https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh
sudo env PANEL_PORT=8080 sh install.sh --yes
```

环境变量须置于执行脚本的 `sh` 之前；写在管道左侧的 `curl` 前面不会传递给右侧的安装程序。

首次安装默认监听 `8080` 端口。放行面板与各节点实际使用的端口后，访问安装结束时打印的 `Panel URL`。该地址带有首次安装时随机生成的路径前缀（`server.web_path`，32 位十六进制），省略前缀访问根路径会返回 404；前缀可以在 `sudo 3m-ui` 菜单的「访问信息」中再次查看。安装结束时输出管理员账号 `admin` 和随机初始密码，首次登录须修改；密码遗失可执行 `sudo 3m-ui reset-admin` 生成新密码，旧登录会话随即失效。密码不会写入配置文件或安装结果文件。

安装程序会保留已存在的配置文件，其中包括现有账号、密码、端口和密钥；重复运行时只更新程序文件，不会重置管理员。修改已安装面板的端口，执行 `sudo 3m-ui config port 9000`；启用面板 SSL 后，实际监听端口由 SSL 设置控制，请在面板中调整。

从旧版安装脚本迁移时，需先执行一次上文的一键安装命令，以部署新的快照与恢复流程。旧版 `3m-ui update` 不具备本文所述的完整备份保证。

### AI 提示词安装

把提示词整段粘贴到 ChatGPT、Claude 或 Cursor 等助手即可；助手会先做只读检查，等你确认后再执行安装，如果你有 root SSH 但助手不能直接执行命令，它会逐条给出命令。助手只应协助执行官方脚本，不得改写成来源不明的命令。完整提示词与使用说明见 [AI 提示词安装文档](ai-install-prompt.md)。

不必手动复制整段文本，可用 `curl` 将纯文本提示词直接写入剪贴板后再粘贴：

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | pbcopy        # macOS
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | xclip -sel clip # Linux X11
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | wl-copy       # Linux Wayland
```

提示词只引导助手使用上文的官方脚本，所有下载内容都会校验 `SHA256SUMS`。

测试 / 预发布通道（可选，非默认）：

```text
在基础要求上，若用户明确要预发布/测试版，再使用：
sudo env THREE_M_UI_CHANNEL=pre sh -c 'curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sh'
或已安装后：sudo 3m-ui update pre
默认仍应安装稳定版。
```

完整预发布提示词可追加到主提示词末尾，详见 [AI 提示词安装文档](ai-install-prompt.md#测试-预发布通道-可选-非默认)。

### HTTPS 与对外访问

首次登录并修改密码后，在「系统设置 → 证书 / SSL」中配置面板的 HTTPS。可以使用已有证书，也可以申请新的域名证书。

- 单域名：默认使用 HTTP-01 验证，要求公网 **80** 端口可达。
- 通配符 `*.example.com`：选择 **DNS-01**，配置 Cloudflare API Token（权限为 Zone → DNS → Edit）；详见 [面板 SSL / ACME](./ssl-cert)。
- 公网 IP：申请 Let’s Encrypt 的 `shortlived` 证书，有效期 160 小时（约 6 天），由面板自动续期，要求 80/443 端口可达。
- 手动配置：提供 fullchain 与 privkey，例如 certbot 签发的文件。

已部署 Nginx 或 Caddy 的环境，可将面板改为只监听 `127.0.0.1`，由反向代理终止 HTTPS。安装并不要求先有域名，HTTP 端口可用也不表示已经启用 HTTPS。

配置证书时，自行管理的证书应放在 `/etc/3m-ui/` 或 `/var/lib/3m-ui/` 下，以便随数据库和密钥一并备份。域名解析、验证所需的端口以及防火墙和云安全组规则，须与所选的验证方式相匹配。

保存 SSL 设置后须**重启面板**，`ListenTLS` 才会生效。`public_url` 应设为客户端能够访问的公网基址，非默认端口需写全；订阅链接、OAuth 回调地址和分享链接都由它生成。

### 版本与来源

`v1.2.3` 这类标签是不可变的正式版本，`v1.3.0-rc.1` 则是需要显式选择的候选版本。下面的版本号仅示意格式，实际使用时换成 Releases 中存在的版本。

```bash
sudo sh install.sh v1.2.3
sudo 3m-ui update v1.2.3

# 主动加入滚动测试通道；此选择会保留至后续更新。
sudo env THREE_M_UI_CHANNEL=pre 3m-ui update

# 返回稳定版更新通道。
sudo env THREE_M_UI_CHANNEL=stable 3m-ui update
```

**稳定版**是安装、`3m-ui update` 与 Docker `latest` 的默认通道，**Pre** 则是独立的滚动预发布通道，需要显式选择，且该选择会一直保留到切回稳定版为止。稳定版不可用时更新会直接失败，不会自动改从 `pre` 下载。系统不会自动升级，目标版本仅在执行更新命令时下载。

发布自己的 fork 时，须显式指定发行来源，例如：

```bash
sudo env THREE_M_UI_REPO=YOUR_OWNER/3m-ui sh install.sh
```

该来源会记录在安装目录中，后续更新沿用此设置。Docker 部署使用同一发行仓库的镜像，例如 `ghcr.io/YOUR_OWNER/3m-ui:v1.2.3`。仅把原始脚本从 fork 下载下来，并不会改变脚本内部使用的默认下载地址。

所有发行包下载后都会校验 `SHA256SUMS`，校验不通过即中止。已安装 `cosign` 的环境可以设置 `THREE_M_UI_VERIFY_COSIGN=1`，要求额外通过工作流签名验证。

### 自定义内核及高级架构

完整安装默认使用 `/usr/local/lib/3m-ui/mihomo` 作为内核路径，不会自动复用全局的 `/usr/local/bin/mihomo`；既有配置中指定的内核路径保持不变。

`--no-mihomo` 只安装或更新面板，适用于已自行提供内核，或所在架构只有独立面板二进制的情况。新安装时可以通过 `THREE_M_UI_MIHOMO_BINARY=/absolute/path/to/mihomo` 指定内核位置。自定义内核的兼容性与备份由使用者自行负责，完整发行包只保证 `distribution/mihomo.env` 清单中指定的配套版本。

### 管理与备份

```bash
sudo 3m-ui status
sudo 3m-ui version
sudo 3m-ui logs
sudo 3m-ui restart
sudo 3m-ui backup
sudo 3m-ui update
sudo 3m-ui reset-config --panel --yes   # 救援错误的 SSL / 监听绑定
```

`backup` 会短暂停止服务，在 `/var/lib/3m-ui/backups/` 下创建完整快照，随后恢复原来的运行状态。快照目录可能占用较多空间，可在 **系统设置 → 安全与备份** 中清理，或调用 `POST /api/v1/system/backups/cleanup`。快照内容包括面板程序、配套核心、管理脚本、服务定义、配置文件、加密密钥、数据库及其辅助文件、Mihomo 数据与证书；已有的历史备份不会被递归纳入新快照。详见 [备份与恢复](./backup-restore)。

更新时先下载并校验发行包，再停止服务建立一致性快照，随后替换程序、执行初始化，并做 HTTP/HTTPS 健康检查。失败时会尝试回滚整份快照，其中包含迁移前的数据库和密钥；若回滚也失败，命令会输出可用快照的位置。

```bash
# 替换为实际存在的绝对路径；命令会先为当前状态再创建一份快照。
sudo 3m-ui restore /var/lib/3m-ui/backups/ACTUAL-SNAPSHOT.tar.gz
```

快照恢复要求安装路径与创建时一致。回退到其他版本时应使用对应版本的快照，不能只替换旧二进制并假定数据库可以降级。重要快照建议复制到其他机器，并定期实际演练恢复流程。

自动快照只覆盖本安装的配置目录和数据目录。如果数据库、内核配置或证书实际存放在其他共享目录，脚本会在停止服务之前报出路径并中止，而不会把未备份的内容当作已备份。处理办法是先把这些存储迁入受管理目录，或自行完成备份并手动更新。外部内核二进制不会被替换。

证书、内核和 ACME 目录内的文件级符号链接会检查其实际目标；嵌套目录的符号链接和失效链接不受自动快照支持，需先整理为受管理目录内的实际文件和目录。

```bash
sudo 3m-ui uninstall          # 保留配置、数据、密钥和证书
sudo 3m-ui uninstall --purge  # 明确确认后彻底删除本安装的持久化内容
```

## Docker

使用本发行仓库 Releases 中提供的 `docker-compose.yml`，并固定 Compose 文件所在目录，否则项目名变化会创建另一组空卷。

```bash
docker compose up -d
docker compose logs 3m-ui
```

镜像包含面板与配套 Mihomo。首次启动时自动生成配置和密钥，并在日志中输出一次随机初始密码，数据库中只保存密码哈希。首次登录修改密码后，可以按自己的日志保留策略轮转首次启动日志。配置、数据和日志分别使用命名卷，卷权限由镜像准备。重启或重建容器都不会重新生成账号与密钥。

容器以非 root 用户运行，常规监听不需要 `privileged` 或 `NET_ADMIN`。若宿主机限制绑定 1024 以下的端口，可改用高端口，或只为确有需要的部署添加 `NET_BIND_SERVICE`；TUN 等功能的权限需另行配置。持久化卷一旦丢失，数据库和证书即随之丢失，镜像本身还在也无济于事。

### 网络与版本

默认的 Compose 配置使用 Linux host 网络模式。新建的监听直接绑定宿主机端口，无需重建容器，但端口冲突、防火墙和安全组规则仍需自行处理。

需要 bridge 网络时，改用另一个模板：

```bash
docker compose -f docker-compose.bridge.yml up -d
```

bridge 模板只把面板映射到 `127.0.0.1:8080`，公网访问需要反向代理或调整端口绑定。每个节点都需要相应的 TCP/UDP 映射，模板中给出了端口范围示例。host 与 bridge 两个模板不能叠加使用。

建议在 Compose 文件同目录的 `.env` 中固定正式版本，例如：

```dotenv
THREE_M_UI_IMAGE=ghcr.io/kazeyukiro/3m-ui:v1.2.3
```

示例中的标签应换成实际发布版本。`latest` 只跟随稳定版，`pre` 仅用于主动参与测试。fork 的镜像仓库与发行仓库保持一致。

### Docker 升级、备份与恢复

Docker 部署的升级通过替换镜像完成，容器内不执行宿主机安装脚本。升级前先拉取新镜像，再停止服务并备份持久化目录：

```bash
docker compose pull
docker compose stop
mkdir -p backups
chmod 700 backups
docker compose run --rm --no-deps --user 0 --entrypoint sh \
  -v "$PWD/backups:/backup" 3m-ui -c \
  'umask 077; tar -czf /backup/before-upgrade.tar.gz /etc/3m-ui /var/lib/3m-ui'
docker compose up -d
docker compose ps
```

每次备份应使用不同的文件名，否则示例中的 `before-upgrade.tar.gz` 会被覆盖。证书与内核配置须存放在这两个持久化目录内。备份时记录对应的镜像标签或 digest；恢复时停止服务，把 `.env` 改回该镜像，再还原整份快照：

```bash
docker compose stop
docker compose run --rm --no-deps --user 0 --entrypoint sh \
  -v "$PWD/backups:/backup:ro" 3m-ui -c \
  'tar -tzf /backup/before-upgrade.tar.gz >/dev/null &&
   find /etc/3m-ui /var/lib/3m-ui -mindepth 1 -maxdepth 1 -exec rm -rf {} \; &&
   tar -xzf /backup/before-upgrade.tar.gz -C /'
docker compose up -d
```

恢复之前还应备份当前卷。上面的恢复命令会先验证备份文件可读，再清空这两个受管理目录的现有内容，以免旧的 WAL 等辅助文件混入恢复结果。`docker compose down` 保留卷，`docker compose down -v` 则删除持久化卷。

遗失管理员密码时：

```bash
docker compose exec 3m-ui /usr/local/bin/3m-ui reset-admin
```

## 维护发行版本

Mihomo 的版本、各架构资产名和 SHA256 固定在 `distribution/mihomo.env` 中。修改此文件等同于更换配套内核，需要重新执行安装并验证内核兼容性。原生完整包与 Docker 构建共用这份清单。

正式版和候选版工作流按标签触发构建，已发布的版本不可覆盖。滚动更新的 `pre` 走独立通道。镜像发布到 `ghcr.io/<当前仓库所有者>/<当前仓库名>`，仓库管理员首次发布时需确认 package 的可见性允许公众拉取。

发布前的验证应覆盖两种架构下的首次初始化、内核实际运行、登录改密、节点创建、真实代理连接、更新后数据保留，以及快照恢复。编译通过并不能说明一台全新服务器可以装上。

## 订阅路径与端口

订阅路径与端口可以在 `/etc/3m-ui/config.yaml` 中通过可选的 `server.sub_path`（例如 `/sub`）和 `server.sub_port` 设置，也可以用环境变量 `THREE_M_UI_SUB_PATH`、`THREE_M_UI_SUB_PORT` 指定。原有的 `/api/v1/client/sub/:token` 继续可用。`public_url` 应设为客户端可访问的公网基址，非默认端口需写全。

## 独立的核心更新

「核心管理」页面支持在 Linux amd64 / arm64 上手动更新和回滚官方 **稳定版** 与 **Pre** 版 Mihomo。选定的版本保存在现有数据目录中，面板升级后仍然可用。校验、回滚与部署的集成方式见 [核心更新](./core-updates)。

## 前端压缩与缓存

面板启动时会把内嵌的文本资源 **gzip 预压缩** 一次，客户端支持压缩时直接返回压缩结果。带内容哈希的 JS/CSS 使用 `Cache-Control: public, max-age=31536000, immutable`，HTML 以及不带哈希的资源使用 `no-cache` 与 ETag，使新部署能够被及时发现。明文与 gzip 响应各有独立的校验器，并设置 `Vary: Accept-Encoding`。反向代理无需另开压缩，也不需要可写的静态资源目录。`/assets/` 下缺失的文件返回不缓存的 **404**，不会回退为 SPA 的 HTML。

## 前端技术栈（面板 UI）

内嵌的 Web UI 使用 **React + Ant Design**，图标取自 **Lucide**（`lucide-react`，统一封装在 `frontend/src/icons.tsx`）。构建面板二进制时会在 `frontend/` 目录下执行 `npm ci` / `npm install` 和 `npm run build`。

概览页（仪表盘）采用灰底画布与浮动卡片布局，分资源、流量、连接三组，约 **2 秒** 轮询一次，连接数据按 TCP/UDP 分开统计。功能搜索在桌面端位于侧边栏，移动端位于顶栏，快捷键为 **Ctrl/Cmd+K**。配套 Mihomo 的版本固定在 `distribution/mihomo.env` 中，当前为 **v1.19.36**（自该版本起内置稳定版支持 Naive 入站）。
