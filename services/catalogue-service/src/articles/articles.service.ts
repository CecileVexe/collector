import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  CatalogueRoutingKeys,
  type ArticleCreatedV1,
  type PriceChangedV1,
} from '@collector/events';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { CategoriesRepository } from '../categories/categories.repository.js';
import { Database } from '../database/database.js';
import { OutboxRepository } from '../outbox/outbox.repository.js';
import { ArticlesRepository, type Article } from './articles.repository.js';
import type { CreateArticleDto } from './articles.schemas.js';

@Injectable()
export class ArticlesService {
  constructor(
    private readonly db: Database,
    private readonly articles: ArticlesRepository,
    private readonly categories: CategoriesRepository,
    private readonly outbox: OutboxRepository,
  ) {}

  findAll(categoryId?: string) {
    return this.articles.findAll(categoryId);
  }

  async findOne(id: string): Promise<Article> {
    const article = await this.articles.findById(id);
    if (!article) {
      throw new NotFoundException('Article introuvable');
    }
    return article;
  }

  async create(user: AuthenticatedUser, dto: CreateArticleDto): Promise<Article> {
    if (!(await this.categories.exists(dto.categoryId))) {
      throw new BadRequestException('Catégorie inconnue');
    }
    return this.db.transaction(async (client) => {
      const article = await this.articles.insert(client, { ...dto, sellerId: user.sub });
      const event: ArticleCreatedV1 = {
        eventId: randomUUID(),
        articleId: article.id,
        sellerId: article.sellerId,
        categoryId: article.categoryId,
        price: article.price,
        occurredAt: new Date().toISOString(),
      };
      await this.outbox.add(client, {
        id: event.eventId,
        routingKey: CatalogueRoutingKeys.articleCreatedV1,
        payload: event,
        occurredAt: event.occurredAt,
      });
      return article;
    });
  }

  async changePrice(user: AuthenticatedUser, articleId: string, newPrice: number): Promise<Article> {
    return this.db.transaction(async (client) => {
      const article = await this.articles.findByIdForUpdate(client, articleId);
      if (!article) {
        throw new NotFoundException('Article introuvable');
      }
      if (article.sellerId !== user.sub) {
        throw new ForbiddenException("Seul le vendeur de l'article peut modifier son prix");
      }
      if (article.price === newPrice) {
        return article;
      }
      const updated = await this.articles.updatePrice(client, articleId, newPrice);
      const event: PriceChangedV1 = {
        eventId: randomUUID(),
        articleId: updated.id,
        sellerId: updated.sellerId,
        categoryId: updated.categoryId,
        oldPrice: article.price,
        newPrice: updated.price,
        occurredAt: new Date().toISOString(),
      };
      await this.outbox.add(client, {
        id: event.eventId,
        routingKey: CatalogueRoutingKeys.priceChangedV1,
        payload: event,
        occurredAt: event.occurredAt,
      });
      return updated;
    });
  }
}
