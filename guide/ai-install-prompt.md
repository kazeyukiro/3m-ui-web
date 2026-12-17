---
title: AI 提示词安装
---

# AI 提示词安装

本页提供一段可以直接交给 AI 助手的安装提示词。将提示词整段粘贴到 ChatGPT、Claude 或 Cursor 等助手即可：提示词要求助手用简单的话逐步说明，先做只读检查、经你确认后再执行安装，安装完成后带你打开面板、一键创建节点并导入客户端；如果助手不能直接执行命令，它会逐条给出命令并等你贴回输出。

提示词正文同步维护在仓库的 `docs/ai-install-prompt.zh.txt` 和 `docs/ai-install-prompt.en.txt` 中，本页展示的内容与之相同；快速开始页与 README 中的起手提示词也使用同一份文本。

## 一键获取

用 `curl` 获取纯文本并直接写入剪贴板：

```bash
# 简体中文提示词
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | pbcopy        # macOS
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | xclip -sel clip # Linux X11
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | wl-copy       # Linux Wayland

# English prompt
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | pbcopy
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | xclip -sel clip
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | wl-copy
```

Windows（PowerShell）：

```powershell
curl.exe -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.zh.txt | Set-Clipboard
curl.exe -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/docs/ai-install-prompt.en.txt | Set-Clipboard
```

只需要查看时，去掉管道和 `pbcopy`、`xclip`、`wl-copy`、`Set-Clipboard` 即可。

## 提示词全文（简体中文）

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

::: warning 使用提示词时的注意事项
- 提示词要求助手先检查和汇报，得到确认后才开始安装；同时要求用新手能听懂的话说明，不知道你使用什么系统时会自行检查。助手直接执行，或先 `sudo su` 再操作，都属于偏离。
- 执行前应让助手打印将要运行的完整命令。提示词只允许使用官方脚本，改写下载地址、追加参数或替换镜像源都会绕过 `SHA256SUMS` 校验。
- `uname -m` 的 `x86_64` 对应 amd64，`aarch64` 对应 arm64。其他架构需要 `--no-mihomo`，并自备 Mihomo 内核。
- 面板端口默认为 8080。端口被占用时，用 `curl ... | sudo env PANEL_PORT=<端口> sh` 指定新端口，该变量只对新安装生效；已经安装的机器使用 `sudo 3m-ui config port <端口>`。
- 新安装会为面板分配随机路径（`web_path`），安装脚本末尾输出的 `Panel URL` 已经包含该路径。应以该行为准，直接访问根地址会返回 404。
- 已经安装的机器不要重复执行安装脚本，使用 `sudo 3m-ui update` 升级。
- 面板无法打开时，先核对 `Panel URL` 和端口，再运行 `sudo 3m-ui healthcheck`；仍然不可用才执行 `sudo 3m-ui reset-config --panel --yes`，该命令会停止服务并清空监听与 SSL 设置。
:::

## 测试 / 预发布通道（可选，非默认）

```text
若我明确要求预发布版，才执行：
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo env THREE_M_UI_CHANNEL=pre sh
已安装则用：sudo 3m-ui update pre
默认仍安装稳定版。
```

## 英文提示词

