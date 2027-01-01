import { z } from 'zod';

/** Given to ConfigModule: a missing or invalid variable stops the app at startup. */
export const envSchema = z.object({
  // Loopback unless it is meant to be reached from outside.
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5274,http://localhost:5275,http://localhost:5276')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  DATABASE_URL: z.string().min(1),
  // Whoever knows it can sign in as anybody. Generate one with: openssl rand -hex 32
  JWT_SECRET: z.string().min(32),
  // Turn off only for http://localhost in browsers that refuse Secure cookies there.
  COOKIE_SECURE: z.stringbool().default(true),
});

export type Env = z.infer<typeof envSchema>;
