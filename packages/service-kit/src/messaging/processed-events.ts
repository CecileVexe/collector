import type { Queryable } from '../database/database.js';

export async function markEventProcessed(client: Queryable, eventId: string): Promise<boolean> {
  const result = await client.query(
    'INSERT INTO processed_events (event_id) VALUES ($1) ON CONFLICT (event_id) DO NOTHING',
    [eventId],
  );
  return result.rowCount === 1;
}
