import { Injectable } from '@nestjs/common';
import { Database } from '@collector/service-kit';

export interface Preferences {
  userId: string;
  email: string | null;
  emailEnabled: boolean;
}

const COLUMNS = `user_id AS "userId", email, email_enabled AS "emailEnabled"`;

@Injectable()
export class PreferencesRepository {
  constructor(private readonly db: Database) {}

  async ensure(userId: string, email?: string): Promise<Preferences> {
    const result = await this.db.query<Preferences>(
      `INSERT INTO preferences (user_id, email) VALUES ($1, $2)
       ON CONFLICT (user_id) DO UPDATE SET email = COALESCE(EXCLUDED.email, preferences.email)
       RETURNING ${COLUMNS}`,
      [userId, email ?? null],
    );
    return result.rows[0];
  }

  async setEmailEnabled(userId: string, emailEnabled: boolean, email?: string): Promise<Preferences> {
    const result = await this.db.query<Preferences>(
      `INSERT INTO preferences (user_id, email, email_enabled) VALUES ($1, $2, $3)
       ON CONFLICT (user_id) DO UPDATE
       SET email_enabled = EXCLUDED.email_enabled, email = COALESCE(EXCLUDED.email, preferences.email), updated_at = now()
       RETURNING ${COLUMNS}`,
      [userId, email ?? null, emailEnabled],
    );
    return result.rows[0];
  }
}
