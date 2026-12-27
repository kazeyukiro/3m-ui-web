---
title: 出站管理
description: 3m-ui · 服务端 Mihomo 的出站代理（proxies）
---

# 出站管理

「入站管理」配置的是 Mihomo 的 Listener，决定用户如何接入；「出站管理」配置的是**面板 Mihomo 进程自身的 `proxies:`**，决定流量如何离开。

三者相互独立，改动不会互相覆盖：

| 范围 | 位置 | 影响 |
|------|------|------|
| 入站管理 | 入站管理页 | 用户接入方式。 |
| **服务端出站** | **出站管理 + 路由规则 → 服务端出站** | **面板 Mihomo 进程的出网方式。** |
| 客户端订阅 | 路由规则 → 客户端订阅 | 只写入用户订阅 YAML。 |

出站定义只服务于服务端，客户端订阅中的节点仍由订阅生成器负责。

## 支持的协议

支持与入站管理相同的协议，另外增加 WireGuard 与 OpenVPN，包括 Shadowsocks、Snell、VMess、VLESS、Trojan、Hysteria2、TUIC v4/v5、ShadowQUIC、AnyTLS、Mieru、Sudoku、TrustTunnel、HTTP、SOCKS、WireGuard 和 OpenVPN。

界面按 Mihomo 的命名下发：Shadowsocks 写作 `ss`，SOCKS 写作 `socks5`，TUIC v4/v5 写作 `tuic` 并带上各自的凭证。WireGuard 支持单个根 peer，也可以在下方维护结构化的 peer 列表。

## 表单

页面上半部分为**基本连接**，即必填项；下半部分为**可选参数**，按协议、传输、TLS、dial、多路复用和 WireGuard 分组。可选参数沿用 Mihomo 的字段名，字段目录跟随内置的 Mihomo v1.19.36 选项结构。

可选布尔项是**三态**：启用、禁用或跟随 Mihomo 默认值。留空即恢复内核默认值，不会写成 `false`。

## OpenVPN

OpenVPN 出站对应内核的 `openvpn` 出站。除通用的服务器地址与端口外，配置须满足以下条件：

- `ca` 为必填项，且必须是内联 PEM 证书块。
- 认证方式为以下两种之一：客户端证书 `cert` 与私钥 `key`（均为 PEM，必须同时提供），或 `username`（通常配合 `password`）。
- `tls-auth`、`tls-crypt` 与 `tls-crypt-v2` 三者互斥。`tls-auth` 与 `tls-crypt` 的静态密钥须为 256 字节的十六进制内容，`-----BEGIN/END OpenVPN Static key-----` 行与注释不计入。
- 封闭取值按内核定义校验：`proto` 为 udp 或 tcp（含内核接受的别名），`dev` 仅支持 tun，`cipher`、`data-ciphers`、`data-ciphers-fallback`、`auth`、`comp-lzo` 与 `key-direction` 只能取内核列出的值。
- `ping`、`ping-restart`、`tran-window`、`handshake-timeout` 与 `mtu` 须为非负整数；`ip-stack.mode` 可选 auto、gvisor 或 mips，拥塞控制可选 cubic、reno、bbr 或 bbr3。

上述规则在保存阶段执行，不符合要求的配置会被拒绝，不会写入数据库，也不会生成内核无法启动的 YAML。证书、密钥、CA 与三个 TLS 静态密钥在表单中以多行文本录入，封闭集合以下拉框选择。`OpenVPNOption` 没有 smux 字段，表单不提供该选项。

## 保存与应用

1. 在「出站管理」中保存出站，写入面板数据库。
2. 在「路由规则 → 服务端出站」中选择一个已启用的出站作为目标，保存路由。
3. 点击「应用」，依次完成生成、校验和内核重载。

仅保存不会改变正在运行的内核。只有启用的出站会写入生成的 YAML，禁用的出站仍可在库中编辑。

## 重命名与引用保护

