import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import pg from 'pg';

export const DATABASE_OPTIONS = Symbol('DATABASE_OPTIONS');

export interface DatabaseOptions {
  url: string;
  maxConnections?: number;
}

export type Queryable = Pick<pg.PoolClient, 'query'>;

@Injectable()
export class Database implements OnModuleDestroy {
  readonly pool: pg.Pool;

  constructor(@Inject(DATABASE_OPTIONS) options: DatabaseOptions) {
    this.pool = new pg.Pool({ connectionString: options.url, max: options.maxConnections ?? 10 });
  }

  query<T extends pg.QueryResultRow>(text: string, values?: unknown[]) {
    return this.pool.query<T>(text, values);
  }

  async transaction<T>(work: (client: Queryable) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  async onModuleDestroy() {
    await this.pool.end();
  }
}
