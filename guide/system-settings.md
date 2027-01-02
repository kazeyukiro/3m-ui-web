---
title: 系统设置
description: 3m-ui · 系统设置
---

# 系统设置

多数运维项位于「系统设置」，存于数据库，通常无需修改 `config.yaml`。

## 设置分组

常见分组如下：

- 面板 / 外观：端口、监听地址、公网 URL、语言与主题；界面样式见 [自定义 CSS](./custom-css)。
- 访问档案、Telegram。
- 安全与备份：密码、两步验证、GitHub OAuth、备份恢复。
- 订阅页。
- 证书 / SSL。
- 反代与 Geo：GeoIP / GeoSite、Cloudflare WARP、证书与反代模板。
- 流量重置与历史保留：全局重置、保留天数与清除全部历史，见 [流量历史与实时速率](./traffic-history)。
- 系统操作：重启面板、面板更新、隧道健康自愈。
- 关于。

修改 SSL 或监听项后通常需重启面板进程才完全生效。

## Cloudflare WARP

一键注册生成 Mihomo outbound 的 YAML 片段；注册前选 WireGuard 或 MASQUE，生成的 YAML 会尽量自动复制并显示在弹窗中。MASQUE 要求 Mihomo 构建支持 `type: masque`。

接口 `POST /api/v1/system/templates/warp/register?mode=wireguard|masque|both` 不自动注入 Routing 模板，需把 YAML 粘贴到客户端或手动添加的 outbound。另见 [Cloudflare WARP](./warp)。

## 系统操作（重启与更新）

「系统操作」区域（系统设置 → 系统操作）提供网页端管理，无需 SSH；另含 [隧道健康自愈](./tunnel-health)，隧道不可用时按配置自动重启内核。

### 重启面板

点击「立即重启」优雅重启面板进程：面板调用 `os.Exit(0)`，由 systemd 的 `Restart=always` 自动拉起；网页端轮询 `/api/v1/health`，恢复后自动刷新，通常耗时 2–3 秒。

用于修改需重启配置后，或面板异常时。

API：`POST /api/v1/system/restart`

### 面板更新

打开「系统操作」页时，面板自动检查 GitHub 上的最新 3m-ui 版本，同时查询稳定通道（`/releases/latest`）与预发通道（`/releases/tags/pre`）。

页面显示：

- **当前版本**：已安装版本与通道标记，青色「稳定版」，紫色「预发布版」。
- **切换渠道**：分段控件，在稳定版与预发布版间切换，选项内联显示该通道最新版本 tag。
- **最新版本**：当前选中通道的最新版本。
- 新版提示：有更新显示绿色「有新版本」，否则灰色「已是最新」。
- 所选通道的 GitHub release 更新说明，可折叠。

「检查更新」重新检查；「立即更新」仅在存在更新时可用，点击后按所选通道在后台触发 `update.sh`，下载对应版本、替换自身并自动重启。网页端轮询健康检查超时 120 秒，更新通常耗时 30–60 秒。

**切换通道**：稳定版下选择「预发」并点击「立即更新」，下载最新预发构建并切到 pre 通道；预发版下选择「稳定」切回最新稳定版。通道由 `update.sh` 持久化到 `/usr/local/lib/3m-ui/CHANNEL`。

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

GitHub 不可达时（如防火墙或网络封锁），面板显示回退提示：*"无法检查更新（GitHub API 不可达）。通过 SSH 更新：3m-ui update"*。

预发版地址：[https://github.com/kazeyukiro/3m-ui/releases/tag/pre](https://github.com/kazeyukiro/3m-ui/releases/tag/pre)

## 日志 API

- 核心日志：`GET /api/v1/mihomo/logs`。
- 面板日志：`GET /api/v1/system/panel-logs`。

「运行日志」页的两个 Tab 分别对应上述接口。OpenAPI 规格由 `GET /api/v1/openapi.yaml` 提供（需登录），源文件在主仓库 `backend/internal/docs/openapi.yaml`。

## 日志清理

「运行日志」页的「清空」经确认后，清空面板日志、Mihomo 日志，并原地截断 OpenRC 的服务日志文件（`/var/log/3m-ui/3m-ui.log`，旧版为 `<数据目录>/logs/3m-ui.log`），完成后提示清理数量。流量统计和用户数据不受影响。

「系统设置 → 流量重置 → 日志清理」设置自动清理：

- **保留天数**：删除超过该天数的日志，默认 7；0 表示不按时间清理。
- **日志文件大小上限（MB）**：服务日志文件超过上限时，保留最新的约一半内容，默认 10；0 表示不限制大小。
- 每分钟检查一次。systemd 下日志写入 journald，由 journald 自身的限制管理。

API：

- `POST /api/v1/system/logs/clear`：立即清空，返回清理的行数和文件结果。
- `GET /api/v1/system/logs/cleanup`：读取策略和当前日志大小。
- `PUT /api/v1/system/logs/cleanup`：保存策略，请求体 `{"retention_days":7,"max_size_mb":10}`。
