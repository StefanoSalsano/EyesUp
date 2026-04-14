# =====================================================
# STAGE 0 — BASE (attiva pnpm)
# =====================================================
FROM node:22-alpine AS base
RUN corepack enable
RUN apk add --no-cache bash

# =====================================================
# STAGE 1 — BUILDER (pnpm install + nx build)
# =====================================================
FROM base AS builder

WORKDIR /app

ENV NX_DAEMON=false

COPY package.json pnpm-lock.yaml ./
COPY nx.json ./
COPY tsconfig*.json ./
COPY prisma.config.ts ./

COPY apps ./apps
COPY libs ./libs
COPY prisma ./prisma
COPY resources ./resources

# Frontend Build Environment Variables
ARG VITE_API_URL
ARG VITE_ALLOW_MULTIPLE_VISITS
ARG PREVIEW_BASE_URL

ENV VITE_API_URL=$VITE_API_URL \
    VITE_ALLOW_MULTIPLE_VISITS=$VITE_ALLOW_MULTIPLE_VISITS \
    PREVIEW_BASE_URL=$PREVIEW_BASE_URL

RUN pnpm install --frozen-lockfile

RUN DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" pnpm prisma:generate:dev

RUN pnpm nx build api --verbose
RUN pnpm nx build web --verbose

# =====================================================
# STAGE 2 — RUNTIME (dist + node_modules + prisma)
# =====================================================
FROM base AS runner

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

# ✅ Serve per migrations/seed a runtime
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/prisma.config.ts ./

# Resources per il seed del db
COPY --from=builder /app/resources ./resources

# Template mail (se servono)
COPY apps/api/src/app/modules/mail/templates ./apps/api/src/app/modules/mail/templates

COPY package.json pnpm-lock.yaml ./

ENV PORT=80
EXPOSE 80

CMD ["node", "dist/apps/api/main.js"]
