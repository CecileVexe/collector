import { Module } from '@nestjs/common';
import { AuthModule, DatabaseModule, HealthModule } from '@collector/service-kit';
import { APP_CONFIG, type AppConfig } from './config/app-config.js';
import { ConfigModule } from './config/config.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule.forRootAsync({ useFactory: (config: AppConfig) => ({ url: config.databaseUrl }), inject: [APP_CONFIG] }),
    AuthModule.forRootAsync({ useFactory: (config: AppConfig) => config.oidc, inject: [APP_CONFIG] }),
    NotificationsModule,
    HealthModule,
  ],
})
export class AppModule {}
