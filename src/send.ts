/**
 * Send messages to Feishu
 */

import axios, { AxiosInstance } from 'axios';
import type { GatewayPlugin } from './openclaw-sdk.js';
import type { SendMessageRequest, SendMessageResponse } from './types.js';

// Token cache
let accessTokenCache: {
  token: string;
  expiresAt: number;
} | null = null;

/**
 * Send a message to Feishu user or chat
 */
export async function sendMessage(
  api: GatewayPlugin,
  request: SendMessageRequest
): Promise<SendMessageResponse> {
  const log = api.logger.child({ component: 'send' });

  try {
    const accessToken = await getAccessToken(api);
    if (!accessToken) {
      return { ok: false, error: 'Failed to get access token' };
    }

    const client = createFeishuClient(api, accessToken);
    
    const url = request.rootId 
      ? `https://open.feishu.cn/open-apis/im/v1/messages/${request.rootId}/reply`
      : 'https://open.feishu.cn/open-apis/im/v1/messages';

    const response = await client.post(url, {
      receive_id_type: request.receiveIdType,
      receive_id: request.receiveId,
      msg_type: request.messageType,
      content: request.content,
    });

    if (response.data.code === 0) {
      log.debug({ messageId: response.data.data?.message_id }, 'Message sent successfully');
      return {
        ok: true,
        messageId: response.data.data?.message_id,
      };
    } else {
      log.error({ 
        code: response.data.code, 
        msg: response.data.msg 
      }, 'Feishu API error');
      return {
        ok: false,
        error: `${response.data.code}: ${response.data.msg}`,
      };
    }
  } catch (error) {
    log.error({ error }, 'Failed to send message');
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Get Feishu app access token
 */
async function getAccessToken(api: GatewayPlugin): Promise<string | null> {
  const log = api.logger.child({ component: 'send.token' });

  if (accessTokenCache && accessTokenCache.expiresAt > Date.now()) {
    return accessTokenCache.token;
  }

  const { appId, appSecret } = getCredentials(api);
  if (!appId || !appSecret) {
    log.error('Missing app credentials');
    return null;
  }

  try {
    const response = await axios.post(
      'https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal',
      {
        app_id: appId,
        app_secret: appSecret,
      }
    );

    if (response.data.code === 0) {
      const token = response.data.tenant_access_token;
      const expiresIn = response.data.expire - 600;

      accessTokenCache = {
        token,
        expiresAt: Date.now() + expiresIn * 1000,
      };

      log.debug({ expiresIn }, 'Got access token');
      return token;
    } else {
      log.error({ 
        code: response.data.code, 
        msg: response.data.msg 
      }, 'Failed to get access token');
      return null;
    }
  } catch (error) {
    log.error({ error }, 'Error getting access token');
    return null;
  }
}

/**
 * Create Feishu API client
 */
function createFeishuClient(
  _api: GatewayPlugin,
  accessToken: string
): AxiosInstance {
  return axios.create({
    baseURL: 'https://open.feishu.cn',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=utf-8',
    },
    timeout: 30000,
  });
}

/**
 * Get credentials from config
 */
function getCredentials(api: GatewayPlugin): {
  appId?: string;
  appSecret?: string;
} {
  // First check environment variables
  const envAppId = process.env.FEISHU_APP_ID;
  const envAppSecret = process.env.FEISHU_APP_SECRET;
  
  if (envAppId || envAppSecret) {
    return {
      appId: envAppId,
      appSecret: envAppSecret,
    };
  }
  
  // Then check config
  const config = api.config as {
    channels?: {
      'feishu-webhook'?: {
        accounts?: {
          default?: {
            appId?: string;
          };
        };
      };
    };
    credentials?: {
      'feishu-webhook'?: {
        default?: {
          appSecret?: string;
        };
      };
    };
  };

  return {
    appId: config.channels?.['feishu-webhook']?.accounts?.default?.appId,
    appSecret: config.credentials?.['feishu-webhook']?.default?.appSecret,
  };
}
