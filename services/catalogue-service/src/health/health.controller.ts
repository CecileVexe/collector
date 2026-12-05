import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { Public } from '../auth/decorators.js';
import { Database } from '../database/database.js';
import { EventPublisher } from '../messaging/event-publisher.js';

@Public()
@Controller('health')
export class HealthController {
  constructor(
    private readonly db: Database,
    private readonly publisher: EventPublisher,
  ) {}

  @Get('live')
  live() {
    return { status: 'ok' };
  }

  @Get('ready')
  async ready() {
    try {
      await this.db.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException({ status: 'error', database: 'down' });
    }
    return { status: 'ok', database: 'up', broker: this.publisher.isConnected() ? 'up' : 'pending' };
  }
}
