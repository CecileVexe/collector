import { InvalidMessageError } from './invalid-message.error.js';
import type { Delivery, MessageHandler } from './message-handler.js';

export async function dispatch(
  handler: MessageHandler,
  routingKey: string,
  messageId: string | undefined,
  content: Buffer,
): Promise<{ delivery: Delivery; error?: unknown }> {
  let payload: unknown;
  try {
    payload = JSON.parse(content.toString('utf8'));
  } catch (error) {
    return { delivery: 'reject', error };
  }
  try {
    await handler({ routingKey, messageId, payload });
    return { delivery: 'ack' };
  } catch (error) {
    return { delivery: error instanceof InvalidMessageError ? 'reject' : 'requeue', error };
  }
}
