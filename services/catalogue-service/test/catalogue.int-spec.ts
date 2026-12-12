import { StandardSchemaValidationPipe, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RabbitMQContainer, type StartedRabbitMQContainer } from '@testcontainers/rabbitmq';
import pg from 'pg';
import request from 'supertest';
import { CatalogueRoutingKeys, priceChangedV1Schema, articleCreatedV1Schema } from '@collector/events';
import { join } from 'node:path';
import { migrate } from '@collector/service-kit';
import { declareTestTopology, waitForMessage } from './support/broker.js';
import { connectionEnv } from './support/connection-env.js';
import { TEST_ISSUER, TestTokenIssuer } from './support/token-issuer.js';

const MIGRATIONS_DIR = join(import.meta.dirname, '..', 'migrations');
const PRICE_QUEUE = 'test.price-changed';
const CREATED_QUEUE = 'test.article-created';

describe('catalogue-service (intégration : PostgreSQL + RabbitMQ réels)', () => {
  let postgres: StartedPostgreSqlContainer;
  let rabbitmq: StartedRabbitMQContainer;
  let app: INestApplication;
  let db: pg.Pool;
  const issuer = new TestTokenIssuer();
  let alice: string;
  let bob: string;
  let admin: string;
  let categoryId: string;

  beforeAll(async () => {
    [postgres, rabbitmq] = await Promise.all([
      new PostgreSqlContainer('postgres:17.12-alpine').start(),
      new RabbitMQContainer('rabbitmq:4.4.1-management-alpine').start(),
      issuer.start(),
    ]).then(([pgContainer, mqContainer]) => [pgContainer, mqContainer] as const);

    await migrate(postgres.getConnectionUri(), MIGRATIONS_DIR);
    await declareTestTopology(rabbitmq.getAmqpUrl(), {
      [PRICE_QUEUE]: CatalogueRoutingKeys.priceChangedV1,
      [CREATED_QUEUE]: CatalogueRoutingKeys.articleCreatedV1,
    });

    Object.assign(process.env, {
      ...connectionEnv(postgres, rabbitmq),
      OIDC_ISSUER: TEST_ISSUER,
      OIDC_JWKS_URI: issuer.jwksUri,
      OUTBOX_POLL_INTERVAL_MS: '200',
    });
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    db = new pg.Pool({ connectionString: postgres.getConnectionUri() });
    [alice, bob, admin] = await Promise.all([
      issuer.token('alice-sub', ['utilisateur']),
      issuer.token('bob-sub', ['utilisateur']),
      issuer.token('admin-sub', ['admin']),
    ]);
    const categories = await request(app.getHttpServer()).get('/categories').expect(200);
    categoryId = categories.body[0].id;
  });

  afterAll(async () => {
    await app?.close();
    await db?.end();
    await issuer.stop();
    await Promise.all([postgres?.stop(), rabbitmq?.stop()]);
  });

  const http = () => request(app.getHttpServer());

  async function createArticle(token: string, price = 1000) {
    const response = await http()
      .post('/articles')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Carte Dracaufeu 1999', description: 'Édition originale', price, categoryId })
      .expect(201);
    return response.body as { id: string; sellerId: string; price: number };
  }

  it('consulte le catalogue sans être connecté', async () => {
    await http().get('/articles').expect(200);
  });

  it('refuse la mise en vente sans jeton (401) et la gestion des catégories sans rôle admin (403)', async () => {
    await http().post('/articles').send({ title: 'x', price: 10, categoryId }).expect(401);
    await http().post('/categories').set('Authorization', `Bearer ${alice}`).send({ name: 'Monnaies' }).expect(403);
    await http().post('/categories').set('Authorization', `Bearer ${admin}`).send({ name: 'Monnaies' }).expect(201);
  });

  it('rejette une requête invalide (400)', async () => {
    await http()
      .post('/articles')
      .set('Authorization', `Bearer ${alice}`)
      .send({ title: 'Prix décimal', price: 10.5, categoryId })
      .expect(400);
  });

  it('publie ArticleCreated.v1 à la mise en vente', async () => {
    const article = await createArticle(alice);

    const message = await waitForMessage(rabbitmq.getAmqpUrl(), CREATED_QUEUE);
    const event = articleCreatedV1Schema.parse(JSON.parse(message.content.toString()));
    expect(event).toMatchObject({ articleId: article.id, sellerId: 'alice-sub', price: 1000 });
    expect(message.properties.messageId).toBe(event.eventId);
  });

  it('changement de prix : seul le vendeur peut le faire, et PriceChanged.v1 part sur le broker', async () => {
    const article = await createArticle(alice);

    await http()
      .patch(`/articles/${article.id}/price`)
      .set('Authorization', `Bearer ${bob}`)
      .send({ price: 1 })
      .expect(403);

    await http()
      .patch(`/articles/${article.id}/price`)
      .set('Authorization', `Bearer ${alice}`)
      .send({ price: 2500 })
      .expect(200);

    const message = await waitForMessage(rabbitmq.getAmqpUrl(), PRICE_QUEUE);
    const event = priceChangedV1Schema.parse(JSON.parse(message.content.toString()));
    expect(event).toMatchObject({ articleId: article.id, oldPrice: 1000, newPrice: 2500 });
    expect(message.properties.deliveryMode).toBe(2);

    const outbox = await db.query('SELECT published_at FROM outbox WHERE id = $1', [event.eventId]);
    expect(outbox.rows[0].published_at).not.toBeNull();
  });

  it('broker arrêté : le changement de prix est accepté, l’événement attend dans l’outbox puis part au retour du broker', async () => {
    const article = await createArticle(alice);
    await waitForMessage(rabbitmq.getAmqpUrl(), CREATED_QUEUE);

    await rabbitmq.exec(['rabbitmqctl', 'stop_app']);
    try {
      await http()
        .patch(`/articles/${article.id}/price`)
        .set('Authorization', `Bearer ${alice}`)
        .send({ price: 4000 })
        .expect(200);

      await new Promise((resolve) => setTimeout(resolve, 1500));
      const pending = await db.query(
        `SELECT attempts, last_error FROM outbox
         WHERE payload->>'articleId' = $1 AND routing_key = $2 AND published_at IS NULL`,
        [article.id, CatalogueRoutingKeys.priceChangedV1],
      );
      expect(pending.rowCount).toBe(1);
      expect(pending.rows[0].attempts).toBeGreaterThan(0);
    } finally {
      await rabbitmq.exec(['rabbitmqctl', 'start_app']);
    }

    const message = await waitForMessage(rabbitmq.getAmqpUrl(), PRICE_QUEUE, 30_000);
    const event = priceChangedV1Schema.parse(JSON.parse(message.content.toString()));
    expect(event).toMatchObject({ articleId: article.id, oldPrice: 1000, newPrice: 4000 });
  });

  it('migrations rejouables sans effet (verrou consultatif + table schema_migrations)', async () => {
    await expect(migrate(postgres.getConnectionUri(), MIGRATIONS_DIR)).resolves.toEqual([]);
  });
});
