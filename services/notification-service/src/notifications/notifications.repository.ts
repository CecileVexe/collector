import { Injectable } from '@nestjs/common';
import { Database, type Queryable } from '@collector/service-kit';

export interface Recipient {
  userId: string;
  email: string | null;
  emailEnabled: boolean;
}

export interface Notification {
  id: string;
  userId: string;
  articleId: string;
  oldPrice: number;
  newPrice: number;
  emailSent: boolean;
  createdAt: string;
}

const COLUMNS = `id, user_id AS "userId", article_id AS "articleId", old_price AS "oldPrice", new_price AS "newPrice",
  email_sent AS "emailSent", created_at AS "createdAt"`;

@Injectable()
export class NotificationsRepository {
  constructor(private readonly db: Database) {}

  async findByUser(userId: string): Promise<Notification[]> {
    const result = await this.db.query<Notification>(
      `SELECT ${COLUMNS} FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
      [userId],
    );
    return result.rows;
  }

  async followersOf(client: Queryable, articleId: string, excludedUserId: string): Promise<Recipient[]> {
    const result = await client.query<Recipient>(
      `SELECT f.user_id AS "userId", p.email, COALESCE(p.email_enabled, true) AS "emailEnabled"
       FROM follows f LEFT JOIN preferences p ON p.user_id = f.user_id
       WHERE f.article_id = $1 AND f.user_id <> $2`,
      [articleId, excludedUserId],
    );
    return result.rows;
  }

  async insert(
    client: Queryable,
    notification: { eventId: string; userId: string; articleId: string; oldPrice: number; newPrice: number },
  ): Promise<string | undefined> {
    const result = await client.query<{ id: string }>(
      `INSERT INTO notifications (event_id, user_id, article_id, old_price, new_price)
       VALUES ($1, $2, $3, $4, $5) ON CONFLICT (event_id, user_id) DO NOTHING RETURNING id`,
      [notification.eventId, notification.userId, notification.articleId, notification.oldPrice, notification.newPrice],
    );
    return result.rows[0]?.id;
  }

  async markEmailSent(id: string): Promise<void> {
    await this.db.query('UPDATE notifications SET email_sent = true WHERE id = $1', [id]);
  }
}
