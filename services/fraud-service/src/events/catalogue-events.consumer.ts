import { Inject, Injectable, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { RabbitMqConsumer } from '@collector/service-kit';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { CatalogueEventsHandler } from './catalogue-events.handler.js';

@Injectable()
export class CatalogueEventsConsumer implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly consumer: RabbitMqConsumer;

  constructor(@Inject(APP_CONFIG) config: AppConfig, handler: CatalogueEventsHandler) {
    this.consumer = new RabbitMqConsumer(config.rabbitmq, (message) => handler.handle(message));
  }

  async onApplicationBootstrap() {
    await this.consumer.start();
  }

  async onApplicationShutdown() {
    await this.consumer.stop();
  }
}
