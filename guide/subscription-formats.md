---
title: 订阅格式与 target
---

# 订阅格式与 target

用户订阅地址的标准形式为 `/api/v1/client/sub/{token}`。配置 `server.sub_path` 后，面板额外挂载 `<sub_path>/{token}`，原有路径仍然可用；同时挂载的兼容路径还有 `/sub/{token}` 与 `/api/client/sub/{token}`。配置了隐藏入口 `server.web_path` 时，访问订阅路径同样需要带上该前缀。

在订阅地址后追加 `?target=` 可以指定输出格式；不带 `target` 时按请求的 `User-Agent` 识别格式，未命中任何已知关键字时返回 Mihomo YAML。

## `?target=` 取值

| target | 响应内容 | Content-Type |
|--------|----------|--------------|
| 省略或回落（`mihomo` / `clash` / `meta`） | Mihomo YAML（含 `proxies`、策略组与规则） | `text/yaml; charset=utf-8` |
| `v2ray` / `base64` | 分享链接按行拼接后做标准 Base64 编码，始终编码输出 | `text/plain; charset=utf-8` |
| `uri` / `raw` | 同一批分享链接；开启「加密 URI 列表」时输出 Base64，关闭时输出明文 | `text/plain; charset=utf-8` |
| `shadowrocket` | 经协议筛选与参数整理的 Clash/Mihomo YAML，仅含 `proxies:` | `text/yaml; charset=utf-8` |
| `singbox` / `sing-box` / `sfa` / `sfm` | sing-box JSON，含默认 DNS、TUN、路由与节点 outbound | `application/json; charset=utf-8` |
| `loon` | Loon 节点段，首行为 `[Proxy]` | `text/plain; charset=utf-8`（`.conf` 文件名） |
| `surge` | Surge 迷你配置，含 `[General]`、`[Proxy]`、`[Proxy Group]`、`[Rule]` | `text/plain; charset=utf-8`（`.conf` 文件名） |
| `quanx` / `quantumult` / `qx` | Quantumult X 节点段，仅含 `[server_local]` 段，三种写法输出完全相同 | `text/plain; charset=utf-8`（`.conf` 文件名） |
| `html` / `page` | 订阅信息页 HTML（仅用户订阅 Token） | `text/html; charset=utf-8` |

补充规则：

- 订阅页设置中的「加密 URI 列表」开关默认开启，只影响 `target=uri` 与 `target=raw`。请求参数 `?encrypt=0`（或 `false`）强制明文，`?encrypt=1`（或 `true`）强制 Base64。`v2ray`、`base64` 和 `shadowrocket` 不受该开关与参数影响。
- 对 Mihomo YAML 分支，附加 `?raw=true` 也会按 `text/yaml` 返回 YAML。
- `target` 不在上表范围内时返回 **HTTP 400**，响应体为 `{"error": "unsupported subscription target: <target>"}`。面板不会把未知 target 当作 YAML 处理，也不调用外部 subconverter。

## 固定格式短路径

部分客户端会固定请求特定路径，面板为此注册了以下路由（均支持结尾带 `/` 的形式）：

| 路径（相对站点根；带 `web_path` 前缀时置于前缀之后） | 固定输出 |
|------------------------------------------------------|----------|
| `/api/v1/client/json/{token}`、`/json/{token}` | `singbox` |
| `/api/v1/client/clash/{token}`、`/clash/{token}` | `clash` |
| `/api/v1/client/v2ray/{token}`、`/v2ray/{token}` | `v2ray` |
| `/api/v1/client/shadowrocket/{token}`、`/shadowrocket/{token}` | `shadowrocket` |

自定义 `sub_path` 只注册 `<sub_path>/{token}`（以及对应流量历史路径），不注册上述固定格式短路径。Loon、Surge、Quantumult X 等其余格式没有独立的固定短路径，使用普通订阅地址加 `?target=`。

