---
title: 订阅格式与 target
---

# 订阅格式与 target

公开订阅地址的路径可能带有 `web_path` 或自定义订阅前缀：

`/api/v1/client/sub/{token}`，或配置中的订阅基址加 token。

在同一个地址后追加 `?target=` 可以切换客户端格式；不指定时按请求的 User-Agent 自动识别。

## `?target=`

| target | 响应内容 |
|--------|----------|
| *空 / clash / mihomo / meta* | Mihomo 或 Clash Meta 的 YAML，包含 proxies 与分组。 |
| `v2ray` / `base64` | 将分享链接按行拼接后做标准 Base64，编码对象为 `vless://`、`vmess://`、`tuic://` 等，与 HTML 订阅页的「是否加密 URI 列表」无关。 |
| `uri` / `raw` | 同样的分享链接；关闭加密时可以是明文。 |
| `singbox` / `sing-box` / `sfa` / `sfm` | sing-box JSON，包含默认的 TUN、DNS、路由等配置以及节点 outbound，便于迁移到较新的 sing-box。 |
| `loon` | Loon 插件配置，输出 `[Proxy]` 段，使用原生格式，见下文。 |
| `surge` | Surge 配置文件，输出由 `[General]`、`[Proxy]`、`[Proxy Group]`、`[Rule]` 组成的迷你配置，使用原生格式，见下文。 |
| `quanx` / `quantumult` / `qx` | Quantumult X 节点段，以 `[server_local]` 开头，每行一个节点，使用原生格式，见下文。 |
| `qx-nodes` / `quanx-nodes` / `qx-snippet` / `quantumult-nodes` | 相同的节点行，但不含段头，供「添加节点订阅（`server_remote`）」使用。 |
| `shadowrocket` | Base64 分享链接列表，内容与 `v2ray` 相同，但 AnyTLS 链接只保留 `sni` 和 `insecure`。 |

部分客户端硬编码了短路径，面板也一并注册：`/api/v1/client/json/<token>` 固定输出 singbox，`/api/v1/client/clash/<token>` 固定输出 clash，`/api/v1/client/v2ray/<token>` 固定输出 v2ray；根级的 `/sub/<token>`、`/json/<token>`、`/clash/<token>`、`/v2ray/<token>` 与之等效。短路径只覆盖 clash、v2ray 和 singbox 三种格式，其余格式一律使用 `?target=`。

`quanx` 和 `qx-nodes` 输出的节点行逐字相同，差别只在段头：`quanx` 以 `[server_local]` 开头，用于「导入配置」；`qx-nodes` 不带任何段头，用于「添加节点订阅（`server_remote`）」。两者不能互换，带段头的文档作为远端资源会被判定为 `Response invalid`。

两种输出都不写 `[general]`、`[dns]`、`[policy]` 和 `[filter_local]`。QX 导入配置时按段合并，写出这些段会覆盖 App 内已有的设置、策略组和分流规则；策略组引用不到导入的 tag 时，整份配置会被拒绝。

## 地址族与诊断

Hysteria2、TUIC 和 ShadowQUIC 使用 QUIC。域名同时存在 A 与 AAAA 记录时，客户端可能优先选择 IPv6；服务端 IPv6 不可达时，连接会持续超时，而同一主机上的 TCP 节点不受影响。SNI 仍取原域名，证书校验不变。

能够输出这些协议的客户端默认保留主机名：Loon 输出 Hysteria2，Surge 输出 Hysteria2 与 TUIC。Loon 不输出 TUIC 和 ShadowQUIC 的节点行，Surge 不输出 ShadowQUIC 的节点行，这两类协议会降级为注释。需要时可用 `?af=4` 改写为 IPv4 字面量，IPv4 解析失败时仍保留原主机名。QX 不输出 Hysteria2 和 TUIC 的节点行，地址族改写对它不起作用。

Loon、Surge、sing-box、Shadowrocket 以及 URI 列表（`uri` / `v2ray`）默认保留主机名，需要改写时使用 `?af=4`，规则与上述相同。该参数对所有 `?target=` 取值生效；单监听器 access token 订阅只输出 YAML 或 Shadowrocket 列表，不读取该参数。

`?af=` 的取值覆盖上述策略：

