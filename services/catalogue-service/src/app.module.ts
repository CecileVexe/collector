import { Module } from '@nestjs/common';
import { AuthModule, DatabaseModule, HealthModule } from '@collector/service-kit';
import { ArticlesModule } from './articles/articles.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { APP_CONFIG, type AppConfig } from './config/app-config.js';
import { ConfigModule } from './config/config.module.js';
import { MessagingModule } from './messaging/messaging.module.js';
import { OutboxModule } from './outbox/outbox.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule.forRootAsync({ useFactory: (config: AppConfig) => ({ url: config.databaseUrl }), inject: [APP_CONFIG] }),
    AuthModule.forRootAsync({ useFactory: (config: AppConfig) => config.oidc, inject: [APP_CONFIG] }),
    MessagingModule,
    CategoriesModule,
    OutboxModule,
    ArticlesModule,
    HealthModule,
  ],
})
export class AppModule {}