需要注意：订阅信息页中的二维码与快捷链接、`?format=info` 返回的 `links` 字段，其基础地址取 `<scheme>://<host><web_path><订阅路径>/{token}`（`web_path` 由面板从请求头 `X-Web-Path` 还原）。配置了自定义 `sub_path` 时，订阅路径就是该 `sub_path`，否则为 `/api/v1/client/sub`；`links` 中的 `json` 与 `clash_path` 是固定格式短路径，仍使用 `/api/v1/client/json/{token}` 与 `/api/v1/client/clash/{token}`。

## 单监听器 AccessToken 的差异

订阅 token 同时支持用户订阅 Token（`sub_token`）和单监听器 AccessToken，两者走不同分支：

- AccessToken 仅支持两种输出：`target=shadowrocket`（或 Shadowrocket UA 自动识别）输出该监听器经筛选后的 Shadowrocket YAML（仅含 `proxies:`）；其余命中 YAML 的条件输出 Mihomo YAML（`target` 为 `mihomo`/`clash`/`meta`，或 `?raw=true`）。
- AccessToken 显式指定 `v2ray`、`singbox`、`loon`、`surge`、`quanx` 等其余 target 时返回 **400**；带 `target=html` 同样返回 400，即使附加 `?html=1` 也不会返回 HTML 信息页（`html=1` 时仍按上述 YAML/Shadowrocket 规则或 400 处理）。
- AccessToken 输出不带 `Subscription-Userinfo` 等用户级响应头；已过期时返回 **410**（`subscription expired`）。禁用状态的 AccessToken 查不到记录，返回 **404**。

`?format=info` 返回 JSON：

- 用户订阅 Token：返回 `username`、`remark`、`enabled`、`blocked`、`online`、`traffic_used`、`traffic_limit`、`upload_bytes`、`download_bytes`、`expire_time`、`ip_limit` 以及 `links` 对象。`links` 包含 `mihomo`（无参数基础地址）、`clash`、`v2ray`、`shadowrocket`、`singbox`、`loon`、`surge`、`quanx`、`html`、`info` 和根级短路径 `json`、`clash_path`。
- AccessToken：只返回 `name`、`enabled`、`listener_id`、`expire_at`。

## 状态码与响应头

用户订阅常见状态码：

| 状态码 | 含义 |
|--------|------|
| 200 | 正常返回订阅内容或信息页 |
| 400 | `target` 取值不受支持 |
| 403 | 用户未处于激活状态（`IsCredentialActive` 为假，例如停用或到期） |
| 404 | token 不存在，或对应用户记录不存在 |
| 410 | AccessToken 已过期 |
| 422 | 节点导出失败、协议无法表达，或筛选后没有可下发的分享链接 |
| 429 | 达到用户 `sub_pull_limit`（24 小时窗口内拉取次数上限），响应带 `Retry-After: 3600` |

用户订阅的内容响应统一带 `Cache-Control: no-store`，并写入以下响应头：

- `Subscription-Userinfo`：`upload=…; download=…; total=…`，设定了到期时间时附加 `; expire=<unix 秒>`；未设到期时间不输出 `expire`。
- `Profile-Update-Interval`：更新间隔（小时），取订阅页设置的 `UpdateHours`，缺省为 12。
- `Profile-Title`：`base64:` 前缀加标题的 Base64 编码。自定义了订阅页标题时优先使用；仍为默认标题 `3m-ui Subscription` 时改用用户备注，备注为空则用用户名。
- `Profile-Web-Page-Url`：优先取订阅页设置中的 `WebPageURL`（网页链接），未设置时回落到该用户的 `?html=1` 信息页地址。
- `Support-Url`、`Announce`：分别在订阅页的「支持链接」和旧版单条「订阅公告」非空时写入。

## User-Agent 自动识别

省略 `?target=` 时，面板将 UA 转为小写后按顺序做子串匹配（排在前面的关键字优先）：

| UA 包含关键字 | 落到 target |
|---------------|-------------|
| `clash`、`mihomo`、`stash`、`meta`、`clashmeta`、`verge`、`flclash`、`prizmdotdev` | `mihomo`（YAML） |
| `surge` | `surge` |
| `quantumult` | `quanx` |
| `loon` | `loon` |
| `shadowrocket` | `shadowrocket` |
| `sing-box`、`sfa`、`sfm`、`sfi`、`singbox` | `singbox` |
| `v2ray`、`v2rayng`、`v2rayn`、`streisand`、`hiddify`、`nekobox`、`nekoray`、`v2box`、`passwall`、`napsternet`、`foxray` | `v2ray` |
| 其余 | `mihomo`（YAML） |

