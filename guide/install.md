---
title: 安装、升级与恢复
---

# 安装、升级与恢复

3m-ui 提供两种完整安装方式：Linux 一键脚本与预构建 Docker 镜像，均含相同的面板与固定版本 Mihomo，首次初始化流程一致。默认安装、`3m-ui update` 与 Docker `latest` 均跟随稳定版通道。

## Linux 一键安装

完整安装包支持 Linux amd64 与 arm64，需要 root 权限、systemd 或 OpenRC 及可访问 GitHub 的网络，不依赖 Go、Node 或系统 libsqlite3。缺少下载或解压工具时，脚本经包管理器补齐（`apt`、`dnf`/`yum`、`apk`、`pacman`、`zypper`），因此 Debian/Ubuntu、Fedora/RHEL、Alpine、Arch、openSUSE 均可直接安装。面板的「立即更新」复用同一流程，在这些发行版同样有效。

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

如需先检查脚本内容或指定参数，可下载到本地后执行：

```bash
curl -fsSLo install.sh https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh
sudo env PANEL_PORT=8080 sh install.sh --yes
```

环境变量须置于执行脚本的 `sh` 之前；写在管道左侧 `curl` 前面不会传递给右侧安装程序。

首次安装默认监听 `8080`。放行面板与各节点实际端口后，访问安装结束时打印的 `Panel URL`；地址带随机路径前缀（`server.web_path`，32 位十六进制），省略前缀访问根路径返回 404；前缀可在 `sudo 3m-ui` 菜单「访问信息」查看。安装结束时输出管理员 `admin` 与随机初始密码，首次登录须修改；遗失可执行 `sudo 3m-ui reset-admin` 生成新密码，旧会话随即失效。密码不写入配置文件或安装结果文件。

安装程序保留已有配置文件（含现有账号、密码、端口、密钥）；重复运行时只更新程序文件，不重置管理员。修改已安装面板的端口，执行 `sudo 3m-ui config port 9000`；启用面板 SSL 后，实际监听端口由 SSL 设置控制，需在面板中调整。

从旧版安装脚本迁移时，先执行一次上文的一键安装命令，以部署新的快照与恢复流程；旧版 `3m-ui update` 不具备本文的完整备份保证。

### AI 提示词安装

把提示词整段粘贴到 ChatGPT、Claude 或 Cursor 等助手即可：助手先做只读检查，经确认后执行安装，不能直接执行命令时逐条给出命令。助手只应协助执行官方脚本，不得改成来源不明的命令。完整提示词与说明见 [AI 提示词安装文档](ai-install-prompt.md)。

可用 `curl` 将纯文本提示词直接写入剪贴板后粘贴，无需手动复制整段文本：

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | pbcopy        # macOS
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | xclip -sel clip # Linux X11
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | wl-copy       # Linux Wayland
```

提示词只引导助手使用上述官方脚本，下载内容均校验 `SHA256SUMS`。

测试 / 预发布通道（可选，非默认）：

```text
在基础要求上，若用户明确要预发布/测试版，再使用：
sudo env THREE_M_UI_CHANNEL=pre sh -c 'curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sh'
或已安装后：sudo 3m-ui update pre
默认仍应安装稳定版。
```

完整预发布提示词可追加到主提示词末尾，详见 [AI 提示词安装文档](ai-install-prompt.md#测试-预发布通道-可选-非默认)。

### HTTPS 与对外访问

首次登录并修改密码后，在「系统设置 → 证书 / SSL」配置面板 HTTPS：可用已有证书或申请新域名证书。

- 单域名：默认使用 HTTP-01 验证，要求公网 80 端口可达。
- 通配符 `*.example.com`：选择 **DNS-01**，配置 Cloudflare API Token（权限为 Zone → DNS → Edit）；详见 [面板 SSL / ACME](./ssl-cert)。
- 公网 IP：申请 Let’s Encrypt `shortlived` 证书，有效期 160 小时（约 6 天），面板自动续期，要求 80/443 可达。
- 手动配置：提供 fullchain 与 privkey，例如 certbot 签发的文件。

已部署 Nginx 或 Caddy 时，可让面板只监听 `127.0.0.1`，由反向代理终止 HTTPS。安装不要求先有域名；HTTP 端口可用也不代表已启用 HTTPS。

自行管理的证书应放在 `/etc/3m-ui/` 或 `/var/lib/3m-ui/` 下，随数据库和密钥一并备份。域名解析、验证端口、防火墙与云安全组规则须与所选验证方式匹配。

保存 SSL 设置后须重启面板，`ListenTLS` 才会生效。`public_url` 应设为客户端可访问的公网基址，非默认端口需写全；订阅链接、OAuth 回调地址和分享链接都由它生成。

### 版本与来源

`v1.2.3` 这类标签是不可变的正式版本，`v1.3.0-rc.1` 则是需显式选择的候选版本；下列版本号仅示意格式，实际使用时应换成 Releases 中存在的版本。

```bash
sudo sh install.sh v1.2.3
sudo 3m-ui update v1.2.3

