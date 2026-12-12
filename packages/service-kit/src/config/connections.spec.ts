import { amqpUrl, databaseUrlFromEnv, postgresUrl } from './connections.js';

describe('connexions', () => {
  it('construit l’URL PostgreSQL en encodant le mot de passe', () => {
    expect(
      postgresUrl({ DB_HOST: 'postgres', DB_PORT: 5432, DB_NAME: 'fraud', DB_USER: 'fraud', DB_PASSWORD: 'p@ss:/' }),
    ).toBe('postgres://fraud:p%40ss%3A%2F@postgres:5432/fraud');
  });

  it('construit l’URL AMQP avec le vhost encodé', () => {
    expect(
      amqpUrl({
        RABBITMQ_HOST: 'rabbitmq',
        RABBITMQ_PORT: 5672,
        RABBITMQ_VHOST: '/',
        RABBITMQ_USER: 'fraud',
        RABBITMQ_PASSWORD: 'secret',
      }),
    ).toBe('amqp://fraud:secret@rabbitmq:5672/%2F');
  });

  it('refuse une configuration de base incomplète', () => {
    expect(() => databaseUrlFromEnv({ DB_NAME: 'fraud' })).toThrow(/DB_USER/);
  });
});
