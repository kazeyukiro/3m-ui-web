---
title: 快速开始
description: 3m-ui · 从安装到导入客户端的完整新手流程
---

# 快速开始

本文面向第一次使用 3m-ui 的读者：从一台新的 Linux 服务器开始，安装面板、创建一个可用节点，并导入客户端。全程只需要执行一条安装命令，其余操作都在浏览器中完成。

## 也可以交给 AI 助手

如果你有 ChatGPT、Claude、Cursor 等 AI 助手，可以把下面整段内容直接粘贴给 AI：它会先做只读检查，等你确认后再运行官方脚本，并带你完成创建节点和导入客户端。完整说明见 [AI 提示词安装](./ai-install-prompt)。

```text
请帮我在这台 Linux 服务器上安装 3m-ui（Mihomo 服务端 Web 管理面板）。我是新手，请用简单直白的中文说明，少用术语；需要我操作时一次只给一步。

如果你不能直接在这台服务器上执行命令，请把要执行的命令逐条发给我，说明在哪里粘贴，并等我贴回输出后再继续，不要一次给出全部命令。

一、只读检查（先不要改动系统；唯一例外是缺少 curl 时可以先安装 curl）
逐条执行并给出实际输出，最后用一两句话告诉我：是否适合安装、有哪些注意事项。
1. 权限：确认当前用户是 root 或可以使用 sudo；不满足就停下说明。
2. 架构：uname -m。x86_64 对应 amd64，aarch64 对应 arm64，可使用完整包（面板 + Mihomo 内核）；其他架构需要 --no-mihomo 并自备内核，先停下告诉我。
3. init 系统：/run/systemd/system 存在且 systemctl 可用为 systemd；否则 rc-service 可用为 openrc；两者都没有就停下。
4. 是否已安装：command -v 3m-ui，以及 /etc/3m-ui、/var/lib/3m-ui 是否存在。如果已安装，只允许 sudo 3m-ui update，不要重装覆盖。
5. 端口：用 ss -ltn 检查 8080 是否被占用。被占用时不要结束占用进程，告诉我占用者，并选一个空闲端口作为替代，安装命令改为 curl ... | sudo env PANEL_PORT=<空闲端口> sh（该变量只对新安装生效）。
6. 网络：curl -fsSI --max-time 8 https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh 是否成功，以及 github.com 是否可访问。任一失败就停下，不要切换镜像源或改用第三方脚本。
7. 缺少 curl 时先说明再安装；不要顺便升级其他软件。

二、等我确认后再安装
把检查结果用大白话总结，并列出需要放行的端口（面板端口，以及之后创建节点所需的节点端口），然后暂停，等我回复「安装」。
只运行下面这一条，保持原样，不要拆开或改写：
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
禁止：改写或代理下载地址、追加未说明的参数、替换第三方镜像、先执行 sudo su、关闭防火墙或 SELinux、修改 SSH 配置、删除 /etc/3m-ui 或数据库。

三、安装后验证（把关键输出告诉我）
1. 从安装输出中记下 Panel URL、Initial administrator（admin）和 Initial password。初始密码只在这里告诉我一次，并提醒不要发到公开渠道；如果遗失，可用 sudo 3m-ui reset-admin 重置。
2. 执行 sudo 3m-ui status，确认服务状态为运行中（Status: running / 状态: 运行中）；执行 sudo 3m-ui healthcheck（无输出且退出码为 0 表示面板正常）；执行 sudo 3m-ui version。
3. 明确告诉我：浏览器要打开 Panel URL（形如 http://服务器IP:8080/随机串/）。随机路径必须保留，直接访问 http://服务器IP:8080/ 返回 404 属正常现象，不要因此修改配置或重装。如果地址丢了，运行 sudo 3m-ui 打开菜单，选择「访问信息」查看。
4. 用大白话告诉我下一步怎么做：
   - 在浏览器打开 Panel URL，用 admin 和初始密码登录，按提示修改密码；
   - 登录后点击仪表盘顶部的「一键创建节点」卡片，选择 VLESS + REALITY（推荐，无需域名和证书），名称可留空，点击「创建并获取链接」；
   - 在结果弹窗里选择客户端（Mihomo / Clash、sing-box、v2rayN / v2rayNG 等），复制订阅链接或扫描二维码导入，选中节点并测试连接；
   - 如果页面打不开或客户端连不上，先确认云安全组 / 本机防火墙已放行面板端口和节点实际端口（节点端口在 10000–60000 中分配，按协议需要放行 TCP/UDP），并检查面板「设置 → 网络」里的公网地址。你只告诉我需要放行哪些端口，不要自行修改防火墙或安全组。

四、失败时
先执行 sudo 3m-ui logs 查看报错，再给出简单的排查步骤；不要臆造命令、不要用重装掩盖问题、不要切换到非官方来源。已安装后要修改面板端口，使用 sudo 3m-ui config port <端口>。只有面板完全无法访问且原因不明时，才考虑 sudo 3m-ui reset-config --panel --yes，执行前先说明它会停止服务并清空监听与 SSL 设置。

参考文档：https://3m-ui.top/guide/quick-start · https://3m-ui.top/guide/ai-install-prompt · https://github.com/kazeyukiro/3m-ui
```

## 准备工作