# 主动加入滚动测试通道；此选择会保留至后续更新。
sudo env THREE_M_UI_CHANNEL=pre 3m-ui update

# 返回稳定版更新通道。
sudo env THREE_M_UI_CHANNEL=stable 3m-ui update
```

稳定版是安装、`3m-ui update` 与 Docker `latest` 的默认通道；Pre 为独立滚动预发布通道，需显式选择，并保留至切回稳定版。稳定版不可用时更新直接失败，不改从 `pre` 下载。系统不自动升级，目标版本仅在执行更新命令时下载。

发布自己的 fork 时，须显式指定发行来源，例如：

```bash
sudo env THREE_M_UI_REPO=YOUR_OWNER/3m-ui sh install.sh
```

该来源记录在安装目录中，后续更新沿用。Docker 部署使用同一发行仓库的镜像，如 `ghcr.io/YOUR_OWNER/3m-ui:v1.2.3`。仅从 fork 下载原始脚本不会改变默认下载地址。

所有发行包下载后校验 `SHA256SUMS`，不通过即中止。已安装 `cosign` 时可设 `THREE_M_UI_VERIFY_COSIGN=1`，额外要求工作流签名验证。

### 自定义内核及高级架构

完整安装默认内核路径为 `/usr/local/lib/3m-ui/mihomo`，不自动复用全局 `/usr/local/bin/mihomo`；既有配置中的内核路径保持不变。

`--no-mihomo` 只安装或更新面板，适用于已自备内核或该架构只有独立面板二进制的情况；新安装可通过 `THREE_M_UI_MIHOMO_BINARY=/absolute/path/to/mihomo` 指定内核位置。自定义内核的兼容性与备份由使用者负责，完整发行包只保证 `distribution/mihomo.env` 清单指定的配套版本。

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

`backup` 短暂停止服务，在 `/var/lib/3m-ui/backups/` 创建完整快照后恢复原运行状态。目录可能占用较多空间，可在 **系统设置 → 安全与备份** 清理，或调用 `POST /api/v1/system/backups/cleanup`。快照含面板程序、配套核心、管理脚本、服务定义、配置文件、加密密钥、数据库及其辅助文件、Mihomo 数据与证书；历史备份不递归纳入新快照。详见 [备份与恢复](./backup-restore)。

更新先下载并校验发行包，停止服务建立一致性快照，再替换程序、执行初始化并做 HTTP/HTTPS 健康检查。失败时尝试回滚整份快照（含迁移前的数据库与密钥）；回滚失败时输出可用快照位置。

```bash
# 替换为实际存在的绝对路径；命令会先为当前状态再创建一份快照。
sudo 3m-ui restore /var/lib/3m-ui/backups/ACTUAL-SNAPSHOT.tar.gz
```

快照恢复要求安装路径与创建时一致；回退到其他版本须用对应版本的快照，不能只替换旧二进制并假定数据库可降级。重要快照应复制到其他机器并定期演练恢复。

自动快照只覆盖本安装的配置目录与数据目录。数据库、内核配置或证书存放在其他共享目录时，脚本会在停止服务前报出路径并中止，不会把未备份内容当作已备份；处理办法是迁入受管理目录，或自行备份并手动更新。外部内核二进制不会替换。

证书、内核与 ACME 目录内的文件级符号链接会检查实际目标；嵌套目录符号链接与失效链接不受自动快照支持，需先整理为受管理目录内的实际文件与目录。

```bash
sudo 3m-ui uninstall          # 保留配置、数据、密钥和证书
sudo 3m-ui uninstall --purge  # 明确确认后彻底删除本安装的持久化内容
```

## Docker

使用本仓库 Releases 的 `docker-compose.yml`，并固定 Compose 文件目录，否则项目名变化会创建另一组空卷。

```bash
docker compose up -d
docker compose logs 3m-ui
```

镜像包含面板与配套 Mihomo。首次启动自动生成配置与密钥，日志输出一次随机初始密码，数据库只保存密码哈希；修改密码后可按日志保留策略轮转首次启动日志。配置、数据与日志各用命名卷，权限由镜像准备；重启或重建容器不会重新生成账号与密钥。

容器以非 root 用户运行，常规监听不需要 `privileged` 或 `NET_ADMIN`。宿主机限制绑定 1024 以下端口时，改用高端口，或仅为确有需要的部署添加 `NET_BIND_SERVICE`；TUN 等功能的权限需另行配置。持久化卷丢失即丢失数据库与证书，保留镜像也无法恢复。

### 网络与版本

默认 Compose 配置使用 Linux host 网络：新建监听直接绑定宿主机端口，无需重建容器，但端口冲突、防火墙与安全组规则需自行处理。

需要 bridge 网络时，改用另一个模板：

```bash
docker compose -f docker-compose.bridge.yml up -d
```

bridge 模板只把面板映射到 `127.0.0.1:8080`，公网访问需反向代理或调整端口绑定；每个节点都需相应 TCP/UDP 映射，模板含端口范围示例。host 与 bridge 模板不能叠加使用。

建议在 Compose 文件同目录的 `.env` 中固定正式版本，例如：

```dotenv
THREE_M_UI_IMAGE=ghcr.io/kazeyukiro/3m-ui:v1.2.3
```

示例标签应换成实际发布版本。`latest` 只跟随稳定版，`pre` 仅用于主动参与测试；fork 的镜像仓库与发行仓库一致。

### Docker 升级、备份与恢复

Docker 部署的升级通过替换镜像完成，容器内不执行宿主机安装脚本。先拉取新镜像，再停止服务并备份持久化目录：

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

每次备份使用不同文件名，否则示例中的 `before-upgrade.tar.gz` 会被覆盖。证书与内核配置须存放在这两个持久化目录内。记录镜像标签或 digest；恢复时停止服务，把 `.env` 改回该镜像，再还原整份快照：

```bash
docker compose stop
docker compose run --rm --no-deps --user 0 --entrypoint sh \
  -v "$PWD/backups:/backup:ro" 3m-ui -c \
  'tar -tzf /backup/before-upgrade.tar.gz >/dev/null &&
   find /etc/3m-ui /var/lib/3m-ui -mindepth 1 -maxdepth 1 -exec rm -rf {} \; &&
   tar -xzf /backup/before-upgrade.tar.gz -C /'