UA 识别结果会受到自定义请求头影响。需要固定格式时，应直接粘贴带 `?target=` 的地址。

## Shadowrocket 订阅

参照 Sub-Store `producers/shadowrocket.js`（`4e08f54f`）的做法，`?target=shadowrocket`、Shadowrocket 短路径以及 Shadowrocket UA 自动识别均返回**仅含 `proxies:` 的 Clash/Mihomo YAML**（`Content-Type: text/yaml; charset=utf-8`），不包含 `proxy-groups` 与 `rules`，分流规则由 Shadowrocket 本地配置接管，同时保留 `Subscription-Userinfo`、`Profile-Title`、`Profile-Update-Interval`、`Profile-Web-Page-Url` 等响应头。

### 节点来源与协议支持

Shadowrocket 订阅复用面板的 Mihomo 代理收集链路，汇总三类来源：

1. **本机绑定入站**：通过 `listenerToProxies`（以及 `protocol.ExportShares` 的 `ClientYAML` 回退）导出，覆盖 VLESS、VMess（含 REALITY）、Trojan（含 REALITY）、Shadowsocks/SSR、Hysteria/Hysteria2、TUIC、AnyTLS、Snell（v1–v6）、Mieru、HTTP/HTTPS、SOCKS5/Mixed、WireGuard，以及 **NaiveProxy**（Shadowrocket 2.2.30+ / 2.2.79 UoT）、**TrustTunnel**（2.2.81/2.2.82+，Sub-Store 自 `506d8c3` 起放行）和 **Sudoku**（2.2.92+）。
2. **远程集群镜像**：合并镜像保存的全部 `ClientYAML` 代理（保留多代理条目并加 `R<id>-` 前缀防重名）。
3. **外部订阅链接**（用户的 `ExternalLinks`）：与 Clash / sing-box 共用 `mergeExternalSubscriptionLinks` 拉取外部 Clash/Mihomo YAML 节点。

筛选规则（对照 Sub-Store `producers/shadowrocket.js` @ `4e08f54f`）：

- 跳过无 Shadowrocket 支持依据的协议：`shadowquic`、`tsubasa`、`tailscale`、`openvpn`、`gost-relay`、`zerotier`、`masque-surge`、`easytier`，以及辅助入站 `tunnel` / `hysteria2-realm`。
- `ss` 使用 `v2ray-plugin` 时仅允许 `websocket`、`quic`、`http2`、`mkcp`、`grpc` 模式。
- `snell` 仅允许 v1–v6，且跳过同时启用 `shadow-tls` 与 `obfs` 的冲突配置。
- 跳过 `obfs: webrtc` 的 Hysteria2 节点：Sub-Store `producers/shadowrocket.js` @ `4e08f54f` 与 Shadowrocket 官方更新频道 @ShadowrocketNews 都没有 Shadowrocket 支持该混淆方式的记录。只剩这类节点时返回 **422**，错误信息注明原因并提示改用 `?target=mihomo`。

筛选后若无可用节点，接口返回 **422** 并在错误信息中列出跳过原因；若仅部分节点被跳过，则返回 200 及剩余节点。

请求 `Accept` 头的影响：当结果落到 Shadowrocket 格式时，即使 `Accept` 以 `text/html` 开头且不含 `application/`，也返回 YAML 订阅而不是信息页；需要信息页时显式加 `?html=1`。

### 字段规范化（镜像 Sub-Store `shadowrocket.js`）

每个通过筛选的代理在写入 `proxies:` 前会执行与 Sub-Store `producers/shadowrocket.js`（`4e08f54f`）一致的字段转换：

