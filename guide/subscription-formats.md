---
title: 订阅格式与 target
---

# 订阅格式与 target

用户订阅地址为 `/api/v1/client/sub/{token}`。配置 `server.sub_path` 后额外挂载 `<sub_path>/{token}`，原路径仍可用；兼容路径 `/sub/{token}`、`/api/client/sub/{token}` 始终保留。配置隐藏入口 `server.web_path` 时，订阅地址须带该前缀。

`?target=` 指定输出格式；省略时按 `User-Agent` 识别，未命中返回 Mihomo YAML。

## `?target=` 取值

| target | 响应内容 | Content-Type |
|--------|----------|--------------|
| 省略或回落（`mihomo` / `clash` / `meta`） | Mihomo YAML，含 `proxies`、策略组与规则 | `text/yaml` |
| `v2ray` / `base64` | 分享链接按行拼接后标准 Base64，始终编码 | `text/plain` |
| `uri` / `raw` | 同一批分享链接；开启「加密 URI 列表」时 Base64，否则明文 | `text/plain` |
| `shadowrocket` | 筛选并规范化后的 Clash/Mihomo YAML，仅含 `proxies:` | `text/yaml` |
| `singbox` / `sing-box` / `sfa` / `sfm` | sing-box JSON，含默认 DNS、TUN、路由与节点 outbound | `application/json` |
| `loon` | Loon 节点段，首行 `[Proxy]` | `text/plain`，`.conf` 文件名 |
| `surge` | Surge 迷你配置，含 `[General]`、`[Proxy]`、`[Proxy Group]`、`[Rule]` | `text/plain`，`.conf` 文件名 |
| `quanx` / `quantumult` / `qx` | Quantumult X `[server_local]` 节点段，三种写法等价 | `text/plain`，`.conf` 文件名 |
| `html` / `page` | 订阅信息页（仅用户订阅 Token） | `text/html` |

以上字符集均为 UTF-8。补充规则：

- 「加密 URI 列表」默认开启，仅影响 `uri` 与 `raw`。`?encrypt=0`（或 `false`）强制明文，`?encrypt=1`（或 `true`）强制 Base64；`v2ray`、`base64`、`shadowrocket` 不受该开关与参数影响。
- Mihomo YAML 分支附加 `?raw=true` 仍返回 `text/yaml`。
- 未知 target 返回 400，响应体 `{"error": "unsupported subscription target: <target>"}`；不回落为 YAML，也不调用外部 subconverter。

## 固定格式短路径

部分客户端会请求固定路径，面板注册以下路由（均支持结尾 `/`）：

| 路径（相对站点根，带 `web_path` 前缀时置于其后） | 输出 |
|------|------|
| `/api/v1/client/json/{token}`、`/json/{token}` | `singbox` |
| `/api/v1/client/clash/{token}`、`/clash/{token}` | `clash` |
| `/api/v1/client/v2ray/{token}`、`/v2ray/{token}` | `v2ray` |
| `/api/v1/client/shadowrocket/{token}`、`/shadowrocket/{token}` | `shadowrocket` |

自定义 `sub_path` 只注册 `<sub_path>/{token}` 与对应流量历史路径，不注册上述短路径。Loon、Surge、Quantumult X 无独立短路径，使用普通订阅地址加 `?target=`。

订阅页二维码、快捷链接与 `?format=info` 的 `links` 以 `<scheme>://<host><web_path><订阅路径>/{token}` 为基础地址（`web_path` 由请求头 `X-Web-Path` 还原）；`links.json`、`links.clash_path` 固定指向 `/api/v1/client/json/{token}` 与 `/api/v1/client/clash/{token}`。

## 单监听器 AccessToken 的差异

订阅 token 同时接受用户订阅 Token 与单监听器 AccessToken：

- AccessToken 仅支持两种输出：`shadowrocket`（或 Shadowrocket UA），以及 YAML（`mihomo`/`clash`/`meta`、`?raw=true`、UA 未命中的默认结果）。显式指定 `v2ray`、`singbox`、`loon`、`surge`、`quanx` 返回 400；`target=html` 同样 400，附加 `?html=1` 也不输出信息页。
- AccessToken 不返回 `Subscription-Userinfo` 等用户级响应头；过期返回 410，禁用返回 404。

