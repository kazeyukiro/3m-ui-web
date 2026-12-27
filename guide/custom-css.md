---
title: 自定义 CSS
description: 3m-ui · 自定义 CSS
---

# 自定义 CSS

「设置 → 面板 / UI」中的 **Custom CSS** 用于调整面板界面的呈现。样式以纯 CSS 文本保存在浏览器的 `localStorage`，不进入服务端数据库，不参与 Mihomo 配置生成与订阅导出。

## 样式编辑

文本框接受 CSS 文本，上限 256 KiB，由 UTF-8 字节数与字符数共同限定。超出上限时显示错误提示，预览与保存同时禁用，已生效的样式保持不变。

**Live preview** 将当前草稿临时注入为页面样式表，按 `Esc` 退出；预览不改动已保存内容，离开设置页面时自动退出。**Save and enable** 将草稿写入 `localStorage` 并使其生效。

其余操作如下：

- **Insert example**：在文本框末尾追加示例样式。
- **Import CSS**：导入不超过 256 KiB 的 `.css` 文件；内容仅填入文本框，需人工确认后保存。
- **Export CSS**：将当前文本框内容下载为 `3m-ui-custom.css`。
- **Enable / Disable**：切换已保存样式的启用状态，不删除样式文本。
- **Cancel**：放弃未保存的修改并退出预览。
- **Reset**：清空已保存样式并删除对应的 `localStorage` 条目。

示例样式：

```css
.app-page-content .ant-card {
  border-radius: 20px;
  border-top: 3px solid #8b77d6;
}

[data-theme="dark"] .app-page-content .ant-card {
  border-top-color: #c9bfff;
}
```

## 存储与生效范围

存储键为 `3m-ui-custom-css:["<web_path>","<username>"]`，按面板路径与登录账号隔离。样式不在账号或浏览器之间同步，清理站点数据即被删除。

样式仅注入登录后的面板页面；登录页与修改密码页不加载自定义 CSS。退出登录或切换账号时，预览与未保存的编辑一并丢弃。

## 样式恢复

样式导致界面不可用时，在设置页 URL 末尾附加 `?no-css=1` 并重新打开，可暂停全部自定义 CSS；移除该参数并刷新页面，即恢复已保存样式。

自定义 CSS 在浏览器端直接作为页面样式表生效，服务端不校验其内容；仅应导入可信来源的样式。
