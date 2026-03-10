/**
 * OpenClaw Plugin SDK Type Stubs
 * These types approximate the actual OpenClaw SDK for development
 */

export interface Logger {
  debug(...args: (string | Record<string, unknown>)[]): void;
  info(...args: (string | Record<string, unknown>)[]): void;
  warn(...args: (string | Record<string, unknown>)[]): void;
  error(...args: (string | Record<string, unknown>)[]): void;
  child(options: Record<string, unknown>): Logger;
}

export interface HttpRequest {
  method: string;
  query: Record<string, string | string[] | undefined>;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
  params?: Record<string, string>;
}

export interface HttpResponse {
  statusCode: number;
  setHeader(name: string, value: string): void;
  end(content?: string): void;
}

export interface GatewayPlugin {
  logger: Logger;
  config: Record<string, unknown>;
  runtime: Record<string, unknown>;
  registerHttpRoute(options: {
    path: string;
    auth: string;
    match: string;
    handler: (req: HttpRequest, res: HttpResponse) => Promise<boolean>;
  }): void;
  registerChannel(options: {
    plugin: ChannelPlugin;
  }): void;
}

export interface ChannelPlugin {
  id: string;
  meta: {
    id: string;
    label: string;
    selectionLabel: string;
    docsPath: string;
    blurb: string;
    aliases: string[];
  };
  capabilities: {
    chatTypes: string[];
    media: string[];
    threading: boolean;
    streaming: boolean;
    typing: boolean;
    commands: string[];
  };
  config: {
    listAccountIds: (cfg: Record<string, unknown>) => string[];
    resolveAccount: (cfg: Record<string, unknown>, accountId?: string) => unknown;
  };
  outbound: {
    deliveryMode: string;
    sendText: (options: {
      channel: { runtime: GatewayPlugin };
      senderId: string;
      text: string;
      threadId?: string;
    }) => Promise<{ ok: boolean; messageId?: string; error?: string }>;
    sendRichText: (options: {
      channel: { runtime: GatewayPlugin };
      senderId: string;
      content: string;
      threadId?: string;
    }) => Promise<{ ok: boolean; messageId?: string; error?: string }>;
  };
}

export type { FeishuWebhookEvent, FeishuMessageEvent, OpenClawMessage, SendMessageRequest, SendMessageResponse } from './types.js';
