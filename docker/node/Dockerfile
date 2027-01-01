# syntax=docker/dockerfile:1.7

# Another registry for CI, when Docker Hub limits shared addresses.
ARG BASE_REGISTRY=docker.io/library

##############################################
# base: what every stage needs
##############################################
FROM ${BASE_REGISTRY}/node:22-bookworm-slim AS base

# Prisma's migration engine looks for OpenSSL.
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl \
  && rm -rf /var/lib/apt/lists/*

# Outside /root, and owned by `node`: pnpm downloads its own binary into it.
ENV COREPACK_HOME=/opt/corepack
# Same version as `packageManager` in package.json.
RUN npm install --global corepack@0.34.5 && corepack enable && corepack prepare pnpm@12.21.0 --activate \
  && chown -R node:node "$COREPACK_HOME"

WORKDIR /app
RUN chown node:node /app
USER node

##############################################
# deps: all packages. Cached until the lockfile changes
##############################################
FROM base AS deps
COPY --chown=node:node package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN --mount=type=cache,target=/home/node/.pnpm-store,uid=1000,gid=1000 \
  pnpm install --frozen-lockfile --store-dir /home/node/.pnpm-store

##############################################
# dev: local development. compose.yml mounts src/ over the copy
##############################################
FROM deps AS dev
COPY --chown=node:node . .
COPY --chmod=755 docker/entrypoint.dev.sh /usr/local/bin/entrypoint.sh
EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["pnpm", "dev"]

##############################################
# build: compiles, then drops the development packages
##############################################
FROM deps AS build
COPY --chown=node:node . .
RUN pnpm db:generate && pnpm build
RUN --mount=type=cache,target=/home/node/.pnpm-store,uid=1000,gid=1000 \
  CI=true pnpm prune --prod --ignore-scripts

##############################################
# runtime: for a real server. No source, no compiler
##############################################
FROM base AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
EXPOSE 3000
# A public route that reads the database.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch(`http://127.0.0.1:${process.env.PORT}/api/v1/buyer/categories`).then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]
