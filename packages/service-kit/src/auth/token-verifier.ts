import { Inject, Injectable } from '@nestjs/common';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';
import type { AuthenticatedUser } from './authenticated-user.js';
import { OIDC_OPTIONS, type OidcOptions } from './oidc-options.js';

interface KeycloakClaims extends JWTPayload {
  preferred_username?: string;
  email?: string;
  realm_access?: { roles?: string[] };
}

@Injectable()
export class TokenVerifier {
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(@Inject(OIDC_OPTIONS) private readonly options: OidcOptions) {
    this.jwks = createRemoteJWKSet(new URL(options.jwksUri));
  }

  async verify(token: string): Promise<AuthenticatedUser> {
    const { payload } = await jwtVerify<KeycloakClaims>(token, this.jwks, {
      issuer: this.options.issuer,
      audience: this.options.audience,
      algorithms: ['RS256'],
    });
    if (!payload.sub) {
      throw new Error('Jeton sans sujet');
    }
    return {
      sub: payload.sub,
      username: payload.preferred_username,
      email: payload.email,
      roles: payload.realm_access?.roles ?? [],
    };
  }
}
