# 部署指南

## 1. 环境要求

| 要求 | 版本 | 说明 |
|------|------|------|
| Node.js | ≥ 22.0.0 | LTS 版本 |
| OpenClaw | ≥ 2026.1.0 | Gateway |
| 操作系统 | Windows/macOS/Linux | 跨平台 |

---

## 2. 安装步骤

### 2.1 从源码安装

```bash
# 1. 克隆或下载源码
git clone https://github.com/your-org/openclaw-feishu-webhook.git
cd openclaw-feishu-webhook

# 2. 安装依赖
npm install

# 3. 编译 TypeScript (可选，插件可直接加载 .ts)
npm run build

# 4. 链接到 OpenClaw 扩展目录
openclaw plugins install -l ./

# 5. 重启 Gateway
openclaw gateway restart
```

### 2.2 配置飞书开放平台

#### 步骤 1: 创建应用

1. 访问 [飞书开放平台](https://open.feishu.cn/)
2. 进入「应用开发」
3. 点击「创建应用」
4. 选择「企业自建应用」
5. 填写应用名称和描述

#### 步骤 2: 获取凭证

在应用详情页获取:

| 凭证 | 位置 | 用途 |
|------|------|------|
| App ID | 应用凭证 | 公开标识 |
| App Secret | 应用凭证 | 调用 API 密钥 |

#### 步骤 3: 配置权限

在「权限管理」中添加:

| 权限名称 | 权限码 | 用途 |
|---------|-------|------|
| 发送消息 | im:message:send_as_bot | 发送消息 |
| 接收消息 | im:message:receive_as_bot | 接收消息 |
| 获取用户信息 | contact:user.base:readonly | 获取用户信息 |

#### 步骤 4: 配置事件订阅

1. 进入「事件订阅」
2. 点击「创建订阅」
3. 添加事件:
   - `im.message` - 消息事件
4. **重要**: 在「回调 URL」填入你的 Webhook 地址:
   ```
   https://your-domain.com/webhook/feishu
   ```
5. 获取 **Verification Token** 并保存

#### 步骤 5: (可选) 启用加密

如需加密模式:
1. 在「凭证与基础信息」中获取 Encrypt Key
2. 启用「加密模式」

---

## 3. 配置 OpenClaw

### 3.1 添加 Channel 配置

编辑 `openclaw.json`:

```json
{
  "channels": {
    "feishu-webhook": {
      "enabled": true,
      "accounts": {
        "default": {
          "appId": "cli_xxxxxxxxxxxxx",
          "webhookPath": "/webhook/feishu"
        }
      }
    }
  }
}
```

### 3.2 添加凭证

```bash
# 使用 OpenClaw CLI 添加凭证
openclaw credentials set feishu-webhook.default.appSecret "your_app_secret"
openclaw credentials set feishu-webhook.default.verificationToken "your_verification_token"

# 如果使用加密模式
openclaw credentials set feishu-webhook.default.encryptKey "your_encrypt_key"
```

或者直接编辑 `openclaw.json` (不推荐，密钥会明文存储):

```json
{
  "credentials": {
    "feishu-webhook": {
      "default": {
        "appSecret": "your_app_secret",
        "verificationToken": "your_verification_token",
        "encryptKey": "your_encrypt_key"
      }
    }
  }
}
```

### 3.3 添加到 plugins.allow

```json
{
  "plugins": {
    "allow": ["feishu-webhook", "feishu"]
  }
}
```

### 3.4 重启 Gateway

```bash
openclaw gateway restart
```

---

## 4. 验证部署

### 4.1 检查插件状态

```bash
openclaw plugins list
# 应该能看到 feishu-webhook

openclaw channels status feishu-webhook
# 检查通道状态
```

### 4.2 验证 Webhook

飞书会在配置时自动发送 GET 请求验证。你也可以手动测试:

```bash
# 模拟飞书验证请求
curl "http://localhost:18789/webhook/feishu?challenge=test123"
# 应返回: test123
```

### 4.3 测试消息收发

1. 在飞书中搜索你的机器人
2. 发送一条消息
3. 检查 OpenClaw 日志是否收到消息
4. Agent 应该会回复

---

## 5. 公网暴露

### 5.1 需要公网地址

Webhook 需要飞书服务器能访问到你的服务器。

### 5.2 方案对比

| 方案 | 优点 | 缺点 | 适用场景 |
|------|------|------|---------|
| **公网服务器** | 稳定 | 需要服务器 | 正式环境 |
| **内网穿透 (ngrok)** | 简单快速 | 临时地址 | 开发测试 |
| **Cloudflare Tunnel** | 免费稳定 | 需要域名 | 个人项目 |
| **VPN** | 安全 | 需配置 | 企业内网 |

### 5.3 使用 ngrok 开发测试

```bash
# 安装 ngrok
npm install -g ngrok

# 启动隧道
ngrok http 18789

# 会得到一个公网地址，如 https://abc123.ngrok.io
# 将 https://abc123.ngrok.io/webhook/feishu 配置到飞书
```

### 5.4 使用 Cloudflare Tunnel

```bash
# 安装 cloudflared
# 然后创建隧道
cloudflared tunnel create feishu-webhook

# 配置域名并指向本地
cloudflared tunnel route dns feishu-webhook feishu.yourdomain.com

# 运行
cloudflared tunnel run feishu-webhook
```

---

## 6. 故障排查

### 6.1 常见问题

#### Q: 收到 401/403 错误

**原因**: 签名验证失败

**排查**:
1. 检查 `verificationToken` 是否正确配置
2. 检查 `appSecret` 是否正确
3. 查看日志中的具体错误信息

#### Q: 消息收到但 Agent 不回复

**排查**:
1. 检查 Channel 是否正确注册
2. 检查账户是否 enabled
3. 查看 Agent 日志

#### Q: 发送消息失败

**排查**:
1. 检查 `appSecret` 是否有发送消息权限
2. 检查飞书应用是否已发布
3. 查看错误日志中的 API 错误码

### 6.2 日志查看

```bash
# 查看 Gateway 日志
openclaw gateway logs

# 或实时查看
openclaw gateway logs -f

# 查看特定插件日志
openclaw gateway logs | grep feishu
```

---

## 7. 更新升级

```bash
# 停止 Gateway
openclaw gateway stop

# 更新代码
git pull

# 重新安装依赖
npm install

# 重启 Gateway
openclaw gateway start
```

---

## 8. 卸载

```bash
# 禁用插件
openclaw plugins disable feishu-webhook

# 从扩展目录删除
rm -rf ~/.openclaw/extensions/feishu-webhook

# 重启 Gateway
openclaw gateway restart
```

---

**文档版本**: v1.0  
**最后更新**: 2026-03-09
