---
title: 入站管理（Listeners）
description: 3m-ui · 入站管理（Listeners）
---

# 入站管理（Listeners）

面板中创建的入站 Listener，其协议模型与 Mihomo 官方的 `listeners` 对齐，支持 VLESS、VMess、Trojan、Shadowsocks、Hysteria2、TUIC 等协议。

## 一键创建节点

该功能面向首次使用的用户。选定节点类型（VLESS + REALITY、Hysteria 2、AnyTLS 或 ShadowQUIC）并点击一次，面板会创建入站、创建与该入站绑定的专属代理用户，并生成订阅链接。端口、密码、REALITY 密钥和 TLS 证书均自动生成，结果页给出各客户端的订阅与二维码。

ShadowQUIC 目前只有 Mihomo / Clash Meta 可以导入，结果页的客户端列表会自动过滤，只保留可用的项。

对应接口为 `POST /api/v1/nodes/one-click`。若生成的链接指向内网或本机地址，结果页会提示先在「设置 → 网络」中填写公网地址。

## 快速创建

只需要协议和名称时，可以使用「快速创建」：面板分配空闲端口，填充凭证与 REALITY/TLS 默认值，但不创建代理用户，适合已经按用户体系管理订阅的场景。需要精细控制时使用完整编辑表单。

## 保存如何生效

创建、更新和删除操作先写入面板数据库并立即返回成功，Mihomo 配置的应用在后台去抖，延迟约 400ms，用户凭证同步也是如此。接口返回成功不代表内核已完成重载，稍后通过运行状态或连通性检测确认。激活失败会记录日志，但不会回滚面板中的记录，修正配置后重新加载即可。

接口为 `POST /api/v1/nodes`、`POST /api/v1/nodes/quick` 和 `POST /api/v1/nodes/one-click`，前两者在 `/listeners` 下有别名。OpenAPI 定义见 `GET /api/v1/openapi.yaml`。

## 证书

- 面板 SSL：域名 ACME 证书、IP 短效证书或手动的 PEM 文件。
- 节点：可以自签、上传，或**一键将证书应用到多个节点**，来源可以是 PEM 内容、白名单内的证书文件路径，也可以复用面板 SSL。

批量证书接口为 `POST /api/v1/nodes/batch/certificate`。

## 流量倍率

节点表单中的 `traffic_multiplier` 字段（默认 1）决定该节点原始流量乘以倍率后计入用户配额。

## 同端口 TCP/UDP

同一端口可以同时配置 TCP 与 UDP 监听，生成配置时同样允许两者共存。

## 协议与传输的组合限制

面板的入站字段与 Mihomo 的 listener 结构一一对应。有些组合在客户端语法中存在，服务端并不提供：

- XHTTP 只在 VLESS 入站中实现。VMess 和 Trojan 的入站结构没有 xhttp 字段，表单不显示该选项，直接提交会在校验阶段返回说明。
- REALITY 只适用于 VMess、VLESS 和 Trojan。AnyTLS 入站只有 TLS、ShadowTLS、res-tls、JLS 等包装层字段，没有 reality-config。
- Loon 的 ShadowTLS 只对 Shadowsocks 生成节点行，通过 SIP003 插件串表达；VMess、VLESS 和其他协议即使配置了 ShadowTLS，也只会作为注释跳过，因为客户端没有实现这些字段。
- Surge 和 Quantumult X 没有 ShadowTLS 参数，sing-box 的 Shadowsocks 出站只接受 obfs-local 和 v2ray-plugin。带 ShadowTLS 的节点不会写入这些客户端的订阅，导出结果中会说明原因。

上述限制来自内核与客户端本身。面板会在表单中标注，并在保存阶段拒绝无法生效的字段，避免生成可以导入却无法连接的配置。