`?format=info` 返回 JSON：用户 Token 含 `username`、`remark`、`enabled`、`blocked`、`online`、`traffic_used`、`traffic_limit`、`upload_bytes`、`download_bytes`、`expire_time`、`ip_limit` 及 `links`（各 `target` 与根级短路径 `json`、`clash_path` 的地址）；AccessToken 只含 `name`、`enabled`、`listener_id`、`expire_at`。

## 状态码与响应头

| 状态码 | 含义 |
|--------|------|
| 200 | 正常返回订阅内容或信息页 |
| 400 | `target` 不受支持 |
| 403 | 用户未激活（停用或到期） |
| 404 | token 或用户不存在 |
| 410 | AccessToken 已过期 |
| 422 | 节点导出失败、协议无法表达，或筛选后无可用链接 |
| 429 | 达到 `sub_pull_limit`（24 小时拉取次数上限），带 `Retry-After: 3600` |

内容响应统一带 `Cache-Control: no-store`，并写入：

- `Subscription-Userinfo`：`upload=…; download=…; total=…`，设到期时间时附 `; expire=<unix 秒>`。
- `Profile-Update-Interval`：更新间隔（小时），取 `UpdateHours`，缺省 12。`Profile-Title`：`base64:` 加标题编码，优先自定义订阅页标题，仍为默认 `3m-ui Subscription` 时改用备注，备注为空则用用户名。`Profile-Web-Page-Url`：优先 `WebPageURL`，否则该用户 `?html=1` 地址。
- `Support-Url`、`Announce`：对应设置非空时写入。

## User-Agent 自动识别

省略 `?target=` 时，UA 转小写后按表序子串匹配，先命中者生效：

| UA 关键字 | target |
|-----------|--------|
| `clash`、`mihomo`、`stash`、`meta`、`clashmeta`、`verge`、`flclash`、`prizmdotdev` | `mihomo`（YAML） |
| `surge` | `surge` |
| `quantumult` | `quanx` |
| `loon` | `loon` |
| `shadowrocket` | `shadowrocket` |
| `sing-box`、`sfa`、`sfm`、`sfi`、`singbox` | `singbox` |
| `v2ray`、`v2rayng`、`v2rayn`、`streisand`、`hiddify`、`nekobox`、`nekoray`、`v2box`、`passwall`、`napsternet`、`foxray` | `v2ray` |
| 其余 | `mihomo`（YAML） |

自定义请求头会影响 UA 识别；需要固定格式时直接使用带 `?target=` 的地址。

## Shadowrocket 订阅

`?target=shadowrocket`、Shadowrocket 短路径与 UA 自动识别均返回仅含 `proxies:` 的 Clash/Mihomo YAML（`text/yaml; charset=utf-8`），不含 `proxy-groups` 与 `rules`，分流规则由客户端本地配置接管；用户级响应头照常返回。

节点来源与其他格式一致：本机绑定入站、远程集群镜像（`R<id>-` 前缀）、外部订阅链接。筛选与字段规范化对齐 Sub-Store `producers/shadowrocket.js`（`4e08f54f`）：

- 跳过无支持依据的协议：`tsubasa`、`tailscale`、`openvpn`、`gost-relay`、`zerotier`、`masque-surge`、`easytier`，以及辅助入站 `tunnel`、`hysteria2-realm`。
- `ss` 的 `v2ray-plugin` 仅允许 `websocket`、`quic`、`http2`、`mkcp`、`grpc`。
- `snell` 仅 v1–v6；同时启用 `shadow-tls` 与 `obfs` 的配置跳过。
- `shadowquic` 与 Sub-Store 不同：Sub-Store `4e08f54f` 仍会过滤它，但 2027-01-01 的真机测试中，小火箭导入的订阅里列出了 ShadowQUIC 节点（显示为 `SHADOWQUIC / CUBIC / NATIVE`），延迟测试为 102ms。因此 ShadowQUIC 按 Mihomo 字段原样输出，不做转换。该截图未显示小火箭的版本号。
- 跳过 `obfs: webrtc` 的 Hysteria2，Sub-Store 与 Shadowrocket 官方渠道均无支持记录；仅剩此类节点时返回 422，并提示改用 `?target=mihomo`。

