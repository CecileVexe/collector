import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { CatalogueRoutingKeys, priceChangedV1Schema, articleCreatedV1Schema } from '@collector/events';
import type { CategoriesRepository } from '../categories/categories.repository.js';
import type { Database, Queryable } from '../database/database.js';
import type { OutboxRepository } from '../outbox/outbox.repository.js';
import type { Article, ArticlesRepository } from './articles.repository.js';
import { ArticlesService } from './articles.service.js';

const alice = { sub: 'alice-sub', roles: ['utilisateur'] };
const bob = { sub: 'bob-sub', roles: ['utilisateur'] };

const article: Article = {
  id: '6a1c3f0e-2b7d-4f8a-a1e2-3c4d5e6f7a8b',
  title: 'Carte rare',
  description: '',
  price: 1000,
  sellerId: alice.sub,
  categoryId: '9d8c7b6a-5f4e-4d3c-8b2a-1f0e9d8c7b6a',
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z',
};

function setup() {
  const client = {} as Queryable;
  const db = { transaction: vi.fn((work: (c: Queryable) => Promise<unknown>) => work(client)) };
  const articles = {
    findAll: vi.fn(),
    findById: vi.fn(),
    insert: vi.fn(async (_c: Queryable, data: Partial<Article>) => ({ ...article, ...data })),
    findByIdForUpdate: vi.fn(async () => ({ ...article })),
    updatePrice: vi.fn(async (_c: Queryable, _id: string, price: number) => ({ ...article, price })),
  };
  const categories = { exists: vi.fn(async () => true) };
  const outbox = { add: vi.fn(async () => undefined) };
  const service = new ArticlesService(
    db as unknown as Database,
    articles as unknown as ArticlesRepository,
    categories as unknown as CategoriesRepository,
    outbox as unknown as OutboxRepository,
  );
  return { service, client, articles, categories, outbox };
}

describe('ArticlesService.changePrice', () => {
  it('écrit le nouveau prix et un PriceChanged.v1 dans la même transaction', async () => {
    const { service, client, articles, outbox } = setup();

    const updated = await service.changePrice(alice, article.id, 2500);

    expect(updated.price).toBe(2500);
    expect(articles.updatePrice).toHaveBeenCalledWith(client, article.id, 2500);
    expect(outbox.add).toHaveBeenCalledTimes(1);
    const [usedClient, message] = outbox.add.mock.calls[0] as unknown as [Queryable, { id: string; routingKey: string; payload: unknown }];
    expect(usedClient).toBe(client);
    expect(message.routingKey).toBe(CatalogueRoutingKeys.priceChangedV1);
    const event = priceChangedV1Schema.parse(message.payload);
    expect(event).toMatchObject({ articleId: article.id, sellerId: alice.sub, oldPrice: 1000, newPrice: 2500 });
    expect(message.id).toBe(event.eventId);
  });

  it("refuse la modification par un autre utilisateur que le vendeur (403)", async () => {
    const { service, articles, outbox } = setup();

    await expect(service.changePrice(bob, article.id, 2500)).rejects.toBeInstanceOf(ForbiddenException);
    expect(articles.updatePrice).not.toHaveBeenCalled();
    expect(outbox.add).not.toHaveBeenCalled();
  });

  it('renvoie 404 pour un article inexistant', async () => {
    const { service, articles } = setup();
    articles.findByIdForUpdate.mockResolvedValueOnce(undefined as never);

    await expect(service.changePrice(alice, article.id, 2500)).rejects.toBeInstanceOf(NotFoundException);
  });

  it("ne publie pas d'événement quand le prix ne change pas", async () => {
    const { service, articles, outbox } = setup();

    await service.changePrice(alice, article.id, 1000);

    expect(articles.updatePrice).not.toHaveBeenCalled();
    expect(outbox.add).not.toHaveBeenCalled();
  });
});

describe('ArticlesService.create', () => {
  it("crée l'article au nom de l'utilisateur connecté et ajoute un ArticleCreated.v1", async () => {
    const { service, articles, outbox } = setup();

    await service.create(bob, { title: 'Vinyle', description: '', price: 3000, categoryId: article.categoryId });

    expect(articles.insert).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ sellerId: bob.sub }));
    const [, message] = outbox.add.mock.calls[0] as unknown as [Queryable, { routingKey: string; payload: unknown }];
    expect(message.routingKey).toBe(CatalogueRoutingKeys.articleCreatedV1);
    expect(articleCreatedV1Schema.parse(message.payload)).toMatchObject({ sellerId: bob.sub, price: 3000 });
  });

  it('refuse une catégorie inconnue (400)', async () => {
    const { service, categories, articles } = setup();
    categories.exists.mockResolvedValueOnce(false);

    await expect(
      service.create(bob, { title: 'Vinyle', description: '', price: 3000, categoryId: article.categoryId }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(articles.insert).not.toHaveBeenCalled();
  });
});

describe('ArticlesService.findOne', () => {
  it('renvoie 404 pour un article inexistant', async () => {
    const { service, articles } = setup();
    articles.findById.mockResolvedValueOnce(undefined);

    await expect(service.findOne(article.id)).rejects.toBeInstanceOf(NotFoundException);
  });
});
