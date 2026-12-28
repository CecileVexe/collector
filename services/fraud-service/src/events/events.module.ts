import { Module } from '@nestjs/common';
import { CatalogueEventsConsumer } from './catalogue-events.consumer.js';
import { CatalogueEventsHandler } from './catalogue-events.handler.js';
import { FraudRepository } from './fraud.repository.js';

@Module({
  providers: [FraudRepository, CatalogueEventsHandler, CatalogueEventsConsumer],
})
export class EventsModule {}
