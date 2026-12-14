# Image de production de Yombal (Next.js autonome). Voir docs/deploiement.md.
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-bookworm-slim AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 MIGRATIONS_DIR=/app/migrations
RUN groupadd -r yombal && useradd -r -g yombal yombal && mkdir -p /app/.uploads && chown yombal:yombal /app/.uploads
COPY --from=build --chown=yombal:yombal /app/.next/standalone ./
COPY --from=build --chown=yombal:yombal /app/.next/static ./.next/static
COPY --from=build --chown=yombal:yombal /app/src/db/migrations ./migrations
COPY --from=build --chown=yombal:yombal /app/scripts/migrate.mjs ./scripts/migrate.mjs
USER yombal
EXPOSE 3000
# Les migrations passent avant le démarrage (sans effet si la base est à jour).
CMD ["sh", "-c", "node scripts/migrate.mjs && node server.js"]
