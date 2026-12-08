import { join } from 'node:path';
import { runMigrationsCli } from '@collector/service-kit';

await runMigrationsCli(join(import.meta.dirname, '..', '..', 'migrations'));