字段规范化照同一份规则执行，覆盖 VMess 的 `aead`/`servername`/`cipher`，VLESS 与直连 TLS 的 Shadowsocks，TUIC/Hysteria2 的 `alpn` 与 `fast-open`，Snell 的 `shadow-tls`，WireGuard 的 keepalive 与 CIDR，AnyTLS 的 `disable-reuse`，`ws`/`http` 传输参数，以及 `tls`、`fingerprint`、`dialer-proxy` 等通用清理；同名节点追加 `-2`、`-3`。Naive 入站在 `network` 含 `udp` 且有证书时写 `protocol: quic` 与 `quic: true`，远程与外部节点仅在已有 `protocol: quic` 时补 `quic: true`。

无可用节点返回 422 并列出跳过原因，部分跳过返回 200 与剩余节点。`Accept` 为 `text/html` 时仍返回 YAML，需要信息页须显式加 `?html=1`。

面板「分享 / 订阅」的一键导入、节点创建弹窗与内置信息页均使用 `shadowrocket://add/<URL 编码的 ?target=shadowrocket 地址>`。用户名下无兼容节点时，信息页自动隐藏 Shadowrocket 按钮与二维码提示。

## Naive 节点的跨客户端处理

Naive 没有统一的上游分享 URI 规范，面板不为其编造 URI：`NaiveCompiler.BuildShare` 只生成 `ClientYAML`（`type: naive`），`Share.URI` 恒为空，`ClientURIs` 遇 `naive` 返回不支持。各格式表现如下：

| 格式 / 入口 | 行为 |
|-------------|------|
| `mihomo` / `clash` / `meta`（含 AccessToken） | 下发 `type: naive` 节点，含 `username`、`password`、`sni`、`protocol`（非默认 https 时）、自签证书 `ca` |
| `singbox` | 导出原生 `naive` outbound；sing-box 强制 TLS，纯 `tcp` 无证书的节点被跳过；客户端需带 `with_naive_outbound` 构建标签 |
| `v2ray` / `base64` / `uri` / `raw` | 不生成 URI，节点不出现；仅绑定此类无 URI 监听器时返回 422 |
| `shadowrocket` | 以 `proxies:` YAML 下发 `type: naive`；启用 QUIC 时写 `protocol: quic` 与 `quic: true` |
| 信息页节点列表 | 列表取自 Base64 分享链接，不显示 Naive；二维码编码完整订阅 URL，支持 YAML 的客户端扫码仍可获取 |
| `loon` / `surge` / `quanx` | 从分享链接构建节点，Naive 在 URI 阶段已缺失，不出现节点行，也无降级注释；仅绑定无 URI 协议时返回 422 |
| 「分享 / 订阅」URI 页签、`/nodes/{id}/uri` | `uris` 为空，`client_yaml` 含可用 YAML；URI 页签只渲染 `uris`，显示 `could not build share links for this protocol/config` |

需要在不订阅 Mihomo YAML 的客户端使用 Naive 时，按 `client_yaml` 中的参数手动添加。

## sing-box 版本适配

导出字段随目标内核版本切换，判定顺序为 `?sbver=`、`User-Agent` 中的版本号、legacy。版本解析取字符串开头的 `主版本.次版本`，`1.14` 与 `1.14.4` 等价；主版本大于 1，或主版本为 1 且次版本不低于 14 时按 modern 输出。`?sbver=` 不可解析时不报错，回落 UA（识别 `sing-box` 或 `singbox` 后的版本，兼容 `SFA (sing-box 1.14.4; …)` 与 `sing-box/<版本>`）；均不可解析则用 legacy。

modern 写入 `http_clients` 与 `route.default_http_client`；legacy 省略二者，避免 1.12 / 1.13 因 `unknown field` 拒绝配置。支持下限为 sing-box 1.12.0。

```
https://example.com/api/v1/client/sub/<token>?target=singbox&sbver=1.14
```

`sbver` 仅在 sing-box 输出时读取。内核低于 1.14 时不要手填 `sbver=1.14`，否则会因不识别 `http_clients` 拒绝启动。

outbound 字段按官方闭集收敛：Snell 的 `version` 仅 `4`、`6`，其余整个节点跳过；Hysteria2 的 `obfs` 仅 `salamander`、`gecko`，`webrtc` 节点跳过；TUIC 的 `congestion_control` 限 `cubic`、`new_reno`、`bbr`，`udp_relay_mode` 限 `native`、`quic`，越界省略或回落为 `native`；Naive 仅写 `username`、`password`、`quic`、`quic_congestion_control` 与受限 `tls`，不写 `alpn`、`utls`、`reality`。

