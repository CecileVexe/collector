import { Injectable } from '@nestjs/common';
import type { Queryable } from '@collector/service-kit';
import type { Detection } from '../rules/fraud-rules.js';

export interface ArticlePrice {
  articleId: string;
  sellerId: string;
  categoryId: string;
  price: number;
  updatedAt: string;
}

@Injectable()
export class FraudRepository {
  async upsertArticlePrice(client: Queryable, article: ArticlePrice): Promise<void> {
    await client.query(
      `INSERT INTO article_prices (article_id, seller_id, category_id, price, updated_at)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (article_id) DO UPDATE
       SET price = EXCLUDED.price, category_id = EXCLUDED.category_id, updated_at = EXCLUDED.updated_at
       WHERE article_prices.updated_at <= EXCLUDED.updated_at`,
      [article.articleId, article.sellerId, article.categoryId, article.price, article.updatedAt],
    );
  }

  async categoryPricesBefore(client: Queryable, categoryId: string, articleId: string, oldPrice: number): Promise<number[]> {
    const result = await client.query<{ price: number }>(
      'SELECT price FROM article_prices WHERE category_id = $1 AND article_id <> $2',
      [categoryId, articleId],
    );
    return [...result.rows.map((row) => row.price), oldPrice];
  }

  async recordChangeAndCount(client: Queryable, articleId: string, changedAt: string): Promise<number> {
    await client.query('INSERT INTO price_changes (article_id, changed_at) VALUES ($1, $2)', [articleId, changedAt]);
    const result = await client.query<{ count: string }>(
      `SELECT count(*) FROM price_changes
       WHERE article_id = $1 AND changed_at > $2::timestamptz - interval '1 hour' AND changed_at <= $2::timestamptz`,
      [articleId, changedAt],
    );
    return Number(result.rows[0].count);
  }

  async addAlerts(
    client: Queryable,
    event: { eventId: string; articleId: string; sellerId: string; categoryId: string },
    detections: Detection[],
  ): Promise<void> {
    for (const detection of detections) {
      await client.query(
        `INSERT INTO alerts (event_id, article_id, seller_id, category_id, rule, details)
         VALUES ($1, $2, $3, $4, $5, $6) ON CONFLICT (event_id, rule) DO NOTHING`,
        [event.eventId, event.articleId, event.sellerId, event.categoryId, detection.rule, JSON.stringify(detection.details)],
      );
    }
  }
}
