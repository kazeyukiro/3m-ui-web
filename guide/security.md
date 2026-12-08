---
title: 安全
description: 3m-ui · 安全
---

# 安全

- 首次登录时修改管理员密码。
- 配置中使用独立的 JWT 密钥和凭证密钥。
- 尽量缩小面板端口的暴露范围，生产环境建议启用 HTTPS。
- 面板默认启用**随机路径（web_path）**隐藏入口，访问裸域名会返回 404，详见 [面板配置](./panel-config)。
- 保留 SSH 以及 `reset-admin`、`reset-config` 作为救援手段。


## GitHub OAuth

可以选择用 GitHub 账号登录面板，配置入口位于「系统设置 → 安全与备份 → GitHub OAuth」。

1. 创建一个 GitHub OAuth App，回调地址填写 `https://<public_url>/api/v1/auth/oauth/github/callback`。
2. 在面板中填写 Client ID、Client Secret 以及允许绑定的 GitHub 用户名。
3. 启用后，登录页会显示「使用 GitHub 登录」。

密码登录仍然可用。完整步骤见 [GitHub OAuth](./github-oauth)。
