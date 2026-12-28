import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { connect, type ChannelModel, type ConfirmChannel } from 'amqplib';
import { CATALOGUE_EXCHANGE } from '@collector/events';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { EventPublisher } from './event-publisher.js';

@Injectable()
export class RabbitMqPublisher extends EventPublisher implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqPublisher.name);
  private connection?: ChannelModel;
  private channel?: ConfirmChannel;
  private connecting?: Promise<ConfirmChannel>;

  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {
    super();
  }

  isConnected(): boolean {
    return this.channel !== undefined;
  }

  async publish(routingKey: string, messageId: string, payload: Record<string, unknown>): Promise<void> {
    const channel = await this.getChannel();
    await new Promise<void>((resolve, reject) => {
      channel.publish(
        CATALOGUE_EXCHANGE,
        routingKey,
        Buffer.from(JSON.stringify(payload)),
        {
          persistent: true,
          mandatory: true,
          messageId,
          type: routingKey,
          contentType: 'application/json',
          timestamp: Math.floor(Date.now() / 1000),
          appId: 'catalogue-service',
        },
        (error: unknown) => (error ? reject(new Error('Message refusé par le broker (nack)')) : resolve()),
      );
    });
  }

  private getChannel(): Promise<ConfirmChannel> {
    if (this.channel) {
      return Promise.resolve(this.channel);
    }
    this.connecting ??= this.openChannel().finally(() => {
      this.connecting = undefined;
    });
    return this.connecting;
  }

  private async openChannel(): Promise<ConfirmChannel> {
    const connection = await connect(this.config.rabbitmqUrl);
    connection.on('error', (error: Error) => this.logger.warn(`Connexion RabbitMQ : ${error.message}`));
    connection.on('close', () => this.reset());
    const channel = await connection.createConfirmChannel();
    channel.on('error', (error: Error) => this.logger.warn(`Canal RabbitMQ : ${error.message}`));
    channel.on('close', () => this.reset());
    channel.on('return', (message) =>
      this.logger.error(`Message non routé : ${message.fields.routingKey} (${message.properties.messageId})`),
    );
    await channel.checkExchange(CATALOGUE_EXCHANGE);
    this.connection = connection;
    this.channel = channel;
    this.logger.log('Connecté à RabbitMQ');
    return channel;
  }

  private reset() {
    this.channel = undefined;
    this.connection = undefined;
  }

  async onModuleDestroy() {
    const connection = this.connection;
    this.reset();
    await connection?.close().catch(() => undefined);
  }
}
