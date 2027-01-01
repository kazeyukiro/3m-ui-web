---
title: 安全
description: 3m-ui · 安全
---

# 安全

- 首次登录时修改管理员密码。
- 配置中使用独立的 JWT 密钥和凭证密钥。
- 尽量缩小面板端口的暴露范围，生产环境建议启用 HTTPS。
- 面板默认启用 **随机路径（web_path）** 隐藏入口，访问裸域名会返回 404，详见 [面板配置](./panel-config)。
- 保留 SSH 以及 `reset-admin`、`reset-config` 作为救援手段。

## 会话与登录

- 浏览器会话使用 `3m_ui_session` Cookie，带 `HttpOnly`、`SameSite=Lax`（HTTPS 下加 `Secure`），令牌不再写入 `sessionStorage` 或 `localStorage`。
- 浏览器使用 Cookie 鉴权的写请求必须携带 `X-3m-UI-Client: web` 请求头，用于防御 CSRF；API 客户端仍可使用 `Authorization: Bearer <token>`。
- 通过反向代理终止 HTTPS 时，应传递 `X-Forwarded-Proto: https`，面板才会为 Cookie 加上 `Secure`。
- 登录失败在 15 分钟内最多 8 次，改密在 15 分钟内最多 3 次，超出后按来源 IP 暂时拒绝。
- 修改密码、启用或停用 TOTP、执行 `3m-ui reset-admin` 都会递增 `session_version`，使其他设备上的旧会话立即失效；修改密码和 TOTP 切换会为当前浏览器轮换新 Cookie。
- `POST /api/v1/auth/logout` 只清除 Cookie。JWT 为无状态令牌，如需强制所有会话失效，可修改密码、执行 `reset-admin` 或更换 `jwt.secret`。

## TOTP 恢复码

启用 TOTP 后可以在「系统设置 → 安全」生成一组一次性恢复码，用于手机不可用或验证器丢失时登录。

- 每组生成 10 个恢复码，仅在生成时完整显示一次，数据库中只保存哈希，不在界面或接口回显明文。
- 恢复码单次有效，使用后立刻作废；同一组中的其他恢复码不受影响。
- 登录时可在两步验证输入框直接填写恢复码，也可以作为 `recovery_code` 字段提交；填写恢复码同样受登录失败次数限制。
- 重新生成恢复码会作废旧组，停用 TOTP 会清空全部恢复码。
- 查看剩余数量、重新生成和撤销都需要管理员密码；重新生成还需要当前有效的 TOTP 验证码。
- 撤销后所有未使用的恢复码立即失效，已启用 TOTP 的账号仍可通过验证器正常登录。

恢复码按当前用户单独保存，不会随备份导出明文。

## 密钥与凭据

- 首次初始化会生成独立的 JWT 密钥与凭据密钥（各 32 字节十六进制）。
- 多机节点保存的远端 API Token 使用凭据密钥加密后写入数据库（`enc:v1:` 前缀）；启动时会自动把旧版明文记录原地加密。更换凭据密钥后，已保存的远端 Token 无法解密，需要重新登录远端面板。
- 备份快照包含配置、密钥、数据库与证书，应作为机密文件保管。

## GitHub OAuth

可以选择用 GitHub 账号登录面板，配置入口位于「系统设置 → 安全与备份 → GitHub OAuth」。

1. 创建一个 GitHub OAuth App，回调地址填写 `https://<public_url>/api/v1/auth/oauth/github/callback`。
2. 在面板中填写 Client ID、Client Secret 以及允许绑定的 GitHub 用户名。
3. 启用后，登录页会显示「使用 GitHub 登录」。

密码登录仍然可用。完整步骤见 [GitHub OAuth](./github-oauth)。
