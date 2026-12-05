import { migrate } from './migrate.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL manquante');
  process.exit(1);
}

const executed = await migrate(databaseUrl);
console.log(executed.length ? `Migrations appliquées : ${executed.join(', ')}` : 'Base déjà à jour');
