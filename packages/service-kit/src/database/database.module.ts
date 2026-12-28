import { Global, Module, type DynamicModule } from '@nestjs/common';
import { Database, DATABASE_OPTIONS, type DatabaseOptions } from './database.js';

@Global()
@Module({})
export class DatabaseModule {
  static forRootAsync(options: {
    useFactory: (...args: never[]) => DatabaseOptions;
    inject?: (string | symbol)[];
  }): DynamicModule {
    return {
      module: DatabaseModule,
      providers: [{ provide: DATABASE_OPTIONS, useFactory: options.useFactory, inject: options.inject ?? [] }, Database],
      exports: [Database],
    };
  }
}