改名是原子操作：服务端规则目标、策略组成员、rule-provider 的下载代理以及其他出站的 `dialer-proxy` 引用会一并更新；匹配域名、正则 payload 和客户端订阅配置不受影响。

删除和禁用之前会检查引用。仍被引用时接口返回 409，并在错误信息中列出引用位置（例如 `dialer-proxy of chain2`），需要先解除这些引用。

## WARP

在「系统设置 → 反代与 Geo」中注册过的 WARP 账户会自动成为一个**启用且只读**的 `WARP` 出站。注册与重新注册仍由「系统设置」负责，出站列表不会暴露其私钥或 Cloudflare 令牌，只能通过页面上的设置链接管理账户。

当规则、策略组、rule-provider、dialer 引用、WARP 域名或全局 WARP 仍在使用该账户时，账户无法删除。删除之后需要再执行一次应用。

## 连接测试

每个出站都提供「重新检测」按钮，桌面端和移动端均可使用。点击后打开诊断面板，显示结果、耗时、端点、测试目标和各阶段信息。

- 复用入站测试所用的**隔离 Mihomo 客户端**和固定的 HTTP 204 目标。
- 使用**已保存**的出站配置，并带上所依赖的 dialer 代理与策略组，包括由设置托管的 WARP。
- 不需要先应用配置，测试也不会重载正在服务的核心。
- 凭证和 WARP 密钥保留在服务端，不会出现在测试结果中。
- 结果只代表**这台服务器到测试目标**的通路，不代表其他目的地同样可达。
- 刷新页面或修改出站配置会清除已显示的结果。
- 禁用的出站无法测试。

::: tip 凭证错误不会静默绕过
实测中密码填写错误时，结果为 `unavailable`，节点侧看到的是认证被拒，流量不会静默转为直连。`dialer-proxy` 链同样如此：两跳链路会在第一跳日志中出现 `CONNECT <第二跳地址>`，说明流量确实经过了链路，而不是只连接最后一跳。
:::

::: warning 测试报 `client_start_failed`
连接测试使用的 Mihomo 二进制必须位于面板允许的路径前缀内（`/usr/local/lib/3m-ui/`、`/usr/local/bin/`、`/usr/bin/`、`/opt/`）。内核放在临时目录会触发该错误，移入上述目录后即可恢复。
:::

## 存储与自定义片段

出站定义保存在 `panel_settings[server-routing].proxies` 中，`disabledOutboundNames` 是与之并列的面板元数据，不新增数据表，也不做 schema 迁移。生成器写入启用的出站列表，最后一个出站被删除时写入空列表。

**含手写节点的自定义片段会阻止生成**：启用的自定义片段中若存在非空的 `proxies:`，生成配置时会直接报错并指出具体片段，例如：

```
custom config "hand-written" defines proxies — move these entries to 出站管理 and remove the fragment's proxies before applying
```

将这些节点迁移到「出站管理」，并删除片段中的 `proxies:` 段即可。由面板托管的 `server-routing` 定义不受影响。

## API

所有端点都在 `/api/v1` 下，需要面板鉴权：

| 方法 | 端点 | 说明 |
| --- | --- | --- |
| GET | `/config/server-outbounds` | 列出 `{proxy, enabled, managed}`，包含已配置的 WARP。 |
| POST | `/config/server-outbounds` | 新建出站，请求体为 `{proxy, enabled}`。 |
| PUT | `/config/server-outbounds?name=已有名称` | 编辑或改名。 |
| DELETE | `/config/server-outbounds?name=已有名称` | 删除未被引用的出站。 |
| POST | `/config/server-outbounds/enabled` | 以原子操作批量设置 `{names: [...], enabled: bool}`。 |
| POST | `/config/server-outbounds/connection-check?name=已有名称` | 测试已保存的配置及其 dialer 依赖，返回状态、耗时和诊断步骤。 |
| PATCH | `/config/server-routing` | 只修改路由字段，保留出站定义和禁用状态。 |

