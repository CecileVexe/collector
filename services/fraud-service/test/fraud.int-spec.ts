import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RabbitMQContainer, type StartedRabbitMQContainer } from '@testcontainers/rabbitmq';
import pg from 'pg';
import request from 'supertest';
import { CatalogueRoutingKeys } from '@collector/events';
import { migrate } from '@collector/service-kit';
import { declareConsumerTopology, eventually, publishEvent, waitForMessage } from './support/broker.js';
import { connectionEnv } from './support/connection-env.js';
import { TEST_ISSUER, TestTokenIssuer } from './support/token-issuer.js';

const QUEUE = 'fraud.catalogue-events';
const MIGRATIONS_DIR = join(import.meta.dirname, '..', 'migrations');

interface AlertDto {
  id: string;
  eventId: string;
  articleId: string;
  rule: string;
  status: string;
}

describe('fraud-service (intégration : PostgreSQL + RabbitMQ réels)', () => {
  let postgres: StartedPostgreSqlContainer;
  let rabbitmq: StartedRabbitMQContainer;
  let app: INestApplication;
  let db: pg.Pool;
  const issuer = new TestTokenIssuer();
  let admin: string;
  let alice: string;
  const categoryId = randomUUID();
  let clock = Date.parse('2026-12-05T10:00:00.000Z');
  const nextInstant = () => new Date((clock += 60_000)).toISOString();

  beforeAll(async () => {
    [postgres, rabbitmq] = await Promise.all([
      new PostgreSqlContainer('postgres:17.12-alpine').start(),
      new RabbitMQContainer('rabbitmq:4.4.1-management-alpine').start(),
      issuer.start(),
    ]).then(([pgContainer, mqContainer]) => [pgContainer, mqContainer] as const);

    await migrate(postgres.getConnectionUri(), MIGRATIONS_DIR);
    await declareConsumerTopology(rabbitmq.getAmqpUrl(), QUEUE, [
      CatalogueRoutingKeys.articleCreatedV1,
      CatalogueRoutingKeys.priceChangedV1,
    ]);

    Object.assign(process.env, {
      ...connectionEnv(postgres, rabbitmq),
      OIDC_ISSUER: TEST_ISSUER,
      OIDC_JWKS_URI: issuer.jwksUri,
    });
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    db = new pg.Pool({ connectionString: postgres.getConnectionUri() });
    [admin, alice] = await Promise.all([
      issuer.token('admin-sub', ['admin']),
      issuer.token('alice-sub', ['utilisateur']),
    ]);

    for (const price of [1000, 1100, 1200, 900, 1000]) {
      await createArticle(randomUUID(), price);
    }
  });

  afterAll(async () => {
    await app?.close();
    await db?.end();
    await issuer.stop();
    await Promise.all([postgres?.stop(), rabbitmq?.stop()]);
  });

  async function createArticle(articleId: string, price: number) {
    const eventId = randomUUID();
    await publishEvent(
      rabbitmq.getAmqpUrl(),
      CatalogueRoutingKeys.articleCreatedV1,
      { eventId, articleId, sellerId: 'alice-sub', categoryId, price, occurredAt: nextInstant() },
      eventId,
    );
    await eventually(async () =>
      (await db.query('SELECT 1 FROM article_prices WHERE article_id = $1', [articleId])).rowCount ? true : undefined,
    );
  }

  function priceChanged(articleId: string, oldPrice: number, newPrice: number) {
    return {
      eventId: randomUUID(),
      articleId,
      sellerId: 'alice-sub',
      categoryId,
      oldPrice,
      newPrice,
      occurredAt: nextInstant(),
    };
  }

  async function alertsFor(articleId: string): Promise<AlertDto[]> {
    const response = await request(app.getHttpServer()).get('/alerts').set('Authorization', `Bearer ${admin}`).expect(200);
    return (response.body as AlertDto[]).filter((alert) => alert.articleId === articleId);
  }

  async function processed(eventId: string) {
    await eventually(async () =>
      (await db.query('SELECT 1 FROM processed_events WHERE event_id = $1', [eventId])).rowCount ? true : undefined,
    );
  }

  it('VARIATION_BRUTALE : un prix qui passe de 10 € à 16 € crée une alerte visible au back office', async () => {
    const articleId = randomUUID();
    await createArticle(articleId, 1000);
    const event = priceChanged(articleId, 1000, 1600);

    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);

    const alerts = await eventually(async () => {
      const found = await alertsFor(articleId);
      return found.length ? found : undefined;
    });
    expect(alerts.map((alert) => alert.rule)).toEqual(['VARIATION_BRUTALE']);
    expect(alerts[0]).toMatchObject({ eventId: event.eventId, status: 'OUVERTE' });
  });

  it('PRIX_ANORMAL : un prix supérieur à 3 fois la médiane de la catégorie crée une alerte', async () => {
    const articleId = randomUUID();
    await createArticle(articleId, 2900);
    const event = priceChanged(articleId, 2900, 3500);

    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);
    await processed(event.eventId);

    expect((await alertsFor(articleId)).map((alert) => alert.rule)).toEqual(['PRIX_ANORMAL']);
  });

  it('CHANGEMENTS_REPETES : le 4e changement de prix en moins d’une heure crée une alerte', async () => {
    const articleId = randomUUID();
    await createArticle(articleId, 1000);
    const prices = [1000, 1050, 1100, 1150, 1200];
    for (let i = 1; i < prices.length; i++) {
      const event = priceChanged(articleId, prices[i - 1], prices[i]);
      await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);
      await processed(event.eventId);
    }

    expect((await alertsFor(articleId)).map((alert) => alert.rule)).toEqual(['CHANGEMENTS_REPETES']);
  });

  it('idempotence : le même événement livré deux fois ne crée qu’une seule alerte', async () => {
    const articleId = randomUUID();
    await createArticle(articleId, 1000);
    const event = priceChanged(articleId, 1000, 2000);

    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);
    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, event, event.eventId);
    const marker = priceChanged(articleId, 2000, 2050);
    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, marker, marker.eventId);
    await processed(marker.eventId);

    expect(await alertsFor(articleId)).toHaveLength(1);
  });

  it('message invalide : rejeté vers la file de rebut sans bloquer la file principale', async () => {
    const invalid = { ...priceChanged(randomUUID(), 1000, 1200), newPrice: 'cher' };

    await publishEvent(rabbitmq.getAmqpUrl(), CatalogueRoutingKeys.priceChangedV1, invalid, invalid.eventId);

    const deadLetter = await waitForMessage(rabbitmq.getAmqpUrl(), `${QUEUE}.dlq`);
    expect(JSON.parse(deadLetter.content.toString()).eventId).toBe(invalid.eventId);
  });

  it('traitement d’une alerte : réservé au rôle admin', async () => {
    const [alert] = (await request(app.getHttpServer()).get('/alerts?status=OUVERTE').set('Authorization', `Bearer ${admin}`))
      .body as AlertDto[];

    await request(app.getHttpServer())
      .patch(`/alerts/${alert.id}`)
      .set('Authorization', `Bearer ${alice}`)
      .send({ status: 'TRAITEE' })
      .expect(403);
    const handled = await request(app.getHttpServer())
      .patch(`/alerts/${alert.id}`)
      .set('Authorization', `Bearer ${admin}`)
      .send({ status: 'TRAITEE' })
      .expect(200);
    expect(handled.body).toMatchObject({ status: 'TRAITEE', handledBy: 'admin-sub' });
  });
});