- **VMess**：`aead: true` 时设 `alterId: 0` 并删除 `aead`；`sni` 转为 `servername`；`cipher` 规范化（含 `chacha20-ietf-poly1305` → `chacha20-poly1305`）。
- **VLESS / SS over TLS**：VLESS 将 `sni` 转为 `servername`；直连 TLS 的 Shadowsocks 补写 `servername`。
- **TUIC / Hysteria / Hysteria2**：`alpn` 统一为数组；补写 `fast-open`（镜像 `tfo`）；无 `token` 且未指定 `version` 的 TUIC 补写 `version: 5`；Hysteria v1 将 `auth_str` 镜像到 `auth-str`。
- **Snell**：v1/v2 移除 `udp`；`plugin: shadow-tls` 转为 `obfs-opts`（`mode: shadow-tls`）。
- **WireGuard**：双向同步 `keepalive`/`persistent-keepalive` 与 `preshared-key`/`pre-shared-key`，并为 `ip`/`ipv6` 补全默认 CIDR（`/32`、`/128`）。
- **AnyTLS**：`reuse: false` 转为 `disable-reuse: true`。
- **传输层**：`ws` 补默认 `path: /` 并将 `?ed=` 拆为 `max-early-data` / `early-data-header-name`（HTTPUpgrade 时设为 `v2ray-http-upgrade-fast-open: true`）；`http` / `h2` 规范化 `path` 与 `host` 类型；恢复 `shadow-tls` 选项。
- **通用清理**：对 `trojan`、`tuic`、`hysteria`、`hysteria2`、`juicity`、`anytls`、`trusttunnel`、`naive` 移除冗余 `tls` 字段；`tls-fingerprint` → `fingerprint`；`underlying-proxy` → `dialer-proxy`；清理 `ecn`、内部元数据及 `_` 前缀键；同名节点自动追加 `-2`、`-3` 去重。
- **Naive HTTP/3**：本机 Naive 入站的 `network` 含 `udp` 且配置了证书时（仅 `udp`，或 `tcp`+`udp`），Shadowrocket 输出同时写入 `protocol: quic` 和 `quic: true`；仅 `tcp` 的入站不写这两个字段。远程镜像和外部节点仅在已有 `protocol: quic` 时补写 `quic: true`。

### 导入入口

- 面板「分享 / 订阅」页的 **一键导入 Shadowrocket** 按钮、节点一键创建结果弹窗、以及内置订阅信息页均使用 `shadowrocket://add/<URL 编码后的 ?target=shadowrocket 地址>`。Shadowrocket 的 Subscribe 类型可直接解析该地址返回的 Clash/Mihomo `proxies:` YAML。
- 当用户名下没有任何 Shadowrocket 兼容节点（例如仅绑定了 ShadowQUIC / Tsubasa）时，内置信息页会自动隐藏 Shadowrocket 按钮与二维码提示。

## Naive 节点的跨客户端处理

Naive 入站配置遵循 Mihomo 的 `listeners/naive`，但客户端导出侧有一个明确约束：**Naive 没有统一的上游分享 URI 规范，面板不为其编造 URI**。代码中 `NaiveCompiler.BuildShare` 只生成 `ClientYAML`（`type: naive` 的 Mihomo 节点段），`Share.URI` 恒为空（有专门单元测试断言这一点）；`ClientURIs` 遇到 `naive` 直接返回不支持。

这一约束导致各订阅格式对 Naive 的处理不同：

