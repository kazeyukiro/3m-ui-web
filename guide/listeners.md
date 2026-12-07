---
title: 入站管理（Listeners）
description: 3m-ui · 入站管理（Listeners）
---

# 入站管理（Listeners）

在面板中创建入站 Listener，协议模型与 Mihomo 官方 `listeners` 对齐（VLESS、VMess、Trojan、Shadowsocks、Hysteria2、TUIC 等）。

## 一键创建节点

面向首次使用的用户：选择节点类型（VLESS + REALITY、Hysteria 2、AnyTLS、ShadowQUIC）后点击一次，面板完成三件事——创建入站、创建与该入站绑定的专属代理用户、生成订阅链接。端口、密码、REALITY 密钥与 TLS 证书均自动生成，结果页提供各客户端订阅与二维码。

ShadowQUIC 目前只有 Mihomo / Clash Meta 能导入，结果页的客户端列表会自动只保留可用的项。

对应 API：`POST /api/v1/nodes/one-click`。若生成的链接使用内网或本机地址，结果页会提示先在「设置 → 网络」填写公网地址。

## 快速创建

只需协议与名称时使用「快速创建」：面板分配空闲端口并填充凭证与 REALITY/TLS 默认值，不创建代理用户，适合已经按用户体系管理订阅的场景。需要精细控制时使用完整编辑表单。

## 保存如何生效

创建 / 更新 / 删除先写入面板数据库并立即返回成功。Mihomo 配置应用是**后台去抖**（约 400ms），与用户凭证同步同理。UI 返回成功不代表内核已完成重载——稍等后用运行状态 / 连通性检测确认。激活失败会记日志但不会回滚面板记录，修正配置后重新加载即可。

API：`POST /api/v1/nodes`、`POST /api/v1/nodes/quick`、`POST /api/v1/nodes/one-click`（前两者在 `/listeners` 下有别名）。OpenAPI：`GET /api/v1/openapi.yaml`。

## 证书

- 面板 SSL：域名 ACME 或 IP 短效证书、或手动 PEM
- 节点：可自签、上传，或 **一键将证书应用到多个节点**（PEM 内容、白名单内的证书文件路径，或复用面板 SSL）

批量证书 API：`POST /api/v1/nodes/batch/certificate`。

## 流量倍率

字段 `traffic_multiplier`（默认 1）：该节点原始流量 × 倍率计入用户配额。在节点表单中配置。

## 同端口 TCP/UDP

允许同一端口同时配置 TCP 与 UDP 监听；配置生成阶段同样允许共存。

## 协议与传输的组合限制

面板的入站字段与 Mihomo 的 listener 结构一一对应。部分组合在客户端语法中存在，服务端并不提供：

- XHTTP 只在 VLESS 入站中实现。VMess 与 Trojan 的入站结构没有 xhttp 字段，表单不显示该选项，直接提交会在校验阶段返回说明。
- REALITY 只适用于 VMess、VLESS 与 Trojan。AnyTLS 入站只有 TLS 与 ShadowTLS、res-tls、JLS 等包装层字段，没有 reality-config。
- Loon 的 ShadowTLS 只对 Shadowsocks 生成节点行，通过 SIP003 插件串表达；VMess、VLESS 与其他协议即使带 ShadowTLS 也按注释跳过（客户端未实现这些字段）。
- Surge 与 Quantumult X 没有 ShadowTLS 参数；sing-box 的 Shadowsocks 出站只接受 obfs-local 与 v2ray-plugin。带 ShadowTLS 的节点不会写入这些客户端的订阅，导出结果会给出原因。

以上限制来自内核与客户端本身。面板在表单中标注，并在保存阶段拒绝无法生效的字段，避免生成一份可以导入却无法连接的配置。
