# 技术架构文档

## 1. 系统架构

### 1.1 整体架构

```
┌─────────────────────────────────────────────────────────────────┐
│                        OpenClaw Gateway                         │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │              Feishu Webhook Channel Plugin              │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  │   │
│  │  │ Webhook  │  │  Verify  │  │  Events  │  │   Send   │  │   │
│  │  │  Router  │──▶│  Module  │──▶│  Parser  │──▶│  Module  │  │   │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────┘  │   │
│  └─────────────────────────────────────────────────────────┘   │
│                              │                                   │
│                              ▼                                   │
│  ┌─────────────────────────────────────────────────────────┐   │
│  │                    Channel Core                          │   │
│  │  - Account Resolution                                    │   │
│  │  - Message Routing                                       │   │
│  │  - Session Management                                    │   │
│  └─────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                               │
                               │ HTTP API
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                       飞书开放平台                               │
│  - 事件回调 (Webhook)                                            │
│  - 消息 API (POST /im/message)                                   │
│  - 用户/群组 API                                                │
└─────────────────────────────────────────────────────────────────┘
```

### 1.2 数据流

```
[飞书服务器] 
      │ HTTP POST /webhook/feishu
      ▼
[Webhook Router]
      │ 路由匹配
      ▼
[Verify Module]
      │ 签名验证 / 解密
      │ 
      ▼
[Events Parser]
      │ 解析 event_type
      │ 
      ▼
[Message Handler]
      │ 转换为 OpenClaw 消息格式
      │ 
      ▼
[Channel Core] ──▶ [Agent] ──▶ [Send Module] ──▶ [飞书 API]
```

---

## 2. 核心模块设计

### 2.1 模块职责

| 模块 | 职责 | 公共 API |
|------|------|---------|
| `webhook.ts` | HTTP 路由注册与请求处理 | `registerHttpRoute()` |
| `verify.ts` | 签名验证与消息解密 | `verifySignature()`, `decryptMessage()` |
| `events.ts` | 飞书事件解析 | `parseEvent()` |
| `send.ts` | 消息发送 | `sendText()`, `sendRichText()` |
| `channel.ts` | Channel 注册与配置 | `registerChannel()` |

### 2.2 核心类型定义

```typescript
// types.ts
export interface FeishuWebhookConfig {
  appId: string;
  appSecret: string;
  verificationToken?: string;
  encryptKey?: string;
  webhookPath: string;
}

export interface FeishuAccount extends FeishuWebhookConfig {
  accountId: string;
  enabled: boolean;
}

export interface FeishuMessageEvent {
  schema: string;
  header: {
    event_id: string;
    event_type: string;
    create_time: string;
    token: string;
    app_id: string;
    tenant_key: string;
  };
  event: {
    message: {
      message_id: string;
      root_id?: string;
      parent_id?: string;
      create_time: string;
      chat_id: string;
      chat_type: 'p2p' | 'group';
      message_type: string;
      content: string;
      mentions?: Array<{
        key: string;
        id: { open_id: string; user_id: string; union_id?: string };
        name: string;
      }>;
      sender: {
        sender_id: { open_id?: string; user_id?: string; union_id?: string };
        sender_type: string;
        tenant_key?: string;
      };
    };
  };
}
```

---

## 3. 接口设计

### 3.1 Webhook 端点

#### GET /webhook/feishu
飞书服务器验证回调地址有效性

**请求参数** (Query):
| 参数 | 类型 | 描述 |
|------|------|------|
| challenge | string | 飞书生成的验证字符串 |

**响应**:
```
Content-Type: text/plain
challenge=<challenge值>
```

#### POST /webhook/feishu
接收飞书事件回调

**请求头**:
| 头 | 描述 |
|---|------|
| Content-Type | application/json |
| X-Feishu-Signature | SHA256 签名 (encrypt mode) |
| X-Feishu-Timestamp | 时间戳 |

**请求体**:
```json
{
  "schema": "2.0",
  "header": {
    "event_id": "xxx",
    "event_type": "im.message",
    "create_time": "1709999999999",
    "token": "xxx",
    "app_id": "cli_xxx",
    "tenant_key": "xxx"
  },
  "event": { ... }
}
```

