import { z } from 'zod';

export const CATALOGUE_EXCHANGE = 'catalogue.events';

export const CatalogueRoutingKeys = {
  articleCreatedV1: 'article.created.v1',
  priceChangedV1: 'price.changed.v1',
} as const;

export type CatalogueRoutingKey =
  (typeof CatalogueRoutingKeys)[keyof typeof CatalogueRoutingKeys];

const amountInCents = z.number().int().positive();

export const articleCreatedV1Schema = z.object({
  eventId: z.uuid(),
  articleId: z.uuid(),
  sellerId: z.string().min(1),
  categoryId: z.uuid(),
  price: amountInCents,
  occurredAt: z.iso.datetime(),
});

export type ArticleCreatedV1 = z.infer<typeof articleCreatedV1Schema>;

export const priceChangedV1Schema = z.object({
  eventId: z.uuid(),
  articleId: z.uuid(),
  sellerId: z.string().min(1),
  categoryId: z.uuid(),
  oldPrice: amountInCents,
  newPrice: amountInCents,
  occurredAt: z.iso.datetime(),
});

export type PriceChangedV1 = z.infer<typeof priceChangedV1Schema>;
