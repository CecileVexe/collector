import { CatalogueRoutingKeys } from '@collector/events';
import { InvalidMessageError, type Database, type Queryable } from '@collector/service-kit';
import { loadConfig } from '../config/app-config.js';
import { CatalogueEventsHandler } from './catalogue-events.handler.js';
import type { FraudRepository } from './fraud.repository.js';

const config = loadConfig({
  DB_NAME: 'test',
  DB_USER: 'test',
  DB_PASSWORD: 'test',
  RABBITMQ_USER: 'test',
  RABBITMQ_PASSWORD: 'test',
  OIDC_ISSUER: 'http://localhost:8080/realms/collector',
});

const priceChanged = {
  eventId: '0b8f8c2e-4f4a-4c39-9d43-1f2b0a7f6a11',
  articleId: '6a1c3f0e-2b7d-4f8a-a1e2-3c4d5e6f7a8b',
  sellerId: 'alice-sub',
  categoryId: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  oldPrice: 1000,
  newPrice: 2000,
  occurredAt: '2026-12-05T12:00:00.000Z',
};

function setup(alreadyProcessed = false) {
  const client = {
    query: vi.fn(async () => ({ rowCount: alreadyProcessed ? 0 : 1, rows: [] })),
  } as unknown as Queryable;
  const db = { transaction: vi.fn((work: (c: Queryable) => Promise<unknown>) => work(client)) };
  const repository = {
    upsertArticlePrice: vi.fn(async () => undefined),
    categoryPricesBefore: vi.fn(async () => [1000, 1000, 1000, 1000, 1000]),
    recordChangeAndCount: vi.fn(async () => 1),
    addAlerts: vi.fn(async () => undefined),
  };
  const handler = new CatalogueEventsHandler(
    config,
    db as unknown as Database,
    repository as unknown as FraudRepository,
  );
  return { handler, repository };
}

describe('CatalogueEventsHandler', () => {
  it('crée une alerte VARIATION_BRUTALE pour un prix doublé et met à jour la copie locale du prix', async () => {
    const { handler, repository } = setup();

    await handler.handle({ routingKey: CatalogueRoutingKeys.priceChangedV1, payload: priceChanged });

    expect(repository.addAlerts).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ eventId: priceChanged.eventId }),
      [expect.objectContaining({ rule: 'VARIATION_BRUTALE' })],
    );
    expect(repository.upsertArticlePrice).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ price: 2000 }),
    );
  });

  it('ignore un événement déjà traité (idempotence)', async () => {
    const { handler, repository } = setup(true);

    await handler.handle({ routingKey: CatalogueRoutingKeys.priceChangedV1, payload: priceChanged });

    expect(repository.addAlerts).not.toHaveBeenCalled();
    expect(repository.upsertArticlePrice).not.toHaveBeenCalled();
  });

  it('enregistre le prix d’un article créé', async () => {
    const { handler, repository } = setup();

    await handler.handle({
      routingKey: CatalogueRoutingKeys.articleCreatedV1,
      payload: { ...priceChanged, price: 1500, oldPrice: undefined, newPrice: undefined },
    });

    expect(repository.upsertArticlePrice).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ price: 1500 }));
  });

  it('rejette un message qui ne respecte pas le contrat', async () => {
    const { handler } = setup();

    await expect(
      handler.handle({ routingKey: CatalogueRoutingKeys.priceChangedV1, payload: { ...priceChanged, newPrice: 'cher' } }),
    ).rejects.toBeInstanceOf(InvalidMessageError);
  });

  it('rejette une clé de routage inattendue', async () => {
    const { handler } = setup();

    await expect(handler.handle({ routingKey: 'article.deleted.v1', payload: {} })).rejects.toBeInstanceOf(
      InvalidMessageError,
    );
  });
});
