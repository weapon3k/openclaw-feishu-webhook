/**
 * HTTP webhook route registration and handling
 */

import type { GatewayPlugin, HttpRequest, HttpResponse } from './openclaw-sdk.js';
import type { FeishuWebhookEvent } from './types.js';
import { verifyWebhook } from './verify.js';
import { handleEvent } from './events.js';

export function registerHttpRoute(api: GatewayPlugin): void {
  api.registerHttpRoute({
    path: '/webhook/feishu',
    auth: 'plugin',
    match: 'exact',
    handler: async (req: HttpRequest, res: HttpResponse): Promise<boolean> => {
      const log = api.logger.child({ component: 'webhook' });

      // GET - Feishu verification challenge
      if (req.method === 'GET') {
        const challenge = req.query.challenge as string;
        if (!challenge) {
          res.statusCode = 400;
          res.end('Missing challenge parameter');
          return true;
        }
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.statusCode = 200;
        res.end(challenge);
        return true;
      }

      // POST - Event callback
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.end('Method not allowed');
        return true;
      }

      try {
        const body = req.body as FeishuWebhookEvent;
        
        if (!body || !body.header) {
          log.warn({ body }, 'Invalid webhook payload');
          res.statusCode = 400;
          res.end('Invalid payload');
          return true;
        }

        const isValid = await verifyWebhook(api, req, body);
        if (!isValid) {
          log.warn({ 
            eventType: body.header?.event_type,
            eventId: body.header?.event_id 
          }, 'Webhook verification failed');
          res.statusCode = 401;
          res.end('Unauthorized');
          return true;
        }

        log.debug({ 
          eventType: body.header.event_type,
          eventId: body.header.event_id 
        }, 'Processing webhook event');

        await handleEvent(api, body);

        res.statusCode = 200;
        res.end('');
        return true;

      } catch (error) {
        log.error({ error }, 'Error processing webhook');
        res.statusCode = 200;
        res.end('');
        return true;
      }
    },
  });

  api.logger.info('feishu-webhook: registered HTTP route /webhook/feishu');
}
