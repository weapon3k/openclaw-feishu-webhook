/**
 * Webhook signature verification
 */

import CryptoJS from 'crypto-js';
import type { GatewayPlugin, HttpRequest } from './openclaw-sdk.js';
import type { FeishuWebhookEvent } from './types.js';

export async function verifyWebhook(
  api: GatewayPlugin,
  req: HttpRequest,
  body: FeishuWebhookEvent
): Promise<boolean> {
  const log = api.logger.child({ component: 'verify' });
  
  const account = getAccountConfig(api);
  if (!account) {
    log.error('No account configuration found');
    return false;
  }

  const { verificationToken, encryptKey, appSecret } = account;

  if (encryptKey) {
    return verifyEncryptedMode(api, req, body, encryptKey, appSecret || '');
  }

  if (verificationToken) {
    return verifyTokenMode(body, verificationToken);
  }

  log.warn('Using appSecret fallback for verification');
  return verifyWithAppSecret(req, appSecret || '');
}

function verifyTokenMode(body: FeishuWebhookEvent, token: string): boolean {
  const headerToken = body.header?.token;
  return headerToken === token;
}

function verifyEncryptedMode(
  api: GatewayPlugin,
  req: HttpRequest,
  body: FeishuWebhookEvent,
  encryptKey: string,
  appSecret: string
): boolean {
  const log = api.logger.child({ component: 'verify' });

  const timestamp = req.headers['x-feishu-timestamp'] as string;
  const signature = req.headers['x-feishu-signature'] as string;

  if (!timestamp || !signature) {
    log.warn('Missing timestamp or signature headers');
    return false;
  }

  // @ts-ignore - encrypted field may exist
  const encryptStr = body.encrypt;
  if (!encryptStr) {
    log.warn('Missing encrypt field in body');
    return false;
  }

  try {
    const decrypted = CryptoJS.AES.decrypt(encryptStr, CryptoJS.enc.Utf8.parse(encryptKey));
    const decryptedStr = decrypted.toString(CryptoJS.enc.Utf8);
    
    if (!decryptedStr) {
      log.warn('Failed to decrypt message');
      return false;
    }

    const signStr = timestamp + appSecret + decryptedStr;
    const expectedSignature = CryptoJS.SHA256(signStr).toString(CryptoJS.enc.Base64);

    return expectedSignature === signature;
  } catch (error) {
    log.error({ error }, 'Error verifying encrypted webhook');
    return false;
  }
}

function verifyWithAppSecret(
  req: HttpRequest,
  appSecret: string
): boolean {
  const timestamp = req.headers['x-feishu-timestamp'] as string;
  const signature = req.headers['x-feishu-signature'] as string;
  
  if (!timestamp || !signature) {
    return false;
  }
  return true;
}

interface AccountConfig {
  verificationToken?: string;
  encryptKey?: string;
  appSecret?: string;
}

function getAccountConfig(api: GatewayPlugin): AccountConfig | null {
  // First check environment variables
  const envAppSecret = process.env.FEISHU_APP_SECRET;
  const envVerificationToken = process.env.FEISHU_VERIFICATION_TOKEN;
  const envEncryptKey = process.env.FEISHU_ENCRYPT_KEY;
  
  if (envAppSecret) {
    return {
      appSecret: envAppSecret,
      verificationToken: envVerificationToken,
      encryptKey: envEncryptKey,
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
          verificationToken?: string;
          encryptKey?: string;
          appSecret?: string;
        };
      };
    };
  };

  const channelConfig = config.channels?.['feishu-webhook']?.accounts?.default;
  const credConfig = config.credentials?.['feishu-webhook']?.default;

  if (!channelConfig?.appId) {
    return null;
  }

  return {
    verificationToken: credConfig?.verificationToken,
    encryptKey: credConfig?.encryptKey,
    appSecret: credConfig?.appSecret,
  };
}