导入深链需整体编码内层地址：

```
sing-box://import-remote?url=https%3A%2F%2Fexample.com%2Fapi%2Fv1%2Fclient%2Fsub%2F<token>%3Ftarget%3Dsingbox%26sbver%3D1.14
```

## Apple 客户端（Loon / Surge / Quantumult X）

三者均由后端本地生成，不调用外部 subconverter，流程一致：

1. `GenerateUserShareLinks` 取用户分享 URI（与 `v2ray` 同源，含远程镜像 URI）。
2. `parseShareURI` 逐条解析，可识别 `ss`/`shadowsocks`、`vmess`、`vless`、`trojan`、`hysteria2`/`hy2`、`tuic`、`anytls`、`snell`、`mieru`、`shadowquic`、`sudoku`、`trusttunnel`；其余 scheme 或解析失败输出 `# unparsable share link skipped: …`。
3. 节点名顺序去重（追加 `-2`、`-3`）；协议不支持或参数超出闭集时输出 `# 节点名: 原因`，不生成节点行；只有成功渲染的节点进入 Surge 策略组。
4. 输出 `text/plain; charset=utf-8`，文件名后缀 `.conf`，附用户订阅响应头。

本地 `http://`、`socks5://` 入站能生成链接，但 `parseShareURI` 不识别，输出跳过注释；Naive 无分享 URI，不进入此流程。远程镜像在 Base64 列表与三份配置中保留上游标签，`R<远端ID>-` 前缀仅用于 YAML 与 JSON 对象命名。

### 协议支持

下表为常规参数组合的结果；越界组合输出 `#` 注释，不会静默删除。本地监听器须能导出分享 URI 才会进入此流程。

| 协议 | Loon | Surge | Quantumult X |
|------|------|-------|--------------|
| Shadowsocks | 支持；加密与 obfs 名须在闭集内（`none`/`http`/`tls`） | 支持；加密限官方闭集（含 `2022-blake3-*`、AES-GCM、ChaCha20），obfs 限 `http`/`tls` | 支持，写作 `shadowsocks=`；插件仅 `obfs-local`，且不与 TLS/REALITY 同行 |
| VMess | 支持 `tcp`/`ws`/`http`/`grpc`/`xhttp`；加密须在闭集内 | 仅 TCP 与 WS；不支持 REALITY、gRPC、XHTTP、HTTP、ShadowTLS；加密限 `aes-128-gcm` 或 `chacha20-ietf-poly1305` | 支持；`method` 限 `none`、`aes-128-gcm`、`chacha20-poly1305`；传输限 TCP、WS、明文 HTTP |
| VLESS | 支持（含 REALITY）；`flow` 仅 `xtls-rprx-vision` | TCP/WS/gRPC/XHTTP，见下文组合限制 | 支持；`method=none`，传输限 TCP、WS、明文 HTTP，不支持 gRPC/XHTTP |
| Trojan | 支持（含 REALITY）；`tcp`/`ws`/`http`/`grpc`/`xhttp` | 仅 TCP/TLS 与 WS，其余降级 | 支持 TLS 或 REALITY；WS 须配 TLS |
| Hysteria2 | 支持，混淆限 `salamander`/`gecko`；始终输出 `server-ports` | 支持同左；端口跳跃写 `port-hopping` | 降级为注释 |
| TUIC v4 / v5 | 降级为注释 | 支持：v4 用 `tuic` + `token=`，v5 用 `tuic-v5` + `uuid=`/`password=` | 降级为注释 |
| AnyTLS | 支持（含 REALITY）；非 TCP 降级 | 支持；非 TCP 降级 | 支持，仅 TCP |
| Snell | 仅 v4/v5，混淆限 `none`/`http` | 支持 v1–v6，`psk` 必填 | 降级为注释 |
| Mieru | 支持 TCP，需用户名与密码 | 降级为注释 | 降级为注释 |
| ShadowQUIC / Sudoku / TrustTunnel | 降级为注释 | 降级为注释 | 降级为注释 |
| ShadowTLS 包装 | 仅 Shadowsocks 且版本 2/3 支持 | 全部降级 | 全部降级 |

