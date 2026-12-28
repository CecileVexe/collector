import { Module, type DynamicModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { OIDC_OPTIONS, type OidcOptions } from './oidc-options.js';
import { TokenVerifier } from './token-verifier.js';

@Module({})
export class AuthModule {
  static forRootAsync(options: { useFactory: (...args: never[]) => OidcOptions; inject?: (string | symbol)[] }): DynamicModule {
    return {
      module: AuthModule,
      providers: [
        { provide: OIDC_OPTIONS, useFactory: options.useFactory, inject: options.inject ?? [] },
        TokenVerifier,
        { provide: APP_GUARD, useClass: JwtAuthGuard },
      ],
    };
  }
}
