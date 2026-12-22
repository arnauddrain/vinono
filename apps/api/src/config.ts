import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_PATH: z.string().min(1).default('./data/vinono.db'),
  BASIC_AUTH_USER: z.string().optional(),
  BASIC_AUTH_PASSWORD: z.string().optional(),
});

export interface Config {
  production: boolean;
  port: number;
  databasePath: string;
  /** null when authentication is disabled (development only). */
  basicAuth: { user: string; password: string } | null;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.parse(env);
  const production = parsed.NODE_ENV === 'production';
  const user = parsed.BASIC_AUTH_USER?.trim();
  const password = parsed.BASIC_AUTH_PASSWORD;

  let basicAuth: Config['basicAuth'] = null;
  if (user && password) {
    basicAuth = { user, password };
  } else if (production) {
    throw new Error(
      'BASIC_AUTH_USER and BASIC_AUTH_PASSWORD must be set in production (see .env.example).',
    );
  }

  return {
    production,
    port: parsed.PORT,
    databasePath: parsed.DATABASE_PATH,
    basicAuth,
  };
}
