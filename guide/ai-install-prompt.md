---
title: AI 提示词安装
---

# AI 提示词安装

本页提供一段可以直接交给 AI 助手的安装提示词。将提示词粘贴到 ChatGPT、Claude 或 Cursor 等助手，并补充系统版本（如 Ubuntu 22.04）、是否有 root SSH 权限、是否已经安装过 3m-ui。

提示词正文同步维护在仓库的 `docs/ai-install-prompt.zh.txt` 和 `docs/ai-install-prompt.en.txt` 中，本页展示的内容与之相同。README 和其他文档都指向本页，不再另行复制，以免多处副本出现差异。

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
请在这台 Linux VPS 上安装 3m-ui（Mihomo 服务端 Web 管理面板）。

先做只读检查并把结果汇报给我，等我确认后再执行安装。检查期间不要改动系统，唯一例外是缺少 curl 时可以先安装 curl。

一、检查（逐条给出实际输出）
1. 架构：uname -m。x86_64 对应 amd64，aarch64 对应 arm64，这两种可以使用完整包（面板 + Mihomo 内核）。其它架构必须加 --no-mihomo，Mihomo 内核需自备，先告诉我再继续。
2. init：若 /run/systemd/system 存在且 systemctl 可用，为 systemd；否则若 rc-service 可用，为 openrc；两者都没有就停下，不要继续安装。
3. 是否已安装：command -v 3m-ui，以及 /etc/3m-ui、/var/lib/3m-ui 是否存在。若已安装，只允许 sudo 3m-ui update，不要重新安装覆盖。
4. 端口：8080 是否已被监听（ss -ltn）。被占用时不要结束占用进程，报告占用者，并建议在安装命令的 sudo 与 sh 之间插入 env PANEL_PORT=<端口>（即 curl ... | sudo env PANEL_PORT=<端口> sh）；该变量只对新安装生效。
5. 网络：curl -fsSI --max-time 8 https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh 是否成功，以及 github.com 是否可访问。任一失败就停下报告，不要切换镜像源，也不要改用第三方脚本。
6. 若缺少 curl，先说明再安装；不要顺手升级其它软件包。

二、安装（我确认后）
只运行下面这一条，保持原样，不要拆开或改写：
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh

禁止：改写或代理下载地址、追加未说明的参数、替换为第三方镜像、先执行 sudo su、关闭防火墙或 SELinux、修改 SSH 配置、删除 /etc/3m-ui 或数据库。

三、安装后验证（把输出原样贴给我）
1. sudo 3m-ui status：确认服务为 running，并记录 Panel URL。
2. sudo 3m-ui healthcheck：无输出且退出码为 0 表示面板健康。
3. sudo 3m-ui version。
4. 端口未放行时，只列出需要在云安全组或本机防火墙放行的端口（面板端口与后续节点端口），不要自行修改规则。

四、必须明确提醒我
- admin 初始密码只在安装输出中出现一次，之后不再完整显示；遗失可用 sudo 3m-ui reset-admin 重置。不要把密码写进文件、命令历史或任何公开渠道。
- 新安装会为面板分配随机路径，必须使用 Panel URL（形如 http://服务器IP:8080/随机串/）。直接访问 http://服务器IP:8080/ 会返回 404，不要因此修改配置或重装。
- 首次登录后立即修改密码。

五、失败时
先看 sudo 3m-ui logs 的报错，再给出排查步骤；不要臆造命令，不要用重装掩盖问题，不要切换到非官方安装源。修改面板端口用 sudo 3m-ui config port <端口>。只有在面板完全无法访问且原因不明时，才考虑 sudo 3m-ui reset-config --panel --yes，执行前先说明它会停止服务并清空监听与 SSL 设置。

六、参考
https://3m-ui.top/guide/ai-install-prompt 与 https://github.com/kazeyukiro/3m-ui
```

::: warning 使用提示词时的注意事项
- 提示词要求助手先检查和汇报，得到确认后才开始安装。助手直接执行，或先 `sudo su` 再操作，都属于偏离。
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
Install 3m-ui (a Mihomo server web panel) on this Linux VPS.

Start with read-only checks and report back. Do not make changes until I confirm. The only exception is installing curl if it is missing.

1. Checks (show the actual output for each)
- Architecture: uname -m. x86_64 maps to amd64 and aarch64 maps to arm64; both can use the full bundle (panel + Mihomo core). Any other architecture needs --no-mihomo and a core you supply — tell me before continuing.
- Init: systemd if /run/systemd/system exists and systemctl is available; otherwise openrc if rc-service is available; if neither, stop and do not install.
- Existing install: command -v 3m-ui, plus whether /etc/3m-ui and /var/lib/3m-ui exist. If installed, only sudo 3m-ui update — never reinstall over it.
- Port: is 8080 already listening (ss -ltn)? Do not kill the process holding it. Report the owner and suggest inserting env PANEL_PORT=<port> between sudo and sh (curl ... | sudo env PANEL_PORT=<port> sh) for a fresh install; that variable only affects a new install.
- Network: curl -fsSI --max-time 8 https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh, and whether github.com is reachable. If either fails, stop and report; do not switch mirrors or use a third-party script.
- If curl is missing, say so before installing it; do not upgrade unrelated packages.

2. Install (after I confirm)
Run exactly this, unchanged, without splitting or rewriting it:
curl -fsSL https://raw.githubusercontent.com/kazeyukiro/3m-ui/main/scripts/install.sh | sudo sh

Do not rewrite or proxy the URL, add undocumented flags, switch to a third-party mirror, run sudo su first, disable the firewall or SELinux, edit SSH config, or delete /etc/3m-ui or the database.

3. Verify and paste the output
- sudo 3m-ui status: confirm the service is running and record the Panel URL.
- sudo 3m-ui healthcheck: no output and exit code 0 means the panel is healthy.
- sudo 3m-ui version.
- If a port is closed, only list what must be opened in the cloud security group or host firewall (panel port and later node ports). Do not change the rules yourself.

4. Tell me explicitly
- The admin password is printed once and never shown in full again; sudo 3m-ui reset-admin issues a new one. Never write it to a file, shell history or any public channel.
- A new install uses a random panel path. Use the Panel URL (http://SERVER_IP:8080/RANDOM/); http://SERVER_IP:8080/ returns 404. Do not change the config or reinstall because of that 404.
- Change the password on first login.

5. On failure
Read sudo 3m-ui logs first and work from the error. Do not invent commands, reinstall over the problem, or switch to an unofficial source. Change the panel port with sudo 3m-ui config port <port>. Only if the panel is unreachable and the cause is unclear, consider sudo 3m-ui reset-config --panel --yes — and explain beforehand that it stops the service and clears the listen and SSL settings.

6. Docs
https://3m-ui.top/en/guide/ai-install-prompt and https://github.com/kazeyukiro/3m-ui
```

## 安全说明

提示词只引导使用本仓库 `scripts/install.sh` 提供的官方一键脚本，下载内容按 `SHA256SUMS` 校验。需要校验发布来源时，可以设置 `THREE_M_UI_VERIFY_COSIGN=1`，安装脚本会调用 `cosign` 验证签名，该功能要求系统已经安装 `cosign`。

不要让 AI 助手改写下载地址、追加不明参数或替换为第三方镜像源，这些做法都会绕过校验。完整的安装、升级与恢复说明见 [安装文档](./install)。