```text
Please install 3m-ui (a Mihomo server web management panel) on this Linux server. I am a beginner: explain in plain English, keep jargon to a minimum, and give me only one step at a time when I need to act.

If you cannot run commands on this server directly, send me the commands one at a time, say where to paste them, and wait for my output before continuing; do not dump all commands at once.

1. Read-only checks (do not change the system yet; the only exception is installing curl if missing)
Run each check and show the actual output, then tell me in one or two plain sentences whether the server is ready and what to watch out for.
- Permissions: confirm the current user is root or can use sudo; if not, stop and explain.
- Architecture: uname -m. x86_64 maps to amd64 and aarch64 maps to arm64, which can use the full bundle (panel + Mihomo core); other architectures need --no-mihomo and a core you supply — stop and tell me first.
- Init system: systemd if /run/systemd/system exists and systemctl works; otherwise openrc if rc-service is available; if neither, stop.
- Existing install: command -v 3m-ui, and whether /etc/3m-ui and /var/lib/3m-ui exist. If already installed, only sudo 3m-ui update is allowed; never reinstall over it.
- Port: use ss -ltn to check whether 8080 is in use. If it is, do not kill the process; tell me who owns it, pick a free port, and use curl ... | sudo env PANEL_PORT=<free port> sh for the install command (that variable only affects a new install).
- Network: curl -fsSI --max-time 8 https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh and whether github.com is reachable. If either fails, stop and report; do not switch mirrors or use a third-party script.
- If curl is missing, say so before installing it; do not upgrade unrelated packages.

2. Wait for my confirmation, then install
Summarise the checks in plain language and list the ports to open (the panel port, plus node ports needed for nodes created later), then pause until I reply "install".
Run exactly this line, unchanged and without splitting it:
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh
Forbidden: rewriting or proxying the URL, adding undocumented flags, switching to a third-party mirror, running sudo su first, disabling the firewall or SELinux, editing SSH config, deleting /etc/3m-ui or the database.

3. Verify after installation (tell me the key output)
- From the install output, note the Panel URL, Initial administrator (admin) and Initial password. Tell me the initial password only here, and remind me not to post it publicly; if it is lost, run sudo 3m-ui reset-admin.
- Run sudo 3m-ui status and confirm the service is running (Status: running); run sudo 3m-ui healthcheck (no output and exit code 0 means healthy) and sudo 3m-ui version.
- Tell me clearly: open Panel URL in a browser (http://SERVER_IP:8080/RANDOM/). The random path must be kept; opening http://SERVER_IP:8080/ returns 404, which is normal — do not change the config or reinstall because of it. If the address is lost, run sudo 3m-ui and choose "Access info" from the menu.
- Explain the next steps in plain language:
  - Open Panel URL in a browser, sign in with admin and the initial password, and change the password when prompted.
  - Click the "One-click node" card at the top of the dashboard, choose VLESS + REALITY (recommended, no domain or certificate needed), leave the name empty or fill it in, then click "Create and get link".
  - In the result dialog choose a client (Mihomo / Clash, sing-box, v2rayN / v2rayNG, etc.), copy the subscription link or scan the QR code, import it, select the node and test the connection.
  - If the page will not open or the client cannot connect, first check that the cloud security group / host firewall allows the panel port and the node's actual port (allocated in 10000–60000; allow TCP/UDP as the protocol requires), and check the public address under Settings → Network. Only tell me which ports to open; do not change firewall or security-group rules yourself.

4. On failure
Run sudo 3m-ui logs first and work from the error, then give simple troubleshooting steps. Do not invent commands, reinstall over the problem, or switch to an unofficial source. To change the panel port after installation, use sudo 3m-ui config port <PORT>. Only if the panel is unreachable and the cause is unclear, consider sudo 3m-ui reset-config --panel --yes — explain beforehand that it stops the service and clears the listen and SSL settings.

Docs: https://3m-ui.top/en/guide/quick-start · https://3m-ui.top/en/guide/ai-install-prompt · https://github.com/kazeyukiro/3m-ui
```

## 安全说明

提示词只引导使用本仓库 `scripts/install.sh` 提供的官方一键脚本，下载内容按 `SHA256SUMS` 校验。需要校验发布来源时，可以设置 `THREE_M_UI_VERIFY_COSIGN=1`，安装脚本会调用 `cosign` 验证签名，该功能要求系统已经安装 `cosign`。

不要让 AI 助手改写下载地址、追加不明参数或替换为第三方镜像源，这些做法都会绕过校验。完整的安装、升级与恢复说明见 [安装文档](./install)。