闭集越界整行降级，不按默认值输出。Surge 的 VLESS 另按官方组合校验：WS 不支持 REALITY，gRPC 须 TLS 或 REALITY 且不支持 Vision，Vision 仅在 TLS、REALITY 或 VLESS Encryption 下允许，WS 与 XHTTP 需 VLESS Encryption；`encryption` 非空须以 `mlkem768x25519plus.` 开头，`flow` 限 `xtls-rprx-vision` 与 `xtls-rprx-vision-udp443`，`sid` 不超 16 位十六进制，`security=reality` 或带 `pbk` 时须有 `pbk`，`mode` 按传输取 `gun`/`multi` 或 `auto`/`packet-up`/`stream-up`/`stream-one`；HTTPUpgrade、mKCP 等直接降级，`ws-path` 非空须以 `/` 开头。

Surge 固定生成策略组 `3m-ui`（`select`，成员为 `DIRECT` 加全部成功渲染节点）与规则 `FINAL,3m-ui`，`[General]` 为空段头。Quantumult X 只输出 `[server_local]`，不输出 `[general]`、`[dns]`、`[policy]`、`[filter_local]`；每行含 `udp-relay=true` 与 `tag=`，`ss` 写作 `shadowsocks=`，REALITY 写作 `reality-base64-pubkey` / `reality-hex-shortid`，ALPN 编码为 `tls-alpn=`。

## 分享链接（URI）格式

本地节点的分享 URI 由 `backend/internal/node/uri_builders.go`、`uri_extended.go` 生成，经 `ClientURIs` 分发；参数按配置条件输出。

| 协议 | scheme | 主要参数 |
|------|--------|----------|
| Shadowsocks | `ss://` | SIP002；插件写 `plugin` |
| Snell | `snell://` | 无 userinfo；`psk`（必填）、`version`（缺省 `4`）、`obfs`、`obfs-host`、`mode`、`udp`；启用 ShadowTLS 时带 `shadow-tls-*` |
| VLESS | `vless://` | UUID 作 userinfo；`type`、`security`、`sni`、`flow`、`encryption`、`fp`（TLS 且未指定时补 `chrome`）、`pbk`、`sid`、`packetEncoding`、`path`、`host`、`serviceName`、`mode`、`alpn`；ShadowTLS 时写 `shadow-tls-password`、`shadow-tls-version`（及 `shadow-tls-sni`）并置 `security=tls` |
| VMess | `vmess://` | Base64 的 v2rayN JSON 对象 |
| Trojan | `trojan://` | 密码作 userinfo；`type`、`security`、`sni`、`fp`、`pbk`、`sid`；ShadowTLS 同 VLESS |
| Hysteria2 | `hysteria2://` | 密码作 userinfo；`sni`（缺省为连接主机）、`alpn`（缺省 `h3`）、`obfs`、`obfs-password`、`insecure`/`allowInsecure`（跳过校验时为 `1`）、`up`/`down` |
| TUIC v4 / v5 | `tuic://` | v4 为 token，v5 为 `uuid:password`；`sni`、`alpn`、`congestion_control`、`udp_relay_mode`、`insecure` 类参数 |
| AnyTLS | `anytls://` | `sni`、`insecure`/`allowInsecure`、`fp`，以及空闲会话参数（`idle_session_check_interval`、`idle_session_timeout`、`min_idle_session`） |
| ShadowQUIC / Mieru / Sudoku / TrustTunnel | 同名 scheme | 上游无统一规范，沿用面板既定字段形态（如 `mieru://user:pass@host:port?portRange=…`），供本面板与兼容解析器使用 |

- Hysteria2 链接无固定 `/` 路径段，查询串前直接写 `?`。
- 端口区间或单条 URI 无法表达的端口组合返回错误，不取其中单个端口。
- `ClientURIs` 不支持 `naive`、`http`、`socks`，返回 `URI export is not supported for listener protocol …`。
- Shadowsocks 多用户监听器按订阅用户下发独立密钥；`users` 无法与面板用户名对应时不猜测密钥，分享链接报错，YAML 订阅保留服务端配置。
- `ExternalLinks` 仅接受 `http://`/`https://`，拉取 Clash/Mihomo YAML 后合并 `proxies` 到 Mihomo YAML 与 Shadowrocket 订阅（带 SSRF 拦截与 2 MiB 上限），不进入 Base64 链接列表；远程镜像的 `ShareURI` 与 `ShareURIsJSON` 同时进入 YAML 与链接列表。
