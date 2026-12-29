---
title: Tsubasa 入站与出站
description: 3m-ui · mihomo Alpha 的 Tsubasa v2 Streams 协议
---

# Tsubasa 入站与出站

Tsubasa v2 Streams 是 Mihomo Alpha 分支在 2026 年 12 月 29 日引入的 UDP 流传输协议（提交 `3f82d2bf`、`6d6c306d`）。面板从同一提交起支持其入站监听器与订阅客户端出站字段。

## 核心版本要求

Tsubasa 仅存在于 `Prerelease-Alpha` 构建中，**稳定版 `v1.19.36` 不包含该协议**。已验证的版本为 `Mihomo Meta alpha-6d6c306 linux amd64 with go1.26.12`（2026-12-29 15:43 UTC 构建，标签 `with_gvisor`）。需要在面板中使用 Tsubasa 时，应先在「核心管理」中切换至 `Prerelease-Alpha` 通道并升级内核；使用稳定版内核时，保存的 Tsubasa 监听器不会生效。

## 协议边界

- 入站与出站均仅承载 **Streams TCP 与 UDP**，使用 wire v2 格式。
- 入站同一端口自动识别普通 UDP、obfs 与 QUIC 外观；多端口写法如 `15300-15307` 共享会话，可向客户端通告最多 64 个端口。
- 原版 `tsubasa-tun` 仅传输 IP 包、`tsubasa-client` 仅转发 UDP 负载，二者均不支持 Streams，不能与本章入站配合使用。`yamabiko` 客户端须在 `[streams]` 下设置 `tcp = true` 与 `udp = true`。
- 出站对接原版服务端时，需使用 `tsubasa-tun -mode server` 并在配置中开启 `streams = true`；原版 `tsubasa-server` 仅支持固定目标的 UDP 转发，不能与此出站配合。

## 凭据与面板行为

入站支持共享 `password`、`users`（用户名到密码的映射）与 `peers`（同用户名多密码轮换，可逐条以 `refuse` 停用旧密码）三种凭据形式，可并用；`users` 与 `peers` 合计不超过 64 条，密码不得重复。`refuse` 按用户名拒绝该用户的所有密码，原因不能为空。

- 新建监听器时，若未填写共享密码，面板自动生成 32 字符随机密码。
- 绑定面板用户后，监听器编译为 `users` 映射并移除共享密码，认证凭据以绑定用户为准。
- 高级 JSON 编辑器可配置 `users`、`peers`、`refuse`、`window`、`conn-window`、`look-site` 以及 FEC 细分参数。
- 表单中的「协议」页签提供共享密码、MTU、数据报策略、发送速率上限与混淆前缀；「传输」页签提供 UDP FEC 开关。Tsubasa 没有 TLS 证书字段，也没有 WS、gRPC、XHTTP 传输层。

## 入站字段

字段与 Mihomo `listener/inbound/tsubasa.go` 的 `TsubasaOption` 一致，通用字段 `name`、`type`、`listen`、`port` 由面板托管。

| 字段 | 类型 | 说明 |
|------|------|------|
| `password` | string | 共享密码；有 `users` 或 `peers` 时可省略。 |
| `users` | map | 用户名到密码的映射。 |
| `refuse` | map | 用户名到停用原因的映射，原因不可为空。 |
| `peers` | array | 附加凭据项 `{username, password, refuse}`，供多密码轮换。 |
| `idle` | duration | 普通会话空闲超时，默认 `2m`；可恢复会话最多保留 `24h`。 |
| `window` | string | 需避开的 IPv4 总包长范围，如 `340-560`，包含 IP 与 UDP 头。 |
| `policy` | string | `auto`、`padup` 或 `split`，默认 `auto`。 |
| `mtu` | integer | 外层 UDP 负载上限，范围 `508`–`65507`，默认 `1452`。 |
| `conn-window` | size | 单连接总接收窗口，至少 `256K`，服务端默认 `64M`。 |
| `stream-window` | size | 单流接收窗口，默认取总窗口的 1/4，最多增至 1/2。 |
| `stream-send-buffer` | size | 每条流的发送缓冲区。 |
| `max-rate` | rate | 该监听器所有客户端共享的流发送速率，支持 `k`、`M`、`G`，默认不限速。 |
| `tail-repair`、`reorder`、`cc`、`fec`、`harq` | boolean | 流尾修复、UDP 重排、流内拥塞控制、UDP 纠错与额外修复包请求。 |
| `reorder-hold`、`reorder-depth` | duration / integer | 重排等待时长与深度，深度向上取整到 2 的幂。 |
| `fec-gen`、`fec-min`、`fec-max`、`fec-flush`、`fec-adapt`、`fec-target` | integer / duration / float | 分组纠错的每组源包数、修复包上下限、刷新与自适应间隔、恢复后目标丢包率。 |
| `obfs-prefix` | string | obfs 回包前缀，`none` 或 `tls`。 |
| `look-site` | string | 站点采样与 QUIC 回落使用的 HTTP/3 地址，`auto`、指定 `host:port` 或 `none`。 |

