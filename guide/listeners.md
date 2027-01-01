---
title: 入站管理（Listeners）
description: 3m-ui · 入站管理（Listeners）
---

# 入站管理（Listeners）

面板创建的入站 Listener 沿用 Mihomo 官方 `listeners` 的协议模型，支持 VLESS、VMess、Trojan、Shadowsocks、Snell、Hysteria2、TUIC v4/v5、ShadowQUIC、AnyTLS、Mieru、Sudoku、TrustTunnel、Naive 以及 HTTP、SOCKS。

## 添加与编辑

新建和编辑共用一个弹窗。标签页依据所选协议实际包含的字段显示：基础、协议与高级始终可见，传输与安全仅在该协议存在对应配置项时出现，不显示空白标签页。

| 标签页 | 配置内容 |
|--------|----------|
| 基础 | 启用状态、备注（即节点名称）、部署位置、协议、监听地址、端口、流量倍率，以及协议支持时的 UDP 开关。 |
| 协议 | 协议自身的参数，例如 VLESS 的 Flow、Shadowsocks 的加密方式与密码、Hysteria2 的带宽。 |
| 传输 | 按当前协议列出可用的传输方式及其参数，见[传输页签](#传输页签)。 |
| 安全 | 安全层与证书，包括 TLS、REALITY、ShadowTLS、ResTLS、JLS、TLS Mirror 与 Realm。 |
| 高级 | 公网地址、公网端口、SNI、客户端指纹与 ALPN。HTTP 与 SOCKS 入站不提供后三项。下方附嗅探说明：Mihomo 的 listener 没有单节点嗅探字段，域名嗅探由面板的全局 sniffer 配置统一处理。 |

部署位置固定为「本机面板」：每个 3m-ui 实例只管理所在主机，入站一律创建在本机。

提交时若字段校验未通过，弹窗会切换到首个出错字段所在的标签页，并在该字段下方显示提示。

更换协议会清空协议相关的配置并套用新协议的默认值，VLESS 还会重新填入默认的 REALITY 目标 `www.un.org:443`。备注、端口、监听地址、启用状态、UDP、流量倍率以及公网地址、SNI、客户端指纹和 ALPN 属于节点本身的属性，切换协议时予以保留。

## 传输页签

传输页签按协议展示可选项，一次只能启用一种流传输方式。切换方式时会清除其他传输的专属字段，保存的配置不会残留旧的 `ws`、`grpc`、`xhttp`、`mkcp` 或 `mekya` 字段。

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

Hysteria2 的 `obfs: webrtc` 是 mihomo Alpha 的混淆方式，启用任一 `obfs` 时都必须填写 `obfs-password`。`webrtc` 客户端的握手问题在 mihomo Alpha `65f9593`（`fix: webrtc-obfs client handshake race with concurrent ReadFrom`）修复，请使用包含该修复的 Alpha 核心。选择 `webrtc` 时表单会显示这一提示。`webrtc` 节点会写入 mihomo / Clash 订阅，以及默认和 V2Ray / Base64 分享链接；sing-box、Surge、Loon、Shadowrocket 订阅会跳过该节点，Surge、Loon 与 Quantumult X 的输出中以注释说明原因。

- mKCP 通过 UDP 监听，需放行对应端口的 UDP，且不能与 WebSocket、gRPC、Mekya 同时启用。
- Mekya 入站基于 TCP。订阅导出的 `mekya-opts` 中 `url` 没有对应的入站字段，转换器会留空，需在客户端手动补全。
- Shadowsocks 同时开启多个传输包装时，客户端只能导出一个 `plugin`，页签会列出被覆盖的项。两端插件不一致会导致无法连接，建议只开启一种。
- Naive 与 TrustTunnel 的证书和私钥在安全页签配置：Naive 勾选 UDP 时必需，仅 TCP 可留空以明文运行；TrustTunnel 始终必需。
- TrustTunnel 的 `network` 会写入服务端配置，勾选 UDP 即启用 HTTP/3。

## 一键创建节点

一键创建面向首次配置。选择节点类型（VLESS + REALITY、Hysteria 2、AnyTLS 或 ShadowQUIC）后，面板会创建入站和绑定到该入站的专属代理用户，并生成订阅链接。端口、密码、REALITY 密钥与 TLS 证书均由面板生成，结果页按客户端列出订阅和二维码。客户端选择 Shadowrocket 时，订阅链接带 `?target=shadowrocket`，二维码下方显示「一键导入 Shadowrocket」按钮，链接为 `shadowrocket://add/<经 URL 编码的该订阅地址>`。

ShadowQUIC 可由 Mihomo / Clash Meta 和 Shadowrocket 导入，结果页的客户端列表会过滤掉其余客户端。

对应接口为 `POST /api/v1/nodes/one-click`。若生成的链接指向内网或本机地址，结果页会提示先在「设置 → 网络」中填写公网地址。

## 快速创建

「快速创建」只要求协议与名称。面板分配空闲端口，填充凭证与 REALITY/TLS 默认值，不创建代理用户，适用于已按用户体系管理订阅的部署。需要逐项控制时使用完整表单。

## 保存与生效

创建、更新和删除操作先写入面板数据库并立即返回，Mihomo 配置的应用在后台合并处理，延迟约 400 ms，用户凭证同步也是如此。因此接口返回成功不代表内核已完成重载，应稍后通过运行状态或连通性检测确认。激活失败只记录日志，不回滚面板中的记录；修正配置后重新加载即可。

接口为 `POST /api/v1/nodes`、`POST /api/v1/nodes/quick` 和 `POST /api/v1/nodes/one-click`，前两者在 `/listeners` 下有别名。OpenAPI 定义见 `GET /api/v1/openapi.yaml`。

## 证书

- 面板 SSL：域名 ACME 证书、IP 短效证书或手动的 PEM 文件。
- 节点：可以自签、上传，或**一键将证书应用到多个节点**，来源可以是 PEM 内容、白名单内的证书文件路径，也可以复用面板 SSL。

批量证书接口为 `POST /api/v1/nodes/batch/certificate`。

### 入站自签证书

在入站「安全」标签页的 TLS 区域，可以管理由面板签发的自签证书：

- **清除自签证书**：仅当当前证书由面板生成时可用；外部证书或手动上传的 PEM 会被拒绝。保存时删除证书库记录及磁盘上的 `.crt` / `.key` 镜像；若协议要求 TLS，随后自动生成新的自签证书。
- **自定义生成自签证书**：指定主域名（CN）、额外 SAN（域名或 IP，逗号分隔）与有效期，生成 `O=3m-ui`、`ECDSA P-256` 的自签证书，并填入证书与私钥字段。有效期取 1–398 天，默认 365 天；超出范围时接口返回 400。证书签发后可读取 CN、SAN、有效期与是否为面板自签证书。

398 天的上限源于 Chromium/Cronet：基于 Cronet 的 Naive 客户端会拒绝有效期超过 398 天的证书（`cert validity too long`），因此面板默认自签证书设为 365 天，详见 [Naive 入站](#naive-入站)。

对应接口为 `POST /api/v1/listeners/generate`，`kind` 分别取 `inspect-certificate`（读取证书信息）与 `self-signed-cert`（生成证书，字段 `primary`、`hosts`、`days`）。保存入站时的 `_clear_self_signed_cert` 为面板内部标志，不会写入 Mihomo 配置。

## 客户端证书认证（mTLS）与连接测试

支持 TLS 客户端认证的节点可以在安全设置中填写 `client-auth-type` 与 `client-auth-cert`：

- `client-auth-type`：`verify-if-given` 仅在客户端出示证书时校验；`require-any` 要求客户端出示证书；`require-and-verify` 要求出示并校验。字段是否可用取决于协议的监听字段白名单。
- `client-auth-cert`：受信任的客户端 CA 证书，填写 PEM 内容或文件路径。

面板不保存真实客户端私钥，因此连接测试需要单独的**诊断客户端证书**。在安全设置的「连接测试客户端证书（mTLS）」中填写客户端证书与私钥（PEM 内容或文件路径），二者必须同时填写或同时留空，且仅对支持 `client-auth-type` 的协议开放：

- 仅用于连接测试启动的隔离 Mihomo 客户端，以出站 TLS 的 `certificate` / `private-key` 注入。
- 仅保存在面板数据库；不会写入服务端监听配置，也不会出现在订阅、分享链接或客户端 YAML 导出中。
- 对 `require-any` 和 `require-and-verify` 节点，未填写诊断证书时连接测试直接返回未知（`client_certificate_required`），不会误报为连接失败；`verify-if-given` 不要求诊断证书。
- 连接测试沿用导出客户端配置的证书校验行为：面板生成的自签证书按既有规则跳过校验，其他证书由隔离客户端按系统 CA 校验。若服务端证书由私有 CA 签发，请使用测试客户端可信任的证书（例如面板自签或公共 ACME 证书）。

## 流量倍率

节点表单中的 `traffic_multiplier` 字段（默认 1）决定该节点原始流量乘以倍率后计入用户配额。

## 同端口 TCP/UDP

同一端口可以同时配置 TCP 与 UDP 监听，生成配置时同样允许两者共存。

## Snell 入站

Snell 是明文协议，TLS 由 shadow-tls、res-tls 或 jls-config 包装层提供。字段与 Mihomo 官方 `listeners/snell` 一致：

| 字段 | 说明 |
|------|------|
| `psk` | 必填。`version: 6` 要求长度为 12 到 255 字节。 |
| `version` | 1–6，留空时内核按 4 处理；表单默认 4。 |
| `mode` | 仅 `version: 6`：`default`、`unshaped`、`unsafe-raw`，需与客户端一致。其他版本填写会被拒绝。 |
| `obfs-opts` | 仅 `version` 1–5：模式为 `http` 或 `tls`，`mode` 与 `host` 需同时填写。`version: 6` 已用 PSK 派生的流量整形替代简单混淆，表单禁用该字段。 |
| `udp` | UDP over TCP，新建 Snell 入站时默认开启。 |
| `shadow-tls` / `res-tls` / `jls-config` | 三者只能启用其中一个，内核启动时也会拒绝同时启用。 |

面板在保存阶段按上述规则校验，错误信息与内核启动时的提示一致，避免写入无法生效的配置。版本 6 的 `mode` 会随客户端 YAML 与分享链接导出，v1–v5 的导出不含该字段。

## Naive 入站

Naive 是基于 Chromium/Cronet 的 HTTP/QUIC 隧道协议，字段与 Mihomo 的 `listeners/naive` 一致：`users`（至少一组 `username` / `password`）、`network`、`congestion-controller`、`certificate`、`private-key`、`cwnd`、`bbr-profile`、`ech-key` 与 `client-auth-type`。

- `network` 取 `tcp`、`udp` 或两者：`tcp` 提供 HTTPS（HTTP/2、HTTP/1.1），`udp` 提供 QUIC（HTTP/3）。启用 `udp` 必须提供证书与私钥；纯 `tcp` 可省略证书，以明文 HTTP/1.1 运行在可信网络中。
- 面板生成的自签证书有效期为 **365 天**。Chromium 系客户端（Mihomo / sing-box 的 Naive 实现基于 Cronet）会拒绝有效期超过 398 天的证书（`cert validity too long`），因此不使用多年期自签证书。
- 项目默认分发的稳定版 Mihomo 自 **`v1.19.36`** 起包含 Naive 入站，内置内核可直接运行。`v1.19.35` 及更早的稳定版不含 Naive，使用旧内核时需换用 `Prerelease-Alpha` 构建、在「核心管理」升级到 `v1.19.36` 及以上，或通过 `THREE_M_UI_MIHOMO_BINARY` 指定外部内核。
- 防火墙放行需与 `network` 一致：`tcp` 放行 TCP，`udp`（QUIC）放行 UDP。
- 客户端导出时，若 SNI 为空或为 IP，改用证书 SAN 作为 `sni`，使自签证书的校验与证书本身一致。

### Naive 的订阅与客户端分发

Naive 没有统一的上游分享 URI 规范，面板不为其编造链接：`NaiveCompiler.BuildShare` 只生成 `ClientYAML`（`type: naive`），`Share.URI` 为空；`ClientURIs` 也不包含 `naive` 分支。由此带来以下分发差异：

- **可下发 Naive 的订阅**：Mihomo / Clash Meta YAML（`?target=mihomo`，包括 AccessToken 的 YAML 输出）、sing-box JSON（`?target=singbox`）和 Shadowrocket YAML（`?target=shadowrocket`，包括 Shadowrocket UA 自动识别；以仅含 `proxies:` 的 Clash/Mihomo YAML 下发 `type: naive` 节点）。sing-box 要求 `naive` outbound 强制启用 TLS，明文 HTTP 模式（无证书纯 `tcp`）节点在 sing-box 导出中被跳过，且客户端须为带 `with_naive_outbound` 的构建。
- **不含 Naive 的订阅**：`?target=v2ray` / `base64` / `uri` / `raw` 分享链接列表，以及订阅信息页的节点列表，都不包含 Naive。Loon、Surge、Quantumult X 订阅从同一份分享链接列表构建，因此同样不会出现 Naive（连注释行也不会生成）。
- **空列表报错**：当用户只绑定了无分享 URI 的监听器时，上述基于 URI 列表的接口返回 HTTP 422；带其他兼容协议节点的用户不受影响，正常拿到其余链接。Shadowrocket 订阅仅在没有任何 Shadowrocket 兼容节点时返回 HTTP 422。
- **单节点接口**：`GET /api/v1/nodes/{id}/uri` 对 Naive 返回空 `uris` 数组，并在 `client_yaml` 中给出 Mihomo 客户端 YAML（含地址、端口、`username`、`password`、SNI 或自签证书 `ca` 等）。管理端「分享 / 订阅 → URI」页签只展示 `uris` 并提示无法生成链接，手动配置客户端参数时需读取该接口的 `client_yaml` 或订阅 YAML。

协议取舍的完整说明见 [订阅格式与 target](./subscription-formats#naive-节点的跨客户端处理)。

## 协议与传输的组合限制

面板的入站字段与 Mihomo 的 listener 结构一一对应。有些组合在客户端语法中存在，服务端并不提供：

- XHTTP 只在 VLESS 入站中实现，mKCP 与 Mekya 只属于 VMess，WebSocket 与 gRPC 适用于 VLESS、VMess、Trojan。表单按协议列出传输方式，直接提交协议不支持的传输会在校验阶段被拒绝。
- REALITY 只适用于 VMess、VLESS 和 Trojan。AnyTLS 入站只有 TLS、ShadowTLS、res-tls、JLS 等包装层字段，没有 reality-config。
- Loon 的 ShadowTLS 只对 Shadowsocks 生成节点行，通过 SIP003 插件串表达；VMess、VLESS 和其他协议即使配置了 ShadowTLS，也只会作为注释跳过，因为客户端没有实现这些字段。
- Surge 和 Quantumult X 没有 ShadowTLS 参数，sing-box 的 Shadowsocks 出站只接受 obfs-local 和 v2ray-plugin。带 ShadowTLS 的节点不会写入这些客户端的订阅，导出结果中会说明原因。

上述限制来自内核与客户端本身。面板会在表单中标注，并在保存阶段拒绝无法生效的字段，避免生成可以导入却无法连接的配置。
