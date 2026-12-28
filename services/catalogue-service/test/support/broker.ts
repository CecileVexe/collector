import { connect, type ChannelModel, type GetMessage } from 'amqplib';
import { CATALOGUE_EXCHANGE } from '@collector/events';

export async function declareTestTopology(amqpUrl: string, bindings: Record<string, string>) {
  const connection = await connect(amqpUrl);
  const channel = await connection.createChannel();
  await channel.assertExchange(CATALOGUE_EXCHANGE, 'topic', { durable: true });
  for (const [queue, routingKey] of Object.entries(bindings)) {
    await channel.assertQueue(queue, { durable: true, arguments: { 'x-queue-type': 'quorum' } });
    await channel.bindQueue(queue, CATALOGUE_EXCHANGE, routingKey);
  }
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
    } catch {
    } finally {
      await connection?.close().catch(() => undefined);
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Aucun message reçu sur ${queue}`);
}
