import { Module } from '@nestjs/common';
import { AlertsController } from './alerts.controller.js';
import { AlertsRepository } from './alerts.repository.js';

@Module({
  controllers: [AlertsController],
  providers: [AlertsRepository],
})
export class AlertsModule {}
