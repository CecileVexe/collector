import { Logger } from '@nestjs/common';
import { connect, type Channel, type ChannelModel, type ConsumeMessage } from 'amqplib';
import { dispatch } from './dispatch.js';
import type { MessageHandler } from './message-handler.js';

export interface ConsumerOptions {
  url: string;
  queue: string;
  prefetch?: number;
  reconnectDelayMs?: number;
}

export class RabbitMqConsumer {
  private readonly logger: Logger;
  private connection?: ChannelModel;
  private channel?: Channel;
  private stopped = false;
  private reconnectTimer?: NodeJS.Timeout;

  constructor(
    private readonly options: ConsumerOptions,
    private readonly handler: MessageHandler,
  ) {
    this.logger = new Logger(`Consumer:${options.queue}`);
  }

  isConnected(): boolean {
    return this.channel !== undefined;
  }

  async start(): Promise<void> {
    this.stopped = false;
    try {
      await this.connectAndConsume();
    } catch (error) {
      this.logger.warn(`Connexion impossible : ${error instanceof Error ? error.message : String(error)}`);
      this.scheduleReconnect();
    }
  }

  async stop(): Promise<void> {
    this.stopped = true;
    clearTimeout(this.reconnectTimer);
    const connection = this.connection;
    this.channel = undefined;
    this.connection = undefined;
    await connection?.close().catch(() => undefined);
  }

  private async connectAndConsume() {
    const connection = await connect(this.options.url);
    connection.on('error', (error: Error) => this.logger.warn(`Connexion RabbitMQ : ${error.message}`));
    connection.on('close', () => this.onClosed());
    const channel = await connection.createChannel();
    channel.on('error', (error: Error) => this.logger.warn(`Canal RabbitMQ : ${error.message}`));
    await channel.checkQueue(this.options.queue);
    await channel.prefetch(this.options.prefetch ?? 10);
    await channel.consume(this.options.queue, (message) => void this.onMessage(channel, message), { noAck: false });
    this.connection = connection;
    this.channel = channel;
    this.logger.log(`Consommation de la file ${this.options.queue}`);
  }

  private async onMessage(channel: Channel, message: ConsumeMessage | null) {
    if (!message) {
      return;
    }
    const { routingKey } = message.fields;
    const { messageId } = message.properties as { messageId?: string };
    const result = await dispatch(this.handler, routingKey, messageId, message.content);
    try {
      if (result.delivery === 'ack') {
        channel.ack(message);
      } else if (result.delivery === 'reject') {
        this.logger.error(`Message invalide ${messageId ?? ''} (${routingKey}) envoyé en file de rebut : ${describe(result.error)}`);
        channel.nack(message, false, false);
      } else {
        this.logger.warn(`Traitement de ${messageId ?? ''} en échec, message remis en file : ${describe(result.error)}`);
        channel.nack(message, false, true);
      }
    } catch (error) {
      this.logger.warn(`Accusé de réception impossible (canal fermé) : ${describe(error)}`);
    }
  }

  private onClosed() {
    this.channel = undefined;
    this.connection = undefined;
    if (!this.stopped) {
      this.logger.warn('Connexion RabbitMQ perdue, reconnexion programmée');
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (this.stopped) {
      return;
    }
    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = setTimeout(() => void this.start(), this.options.reconnectDelayMs ?? 2000);
  }
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
