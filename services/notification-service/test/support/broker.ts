import { connect, type ChannelModel, type GetMessage } from 'amqplib';
import { CATALOGUE_EXCHANGE } from '@collector/events';

export const DEAD_LETTER_EXCHANGE = 'collector.dead-letter';

export async function declareConsumerTopology(amqpUrl: string, queue: string, routingKeys: string[]) {
  const connection = await connect(amqpUrl);
  const channel = await connection.createChannel();
  await channel.assertExchange(CATALOGUE_EXCHANGE, 'topic', { durable: true });
  await channel.assertExchange(DEAD_LETTER_EXCHANGE, 'direct', { durable: true });
  await channel.assertQueue(`${queue}.dlq`, { durable: true, arguments: { 'x-queue-type': 'quorum' } });
  await channel.bindQueue(`${queue}.dlq`, DEAD_LETTER_EXCHANGE, queue);
  await channel.assertQueue(queue, {
    durable: true,
    arguments: {
      'x-queue-type': 'quorum',
      'x-dead-letter-exchange': DEAD_LETTER_EXCHANGE,
      'x-dead-letter-routing-key': queue,
      'x-delivery-limit': 5,
    },
  });
  for (const routingKey of routingKeys) {
    await channel.bindQueue(queue, CATALOGUE_EXCHANGE, routingKey);
  }
  await connection.close();
}

export async function publishEvent(amqpUrl: string, routingKey: string, payload: unknown, messageId?: string) {
  const connection = await connect(amqpUrl);
  const channel = await connection.createConfirmChannel();
  channel.publish(CATALOGUE_EXCHANGE, routingKey, Buffer.from(JSON.stringify(payload)), {
    persistent: true,
    messageId,
    contentType: 'application/json',
  });
  await channel.waitForConfirms();
  await connection.close();
}

export async function waitForMessage(amqpUrl: string, queue: string, timeoutMs = 20_000): Promise<GetMessage> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    let connection: ChannelModel | undefined;
    try {
      connection = await connect(amqpUrl);
      const channel = await connection.createChannel();
      const message = await channel.get(queue, { noAck: true });
      if (message) {
        return message;
      }
    } finally {
      await connection?.close().catch(() => undefined);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Aucun message reçu sur ${queue}`);
}

export async function eventually<T>(probe: () => Promise<T | undefined>, timeoutMs = 20_000): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const value = await probe();
    if (value !== undefined) {
      return value;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Condition non atteinte dans le délai');
}
