---
title: API 与鉴权
description: 3m-ui · API 与鉴权
---

# API 与鉴权

## 接口与鉴权

HTTP API 的前缀为 `/api/v1`。登录接口返回 JWT Bearer token，受保护的路由要求请求头携带 `Authorization: Bearer <token>`。

设置 `must_change_password` 后，改密完成之前只允许访问改密接口和少量鉴权路由。

### OpenAPI

机器可读的规格文件位于 `GET /api/v1/openapi.yaml`，多数安装需要携带 JWT。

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


## GitHub OAuth

启用后，`GET /api/v1/auth/oauth/github/start` 会跳转到 GitHub，回调签发的 JWT 与密码登录相同，浏览器随后回到 `/login?oauth_token=...`。管理员配置接口为 `GET/PUT /api/v1/auth/oauth/github/settings`。
