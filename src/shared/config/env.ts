import { z } from 'zod';

const envSchema = z.object({
  // Loopback only until phase 2 adds authentication: /admin is open to whoever can reach it.
  HOST: z.string().default('127.0.0.1'),
  PORT: z.coerce.number().int().positive().default(3000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5274')
    .transform((value) => value.split(',').map((origin) => origin.trim())),
  DATABASE_URL: z.string().min(1),
});

export type Env = z.infer<typeof envSchema>;

/** Passed to ConfigModule: a missing or invalid variable stops the app at startup. */
export function validateEnv(raw: Record<string, unknown>): Env {
  return envSchema.parse(raw);
}
