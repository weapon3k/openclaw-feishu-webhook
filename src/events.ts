/**
 * Event parsing and handling
 */

import type { GatewayPlugin } from './openclaw-sdk.js';
import type { FeishuWebhookEvent, FeishuMessageEvent, OpenClawMessage } from './types.js';
import { sendMessage } from './send.js';

/**
 * Handle incoming Feishu webhook event
 */
export async function handleEvent(
  api: GatewayPlugin,
  event: FeishuWebhookEvent
): Promise<void> {
  const log = api.logger.child({ component: 'events' });
  const eventType = event.header?.event_type;

  log.debug({ eventType }, 'Handling event');

  switch (eventType) {
    case 'im.message':
      await handleMessageEvent(api, event);
      break;
    case 'im.message.recall':
      log.info('Message recall event (not implemented)');
      break;
    case 'im.chat.member.bot.added':
      log.info('Bot added to chat (not implemented)');
      break;
    case 'im.chat.member.bot.deleted':
      log.info('Bot removed from chat (not implemented)');
      break;
    default:
      log.debug({ eventType }, 'Unknown event type, ignoring');
  }
}

/**
 * Handle message event
 */
async function handleMessageEvent(
  api: GatewayPlugin,
  event: FeishuWebhookEvent
): Promise<void> {
  const log = api.logger.child({ component: 'events.message' });
  
  const messageEvent = event.event?.message;
  if (!messageEvent) {
    log.warn('Missing message in event');
    return;
  }

  if (messageEvent.sender?.sender_type === 'bot') {
    log.debug('Skipping bot message');
    return;
  }

  const content = parseMessageContent(messageEvent);
  if (!content.text) {
    log.debug({ messageType: messageEvent.message_type }, 'Non-text message, skipping');
    return;
  }

  const mentions = parseMentions(messageEvent);
  const isMentioned = mentions.length > 0;
  
  if (messageEvent.chat_type === 'group' && !isMentioned) {
    log.debug('Group message without mention, skipping');
    return;
  }

  const message: OpenClawMessage = {
    channel: 'feishu-webhook',
    accountId: 'default',
    messageId: messageEvent.message_id,
    senderId: messageEvent.sender?.sender_id?.open_id ?? 
              messageEvent.sender?.sender_id?.user_id ?? '',
    chatId: messageEvent.chat_id,
    chatType: messageEvent.chat_type === 'p2p' ? 'direct' : 'group',
    content: content.text,
    mentions: mentions,
    timestamp: messageEvent.create_time,
  };

  log.info({ 
    chatType: message.chatType,
    senderId: message.senderId,
    content: message.content.substring(0, 50)
  }, 'Received message');

  await forwardToAgent(api, message);
}

/**
 * Forward message to OpenClaw agent
 */
async function forwardToAgent(
  api: GatewayPlugin,
  message: OpenClawMessage
): Promise<void> {
  const log = api.logger.child({ component: 'events.forward' });

  try {
    const runtime = api.runtime as { sendMessage: (options: unknown) => Promise<void> };
    await runtime.sendMessage({
      channel: message.channel,
      senderId: message.senderId,
      text: message.content,
    });

    log.debug({ senderId: message.senderId }, 'Message forwarded to agent');
  } catch (error) {
    log.error({ error, senderId: message.senderId }, 'Failed to forward message');
  }
}

/**
 * Parse message content based on message type
 */
function parseMessageContent(event: FeishuMessageEvent): { text?: string; raw?: string } {
  const messageType = event.message_type;
  const content = event.content;

  try {
    switch (messageType) {
      case 'text':
        return JSON.parse(content);
      case 'post':
        const post = JSON.parse(content);
        return { 
          text: post?.content?.[0]?.text ?? '[Post message]',
          raw: content 
        };
      case 'image':
        return { text: '[Image]', raw: content };
      case 'file':
        return { text: '[File]', raw: content };
      case 'audio':
        return { text: '[Audio]', raw: content };
      case 'sticker':
        return { text: '[Sticker]', raw: content };
      default:
        return { text: `[${messageType}]`, raw: content };
    }
  } catch {
    return { text: content, raw: content };
  }
}

/**
 * Parse mentions from message
 */
function parseMentions(event: FeishuMessageEvent): string[] {
  const mentions = event.mentions;
  if (!mentions || !Array.isArray(mentions)) {
    return [];
  }
  
  return mentions
    .filter(m => m.id?.open_id || m.id?.user_id)
    .map(m => m.id?.open_id ?? m.id?.user_id ?? '');
}
