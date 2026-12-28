import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  articleCreatedV1Schema,
  CatalogueRoutingKeys,
  priceChangedV1Schema,
  type ArticleCreatedV1,
  type PriceChangedV1,
} from '@collector/events';
import { Database, InvalidMessageError, markEventProcessed, type IncomingMessage } from '@collector/service-kit';
import type { z } from 'zod';
import { APP_CONFIG, type AppConfig } from '../config/app-config.js';
import { evaluatePriceChange } from '../rules/fraud-rules.js';
import { FraudRepository } from './fraud.repository.js';

@Injectable()
export class CatalogueEventsHandler {
  private readonly logger = new Logger(CatalogueEventsHandler.name);

  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly db: Database,
    private readonly repository: FraudRepository,
  ) {}

  async handle(message: IncomingMessage): Promise<void> {
    switch (message.routingKey) {
      case CatalogueRoutingKeys.articleCreatedV1:
        return this.onArticleCreated(parse(articleCreatedV1Schema, message));
      case CatalogueRoutingKeys.priceChangedV1:
        return this.onPriceChanged(parse(priceChangedV1Schema, message));
      default:
        throw new InvalidMessageError(`Clé de routage inattendue : ${message.routingKey}`);
    }
  }

  private async onArticleCreated(event: ArticleCreatedV1): Promise<void> {
    await this.db.transaction(async (client) => {
      if (!(await markEventProcessed(client, event.eventId))) {
        return;
      }
      await this.repository.upsertArticlePrice(client, {
        articleId: event.articleId,
        sellerId: event.sellerId,
        categoryId: event.categoryId,
        price: event.price,
        updatedAt: event.occurredAt,
      });
    });
  }

  private async onPriceChanged(event: PriceChangedV1): Promise<void> {
    const detections = await this.db.transaction(async (client) => {
      if (!(await markEventProcessed(client, event.eventId))) {
        this.logger.log(`Événement ${event.eventId} déjà traité : ignoré`);
        return [];
      }
      const categoryPrices = await this.repository.categoryPricesBefore(
        client,
        event.categoryId,
        event.articleId,
        event.oldPrice,
      );
      const changesInLastHour = await this.repository.recordChangeAndCount(client, event.articleId, event.occurredAt);
      const found = evaluatePriceChange(
        { oldPrice: event.oldPrice, newPrice: event.newPrice, categoryPrices, changesInLastHour },
        this.config.thresholds,
      );
      await this.repository.addAlerts(client, event, found);
      await this.repository.upsertArticlePrice(client, {
        articleId: event.articleId,
        sellerId: event.sellerId,
        categoryId: event.categoryId,
        price: event.newPrice,
        updatedAt: event.occurredAt,
      });
      return found;
    });
    if (detections.length) {
      this.logger.warn(`Alerte(s) ${detections.map((d) => d.rule).join(', ')} pour l'article ${event.articleId}`);
    }
  }
}

function parse<T extends z.ZodType>(schema: T, message: IncomingMessage): z.infer<T> {
  const result = schema.safeParse(message.payload);
  if (!result.success) {
    throw new InvalidMessageError(`Contrat ${message.routingKey} non respecté`, { cause: result.error });
  }
  return result.data;
}
