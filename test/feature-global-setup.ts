import 'dotenv/config';
import { execFileSync } from 'node:child_process';

/** Points the whole run at the test database and migrates it. */
export default function setup(): void {
  const url = process.env.TEST_DATABASE_URL;
  // The tests truncate tables, so refuse anything that does not look like a test database.
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a database whose name ends with _test.');
  }

  process.env.DATABASE_URL = url;
  // Fixed, so the result does not depend on anybody's .env.
  process.env.CORS_ORIGINS = 'http://localhost:5276';
  process.env.JWT_SECRET ??= 'only-for-tests-only-for-tests-only';
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], { stdio: 'pipe' });
}
