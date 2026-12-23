import { join } from 'node:path';
import { runSeedsCli } from '@collector/service-kit';

await runSeedsCli(join(import.meta.dirname, '..', '..', 'seeds'));
