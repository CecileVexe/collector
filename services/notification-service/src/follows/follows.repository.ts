import { Injectable } from '@nestjs/common';
import { Database } from '@collector/service-kit';

@Injectable()
export class FollowsRepository {
  constructor(private readonly db: Database) {}

  async findByUser(userId: string): Promise<{ articleId: string; createdAt: string }[]> {
    const result = await this.db.query<{ articleId: string; createdAt: string }>(
      'SELECT article_id AS "articleId", created_at AS "createdAt" FROM follows WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return result.rows;
  }

  async follow(userId: string, articleId: string): Promise<void> {
    await this.db.query('INSERT INTO follows (user_id, article_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [userId, articleId]);
  }

  async unfollow(userId: string, articleId: string): Promise<void> {
    await this.db.query('DELETE FROM follows WHERE user_id = $1 AND article_id = $2', [userId, articleId]);
  }
}
