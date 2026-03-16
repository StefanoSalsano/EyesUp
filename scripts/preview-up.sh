#!/usr/bin/env bash
set -euo pipefail

# Cleanup function that runs guaranteed on script exit (success or failure)
cleanup() {
  echo "🧹 Esecuzione pulizia finale (trap EXIT)..."
  docker system prune -af && docker volume prune -f || true
  echo "✅ Pulizia completata"
}
trap cleanup EXIT

COMPOSE_FILE="docker/docker-compose.preview.yaml"
ENV_FILE=".env.preview"

compose() {
  docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" "$@"
}

exec_api() {
  compose exec -T api "$@"
}

wait_for_db() {
  echo "⏳ Attendo Postgres (healthcheck)..."
  local attempts=40
  local wait_s=2

  for i in $(seq 1 "$attempts"); do
    if docker inspect -f '{{.State.Health.Status}}' "${TRAEFIK_ROUTER}-postgres" 2>/dev/null | grep -q "healthy"; then
      echo "✅ Postgres healthy"
      return 0
    fi
    echo "… DB non ancora healthy (${i}/${attempts})"
    sleep "$wait_s"
  done

  echo "❌ Postgres non è diventato healthy in tempo"
  docker logs "${TRAEFIK_ROUTER}-postgres" || true
  return 1
}

wait_for_api_container() {
  echo "⏳ Attendo che il container API sia pronto a ricevere comandi..."
  local attempts=30
  local wait_s=2

  for i in $(seq 1 "$attempts"); do
    if exec_api sh -lc "node -v >/dev/null 2>&1 && pnpm -v >/dev/null 2>&1"; then
      echo "✅ API ok (node+pnpm disponibili)"
      return 0
    fi
    echo "… API non pronta (${i}/${attempts})"
    sleep "$wait_s"
  done

  echo "❌ API non pronta in tempo"
  compose logs api || true
  return 1
}

run_with_retry() {
  local label="$1"
  shift

  local attempts=20
  local wait_s=2

  echo "▶️ ${label}"
  for i in $(seq 1 "$attempts"); do
    if exec_api "$@"; then
      echo "✅ ${label} OK"
      return 0
    fi
    echo "… ${label} fallito (${i}/${attempts})"
    sleep "$wait_s"
  done

  echo "❌ ${label} fallito definitivamente"
  compose logs api || true
  return 1
}

echo "▶️ docker compose up"
compose down -v || true
compose up -d --build

wait_for_db
wait_for_api_container

# ✅ PREVIEW: usa .env.preview
run_with_retry "Prisma generate (preview)" pnpm prisma:generate:pre
run_with_retry "Prisma migrate deploy (preview)" pnpm prisma:migrate:deploy:pre
echo "🌱 Avvio seeding del database (preview)..."
run_with_retry "DB seed (preview)" pnpm db:seed:pre
echo "✅ Seeding completato con successo"

echo "✅ Preview UP completata"
