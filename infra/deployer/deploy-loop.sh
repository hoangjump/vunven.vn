#!/bin/bash
# =============================================================================
# VunVen Auto-Deploy Loop
# Runs inside a container, polls git every 30s.
# When new commits detected → pull → build → restart services.
# =============================================================================

set -uo pipefail

REPO_DIR="/repo"
BRANCH="${GIT_BRANCH:-main}"
POLL_INTERVAL="${POLL_INTERVAL:-30}"
SERVER_ROLE="${SERVER_ROLE:-server1}"  # "server1" or "server2"
COMPOSE_DIR="${REPO_DIR}/infra/${SERVER_ROLE}"
LOG_PREFIX="[deployer:${SERVER_ROLE}]"

log() { echo "$(date '+%Y-%m-%d %H:%M:%S') ${LOG_PREFIX} $1"; }

log "Starting auto-deploy loop"
log "Branch: ${BRANCH} | Poll: ${POLL_INTERVAL}s | Role: ${SERVER_ROLE}"
log "Compose dir: ${COMPOSE_DIR}"

# Wait for repo to be mounted
while [ ! -d "${REPO_DIR}/.git" ]; do
    log "Waiting for git repo at ${REPO_DIR}..."
    sleep 5
done

# Configure git safe directory
git config --global --add safe.directory "${REPO_DIR}"

# Get initial commit hash
cd "${REPO_DIR}"
CURRENT_HASH=$(git rev-parse HEAD 2>/dev/null || echo "none")
log "Current commit: ${CURRENT_HASH:0:8}"

# ─── Main Loop ───
while true; do
    sleep "${POLL_INTERVAL}"

    # Fetch latest
    if ! git fetch origin "${BRANCH}" --quiet 2>/dev/null; then
        log "⚠️  git fetch failed (network?), retrying..."
        continue
    fi

    REMOTE_HASH=$(git rev-parse "origin/${BRANCH}" 2>/dev/null || echo "none")

    # Check if new commits
    if [ "${REMOTE_HASH}" = "${CURRENT_HASH}" ]; then
        continue  # No changes
    fi

    log "═══════════════════════════════════════"
    log "🆕 New commit detected!"
    log "   Local:  ${CURRENT_HASH:0:8}"
    log "   Remote: ${REMOTE_HASH:0:8}"
    log "═══════════════════════════════════════"

    # Pull
    log "📥 Pulling..."
    if ! git reset --hard "origin/${BRANCH}"; then
        log "❌ git pull failed!"
        continue
    fi

    # Build
    log "🔨 Building containers..."
    cd "${COMPOSE_DIR}"
    if ! docker compose build --parallel 2>&1 | tail -5; then
        log "❌ Build failed!"
        cd "${REPO_DIR}"
        continue
    fi

    # Migration (Server 2 only)
    if [ "${SERVER_ROLE}" = "server2" ]; then
        log "🗄️  Running migration..."
        docker compose run --rm backend npx typeorm migration:run -d dist/data-source.js 2>/dev/null || log "   (no pending migrations)"
    fi

    # Restart
    log "🚀 Restarting services (excluding deployer)..."
    docker compose up -d --remove-orphans --no-deps backend frontend redis 2>&1 | tail -5
    if [ "${SERVER_ROLE}" = "server2" ]; then
        docker compose up -d --no-deps postgres backup 2>&1 | tail -3
    fi

    # Health check
    sleep 8
    if curl -sf http://backend:3000/api/v1/health > /dev/null 2>&1 || curl -sf http://localhost:3000/api/v1/health > /dev/null 2>&1; then
        log "✅ Deploy complete! Commit: ${REMOTE_HASH:0:8}"
    else
        log "⚠️  Health check failed — services may still be starting"
    fi

    CURRENT_HASH="${REMOTE_HASH}"
    cd "${REPO_DIR}"

    log "═══════════════════════════════════════"
done