| 订阅格式 / 入口 | Naive 处理行为 |
|-----------------|----------------|
| `mihomo` / `clash` / `meta`（YAML，含 AccessToken YAML） | 正常下发 `type: naive` 代理节点，携带 `username`、`password`、`sni`、`protocol`（非默认 https 时）、自签证书 `ca` 等字段 |
| `singbox`（sing-box JSON） | 导出为原生 `naive` outbound；sing-box 强制要求 TLS，纯 `tcp` 无证书的明文 HTTP 模式节点会被跳过。客户端须使用带 `with_naive_outbound` 构建标签的 sing-box |
| `v2ray` / `base64` / `uri` / `raw` | 不生成 URI，节点不出现在链接列表中；若用户只绑定此类无 URI 监听器，整个接口返回 **422** |
| `shadowrocket` | 以 Clash/Mihomo `proxies:` YAML 下发 `type: naive` 节点；入站启用 QUIC（`network` 含 `udp` 且有证书）时同时写入 `protocol: quic` 与 `quic: true` |
| 订阅信息页节点列表 | 节点列表取自上述 Base64 分享链接，因此不显示 Naive；二维码编码的是完整订阅 URL，使用支持 YAML 的客户端扫码仍可获取 Naive |
| `loon` / `surge` / `quanx` | 三者同样从分享链接列表构建节点（见下文），Naive 在生成 URI 阶段已缺失，因此配置里不会出现 Naive 行，也不会出现对应的降级注释；若用户仅绑定无 URI 协议则返回 **422** |
| 「分享 / 订阅」URI 页签、单节点 `/nodes/{id}/uri` | 接口返回的 `uris` 为空，`client_yaml` 字段包含可用的 Mihomo YAML；管理端 URI 页签只渲染 `uris` 并显示提示 `could not build share links for this protocol/config` |

如果需要把 Naive 节点交给不订阅 Mihomo YAML 的客户端使用，目前需要按 `client_yaml` 中的连接参数在客户端手动添加，而不是依靠 Base64 链接订阅。`?target=shadowrocket` 现在输出 Clash/Mihomo YAML，会包含 Naive。

## sing-box 版本适配

sing-box 导出会根据目标内核版本切换字段集合，判断顺序为：`?sbver=` 参数、`User-Agent` 中的版本号、保守旧格式（legacy）：

- 版本号解析器读取字符串开头的 `主版本.次版本` 数字，`1.14` 与 `1.14.4` 等价。判定为现代格式（modern）的条件是主版本大于 1，或主版本为 1 且次版本不低于 14。
- `?sbver=` 无法解析时不报错，继续回落到 `User-Agent`（识别 `sing-box` 或 `singbox` 后的版本号，兼容 `SFA (sing-box 1.14.4; ...)` 和 `sing-box/<版本>` 形式）；两者都无法解析时使用 legacy 格式。
- modern 格式显式写入 `http_clients` 与 `route.default_http_client`；legacy 格式省略这两个字段，避免 1.12 / 1.13 内核因 `json: unknown field` 拒绝整份配置。文档结构的兼容下限为 sing-box 1.12.0，1.11 及更早版本不在支持范围内。

示例：

```
https://example.com/api/v1/client/sub/<token>?target=singbox&sbver=1.14
```

`sbver` 只在渲染 sing-box 订阅时读取，对其他 target 无效。真实内核低于 1.14 时不要手工补 `sbver=1.14`，否则内核会因不认识 `http_clients` 而拒绝启动。

部分 outbound 字段按官方闭集收敛：

- Snell：`version` 只接受 `4` 或 `6`，缺省或其他取值整个节点跳过导出。v4 写入 `obfs_mode`（`none` 或 `http`）和 `obfs_host`；v6 写入闭集内的 `mode`（`default` / `unshaped` / `unsafe-raw`）。
- Hysteria2：`obfs` 仅在取值为 `salamander` 或 `gecko` 时写入对应配置；`webrtc` 节点整个跳过，不写入订阅。
- TUIC：`congestion_control` 只在 `cubic` / `new_reno` / `bbr` 内输出，越界省略；`udp_relay_mode` 只取 `native` / `quic`，越界回落为 `native`。
- Naive：写出站字段 `username`、`password`、`quic`、闭集内的 `quic_congestion_control` 与受限的 `tls` 对象，不写入通用 TLS 的 `alpn`、`utls`、`reality` 等字段。

sing-box 深链需要把内层订阅 URL 整体编码，例如：

```
sing-box://import-remote?url=https%3A%2F%2Fexample.com%2Fapi%2Fv1%2Fclient%2Fsub%2F<token>%3Ftarget%3Dsingbox%26sbver%3D1.14
```

## Apple 客户端（Loon / Surge / Quantumult X）

三者都由后端本地生成，不调用外部 subconverter，共用同一条装配流程：

