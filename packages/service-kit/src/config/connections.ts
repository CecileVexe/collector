import { z } from 'zod';

export const connectionEnvShape = {
  DB_HOST: z.string().min(1).default('localhost'),
  DB_PORT: z.coerce.number().int().positive().default(5432),
  DB_NAME: z.string().min(1),
  DB_USER: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  RABBITMQ_HOST: z.string().min(1).default('localhost'),
  RABBITMQ_PORT: z.coerce.number().int().positive().default(5672),
  RABBITMQ_VHOST: z.string().min(1).default('collector'),
  RABBITMQ_USER: z.string().min(1),
  RABBITMQ_PASSWORD: z.string().min(1),
};

const databaseEnvSchema = z.object({
  DB_HOST: connectionEnvShape.DB_HOST,
  DB_PORT: connectionEnvShape.DB_PORT,
  DB_NAME: connectionEnvShape.DB_NAME,
  DB_USER: connectionEnvShape.DB_USER,
  DB_PASSWORD: connectionEnvShape.DB_PASSWORD,
});

type DatabaseEnv = z.infer<typeof databaseEnvSchema>;
type BrokerEnv = Pick<
  z.infer<z.ZodObject<typeof connectionEnvShape>>,
  'RABBITMQ_HOST' | 'RABBITMQ_PORT' | 'RABBITMQ_VHOST' | 'RABBITMQ_USER' | 'RABBITMQ_PASSWORD'
>;

export function postgresUrl(env: DatabaseEnv): string {
  const credentials = `${encodeURIComponent(env.DB_USER)}:${encodeURIComponent(env.DB_PASSWORD)}`;
  return `postgres://${credentials}@${env.DB_HOST}:${env.DB_PORT}/${encodeURIComponent(env.DB_NAME)}`;
}

export function amqpUrl(env: BrokerEnv): string {
  const credentials = `${encodeURIComponent(env.RABBITMQ_USER)}:${encodeURIComponent(env.RABBITMQ_PASSWORD)}`;
  return `amqp://${credentials}@${env.RABBITMQ_HOST}:${env.RABBITMQ_PORT}/${encodeURIComponent(env.RABBITMQ_VHOST)}`;
}

export function databaseUrlFromEnv(env: NodeJS.ProcessEnv = process.env): string {
  const result = databaseEnvSchema.safeParse(env);
  if (!result.success) {
    const missing = result.error.issues.map((issue) => issue.path.join('.')).join(', ');
    throw new Error(`Configuration de la base invalide : ${missing}`);
  }
  return postgresUrl(result.data);
}