- 一台 Linux 服务器（amd64 或 arm64），具备 root 权限，systemd 或 OpenRC 均可，例如 Debian / Ubuntu、Fedora / RHEL、Alpine、Arch、openSUSE。
- 服务器能够访问 GitHub，用于下载发行包与固定版本的 Mihomo。
- 云服务器控制台的安全组或本机防火墙需要放行面板端口。默认面板监听 TCP `8080`，安装后可以修改；稍后创建的节点使用独立端口，也需要放行。
- 一个代理客户端，例如 Mihomo / Clash Meta、Clash、sing-box、v2rayN / v2rayNG、Loon、Surge 或 Quantumult X。不同协议支持的客户端不同，创建结果页只会列出可用的客户端。

不需要预先安装 Go、Node.js 或数据库。面板是单个二进制程序，前端资源与 SQLite 驱动均已内置。

## 第 1 步：安装面板

SSH 登录服务器后执行：

```bash
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
```

脚本会自动下载并校验发行包，部署面板、固定版本的 Mihomo 和系统服务，然后启动面板。安装结束时终端会打印类似内容：

```text
Panel URL: http://203.0.113.10:8080/a1b2c3d4e5f6.../
Initial administrator: admin
Initial password: <随机生成的密码>
```

记下 `Panel URL` 和初始密码。地址中的随机字符串是首次安装生成的 `web_path` 前缀，直接访问根路径会返回 404，这是正常现象；忘记地址时可以运行 `sudo 3m-ui` 打开菜单，选择「访问信息」重新查看。

初始密码只在首次安装时显示一次，也不会写入配置文件。如果遗失，可执行 `sudo 3m-ui reset-admin` 重新生成，原登录会话随即失效。

如果页面打不开，先检查云厂商安全组是否放行面板端口（默认 TCP 8080）。安装脚本不会修改云平台安全组。

## 第 2 步：登录并修改密码

在浏览器中打开 `Panel URL`，使用用户名 `admin` 和安装时打印的初始密码登录。首次登录会被要求修改密码，设置新密码后进入仪表盘。

仪表盘展示服务器资源、面板与 Mihomo 内核的运行状态及流量概览。此时还没有节点，可以直接进行下一步。

## 第 3 步：一键创建节点

仪表盘顶部的「一键创建节点」卡片是最省事的创建方式：

1. 点击卡片右侧的「创建并获取链接」（会先打开创建弹窗）。
2. 选择节点类型。默认推荐 **VLESS + REALITY**，不需要域名与证书；也可以选择 Hysteria 2、AnyTLS 或 ShadowQUIC。
3. 节点名称可以留空，面板会自动生成。
4. 点击弹窗底部的「创建并获取链接」。

面板会自动完成以下工作：

- 创建一个已启用的入站，协议、端口、密码与密钥均由面板生成，端口在 `10000–60000` 中分配空闲值。
- 创建一个绑定到该节点的专属用户，并生成订阅 Token。
- 生成各客户端格式的订阅链接。

创建完成后，结果弹窗会显示专属用户名、订阅链接、二维码以及可展开的「单节点链接」。如果结果页提示链接指向内网或本机地址，请先到「设置 → 网络」填写公网地址，再重新复制链接。

## 第 4 步：导入客户端

1. 在结果弹窗的「客户端」下拉框中选择你使用的客户端，例如 Mihomo / Clash Meta、sing-box 或 v2rayN / v2rayNG。
2. 复制「订阅链接」，或直接扫描下方的二维码。
3. 在客户端中导入订阅并更新，选中刚创建的节点并启用代理，然后访问任意网站验证连通性。

不同协议支持的客户端不同。例如 ShadowQUIC 目前可由 Mihomo / Clash Meta 和 Shadowrocket 使用，结果页会自动隐藏其余客户端。客户端不支持订阅时，可以展开「单节点链接」复制节点 URI 导入。

## 第 5 步：确认节点正常

创建操作先写入数据库并立即返回，Mihomo 在后台合并配置，通常约 400 毫秒后生效。稍等片刻后可以这样确认：

- 在「入站管理」中查看节点的运行状态；状态异常时可以直接触发连接测试。
- 如果客户端无法连接，依次检查：
  - 云安全组和系统防火墙是否放行节点实际端口；协议需要 UDP 时，TCP 与 UDP 都要放行。
  - 「设置 → 网络」中的公网地址是否正确。若结果页提示使用了内网或本机地址，其他设备无法连接。
  - 客户端是否支持所选协议。
  - 面板服务是否正常：在服务器上执行 `sudo 3m-ui status`。

更多排查方法见 [故障排查](./troubleshoot)。

## 接下来

- 需要多用户、流量限额、到期时间或订阅拉取限制：进入「用户管理」，或阅读 [用户与流量](./users-traffic) 与 [用户限制](./users-limits)。
- 希望面板通过 HTTPS 访问或绑定域名：阅读 [SSL 证书](./ssl-cert)。
- 需要调整节点参数、传输层或安全层：阅读 [入站管理](./listeners)。
- 重装或迁移前做好备份：阅读 [备份与恢复](./backup-restore)。
- 日常管理：`sudo 3m-ui status` 查看状态，`sudo 3m-ui` 进入交互式管理菜单。
