import { Injectable } from '@nestjs/common';
import { Database } from '@collector/service-kit';

export type AlertStatus = 'OUVERTE' | 'TRAITEE';

export interface Alert {
  id: string;
  eventId: string;
  articleId: string;
  sellerId: string;
  categoryId: string;
  rule: string;
  details: Record<string, number>;
  status: AlertStatus;
  createdAt: string;
  handledAt: string | null;
  handledBy: string | null;
}

const COLUMNS = `id, event_id AS "eventId", article_id AS "articleId", seller_id AS "sellerId",
  category_id AS "categoryId", rule, details, status, created_at AS "createdAt",
  handled_at AS "handledAt", handled_by AS "handledBy"`;

@Injectable()
export class AlertsRepository {
  constructor(private readonly db: Database) {}

  async findAll(status?: AlertStatus): Promise<Alert[]> {
    const result = status
      ? await this.db.query<Alert>(`SELECT ${COLUMNS} FROM alerts WHERE status = $1 ORDER BY created_at DESC`, [status])
      : await this.db.query<Alert>(`SELECT ${COLUMNS} FROM alerts ORDER BY created_at DESC`);
    return result.rows;
  }

  async markHandled(id: string, handledBy: string): Promise<Alert | undefined> {
    const result = await this.db.query<Alert>(
      `UPDATE alerts SET status = 'TRAITEE', handled_at = now(), handled_by = $2
       WHERE id = $1 RETURNING ${COLUMNS}`,
      [id, handledBy],
    );
    return result.rows[0];
  }
}
