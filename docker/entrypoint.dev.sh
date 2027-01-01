#!/bin/sh
set -e

# src/ is mounted from the host, and the Prisma client in src/generated is not in git.
pnpm --silent db:generate

exec "$@"
