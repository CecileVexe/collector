import { Module } from '@nestjs/common';
import { EmailSender } from '../email/email-sender.js';
import { SmtpEmailSender } from '../email/smtp-email-sender.js';
import { PriceChangedConsumer } from '../events/price-changed.consumer.js';
import { PriceChangedHandler } from '../events/price-changed.handler.js';
import { FollowsController } from '../follows/follows.controller.js';
import { FollowsRepository } from '../follows/follows.repository.js';
import { PreferencesController } from '../preferences/preferences.controller.js';
import { PreferencesRepository } from '../preferences/preferences.repository.js';
import { NotificationsController } from './notifications.controller.js';
import { NotificationsRepository } from './notifications.repository.js';

@Module({
  controllers: [FollowsController, PreferencesController, NotificationsController],
  providers: [
    FollowsRepository,
    PreferencesRepository,
    NotificationsRepository,
    { provide: EmailSender, useClass: SmtpEmailSender },
    PriceChangedHandler,
    PriceChangedConsumer,
  ],
})
export class NotificationsModule {}
