# API 参考

## 1. Webhook API

### 1.1 验证回调地址

飞书服务器在配置 Webhook URL 时会发送 GET 请求验证地址有效性。

**端点**: `GET /webhook/feishu`

**请求示例**:
```
GET /webhook/feishu?challenge=xxx HTTP/1.1
Host: your-domain.com
```

**响应**:
```
HTTP/1.1 200 OK
Content-Type: text/plain

xxx (challenge 值)
```

**实现代码**:
```typescript
// webhook.ts
api.registerHttpRoute({
  path: config.webhookPath,
  auth: 'plugin',
  match: 'exact',
  handler: async (req, res) => {
    // GET 请求 - 验证回调地址
    if (req.method === 'GET') {
      const challenge = req.query.challenge;
      res.setHeader('Content-Type', 'text/plain');
      res.end(challenge);
      return true;
    }
    
    // POST 请求 - 事件回调
    // ... 后续处理
    return true;
  }
});
```

---

### 1.2 接收事件回调

飞书服务器推送事件到 Webhook。

**端点**: `POST /webhook/feishu`

**请求头**:
| 头 | 描述 |
|---|------|
| Content-Type | application/json |
| X-Feishu-Signature | SHA256 签名 (encrypt 模式) |
| X-Feishu-Timestamp | 时间戳 |

**请求体** (im.message 事件):
```json
{
  "schema": "2.0",
  "header": {
    "event_id": "evt_xxx",
    "event_type": "im.message",
    "create_time": "1709999999999",
    "token": "xxx",
    "app_id": "cli_xxx",
    "tenant_key": "xxx"
  },
  "event": {
    "message": {
      "message_id": "om_xxx",
      "root_id": "om_xxx",
      "parent_id": "om_xxx",
      "create_time": "1709999999999",
      "chat_id": "oc_xxx",
      "chat_type": "p2p",
      "message_type": "text",
      "content": "{\"text\":\"@_user_1 Hello\"}",
      "mentions": [
        {
          "key": "@_user_1",
          "id": {"open_id": "ou_xxx"},
          "name": "Bot"
        }
      ],
      "sender": {
        "sender_id": {"user_id": "ou_xxx"},
        "sender_type": "user"
      }
    }
  }
}
```

**响应**:
```
HTTP/1.1 200 OK
```

---

## 2. 飞书 Open API

### 2.1 发送消息

**端点**: `POST https://open.feishu.cn/open-apis/im/v1/messages`

**请求头**:
| 头 | 值 |
|---|---|
| Authorization | Bearer {app_access_token} |
| Content-Type | application/json; charset=utf-8 |

**请求体**:
```json
{
  "receive_id_type": "open_id",
  "receive_id": "ou_xxx",
  "msg_type": "text",
  "content": "{\"text\":\"Hello, World!\"}"
}
```

**响应**:
```json
{
  "code": 0,
  "msg": "success",
  "data": {
    "message_id": "om_xxx"
  }
}
```

### 2.2 回复消息

**端点**: `POST https://open.feishu.cn/open-apis/im/v1/messages/{message_id}/reply`

**请求体**:
```json
{
  "msg_type": "text",
  "content": "{\"text\":\"Reply message\"}"
}
```

### 2.3 获取用户信息

**端点**: `GET https://open.feishu.cn/open-apis/contact/v3/users/{user_id}`

**查询参数**:
| 参数 | 值 |
|---|---|
| user_id_type | open_id |

---

## 3. OpenClaw Channel 接口

### 3.1 注册 Channel

```typescript
// channel.ts
import type { GatewayPlugin, ChannelPlugin } from 'openclaw/plugin-sdk/core';

const feishuWebhookChannel: ChannelPlugin = {
  id: 'feishu-webhook',
  meta: {
    id: 'feishu-webhook',
    label: '飞书 Webhook',
    selectionLabel: '飞书 Webhook',
    docsPath: '/channels/feishu-webhook',
    blurb: '通过 Webhook 接收飞书事件回调',
    aliases: ['feishu-wh'],
  },
  capabilities: {
    chatTypes: ['direct', 'group'],
    media: ['image', 'file', 'audio'],
    threading: true,
    streaming: false,
  },
  config: {
    listAccountIds: (cfg) => 
      Object.keys(cfg.channels?.['feishu-webhook']?.accounts ?? {}),
    resolveAccount: (cfg, accountId) => 
      cfg.channels?.['feishu-webhook']?.accounts?.[accountId ?? 'default'],
  },
  outbound: {
    deliveryMode: 'direct',
    sendText: async ({ channel, senderId, text, threadId }) => {
      // 发送逻辑
      return { ok: true, messageId: 'om_xxx' };
    },
  },
};

export default function (api: GatewayPlugin) {
  api.registerChannel({ plugin: feishuWebhookChannel });
}
```

### 3.2 工具函数

#### verifySignature()

```typescript
import { verifySignature } from './verify';

/**
 * 验证飞书 Webhook 签名
 * @param timestamp 时间戳
 * @param signature 签名
 * @param secret 密钥
 * @returns 是否验证通过
 */
function verifySignature(
  timestamp: string, 
  signature: string, 
  secret: string
): boolean;
```

#### decryptMessage()

```typescript
import { decryptMessage } from './verify';

/**
 * 解密飞书加密消息
 * @param encrypt 加密字符串
 * @param key Encrypt Key
 * @returns 解密后的 JSON 字符串
 */
function decryptMessage(encrypt: string, key: string): string;
```

---

## 4. 配置项

### 4.1 完整配置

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
        "verificationToken": "encrypted:xxx",
        "encryptKey": "encrypted:xxx"
      }
    }
  }
}
```

### 4.2 配置字段说明

| 字段 | 类型 | 必填 | 描述 |
|------|------|------|------|
| `channels.{id}.enabled` | boolean | 否 | 是否启用 (默认 true) |
| `channels.{id}.accounts` | object | 是 | 账户配置 |
| `accounts.{accountId}.appId` | string | 是 | 飞书应用 ID |
| `accounts.{accountId}.webhookPath` | string | 否 | Webhook 路径 (默认 /webhook/feishu) |
| `credentials.{id}.{accountId}.appSecret` | string | 是 | 飞书应用密钥 |
| `credentials.{id}.{accountId}.verificationToken` | string | 否 | 事件验证 Token |
| `credentials.{id}.{accountId}.encryptKey` | string | 否 | 加密密钥 |

---

**文档版本**: v1.0  
**最后更新**: 2026-03-09
