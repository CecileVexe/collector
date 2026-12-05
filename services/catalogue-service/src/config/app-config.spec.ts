import { loadConfig } from './app-config.js';

describe('loadConfig', () => {
  it('déduit l’adresse des clés publiques de l’émetteur', () => {
    const config = loadConfig({
      DATABASE_URL: 'postgres://x',
      RABBITMQ_URL: 'amqp://x',
      OIDC_ISSUER: 'http://localhost:8080/realms/collector',
    });

    expect(config.oidc.jwksUri).toBe('http://localhost:8080/realms/collector/protocol/openid-connect/certs');
    expect(config.oidc.audience).toBe('collector-api');
    expect(config.port).toBe(3000);
  });

  it('refuse de démarrer sans configuration obligatoire', () => {
    expect(() => loadConfig({})).toThrow(/DATABASE_URL/);
  });
});
