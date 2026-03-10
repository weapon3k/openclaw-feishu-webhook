# Feishu Webhook Channel Plugin

简体中文 | [English](./README-en.md)

## 项目概览

| 项目 | 内容 |
|------|------|
| **项目名称** | openclaw-feishu-webhook |
| **类型** | OpenClaw Channel 插件 |
| **核心功能** | 通过 Webhook 接收飞书事件回调，实现消息收发 |
| **目标用户** | 需要将飞书作为聊天渠道的 OpenClaw 用户 |

## 功能特性

### ✅ 已完成
- [ ] HTTP Webhook 端点注册
- [ ] 飞书事件签名验证 (Verification Token / Encrypt Key)
- [ ] 接收消息事件 (im.message)
- [ ] 发送文本消息
- [ ] 群聊/私聊支持
- [ ] 机器人 @mention 处理

### 📋 计划中
- [ ] 消息撤回事件
- [ ] 群成员变更事件
- [ ] 卡片消息交互
- [ ] 媒体文件处理
- [ ] 引用回复

## 快速开始

### 1. 安装

```bash
# 方式一：从源码安装
cd openclaw-feishu-webhook
npm install

# 方式二：链接到 OpenClaw 扩展目录
openclaw plugins install -l ./openclaw-feishu-webhook
```

### 2. 配置

在 `openclaw.json` 中添加：

```json
{
  "channels": {
    "feishu-webhook": {
      "enabled": true,
      "accounts": {
        "default": {
          "appId": "cli_xxxxx",
          "appSecret": "your_app_secret",
          "verificationToken": "your_verification_token",
          "encryptKey": "your_encrypt_key",
          "webhookPath": "/webhook/feishu"
        }
      }
    }
  }
}
```

### 3. 配置飞书开放平台

1. 登录 [飞书开放平台](https://open.feishu.cn/)
2. 创建企业自建应用
3. 获取 **App ID** 和 **App Secret**
4. 配置 **事件订阅**:
   - 添加事件: `im.message`
   - 配置 Webhook 回调地址: `https://your-domain.com/webhook/feishu`
5. 获取 **Verification Token** (在"事件订阅"页面)
6. 如需加密，获取 **Encrypt Key** (在"凭证与基础信息"页面)

## 项目结构

```
openclaw-feishu-webhook/
├── src/
│   ├── index.ts          # 插件入口
│   ├── channel.ts        # Channel 注册
│   ├── webhook.ts        # Webhook 处理
│   ├── verify.ts         # 签名验证
│   ├── events.ts         # 事件解析
│   ├── send.ts           # 消息发送
│   └── types.ts          # 类型定义
├── openclaw.plugin.json # 插件清单
├── package.json
├── tsconfig.json
└── README.md
```

## 文档

- [产品需求文档](./docs/prd.md)
- [技术架构文档](./docs/architecture.md)
- [API 参考](./docs/api.md)
- [部署指南](./docs/deployment.md)
- [更新日志](./CHANGELOG.md)

## 相关链接

- [OpenClaw 文档](https://docs.openclaw.ai)
- [飞书开放平台文档](https://open.feishu.cn/document/)
- [OpenClaw 插件开发指南](https://docs.openclaw.ai/plugins)

## License

MIT
