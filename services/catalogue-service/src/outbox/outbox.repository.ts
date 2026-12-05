import { Injectable } from '@nestjs/common';
import type { Queryable } from '../database/database.js';

export interface OutboxMessage {
  id: string;
  routingKey: string;
  payload: Record<string, unknown>;
}

@Injectable()
export class OutboxRepository {
  async add(client: Queryable, message: OutboxMessage & { occurredAt: string }): Promise<void> {
    await client.query(
      'INSERT INTO outbox (id, routing_key, payload, occurred_at) VALUES ($1, $2, $3, $4)',
      [message.id, message.routingKey, JSON.stringify(message.payload), message.occurredAt],
    );
  }

  async claimPending(client: Queryable, limit: number): Promise<OutboxMessage[]> {
    const result = await client.query<{ id: string; routing_key: string; payload: Record<string, unknown> }>(
      `SELECT id, routing_key, payload FROM outbox
       WHERE published_at IS NULL
       ORDER BY occurred_at
       LIMIT $1
       FOR UPDATE SKIP LOCKED`,
      [limit],
    );
    return result.rows.map((row) => ({ id: row.id, routingKey: row.routing_key, payload: row.payload }));
  }

  async markPublished(client: Queryable, id: string): Promise<void> {
    await client.query('UPDATE outbox SET published_at = now(), attempts = attempts + 1, last_error = NULL WHERE id = $1', [id]);
  }

  async markFailed(client: Queryable, id: string, error: string): Promise<void> {
    await client.query('UPDATE outbox SET attempts = attempts + 1, last_error = $2 WHERE id = $1', [id, error]);
  }
}