docker compose up -d
```

恢复前还应备份当前卷。上述恢复命令先验证备份可读，再清空两个受管理目录，以免旧的 WAL 等辅助文件混入恢复结果。`docker compose down` 保留卷，`docker compose down -v` 删除持久化卷。

遗失管理员密码时：

```bash
docker compose exec 3m-ui /usr/local/bin/3m-ui reset-admin
```

## 维护发行版本

Mihomo 版本、各架构资产名与 SHA256 固定于 `distribution/mihomo.env`；修改该文件等同于更换配套内核，需重新安装并验证兼容性。原生完整包与 Docker 构建共用这份清单。

正式版与候选版工作流按标签触发构建，已发布版本不可覆盖；滚动更新的 `pre` 走独立通道。镜像发布到 `ghcr.io/<当前仓库所有者>/<当前仓库名>`，首次发布时管理员需确认 package 可见性允许公众拉取。

发布前验证应覆盖两种架构下的首次初始化、内核运行、登录改密、节点创建、真实代理连接、更新后数据保留与快照恢复；编译通过不等于全新服务器可安装。

## 订阅路径与端口

订阅路径与端口可在 `/etc/3m-ui/config.yaml` 中用可选的 `server.sub_path`（如 `/sub`）与 `server.sub_port` 设置，或用环境变量 `THREE_M_UI_SUB_PATH`、`THREE_M_UI_SUB_PORT`。原有 `/api/v1/client/sub/:token` 继续可用。

## 独立的核心更新

「核心管理」页面支持在 Linux amd64 / arm64 上手动更新和回滚官方稳定版与 Pre 版 Mihomo。选定版本保存在现有数据目录中，面板升级后仍可用。校验、回滚与部署的集成方式见 [核心更新](./core-updates)。

## 前端压缩与缓存

面板启动时将内嵌文本资源 gzip 预压缩一次，客户端支持时直接返回压缩结果。带内容哈希的 JS/CSS 使用 `Cache-Control: public, max-age=31536000, immutable`，HTML 与不带哈希的资源使用 `no-cache` 与 ETag，使新部署及时生效。明文与 gzip 响应各有独立校验器，并设置 `Vary: Accept-Encoding`。反向代理无需另开压缩或提供可写的静态资源目录。`/assets/` 下缺失的文件返回不缓存的 404，不会回退为 SPA 的 HTML。

## 前端技术栈（面板 UI）

内嵌 Web UI 使用 React + Ant Design，图标取自 Lucide（`lucide-react`，封装在 `frontend/src/icons.tsx`）。构建面板二进制时在 `frontend/` 下执行 `npm ci` / `npm install` 与 `npm run build`。

概览页采用灰底画布与浮动卡片布局，分资源、流量、连接三组，约 2 秒轮询一次，连接按 TCP/UDP 分开统计。功能搜索桌面端在侧边栏，移动端在顶栏，快捷键 Ctrl/Cmd+K。配套 Mihomo 的版本固定在 `distribution/mihomo.env` 中，当前为 v1.19.36（自该版本起内置稳定版支持 Naive 入站）。
