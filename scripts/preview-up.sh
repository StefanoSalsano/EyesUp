#!/usr/bin/env bash
set -euo pipefail

echo "🐳 Preview UP (project-owned)"

COMPOSE_FILE="docker/docker-compose.preview.yaml"
ENV_FILE=".env.development"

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
    # prova a leggere lo status health del container postgres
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

run_with_retry "Prisma generate" pnpm prisma:generate:dev
run_with_retry "Prisma migrate deploy" pnpm prisma:migrate:deploy:dev
run_with_retry "DB seed" pnpm db:seed:dev

echo "✅ Preview UP completata"