| 取值 | 行为 |
|---|---|
| 缺省 | 保持主机名；`?af=4` 会按同一策略改写 QUIC 协议的拨号地址。 |
| `4` / `ipv4` / `v4` | 强制把 UDP 协议改写为 IPv4 字面量。 |
| `auto` / `0` / `host` | 不改写，输出与节点导出完全一致的主机名。 |
| `6` / `ipv6` | 不支持，返回 422。 |

需要逐个核对节点的渲染结果时，可以使用 `?target=diag`。`&client=` 用于指定 `loon`、`surge`、`quanx` 或 `qx-nodes`，默认值为 `qx-nodes`；`?af=` 仍按上述规则取值。响应为 JSON，每个节点包含渲染后的节点行、实际拨号地址、是否跳过及原因，以及地址族改写的说明。该端点只报告渲染结果，不生成配置。

```
/api/v1/client/sub/<token>?target=diag&client=qx-nodes&af=auto
```

## UA 自动识别

不带 `?target=` 时，面板按 User-Agent 选择默认格式，常见对应如下：

| UA 关键字 | 落到格式 |
|---|---|
| `clash` / `mihomo` / `meta` / `stash` / `verge` / `flclash` | Mihomo YAML |
| `sing-box` / `sfa` / `sfm` / `sfi` / `singbox` | sing-box JSON |
| `shadowrocket` | Base64 分享链接列表（AnyTLS 裁剪） |
| `surge` | Surge |
| `quantumult` | Quantumult X |
| `loon` | Loon |
| `v2ray` / `v2rayng` / `streisand` / `hiddify` / `nekobox` 等 | Base64 分享链接列表 |

UA 未命中任何关键字时回落到 Clash 风格。需要稳定输出时，应显式带上 `?target=`。

## sing-box 版本适配

导出的 JSON 会根据客户端内核版本切换字段集，两个分支互斥。1.12 和 1.13 遇到 `http_clients`、`route.default_http_client` 会以 `json: unknown field` 拒绝整份配置；从 1.14 起，用默认出站为远程规则集隐式创建 HTTP 客户端的行为已经废弃，并将在 1.16 移除。

内核版本不低于 1.14 时输出显式的 `http_clients`，`detour` 指向 `proxy`，与隐式行为一致；低于 1.14 时省略该字段。版本号取自 User-Agent 中的 `sing-box x.y.z`，SFA 的形式为 `SFA (sing-box 1.14.4; language zh_CN)`，也可以用 `?sbver=1.14` 覆盖。

兼容下限为 sing-box 1.12.0。1.11 及更早版本使用的旧 DNS 服务器格式已被移除，无法与 1.12 起的新格式共存。

