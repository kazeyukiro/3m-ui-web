import { defineConfig } from 'vitepress'

const zhNav = [
  { text: '文档', link: '/docs/' },
  { text: '安装', link: '/guide/install' },
  { text: '友链', link: '/links' },
  { text: 'GitHub', link: 'https://github.com/kazeyukiro/3m-ui' },
]

const enNav = [
  { text: 'Docs', link: '/en/docs/' },
  { text: 'Install', link: '/en/guide/install' },
  { text: 'Links', link: '/en/links' },
  { text: 'GitHub', link: 'https://github.com/kazeyukiro/3m-ui' },
]

const zhSidebar = [
  {
    text: '入门',
    items: [
      { text: '快速开始', link: '/guide/quick-start' },
      { text: '安装', link: '/guide/install' },
      { text: '预发布通道', link: '/guide/dev-channel' },
      { text: 'AI 提示词安装', link: '/guide/ai-install-prompt' },
    ],
  },
  {
    text: '面板',
    items: [
      { text: '面板配置', link: '/guide/panel-config' },
      { text: '自定义 CSS', link: '/guide/custom-css' },
      { text: 'NAT 与端口', link: '/guide/nat-port' },
      { text: '入站管理（Listeners）', link: '/guide/listeners' },
      { text: 'Tsubasa 入站与出站', link: '/guide/tsubasa' },
      { text: '节点运行状态', link: '/guide/listener-runtime' },
      { text: '用户与流量', link: '/guide/users-traffic' },
      { text: '用户限制', link: '/guide/users-limits' },
      { text: '按节点流量', link: '/guide/node-traffic' },
      { text: '流量历史与实时速率', link: '/guide/traffic-history' },
      { text: '订阅', link: '/guide/subscription' },
      { text: '订阅格式', link: '/guide/subscription-formats' },
      { text: '路由规则', link: '/guide/routing' },
      { text: '网站分流与屏蔽', link: '/guide/site-blocking' },
      { text: '出站管理', link: '/guide/outbounds' },
      { text: 'DNS 设置', link: '/guide/dns' },
      { text: '核心管理', link: '/guide/core' },
      { text: '分享 / 订阅', link: '/guide/share' },
    ],
  },
  {
    text: '运维',
    items: [
      { text: '多机节点', link: '/guide/cluster' },
      { text: 'Telegram', link: '/guide/telegram-bot' },
      { text: 'SSL 证书', link: '/guide/ssl-cert' },
      { text: '批量节点证书', link: '/guide/batch-certificate' },
      { text: '核心更新', link: '/guide/core-updates' },
      { text: 'WARP', link: '/guide/warp' },
      { text: '隧道健康自愈', link: '/guide/tunnel-health' },
      { text: '系统设置', link: '/guide/system-settings' },
      { text: '备份与恢复', link: '/guide/backup-restore' },
      { text: '从其他面板迁移', link: '/guide/migration' },
      { text: '安全', link: '/guide/security' },
      { text: 'GitHub OAuth', link: '/guide/github-oauth' },
      { text: '校验发布签名', link: '/guide/verify-release-signature' },
      { text: 'SSH 管理菜单', link: '/guide/ssh-menu' },
      { text: '故障排查', link: '/guide/troubleshoot' },
    ],
  },
  {
    text: 'API',
    items: [{ text: 'API 与鉴权', link: '/guide/api-auth' }],
  },
]

const enSidebar = [
  {
    text: 'Getting started',
    items: [
      { text: 'Quick start', link: '/en/guide/quick-start' },
      { text: 'Install', link: '/en/guide/install' },
      { text: 'Pre-release channel', link: '/en/guide/dev-channel' },
      { text: 'AI install prompt', link: '/en/guide/ai-install-prompt' },
    ],
  },
  {
    text: 'Panel',
    items: [
      { text: 'Panel config', link: '/en/guide/panel-config' },
      { text: 'Custom CSS', link: '/en/guide/custom-css' },
      { text: 'NAT & ports', link: '/en/guide/nat-port' },
      { text: 'Inbounds', link: '/en/guide/listeners' },
      { text: 'Tsubasa inbound & outbound', link: '/en/guide/tsubasa' },
      { text: 'Listener runtime', link: '/en/guide/listener-runtime' },
      { text: 'Users & traffic', link: '/en/guide/users-traffic' },
      { text: 'User limits', link: '/en/guide/users-limits' },
      { text: 'Per-node traffic', link: '/en/guide/node-traffic' },
      { text: 'Traffic history and live rates', link: '/en/guide/traffic-history' },
      { text: 'Subscriptions', link: '/en/guide/subscription' },
      { text: 'Subscription formats', link: '/en/guide/subscription-formats' },
      { text: 'Routing', link: '/en/guide/routing' },
      { text: 'Site blocking', link: '/en/guide/site-blocking' },
      { text: 'Outbounds', link: '/en/guide/outbounds' },
      { text: 'DNS settings', link: '/en/guide/dns' },
      { text: 'Core', link: '/en/guide/core' },
      { text: 'Share / Subscription', link: '/en/guide/share' },
    ],
  },
  {
    text: 'Operations',
    items: [
      { text: 'Cluster', link: '/en/guide/cluster' },
      { text: 'Telegram', link: '/en/guide/telegram-bot' },
      { text: 'SSL certificates', link: '/en/guide/ssl-cert' },
      { text: 'Batch node certificates', link: '/en/guide/batch-certificate' },
      { text: 'Core updates', link: '/en/guide/core-updates' },
      { text: 'WARP', link: '/en/guide/warp' },
      { text: 'Tunnel Health Watchdog', link: '/en/guide/tunnel-health' },
      { text: 'System settings', link: '/en/guide/system-settings' },
      { text: 'Backup & restore', link: '/en/guide/backup-restore' },
      { text: 'Migrate from another panel', link: '/en/guide/migration' },
      { text: 'Security', link: '/en/guide/security' },
      { text: 'GitHub OAuth', link: '/en/guide/github-oauth' },
      { text: 'Verify release signature', link: '/en/guide/verify-release-signature' },
      { text: 'SSH management menu', link: '/en/guide/ssh-menu' },
      { text: 'Troubleshooting', link: '/en/guide/troubleshoot' },
    ],
  },
  {
    text: 'API',
    items: [{ text: 'API & auth', link: '/en/guide/api-auth' }],
  },
]

