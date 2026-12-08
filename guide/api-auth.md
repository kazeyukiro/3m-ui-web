---
title: API 与鉴权
description: 3m-ui · API 与鉴权
---

# API 与鉴权

## 接口与鉴权

HTTP API 前缀为 `/api/v1`。登录返回 JWT Bearer token；受保护路由要求 `Authorization: Bearer <token>`。

若设置 `must_change_password`，在改密完成前仅允许改密与少量鉴权路由。

### OpenAPI

机器可读规格：`GET /api/v1/openapi.yaml`（多数安装需要 JWT）。

### 节点与用户 —— 内核异步应用

创建、更新或删除节点在面板数据库写入后即返回。Mihomo `ApplyConfig` 在后台运行（去抖约 400ms）。会改变凭证的用户创建/更新使用同样的模式。`201`/`200` 不代表内核已完成重载；需要同步重载请使用 OpenAPI 中的节点重载 / 内核重启接口。

一键创建完整节点：`POST /api/v1/nodes/one-click`，JSON `{"protocol":"vless","name":"可选"}`，自动创建入站、绑定用户并返回订阅链接。仅需协议与名称时可用 `POST /api/v1/nodes/quick`（别名 `/listeners/quick`）。

### 仪表盘进程用量

`GET /api/v1/dashboard` 除主机指标外还包含每进程采样：

- `panel` — 3m-ui 进程（`pid`、`cpu_percent`、`memory_used`、`memory_percent`）

- `core` — 受管 Mihomo 进程（字段相同；内核停止时为 0）

`memory_used` 与系统卡片使用同一口径：容器内取 cgroup 的工作集（`memory.current` 减去 `inactive_file`），再按两个进程的 PSS（`/proc/<pid>/smaps_rollup`）比例分配。PSS 把每个共享页按映射它的进程数均分，因此两行相加不会重复计算共享库；读不到 `smaps_rollup` 时权重回退为 RSS。若 cgroup 与 PSS 均不可读，则直接报告 RSS，并按系统总内存计算百分比。

CPU 为短时增量（间隔后首次采样可能接近 0）。完整规格：`GET /api/v1/openapi.yaml`。

### 隧道健康自愈

隧道健康监视器的配置、运行状态与手动探测通过 `/api/v1/tunnel-health` 下的专用端点提供，机器可读规格见 OpenAPI：

- `GET/PUT /api/v1/tunnel-health/settings` — 读取 / 保存监视器配置；保存后立即应用于运行中的监视器。
- `GET /api/v1/tunnel-health/status` — 读取连续失败次数、累计重启次数及最近探测、重启、错误时间。
- `POST /api/v1/tunnel-health/test` — 执行一次探测并报告结果，不触发重启，也不要求内核正在运行。

配置细节、探测判定与重启行为见[隧道健康自愈](./tunnel-health)。


## GitHub OAuth

启用后 `GET /api/v1/auth/oauth/github/start` 跳转 GitHub；回调签发与密码登录相同的 JWT（浏览器回到 `/login?oauth_token=...`）。管理员配置：`GET/PUT /api/v1/auth/oauth/github/settings`。
