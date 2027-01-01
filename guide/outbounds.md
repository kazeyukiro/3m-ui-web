---
title: 出站管理
description: 3m-ui · 服务端 Mihomo 的出站代理（proxies）
---

# 出站管理

「入站管理」配置 Mihomo 的 Listener，决定用户如何接入；「出站管理」配置面板 Mihomo 进程自身的 `proxies:`，决定流量如何离开。

三者独立，改动互不覆盖：

| 范围 | 位置 | 影响 |
|------|------|------|
| 入站管理 | 入站管理页 | 用户接入方式。 |
| **服务端出站** | **出站管理 + 路由规则 → 服务端出站** | **面板 Mihomo 进程的出网方式。** |
| 客户端订阅 | 路由规则 → 客户端订阅 | 只写入用户订阅 YAML。 |

出站定义仅服务服务端，客户端订阅节点仍由订阅生成器负责。

## 支持的协议

支持与入站管理相同的协议及 WireGuard、OpenVPN：Shadowsocks、Snell、VMess、VLESS、Trojan、Hysteria2、TUIC v4/v5、ShadowQUIC、AnyTLS、Mieru、Sudoku、TrustTunnel、HTTP、SOCKS、WireGuard、OpenVPN。

界面按 Mihomo 命名：Shadowsocks 为 `ss`，SOCKS 为 `socks5`，TUIC v4/v5 为 `tuic` 并带各自凭证。WireGuard 支持单个根 peer 或下方结构化 peer 列表。

## 表单

上半部为基本连接（必填），下半部为可选参数，按协议、传输、TLS、dial、多路复用与 WireGuard 分组，字段名沿用 Mihomo，目录跟随内置 v1.19.36 结构。

可选布尔项为三态：启用、禁用或跟随 Mihomo 默认值。留空恢复内核默认值，不写成 `false`。

## OpenVPN

OpenVPN 出站对应内核 `openvpn`。除服务器地址与端口，配置须满足：

- `ca` 必填，须为内联 PEM 证书块。
- 认证方式二选一：客户端证书 `cert` 与私钥 `key`（均为 PEM，须同时提供），或 `username`（通常配 `password`）。
- `tls-auth`、`tls-crypt`、`tls-crypt-v2` 三者互斥。`tls-auth` 与 `tls-crypt` 的静态密钥须为 256 字节十六进制内容，`-----BEGIN/END OpenVPN Static key-----` 行与注释不计入。
- 封闭取值按内核校验：`proto` 取 udp 或 tcp（含内核接受的别名），`dev` 仅 tun，`cipher`、`data-ciphers`、`data-ciphers-fallback`、`auth`、`comp-lzo`、`key-direction` 只取内核列出的值。
- `ping`、`ping-restart`、`tran-window`、`handshake-timeout` 与 `mtu` 须为非负整数；`ip-stack.mode` 取 auto、gvisor 或 mips，拥塞控制取 cubic、reno、bbr 或 bbr3。

上述规则保存时执行，不合要求即拒绝，不入库，也不生成内核无法启动的 YAML。证书、密钥、CA 与三个 TLS 静态密钥用多行文本，封闭集合用下拉框。`OpenVPNOption` 无 smux 字段，表单不提供。

## 保存与应用

1. 在「出站管理」中保存出站，写入面板数据库。
2. 在「路由规则 → 服务端出站」中选择一个已启用的出站作为目标，保存路由。
3. 点击「应用」，依次生成、校验并重载内核。

仅保存不改运行内核。启用的出站才写入生成的 YAML，禁用仍可编辑。

## 重命名与引用保护

改名是原子操作：服务端规则目标、策略组成员、rule-provider 下载代理及其他出站的 `dialer-proxy` 引用一并更新；匹配域名、正则 payload 与客户端订阅配置不受影响。

删除与禁用前检查引用；仍被引用时返回 409，错误信息列出位置（如 `dialer-proxy of chain2`），需先解除。

## WARP

「系统设置 → 反代与 Geo」注册过的 WARP 账户自动成为启用且只读的 `WARP` 出站。注册与重新注册仍由「系统设置」负责；出站列表不暴露其私钥或 Cloudflare 令牌，只能通过页面上的设置链接管理账户。

规则、策略组、rule-provider、dialer 引用、WARP 域名或全局 WARP 引用该账户时无法删除；删除后需再应用一次。

## 连接测试

每个出站都有「重新检测」按钮，桌面端与移动端可用；点击打开诊断面板，显示结果、耗时、端点、目标与各阶段信息。

