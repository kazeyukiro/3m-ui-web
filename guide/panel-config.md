---
title: 面板配置
description: 3m-ui · 面板配置
---

# 面板配置

主配置文件为 `/etc/3m-ui/config.yaml`，数据目录默认为 `/var/lib/3m-ui`。

修改监听端口，可以使用 `3m-ui` 菜单中的「修改面板端口」，也可以编辑配置后重启服务：

```bash
systemctl restart 3m-ui
```

启用面板 SSL 后，`server.port` 只是 HTTP 回退端口，实际监听端口由面板 SSL 设置控制：菜单会拒绝直接修改端口，`3m-ui config port` 也不会改变实际监听。此时请在面板「系统设置 → SSL」中调整，或先在面板关闭 SSL 再修改 HTTP 端口。

公网 URL（`public_url`）用于拼接订阅链接、OAuth 回调地址、Telegram 订阅链接与订阅信息页链接，在「系统设置 → 面板 / 外观」中填写，例如 `https://panel.example.com`。保存时会规范化为 `scheme://host[:port][/path]`：

- 只填域名或 `域名:端口` 时，缺少的协议按当前请求补全（`X-Forwarded-Proto` 优先）。
- 只填域名且请求主机与该域名相同时，沿用当前访问的端口。例如从 `https://example.com:25555` 保存 `example.com`，生成的链接为 `https://example.com:25555/...`。
- 显式写了端口，或公网主机与当前访问主机不同，按填写值使用，不补端口。
- 含空白、端口越界或协议不是 `http`/`https` 的输入会被拒绝。

非 80/443 端口建议直接写全。通过 SSH 菜单设置时要求以 `http://` 或 `https://` 开头并包含主机名，可带端口与路径，不接受空白、引号、反斜杠、`?`、`#` 或 userinfo。环境变量 `PUBLIC_URL`（或 `THREE_M_UI_PUBLIC_URL`）优先于配置项。

## 面板随机路径（web_path）隐藏入口

为降低面板被公网扫描探测的概率，首次安装时面板会**自动生成随机的 URL 路径前缀**（例如 `/0ae9800469b5635b911a5b94ac616e22`），写入 `/etc/3m-ui/config.yaml` 的 `server.web_path`。

- 面板 UI 与 API 只在该随机路径下可访问，例如 `https://panel.example.com/<随机>/`。
- 访问裸域名（`https://panel.example.com/`）一律返回 **404**，不会暴露面板入口。
- 客户端订阅 `/api/v1/client/...`、健康检查 `/api/v1/health` 与 `/healthz` 等公开端点仍可在裸域名下访问，这些端点按设计就是公开的。

**查看路径**：管理命令会给出包含 IP、端口和随机路径的完整访问地址：

```bash
# 面板地址可在首次安装输出或 3m-ui 菜单的「访问信息」中查看
3m-ui status        # 服务状态与版本
3m-ui config show   # 查看完整配置（含 server.web_path）
```

安装结束时会打印同一行 `Panel URL`，直接访问该地址即可打开面板。

**修改路径**：编辑配置后重启服务。

```bash
# 改为自定义路径（例如 /secret），或设为 "" 从域名根路径提供服务
# server:
#   web_path: "/secret"
systemctl restart 3m-ui
```

环境变量 `THREE_M_UI_WEB_PATH`（短名 `WEB_PATH`）可以覆盖配置文件中的值，设为空字符串即改为从根路径提供服务。

> 使用 nginx 反向代理时，将请求转发到面板的监听地址（如 `http://127.0.0.1:8080`）即可。面板会自行处理随机路径前缀，无需在 nginx 配置中写死该路径。

## 配置引擎中的 TFO / MPTCP

「配置引擎」页面提供以下两组开关：

| 位置 | Mihomo 字段 | 作用 |
|------|-------------|------|
| **通用内核设置** | `inbound-tfo` / `inbound-mptcp` | 全局设置，只作用于**服务端** Mihomo 的监听，不会写入客户端订阅。 |
| **代理配置** | `tfo` / `mptcp` | 客户端出站字段（见 [Mihomo 文档](https://wiki.metacubex.one/config/proxies/#tfo)），取布尔值，不要与 `inbound-*` 混淆。 |

通用内核设置中的运行模式（`mode`）不在此处编辑，且只对 **TCP** 生效。对应接口为 `GET/POST /api/v1/config/visual`。

## 同端口 TCP 与 UDP

节点（Listener）允许在**同一端口**上同时监听 TCP 与 UDP，生成配置时也允许两者共存，以匹配协议的实际需求。
