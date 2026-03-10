/**
 * Feishu Webhook Channel Plugin for OpenClaw
 * Main entry point
 */

import type { GatewayPlugin } from './openclaw-sdk.js';
import { registerHttpRoute } from './webhook.js';
import { registerChannel } from './channel.js';

export default function feishuWebhookPlugin(api: GatewayPlugin): void {
  registerHttpRoute(api);
  registerChannel(api);
  api.logger.info('feishu-webhook: plugin initialized');
}

export const pluginInfo = {
  id: 'feishu-webhook',
  name: '飞书 Webhook 频道',
  description: '通过 HTTP Webhook 接收飞书事件回调',
  version: '1.0.0',
};