查询参数中的名称需要做 URL 编码。定义非法时返回 400，条目不存在时返回 404，存在引用冲突时返回 409。路由 PATCH 接受 `rules`、`proxyGroups`、`warpDomains`、`warpGlobal` 和 `ruleProviders`，省略的字段保持原值；原有的整体替换 PUT 仍然可用。

> 用脚本调用时，`proxy` 字段应**扁平**书写，即字段直接放在 `proxy` 对象上，不要再套一层 `options`。套错不会报错，但 `dialer-proxy` 之类的字段会落入 YAML 的 `options:` 子块并被 Mihomo 忽略，两跳链路会静默退化成一跳。前端与 OpenAPI 均按扁平结构下发。

## 服务端出站订阅源

出站管理下方提供**出站订阅源（Proxy providers）**，把外部 HTTP(S) 订阅作为 Mihomo 的 `proxy-providers` 引入服务端，供策略组引用。

- 每个订阅源配置名称、URL、更新间隔、下载代理及可选的 `filter` / `exclude-filter` 正则；名称不能与已有出站、策略组或保留名冲突。
- 保存并应用后，生成的 `proxy-providers` 使用 `type: http`、固定缓存路径 `./proxy-providers/<name>.yaml`、`proxy: DIRECT`、10 MiB 大小上限与健康检查。默认排除名为 `DIRECT` 的节点，避免订阅混入直连项。
- 「立即拉取」调用内核的 `PUT /providers/proxies/{name}` 立即更新，不必等待计划间隔。
- 引用订阅源的 select 策略组在 `use` 字段列出源名称，并设置 `empty-fallback: REJECT`。订阅拉取为空时内核不会回退到直连 `COMPATIBLE`，避免流量泄露。
- 组内节点的当前运行状态通过 `GET /config/server-outbound-groups/:name/runtime` 查看；select 组可在面板下拉框中切换节点，对应 `PUT /config/server-outbound-groups/:name/select`。切换只影响运行中的内核，不改写保存的组配置。

相关接口：`GET /config/proxy-providers/status`、`PUT /config/proxy-providers/:name/update`、`GET /config/server-outbound-groups/:name/runtime`、`PUT /config/server-outbound-groups/:name/select`。`PATCH /config/server-routing` 新增 `proxyProviders` 字段，只更新订阅源而不影响既有出站。

## VPNGate 住宅出口

「出站管理」中的 VPNGate 卡片用于按国家、运营商或关键词检索 [VPNGate](https://www.vpngate.net/) 公共节点，并批量导入为服务端出站。

- 实现保持轻量：直接复用 Mihomo 原生的 `openvpn` 出站承载 VPNGate 的证书配置，不安装 SoftEther 或 OpenVPN 守护进程，不创建 TUN/TAP 网卡，也不修改系统路由表。
- 节点清单来自官方 CSV 接口，默认按 Score 排序并缓存 10 分钟；列表接口只返回摘要，不返回私钥或 OpenVPN Base64 配置。
- CSV 本身不含 ISP 字段。指定 ISP 筛选时，面板通过 `ip-api.com` 批量查询 IP 归属并缓存 24 小时；查询失败时界面显示 `isp_lookup_error`，不会猜测或伪造运营商。
- 导入时按所选 IP 解码并解析 OpenVPN 配置，经与手工出站相同的校验后写入「出站管理」，名称为 `vpngate-<国家代码>-<IP>`，重名自动追加序号，导入后默认启用。
- 导入仅保存出站定义，仍需执行一次「应用」才会在服务端生效；连通性可用上文的「连接测试」核对。VPNGate 节点由志愿者提供，在线率与带宽随节点波动，测试失败属于常见情况。

相关接口：`GET /api/v1/vpngate/servers`（参数 `country`、`isp`、`keyword`、`limit`、`refresh`）与 `POST /api/v1/vpngate/import`（`ips` 或 `country` / `isp` / `keyword` 加 `count`）。
