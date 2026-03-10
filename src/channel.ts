/**
 * OpenClaw Channel registration
 */

import type { GatewayPlugin, ChannelPlugin } from './openclaw-sdk.js';

export function registerChannel(api: GatewayPlugin): void {
  const channel: ChannelPlugin = {
    id: 'feishu-webhook',
    meta: {
      id: 'feishu-webhook',
      label: '飞书 Webhook',
      selectionLabel: '飞书 Webhook (Webhook)',
      docsPath: '/channels/feishu-webhook',
      blurb: '通过 HTTP Webhook 接收飞书事件回调',
      aliases: ['feishu-wh', 'feishu-webhook'],
    },
    capabilities: {
      chatTypes: ['direct', 'group'],
      media: ['image', 'file', 'audio'],
      threading: true,
      streaming: false,
      typing: false,
      commands: [],
    },
    config: {
      listAccountIds: (cfg) => {
        const channelCfg = cfg.channels?.['feishu-webhook'];
        if (!channelCfg?.accounts) return [];
        return Object.keys(channelCfg.accounts);
      },
      resolveAccount: (cfg, accountId) => {
        const channelCfg = cfg.channels?.['feishu-webhook'];
        const id = accountId ?? 'default';
        
        const account = channelCfg?.accounts?.[id];
        if (!account) return undefined;
        
        return {
          accountId: id,
          enabled: channelCfg.enabled ?? true,
          ...account,
        };
      },
    },
    outbound: {
      deliveryMode: 'direct',
      sendText: async ({ channel, senderId, text, threadId }) => {
        const { sendMessage } = await import('./send.js');
        
        const result = await sendMessage(
          channel.runtime as GatewayPlugin,
          {
            receiveId: senderId,
            receiveIdType: 'open_id',
            messageType: 'text',
            content: JSON.stringify({ text }),
            rootId: threadId,
          }
        );
        
        return {
          ok: result.ok,
          messageId: result.messageId,
          error: result.error,
        };
      },
      sendRichText: async ({ channel, senderId, content, threadId }) => {
        const { sendMessage } = await import('./send.js');
        
        const result = await sendMessage(
          channel.runtime as GatewayPlugin,
          {
            receiveId: senderId,
            receiveIdType: 'open_id',
            messageType: 'post',
            content,
            rootId: threadId,
          }
        );
        
        return {
          ok: result.ok,
          messageId: result.messageId,
          error: result.error,
        };
      },
    },
  };

  api.registerChannel({ plugin: channel });
  api.logger.info('feishu-webhook: channel registered');
}
