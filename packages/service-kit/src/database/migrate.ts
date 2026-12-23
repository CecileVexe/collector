import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

interface ScriptRunOptions {
  trackingTable: 'schema_migrations' | 'seed_runs';
  lockId: number;
  label: string;
}

const MIGRATIONS: ScriptRunOptions = { trackingTable: 'schema_migrations', lockId: 727274, label: 'migration' };
const SEEDS: ScriptRunOptions = { trackingTable: 'seed_runs', lockId: 727275, label: 'donnée de démonstration' };

async function applySqlScripts(databaseUrl: string, directory: string, options: ScriptRunOptions): Promise<string[]> {
  const client = new pg.Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [options.lockId]);
    await client.query(
      `CREATE TABLE IF NOT EXISTS ${options.trackingTable} (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())`,
    );
    const applied = new Set(
      (await client.query<{ name: string }>(`SELECT name FROM ${options.trackingTable}`)).rows.map((row) => row.name),
    );
    const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
    const executed: string[] = [];
    for (const file of files.filter((name) => !applied.has(name))) {
      const sql = await readFile(join(directory, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(`INSERT INTO ${options.trackingTable} (name) VALUES ($1)`, [file]);
        await client.query('COMMIT');
        executed.push(file);
      } catch (error) {
        await client.query('ROLLBACK');
        throw new Error(`Échec du script (${options.label}) ${file}`, { cause: error });
      }
    }
    return executed;
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [options.lockId]).catch(() => undefined);
    await client.end();
  }
}

export function migrate(databaseUrl: string, migrationsDir: string): Promise<string[]> {
  return applySqlScripts(databaseUrl, migrationsDir, MIGRATIONS);
}

export function seed(databaseUrl: string, seedsDir: string): Promise<string[]> {
  return applySqlScripts(databaseUrl, seedsDir, SEEDS);
}

function requireDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error('DATABASE_URL manquante');
    process.exit(1);
  }
  return databaseUrl;
}

export async function runMigrationsCli(migrationsDir: string): Promise<void> {
  const executed = await migrate(requireDatabaseUrl(), migrationsDir);
  console.log(executed.length ? `Migrations appliquées : ${executed.join(', ')}` : 'Base déjà à jour');
}

export async function runSeedsCli(seedsDir: string): Promise<void> {
  const executed = await seed(requireDatabaseUrl(), seedsDir);
  console.log(
    executed.length ? `Données de démonstration insérées : ${executed.join(', ')}` : 'Données de démonstration déjà présentes',
  );
}
