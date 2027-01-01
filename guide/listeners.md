---
title: 入站管理（Listeners）
description: 3m-ui · 入站管理（Listeners）
---

# 入站管理（Listeners）

入站 Listener 沿用 Mihomo `listeners` 协议模型，支持 VLESS、VMess、Trojan、Shadowsocks、Snell、Hysteria2、TUIC v4/v5、ShadowQUIC、AnyTLS、Mieru、Sudoku、TrustTunnel、Naive 与 HTTP、SOCKS。

## 添加与编辑

新建与编辑共用一个弹窗。标签页按协议字段：基础、协议、高级常驻，传输、安全仅在该协议有配置时出现，不留空白页。

| 标签页 | 配置内容 |
|--------|----------|
| 基础 | 启用状态、备注（节点名称）、部署位置、协议、监听地址、端口、流量倍率，以及协议支持时的 UDP 开关。 |
| 协议 | 协议自身参数，例如 VLESS 的 Flow、Shadowsocks 的加密方式与密码、Hysteria2 的带宽。 |
| 传输 | 按当前协议列出可用传输方式及参数，见[传输页签](#传输页签)。 |
| 安全 | 安全层与证书：TLS、REALITY、ShadowTLS、ResTLS、JLS、TLS Mirror 与 Realm。 |
| 高级 | 公网地址、公网端口、SNI、客户端指纹与 ALPN。HTTP 与 SOCKS 入站不提供后三项。下方附嗅探说明：Mihomo 的 listener 没有单节点嗅探字段，域名嗅探由面板全局 sniffer 配置统一处理。 |

部署位置固定为「本机面板」：每个 3m-ui 实例仅管理本机，入站均建于本机。

校验失败时，弹窗切到首个出错字段标签页，并在字段下提示。

更换协议会清空协议配置并套用新协议默认值，VLESS 还会重新填入默认 REALITY 目标 `www.un.org:443`。备注、端口、监听地址、启用状态、UDP、流量倍率、公网地址、SNI、客户端指纹与 ALPN 属节点属性，切换时保留。

## 传输页签

传输页签按协议列出可选项，同时仅能启用一种流传输方式。切换时清除其他传输字段，保存后不残留 `ws`、`grpc`、`xhttp`、`mkcp` 或 `mekya` 字段。

| 协议 | 可选传输 | 同页的其他参数 |
|------|----------|----------------|
| VLESS | TCP、WebSocket、gRPC、XHTTP | XHTTP 选项。XTLS Vision（`xtls-rprx-vision`）仅在 TCP 下有效，切到其他传输时自动清除 |
| VMess | TCP、WebSocket、gRPC、mKCP、Mekya | mKCP 与 Mekya 选项 |
| Trojan | TCP、WebSocket、gRPC | 无 |
| Shadowsocks | 固定 TCP（可选 UDP） | simple-obfs、KCP Tun 与 mux 选项 |
| Snell | 固定 TCP | 版本 6 为 `mode`（`default`、`unshaped`、`unsafe-raw`）；v1–v5 为 simple-obfs（`http`、`tls`），模式与 host 须同时填写 |
| Hysteria2 | 固定 QUIC（UDP） | 混淆方式（`salamander` / `gecko` / `webrtc`）与密码；`gecko` 时另有最大、最小混淆包大小 |
| TUIC、ShadowQUIC | 固定 QUIC（UDP） | 无，参数在协议页签 |
| Mieru | TCP 或 UDP | 无 |
| Sudoku | 固定 TCP，默认启用 HTTPMask | HTTPMask 开关、模式（`legacy`、`stream`、`poll`、`auto`、`ws`）与路径前缀 |
| Naive | TCP、UDP 或两者 | 勾选 UDP 后显示 QUIC 拥塞控制参数 |
| TrustTunnel | TCP、UDP 或两者 | 勾选 UDP 后显示 QUIC 拥塞控制参数 |
| AnyTLS、HTTP、SOCKS | 无流传输层 | 只显示该协议传输方式的说明 |

Hysteria2 的 `obfs: webrtc` 是 mihomo Alpha 的混淆方式，启用任一 `obfs` 须填 `obfs-password`。`webrtc` 客户端握手问题已在 mihomo Alpha `65f9593`（`fix: webrtc-obfs client handshake race with concurrent ReadFrom`）修复，需用含该修复的 Alpha 核心，选中 `webrtc` 时提示。`webrtc` 节点写入 mihomo / Clash 订阅及默认、V2Ray / Base64 链接；sing-box、Surge、Loon、Shadowrocket 订阅跳过，Surge、Loon、Quantumult X 输出以注释说明。

- mKCP 通过 UDP 监听，需放行对应 UDP，且不能与 WebSocket、gRPC、Mekya 同时启用。
- Mekya 入站基于 TCP。订阅导出的 `mekya-opts` 中 `url` 无对应入站字段，转换器留空，需客户端补全。
- Shadowsocks 同时开启多个传输包装时，客户端只能导出一个 `plugin`，页签列出被覆盖项。两端插件不一致无法连接，建议只开启一种。
- Naive 与 TrustTunnel 的证书、私钥在安全页签设置：Naive 勾选 UDP 时必需，仅 TCP 可留空明文运行；TrustTunnel 始终必需。
- TrustTunnel 的 `network` 写入服务端配置，勾选 UDP 启用 HTTP/3。

## 一键创建节点

一键创建面向首次配置。选定节点类型（VLESS + REALITY、Hysteria 2、AnyTLS、ShadowQUIC）后，面板创建入站、绑定该入站的专属代理用户与订阅链接；端口、密码、REALITY 密钥、TLS 证书由面板生成，结果页按客户端列出订阅和二维码。客户端为 Shadowrocket 时，订阅链接带 `?target=shadowrocket`，二维码下方有「一键导入 Shadowrocket」按钮，指向 `shadowrocket://add/<经 URL 编码的该订阅地址>`。

ShadowQUIC 可由 Mihomo / Clash Meta 与 Shadowrocket 导入，结果页过滤其余客户端。

接口 `POST /api/v1/nodes/one-click`。链接指向内网或本机地址时，结果页提示先在「设置 → 网络」填写公网地址。

## 快速创建

「快速创建」只需协议与名称：分配空闲端口，填充凭证与 REALITY/TLS 默认值，不创建代理用户，适合已按用户体系管理订阅的部署；需逐项控制时用完整表单。

## 保存与生效

创建、更新与删除先写入面板数据库并立即返回，Mihomo 配置后台合并应用，延迟约 400 ms，用户凭证同步同理。接口成功不代表内核已重载，需稍后用运行状态或连通性检测确认。激活失败只记日志，不回滚面板记录；修正后重新加载即可。

接口为 `POST /api/v1/nodes`、`POST /api/v1/nodes/quick` 与 `POST /api/v1/nodes/one-click`，前两者在 `/listeners` 有别名。OpenAPI 定义见 `GET /api/v1/openapi.yaml`。

## 证书

- 面板 SSL：域名 ACME、IP 短效证书或手动 PEM。
- 节点：可自签、上传，或将证书用于多个节点，来源为 PEM 内容、白名单路径或面板 SSL。

批量证书接口 `POST /api/v1/nodes/batch/certificate`。

### 入站自签证书

入站「安全」页签 TLS 区域可管理面板自签证书：

- 清除自签证书：仅由面板生成的证书可用，外部或手动上传的 PEM 被拒绝。保存时删除证书库记录及磁盘 `.crt` / `.key` 镜像；协议要求 TLS 时随后重新生成自签证书。
- 自定义签发证书：指定主域名（CN）、额外 SAN（域名或 IP，逗号分隔）、有效期，生成 `O=3m-ui`、`ECDSA P-256` 自签证书并填入证书与私钥。有效期 1–398 天，默认 365 天，越界返回 400。签发后可读取 CN、SAN、有效期及是否面板自签。

398 天上限源于 Chromium/Cronet：Cronet 系 Naive 客户端拒绝有效期超 398 天的证书（`cert validity too long`），故默认 365 天，见 [Naive 入站](#naive-入站)。

接口 `POST /api/v1/listeners/generate`，`kind` 为 `inspect-certificate`（读取信息）或 `self-signed-cert`（生成，字段 `primary`、`hosts`、`days`）。保存入站时 `_clear_self_signed_cert` 是面板内部标志，不写入 Mihomo 配置。

## 客户端证书认证（mTLS）与连接测试

支持 TLS 客户端认证的节点在安全设置填写 `client-auth-type` 与 `client-auth-cert`：

- `client-auth-type`：`verify-if-given` 仅在出示证书时校验，`require-any` 要求出示，`require-and-verify` 要求出示并校验。字段可用性取决于协议监听字段白名单。
- `client-auth-cert`：受信任的客户端 CA 证书，填写 PEM 内容或文件路径。

面板不保存真实客户端私钥，连接测试需单独的诊断证书：在安全设置「连接测试客户端证书（mTLS）」填写证书与私钥（PEM 内容或文件路径），二者须同时填写或留空，仅对支持 `client-auth-type` 的协议开放：

- 仅用于连接测试的隔离 Mihomo 客户端，以出站 TLS 的 `certificate` / `private-key` 注入。
- 仅保存在面板数据库；不写入服务端监听配置，不出现在订阅、分享链接或客户端 YAML 导出中。
- `require-any` 与 `require-and-verify` 节点未填诊断证书时，连接测试返回未知（`client_certificate_required`），不误报连接失败；`verify-if-given` 不要求。
- 连接测试沿用导出客户端的校验行为：面板自签证书按既有规则跳过校验，其他证书由隔离客户端按系统 CA 校验。服务端证书由私有 CA 签发时，使用测试客户端可信任的证书（如面板自签或公共 ACME 证书）。

## 流量倍率

节点表单 `traffic_multiplier`（默认 1）决定节点原始流量乘倍率计入用户配额。

## 同端口 TCP/UDP

同一端口可同时配置 TCP 与 UDP 监听，生成配置时亦然。

## Snell 入站

Snell 是明文协议，TLS 由 shadow-tls、res-tls 或 jls-config 包装提供，字段同 Mihomo 官方 `listeners/snell`：

| 字段 | 说明 |
|------|------|
| `psk` | 必填。`version: 6` 要求长度为 12 到 255 字节。 |
| `version` | 1–6，留空时内核按 4 处理；表单默认 4。 |
| `mode` | 仅 `version: 6`：`default`、`unshaped`、`unsafe-raw`，需与客户端一致。其他版本填写会被拒绝。 |
| `obfs-opts` | 仅 `version` 1–5：模式为 `http` 或 `tls`，`mode` 与 `host` 需同时填写。`version: 6` 已用 PSK 派生的流量整形替代简单混淆，表单禁用该字段。 |
| `udp` | UDP over TCP，新建 Snell 入站时默认开启。 |
| `shadow-tls` / `res-tls` / `jls-config` | 三者只能启用其中一个，内核启动时也会拒绝同时启用。 |

保存阶段按规则校验，错误信息与内核启动提示一致，避免写入无效配置。版本 6 `mode` 随客户端 YAML 与分享链接导出，v1–v5 不含该字段。

## Naive 入站

Naive 基于 Chromium/Cronet 的 HTTP/QUIC 隧道协议，字段同 Mihomo `listeners/naive`：`users`（至少一组 `username`/`password`）、`network`、`congestion-controller`、`certificate`、`private-key`、`cwnd`、`bbr-profile`、`ech-key` 与 `client-auth-type`。

- `network` 取 `tcp`、`udp` 或两者：`tcp` 为 HTTPS（HTTP/2、HTTP/1.1），`udp` 为 QUIC（HTTP/3）。启用 `udp` 必须提供证书与私钥；纯 `tcp` 可省略证书，以明文 HTTP/1.1 运行于可信网络。
- 面板自签证书有效期 365 天。Chromium 系客户端（Mihomo / sing-box 的 Naive 实现基于 Cronet）拒绝有效期超 398 天的证书（`cert validity too long`），故不用多年期自签证书。
- 默认稳定版 Mihomo 自 `v1.19.36` 起含 Naive 入站，内置内核可直接运行。`v1.19.35` 及更早版本不含 Naive，旧内核需换 `Prerelease-Alpha` 构建、在「核心管理」升级到 `v1.19.36` 以上，或通过 `THREE_M_UI_MIHOMO_BINARY` 指定外部内核。
- 防火墙放行需与 `network` 一致：`tcp` 放行 TCP，`udp`（QUIC）放行 UDP。
- 客户端导出时，SNI 为空或为 IP 则改用证书 SAN 作为 `sni`，使校验与证书一致。

### Naive 的订阅与客户端分发

Naive 没有统一的上游分享 URI 规范，面板不编造链接：`NaiveCompiler.BuildShare` 只生成 `ClientYAML`（`type: naive`），`Share.URI` 为空，`ClientURIs` 不含 `naive` 分支。分发差异如下：

- 可下发 Naive 的订阅：Mihomo / Clash Meta YAML（`?target=mihomo`，含 AccessToken YAML）、sing-box JSON（`?target=singbox`）与 Shadowrocket YAML（`?target=shadowrocket`，含 UA 自动识别；以仅含 `proxies:` 的 YAML 下发 `type: naive`）。sing-box 要求 `naive` outbound 强制 TLS，无证书纯 `tcp` 节点跳过，客户端须带 `with_naive_outbound` 构建。
- 不含 Naive 的订阅：`?target=v2ray` / `base64` / `uri` / `raw` 分享链接列表不含 Naive。Loon、Surge、Quantumult X 订阅同样由该列表构建，不出现 Naive（也不生成注释行）。信息页节点列表会列出 Naive，并标为「YAML 配置」。
- 空列表报错：只绑定无分享 URI 监听器时，基于 URI 列表的接口返回 HTTP 422；带其他兼容节点的用户不受影响。Shadowrocket 订阅仅在无任何兼容节点时返回 HTTP 422。
- 单节点接口：`GET /api/v1/nodes/{id}/uri` 对 Naive 返回空 `uris`，`client_yaml` 给出 Mihomo 客户端 YAML（地址、端口、`username`、`password`、SNI 或自签证书 `ca` 等）。管理端「分享 / 订阅 → URI」页签只展示 `uris` 并提示无法生成链接；手动配置时读取 `client_yaml` 或订阅 YAML。

协议取舍详见 [订阅格式与 target](./subscription-formats#naive-节点的跨客户端处理)。

## 协议与传输的组合限制

面板入站字段与 Mihomo listener 结构一一对应，部分客户端语法组合服务端不提供：

- XHTTP 仅在 VLESS 入站实现，mKCP 与 Mekya 仅属 VMess，WebSocket 与 gRPC 适用于 VLESS、VMess、Trojan。表单按协议列出传输方式，不支持的传输提交时在校验阶段拒绝。
- REALITY 只适用于 VMess、VLESS 和 Trojan。AnyTLS 入站只有 TLS、ShadowTLS、res-tls、JLS 等包装层字段，无 reality-config。
- Loon 的 ShadowTLS 仅对 Shadowsocks 通过 SIP003 插件串生成节点行；VMess、VLESS 等协议即使配置也仅作为注释跳过，客户端未实现这些字段。
- Surge 与 Quantumult X 没有 ShadowTLS 参数，sing-box 的 Shadowsocks 出站只接受 obfs-local 和 v2ray-plugin；带 ShadowTLS 的节点不写入这些订阅，导出结果说明原因。

上述限制来自内核与客户端。面板在表单中标注，保存阶段拒绝无法生效的字段，避免生成可导入却无法连接的配置。
