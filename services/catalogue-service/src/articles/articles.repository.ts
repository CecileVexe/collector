import { Injectable } from '@nestjs/common';
import { Database, type Queryable } from '../database/database.js';

export interface Article {
  id: string;
  title: string;
  description: string;
  price: number;
  sellerId: string;
  categoryId: string;
  createdAt: string;
  updatedAt: string;
}

const COLUMNS = `id, title, description, price, seller_id AS "sellerId", category_id AS "categoryId",
  created_at AS "createdAt", updated_at AS "updatedAt"`;

@Injectable()
export class ArticlesRepository {
  constructor(private readonly db: Database) {}

  async findAll(categoryId?: string): Promise<Article[]> {
    const result = categoryId
      ? await this.db.query<Article>(`SELECT ${COLUMNS} FROM articles WHERE category_id = $1 ORDER BY created_at DESC`, [categoryId])
      : await this.db.query<Article>(`SELECT ${COLUMNS} FROM articles ORDER BY created_at DESC`);
    return result.rows;
  }

  async findById(id: string): Promise<Article | undefined> {
    return (await this.db.query<Article>(`SELECT ${COLUMNS} FROM articles WHERE id = $1`, [id])).rows[0];
  }

  async insert(
    client: Queryable,
    article: Pick<Article, 'title' | 'description' | 'price' | 'sellerId' | 'categoryId'>,
  ): Promise<Article> {
    const result = await client.query<Article>(
      `INSERT INTO articles (title, description, price, seller_id, category_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${COLUMNS}`,
      [article.title, article.description, article.price, article.sellerId, article.categoryId],
    );
    return result.rows[0];
  }

  async findByIdForUpdate(client: Queryable, id: string): Promise<Article | undefined> {
    return (await client.query<Article>(`SELECT ${COLUMNS} FROM articles WHERE id = $1 FOR UPDATE`, [id])).rows[0];
  }

  async updatePrice(client: Queryable, id: string, price: number): Promise<Article> {
    const result = await client.query<Article>(
      `UPDATE articles SET price = $2, updated_at = now() WHERE id = $1 RETURNING ${COLUMNS}`,
      [id, price],
    );
    return result.rows[0];
  }
}
