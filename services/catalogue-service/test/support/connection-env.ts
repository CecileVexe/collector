import type { StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { StartedRabbitMQContainer } from '@testcontainers/rabbitmq';

export function connectionEnv(postgres: StartedPostgreSqlContainer, rabbitmq: StartedRabbitMQContainer) {
  const broker = new URL(rabbitmq.getAmqpUrl());
  return {
    DB_HOST: postgres.getHost(),
    DB_PORT: String(postgres.getPort()),
    DB_NAME: postgres.getDatabase(),
    DB_USER: postgres.getUsername(),
    DB_PASSWORD: postgres.getPassword(),
    RABBITMQ_HOST: broker.hostname,
    RABBITMQ_PORT: broker.port || '5672',
    RABBITMQ_VHOST: '/',
    RABBITMQ_USER: decodeURIComponent(broker.username) || 'guest',
    RABBITMQ_PASSWORD: decodeURIComponent(broker.password) || 'guest',
  };
}
