#!/usr/bin/env bash
set -euo pipefail

echo "🐳 Preview DOWN (project-owned)"

COMPOSE_FILE="docker/docker-compose.preview.yaml"
ENV_FILE=".env.development"

docker compose --env-file "${ENV_FILE}" -f "${COMPOSE_FILE}" down -v || true

echo "✅ Preview DOWN completata"
