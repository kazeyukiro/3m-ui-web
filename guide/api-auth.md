---
title: API 与鉴权
description: 3m-ui · API 与鉴权
---

# API 与鉴权

## 接口与鉴权

HTTP API 的前缀为 `/api/v1`，支持两种会话方式：

- **浏览器（内置 Web UI）**：`POST /api/v1/auth/login` 成功后，服务端把会话 JWT 写入名为 `3m_ui_session` 的 Cookie（`HttpOnly`、`SameSite=Lax`、`Path=/`；HTTPS 或带 `X-Forwarded-Proto: https` 时加 `Secure`，有效期 24 小时）。Web UI 在所有请求上携带 `X-3m-UI-Client: web`，登录响应中不再返回 `token`。使用 Cookie 鉴权的写请求（`POST` / `PUT` / `PATCH` / `DELETE`）必须带 `X-3m-UI-Client: web`，否则返回 `403 missing web client header`，用于防御 CSRF；`GET` / `HEAD` / `OPTIONS` 不受此限制。页面启动时调用 `GET /api/v1/auth/me` 恢复会话；退出登录调用 `POST /api/v1/auth/logout` 清除 Cookie。
- **API 客户端（脚本、多机节点等）**：`POST /api/v1/auth/login` 不带 `X-3m-UI-Client: web` 时，响应体仍包含 `token`；受保护路由携带 `Authorization: Bearer <token>` 即可，不需要该自定义头。

JWT 为无状态令牌，登出只清除 Cookie，不会在服务端吊销令牌。修改密码、启用或停用 TOTP、执行 `3m-ui reset-admin` 都会递增 `session_version`，此前签发的所有会话随即失效（`401`）；修改密码与 TOTP 操作会为当前请求签发新会话（浏览器写入新 Cookie，API 客户端在响应体返回新 `token`）。

设置 `must_change_password` 后，改密完成之前只允许访问改密接口和少量鉴权路由。

### OpenAPI

机器可读的规格文件位于 `GET /api/v1/openapi.yaml`，管理员路由需要携带 JWT（浏览器 Cookie 或 `Authorization: Bearer`）。

### 节点与用户 —— 内核异步应用

创建、更新或删除节点时，写入面板数据库后接口即返回，Mihomo 的 `ApplyConfig` 在后台运行，去抖约 400ms。会改变凭证的用户创建和更新采用同样的模式。`201` 或 `200` 不代表内核已经完成重载；需要同步重载时，使用 OpenAPI 中的节点重载或内核重启接口。

一键创建完整节点使用 `POST /api/v1/nodes/one-click`，请求体为 JSON `{"protocol":"vless","name":"可选"}`，接口会自动创建入站、绑定用户并返回订阅链接。只需要协议与名称时，可以使用 `POST /api/v1/nodes/quick`，别名为 `/listeners/quick`。

### 仪表盘进程用量

`GET /api/v1/dashboard` 除主机指标外，还包含各进程的采样数据：

- `panel`：3m-ui 进程，包含 `pid`、`cpu_percent`、`memory_used` 和 `memory_percent`。

- `core`：受管 Mihomo 进程，字段与 `panel` 相同，内核停止时取值为 0。

`memory_used` 与系统卡片采用同一口径：容器内取 cgroup 的工作集，即 `memory.current` 减去 `inactive_file`，再按两个进程的 PSS（`/proc/<pid>/smaps_rollup`）比例分配。PSS 将每个共享页按映射它的进程数均分，因此两行相加不会重复计算共享库；`smaps_rollup` 不可读时，权重回退为 RSS。cgroup 与 PSS 都不可读时，直接报告 RSS，并按系统总内存计算百分比。

CPU 数值为短时增量，间隔后的首次采样可能接近 0。完整规格见 `GET /api/v1/openapi.yaml`。

### 隧道健康自愈

隧道健康监视器的配置、运行状态与手动探测通过 `/api/v1/tunnel-health` 下的专用端点提供，机器可读规格见 OpenAPI：

- `GET/PUT /api/v1/tunnel-health/settings`：读取或保存监视器配置，保存后立即应用到运行中的监视器。
- `GET /api/v1/tunnel-health/status`：读取连续失败次数、累计重启次数，以及最近一次探测、重启和错误的时间。
- `POST /api/v1/tunnel-health/test`：执行一次探测并报告结果，不触发重启，也不要求内核正在运行。

配置项、探测判定与重启行为的细节见 [隧道健康自愈](./tunnel-health)。


## 内部 API 分组

面板内嵌的机器可读规格由 `GET /api/v1/openapi.yaml` 提供，除鉴权、节点、用户与隧道接口外，还收录以下管理端点，均要求管理员 JWT：

| 分组 | 端点 | 说明 |
| --- | --- | --- |
| TOTP 恢复码 | `GET/POST/DELETE /auth/totp/recovery`、`POST /auth/totp/setup`、`POST /auth/totp/enable`、`POST /auth/totp/disable` | 生成与撤销一次性恢复码；`POST /auth/login` 接受 `totp_code` 与 `recovery_code`，`GET /auth/me` 返回剩余数量。 |
| 面板迁移 | `POST /system/backup/migrate/preview`、`POST /system/backup/migrate/import`、`GET /system/backup/migrate/log` | 支持 3x-ui、s-ui 备份与 Xray `config.json`；导入出站、策略组与路由规则，并下载转换日志。 |
| 订阅模板 | `/sub-templates`、`/sub-templates/active`、`/sub-templates/fetch-url`、`/sub-templates/{id}`、`/sub-templates/{id}/fetch` | 管理内置、自定义与链接模板；用户订阅 URL 支持 `?template=<id>`。 |
| 服务端订阅源 | `/config/proxy-providers/status`、`/config/proxy-providers/{name}/update`、`/config/server-outbound-groups/{name}/runtime`、`/config/server-outbound-groups/{name}/select` | 查看与刷新 Mihomo `proxy-providers`，读取策略组运行状态并切换 select 组节点；`PATCH /config/server-routing` 接受 `proxyProviders`。 |
| VPNGate | `GET /vpngate/servers`、`POST /vpngate/import` | 查询公共节点并导入为原生 `openvpn` 服务端出站；导入后仍需应用配置。 |

## GitHub OAuth

启用后，`GET /api/v1/auth/oauth/github/start` 会跳转到 GitHub。回调不再把 JWT 放进 URL：验证通过后跳转到 `/login?oauth_code=<一次性代码>`（90 秒内有效，只能兑换一次），Web UI 随即调用 `POST /api/v1/auth/oauth/github/exchange`（请求体 `{"code":"..."}`）兑换会话，服务端写入 `3m_ui_session` Cookie；非 Web 客户端调用该接口时，响应体包含 `token`。兑换成功返回 `username` 与 `must_change_password`，失败跳转 `/login?oauth_error=...`。管理员配置接口为 `GET/PUT /api/v1/auth/oauth/github/settings`。
