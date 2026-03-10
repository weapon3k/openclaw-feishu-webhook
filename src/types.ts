/**
 * Type definitions for Feishu Webhook Channel Plugin
 */

/**
 * Feishu webhook account configuration
 */
export interface FeishuWebhookConfig {
  /** Feishu App ID */
  appId: string;
  /** Webhook URL path */
  webhookPath: string;
}

/**
 * Extended account with credentials
 */
export interface FeishuAccount extends FeishuWebhookConfig {
  accountId: string;
  enabled: boolean;
}

/**
 * Feishu webhook event header
 */
export interface FeishuEventHeader {
  event_id: string;
  event_type: string;
  create_time: string;
  token: string;
  app_id: string;
  tenant_key: string;
}

/**
 * Feishu message sender
 */
export interface FeishuSender {
  sender_id: {
    open_id?: string;
    user_id?: string;
    union_id?: string;
  };
  sender_type: string;
  tenant_key?: string;
}

/**
 * Feishu mention
 */
export interface FeishuMention {
  key: string;
  id: {
    open_id?: string;
    user_id?: string;
    union_id?: string;
  };
  name: string;
}

/**
 * Feishu message event
 */
export interface FeishuMessageEvent {
  message_id: string;
  root_id?: string;
  parent_id?: string;
  create_time: string;
  chat_id: string;
  chat_type: 'p2p' | 'group';
  message_type: string;
  content: string;
  mentions?: FeishuMention[];
  sender: FeishuSender;
}

/**
 * Complete Feishu webhook event
 */
export interface FeishuWebhookEvent {
  schema: string;
  header: FeishuEventHeader;
  event: {
    message?: FeishuMessageEvent;
    [key: string]: unknown;
  };
}

/**
 * OpenClaw message format
 */
export interface OpenClawMessage {
  channel: string;
  accountId: string;
  messageId: string;
  senderId: string;
  chatId: string;
  chatType: 'direct' | 'group';
  content: string;
  mentions?: string[];
  timestamp: string;
}

/**
 * Send message request
 */
export interface SendMessageRequest {
  receiveId: string;
  receiveIdType: 'open_id' | 'user_id' | 'chat_id';
  messageType: 'text' | 'post' | 'image' | 'file' | 'audio';
  content: string;
  rootId?: string;
}

/**
 * Send message response
 */
export interface SendMessageResponse {
  ok: boolean;
  messageId?: string;
  error?: string;
}

/**
 * API error response
 */
export interface FeishuApiError {
  code: number;
  msg: string;
  data?: unknown;
}
