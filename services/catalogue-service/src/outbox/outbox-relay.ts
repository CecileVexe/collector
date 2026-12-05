import { Inject, Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { Database } from '../database/database.js';
import { EventPublisher } from '../messaging/event-publisher.js';
import { OutboxRepository } from './outbox.repository.js';

@Injectable()
export class OutboxRelay implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(OutboxRelay.name);
  private timer?: NodeJS.Timeout;
  private running?: Promise<number>;
  private stopped = false;

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly db: Database,
    private readonly outbox: OutboxRepository,
    private readonly publisher: EventPublisher,
  ) {}

  onApplicationBootstrap() {
    this.schedule();
  }

  async onApplicationShutdown() {
    this.stopped = true;
    clearTimeout(this.timer);
    await this.running;
  }

  async relayBatch(): Promise<number> {
    return this.db.transaction(async (client) => {
      const messages = await this.outbox.claimPending(client, this.config.outbox.batchSize);
      let published = 0;
      for (const message of messages) {
        try {
          await this.publisher.publish(message.routingKey, message.id, message.payload);
          await this.outbox.markPublished(client, message.id);
          published++;
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error);
          await this.outbox.markFailed(client, message.id, reason);
          this.logger.warn(`Publication différée de ${message.id} : ${reason}`);
          break;
        }
      }
      return published;
    });
  }

  private schedule() {
    if (this.stopped) {
      return;
    }
    this.timer = setTimeout(() => void this.tick(), this.config.outbox.pollIntervalMs);
  }

  private async tick() {
    this.running = this.relayBatch().catch((error: unknown) => {
      this.logger.error(`Relais de l'outbox en échec : ${error instanceof Error ? error.message : String(error)}`);
      return 0;
    });
    await this.running;
    this.running = undefined;
    this.schedule();
  }
}
