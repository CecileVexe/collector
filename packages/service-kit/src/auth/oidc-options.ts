export const OIDC_OPTIONS = Symbol('OIDC_OPTIONS');

export interface OidcOptions {
  issuer: string;
  jwksUri: string;
  audience: string;
}

export function oidcOptionsFromIssuer(issuer: string, audience = 'collector-api', jwksUri?: string): OidcOptions {
  return { issuer, audience, jwksUri: jwksUri ?? `${issuer}/protocol/openid-connect/certs` };
}
