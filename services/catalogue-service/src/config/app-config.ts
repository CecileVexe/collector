import { amqpUrl, connectionEnvShape, postgresUrl } from '@collector/service-kit';
import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

const configSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(3000),
    CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001'),
    ...connectionEnvShape,
    OIDC_ISSUER: z.url(),
    OIDC_JWKS_URI: z.url().optional(),
    OIDC_AUDIENCE: z.string().min(1).default('collector-api'),
    OUTBOX_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(1000),
    OUTBOX_BATCH_SIZE: z.coerce.number().int().positive().default(50),
  })
  .transform((env) => ({
    port: env.PORT,
    corsOrigins: env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
    databaseUrl: postgresUrl(env),
    rabbitmqUrl: amqpUrl(env),
    oidc: {
      issuer: env.OIDC_ISSUER,
      jwksUri: env.OIDC_JWKS_URI ?? `${env.OIDC_ISSUER}/protocol/openid-connect/certs`,
      audience: env.OIDC_AUDIENCE,
    },
    outbox: {
      pollIntervalMs: env.OUTBOX_POLL_INTERVAL_MS,
      batchSize: env.OUTBOX_BATCH_SIZE,
    },
  }));

export type AppConfig = z.infer<typeof configSchema>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Configuration invalide : ${issues.join(', ')}`);
  }
  return result.data;
}