休眠会话共用 `64 MiB` 的估算内存预算；超出预算或会话数达上限时，优先回收较久未活动的会话。站点采样与普通 QUIC 回落均通过 `INNER` 转发，由路由规则控制。

## 出站字段

字段与 Mihomo `adapter/outbound/tsubasa.go` 的 `TsubasaOption` 一致。必填项为 `name`、`type: tsubasa`、`server`、`port`、`password`。

常用可选字段：`udp`、`paths`（每方向路径上限 `1`–`16`）、`also`（同服务器其他地址）、`servers`（共享密码的备用服务器）、`keepalive`（默认 `15s`，QUIC 外观下配置值不小于 `15s` 时使用 `27s`）、`hop`（QUIC 外观默认 `15m`）、`mtu`、`window`、`policy`、`conn-window`、`stream-window`、`stream-send-buffer`、`max-rate`、`tail-repair`、`reorder`、`reorder-hold`、`reorder-depth`、`fec` 及 `fec-*` 系列、`harq`、`cc`、`obfs`、`obfs-prefix`、`autotune`、`look`、`look-name`、`hello`、`rests`、`dialer-proxy`。校准相关字段为 `calibrate`、`calibrate-sizes`、`calibrate-min`、`calibrate-max`、`calibrate-repeat`、`calibrate-timeout`、`calibrate-interval`、`pmtu`。

校验约束包括：`obfs` 与 `look` 互斥；`obfs-prefix` 要求同时启用 `obfs`；`autotune` 要求启用 `obfs` 且间隔大于 0；`rests`、`look-name` 要求 `look: quic`；`dialer-proxy` 须支持 UDP。

## 订阅导出与分享

Tsubasa 没有统一的上游分享 URI 规范，面板不为其编造链接：

- 单节点接口 `GET /api/v1/nodes/{id}/uri` 返回空的 `uris` 数组，在 `client_yaml` 中给出 `type: tsubasa` 的 Mihomo 客户端配置。
- Mihomo / Clash Meta YAML 订阅会导出 Tsubasa 节点，携带 `server`、`port`、`password`、`udp: true`，以及入站与出站共有的传输参数。
- 入站 `obfs-prefix` 非 `none` 时，客户端导出同时写入 `obfs: true` 与同值 `obfs-prefix`，以满足核心对 `obfs-prefix requires obfs` 的校验。
- `look-site` 属于入站字段，不写入客户端配置。
- `?target=v2ray` / `base64` / `uri` / `raw` 分享链接，以及 Shadowrocket、Loon、Surge、Quantumult X、sing-box 订阅均不包含该节点。

## 真机验证记录

2026-12-30 在隔离环境以 `alpha-6d6c306` 二进制验证：

1. 由面板 `GenerateListenersForExport` 生成的 Tsubasa 入站配置，与 `TsubasaCompiler.BuildShare` 生成的客户端 YAML，各自通过 `mihomo -t` 配置校验。
2. 同时启动服务端与客户端，通过客户端 `mixed-port` 发起 HTTPS 请求，日志显示请求经 `tsubasa-in` 发出并由服务端完成直连；Cloudflare trace 返回出口 IP `85.149.212.28`，`https://captive.apple.com` 返回 HTTP 200。
3. 首次验证时发现入站设置 `obfs-prefix: tls` 后，客户端仅导出 `obfs-prefix` 而未导出 `obfs: true`，核心报 `tsubasa: obfs-prefix requires obfs`。修正导出映射后，上述校验与隧道连通均通过。
