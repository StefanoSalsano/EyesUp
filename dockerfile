# =====================================================
# STAGE 0 — BASE (attiva pnpm)
# =====================================================
FROM node:22-alpine AS base
RUN corepack enable

# =====================================================
# STAGE 1 — BUILDER (pnpm install + nx build)
# =====================================================
FROM base AS builder

WORKDIR /app

# 🔥 Disattiviamo Nx Daemon nel BUILDER, non nel runner
ENV NX_DAEMON=false

# Copio file manifest necessari
COPY package.json pnpm-lock.yaml ./
COPY nx.json ./
COPY tsconfig*.json ./

# Copio sorgenti Nx
COPY apps ./apps
COPY libs ./libs
COPY prisma ./prisma

# Installa solo dipendenze necessarie al build
RUN pnpm install --frozen-lockfile

# Prisma: genera il client prima della build
RUN pnpm prisma:generate:dev

# Build backend (Nest) e frontend (Vite)
RUN pnpm nx build api --verbose
RUN pnpm nx build web --verbose

# =====================================================
# STAGE 2 — RUNTIME (usa dist + node_modules + env)
# =====================================================
FROM base AS runner

WORKDIR /app

# Copia i dist buildati
COPY --from=builder /app/dist ./dist

# Copia node_modules (incluso Prisma client generato)
COPY --from=builder /app/node_modules ./node_modules

# Copia l'env di sviluppo come env di runtime
COPY .env.development .env.development

# Copia i template mail (se servono)
COPY apps/api/src/app/modules/mail/templates ./apps/api/src/app/modules/mail/templates

# Manifest (non obbligatori ma meglio averli)
COPY package.json pnpm-lock.yaml ./

ENV PORT=80
EXPOSE 80

CMD ["node", "dist/apps/api/main.js"]
