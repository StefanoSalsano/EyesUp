#!/usr/bin/env bash
set -euo pipefail

echo "🐳 Preview UP (project-owned)"

COMPOSE_FILE="docker/docker-compose.preview.yaml"
ENV_FILE=".env.development"

echo "▶️ docker compose up"
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" down -v || true
docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" up -d --build

echo "⏳ Attendo che i container siano pronti..."
sleep 5

echo "🧬 Prisma generate"
pnpm prisma:generate:dev

echo "🧱 Prisma migrate dev"
pnpm prisma:migrate:dev

echo "🌱 Seed DB"
pnpm db:seed:dev

echo "✅ Preview UP completata"