1. 通过 `GenerateUserShareLinks` 获取用户的分享 URI 列表（与 `v2ray` Base64 的链接来源一致，含远程镜像 URI）。
2. 逐条用 `parseShareURI` 解析。`parseShareURI` 能识别的 scheme 为 `ss`/`shadowsocks`、`vmess`、`vless`、`trojan`、`hysteria2`/`hy2`、`tuic`、`anytls`、`snell`、`mieru`、`shadowquic`、`sudoku`、`trusttunnel`；其他 scheme 或解析失败的行输出为注释 `# unparsable share link skipped: …`。
3. 节点名按顺序去重（重名依次追加 `-2`、`-3`）。协议不被支持或参数超出闭集时，输出注释 `# 节点名: 原因`，不生成节点行；只有成功渲染的节点才会进入 Surge 策略组引用。
4. 输出 Content-Type 均为 `text/plain; charset=utf-8`，文件名后缀为 `.conf`，并写入 `Subscription-Userinfo` 等用户订阅响应头。

由于入口是分享 URI 列表，本地没有分享 URI 的协议（如 Naive）不会进入这条流程。本地 HTTP、SOCKS 入站会生成 `http://`、`socks5://` 链接，但 `parseShareURI` 不识别这两个 scheme，输出为跳过注释（见上一节）。远程镜像链接在 Base64 列表与这三份原生配置中保留上游链接自身的名称标签；`R<远端ID>-` 前缀只出现在 YAML 与 JSON 的对象命名中。

### 协议支持对照

下表列出常规参数组合下的渲染结果。不支持的组合并非静默删除，而是写成以 `#` 开头的注释行。本地监听器须能导出对应分享 URI 才会进入此流程。

| 协议 | Loon | Surge | Quantumult X |
|------|------|-------|--------------|
| Shadowsocks | 支持；SS 加密方式须在 Loon 闭集内，simple-obfs 混淆名限 `none`/`http`/`tls` | 支持；加密方式限官方闭集（含 `2022-blake3-*`、AES-GCM、ChaCha20），simple-obfs 限 `http` / `tls` | 支持，写作 `shadowsocks=`；SS 插件只接受 `obfs-local` 且不与 `security=tls/reality` 同行 |
| VMess | 支持；加密方式须在 Loon 闭集内，传输支持 `tcp`/`ws`/`http`/`grpc`/`xhttp` | 支持 TCP（默认）与 WS 传输；不支持 REALITY、gRPC、XHTTP、HTTP、ShadowTLS；加密方式仅接受 `aes-128-gcm` 或 `chacha20-ietf-poly1305`（`auto` 等其他值降级为注释） | 支持；`method` 限 `none`（空/`auto`/`zero` 映射为 `none`）、`aes-128-gcm`、`chacha20-poly1305`；传输限 TCP、WS（`obfs=ws/wss`）及明文 HTTP（`obfs=http`） |
| VLESS | 支持（含 REALITY）；`flow` 非空时只接受 `xtls-rprx-vision`；传输支持 `tcp`/`ws`/`http`/`grpc`/`xhttp` | 支持 TCP/WS/gRPC/XHTTP，组合限制见下文 VLESS 专表 | 支持；`method=none`（`flow` 写为 `vless-flow`）；传输限 TCP、WS 与明文 HTTP；不支持 gRPC/XHTTP |
| Trojan | 支持（REALITY 输出 `over-tls=true`）；传输支持 `tcp`/`ws`/`http`/`grpc`/`xhttp` | 支持 TCP/TLS 与 WS；不支持 REALITY、gRPC、XHTTP、HTTP（降级为注释） | 支持 TLS 或 REALITY；非 TLS/REALITY 的 Trojan 降级为注释；WS 须配 TLS |
| Hysteria2 | 支持（混淆限 `salamander` / `gecko`，闭集外降级；始终输出 `server-ports`，端口跳跃写成区间、单端口写主端口） | 支持（混淆限 `salamander` / `gecko`；存在端口跳跃时输出 `port-hopping`） | 降级为注释（`sample.conf` 未定义该协议语法） |
| TUIC v4 / v5 | 降级为注释 | 支持：v4 写为 `tuic` + `token=`，v5 写为 `tuic-v5` + `uuid=`/`password=`；`alpn` 缺省补 `h3` | 降级为注释 |
| AnyTLS | 支持（含 REALITY 的 `public-key`/`short-id`）；非 TCP 传输降级为注释 | 支持；非 TCP 传输降级为注释 | 支持，仅 TCP 传输；输出 `over-tls=true` 或 REALITY 参数 |
| Snell | 仅 v4 / v5，`obfs` 仅 `none` / `http` | 支持 v1–v6，`psk` 必填；v1–v3 可写 `http`/`tls` 混淆，v4/v5 仅 `http`（`render` 仅在闭集内写入 `obfs`） | 降级为注释（渲染器返回空） |
| Mieru | 支持 TCP 传输，需同时有用户名和密码（位置参数形式） | 降级为注释 | 降级为注释 |
| ShadowQUIC / Sudoku / TrustTunnel | 降级为注释 | 降级为注释 | 降级为注释 |
| ShadowTLS 包装 | 仅 Shadowsocks 支持且版本须为 2 或 3；其余协议带 ShadowTLS 一律降级 | 所有带 ShadowTLS 的节点降级为注释 | 所有带 ShadowTLS 的节点降级为注释 |

