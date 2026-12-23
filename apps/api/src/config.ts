import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_PATH: z.string().min(1).default('./data/vinono.db'),
  AUTH_USER: z.string().optional(),
  AUTH_PASSWORD: z.string().optional(),
});

export interface Credentials {
  user: string;
  password: string;
}

export interface Config {
  production: boolean;
  port: number;
  databasePath: string;
  /** Login credentials, required in every environment. */
  credentials: Credentials;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = envSchema.parse(env);
  const production = parsed.NODE_ENV === 'production';
  const user = parsed.AUTH_USER?.trim();
  const password = parsed.AUTH_PASSWORD;

  if (!user || !password) {
    throw new Error(
      'AUTH_USER and AUTH_PASSWORD must be set (in development: in the .env file, see .env.example).',
    );
  }

  return {
    production,
    port: parsed.PORT,
    databasePath: parsed.DATABASE_PATH,
    credentials: { user, password },
  };
}
