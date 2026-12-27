---
title: 系统设置
description: 3m-ui · 系统设置
---

# 系统设置

多数运维项集中在「系统设置」中，保存在数据库里，通常不需要修改 `config.yaml`。

## 设置分组

常见分组如下：

- 面板 / 外观：端口、监听地址、公网 URL、语言与主题；自定义界面样式见 [自定义 CSS](./custom-css)。
- 访问档案、Telegram。
- 安全与备份：密码、两步验证、GitHub OAuth、备份与恢复。
- 订阅页。
- 证书 / SSL。
- 反代与 Geo：GeoIP / GeoSite、Cloudflare WARP、证书与反代模板。
- 流量重置与历史保留：全局流量重置、历史保留天数与清除全部流量历史，见 [流量历史与实时速率](./traffic-history)。
- 系统操作：重启面板、面板更新、隧道健康自愈。
- 关于。

修改 SSL 或监听相关项后，通常需要**重启面板进程**才能完全生效。

## Cloudflare WARP

一键注册会生成 Mihomo outbound 的 YAML 片段。注册前需要选择 **WireGuard** 或 **MASQUE**，生成的 YAML 会尽量自动复制，并显示在主题化的弹窗中。MASQUE 要求 Mihomo 构建支持 `type: masque`。

接口为 `POST /api/v1/system/templates/warp/register?mode=wireguard|masque|both`，它不会自动注入 Routing 模板，需要把 YAML 粘贴到客户端或手动添加的 outbound 中。另见 [Cloudflare WARP](./warp)。

## 系统操作（重启与更新）

「系统操作」区域（系统设置 → 系统操作）提供面板的网页端管理，无需 SSH。该区域还包含 [隧道健康自愈](./tunnel-health)，用于在隧道不可用时按配置自动重启内核。

### 重启面板

点击「立即重启」会优雅重启 3m-ui 面板进程：面板调用 `os.Exit(0)`，由 systemd 的 `Restart=always` 自动拉起；网页端轮询 `/api/v1/health`，面板恢复后自动刷新，通常耗时 2–3 秒。

在修改需要重启的配置之后，或面板行为异常时使用。

API：`POST /api/v1/system/restart`

### 面板更新

打开「系统操作」页时，面板会自动检查 GitHub 上的最新 3m-ui 版本，同时查询稳定通道（`/releases/latest`）和预发通道（`/releases/tags/pre`）。

页面显示：

- **当前版本**：已安装的版本和通道标记，青色为「稳定版」，紫色为「预发布版」。
- **切换渠道**：分段控件，在**稳定版**和**预发布版**之间切换，每个选项内联显示该通道的最新版本 tag。
- **最新版本**：当前选中通道的最新版本。
- 新版提示：有更新时显示绿色「有新版本」，否则显示灰色「已是最新」。
- 目标通道 GitHub release 更新说明，可折叠展开。

点击「检查更新」可以重新检查；「立即更新」仅在存在更新时可用，点击后按所选通道在后台触发 `update.sh`，下载对应版本、替换自身并自动重启。网页端轮询健康检查的超时为 120 秒，更新通常耗时 30–60 秒。

**切换通道**：当前为稳定版时，选择「预发」并点击「立即更新」，会下载最新的预发构建并把面板切换到 pre 通道；当前为预发版时，选择「稳定」则切回最新稳定版。通道由 `update.sh` 持久化到 `/usr/local/lib/3m-ui/CHANNEL`。

API：

```bash
# 检查更新（同时返回稳定 + 预发信息）
curl -H "Authorization: Bearer <token>" \
  https://panel.example.com/api/v1/system/update-info

# 更新到最新稳定版
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"channel":"stable"}' \
  https://panel.example.com/api/v1/system/update

# 切换到预发通道
curl -X POST -H "Authorization: Bearer <token>" -H "Content-Type: application/json" \
  -d '{"channel":"pre"}' \
  https://panel.example.com/api/v1/system/update
```

GitHub 不可达时（例如受防火墙或网络封锁影响），面板会显示回退提示：*"无法检查更新（GitHub API 不可达）。通过 SSH 更新：3m-ui update"*。

预发版地址：[https://github.com/kazeyukiro/3m-ui/releases/tag/pre](https://github.com/kazeyukiro/3m-ui/releases/tag/pre)

## 日志 API

- 核心日志：`GET /api/v1/mihomo/logs`。
- 面板日志：`GET /api/v1/system/panel-logs`。

面板「运行日志」页的两个 Tab 分别对应上述接口。OpenAPI 规格由 `GET /api/v1/openapi.yaml` 提供（需登录），源文件位于主仓库的 `backend/internal/docs/openapi.yaml`。