**响应**: 
- 成功: HTTP 200 (无需 Body)
- 验证失败: HTTP 401/403

### 3.2 飞书 API 调用

#### 发送消息
```
POST https://open.feishu.cn/open-apis/im/v1/messages
Headers:
  Authorization: Bearer <app_access_token>
  Content-Type: application/json; charset=utf-8

Body:
{
  "receive_id": "ou_xxx",
  "msg_type": "text",
  "content": "{\"text\":\"Hello\"}"
}
```

---

## 4. 安全设计

### 4.1 签名验证流程

```
┌──────────────────┐
│  收到 Webhook    │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐     ┌──────────────────┐
│  检查 encrypt    │────▶│  验证 Token      │
│  Key 是否配置    │     │  (Verification) │
└────────┬─────────┘     └────────┬─────────┘
         │                        │
         ▼                        ▼
┌──────────────────┐     ┌──────────────────┐
│  Decrypt Body    │     │  Compare Token   │
│  + Verify Sig    │     │  with Header     │
└────────┬─────────┘     └────────┬─────────┘
         │                        │
         └───────────┬────────────┘
                     │
                     ▼
            ┌──────────────────┐
            │   验证通过/失败   │
            └──────────────────┘
```

### 4.2 凭证存储

| 凭证 | 存储方式 |
|------|---------|
| appId | 明文 (配置) |
| appSecret | OpenClaw Credentials (加密) |
| verificationToken | OpenClaw Credentials (加密) |
| encryptKey | OpenClaw Credentials (加密) |
| app_access_token | 运行时缓存 (内存) |

---

## 5. 配置设计

### 5.1 Channel 配置 Schema

```typescript
// config-schema.ts
export const feishuWebhookChannelSchema = {
  type: 'object',
  properties: {
    enabled: { type: 'boolean', default: true },
    accounts: {
      type: 'object',
      additionalProperties: {
        type: 'object',
        properties: {
          appId: { type: 'string' },
          appSecret: { type: 'string' },
          verificationToken: { type: 'string' },
          encryptKey: { type: 'string' },
          webhookPath: { 
            type: 'string', 
            default: '/webhook/feishu' 
          },
        },
        required: ['appId', 'appSecret'],
      },
    },
  },
};
```

### 5.2 openclaw.json 示例

```json
{
  "channels": {
    "feishu-webhook": {
      "enabled": true,
      "accounts": {
        "default": {
          "appId": "cli_xxxxx",
          "webhookPath": "/webhook/feishu"
        }
      }
    }
  },
  "credentials": {
    "feishu-webhook": {
      "default": {
        "appSecret": "encrypted:xxx",
        "verificationToken": "encrypted:xxx"
      }
    }
  }
}
```

---

## 6. 错误处理

### 6.1 错误码

| 错误码 | 描述 | HTTP 状态 |
|--------|------|-----------|
| E_INVALID_SIGNATURE | 签名验证失败 | 401 |
| E_INVALID_TOKEN | Token 验证失败 | 403 |
| E_DECRYPT_FAILED | 解密失败 | 400 |
| E_UNKNOWN_EVENT | 未知事件类型 | 200 (静默) |
| E_API_ERROR | 飞书 API 调用失败 | 500 |

### 6.2 日志级别

| 级别 | 使用场景 |
|------|---------|
| debug | 收到事件、解密过程 |
| info | 消息收发、API 调用 |
| warn | 配置缺失、性能警告 |
| error | 验证失败、API 异常 |

---

## 7. 依赖

### 7.1 npm 依赖

```json
{
  "dependencies": {
    "openclaw": "catalog:",
    "crypto-js": "^4.2.0",
    "axios": "^1.7.0"
  },
  "devDependencies": {
    "@types/node": "^22.0.0",
    "typescript": "^5.0.0"
  }
}
```

### 7.2 OpenClaw SDK

使用 `openclaw/plugin-sdk/core` 进行插件开发:

```typescript
import type { 
  ClawdbotConfig, 
  RuntimeEnv,
  GatewayPlugin 
} from 'openclaw/plugin-sdk/core';
```

---

**文档版本**: v1.0  
**最后更新**: 2026-03-09