- 复用入站测试的隔离 Mihomo 客户端与固定 HTTP 204 目标。
- 使用已保存的出站配置，带上依赖的 dialer 代理与策略组，包括设置托管的 WARP。
- 无需先应用，测试不重载正在服务的核心。
- 凭证与 WARP 密钥保留在服务端，不出现在测试结果中。
- 结果只代表本服务器到测试目标的通路，不代表其他目的地。
- 刷新或修改出站配置会清除结果。
- 禁用的出站无法测试。

::: tip 凭证错误不会静默绕过
实测密码错误时结果为 `unavailable`，节点侧认证被拒，流量不静默直连。`dialer-proxy` 链同理：两跳链路在第一跳日志出现 `CONNECT <第二跳地址>`，说明流量经过链路，而非只连最后一跳。
:::

::: warning 测试报 `client_start_failed`
连接测试的 Mihomo 二进制须在面板允许的路径前缀内（`/usr/local/lib/3m-ui/`、`/usr/local/bin/`、`/usr/bin/`、`/opt/`）；内核置于临时目录会触发该错误，移入即恢复。
:::

## 存储与自定义片段

出站定义保存在 `panel_settings[server-routing].proxies`，`disabledOutboundNames` 为面板并列元数据，无新表与 schema 迁移。生成器写入启用列表，最后一个删除时写入空列表。

自定义片段含手写节点会阻止生成：启用的片段存在非空 `proxies:` 时，生成配置直接报错并指出片段，例如：

```
custom config "hand-written" defines proxies — move these entries to 出站管理 and remove the fragment's proxies before applying
```

将这些节点迁到「出站管理」并删除片段 `proxies:` 段；面板托管的 `server-routing` 定义不受影响。

## API

端点均位于 `/api/v1`，需面板鉴权：

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| GET | `/config/server-outbounds` | 列出 `{proxy, enabled, managed}`，包含已配置的 WARP。 |
| POST | `/config/server-outbounds` | 新建出站，请求体为 `{proxy, enabled}`。 |
| PUT | `/config/server-outbounds?name=已有名称` | 编辑或改名。 |
| DELETE | `/config/server-outbounds?name=已有名称` | 删除未被引用的出站。 |
| POST | `/config/server-outbounds/enabled` | 以原子操作批量设置 `{names: [...], enabled: bool}`。 |
| POST | `/config/server-outbounds/connection-check?name=已有名称` | 测试已保存的配置及其 dialer 依赖，返回状态、耗时和诊断步骤。 |
| PATCH | `/config/server-routing` | 只修改路由字段，保留出站定义和禁用状态。 |

查询参数名称需 URL 编码。定义非法返回 400，条目不存在返回 404，引用冲突返回 409。路由 PATCH 接受 `rules`、`proxyGroups`、`warpDomains`、`warpGlobal` 和 `ruleProviders`，省略字段保持原值；整体替换 PUT 仍可用。

> 脚本调用时，`proxy` 字段应扁平书写，直接放在 `proxy` 对象上，不套 `options`。套错不报错，但 `dialer-proxy` 等字段会落入 YAML 的 `options:` 子块并被 Mihomo 忽略，两跳链路静默退化成一跳。前端与 OpenAPI 均按扁平结构下发。

## VPNGate 住宅出口

「出站管理」VPNGate 卡片可按国家、运营商或关键词检索 [VPNGate](https://www.vpngate.net/) 公共节点，批量导入为服务端出站。

- 节点清单来自官方 CSV，默认按 Score 排序、缓存 10 分钟；列表接口只返回摘要，不含私钥或 OpenVPN Base64。
- CSV 不含 ISP 字段。指定 ISP 筛选时，面板通过 `ip-api.com` 批量查询归属并缓存 24 小时；失败时界面显示 `isp_lookup_error`，不猜测或伪造运营商。
- 导入时按所选 IP 解码解析 OpenVPN 配置，经与手工出站相同的校验写入「出站管理」，名为 `vpngate-<国家代码>-<IP>`，重名追加序号，导入后默认启用。
- 导入仅保存出站定义，需执行「应用」才在服务端生效；连通性可用上文的「连接测试」核对。VPNGate 节点由志愿者提供，在线率与带宽随节点波动，测试失败常见。

相关接口：`GET /api/v1/vpngate/servers`（`country`、`isp`、`keyword`、`limit`、`refresh`）与 `POST /api/v1/vpngate/import`（`ips`，或 `country`/`isp`/`keyword` 加 `count`）。
