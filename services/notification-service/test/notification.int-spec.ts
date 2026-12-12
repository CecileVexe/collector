import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RabbitMQContainer, type StartedRabbitMQContainer } from '@testcontainers/rabbitmq';
import pg from 'pg';
import request from 'supertest';
import { GenericContainer, Wait, type StartedTestContainer } from 'testcontainers';
import { CatalogueRoutingKeys } from '@collector/events';
import { migrate } from '@collector/service-kit';
import { declareConsumerTopology, eventually, publishEvent } from './support/broker.js';
import { connectionEnv } from './support/connection-env.js';
import { TEST_ISSUER, TestTokenIssuer } from './support/token-issuer.js';

const QUEUE = 'notification.price-changed';
const MIGRATIONS_DIR = join(import.meta.dirname, '..', 'migrations');

interface MailpitMessages {
  total: number;
  messages: { To: { Address: string }[]; Subject: string }[];
}

describe('notification-service (intégration : PostgreSQL, RabbitMQ et serveur SMTP réels)', () => {
  let postgres: StartedPostgreSqlContainer;
  let rabbitmq: StartedRabbitMQContainer;
  let mailpit: StartedTestContainer;
  let app: INestApplication;
  let db: pg.Pool;
  const issuer = new TestTokenIssuer();
  let alice: string;
  let bob: string;
  let carol: string;

  beforeAll(async () => {
    [postgres, rabbitmq, mailpit] = await Promise.all([
      new PostgreSqlContainer('postgres:17.12-alpine').start(),
      new RabbitMQContainer('rabbitmq:4.4.1-management-alpine').start(),
      new GenericContainer('axllent/mailpit:v1.34.1')
        .withExposedPorts(1025, 8025)
        .withWaitStrategy(Wait.forListeningPorts())
        .start(),
      issuer.start(),
    ]).then(([pgContainer, mqContainer, mailContainer]) => [pgContainer, mqContainer, mailContainer] as const);

    await migrate(postgres.getConnectionUri(), MIGRATIONS_DIR);
    await declareConsumerTopology(rabbitmq.getAmqpUrl(), QUEUE, [CatalogueRoutingKeys.priceChangedV1]);

    Object.assign(process.env, {
      ...connectionEnv(postgres, rabbitmq),
      OIDC_ISSUER: TEST_ISSUER,
      OIDC_JWKS_URI: issuer.jwksUri,
      SMTP_URL: `smtp://${mailpit.getHost()}:${mailpit.getMappedPort(1025)}`,
    });
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    db = new pg.Pool({ connectionString: postgres.getConnectionUri() });
    [alice, bob, carol] = await Promise.all([
      issuer.token('alice-sub', ['utilisateur'], 'alice@collector.test'),
      issuer.token('bob-sub', ['utilisateur'], 'bob@collector.test'),
      issuer.token('carol-sub', ['utilisateur'], 'carol@collector.test'),
    ]);
  });

  afterAll(async () => {
    await app?.close();
    await db?.end();
    await issuer.stop();
    await Promise.all([postgres?.stop(), rabbitmq?.stop(), mailpit?.stop()]);
  });

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  async function mails(): Promise<MailpitMessages> {
    const response = await fetch(`http://${mailpit.getHost()}:${mailpit.getMappedPort(8025)}/api/v1/messages`);
    return (await response.json()) as MailpitMessages;
  }

  function priceChanged(articleId: string) {
    return {
      eventId: randomUUID(),
      articleId,
      sellerId: 'alice-sub',
      categoryId: randomUUID(),
      oldPrice: 1000,
      newPrice: 2500,
      occurredAt: new Date().toISOString(),
    };
  }

  it('refuse les routes utilisateur sans jeton (401)', async () => {
    await http().get('/follows').expect(401);
  });

  it('notifie les suiveurs (sauf le vendeur) et envoie un email seulement si l’envoi est activé', async () => {
    const articleId = randomUUID();
    await http().put(`/follows/${articleId}`).set(auth(alice)).expect(204);
    await http().put(`/follows/${articleId}`).set(auth(bob)).expect(204);
    await http().put(`/follows/${articleId}`).set(auth(carol)).expect(204);
    await http().put('/preferences').set(auth(carol)).send({ emailEnabled: false }).expect(200);

    const event = priceChanged(articleId);
    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);

    const bobNotifications = await eventually(async () => {
      const response = await http().get('/notifications').set(auth(bob)).expect(200);
      return response.body.length ? response.body : undefined;
    });
    expect(bobNotifications[0]).toMatchObject({ articleId, oldPrice: 1000, newPrice: 2500 });
    expect((await http().get('/notifications').set(auth(carol))).body).toHaveLength(1);
    expect((await http().get('/notifications').set(auth(alice))).body).toHaveLength(0);

    const received = await eventually(async () => {
      const result = await mails();
      return result.total > 0 ? result : undefined;
    });
    expect(received.total).toBe(1);
    expect(received.messages[0].To[0].Address).toBe('bob@collector.test');
  });

  it('idempotence : le même événement livré deux fois ne crée qu’une notification', async () => {
    const articleId = randomUUID();
    await http().put(`/follows/${articleId}`).set(auth(bob)).expect(204);
    const event = priceChanged(articleId);

    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);
    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);
    await eventually(async () =>
      (await db.query('SELECT 1 FROM processed_events WHERE event_id = $1', [event.eventId])).rowCount ? true : undefined,
    );
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const count = await db.query('SELECT count(*) FROM notifications WHERE event_id = $1', [event.eventId]);
    expect(Number(count.rows[0].count)).toBe(1);
  });

  it('ne suit plus un article après désabonnement', async () => {
    const articleId = randomUUID();
    await http().put(`/follows/${articleId}`).set(auth(bob)).expect(204);
    await http().delete(`/follows/${articleId}`).set(auth(bob)).expect(204);

    const follows = (await http().get('/follows').set(auth(bob)).expect(200)).body as { articleId: string }[];
    expect(follows.map((follow) => follow.articleId)).not.toContain(articleId);
  });
});
