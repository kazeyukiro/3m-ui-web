---
title: 面板配置
description: 3m-ui · 面板配置
---

# 面板配置

主配置文件 `/etc/3m-ui/config.yaml`，数据目录默认 `/var/lib/3m-ui`。

修改监听端口：用 `3m-ui` 菜单的「修改面板端口」，或编辑配置后重启服务：

```bash
systemctl restart 3m-ui
```

启用面板 SSL 后，`server.port` 只是 HTTP 回退端口，实际监听由面板 SSL 设置控制：菜单拒绝改端口，`3m-ui config port` 也不改变实际监听。请在面板「系统设置 → SSL」调整，或先关闭 SSL 再改 HTTP 端口。

公网 URL（`public_url`）用于拼接订阅链接、OAuth 回调、Telegram 订阅链接与订阅信息页链接，在「系统设置 → 面板 / 外观」填写，如 `https://panel.example.com`，保存时规范化为 `scheme://host[:port][/path]`：

- 只填域名或 `域名:端口` 时，缺少的协议按当前请求补全（优先 `X-Forwarded-Proto`）。
- 只填域名且请求主机相同时，沿用当前访问端口。例如从 `https://example.com:25555` 保存 `example.com`，生成的链接为 `https://example.com:25555/...`。
- 显式写了端口，或公网主机与当前访问主机不同时，按填写值使用，不补端口。
- 含空白、端口越界或协议非 `http`/`https` 的输入会被拒绝。

非 80/443 端口建议写全。通过 SSH 菜单设置时须以 `http://` 或 `https://` 开头并含主机名，可带端口与路径，不接受空白、引号、反斜杠、`?`、`#` 或 userinfo。环境变量 `PUBLIC_URL`（或 `THREE_M_UI_PUBLIC_URL`）优先于配置项。

## 面板随机路径（web_path）隐藏入口

为降低被公网扫描探测的概率，首次安装自动生成随机 URL 路径前缀（例如 `/0ae9800469b5635b911a5b94ac616e22`），写入 `/etc/3m-ui/config.yaml` 的 `server.web_path`。

- 面板 UI 与 API 只在该随机路径下可访问，例如 `https://panel.example.com/<随机>/`。
- 访问裸域名（`https://panel.example.com/`）返回 404，不暴露面板入口。
- 客户端订阅 `/api/v1/client/...`、健康检查 `/api/v1/health`、`/healthz` 等公开端点仍可在裸域名下访问，按设计即公开。

查看路径：管理命令给出含 IP、端口与随机路径的完整访问地址：

```bash
# 面板地址可在首次安装输出或 3m-ui 菜单的「访问信息」中查看
3m-ui status        # 服务状态与版本
3m-ui config show   # 查看完整配置（含 server.web_path）
```

安装结束时打印同一行 `Panel URL`，访问即可打开面板。

修改路径：编辑配置后重启服务。

```bash
# 改为自定义路径（例如 /secret），或设为 "" 从域名根路径提供服务
# server:
#   web_path: "/secret"
systemctl restart 3m-ui
```

环境变量 `THREE_M_UI_WEB_PATH`（短名 `WEB_PATH`）覆盖配置值，设为空字符串即从根路径提供服务。

> 使用 nginx 反向代理时，将请求转发到面板监听地址（如 `http://127.0.0.1:8080`）。面板自行处理随机路径前缀，无需在 nginx 配置中写死。

## 配置引擎中的 TFO / MPTCP

「配置引擎」页有两组开关：

| 位置 | Mihomo 字段 | 作用 |
|------|-------------|------|
| **通用内核设置** | `inbound-tfo` / `inbound-mptcp` | 全局设置，只作用于服务端 Mihomo 监听，不写入客户端订阅。 |
| **代理配置** | `tfo` / `mptcp` | 客户端出站字段（见 [Mihomo 文档](https://wiki.metacubex.one/config/proxies/#tfo)），布尔值，勿与 `inbound-*` 混淆。 |

通用内核设置中的运行模式（`mode`）不在此编辑，只对 TCP 生效；接口 `GET/POST /api/v1/config/visual`。

## 同端口 TCP 与 UDP

节点（Listener）可在同一端口同时监听 TCP 与 UDP，生成配置时也允许两者共存，以匹配协议实际需求。
