import { oidcOptionsFromIssuer } from '@collector/service-kit';
import { z } from 'zod';

export const APP_CONFIG = Symbol('APP_CONFIG');

const configSchema = z
  .object({
    PORT: z.coerce.number().int().positive().default(3000),
    CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3001'),
    DATABASE_URL: z.string().min(1),
    RABBITMQ_URL: z.string().min(1),
    RABBITMQ_QUEUE: z.string().min(1).default('notification.price-changed'),
    OIDC_ISSUER: z.url(),
    OIDC_JWKS_URI: z.url().optional(),
    OIDC_AUDIENCE: z.string().min(1).default('collector-api'),
    SMTP_URL: z.string().min(1).optional(),
    MAIL_FROM: z.string().min(3).default('Collector <no-reply@collector.test>'),
  })
  .transform((env) => ({
    port: env.PORT,
    corsOrigins: env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
    databaseUrl: env.DATABASE_URL,
    rabbitmq: { url: env.RABBITMQ_URL, queue: env.RABBITMQ_QUEUE },
    oidc: oidcOptionsFromIssuer(env.OIDC_ISSUER, env.OIDC_AUDIENCE, env.OIDC_JWKS_URI),
    mail: { smtpUrl: env.SMTP_URL, from: env.MAIL_FROM },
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