对于取值闭集固定的参数（如 SS 加密与混淆、VMess 加密、Loon 的 Hysteria2 混淆、Surge 的 `flow`/`sid`/`mode`、Loon XHTTP 的 `mode` 等），链接中的值超出闭集时整行降级为注释，而不是忽略参数后按默认值输出。Surge 的 `ws-path` 非空时须以 `/` 开头。

### Surge VLESS 组合限制

Surge 的 VLESS 按代码内对齐官方手册的组合规则校验，不满足时整行降级为注释：

| 传输 | 允许的 security | Vision（`flow`）条件 |
|------|-----------------|----------------------|
| TCP / RAW（`""`/`tcp`/`raw`/`none`） | none、TLS、REALITY | 需 TLS、REALITY 或 VLESS Encryption 三者之一 |
| WebSocket（`ws`） | none、TLS（不支持 REALITY） | 需 VLESS Encryption；`path` 非空时须以 `/` 开头 |
| gRPC（`grpc`） | 必须 TLS 或 REALITY | 不支持 Vision |
| XHTTP（`xhttp`/`splithttp`） | none、TLS、REALITY | 需 VLESS Encryption |

补充校验：

- `encryption` 非空且不为 `none` 时必须以 `mlkem768x25519plus.` 开头，否则降级。
- `flow` 只接受 `xtls-rprx-vision` 或 `xtls-rprx-vision-udp443`；`sid` 非空时须为不超过 16 位的十六进制；`security=reality` 或带 `pbk` 时必须有 `pbk`。
- `mode` 在 gRPC 下只接受 `gun` / `multi`，在 XHTTP 下只接受 `auto` / `packet-up` / `stream-up` / `stream-one`。
- HTTPUpgrade、mKCP 及其他传输取值直接降级。

Surge 配置在 `[Proxy Group]` 中固定生成名为 `3m-ui` 的 `select` 策略组，成员为 `DIRECT` 加全部成功渲染的节点（名称加引号），并在 `[Rule]` 中写入 `FINAL,3m-ui`。[General] 段为空段头。降级为注释的节点不会写进策略组。

### Quantumult X 输出的边界

`?target=quanx`（含 `quantumult`、`qx` 两个别名）固定输出 `[server_local]` 段，每行包含 `udp-relay=true` 与 `tag=`。字段映射来自 `renderQuanXNode`：`ss` 写作 `shadowsocks=`，VLESS 固定写 `method=none`（`flow` 写为 `vless-flow=`），REALITY 参数写为 `reality-base64-pubkey` / `reality-hex-shortid`，ALPN 编码为各条目长度前缀拼接的十六进制（`tls-alpn=`）。

输出不包含 `[general]`、`[dns]`、`[policy]`、`[filter_local]` 段。

