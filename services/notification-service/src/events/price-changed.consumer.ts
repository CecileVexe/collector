import { Inject, Injectable, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { RabbitMqConsumer } from '@collector/service-kit';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { PriceChangedHandler } from './price-changed.handler.js';

@Injectable()
export class PriceChangedConsumer implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly consumer: RabbitMqConsumer;

  constructor(@Inject(APP_CONFIG) config: AppConfig, handler: PriceChangedHandler) {
    this.consumer = new RabbitMqConsumer(config.rabbitmq, (message) => handler.handle(message));
  }

  async onApplicationBootstrap() {
    await this.consumer.start();
  }

  async onApplicationShutdown() {
    await this.consumer.stop();
  }
}
