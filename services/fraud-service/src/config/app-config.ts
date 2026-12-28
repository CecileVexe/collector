import { oidcOptionsFromIssuer } from '@collector/service-kit';
import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

const configSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(3000),
    CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001'),
    DATABASE_URL: z.string().min(1),
    RABBITMQ_URL: z.string().min(1),
    RABBITMQ_QUEUE: z.string().min(1).default('fraud.catalogue-events'),
    OIDC_ISSUER: z.url(),
    OIDC_JWKS_URI: z.url().optional(),
    OIDC_AUDIENCE: z.string().min(1).default('collector-api'),
    FRAUD_VARIATION_THRESHOLD: z.coerce.number().positive().default(0.5),
    FRAUD_MEDIAN_FACTOR: z.coerce.number().positive().default(3),
    FRAUD_MEDIAN_MIN_ARTICLES: z.coerce.number().int().positive().default(5),
    FRAUD_MAX_CHANGES_PER_HOUR: z.coerce.number().int().positive().default(3),
  })
  .transform((env) => ({
    port: env.PORT,
    corsOrigins: env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
    databaseUrl: env.DATABASE_URL,
    rabbitmq: { url: env.RABBITMQ_URL, queue: env.RABBITMQ_QUEUE },
    oidc: oidcOptionsFromIssuer(env.OIDC_ISSUER, env.OIDC_AUDIENCE, env.OIDC_JWKS_URI),
    thresholds: {
      variationThreshold: env.FRAUD_VARIATION_THRESHOLD,
      medianFactor: env.FRAUD_MEDIAN_FACTOR,
      medianMinArticles: env.FRAUD_MEDIAN_MIN_ARTICLES,
      maxChangesPerHour: env.FRAUD_MAX_CHANGES_PER_HOUR,
    },
  }));

export type AppConfig = z.infer<typeof configSchema>;
export type FraudThresholds = AppConfig['thresholds'];

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const result = configSchema.safeParse(env);
  if (!result.success) {
    const issues = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Configuration invalide : ${issues.join(', ')}`);
  }
  return result.data;
}
