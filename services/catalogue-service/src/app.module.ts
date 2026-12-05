import { Module } from '@nestjs/common';
import { ArticlesModule } from './articles/articles.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { ConfigModule } from './config/config.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { MessagingModule } from './messaging/messaging.module.js';
import { OutboxModule } from './outbox/outbox.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    MessagingModule,
    AuthModule,
    CategoriesModule,
    OutboxModule,
    ArticlesModule,
    HealthModule,
  ],
})
export class AppModule {}