## 分享链接（URI）格式

本地节点的分享 URI 由 `backend/internal/node/uri_builders.go` 和 `uri_extended.go` 生成，统一由 `ClientURIs` 分发。各协议的 scheme 与链接中写入的主要查询参数如下（参数按监听器配置条件输出，未配置的项通常不写入，另有说明的除外）：

| 协议 | scheme | userinfo 与主要参数 |
|------|--------|---------------------|
| Shadowsocks | `ss://` | 按 SIP002 编码；插件写入 `plugin` 参数 |
| Snell | `snell://` | 无 userinfo；查询参数含 `psk`（必填，缺失时报错）、`version`（缺省 `4`）、`obfs`、`obfs-host`、`mode`、`udp`；启用 ShadowTLS 时另有 `shadow-tls-*` |
| VLESS | `vless://` | UUID 作 userinfo；`type`、`security`、`sni`、`flow`、`encryption`、`fp`（`security=tls` 且未指定时补 `chrome`）、`pbk`、`sid`、`packetEncoding`、`path`、`host`、`serviceName`、`mode`、`alpn`，启用 ShadowTLS 时写入 `shadow-tls-password` / `shadow-tls-version`（及非空时的 `shadow-tls-sni`）并置 `security=tls` |
| VMess | `vmess://` | base64 编码的 JSON 对象（v2rayN 格式），含地址、端口、UUID、加密方式与传输/TLS 字段 |
| Trojan | `trojan://` | 密码作 userinfo；`type`、`security`、`sni`、`fp`、`pbk`、`sid` 等；启用 ShadowTLS 时写入方式与 VLESS 相同 |
| Hysteria2 | `hysteria2://` | 密码作 userinfo；`sni`（缺省回落为连接主机）、`alpn`（缺省 `h3`）、`obfs`、`obfs-password`、`insecure` / `allowInsecure`（跳过校验时均为 `1`），配置了 `up` / `down` 带宽字符串时一并写入。链接形如 `hysteria2://<密码>@<host>:<port>?...`（无额外路径段） |
| TUIC v4 / v5 | `tuic://` | v4 为 token 形态，v5 为 `uuid:password`；`sni`、`alpn`、`congestion_control`、`udp_relay_mode`、`insecure` / `allow_insecure` / `allowInsecure` 等 |
| AnyTLS | `anytls://` | `sni`、`insecure` / `allowInsecure`、`fp` 及已配置的空闲会话参数（`idle_session_check_interval`、`idle_session_timeout`、`min_idle_session`） |
| ShadowQUIC / Mieru / Sudoku / TrustTunnel | `shadowquic://`、`mieru://`、`sudoku://`、`trusttunnel://` | 上游无统一链接规范，沿用面板既定字段形态（如 `mieru://user:pass@host:port?portRange=…`），供本面板及兼容解析器使用 |

补充说明：

- `hysteria2URIs` 生成的链接没有固定 `/` 路径段（在查询参数前不加 `/?`，直接拼 `?`），`up` / `down` 在配置了字符串值时会写入 URI。
- 端口区间或多个端口无法用单个分享 URI 表达时，`ClientURIs` 返回错误而不是只取其中一个端口。
- `ClientURIs` 不支持 `naive`、`http`、`socks` 等协议，调用时返回 `URI export is not supported for listener protocol …`。
- Shadowsocks 多用户监听器按订阅用户下发独立密钥；`users` 映射存在多个条目且无法与面板用户名对应时不猜测密钥，分享链接返回错误，Mihomo YAML 订阅保留服务器端配置。
- `ExternalLinks`（外部订阅合并）只接受 `http://` / `https://` 地址，拉取 Clash/Mihomo YAML 并合并其中的 `proxies` 到 **Mihomo YAML 订阅**（带 SSRF 拦截与 2 MiB 大小上限）。外部订阅也会合并进 `shadowrocket` 的 YAML 订阅，但不会合并进 `v2ray` 等 Base64 链接列表；远程镜像保存在数据库里的 `ShareURI` 和 `ShareURIsJSON` 则会同时进入 YAML 与链接列表两条路径。
