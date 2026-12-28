import { Module } from '@nestjs/common';
import { OutboxRelay } from './outbox-relay.js';
import { OutboxRepository } from './outbox.repository.js';

@Module({
  providers: [OutboxRepository, OutboxRelay],
  exports: [OutboxRepository],
})
export class OutboxModule {}