outbound 由节点模型直接渲染，不经过 Clash / Mihomo 的中间结构。分享链接中的参数按类型映射到官方 outbound 字段，字段名与取值范围以 sing-box 的 [outbound 参考](https://sing-box.sagernet.org/zh/configuration/outbound/) 为准。字段表中未定义的参数不会写入订阅，以免内核因未知字段拒绝整份配置。VLESS 出站的字段为 `uuid`、`flow`、`network`、`tls`、`packet_encoding`、`multiplex`、`transport` 及拨号字段，不包含 Xray 的 `encryption` 扩展。

部分字段由官方规定了取值闭集，越界会导致配置解析失败，因此导出时按闭集收敛：

- Snell 的 `version` 只接受 `4` 或 `6`。官方不提供独立的 v5 客户端，因此 v5 及范围外的版本整个节点都不导出。v4 写入 `obfs_mode`（`none` 或 `http`）和 `obfs_host`，v6 写入 `mode`（`default`、`unshaped` 或 `unsafe-raw`），两组字段不混用。
- Hysteria2 的 `obfs.type` 只接受 `salamander` 或 `gecko`。闭集之外的值会省略混淆对象，节点仍然导出。
- TUIC 的 `congestion_control` 只取 `cubic`、`new_reno` 或 `bbr`，`udp_relay_mode` 只取 `native` 或 `quic`。越界的拥塞控制会被省略，越界的中继模式回落到 `native`。
- Naive 节点导出为 sing-box 原生 `naive` outbound，只写入 `username`、`password`、`quic`、`quic_congestion_control`（`bbr` / `bbr2` / `cubic` / `reno`）和受限 TLS 对象（`enabled`、`server_name`、`certificate`）。通用 TLS 的 `alpn`、`utls`、`reality`、`insecure` 等字段不会被写入，否则内核会因未知字段拒绝整份配置。sing-box 的 Naive outbound 强制要求 TLS，明文 HTTP 模式的节点无法表达，会从 sing-box 订阅中跳过；客户端需使用带 `with_naive_outbound` 构建的 sing-box。

### 订阅链接写法

链接的主机名取自 `PUBLIC_URL`，路径前缀取自 `sub_path`，未设置时为 `/api/v1/client/sub`。下表省略公共前缀：

| 追加 | 行为 |
|---|---|
| 无 | 按 User-Agent 选择客户端格式。 |
| `?target=singbox` | 固定输出 sing-box JSON，版本仍取自 User-Agent。 |
| `&sbver=1.14` | 接在上一行之后，强制输出 1.14 的形态。 |

完整形式：

```
https://example.com/api/v1/client/sub/<token>?target=singbox&sbver=1.14
```

`sbver` 只比较主次版本，`1.14` 与 `1.14.4` 等价；取值无法解析时会忽略该参数，回落到 User-Agent。该参数只在生成 sing-box 文档时读取，其他格式不受影响。

订阅页的复制按钮给出的是不带参数的链接，格式由客户端的 User-Agent 决定。只有 User-Agent 不含版本号时（部分分支版本，或由第三方转换器代下载）才需要手工补上 `sbver`。这类客户端的真实内核低于 1.14 时，不能补 `sbver=1.14`，否则整份配置会因 `http_clients` 被拒绝。

sing-box 深链需要把内层查询参数整体编码：

```
sing-box://import-remote?url=https%3A%2F%2Fexample.com%2Fapi%2Fv1%2Fclient%2Fsub%2F<token>%3Ftarget%3Dsingbox%26sbver%3D1.14
```

## Apple 客户端（Loon / Surge / Quantumult X）

三者都直接生成原生配置，不依赖 subconverter。

- Loon：`[Proxy]` 段每行定义一个节点，密码和 UUID 都用双引号包裹。官方只在取值含英文逗号时作强制要求，但格式行和全部示例都采用这一写法，且 Loon 保存配置时会自动补齐。例如：`vmess-ws = VMess,127.0.0.1,20015,auto,"91066351-60f7-44b9-ad7e-c4bcc82524a6",transport=ws,alterId=0,path=/vmessws,host=cdn.example.com,over-tls=true,sni=cdn.example.com,udp=true,block-quic=false`
- Surge：输出完整的迷你配置，包含空的 `[General]`、`[Proxy]`、只引用真实节点的 `[Proxy Group]` 和 `[Rule]`。VMess 采用 `username=<UUID>` 形式，只有加密方式为 `aes-128-gcm` 或 `chacha20-ietf-poly1305` 时才输出 `encrypt-method`。`vmess-aead` 是独立的布尔参数，须与服务端设置一致；官方没有提供由加密方式推导的规则，因此不输出。VLESS（iOS 6.0.0+ / Mac 6.12.0+）采用 `vless,host,port,username=` 形式，支持 REALITY、Vision、WS、gRPC、XHTTP 和 VLESS Encryption。
- Quantumult X：只输出 `[server_local]` 段，每行定义一个节点，例如 `vless=127.0.0.1:20024, method=none, password=91066351-60f7-44b9-ad7e-c4bcc82524a6, obfs=wss, obfs-host=cdn.example.com, obfs-uri=/nm, udp-relay=true, tag="less-name-#1 &?测"`。其余段不写，原因见上一节：QX 按段合并导入，节点来源不应覆盖用户自己的策略和规则。节点的协议名和字段取自官方 `sample.conf`：SS 写作 `shadowsocks=`，VLESS 的 `method` 固定为 `none`，REALITY 写作 `reality-base64-pubkey` 和 `reality-hex-shortid`，ALPN 使用十六进制。官方的 anytls 示例只写 `over-tls` 和 `tls-host`，不写 `tls-alpn`。

Loon、Surge 和 QX 共用同一套装配流程，节点枚举、重名处理和命名规则一致，三份配置基于同一个节点集合。各客户端不支持的协议仍按各自规则注释降级，见下表。远程镜像节点统一命名为 `R<远程服务器 ID>-名称`，与 Clash 导出保持一致；分享链接的 fragment 是上游客户端的标签，不作为本面板的节点名。

### 协议支持矩阵

| 协议 | Loon | Surge | Quantumult X |
|---|---|---|---|
| Hysteria2（salamander / Gecko / 端口跳跃 / 下载带宽） | ✅ `salamander-password` / `gecko-password`、`server-ports`、`download-bandwidth` | ✅ `salamander-password` / `gecko-password`、`port-hopping`、`download-bandwidth` | ❌ 注释降级（官方 `sample.conf` 未定义该协议节点行） |
| Shadowsocks（含 simple-obfs） | ✅ `obfs-name/obfs-host`；ShadowTLS 为 `shadow-tls-password` / `shadow-tls-sni` / `shadow-tls-version` | ✅ `ss` + `obfs/obfs-host/obfs-uri` | ✅ `shadowsocks=` + `obfs=http/tls` |
| VMess | ✅；ShadowTLS 注释降级（客户端未实现 `shadow-tls-*`） | ✅ `username=` + 可选 `encrypt-method` | ✅ `method` 限 `none`/`aes-128-gcm`/`chacha20-poly1305` |
| VLESS | ✅；ShadowTLS 注释降级（客户端未实现 `shadow-tls-*`） | ✅ `vless,host,port,username=`（iOS 6.0.0+ / Mac 6.12.0+） | ✅ `vless-flow=` |
| VLESS REALITY | ✅ | ✅ `reality-public-key` / `reality-short-id` | ✅ `reality-base64-pubkey` / `reality-hex-shortid` |
| VLESS Vision | ✅ | ✅ `flow=xtls-rprx-vision` / `flow=xtls-rprx-vision-udp443` | ✅ `vless-flow=` |
| VLESS / VMess / Trojan gRPC | ✅ `transport=grpc` / `grpc-service-name` / `grpc-mode` / `grpc-mux-max-streams` / `host` | ✅ `grpc=true` / `grpc-service-name` / `grpc-mode`（VLESS） | ❌ 注释降级 |
| Trojan（tls/ws） | ✅ | ✅ | ✅（tls 经 `over-tls=true` + `tls-host`，ws 经 `obfs=wss`） |
| TUIC v4 / v5 | ❌ 注释降级 | ✅ `tuic,token=` / `tuic-v5,uuid=,password=` | ❌ 注释降级（不支持 TUIC） |
| AnyTLS | ✅ 含 REALITY 的 `public-key` / `short-id` | ✅ | ✅ `over-tls=true` + `tls-host` |
| ShadowQUIC | ❌ 注释降级（仅 Mihomo / Clash Meta 支持） | ❌ 注释降级 | ❌ 注释降级 |
| Sudoku | ❌ 注释降级 | ❌ 注释降级 | ❌ 注释降级 |
| TrustTunnel | ❌ 注释降级 | ❌ 注释降级 | ❌ 注释降级 |
| Mieru | ✅ `"用户名"` + `"密码"` 位置参数、`udp`、`traffic-pattern`（仅 TCP 传输） | ❌ 注释降级 | ❌ 注释降级（官方 `sample.conf` 无 Mieru 节点行） |
| Snell | ✅ v4/v5：`version=4/5`、`obfs=http`、`obfs-host`、`obfs-uri`、`udp` | ✅ v1–v6：`psk=`、`version=`、`obfs`（v4/v5 仅 http） | ❌ 注释降级 |
| WebSocket | ✅ | ✅ `ws-headers=Host:…` | ✅ `obfs=ws` / `obfs=wss` |
| http 传输（vmess/vless） | ✅ `transport=http` | ❌ 注释降级 | ✅ `obfs=http`（仅明文） |
| XHTTP | ✅ VLESS/VMess/Trojan：`transport=xhttp` / `path` / `host` / `alpn` / `xhttp-mode` | ✅ `xhttp=true` / `xhttp-path` / `xhttp-host` / `xhttp-mode`（含 `splithttp`） | ❌ 注释降级 |
| HTTPUpgrade / mKCP | ❌ 注释降级 | ❌ 注释降级（官方明确不支持） | ❌ 注释降级 |
| quic / kcp 等 | ❌ 注释降级 | ❌ 注释降级 | ❌ 注释降级 |
| VLESS Encryption | ❌ 忽略该字段 | ✅ `encryption=` 透传 | ❌ 忽略该字段 |

矩阵记录各客户端能够渲染的语法。服务端入站由 Mihomo 生成，字段集合与客户端语法并不重合：XHTTP 只存在于 VLESS 入站，REALITY 只适用于 VMess、VLESS 和 Trojan，AnyTLS 入站只提供 TLS。因此 Loon 和 Surge 语法中的 VMess / Trojan XHTTP、AnyTLS REALITY 在面板里无法创建；表单不显示对应字段，直接提交时校验会返回具体原因。

Surge 的 VLESS 按传输方式区分，支持的组合如下，参见 [官方手册](https://manual.nssurge.com/policies/vless.html)：

| 传输 | 安全层 | Vision |
|---|---|---|
| RAW / TCP | none、TLS、REALITY | 需 TLS、REALITY 或 VLESS Encryption |
| WebSocket | none、TLS | 需 VLESS Encryption |
| gRPC | TLS、REALITY | 不支持 |
| XHTTP | none、TLS、REALITY | 需 VLESS Encryption |

VLESS Encryption 可以叠加在上述任意组合上，HTTPUpgrade 和 mKCP 不受支持。Surge 在 REALITY 下不输出 `tls=true` 和 `skip-cert-verify`，`fp` 与 `spx` 在任何情况下都不上送。Trojan 和 VMess 的 REALITY 仍按注释降级。

对于取值集合固定的参数（`flow`、`reality-short-id`、`grpc-mode`、`xhttp-mode`、`ws-path`、VMess 的 `encrypt-method`、SS 的加密方式和 `obfs`，以及 Loon 的 cipher / flow / obfs），分享链接中的取值一旦超出该集合，整行会降级为注释，而不是省略参数后采用默认值。例如 `scy=auto` 的 VMess 节点在 Surge 中会被跳过。`encryption` 的取值校验只存在于 Surge，须符合 `mlkem768x25519plus.*` 格式；Loon 和 Quantumult X 不输出该字段，也不会因此降级。官方映射表中的 `extra`、`pcs`、`vcn` 尚未实现，暂不输出。

以下三处与 Loon 的文档示例不同，依据真机测试结果保留：Trojan REALITY 统一输出 `over-tls=true`；Hysteria2 单端口也输出 `server-ports`，而文档只把该字段用于端口跳跃；VMess 和 VLESS 的 ShadowTLS 节点不生成节点行，文档虽然给出了示例，但客户端并未实现 `shadow-tls-*` 参数。AnyTLS 的 REALITY 参数按文档示例输出 `public-key` 和 `short-id`。

QX 的节点行按官方 `sample.conf` 的 `[server_local]` 段生成。该文件只定义了 shadowsocks、vmess、vless、http、socks5、trojan 和 anytls 七类节点行，没有 Hysteria2、TUIC 和 Mieru，这三类节点在 QX 订阅中一律注释降级并写明原因。Hysteria2 在 Loon 和 Surge 中按各自的官方手册输出。

> ShadowTLS 在 Loon 中只对 Shadowsocks 生效，通过 SIP003 插件串表达（`plugin=shadow-tls;host=…;password=…;version=…`），版本只支持 2 或 3，v1 节点同样降级为注释。Loon 的节点文档虽然给出了 VMess 和 VLESS 的 ShadowTLS 示例（`over-tls=false` 加 `shadow-tls-*`），但客户端并未实现这些参数：线路可以导入，握手却到不了服务端的包装层。因此 VMess、VLESS、Trojan、AnyTLS 和 Snell 的 ShadowTLS 节点一律降级为注释并写明原因。Surge 和 Quantumult X 的节点行不含 ShadowTLS 参数，带该包装的节点在这两份配置中同样降级；sing-box 的 Shadowsocks 出站只接受 `obfs-local` 和 `v2ray-plugin`，导出时会跳过。
>
> SS 的其余 SIP003 插件（kcptun、restls、jls）在三款客户端中都没有对应的表达，按注释降级处理。
>
> Loon 的 Hysteria2 节点始终输出 `server-ports`，缺少该字段时 Loon 不会发起拨号。存在端口跳跃时输出区间（`server-ports="443,5000:6000"`，冒号为区间分隔符），单端口时回落到主端口（`server-ports="13290"`）。Surge 的 `port-hopping` 是可选参数，没有端口跳跃时不输出。

## 分享链接（URI）

分享链接没有统一规范，各协议的写法列在下表中，包括 scheme、userinfo 形式、路径和允许的参数。编码器只按表中定义输出，listener 上该语法未定义的设置不会写入链接。

| 协议 | 语法依据 | 链接携带的参数 |
|---|---|---|
| Shadowsocks | SIP002 | `plugin`（simple-obfs 或 ShadowTLS，SIP003） |
| Hysteria2 | 官方客户端 `share` 输出 | `alpn`、`obfs`、`obfs-password`、`sni`、`insecure`、`pinSHA256`、`ech` |
| AnyTLS | anytls-go 的 URI 方案文档 | `fp`、`sni`、`insecure`；启用 ShadowTLS 时另有 `shadow-tls-password`、`shadow-tls-sni`、`shadow-tls-version` |
| VLESS / Trojan / TUIC | 客户端实现约定（Xray / v2rayN、TUIC 客户端），无规范性文档 | 传输与 TLS 参数，如 `type`、`path`、`host`、`security`、`pbk`、`sid`、`flow`、`alpn`、`congestion_control`；VLESS 与 Trojan 另带 `shadow-tls-password`、`shadow-tls-sni`、`shadow-tls-version` |
| VMess | v2rayN 的 base64(JSON) 格式 | JSON 内的 `net`、`path`、`host`、`tls`、`sni` 等；ShadowTLS 的 `shadow-tls-password`、`shadow-tls-sni`、`shadow-tls-version` |
| Snell / Sudoku / ShadowQUIC / Mieru / TrustTunnel | 上游无链接语法，沿用面板既定形态 | 面板字段；Snell 启用 ShadowTLS 时附带 `shadow-tls-password`、`shadow-tls-sni`、`shadow-tls-version` |

实现上有以下几点需要注意：

- Hysteria2 链接固定带有 `/` 路径，形如 `hysteria2://<密码>@<host>:<port>/?...`。`alpn` 会随链接输出：listener 协商的是 h3，缺少该参数的客户端会握手失败。上下行带宽不在该语法内，只出现在 Loon 和 Surge 的原生配置中（`download-bandwidth` 等）；QX 不输出 Hysteria2 节点行。
- AnyTLS 的官方语法只定义 `sni` 和 `insecure`。面板会额外写入 `fp`，客户端用它设置 TLS ClientHello 指纹，v1.4.7 的输出即包含该参数；`alpn` 与空闲会话参数仍不写入。
- Shadowsocks 按 SIP002 编码：`2022-` 之外的加密方式把 `method:password` 编为 URL-safe Base64 并去掉 padding；AEAD-2022 不做编码，直接百分号转义。插件写在路径 `/` 之后，插件值中的 `\`、`;`、`=`、`:` 按 TOR_PT 规则转义。
- Shadowsocks 多用户监听器按订阅用户下发独立密钥。2022 系列写 `serverPSK:userPSK`，旧 AEAD 只写用户 PSK。`users` 键与面板用户名不一致而只有一个条目时，按该条目解析；存在多个条目且无法对应时不猜测密钥：分享链接返回错误，Mihomo 订阅保留服务器 PSK。
- TUIC v4 只有 token 时，userinfo 由 token 单独构成，不会形成 `tuic://:token@`。

Snell、Sudoku、ShadowQUIC、Mieru 和 TrustTunnel 没有上游规范可供对照，当前写法是为了兼容既有订阅而保留的，不应视为标准。

旧版 v2rayNG 能够列出 `tuic://`，但无法建立 QUIC 连接。这类协议更适合 Clash Meta、NekoBox、Hiddify 等客户端。