export default defineConfig({
  lang: 'zh-CN',
  title: '3m-ui',
  description: 'Mihomo 服务端 Web 管理面板',
  cleanUrls: true,
  lastUpdated: true,
  ignoreDeadLinks: true,
  head: [
    ['link', { rel: 'icon', href: '/logo.png', type: 'image/png' }],
    ['meta', { name: 'theme-color', content: '#0ea5e9' }],
  ],
  locales: {
    root: {
      label: '简体中文',
      lang: 'zh-CN',
      title: '3m-ui',
      description: 'Mihomo 服务端 Web 管理面板 — 节点、用户、订阅与运维',
      themeConfig: {
        nav: zhNav,
        sidebar: { '/guide/': zhSidebar },
        outline: { label: '本页目录', level: [2, 3] },
        docFooter: { prev: '上一页', next: '下一页' },
        darkModeSwitchLabel: '外观',
        lightModeSwitchTitle: '切换到浅色',
        darkModeSwitchTitle: '切换到深色',
        sidebarMenuLabel: '菜单',
        returnToTopLabel: '回到顶部',
        lastUpdated: { text: '最后更新' },
        editLink: {
          pattern: 'https://github.com/kazeyukiro/3m-ui-web/edit/main/:path',
          text: '在 GitHub 上编辑此页',
        },
        footer: {
          message: '3m-ui · Mihomo 服务端管理面板',
          copyright: 'GPL-3.0 · <a href="https://github.com/kazeyukiro/3m-ui">kazeyukiro/3m-ui</a>',
        },
      },
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      title: '3m-ui',
      description: 'Web panel for Mihomo — nodes, users, subscriptions and ops',
      themeConfig: {
        nav: enNav,
        sidebar: { '/en/guide/': enSidebar },
        outline: { label: 'On this page', level: [2, 3] },
        docFooter: { prev: 'Previous', next: 'Next' },
        darkModeSwitchLabel: 'Appearance',
        lightModeSwitchTitle: 'Switch to light',
        darkModeSwitchTitle: 'Switch to dark',
        sidebarMenuLabel: 'Menu',
        returnToTopLabel: 'Back to top',
        lastUpdated: { text: 'Last updated' },
        editLink: {
          pattern: 'https://github.com/kazeyukiro/3m-ui-web/edit/main/:path',
          text: 'Edit this page on GitHub',
        },
        footer: {
          message: '3m-ui · Mihomo server management panel',
          copyright: 'GPL-3.0 · <a href="https://github.com/kazeyukiro/3m-ui">kazeyukiro/3m-ui</a>',
        },
      },
    },
  },
  themeConfig: {
    logo: '/logo.png',
    siteTitle: '3m-ui',
    socialLinks: [{ icon: 'github', link: 'https://github.com/kazeyukiro/3m-ui' }],
    search: {
      provider: 'local',
      options: {
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索', buttonAriaLabel: '搜索文档' },
              modal: {
                noResultsText: '没有结果',
                resetButtonTitle: '清除',
                footer: { selectText: '选择', navigateText: '切换', closeText: '关闭' },
              },
            },
          },
          en: {
            translations: {
              button: { buttonText: 'Search', buttonAriaLabel: 'Search docs' },
              modal: {
                noResultsText: 'No results',
                resetButtonTitle: 'Clear',
                footer: { selectText: 'to select', navigateText: 'to navigate', closeText: 'to close' },
              },
            },
          },
        },
      },
    },
  },
})
